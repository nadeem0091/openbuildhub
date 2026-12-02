-- Scanning switch. Run: npx supabase test db
begin;
create extension if not exists pgtap with schema extensions;
select plan(13);
insert into auth.users (id, email, raw_user_meta_data, aud, role) values
  ('a6000000-0000-0000-0000-0000000000a6', 'sa@example.test', '{"username":"scan-maker-a"}', 'authenticated', 'authenticated'),
  ('d6000000-0000-0000-0000-0000000000d6', 'sd@example.test', '{"username":"scan-mod-d"}', 'authenticated', 'authenticated');
update public.profiles set trust_level = 'verified' where id = 'a6000000-0000-0000-0000-0000000000a6';
insert into public.user_roles (user_id, role) values ('d6000000-0000-0000-0000-0000000000d6', 'moderator');
update public.platform_settings set value = 'true' where key in ('files.hosting_enabled', 'files.scan_required');
insert into private.app_secrets (name, value) values ('download_signing', repeat('k', 40)) on conflict (name) do update set value = excluded.value;
insert into public.products (id, owner_id, title, tagline, kinds, platforms, status) values
  ('f6000000-0000-0000-0000-0000000000f6', 'a6000000-0000-0000-0000-0000000000a6', 'Scan Switch', 'Checks the scanning switch', '{templates}', '{windows}', 'scanning');
insert into public.product_versions (id, product_id, version) values ('e6000000-0000-0000-0000-0000000000e6', 'f6000000-0000-0000-0000-0000000000f6', '1.0.0');
insert into public.product_files (id, product_id, version_id, uploader_id, storage_key, original_filename, extension, declared_size, scan_status) values
  ('c6000000-0000-0000-0000-0000000000c6', 'f6000000-0000-0000-0000-0000000000f6', 'e6000000-0000-0000-0000-0000000000e6', 'a6000000-0000-0000-0000-0000000000a6', 'k-scan-1', 'pack.zip', 'zip', 100, 'queued'),
  ('c6000000-0000-0000-0000-0000000000c7', 'f6000000-0000-0000-0000-0000000000f6', 'e6000000-0000-0000-0000-0000000000e6', 'a6000000-0000-0000-0000-0000000000a6', 'k-scan-2', 'bad.zip', 'zip', 100, 'malicious');
create or replace function pg_temp.act_as(uid uuid) returns void language sql as $$
  select set_config('role', 'authenticated', true), set_config('request.jwt.claims', json_build_object('sub', uid, 'role', 'authenticated')::text, true);
$$;
create or replace function pg_temp.st() returns text language sql security definer as $$
  select status::text from public.products where id = 'f6000000-0000-0000-0000-0000000000f6';
$$;
create or replace function pg_temp.dl() returns text language sql as $$
  select original_filename from public.record_download('c6000000-0000-0000-0000-0000000000c6', repeat('1', 64), extract(epoch from now())::bigint,
    encode(extensions.hmac('c6000000-0000-0000-0000-0000000000c6:' || repeat('1', 64) || ':' || extract(epoch from now())::bigint, repeat('k', 40), 'sha256'), 'hex'));
$$;

select lives_ok($$ select private.settle_product('f6000000-0000-0000-0000-0000000000f6') $$, 'settle runs');
select is(pg_temp.st(), 'scanning', 'scanning on: unscanned software keeps waiting');
select pg_temp.act_as('d6000000-0000-0000-0000-0000000000d6');
select throws_ok($$ select public.moderator_promote_file('c6000000-0000-0000-0000-0000000000c6') $$, null, null, 'scanning on: even a moderator cannot approve an unscanned file');
reset role;
update public.platform_settings set value = 'false' where key = 'files.scan_required';
do $$ begin perform private.settle_product('f6000000-0000-0000-0000-0000000000f6'); end $$;
select is(pg_temp.st(), 'in_review', 'scanning off: even a verified maker''s file waits for a moderator');
select is((select approval_status::text from public.product_files where id = 'c6000000-0000-0000-0000-0000000000c6'), 'pending', 'nothing is approved by itself');
select pg_temp.act_as('a6000000-0000-0000-0000-0000000000a6');
select throws_ok($$ select public.moderator_promote_file('c6000000-0000-0000-0000-0000000000c6') $$, '42501', null, 'a maker cannot approve their own file');
select throws_ok($$ select public.admin_update_setting('files.scan_required', 'true') $$, '42501', null, 'members cannot change the switch');
select pg_temp.act_as('d6000000-0000-0000-0000-0000000000d6');
select throws_ok($$ select public.moderator_promote_file('c6000000-0000-0000-0000-0000000000c7') $$, null, null, 'a file known as malware can never be approved');
select lives_ok($$ select public.moderator_promote_file('c6000000-0000-0000-0000-0000000000c6') $$, 'a moderator approves the unscanned file');
reset role;
select is((select count(*)::int from public.audit_logs where action = 'file.approve_unscanned' and created_at = now()), 1, 'the audit log records it');
update public.products set status = 'published' where id = 'f6000000-0000-0000-0000-0000000000f6';
select is(pg_temp.dl(), 'pack.zip', 'visitors can download it');
update public.platform_settings set value = 'true' where key = 'files.scan_required';
select throws_ok($$ select pg_temp.dl() $$, 'P0002', null, 'turning scanning on again blocks never-scanned files');
update public.platform_settings set value = 'false' where key = 'files.scan_required';
update public.product_files set scan_status = 'malicious' where id = 'c6000000-0000-0000-0000-0000000000c6';
select throws_ok($$ select pg_temp.dl() $$, 'P0002', null, 'malware is never downloadable');
select * from finish();
rollback;
