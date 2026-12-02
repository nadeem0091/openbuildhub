-- Idea Board rules. Run: npx supabase test db
begin;
create extension if not exists pgtap with schema extensions;
select plan(36);

insert into auth.users (id, email, raw_user_meta_data, aud, role) values
  ('a2000000-0000-0000-0000-0000000000a2', 'ia@example.test', '{"username":"idea-owner-a"}', 'authenticated', 'authenticated'),
  ('b2000000-0000-0000-0000-0000000000b2', 'ib@example.test', '{"username":"idea-builder-b"}', 'authenticated', 'authenticated'),
  ('c2000000-0000-0000-0000-0000000000c2', 'ic@example.test', '{"username":"idea-other-c"}', 'authenticated', 'authenticated'),
  ('d2000000-0000-0000-0000-0000000000d2', 'id@example.test', '{"username":"idea-mod-d"}', 'authenticated', 'authenticated');
insert into public.user_roles (user_id, role) values ('d2000000-0000-0000-0000-0000000000d2', 'moderator');
-- B already has one published and one draft product
insert into public.products (id, owner_id, title, tagline, kinds, platforms, status) values
  ('e2000000-0000-0000-0000-0000000000e1', 'b2000000-0000-0000-0000-0000000000b2', 'Voice Notes Reader', 'Reads voice notes as text offline', '{mobile}', '{android}', 'published'),
  ('e2000000-0000-0000-0000-0000000000e2', 'b2000000-0000-0000-0000-0000000000b2', 'Unfinished Thing', 'Not published yet at all', '{mobile}', '{android}', 'draft');

create or replace function pg_temp.act_as(uid uuid) returns void language sql as $$
  select set_config('role', 'authenticated', true),
         set_config('request.jwt.claims', json_build_object('sub', uid, 'role', 'authenticated')::text, true);
$$;
create or replace function pg_temp.act_as_anon() returns void language sql as $$
  select set_config('role', 'anon', true), set_config('request.jwt.claims', '{"role":"anon"}', true);
$$;
create or replace function pg_temp.iid(s text) returns uuid language sql security definer as $$ select id from public.ideas where slug = s::extensions.citext; $$;
create or replace function pg_temp.prop(maker uuid) returns uuid language sql security definer as $$
  select id from public.idea_proposals where maker_id = maker and idea_id = pg_temp.iid('voice-notes-to-urdu-text');
$$;
create or replace function pg_temp.idea(s text) returns public.ideas language sql security definer as $$ select * from public.ideas where slug = s::extensions.citext; $$;

-- ---------- posting ----------
select pg_temp.act_as_anon();
select throws_ok($$ select public.create_idea('Anonymous idea here', 'Visitors cannot post ideas without an account.', '', '{a}', '{}', '{}', '', false) $$,
  '42501', null, 'visitors cannot post ideas');
select pg_temp.act_as('a2000000-0000-0000-0000-0000000000a2');
select is(public.create_idea('Voice notes to Urdu text', 'Long WhatsApp voice notes are hard to follow in meetings.', 'Share a note, get text.',
  array['Share from WhatsApp', '  ', 'Runs on the phone'], '{}', '{android}', 'Anyone', true), 'voice-notes-to-urdu-text', 'a user posts an idea and gets its web address');
select is((pg_temp.idea('voice-notes-to-urdu-text')).must_have, array['Share from WhatsApp', 'Runs on the phone'], 'empty must-have lines are dropped');
select throws_ok($$ insert into public.ideas (creator_id, slug, title, problem, must_have) values ('a2000000-0000-0000-0000-0000000000a2', 'x', 'Direct insert', 'Skipping the rules is not allowed here.', '{a}') $$,
  '42501', null, 'ideas cannot be inserted directly');
select lives_ok($$ select public.create_idea('Second idea for testing', 'This is the second idea of the day for this user.', '', '{a}', '{}', '{}', '', false) $$, 'second idea');
select lives_ok($$ select public.create_idea('Third idea for testing', 'This is the third idea of the day for this user.', '', '{a}', '{}', '{}', '', false) $$, 'third idea');
select throws_ok($$ select public.create_idea('Fourth idea for testing', 'New members can post three ideas per day only.', '', '{a}', '{}', '{}', '', false) $$,
  '54000', null, 'the daily idea limit for new members applies');
select ok(exists (select 1 from public.similar_ideas('Voice note to Urdu text') where slug = 'voice-notes-to-urdu-text'), 'similar ideas are found before posting');

-- ---------- votes ----------
select throws_ok(format($$ select * from public.toggle_idea_vote(%L) $$, pg_temp.iid('voice-notes-to-urdu-text')), '22023', null, 'you cannot vote for your own idea');
select pg_temp.act_as('c2000000-0000-0000-0000-0000000000c2');
select is((select votes from public.toggle_idea_vote(pg_temp.iid('voice-notes-to-urdu-text'))), 1, 'another person upvotes');
select is((select votes from public.toggle_idea_vote(pg_temp.iid('voice-notes-to-urdu-text'))), 0, 'voting again removes the vote');
select is((select votes from public.toggle_idea_vote(pg_temp.iid('voice-notes-to-urdu-text'))), 1, 'and can vote again');
select throws_ok(format($$ insert into public.idea_votes (idea_id, user_id) values (%L, 'c2000000-0000-0000-0000-0000000000c2') $$, pg_temp.iid('voice-notes-to-urdu-text')),
  '42501', null, 'votes cannot be inserted directly (no double voting)');
