-- Admin rules. Run: npx supabase test db
begin;
create extension if not exists pgtap with schema extensions;
select plan(20);

insert into auth.users (id, email, raw_user_meta_data, aud, role, email_confirmed_at) values
  ('a4000000-0000-0000-0000-0000000000a4', 'aa@example.test', '{"username":"admin-test-a"}', 'authenticated', 'authenticated', now()),
  ('b4000000-0000-0000-0000-0000000000b4', 'ab@example.test', '{"username":"admin-user-b"}', 'authenticated', 'authenticated', now()),
  ('d4000000-0000-0000-0000-0000000000d4', 'ad@example.test', '{"username":"admin-mod-d"}', 'authenticated', 'authenticated', now());
insert into public.user_roles (user_id, role) values
  ('a4000000-0000-0000-0000-0000000000a4', 'admin'),
  ('d4000000-0000-0000-0000-0000000000d4', 'moderator');

create or replace function pg_temp.act_as(uid uuid) returns void language sql as $$
  select set_config('role', 'authenticated', true),
         set_config('request.jwt.claims', json_build_object('sub', uid, 'role', 'authenticated')::text, true);
$$;
create or replace function pg_temp.setting(k text) returns jsonb language sql security definer as $$ select value from public.platform_settings where key = k; $$;
create or replace function pg_temp.profile(uid uuid) returns public.profiles language sql security definer as $$ select * from public.profiles where id = uid; $$;

-- ---------- settings ----------
select pg_temp.act_as('b4000000-0000-0000-0000-0000000000b4');
select throws_ok($$ select public.admin_update_setting('limits.ideas_per_day', '{"new": 9, "contributor": 5, "trusted": 10, "verified": 10}') $$, '42501', null, 'normal users cannot change settings');
select pg_temp.act_as('d4000000-0000-0000-0000-0000000000d4');
select throws_ok($$ select public.admin_update_setting('limits.ideas_per_day', '{"new": 9, "contributor": 5, "trusted": 10, "verified": 10}') $$, '42501', null, 'moderators cannot change settings');
select pg_temp.act_as('a4000000-0000-0000-0000-0000000000a4');
select lives_ok($$ select public.admin_update_setting('limits.ideas_per_day', '{"new": 1, "contributor": 5, "trusted": 10, "verified": 10}') $$, 'an admin changes a limit');
select is((pg_temp.setting('limits.ideas_per_day') ->> 'new')::int, 1, 'the new value is saved');
select is((select count(*)::int from public.audit_logs where action = 'setting.update' and target_id = 'limits.ideas_per_day' and created_at = now()), 1, 'and written to the audit log');
select throws_ok($$ select public.admin_update_setting('limits.ideas_per_day', '{"new": 1}') $$, '22023', null, 'a value with missing parts is refused');
select throws_ok($$ select public.admin_update_setting('limits.max_file_mb', '"big"') $$, '22023', null, 'a word where a number belongs is refused');
select throws_ok($$ select public.admin_update_setting('limits.max_file_mb', '-5') $$, '22023', null, 'negative limits are refused');
select lives_ok($$ select public.admin_update_setting('karma.points', jsonb_set(pg_temp.setting('karma.points'), '{spam_removed}', '-30')) $$, 'karma penalties may be negative');
select throws_ok($$ select public.admin_update_setting('files.executable_extensions', '["exe", 5]') $$, '22023', null, 'lists must hold words only');

-- the changed limit takes effect at once: a new member may now post one idea a day
select pg_temp.act_as('b4000000-0000-0000-0000-0000000000b4');
select lives_ok($$ select public.create_idea('First idea under new limit', 'Admins lowered the limit to one idea a day.', '', '{a}', '{}', '{}', '', false) $$, 'the first idea is allowed');
select throws_ok($$ select public.create_idea('Second idea under new limit', 'This one should hit the new daily limit.', '', '{a}', '{}', '{}', '', false) $$, '54000', null, 'the second is refused by the new limit');

-- ---------- users ----------
select throws_ok($$ select * from public.admin_find_users('') $$, '42501', null, 'normal users cannot list accounts');
select pg_temp.act_as('d4000000-0000-0000-0000-0000000000d4');
select is((select username from public.admin_find_users('admin-user')), 'admin-user-b', 'moderators find people by username');
select lives_ok($$ select public.admin_set_user('b4000000-0000-0000-0000-0000000000b4', suspend => true, note => 'spam') $$, 'a moderator suspends someone');
select is((pg_temp.profile('b4000000-0000-0000-0000-0000000000b4')).is_suspended, true, 'the account is suspended');
select throws_ok($$ select public.admin_set_user('b4000000-0000-0000-0000-0000000000b4', verify => true) $$, '42501', null, 'only admins verify makers');
select throws_ok($$ select public.admin_set_user('a4000000-0000-0000-0000-0000000000a4', suspend => true) $$, '42501', null, 'a moderator cannot suspend an admin');
select pg_temp.act_as('a4000000-0000-0000-0000-0000000000a4');
select lives_ok($$ select public.admin_set_user('b4000000-0000-0000-0000-0000000000b4', suspend => false, verify => true) $$, 'an admin restores and verifies');
select is(((pg_temp.profile('b4000000-0000-0000-0000-0000000000b4')).trust_level::text, (pg_temp.profile('b4000000-0000-0000-0000-0000000000b4')).is_verified_maker), ('verified'::text, true), 'the maker is verified');

select * from finish();
rollback;
