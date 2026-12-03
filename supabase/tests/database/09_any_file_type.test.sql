-- Any file type. Run: npx supabase test db
begin;
create extension if not exists pgtap with schema extensions;
select plan(11);
insert into auth.users (id, email, raw_user_meta_data, aud, role) values
  ('a7000000-0000-0000-0000-0000000000a7', 'xa@example.test', '{"username":"any-maker-a"}', 'authenticated', 'authenticated');
update public.profiles set trust_level = 'verified' where id = 'a7000000-0000-0000-0000-0000000000a7';
update public.platform_settings set value = 'true' where key in ('files.hosting_enabled', 'files.allow_any_type');
update public.platform_settings set value = '50' where key = 'files.max_per_version';
insert into public.products (id, owner_id, title, tagline, kinds, platforms) values
  ('f7000000-0000-0000-0000-0000000000f7', 'a7000000-0000-0000-0000-0000000000a7', 'Any Type', 'Checks every file type here', '{scripts}', '{windows}');
insert into public.product_versions (product_id, version) values ('f7000000-0000-0000-0000-0000000000f7', '1.0.0');
create or replace function pg_temp.up(n text) returns text language sql as $$
  select 'select * from public.begin_file_upload(''f7000000-0000-0000-0000-0000000000f7'', ' || quote_literal(n) || ', 100)';
$$;
select set_config('role', 'authenticated', true), set_config('request.jwt.claims', '{"sub":"a7000000-0000-0000-0000-0000000000a7","role":"authenticated"}', true) \gset
select lives_ok(pg_temp.up('strategy.pine'), 'TradingView Pine script');
select lives_ok(pg_temp.up('robot.mq5'), 'MetaTrader code');
select lives_ok(pg_temp.up('main.py'), 'Python');
select lives_ok(pg_temp.up('App.kt'), 'Kotlin');
select lives_ok(pg_temp.up('demo.mp4'), 'video');
select lives_ok(pg_temp.up('Dockerfile'), 'a file without an ending');
select throws_ok(pg_temp.up('invoice.pdf.lnk'), '22023', null, 'a shortcut that hides another file is refused');
select throws_ok(pg_temp.up('saver.SCR'), '22023', null, 'capital letters do not get around the block');
reset role;
update public.platform_settings set value = 'false' where key = 'files.allow_any_type';
select set_config('role', 'authenticated', true) \gset
select throws_ok(pg_temp.up('strategy2.pine'), '22023', null, 'switch off: the old list applies');
select lives_ok(pg_temp.up('ok.zip'), 'switch off: listed types still work');
reset role;
select ok((select value ? 'ps1' and value ? 'exe' from public.platform_settings where key = 'files.executable_extensions'), 'scripts count as programs');
select * from finish();
rollback;