select throws_ok(format($$ update public.ideas set upvote_count = 9999 where id = %L $$, pg_temp.iid('voice-notes-to-urdu-text')),
  '42501', null, 'nobody can change vote counts or status directly');

-- ---------- proposals and builder ----------
select pg_temp.act_as('a2000000-0000-0000-0000-0000000000a2');
select throws_ok(format($$ select public.send_proposal(%L, 'I will build my own idea myself, quickly.', 'Kotlin', '2 weeks') $$, pg_temp.iid('voice-notes-to-urdu-text')),
  '22023', null, 'the owner cannot propose on their own idea');
select pg_temp.act_as('b2000000-0000-0000-0000-0000000000b2');
select isnt(public.send_proposal(pg_temp.iid('voice-notes-to-urdu-text'), 'On-device speech model, nothing uploaded anywhere.', 'Kotlin + whisper.cpp', '8 weeks'), null, 'a maker sends a proposal');
select is((pg_temp.idea('voice-notes-to-urdu-text')).status::text, 'receiving_proposals', 'the idea now receives proposals');
select pg_temp.act_as('c2000000-0000-0000-0000-0000000000c2');
select lives_ok(format($$ select public.send_proposal(%L, 'Cloud transcription with a small free quota.', 'Flutter', '3 weeks') $$, pg_temp.iid('voice-notes-to-urdu-text')), 'a second maker proposes');
select throws_ok(format($$ select public.select_builder(%L) $$, pg_temp.prop('b2000000-0000-0000-0000-0000000000b2')), '42501', null, 'only the idea owner chooses the builder');
select pg_temp.act_as('a2000000-0000-0000-0000-0000000000a2');
select lives_ok(format($$ select public.select_builder(%L) $$, pg_temp.prop('b2000000-0000-0000-0000-0000000000b2')), 'the owner chooses a builder');
select is((pg_temp.idea('voice-notes-to-urdu-text')).status::text, 'builder_selected', 'the idea shows the builder is chosen');

-- ---------- progress and completion ----------
select pg_temp.act_as('c2000000-0000-0000-0000-0000000000c2');
select throws_ok(format($$ select public.post_idea_update(%L, 'Pretending to be the builder.', 50) $$, pg_temp.iid('voice-notes-to-urdu-text')), '42501', null, 'only the selected builder posts updates');
select pg_temp.act_as('b2000000-0000-0000-0000-0000000000b2');
select lives_ok(format($$ select public.post_idea_update(%L, 'Beta ready, please test it.', 80, 'https://example.com/beta') $$, pg_temp.iid('voice-notes-to-urdu-text')), 'the builder posts progress with a beta link');
select is((pg_temp.idea('voice-notes-to-urdu-text')).status::text, 'beta', 'a beta link moves the idea to beta');
select throws_ok(format($$ select public.complete_idea(%L, 'e2000000-0000-0000-0000-0000000000e2') $$, pg_temp.iid('voice-notes-to-urdu-text')), '22023', null, 'unpublished software cannot complete an idea');
select lives_ok(format($$ select public.complete_idea(%L, 'e2000000-0000-0000-0000-0000000000e1') $$, pg_temp.iid('voice-notes-to-urdu-text')), 'the builder links the published software');
select is((pg_temp.idea('voice-notes-to-urdu-text')).status::text, 'completed', 'the idea is completed');

-- ---------- comments ----------
select pg_temp.act_as('c2000000-0000-0000-0000-0000000000c2');
select throws_ok(format($$ insert into public.comments (idea_id, author_id, body) values (%L, 'a2000000-0000-0000-0000-0000000000a2', 'In someone else''s name') $$, pg_temp.iid('voice-notes-to-urdu-text')),
  '42501', null, 'nobody can comment in someone else''s name');
select lives_ok(format($$ insert into public.comments (idea_id, body) values (%L, 'Works great on my phone!') $$, pg_temp.iid('voice-notes-to-urdu-text')), 'a user comments');

-- ---------- 30-day release ----------
select pg_temp.act_as('c2000000-0000-0000-0000-0000000000c2');
select lives_ok($$ select public.send_proposal(pg_temp.iid('second-idea-for-testing'), 'I can build this one in a weekend.', 'Python', '1 week') $$, 'setup: proposal');
select pg_temp.act_as('a2000000-0000-0000-0000-0000000000a2');
select lives_ok($$ select public.select_builder((select id from public.idea_proposals where idea_id = pg_temp.iid('second-idea-for-testing'))) $$, 'setup: builder chosen');
reset role;
update public.ideas set selection_expires_at = now() - interval '1 day' where id = pg_temp.iid('second-idea-for-testing');
select lives_ok($$ select public.run_idea_housekeeping() $$, 'the daily job runs');
select is((pg_temp.idea('second-idea-for-testing')).status::text, 'receiving_proposals', 'a silent builder is released after 30 days and the idea reopens');

-- ---------- moderators merge duplicates ----------
select pg_temp.act_as('c2000000-0000-0000-0000-0000000000c2');
select lives_ok($$ select public.toggle_idea_vote(pg_temp.iid('third-idea-for-testing')) $$, 'setup: vote on the duplicate');
select pg_temp.act_as('d2000000-0000-0000-0000-0000000000d2');
select lives_ok(format($$ select public.moderate_idea(%L, 'merge', 'same idea', %L) $$, pg_temp.iid('third-idea-for-testing'), pg_temp.iid('second-idea-for-testing')), 'a moderator merges a duplicate');
select is((pg_temp.idea('second-idea-for-testing')).upvote_count, 1, 'the votes move to the idea that stays');

select * from finish();
rollback;
