-- RLS + rules for the Phase 2 catalogue. Run: npx supabase test db
begin;
create extension if not exists pgtap with schema extensions;
select plan(26);

-- fixtures: maker A (new), reviewer B (old account), newcomer C, moderator M
insert into auth.users (id, email, raw_user_meta_data, aud, role) values
  ('a0000000-0000-0000-0000-00000000000a', 'a@example.test', '{"username":"cat-maker-a"}', 'authenticated', 'authenticated'),
  ('b0000000-0000-0000-0000-00000000000b', 'b@example.test', '{"username":"cat-user-b"}', 'authenticated', 'authenticated'),
  ('c0000000-0000-0000-0000-00000000000c', 'c@example.test', '{"username":"cat-user-c"}', 'authenticated', 'authenticated'),
  ('d0000000-0000-0000-0000-00000000000d', 'm@example.test', '{"username":"cat-mod-m"}', 'authenticated', 'authenticated');
update public.profiles set created_at = now() - interval '10 days'
 where id in ('a0000000-0000-0000-0000-00000000000a', 'b0000000-0000-0000-0000-00000000000b', 'd0000000-0000-0000-0000-00000000000d');
insert into public.user_roles (user_id, role) values ('d0000000-0000-0000-0000-00000000000d', 'moderator');

create or replace function pg_temp.act_as(uid uuid) returns void language sql as $$
  select set_config('role', 'authenticated', true),
         set_config('request.jwt.claims', json_build_object('sub', uid, 'role', 'authenticated')::text, true);
$$;
create or replace function pg_temp.act_as_anon() returns void language sql as $$
  select set_config('role', 'anon', true), set_config('request.jwt.claims', '{"role":"anon"}', true);
$$;
create or replace function pg_temp.pid() returns uuid language sql security definer as $$
  select id from public.products where title = 'Cat Ledger Pro';
$$;
create or replace function pg_temp.vid() returns uuid language sql security definer as $$
  select v.id from public.product_versions v join public.products p on p.id = v.product_id where p.title = 'Cat Ledger Pro';
$$;

-- ---------- maker A creates a draft ----------
select pg_temp.act_as('a0000000-0000-0000-0000-00000000000a');
select lives_ok($$ insert into public.products (owner_id, title, tagline, kinds, platforms) values
  ('a0000000-0000-0000-0000-00000000000a', 'Cat Ledger Pro', 'Keeps shop credit offline', '{desktop}', '{windows}') $$,
  'a maker can create a draft');
select is((select slug::text from public.products where id = pg_temp.pid()), 'cat-ledger-pro', 'the database makes the web address (slug)');
select is((select glyph from public.products where id = pg_temp.pid()), 'CL', 'the database makes the logo letters');
select throws_ok($$ insert into public.products (owner_id, title) values ('b0000000-0000-0000-0000-00000000000b', 'Fake') $$,
  '42501', null, 'nobody can create software in someone else''s name');
select throws_ok($$ update public.products set status = 'published' where title = 'Cat Ledger Pro' $$,
  '42501', null, 'a maker cannot publish by changing the status directly');
select throws_ok($$ update public.products set rating_avg = 5 where title = 'Cat Ledger Pro' $$,
  '42501', null, 'a maker cannot set their own rating');

-- ---------- drafts are private ----------
select pg_temp.act_as_anon();
select is((select count(*)::int from public.products where title = 'Cat Ledger Pro'), 0, 'visitors cannot see drafts');
select pg_temp.act_as('b0000000-0000-0000-0000-00000000000b');
select is((select count(*)::int from public.products where title = 'Cat Ledger Pro'), 0, 'other users cannot see drafts');

-- ---------- version + link ----------
select pg_temp.act_as('a0000000-0000-0000-0000-00000000000a');
insert into public.product_versions (product_id, version, release_notes) values (pg_temp.pid(), '1.0.0', 'First release');
select pg_temp.act_as('b0000000-0000-0000-0000-00000000000b');
select throws_ok(format($$ insert into public.external_links (version_id, kind, url) values (%L, 'website', 'https://evil.example') $$, pg_temp.vid()),
  '42501', null, 'nobody can add a download link to someone else''s software');
