-- Launch rules: file hosting switch, copyright takedowns. Run: npx supabase test db
begin;
create extension if not exists pgtap with schema extensions;
select plan(11);

insert into auth.users (id, email, raw_user_meta_data, aud, role) values
  ('a5000000-0000-0000-0000-0000000000a5', 'la@example.test', '{"username":"launch-maker-a"}', 'authenticated', 'authenticated'),
  ('d5000000-0000-0000-0000-0000000000d5', 'ld@example.test', '{"username":"launch-mod-d"}', 'authenticated', 'authenticated');
insert into public.user_roles (user_id, role) values ('d5000000-0000-0000-0000-0000000000d5', 'moderator');
insert into public.products (id, owner_id, title, tagline, kinds, platforms) values
  ('f5000000-0000-0000-0000-0000000000f5', 'a5000000-0000-0000-0000-0000000000a5', 'Launch Draft', 'A draft used by the launch tests', '{templates}', '{windows}');
insert into public.product_versions (product_id, version) values ('f5000000-0000-0000-0000-0000000000f5', '1.0.0');
insert into private.app_secrets (name, value) values ('download_signing', repeat('k', 40))
  on conflict (name) do update set value = excluded.value;

create or replace function pg_temp.act_as(uid uuid) returns void language sql as $$
  select set_config('role', 'authenticated', true),
         set_config('request.jwt.claims', json_build_object('sub', uid, 'role', 'authenticated')::text, true);
$$;
create or replace function pg_temp.act_as_anon() returns void language sql as $$
  select set_config('role', 'anon', true), set_config('request.jwt.claims', '{"role":"anon"}', true);
$$;
create or replace function pg_temp.now_s() returns bigint language sql as $$ select extract(epoch from now())::bigint; $$;
create or replace function pg_temp.sig(sender text) returns text language sql as $$
  select encode(extensions.hmac('takedown:' || sender || ':' || pg_temp.now_s()::text, repeat('k', 40), 'sha256'), 'hex');
$$;
create or replace function pg_temp.takedown(sender text, s text) returns uuid language sql as $$
  select public.submit_takedown(sender, pg_temp.now_s(), s, 'Rights Holder', 'legal@example.test', 'Example Studio',
    'Our game "Example Quest", released 2025.', 'https://openbuildhub.vercel.app/products/launch-draft', true);
$$;

-- ---------- file hosting switch ----------
update public.platform_settings set value = 'false' where key = 'files.hosting_enabled';
select pg_temp.act_as('a5000000-0000-0000-0000-0000000000a5');
select throws_ok($$ select * from public.begin_file_upload('f5000000-0000-0000-0000-0000000000f5', 'pack.zip', 1000) $$, '55000', null, 'uploads are refused while file hosting is off');
reset role;
update public.platform_settings set value = 'true' where key = 'files.hosting_enabled';
select pg_temp.act_as('a5000000-0000-0000-0000-0000000000a5');
select lives_ok($$ select * from public.begin_file_upload('f5000000-0000-0000-0000-0000000000f5', 'pack.zip', 1000) $$, 'and allowed once an admin turns it on');

-- ---------- takedowns ----------
select pg_temp.act_as_anon();
select throws_ok($$ select pg_temp.takedown(repeat('a', 64), 'forged') $$, '22023', null, 'a takedown not signed by the website is refused');
select isnt(pg_temp.takedown(repeat('a', 64), pg_temp.sig(repeat('a', 64))), null, 'a visitor without an account can send a takedown');
select lives_ok($$ select pg_temp.takedown(repeat('a', 64), pg_temp.sig(repeat('a', 64))) $$, 'second');
select lives_ok($$ select pg_temp.takedown(repeat('a', 64), pg_temp.sig(repeat('a', 64))) $$, 'third');
select throws_ok($$ select pg_temp.takedown(repeat('a', 64), pg_temp.sig(repeat('a', 64))) $$, '54000', null, 'the fourth from the same sender in a day is refused');
select throws_ok($$ select count(*) from public.takedown_requests $$, '42501', null, 'visitors cannot read takedown requests');
select pg_temp.act_as('a5000000-0000-0000-0000-0000000000a5');
select is((select count(*)::int from public.takedown_requests), 0, 'normal members see none (they hold senders'' emails)');
select pg_temp.act_as('d5000000-0000-0000-0000-0000000000d5');
select is((select count(*)::int from public.takedown_requests), 3, 'moderators see them');
select lives_ok($$ select public.resolve_takedown((select id from public.takedown_requests limit 1), 'removed', 'Listing removed') $$, 'a moderator records the decision');

select * from finish();
rollback;
