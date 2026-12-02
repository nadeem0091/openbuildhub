-- =====================================================================
-- Phase 4: Idea Board
-- ideas, one vote per person, proposals, builder selection with a 30-day
-- release rule, progress updates, alternative solutions, comments.
-- Users never write status/counters directly: every rule lives in a
-- security-definer function, and RLS only allows reading.
-- =====================================================================

create type public.idea_status as enum (
  'open', 'receiving_proposals', 'builder_selected', 'in_progress', 'beta', 'completed',
  'expired', 'closed', 'cancelled'
);
create type public.proposal_status as enum ('active', 'selected', 'released', 'withdrawn', 'hidden');

-- ---------------------------------------------------------------------
-- ideas
-- ---------------------------------------------------------------------
create table public.ideas (
  id                   uuid primary key default gen_random_uuid(),
  creator_id           uuid not null references public.profiles (id) on delete cascade,
  slug                 extensions.citext not null unique,
  title                text not null check (char_length(btrim(title)) between 6 and 90),
  problem              text not null check (char_length(btrim(problem)) between 20 and 2000),
  wants                text not null default '' check (char_length(wants) <= 2000),
  must_have            text[] not null check (cardinality(must_have) between 1 and 8),
  nice_to_have         text[] not null default '{}' check (cardinality(nice_to_have) <= 8),
  platforms            text[] not null default '{}' check (platforms <@ array['windows','macos','linux','android','ios','web']::text[]),
  audience             text not null default '' check (char_length(audience) <= 200),
  wants_to_help        boolean not null default false,
  visibility           text not null default 'public' check (visibility in ('public', 'unlisted')),
  status               public.idea_status not null default 'open',
  upvote_count         integer not null default 0,
  comment_count        integer not null default 0,
  proposal_count       integer not null default 0,
  selected_proposal_id uuid,
  selected_at          timestamptz,
  last_update_at       timestamptz,
  selection_expires_at timestamptz,
  completed_product_id uuid references public.products (id) on delete set null,
  completed_at         timestamptz,
  merged_into_id       uuid references public.ideas (id) on delete set null,
  closed_reason        text,
  ai_blueprint         jsonb,          -- Later feature (flag features.ai_blueprint); column only
  search_vector        tsvector,
  created_at           timestamptz not null default now(),
  updated_at           timestamptz not null default now()
);
create index ideas_status_idx on public.ideas (status, upvote_count desc);
create index ideas_created_idx on public.ideas (created_at desc);
create index ideas_creator_idx on public.ideas (creator_id);
create index ideas_search_idx on public.ideas using gin (search_vector);
create index ideas_title_trgm_idx on public.ideas using gin (title extensions.gin_trgm_ops);
create index ideas_completed_product_idx on public.ideas (completed_product_id);

create or replace function private.ideas_before_write()
returns trigger
language plpgsql
set search_path = ''
as $$
declare
  base text;
  candidate text;
begin
  if tg_op = 'INSERT' then
    base := left(btrim(regexp_replace(lower(new.title), '[^a-z0-9]+', '-', 'g'), '-'), 60);
    if char_length(base) < 1 then base := 'idea'; end if;
    candidate := base;
    while exists (select 1 from public.ideas where slug = candidate::extensions.citext) loop
      candidate := base || '-' || substr(md5(random()::text), 1, 4);
    end loop;
    new.slug := candidate;
  end if;
  new.search_vector :=
    setweight(to_tsvector('simple', coalesce(new.title, '')), 'A') ||
    setweight(to_tsvector('english', coalesce(new.problem, '')), 'B') ||
    setweight(to_tsvector('english', coalesce(new.wants, '') || ' ' || array_to_string(new.must_have, ' ')), 'C');
  return new;
end;
$$;
create trigger ideas_before_write before insert or update on public.ideas
  for each row execute function private.ideas_before_write();
create trigger ideas_touch before update on public.ideas
  for each row execute function private.touch_updated_at();

