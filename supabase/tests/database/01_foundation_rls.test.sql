-- RLS + privilege tests for the Phase 1 foundation.
-- Run with:  npx supabase test db      (needs the local stack: npx supabase start)
begin;
create extension if not exists pgtap with schema extensions;
select plan(19);

-- ---------- fixtures: three users (created through auth.users → trigger) ----------
insert into auth.users (id, email, raw_user_meta_data, aud, role)
values
  ('11111111-1111-1111-1111-111111111111', 'ayesha@example.test', '{"username":"ayesha","display_name":"Ayesha"}', 'authenticated', 'authenticated'),
  ('22222222-2222-2222-2222-222222222222', 'bilal@example.test',  '{"username":"bilal","display_name":"Bilal"}',  'authenticated', 'authenticated'),
  ('33333333-3333-3333-3333-333333333333', 'admin@example.test',  '{"username":"admin"}',                         'authenticated', 'authenticated'),
  ('44444444-4444-4444-4444-444444444444', 'ayesha@other.test',   '{"username":"ayesha"}',                        'authenticated', 'authenticated');
insert into public.user_roles (user_id, role) values ('33333333-3333-3333-3333-333333333333', 'admin');

-- helper: act as a user
create or replace function pg_temp.act_as(uid uuid) returns void language sql as $$
  select set_config('role', 'authenticated', true),
         set_config('request.jwt.claims', json_build_object('sub', uid, 'role', 'authenticated')::text, true);
$$;
create or replace function pg_temp.act_as_anon() returns void language sql as $$
  select set_config('role', 'anon', true), set_config('request.jwt.claims', '{"role":"anon"}', true);
$$;

-- ---------- signup trigger ----------
select is((select count(*)::int from public.profiles where id in ('11111111-1111-1111-1111-111111111111', '22222222-2222-2222-2222-222222222222', '33333333-3333-3333-3333-333333333333', '44444444-4444-4444-4444-444444444444')), 4, 'a profile is created for every new user');
select isnt((select username::text from public.profiles where id = '44444444-4444-4444-4444-444444444444'), 'ayesha',
  'a taken username gets a unique suffix');
select is((select username::text from public.profiles where id = '33333333-3333-3333-3333-333333333333'), 'maker',
  'reserved usernames are not handed out');

-- ---------- anonymous visitor ----------
select pg_temp.act_as_anon();
select is((select count(*)::int from public.profiles where id in ('11111111-1111-1111-1111-111111111111', '22222222-2222-2222-2222-222222222222', '33333333-3333-3333-3333-333333333333', '44444444-4444-4444-4444-444444444444')), 4, 'visitors can read public profiles');
select throws_ok($$ select * from public.user_roles $$, '42501', null, 'visitors cannot read roles');
select throws_ok($$ select * from public.audit_logs $$, '42501', null, 'visitors cannot read the audit log');
select is((select count(*)::int from public.platform_settings where not is_public), 0, 'visitors only see public settings');

-- ---------- normal user ----------
select pg_temp.act_as('11111111-1111-1111-1111-111111111111');
select lives_ok($$ update public.profiles set bio = 'I build shop tools' where id = '11111111-1111-1111-1111-111111111111' $$,
  'users can edit their own bio');
update public.profiles set bio = 'hacked' where id = '22222222-2222-2222-2222-222222222222';
select is((select bio from public.profiles where id = '22222222-2222-2222-2222-222222222222'), null,
  'users cannot edit someone else''s profile');
select throws_ok($$ update public.profiles set karma = 99999 where id = '11111111-1111-1111-1111-111111111111' $$,
  '42501', null, 'users cannot change their own karma');
select throws_ok($$ update public.profiles set trust_level = 'verified' where id = '11111111-1111-1111-1111-111111111111' $$,
  '42501', null, 'users cannot change their own trust level');
select throws_ok($$ insert into public.user_roles (user_id, role) values ('11111111-1111-1111-1111-111111111111', 'admin') $$,
  '42501', null, 'users cannot make themselves admin by inserting a role');
select throws_ok($$ select public.admin_set_role('11111111-1111-1111-1111-111111111111', 'admin', true) $$,
  '42501', null, 'users cannot make themselves admin through the admin function');
select throws_ok($$ select public.admin_update_setting('limits.max_file_mb', '9999') $$,
  '42501', null, 'users cannot change settings');
select throws_ok($$ insert into public.follows (follower_id, following_id) values ('22222222-2222-2222-2222-222222222222', '11111111-1111-1111-1111-111111111111') $$,
  '42501', null, 'users cannot follow on behalf of someone else');
select lives_ok($$ insert into public.follows (follower_id, following_id) values ('11111111-1111-1111-1111-111111111111', '22222222-2222-2222-2222-222222222222') $$,
  'users can follow others as themselves');

-- ---------- admin ----------
select pg_temp.act_as('33333333-3333-3333-3333-333333333333');
select lives_ok($$ select public.admin_set_role('22222222-2222-2222-2222-222222222222', 'moderator', true) $$,
  'admins can grant the moderator role');
select lives_ok($$ select public.admin_update_setting('limits.max_file_mb', '400') $$, 'admins can change a setting');
select is((select count(*)::int from public.audit_logs where action in ('role.grant', 'setting.update') and created_at = now()), 2,
  'both admin actions were written to the audit log');

select * from finish();
rollback;
