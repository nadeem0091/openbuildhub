-- File pipeline rules. Run: npx supabase test db
begin;
create extension if not exists pgtap with schema extensions;
select plan(26);

insert into auth.users (id, email, raw_user_meta_data, aud, role) values
  ('a1000000-0000-0000-0000-0000000000a1', 'fa@example.test', '{"username":"file-maker-a"}', 'authenticated', 'authenticated'),
  ('b1000000-0000-0000-0000-0000000000b1', 'fb@example.test', '{"username":"file-user-b"}', 'authenticated', 'authenticated'),
  ('d1000000-0000-0000-0000-0000000000d1', 'fm@example.test', '{"username":"file-mod-m"}', 'authenticated', 'authenticated');
insert into public.user_roles (user_id, role) values ('d1000000-0000-0000-0000-0000000000d1', 'moderator');
update public.platform_settings set value = 'true' where key = 'files.hosting_enabled';  -- hosting on for these tests

create or replace function pg_temp.act_as(uid uuid) returns void language sql as $$
  select set_config('role', 'authenticated', true),
         set_config('request.jwt.claims', json_build_object('sub', uid, 'role', 'authenticated')::text, true);
$$;
create or replace function pg_temp.act_as_anon() returns void language sql as $$
  select set_config('role', 'anon', true), set_config('request.jwt.claims', '{"role":"anon"}', true);
$$;
create or replace function pg_temp.act_as_worker() returns void language sql as $$
  select set_config('role', 'service_role', true), set_config('request.jwt.claims', '{"role":"service_role"}', true);
$$;
create or replace function pg_temp.pid() returns uuid language sql security definer as $$ select id from public.products where title = 'File Test App'; $$;
create or replace function pg_temp.fid(n text) returns uuid language sql security definer as $$ select id from public.product_files where original_filename = n; $$;

-- maker A: a desktop draft with a version
select pg_temp.act_as('a1000000-0000-0000-0000-0000000000a1');
insert into public.products (owner_id, title, tagline, kinds, platforms, license_type, build_method, category_id)
values ('a1000000-0000-0000-0000-0000000000a1', 'File Test App', 'A small desktop tool for testing', '{desktop}', '{windows}', 'MIT', 'hand_coded',
        (select id from public.categories where slug = 'utilities'));
insert into public.product_versions (product_id, version) values (pg_temp.pid(), '1.0.0');

-- ---------- starting an upload ----------
select lives_ok(format($$ select * from public.begin_file_upload(%L, 'setup.exe', 1048576) $$, pg_temp.pid()), 'a maker can start an upload of an allowed file');
select throws_ok(format($$ select * from public.begin_file_upload(%L, 'notes.docx', 1000) $$, pg_temp.pid()), '22023', null, 'file types outside the allow-list are refused');
select throws_ok(format($$ select * from public.begin_file_upload(%L, 'huge.zip', 600 * 1024 * 1024) $$, pg_temp.pid()), '22023', null, 'files over the size limit are refused');
select throws_ok(format($$ select * from public.begin_file_upload(%L, '../../etc/passwd.zip', 1000) $$, pg_temp.pid()), '22023', null, 'file names with paths are refused');
select throws_ok($$ select storage_key from public.product_files $$, '42501', null, 'nobody can read the secret storage names through the API');
select is((select scan_status::text from public.product_files where id = pg_temp.fid('setup.exe')), 'uploading', 'the new file waits for the upload');

select pg_temp.act_as('b1000000-0000-0000-0000-0000000000b1');
select throws_ok(format($$ select * from public.begin_file_upload(%L, 'x.zip', 1000) $$, pg_temp.pid()), '42501', null, 'nobody can upload to someone else''s software');
select throws_ok(format($$ select public.finish_file_upload(%L) $$, pg_temp.fid('setup.exe')), '42501', null, 'nobody can finish someone else''s upload');
select throws_ok($$ select * from public.claim_scan_job('me') $$, '42501', null, 'normal users cannot act as the scanner');