-- ---------------------------------------------------------------------
-- votes, proposals, updates, solutions, comments
-- ---------------------------------------------------------------------
create table public.idea_votes (
  idea_id    uuid not null references public.ideas (id) on delete cascade,
  user_id    uuid not null references public.profiles (id) on delete cascade,
  created_at timestamptz not null default now(),
  primary key (idea_id, user_id)
);
create index idea_votes_user_idx on public.idea_votes (user_id);

create table public.idea_proposals (
  id            uuid primary key default gen_random_uuid(),
  idea_id       uuid not null references public.ideas (id) on delete cascade,
  maker_id      uuid not null references public.profiles (id) on delete cascade,
  approach      text not null check (char_length(btrim(approach)) between 20 and 2000),
  stack         text not null check (char_length(btrim(stack)) between 2 and 120),
  estimate      text not null check (char_length(btrim(estimate)) between 1 and 60),
  past_work_url text check (past_work_url ~ '^https://\S+$' and char_length(past_work_url) <= 300),
  status        public.proposal_status not null default 'active',
  created_at    timestamptz not null default now(),
  updated_at    timestamptz not null default now(),
  unique (idea_id, maker_id)
);
create index idea_proposals_maker_idx on public.idea_proposals (maker_id);
create trigger idea_proposals_touch before update on public.idea_proposals
  for each row execute function private.touch_updated_at();
alter table public.ideas add constraint ideas_selected_proposal_fk
  foreign key (selected_proposal_id) references public.idea_proposals (id) on delete set null;

create table public.idea_updates (
  id         uuid primary key default gen_random_uuid(),
  idea_id    uuid not null references public.ideas (id) on delete cascade,
  author_id  uuid not null references public.profiles (id) on delete cascade,
  body       text not null check (char_length(btrim(body)) between 5 and 2000),
  progress   smallint not null check (progress between 0 and 100),
  beta_url   text check (beta_url ~ '^https://\S+$' and char_length(beta_url) <= 300),
  is_hidden  boolean not null default false,
  created_at timestamptz not null default now()
);
create index idea_updates_idea_idx on public.idea_updates (idea_id, created_at);

-- other makers' software that also solves the idea (ideas are never "locked away")
create table public.idea_solutions (
  idea_id    uuid not null references public.ideas (id) on delete cascade,
  product_id uuid not null references public.products (id) on delete cascade,
  added_by   uuid not null references public.profiles (id) on delete cascade,
  created_at timestamptz not null default now(),
  primary key (idea_id, product_id)
);

create table public.comments (
  id         uuid primary key default gen_random_uuid(),
  idea_id    uuid references public.ideas (id) on delete cascade,
  product_id uuid references public.products (id) on delete cascade,
  author_id  uuid not null references public.profiles (id) on delete cascade,
  body       text not null check (char_length(btrim(body)) between 2 and 2000),
  status     public.review_status not null default 'visible',
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now(),
  check ((idea_id is null) <> (product_id is null))
);
create index comments_idea_idx on public.comments (idea_id, created_at);
create index comments_product_idx on public.comments (product_id, created_at);
create index comments_author_day_idx on public.comments (author_id, created_at);
create trigger comments_touch before update on public.comments
  for each row execute function private.touch_updated_at();

-- counters kept by the database
create or replace function private.refresh_idea_counts()
returns trigger
language plpgsql
security definer
set search_path = ''
as $$
declare
  iid uuid := coalesce(new.idea_id, old.idea_id);
begin
  if iid is null then return null; end if;
  if tg_table_name = 'idea_votes' then
    -- step by one (cheap, and keeps imported counts correct)
    update public.ideas set upvote_count = greatest(0, upvote_count + case when tg_op = 'INSERT' then 1 else -1 end) where id = iid;
    return null;
  end if;
  update public.ideas set
    comment_count = (select count(*) from public.comments c where c.idea_id = iid and c.status = 'visible'),
    proposal_count = (select count(*) from public.idea_proposals p where p.idea_id = iid and p.status in ('active', 'selected', 'released'))
  where id = iid;
  return null;
end;
$$;
create trigger idea_votes_count after insert or delete on public.idea_votes
  for each row execute function private.refresh_idea_counts();
