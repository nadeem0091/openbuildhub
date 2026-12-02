-- Karma, trust levels, notifications and reports. Run: npx supabase test db
begin;
create extension if not exists pgtap with schema extensions;
select plan(28);

insert into auth.users (id, email, raw_user_meta_data, aud, role, email_confirmed_at) values
  ('a3000000-0000-0000-0000-0000000000a3', 'ta@example.test', '{"username":"trust-maker-a"}', 'authenticated', 'authenticated', now()),
  ('b3000000-0000-0000-0000-0000000000b3', 'tb@example.test', '{"username":"trust-user-b"}', 'authenticated', 'authenticated', now()),
  ('c3000000-0000-0000-0000-0000000000c3', 'tc@example.test', '{"username":"trust-user-c"}', 'authenticated', 'authenticated', now()),
  ('e3000000-0000-0000-0000-0000000000e3', 'te@example.test', '{"username":"trust-user-e"}', 'authenticated', 'authenticated', now()),
  ('d3000000-0000-0000-0000-0000000000d3', 'td@example.test', '{"username":"trust-mod-d"}', 'authenticated', 'authenticated', now());
insert into public.user_roles (user_id, role) values ('d3000000-0000-0000-0000-0000000000d3', 'moderator');
-- B, C, E are established members (their reports count towards auto-quarantine)
update public.profiles set trust_level = 'contributor' where id in ('b3000000-0000-0000-0000-0000000000b3', 'c3000000-0000-0000-0000-0000000000c3', 'e3000000-0000-0000-0000-0000000000e3');
insert into public.products (id, owner_id, title, tagline, kinds, platforms) values
  ('f3000000-0000-0000-0000-0000000000f1', 'a3000000-0000-0000-0000-0000000000a3', 'Trust Test One', 'First app of this maker here', '{desktop}', '{windows}'),
  ('f3000000-0000-0000-0000-0000000000f2', 'a3000000-0000-0000-0000-0000000000a3', 'Trust Test Two', 'Second app of this maker here', '{desktop}', '{windows}');

create or replace function pg_temp.act_as(uid uuid) returns void language sql as $$
  select set_config('role', 'authenticated', true),
         set_config('request.jwt.claims', json_build_object('sub', uid, 'role', 'authenticated')::text, true);
$$;
create or replace function pg_temp.karma(uid uuid) returns int language sql security definer as $$ select karma from public.profiles where id = uid; $$;
create or replace function pg_temp.trust(uid uuid) returns text language sql security definer as $$ select trust_level::text from public.profiles where id = uid; $$;
create or replace function pg_temp.status(pid uuid) returns text language sql security definer as $$ select status::text from public.products where id = pid; $$;

-- ---------- karma for publishing ----------
update public.products set status = 'published' where id = 'f3000000-0000-0000-0000-0000000000f1';
select is(pg_temp.karma('a3000000-0000-0000-0000-0000000000a3'), 50, 'first published software earns 50 karma');
select is((select count(*)::int from public.notifications where recipient_id = 'a3000000-0000-0000-0000-0000000000a3' and type = 'product_published'), 1, 'the maker is notified that it is live');
select is(pg_temp.trust('a3000000-0000-0000-0000-0000000000a3'), 'new', 'a brand-new account stays "new" even with enough karma');
update public.products set status = 'in_review' where id = 'f3000000-0000-0000-0000-0000000000f1';
update public.products set status = 'published' where id = 'f3000000-0000-0000-0000-0000000000f1';
select is(pg_temp.karma('a3000000-0000-0000-0000-0000000000a3'), 50, 'publishing the same software again pays nothing more');

-- ---------- trust level from karma + account age ----------
update public.profiles set created_at = now() - interval '8 days' where id = 'a3000000-0000-0000-0000-0000000000a3';
select set_config('role', 'service_role', true);
select lives_ok($$ select public.run_trust_housekeeping() $$, 'the daily trust job runs');
reset role;
select is(pg_temp.trust('a3000000-0000-0000-0000-0000000000a3'), 'contributor', '50 karma + 7 days + verified email = contributor');
select is((select count(*)::int from public.notifications where recipient_id = 'a3000000-0000-0000-0000-0000000000a3' and type = 'trust_up'), 1, 'the maker is told about the new level');
update public.products set status = 'published' where id = 'f3000000-0000-0000-0000-0000000000f2';
select is(pg_temp.karma('a3000000-0000-0000-0000-0000000000a3'), 70, 'each further software earns 20');