select pg_temp.act_as('a0000000-0000-0000-0000-00000000000a');
select throws_ok(format($$ select public.submit_product(%L, true) $$, pg_temp.pid()), '22023', null,
  'incomplete software cannot be submitted');
select throws_ok(format($$ insert into public.external_links (version_id, kind, url)
  select id, 'website', 'http://not-https.example' from public.product_versions where product_id = %L $$, pg_temp.pid()),
  '23514', null, 'download links must use https');
insert into public.external_links (version_id, kind, url)
  select id, 'github_releases', 'https://github.com/example/cat-ledger/releases' from public.product_versions where product_id = pg_temp.pid();
update public.products set category_id = (select id from public.categories where slug = 'business'),
       license_type = 'MIT', build_method = 'ai_assisted', description = 'Offline credit book for small shops.'
 where id = pg_temp.pid();
select lives_ok(format($$ select public.set_product_tags(%L, array['Accounting', 'offline', 'urdu']) $$, pg_temp.pid()), 'a maker can tag their software');
select throws_ok(format($$ select public.submit_product(%L, false) $$, pg_temp.pid()), '22023', null,
  'submitting requires the "I own this" confirmation');
select is((select public.submit_product(pg_temp.pid(), true))::text, 'in_review', 'a new maker''s software waits for review');

select pg_temp.act_as_anon();
select is((select count(*)::int from public.products where title = 'Cat Ledger Pro'), 0, 'software in review is not public');

-- ---------- moderation ----------
select pg_temp.act_as('b0000000-0000-0000-0000-00000000000b');
select throws_ok(format($$ select public.moderate_product(%L, 'approve') $$, pg_temp.pid()), '42501', null, 'normal users cannot approve');
select pg_temp.act_as('d0000000-0000-0000-0000-00000000000d');
select is((select public.moderate_product(pg_temp.pid(), 'approve'))::text, 'published', 'a moderator can approve');

select pg_temp.act_as_anon();
select is((select count(*)::int from public.external_links l join public.product_versions v on v.id = l.version_id where v.product_id = pg_temp.pid()), 1,
  'visitors see the download link once published');
select ok(exists (select 1 from public.search_products('cat ledger') where id = pg_temp.pid()), 'search finds it by name');
select ok(exists (select 1 from public.search_products('accounting') where id = pg_temp.pid()), 'search finds it by tag');

-- ---------- reviews ----------
select pg_temp.act_as('a0000000-0000-0000-0000-00000000000a');
select throws_ok(format($$ insert into public.reviews (product_id, author_id, rating) values (%L, 'a0000000-0000-0000-0000-00000000000a', 5) $$, pg_temp.pid()),
  '42501', null, 'makers cannot review their own software');
select pg_temp.act_as('c0000000-0000-0000-0000-00000000000c');
select throws_ok(format($$ insert into public.reviews (product_id, author_id, rating) values (%L, 'c0000000-0000-0000-0000-00000000000c', 1) $$, pg_temp.pid()),
  '42501', null, 'brand-new accounts cannot review yet');
select pg_temp.act_as('b0000000-0000-0000-0000-00000000000b');
insert into public.reviews (product_id, author_id, rating, body) values (pg_temp.pid(), 'b0000000-0000-0000-0000-00000000000b', 4, 'Works well.');
select is((select rating_avg::text || '/' || review_count from public.products where id = pg_temp.pid()), '4.0/1', 'the rating is updated automatically');
select throws_ok(format($$ insert into public.reviews (product_id, author_id, rating) values (%L, 'b0000000-0000-0000-0000-00000000000b', 5) $$, pg_temp.pid()),
  '23505', null, 'one review per person per software');
select throws_ok($$ insert into public.review_helpful_votes (review_id, user_id)
  select id, 'b0000000-0000-0000-0000-00000000000b' from public.reviews where body = 'Works well.' $$,
  '42501', null, 'you cannot mark your own review as helpful');

-- ---------- bookmarks ----------
insert into public.bookmarks (user_id, product_id) values ('b0000000-0000-0000-0000-00000000000b', pg_temp.pid());
select pg_temp.act_as('a0000000-0000-0000-0000-00000000000a');
select is((select count(*)::int from public.bookmarks where user_id = 'b0000000-0000-0000-0000-00000000000b'), 0, 'bookmarks are private');

select * from finish();
rollback;