create trigger idea_comments_count after insert or update of status or delete on public.comments
  for each row execute function private.refresh_idea_counts();
create trigger idea_proposals_count after insert or update of status or delete on public.idea_proposals
  for each row execute function private.refresh_idea_counts();

-- comments: only the body is yours to write; daily limit; not on closed ideas
create or replace function private.comments_guard()
returns trigger
language plpgsql
security definer
set search_path = ''
as $$
begin
  if tg_op = 'INSERT' then
    if (select is_suspended from public.profiles where id = new.author_id) then
      raise exception 'account suspended' using errcode = '42501';
    end if;
    if (select count(*) from public.comments where author_id = new.author_id and created_at > now() - interval '1 day') >= 50 then
      raise exception 'too many comments today' using errcode = '54000';
    end if;
    if new.idea_id is not null and not exists (
         select 1 from public.ideas where id = new.idea_id and status not in ('closed', 'cancelled')) then
      raise exception 'comments are closed' using errcode = '22023';
    end if;
    if new.product_id is not null and not exists (select 1 from public.products where id = new.product_id and status = 'published') then
      raise exception 'comments are closed' using errcode = '22023';
    end if;
    new.status := 'visible';
  end if;
  return new;
end;
$$;
create trigger comments_guard before insert on public.comments
  for each row execute function private.comments_guard();

insert into public.platform_settings (key, value, is_public, description) values
  ('ideas.expire_after_days', '90', true, 'Open ideas with no proposals expire after this many days (they can be reopened)'),
  ('ideas.similar_threshold', '0.25', true, 'How similar a title must be to show the "similar ideas" warning')
on conflict (key) do nothing;

-- =====================================================================
-- Privileges + RLS: everyone reads public things; writes go through functions
-- (comments and votes excepted, guarded by RLS + triggers).
-- =====================================================================
revoke all on public.ideas, public.idea_votes, public.idea_proposals, public.idea_updates, public.idea_solutions, public.comments
  from anon, authenticated;
grant select on public.ideas, public.idea_proposals, public.idea_updates, public.idea_solutions, public.comments to anon, authenticated;
grant select on public.idea_votes to authenticated;
grant insert (idea_id, product_id, body) on public.comments to authenticated;
grant update (body) on public.comments to authenticated;
grant delete on public.comments to authenticated;
grant select, insert, update, delete on public.ideas, public.idea_votes, public.idea_proposals, public.idea_updates,
  public.idea_solutions, public.comments to service_role;

alter table public.ideas enable row level security;
alter table public.idea_votes enable row level security;
alter table public.idea_proposals enable row level security;
alter table public.idea_updates enable row level security;
alter table public.idea_solutions enable row level security;
alter table public.comments enable row level security;

create policy "ideas are public" on public.ideas for select to anon, authenticated using (true);
create policy "own votes" on public.idea_votes for select to authenticated using (user_id = (select auth.uid()) or (select private.is_moderator()));
create policy "visible proposals" on public.idea_proposals for select to anon, authenticated
  using (status <> 'hidden' or maker_id = (select auth.uid()) or (select private.is_moderator()));
create policy "visible updates" on public.idea_updates for select to anon, authenticated
  using (not is_hidden or author_id = (select auth.uid()) or (select private.is_moderator()));
create policy "solutions are public" on public.idea_solutions for select to anon, authenticated using (true);
create policy "visible comments" on public.comments for select to anon, authenticated
  using (status = 'visible' or author_id = (select auth.uid()) or (select private.is_moderator()));
create policy "write own comment" on public.comments for insert to authenticated
  with check (author_id = (select auth.uid()));
create policy "edit own comment" on public.comments for update to authenticated
  using (author_id = (select auth.uid())) with check (author_id = (select auth.uid()));
create policy "delete own comment" on public.comments for delete to authenticated
  using (author_id = (select auth.uid()) or (select private.is_moderator()));
-- author_id is filled in by default from the session (never from the browser)
alter table public.comments alter column author_id set default auth.uid();

-- =====================================================================
-- Functions
-- =====================================================================
create or replace function private.me_active()
returns public.profiles
language plpgsql stable security definer set search_path = ''
as $$
declare
  me public.profiles;