-- ---------- nobody can award themselves ----------
select pg_temp.act_as('a3000000-0000-0000-0000-0000000000a3');
select throws_ok($$ insert into public.karma_transactions (user_id, amount, reason) values ('a3000000-0000-0000-0000-0000000000a3', 1000, 'gift') $$, '42501', null, 'karma cannot be inserted by users');
select throws_ok($$ update public.profiles set karma = 9999 where id = 'a3000000-0000-0000-0000-0000000000a3' $$, '42501', null, 'karma cannot be edited by users');
select is((select count(*)::int from public.karma_transactions), 2, 'a user sees only their own karma history');

-- ---------- notifications are private ----------
select is((select count(*)::int from public.notifications where recipient_id <> 'a3000000-0000-0000-0000-0000000000a3'), 0, 'nobody sees other people''s notifications');
select lives_ok($$ update public.notifications set read_at = now() $$, 'a user marks their notifications read');
select is((select count(*)::int from public.notifications where read_at is null), 0, 'all marked read');
select throws_ok($$ insert into public.notifications (recipient_id, type) values ('b3000000-0000-0000-0000-0000000000b3', 'fake') $$, '42501', null, 'users cannot send notifications');

-- ---------- reports and auto-quarantine ----------
select throws_ok($$ select public.file_report('product', 'f3000000-0000-0000-0000-0000000000f1', 'spam') $$, '22023', null, 'you cannot report your own software');
select pg_temp.act_as('b3000000-0000-0000-0000-0000000000b3');
select is(public.file_report('product', 'f3000000-0000-0000-0000-0000000000f1', 'malware', 'It installed something else'), 'reported', 'a member reports malware');
select pg_temp.act_as('c3000000-0000-0000-0000-0000000000c3');
select is(public.file_report('product', 'f3000000-0000-0000-0000-0000000000f1', 'malware'), 'reported', 'a second report');
select pg_temp.act_as('e3000000-0000-0000-0000-0000000000e3');
select is(public.file_report('product', 'f3000000-0000-0000-0000-0000000000f1', 'malware'), 'quarantined', 'the third report from established members hides it');
select is(pg_temp.status('f3000000-0000-0000-0000-0000000000f1'), 'in_review', 'the software is hidden while checked');
select throws_ok($$ select public.resolve_report((select id from public.reports where reporter_id = 'e3000000-0000-0000-0000-0000000000e3'), 'dismiss') $$, '42501', null, 'only moderators resolve reports');

select pg_temp.act_as('d3000000-0000-0000-0000-0000000000d3');
select lives_ok($$ select public.resolve_report((select id from public.reports where reporter_id = 'e3000000-0000-0000-0000-0000000000e3'), 'dismiss', 'none', 'false alarm') $$, 'a moderator dismisses');
select is(pg_temp.status('f3000000-0000-0000-0000-0000000000f1'), 'published', 'a dismissed report brings the software back');

-- confirmed malware: removed, the maker loses 200 karma and goes back to "new", reporters earn karma
select pg_temp.act_as('b3000000-0000-0000-0000-0000000000b3');
select lives_ok($$ select public.file_report('product', 'f3000000-0000-0000-0000-0000000000f2', 'malware') $$, 'a member reports the second app');
select pg_temp.act_as('d3000000-0000-0000-0000-0000000000d3');
select is(public.file_report('product', 'f3000000-0000-0000-0000-0000000000f2', 'malware'), 'quarantined', 'one moderator report is enough to hide it');
select lives_ok($$ select public.resolve_report((select id from public.reports where reporter_id = 'b3000000-0000-0000-0000-0000000000b3' and target_id = 'f3000000-0000-0000-0000-0000000000f2'), 'confirm', 'hide', 'confirmed malware') $$, 'a moderator confirms and removes it');
select is(pg_temp.status('f3000000-0000-0000-0000-0000000000f2'), 'suspended', 'the software is removed');
select is((pg_temp.karma('a3000000-0000-0000-0000-0000000000a3'), pg_temp.trust('a3000000-0000-0000-0000-0000000000a3')), (-130, 'new'::text), 'the maker loses 200 karma and their trust level');

select * from finish();
rollback;