select pg_temp.act_as('a1000000-0000-0000-0000-0000000000a1');
select lives_ok(format($$ select public.finish_file_upload(%L) $$, pg_temp.fid('setup.exe')), 'the maker finishes the upload');
select throws_ok(format($$ select public.complete_scan(gen_random_uuid(), %L, repeat('a', 64), 1, 'exe', 'clean', '[]') $$, pg_temp.fid('setup.exe')),
  '42501', null, 'a maker cannot mark their own file as clean');
select is((select public.submit_product(pg_temp.pid(), true))::text, 'scanning', 'submitted software waits while its file is scanned');

select pg_temp.act_as_anon();
select is((select count(*)::int from public.product_files where original_filename = 'setup.exe'), 0, 'visitors cannot see files that are not approved');

-- ---------- the scanner ----------
select pg_temp.act_as_worker();
select is((select count(*)::int from public.claim_scan_job('test-worker')), 1, 'the scanner claims the job');
select is((select public.complete_scan((select id from public.scan_jobs where file_id = pg_temp.fid('setup.exe')), pg_temp.fid('setup.exe'),
  repeat('c', 64), 1048576, 'pe-executable', 'clean', '[{"scanner":"clamav","verdict":"clean"}]')), 'review',
  'a new maker''s clean program still goes to a human');
select is((select status::text from public.products where id = pg_temp.pid()), 'in_review', 'after the scan the software waits for a moderator');

-- ---------- moderation ----------
select pg_temp.act_as('b1000000-0000-0000-0000-0000000000b1');
select throws_ok(format($$ select public.moderate_file(%L, 'approve') $$, pg_temp.fid('setup.exe')), '42501', null, 'normal users cannot approve files');
select pg_temp.act_as('d1000000-0000-0000-0000-0000000000d1');
select throws_ok(format($$ select public.moderate_product(%L, 'approve') $$, pg_temp.pid()), '22023', null, 'software cannot be approved while a file is undecided');
select isnt((select public.moderate_file(pg_temp.fid('setup.exe'), 'approve')), null, 'a moderator approves the file (gets the key to copy it)');
select lives_ok(format($$ select public.moderator_promote_file(%L) $$, pg_temp.fid('setup.exe')), 'the copied file is marked approved');
select is((select public.moderate_product(pg_temp.pid(), 'approve'))::text, 'published', 'the moderator publishes the software');

-- ---------- downloads ----------
reset role;
insert into private.app_secrets (name, value) values ('download_signing', repeat('s', 40))
  on conflict (name) do update set value = excluded.value;
create or replace function pg_temp.sig(fid uuid, h text, ts bigint) returns text language sql as $$
  select encode(extensions.hmac(fid::text || ':' || h || ':' || ts::text, repeat('s', 40), 'sha256'), 'hex');
$$;
create or replace function pg_temp.now_s() returns bigint language sql as $$ select extract(epoch from now())::bigint; $$;
select pg_temp.act_as_anon();
select throws_ok(format($$ select * from public.record_download(%L, repeat('1', 64), %s, 'forged') $$, pg_temp.fid('setup.exe'), pg_temp.now_s()), '22023', null, 'an unsigned call straight to the API is refused');
select is((select original_filename from public.record_download(pg_temp.fid('setup.exe'), repeat('1', 64), pg_temp.now_s(), pg_temp.sig(pg_temp.fid('setup.exe'), repeat('1', 64), pg_temp.now_s()))), 'setup.exe', 'a visitor can download the approved file');
select lives_ok(format($$ select * from public.record_download(%L, repeat('1', 64), %s, %L) $$, pg_temp.fid('setup.exe'), pg_temp.now_s(), pg_temp.sig(pg_temp.fid('setup.exe'), repeat('1', 64), pg_temp.now_s())), 'downloading again the same day works');
select is((select download_count from public.products where id = pg_temp.pid()), 1, 'but it is counted once per visitor per day');
select is((select approval_source from public.product_files where id = pg_temp.fid('setup.exe')), 'moderator', 'the safety panel can say a moderator approved it');

select * from finish();
rollback;