begin
  select * into me from public.profiles where id = auth.uid();
  if not found then raise exception 'sign in first' using errcode = '42501'; end if;
  if me.is_suspended then raise exception 'account suspended' using errcode = '42501'; end if;
  return me;
end;
$$;

/** Similar ideas for the "maybe this already exists" warning (title trigram similarity). */
create or replace function public.similar_ideas(q text)
returns table (slug text, title text, upvote_count integer, status public.idea_status, score real)
language sql stable security definer set search_path = ''
as $$
  select i.slug::text, i.title, i.upvote_count, i.status, extensions.similarity(i.title, q) as score
  from public.ideas i
  where char_length(btrim(q)) >= 6 and i.visibility = 'public' and i.status not in ('closed', 'cancelled')
    and extensions.similarity(i.title, q) >= coalesce((select (value #>> '{}')::real from public.platform_settings where key = 'ideas.similar_threshold'), 0.25)
  order by score desc, i.upvote_count desc
  limit 5;
$$;

create or replace function public.create_idea(
  title text, problem text, wants text, must_have text[], nice_to_have text[], platforms text[],
  audience text, wants_to_help boolean, visibility text default 'public'
)
returns text   -- the new slug
language plpgsql
security definer
set search_path = ''
as $$
declare
  me public.profiles := private.me_active();
  per_day int;
  clean_must text[];
  clean_nice text[];
  new_slug text;
begin
  per_day := coalesce((select (value ->> me.trust_level::text)::int from public.platform_settings where key = 'limits.ideas_per_day'), 3);
  if (select count(*) from public.ideas where creator_id = me.id and created_at > now() - interval '1 day') >= per_day then
    raise exception 'daily idea limit' using errcode = '54000';
  end if;
  select coalesce(array_agg(left(btrim(x), 120)), '{}') into clean_must from unnest(must_have) x where btrim(x) <> '';
  select coalesce(array_agg(left(btrim(x), 120)), '{}') into clean_nice from unnest(coalesce(nice_to_have, '{}')) x where btrim(x) <> '';
  insert into public.ideas (creator_id, title, problem, wants, must_have, nice_to_have, platforms, audience, wants_to_help, visibility)
  values (me.id, btrim(title), btrim(problem), btrim(coalesce(wants, '')), clean_must, clean_nice,
          coalesce(platforms, '{}'), btrim(coalesce(audience, '')), coalesce(wants_to_help, false), coalesce(visibility, 'public'))
  returning slug::text into new_slug;
  return new_slug;
end;
$$;

/** One vote per person per idea; voting again removes it. You can't vote for your own idea. */
create or replace function public.toggle_idea_vote(iid uuid)
returns table (voted boolean, votes integer)
language plpgsql
security definer
set search_path = ''
as $$
#variable_conflict use_column
declare
  me public.profiles := private.me_active();
  i public.ideas;
begin
  select * into i from public.ideas where id = iid;
  if not found or i.status in ('closed', 'cancelled') then raise exception 'idea not open' using errcode = '22023'; end if;
  if i.creator_id = me.id then raise exception 'own idea' using errcode = '22023'; end if;
  if exists (select 1 from public.idea_votes v where v.idea_id = iid and v.user_id = me.id) then
    delete from public.idea_votes v where v.idea_id = iid and v.user_id = me.id;
    return query select false, (select upvote_count from public.ideas where id = iid);
  else
    insert into public.idea_votes (idea_id, user_id) values (iid, me.id);
    return query select true, (select upvote_count from public.ideas where id = iid);
  end if;
end;
$$;

/** A maker offers to build it (one proposal per maker; can be edited while active). */
create or replace function public.send_proposal(iid uuid, approach text, stack text, estimate text, past_work_url text default null)
returns uuid
language plpgsql
security definer
set search_path = ''
as $$
declare
  me public.profiles := private.me_active();
  i public.ideas;
  pid uuid;
begin
  select * into i from public.ideas where id = iid for update;
  if not found or i.status not in ('open', 'receiving_proposals') then raise exception 'not taking proposals' using errcode = '22023'; end if;
  if i.creator_id = me.id then raise exception 'own idea' using errcode = '22023'; end if;
  insert into public.idea_proposals (idea_id, maker_id, approach, stack, estimate, past_work_url)
  values (iid, me.id, btrim(approach), btrim(stack), btrim(estimate), nullif(btrim(coalesce(past_work_url, '')), ''))
  on conflict (idea_id, maker_id) do update
    set approach = excluded.approach, stack = excluded.stack, estimate = excluded.estimate, past_work_url = excluded.past_work_url,
        status = case when public.idea_proposals.status = 'withdrawn' then 'active'::public.proposal_status else public.idea_proposals.status end
    where public.idea_proposals.status in ('active', 'withdrawn')
  returning id into pid;
  if pid is null then raise exception 'proposal locked' using errcode = '22023'; end if;
  if i.status = 'open' then update public.ideas set status = 'receiving_proposals' where id = iid; end if;
  return pid;
end;
$$;

create or replace function public.withdraw_proposal(pid uuid)
returns void
language plpgsql
security definer
set search_path = ''
as $$
declare
  p public.idea_proposals;
begin
  select * into p from public.idea_proposals where id = pid for update;
  if not found or p.maker_id <> auth.uid() then raise exception 'not your proposal' using errcode = '42501'; end if;
  if p.status <> 'active' then raise exception 'cannot withdraw' using errcode = '22023'; end if;
  update public.idea_proposals set status = 'withdrawn' where id = pid;
end;
$$;

/** The idea owner chooses one builder. The selection lasts while updates keep coming. */
create or replace function public.select_builder(pid uuid)
returns void
language plpgsql
security definer
set search_path = ''
as $$
declare
  p public.idea_proposals;
  i public.ideas;
  days int := coalesce((select (value #>> '{}')::int from public.platform_settings where key = 'ideas.release_after_days'), 30);
begin
  perform private.me_active();
  select * into p from public.idea_proposals where id = pid;
  if not found then raise exception 'unknown proposal' using errcode = 'P0002'; end if;
  select * into i from public.ideas where id = p.idea_id for update;
  if i.creator_id <> auth.uid() then raise exception 'only the idea owner chooses' using errcode = '42501'; end if;
  if i.status not in ('open', 'receiving_proposals') then raise exception 'builder already chosen' using errcode = '22023'; end if;
  if p.status <> 'active' then raise exception 'proposal not active' using errcode = '22023'; end if;
  update public.idea_proposals set status = 'selected' where id = pid;
  update public.ideas set status = 'builder_selected', selected_proposal_id = pid, selected_at = now(),
         last_update_at = now(), selection_expires_at = now() + make_interval(days => days)
   where id = i.id;
  insert into public.audit_logs (actor_id, action, target_type, target_id, details)
  values (auth.uid(), 'idea.select_builder', 'idea', i.id::text, jsonb_build_object('proposal', pid, 'maker', p.maker_id));
end;
$$;

/** The selected builder reports progress (and may share a beta link). Each update renews the 30 days. */
create or replace function public.post_idea_update(iid uuid, body text, progress integer, beta_url text default null)
returns uuid
language plpgsql
security definer
set search_path = ''
as $$
declare
  i public.ideas;
  builder uuid;
  uid uuid;
  days int := coalesce((select (value #>> '{}')::int from public.platform_settings where key = 'ideas.release_after_days'), 30);
  clean_url text := nullif(btrim(coalesce(beta_url, '')), '');
begin
  perform private.me_active();
  select * into i from public.ideas where id = iid for update;
  if not found then raise exception 'unknown idea' using errcode = 'P0002'; end if;
  select maker_id into builder from public.idea_proposals where id = i.selected_proposal_id;
  if builder is distinct from auth.uid() then raise exception 'only the selected builder' using errcode = '42501'; end if;
  if i.status not in ('builder_selected', 'in_progress', 'beta') then raise exception 'not in progress' using errcode = '22023'; end if;
  insert into public.idea_updates (idea_id, author_id, body, progress, beta_url)
  values (iid, auth.uid(), btrim(body), progress, clean_url) returning id into uid;
  update public.ideas set last_update_at = now(), selection_expires_at = now() + make_interval(days => days),
         status = case when clean_url is not null or i.status = 'beta' then 'beta'::public.idea_status else 'in_progress'::public.idea_status end
   where id = iid;
  return uid;
end;
$$;

/** The builder links their published software: the idea is completed. */
create or replace function public.complete_idea(iid uuid, product uuid)
returns void
language plpgsql
security definer
set search_path = ''
as $$
declare
  i public.ideas;
  builder uuid;
begin
  perform private.me_active();
  select * into i from public.ideas where id = iid for update;
  if not found then raise exception 'unknown idea' using errcode = 'P0002'; end if;
  select maker_id into builder from public.idea_proposals where id = i.selected_proposal_id;
  if builder is distinct from auth.uid() then raise exception 'only the selected builder' using errcode = '42501'; end if;
  if i.status not in ('builder_selected', 'in_progress', 'beta') then raise exception 'not in progress' using errcode = '22023'; end if;
  if not exists (select 1 from public.products where id = product and owner_id = auth.uid() and status = 'published') then
    raise exception 'publish the software first' using errcode = '22023';
  end if;
  update public.ideas set status = 'completed', completed_product_id = product, completed_at = now(), selection_expires_at = null where id = iid;
  insert into public.audit_logs (actor_id, action, target_type, target_id, details)
  values (auth.uid(), 'idea.complete', 'idea', iid::text, jsonb_build_object('product', product));
  -- notifications to the owner and upvoters, and karma, arrive with Phase 5
end;
$$;

/** Anyone can link their own published software as another solution. */
create or replace function public.add_idea_solution(iid uuid, product uuid)
returns void
language plpgsql
security definer
set search_path = ''
as $$
begin
  perform private.me_active();
  if not exists (select 1 from public.ideas where id = iid and status not in ('closed', 'cancelled')) then
    raise exception 'idea not open' using errcode = '22023';
  end if;
  if not exists (select 1 from public.products where id = product and owner_id = auth.uid() and status = 'published') then
    raise exception 'publish the software first' using errcode = '22023';
  end if;
  if exists (select 1 from public.ideas where id = iid and completed_product_id = product) then
    raise exception 'already the solution' using errcode = '22023';
  end if;
  insert into public.idea_solutions (idea_id, product_id, added_by) values (iid, product, auth.uid()) on conflict do nothing;
end;
$$;

create or replace function public.cancel_idea(iid uuid)
returns void
language plpgsql
security definer
set search_path = ''
as $$
begin
  perform private.me_active();
  update public.ideas set status = 'cancelled', selection_expires_at = null
   where id = iid and creator_id = auth.uid() and status in ('open', 'receiving_proposals', 'expired');
  if not found then raise exception 'cannot cancel' using errcode = '22023'; end if;
end;
$$;

/** Moderators: close (duplicate/invalid) or merge a duplicate into another idea (votes move over). */
create or replace function public.moderate_idea(iid uuid, decision text, reason text default null, into_id uuid default null)
returns void
language plpgsql
security definer
set search_path = ''
as $$
begin
  if not private.is_moderator() then raise exception 'moderators only' using errcode = '42501'; end if;
  if decision = 'close' then
    update public.ideas set status = 'closed', closed_reason = coalesce(reason, 'closed by a moderator'), selection_expires_at = null where id = iid;
  elsif decision = 'merge' then
    if into_id is null or into_id = iid then raise exception 'choose the idea to keep' using errcode = '22023'; end if;
    insert into public.idea_votes (idea_id, user_id, created_at)
      select into_id, v.user_id, v.created_at from public.idea_votes v
       where v.idea_id = iid and v.user_id <> (select creator_id from public.ideas where id = into_id)
      on conflict do nothing;
    delete from public.idea_votes where idea_id = iid;
    update public.ideas set status = 'closed', merged_into_id = into_id, closed_reason = coalesce(reason, 'duplicate'), selection_expires_at = null where id = iid;
  elsif decision = 'reopen' then
    update public.ideas set status = case when proposal_count > 0 then 'receiving_proposals'::public.idea_status else 'open'::public.idea_status end,
           closed_reason = null, merged_into_id = null where id = iid and status in ('closed', 'expired');
  else
    raise exception 'unknown decision' using errcode = '22023';
  end if;
  insert into public.audit_logs (actor_id, action, target_type, target_id, details)
  values (auth.uid(), 'idea.' || decision, 'idea', iid::text, jsonb_build_object('reason', reason, 'into', into_id));
end;
$$;

/**
 * Daily job: release builders who stopped posting updates (the idea reopens and
 * other proposals become choosable again), and expire old ideas nobody offered to build.
 */
create or replace function public.run_idea_housekeeping()
returns jsonb
language plpgsql
security definer
set search_path = ''
as $$
declare
  released int;
  expired int;
  expire_days int := coalesce((select (value #>> '{}')::int from public.platform_settings where key = 'ideas.expire_after_days'), 90);
begin
  with r as (
    update public.ideas set status = 'receiving_proposals', selected_proposal_id = null, selected_at = null, selection_expires_at = null
     where status in ('builder_selected', 'in_progress', 'beta') and selection_expires_at < now()
    returning id
  ), p as (
    update public.idea_proposals set status = 'released' where status = 'selected' and idea_id in (select id from r) returning 1
  )
  select count(*) into released from r;
  update public.ideas set status = 'expired'
   where status = 'open' and proposal_count = 0 and created_at < now() - make_interval(days => expire_days);
  get diagnostics expired = row_count;
  return jsonb_build_object('released', released, 'expired', expired);
end;
$$;

-- =====================================================================
-- Function permissions
-- =====================================================================
revoke all on function private.me_active() from public;
revoke all on function public.create_idea(text, text, text, text[], text[], text[], text, boolean, text) from public, anon;
revoke all on function public.toggle_idea_vote(uuid) from public, anon;
revoke all on function public.send_proposal(uuid, text, text, text, text) from public, anon;
revoke all on function public.withdraw_proposal(uuid) from public, anon;
revoke all on function public.select_builder(uuid) from public, anon;
revoke all on function public.post_idea_update(uuid, text, integer, text) from public, anon;
revoke all on function public.complete_idea(uuid, uuid) from public, anon;
revoke all on function public.add_idea_solution(uuid, uuid) from public, anon;
revoke all on function public.cancel_idea(uuid) from public, anon;
revoke all on function public.moderate_idea(uuid, text, text, uuid) from public, anon;
revoke all on function public.run_idea_housekeeping() from public, anon, authenticated;
grant execute on function public.similar_ideas(text) to anon, authenticated;
grant execute on function public.create_idea(text, text, text, text[], text[], text[], text, boolean, text) to authenticated;
grant execute on function public.toggle_idea_vote(uuid) to authenticated;
grant execute on function public.send_proposal(uuid, text, text, text, text) to authenticated;
grant execute on function public.withdraw_proposal(uuid) to authenticated;
grant execute on function public.select_builder(uuid) to authenticated;
grant execute on function public.post_idea_update(uuid, text, integer, text) to authenticated;
grant execute on function public.complete_idea(uuid, uuid) to authenticated;
grant execute on function public.add_idea_solution(uuid, uuid) to authenticated;
grant execute on function public.cancel_idea(uuid) to authenticated;
grant execute on function public.moderate_idea(uuid, text, text, uuid) to authenticated;
grant execute on function public.run_idea_housekeeping() to service_role;

-- Daily schedule when pg_cron is available (it is on Supabase; skipped quietly elsewhere).
do $$
begin
  if exists (select 1 from pg_available_extensions where name = 'pg_cron') then
    create extension if not exists pg_cron;
    perform cron.schedule('idea-housekeeping', '15 3 * * *', 'select public.run_idea_housekeeping()');
    perform cron.schedule('purge-download-rows', '30 3 * * *', 'select public.purge_old_download_rows()');
  end if;
end;
$$;
