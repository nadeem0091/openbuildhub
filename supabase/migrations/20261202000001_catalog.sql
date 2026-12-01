-- =====================================================================
-- OpenBuild Hub — Phase 2 catalogue
-- categories, tags, products, versions, external links, media (Phase 3),
-- reviews, helpful votes, bookmarks, search.
-- Rules: RLS on every table; users write only content columns (column
-- grants); status changes only through submit_product / moderate_product.
-- =====================================================================

-- ---------------------------------------------------------------------
-- Types
-- ---------------------------------------------------------------------
create type public.product_status as enum ('draft', 'submitted', 'scanning', 'in_review', 'published', 'needs_changes', 'rejected', 'suspended', 'archived');
create type public.version_status as enum ('draft', 'in_review', 'published', 'rejected');
create type public.license_type as enum ('MIT', 'Apache-2.0', 'GPL-3.0', 'freeware_personal', 'freeware_commercial', 'custom');
create type public.build_method as enum ('hand_coded', 'ai_assisted', 'mostly_ai');
create type public.link_kind as enum ('github_releases', 'google_play', 'microsoft_store', 'app_store', 'testflight', 'chrome_web_store', 'firefox_addons', 'edge_addons', 'website', 'other');
create type public.review_status as enum ('visible', 'hidden');

-- ---------------------------------------------------------------------
-- categories (real reference data, also needed in production)
-- ---------------------------------------------------------------------
create table public.categories (
  id         uuid primary key default gen_random_uuid(),
  slug       text not null unique check (slug ~ '^[a-z0-9-]{2,40}$'),
  name       text not null,
  parent_id  uuid references public.categories (id) on delete set null,
  position   smallint not null default 0,
  created_at timestamptz not null default now()
);
insert into public.categories (slug, name, position) values
  ('business', 'Business', 10), ('education', 'Education', 20), ('productivity', 'Productivity', 30),
  ('utilities', 'Utilities', 40), ('design', 'Design', 50), ('ai-tools', 'AI Tools', 60),
  ('developer-tools', 'Developer tools', 70), ('templates', 'Templates', 80), ('media', 'Photo, video & audio', 90),
  ('communication', 'Communication', 100), ('health', 'Health', 110), ('finance', 'Money & finance', 120),
  ('games', 'Games & fun', 130), ('other', 'Other', 999);

-- ---------------------------------------------------------------------
-- tags
-- ---------------------------------------------------------------------
create table public.tags (
  id         uuid primary key default gen_random_uuid(),
  slug       extensions.citext not null unique check (slug ~ '^[a-z0-9][a-z0-9 +.#-]{0,29}$'),
  created_at timestamptz not null default now()
);

-- ---------------------------------------------------------------------
-- products
-- ---------------------------------------------------------------------
create table public.products (
  id               uuid primary key default gen_random_uuid(),
  owner_id         uuid not null references public.profiles (id) on delete cascade,
  slug             extensions.citext not null default '' unique check (slug ~ '^[a-z0-9]([a-z0-9-]{0,58}[a-z0-9])?$'),  -- always set by products_before_write
  title            text not null check (char_length(btrim(title)) between 2 and 60),
  tagline          text not null default '' check (char_length(tagline) <= 160),
  description      text not null default '' check (char_length(description) <= 8000),
  category_id      uuid references public.categories (id) on delete set null,
  kinds            text[] not null default '{}' check (kinds <@ array['desktop','mobile','web','templates','ai','extensions','scripts']::text[] and cardinality(kinds) <= 3),
  platforms        text[] not null default '{}' check (platforms <@ array['windows','macos','linux','android','ios','web','extension','source']::text[]),
  license_type     public.license_type,
  copyright_owner  text check (char_length(copyright_owner) <= 120),
  is_open_source   boolean not null default false,
  repo_url         text check (repo_url ~ '^https://[^\s]+$' and char_length(repo_url) <= 300),
  build_method     public.build_method,
  shared_prompt    text check (char_length(shared_prompt) <= 4000),
  permissions      text[] not null default '{}' check (cardinality(permissions) <= 12),
  tag_list         text[] not null default '{}',            -- denormalised from product_tags (search + cards)
  hue              smallint not null default 214 check (hue between 0 and 359),
  glyph            text not null default '??' check (char_length(glyph) between 1 and 2),
  status           public.product_status not null default 'draft',
  is_free          boolean not null default true check (is_free = true),
  rights_confirmed_at timestamptz,
  moderation_note  text,
  rating_avg       numeric(2, 1) not null default 0,
  review_count     integer not null default 0,
  download_count   integer not null default 0,
  bookmark_count   integer not null default 0,
  search_vector    tsvector,
  published_at     timestamptz,
  created_at       timestamptz not null default now(),
  updated_at       timestamptz not null default now()
);
create index products_status_published_idx on public.products (status, published_at desc);
create index products_owner_idx on public.products (owner_id);
create index products_category_idx on public.products (category_id);
create index products_kinds_idx on public.products using gin (kinds);
create index products_platforms_idx on public.products using gin (platforms);
create index products_search_idx on public.products using gin (search_vector);
create index products_title_trgm on public.products using gin (title extensions.gin_trgm_ops);
create index products_downloads_idx on public.products (download_count desc);
create index products_rating_idx on public.products (rating_avg desc);

create trigger products_touch before update on public.products
  for each row execute function private.touch_updated_at();

-- slug, glyph, hue and search vector are computed by the database, never sent by users
create or replace function private.products_before_write()
returns trigger
language plpgsql
set search_path = ''
as $$
declare
  base text;
  candidate text;
  words text[];
begin
  if tg_op = 'INSERT' then
    base := left(btrim(regexp_replace(lower(new.title), '[^a-z0-9]+', '-', 'g'), '-'), 50);
    if char_length(base) < 1 then base := 'software'; end if;
    candidate := base;
    while exists (select 1 from public.products where slug = candidate::extensions.citext) loop
      candidate := base || '-' || substr(md5(random()::text), 1, 4);
    end loop;
    new.slug := candidate;
    new.hue := (abs(hashtext(new.title)) % 360);
  end if;
  words := regexp_split_to_array(btrim(regexp_replace(new.title, '[^[:alnum:] ]+', ' ', 'g')), '\s+');
  new.glyph := upper(left(coalesce(words[1], '?'), 1) || coalesce(left(words[2], 1), substr(coalesce(words[1], '?'), 2, 1)));
  if new.glyph = '' then new.glyph := '??'; end if;
  new.search_vector :=
    setweight(to_tsvector('simple', coalesce(new.title, '')), 'A') ||
    setweight(to_tsvector('simple', coalesce(array_to_string(new.tag_list, ' '), '')), 'B') ||
    setweight(to_tsvector('english', coalesce(new.tagline, '')), 'B') ||
    setweight(to_tsvector('english', coalesce(new.description, '')), 'C');
  return new;
end;
$$;
create trigger products_before_write before insert or update on public.products
  for each row execute function private.products_before_write();

-- ---------------------------------------------------------------------
-- product_tags
-- ---------------------------------------------------------------------
create table public.product_tags (
  product_id uuid not null references public.products (id) on delete cascade,
  tag_id     uuid not null references public.tags (id) on delete cascade,
  primary key (product_id, tag_id)
);
create index product_tags_tag_idx on public.product_tags (tag_id);

-- ---------------------------------------------------------------------
-- versions + external links
-- ---------------------------------------------------------------------
create table public.product_versions (
  id            uuid primary key default gen_random_uuid(),
  product_id    uuid not null references public.products (id) on delete cascade,
  version       text not null check (version ~ '^[0-9A-Za-z][0-9A-Za-z.+-]{0,29}$'),
  release_notes text not null default '' check (char_length(release_notes) <= 2000),
  status        public.version_status not null default 'draft',
  published_at  timestamptz,
  created_at    timestamptz not null default now(),
  unique (product_id, version)
);
create index product_versions_product_idx on public.product_versions (product_id, created_at desc);

create table public.external_links (
  id         uuid primary key default gen_random_uuid(),
  version_id uuid not null references public.product_versions (id) on delete cascade,
  kind       public.link_kind not null default 'other',
  url        text not null check (url ~ '^https://[^\s]+$' and char_length(url) <= 500),
  verified   boolean not null default false,
  created_at timestamptz not null default now()
);
create index external_links_version_idx on public.external_links (version_id);

-- screenshots/logos (filled in Phase 3 when storage exists)
create table public.product_media (
  id          uuid primary key default gen_random_uuid(),
  product_id  uuid not null references public.products (id) on delete cascade,
  kind        text not null check (kind in ('logo', 'screenshot')),
  storage_key text not null,
  position    smallint not null default 0,
  created_at  timestamptz not null default now()
);
create index product_media_product_idx on public.product_media (product_id, position);

-- ---------------------------------------------------------------------
-- reviews + helpful votes + bookmarks
-- ---------------------------------------------------------------------
create table public.reviews (
  id            uuid primary key default gen_random_uuid(),
  product_id    uuid not null references public.products (id) on delete cascade,
  author_id     uuid not null references public.profiles (id) on delete cascade,
  rating        smallint not null check (rating between 1 and 5),
  body          text not null default '' check (char_length(body) <= 2000),
  status        public.review_status not null default 'visible',
  helpful_count integer not null default 0,
  created_at    timestamptz not null default now(),
  updated_at    timestamptz not null default now(),
  unique (product_id, author_id)
);
create index reviews_product_idx on public.reviews (product_id, created_at desc);
create trigger reviews_touch before update on public.reviews
  for each row execute function private.touch_updated_at();

create table public.review_helpful_votes (
  review_id  uuid not null references public.reviews (id) on delete cascade,
  user_id    uuid not null references public.profiles (id) on delete cascade,
  created_at timestamptz not null default now(),
  primary key (review_id, user_id)
);

create table public.bookmarks (
  user_id    uuid not null references public.profiles (id) on delete cascade,
  product_id uuid not null references public.products (id) on delete cascade,
  created_at timestamptz not null default now(),
  primary key (user_id, product_id)
);
create index bookmarks_product_idx on public.bookmarks (product_id);

-- =====================================================================
-- Visibility helpers
-- =====================================================================
create or replace function private.can_see_product(pid uuid)
returns boolean
language sql
stable
security definer
set search_path = ''
as $$
  select exists (
    select 1 from public.products p
    where p.id = pid
      and (p.status = 'published' or p.owner_id = (select auth.uid()) or private.is_moderator())
  );
$$;

create or replace function private.owns_product(pid uuid)
returns boolean
language sql
stable
security definer
set search_path = ''
as $$
  select exists (select 1 from public.products p where p.id = pid and p.owner_id = (select auth.uid()));
$$;

create or replace function private.owns_version(vid uuid)
returns boolean
language sql
stable
security definer
set search_path = ''
as $$
  select exists (
    select 1 from public.product_versions v join public.products p on p.id = v.product_id
    where v.id = vid and p.owner_id = (select auth.uid()) and v.status = 'draft'
  );
$$;

create or replace function private.can_review(pid uuid)
returns boolean
language sql
stable
security definer
set search_path = ''
as $$
  select exists (
    select 1
    from public.products p, public.profiles me
    where p.id = pid
      and p.status = 'published'
      and p.owner_id <> (select auth.uid())
      and me.id = (select auth.uid())
      and not me.is_suspended
      and me.created_at <= now() - make_interval(hours => coalesce((select (value #>> '{}')::int from public.platform_settings where key = 'reviews.min_account_hours'), 24))
  );
$$;

revoke all on function private.can_see_product(uuid) from public;
revoke all on function private.owns_product(uuid) from public;
revoke all on function private.owns_version(uuid) from public;
revoke all on function private.can_review(uuid) from public;
grant execute on function private.can_see_product(uuid) to anon, authenticated;
grant execute on function private.owns_product(uuid) to anon, authenticated;  -- used by read policies too (false for visitors)
grant execute on function private.owns_version(uuid) to authenticated;
grant execute on function private.can_review(uuid) to authenticated;

-- =====================================================================
-- Aggregates kept by triggers (users can never write these columns)
-- =====================================================================
create or replace function private.refresh_product_rating()
returns trigger
language plpgsql
security definer
set search_path = ''
as $$
declare
  pid uuid := coalesce(new.product_id, old.product_id);
begin
  update public.products p set
    rating_avg = coalesce((select round(avg(r.rating)::numeric, 1) from public.reviews r where r.product_id = pid and r.status = 'visible'), 0),
    review_count = (select count(*) from public.reviews r where r.product_id = pid and r.status = 'visible')
  where p.id = pid;
  return null;
end;
$$;
create trigger reviews_refresh_rating after insert or update or delete on public.reviews
  for each row execute function private.refresh_product_rating();

create or replace function private.refresh_helpful_count()
returns trigger
language plpgsql
security definer
set search_path = ''
as $$
declare
  rid uuid := coalesce(new.review_id, old.review_id);
begin
  update public.reviews r set helpful_count = (select count(*) from public.review_helpful_votes v where v.review_id = rid) where r.id = rid;
  return null;
end;
$$;
create trigger helpful_refresh after insert or delete on public.review_helpful_votes
  for each row execute function private.refresh_helpful_count();

create or replace function private.refresh_bookmark_count()
returns trigger
language plpgsql
security definer
set search_path = ''
as $$
declare
  pid uuid := coalesce(new.product_id, old.product_id);
begin
  update public.products p set bookmark_count = (select count(*) from public.bookmarks b where b.product_id = pid) where p.id = pid;
  return null;
end;
$$;
create trigger bookmarks_refresh after insert or delete on public.bookmarks
  for each row execute function private.refresh_bookmark_count();

-- review checks that need other rows
create or replace function private.reviews_guard()
returns trigger
language plpgsql
security definer
set search_path = ''
as $$
begin
  if tg_op = 'UPDATE' and (new.product_id <> old.product_id or new.author_id <> old.author_id) then
    raise exception 'cannot move a review' using errcode = '42501';
  end if;
  return new;
end;
$$;
create trigger reviews_guard before update on public.reviews
  for each row execute function private.reviews_guard();

create or replace function private.helpful_guard()
returns trigger
language plpgsql
security definer
set search_path = ''
as $$
begin
  if exists (select 1 from public.reviews r where r.id = new.review_id and r.author_id = new.user_id) then
    raise exception 'you cannot mark your own review as helpful' using errcode = '42501';
  end if;
  return new;
end;
$$;
create trigger helpful_guard before insert on public.review_helpful_votes
  for each row execute function private.helpful_guard();

-- =====================================================================
-- Privileges
-- =====================================================================
revoke all on public.categories, public.tags, public.products, public.product_tags, public.product_versions,
              public.external_links, public.product_media, public.reviews, public.review_helpful_votes, public.bookmarks
  from anon, authenticated;

grant select on public.categories, public.tags, public.product_tags, public.product_versions,
                public.external_links, public.product_media, public.reviews to anon, authenticated;
-- Row Level Security decides WHICH products are visible (published, own, or moderator).
grant select on public.products to anon, authenticated;

-- content columns only; status/owner/ratings/slug are never user-writable
grant insert (title, tagline, description, category_id, kinds, platforms, license_type, copyright_owner, is_open_source,
              repo_url, build_method, shared_prompt, permissions, owner_id)
  on public.products to authenticated;
grant update (title, tagline, description, category_id, kinds, platforms, license_type, copyright_owner, is_open_source,
              repo_url, build_method, shared_prompt, permissions)
  on public.products to authenticated;
grant delete on public.products to authenticated;

grant insert (product_id, version, release_notes) on public.product_versions to authenticated;
grant update (version, release_notes) on public.product_versions to authenticated;
grant delete on public.product_versions to authenticated;

grant insert (version_id, kind, url) on public.external_links to authenticated;
grant update (kind, url) on public.external_links to authenticated;
grant delete on public.external_links to authenticated;

grant insert (product_id, author_id, rating, body) on public.reviews to authenticated;
grant update (rating, body) on public.reviews to authenticated;
grant delete on public.reviews to authenticated;

grant select, insert, delete on public.review_helpful_votes to authenticated;
grant select, insert, delete on public.bookmarks to authenticated;

-- =====================================================================
-- Row Level Security
-- =====================================================================
alter table public.categories enable row level security;
alter table public.tags enable row level security;
alter table public.products enable row level security;
alter table public.product_tags enable row level security;
alter table public.product_versions enable row level security;
alter table public.external_links enable row level security;
alter table public.product_media enable row level security;
alter table public.reviews enable row level security;
alter table public.review_helpful_votes enable row level security;
alter table public.bookmarks enable row level security;

create policy "categories are public" on public.categories for select to anon, authenticated using (true);
create policy "tags are public" on public.tags for select to anon, authenticated using (true);

-- products
create policy "published products are public" on public.products
  for select to anon, authenticated
  using (status = 'published' or owner_id = (select auth.uid()) or (select private.is_moderator()));
create policy "create own draft" on public.products
  for insert to authenticated
  with check (owner_id = (select auth.uid()) and status = 'draft'
              and not exists (select 1 from public.profiles me where me.id = (select auth.uid()) and me.is_suspended));
create policy "edit own product" on public.products
  for update to authenticated
  using (owner_id = (select auth.uid()) and status in ('draft', 'needs_changes', 'published', 'in_review'))
  with check (owner_id = (select auth.uid()));
create policy "delete own draft" on public.products
  for delete to authenticated
  using (owner_id = (select auth.uid()) and status in ('draft', 'needs_changes', 'rejected'));

create policy "product tags follow product" on public.product_tags
  for select to anon, authenticated using ((select private.can_see_product(product_id)));

-- versions
create policy "versions follow product" on public.product_versions
  for select to anon, authenticated
  using (status = 'published' and (select private.can_see_product(product_id))
         or (select private.owns_product(product_id)) or (select private.is_moderator()));
create policy "add version to own product" on public.product_versions
  for insert to authenticated with check ((select private.owns_product(product_id)) and status = 'draft');
create policy "edit own draft version" on public.product_versions
  for update to authenticated
  using ((select private.owns_product(product_id)) and status = 'draft')
  with check ((select private.owns_product(product_id)) and status = 'draft');
create policy "delete own draft version" on public.product_versions
  for delete to authenticated using ((select private.owns_product(product_id)) and status = 'draft');

-- links
create policy "links follow version" on public.external_links
  for select to anon, authenticated
  using (exists (select 1 from public.product_versions v where v.id = version_id));  -- version RLS applies inside
create policy "add link to own draft version" on public.external_links
  for insert to authenticated with check ((select private.owns_version(version_id)));
create policy "edit link on own draft version" on public.external_links
  for update to authenticated using ((select private.owns_version(version_id))) with check ((select private.owns_version(version_id)));
create policy "delete link on own draft version" on public.external_links
  for delete to authenticated using ((select private.owns_version(version_id)));

create policy "media follows product" on public.product_media
  for select to anon, authenticated using ((select private.can_see_product(product_id)));

-- reviews
create policy "visible reviews are public" on public.reviews
  for select to anon, authenticated
  using (status = 'visible' and (select private.can_see_product(product_id)) or author_id = (select auth.uid()) or (select private.is_moderator()));
create policy "write one review" on public.reviews
  for insert to authenticated
  with check (author_id = (select auth.uid()) and (select private.can_review(product_id)));
create policy "edit own review" on public.reviews
  for update to authenticated using (author_id = (select auth.uid())) with check (author_id = (select auth.uid()));
create policy "delete own review" on public.reviews
  for delete to authenticated using (author_id = (select auth.uid()));

create policy "see own helpful votes" on public.review_helpful_votes
  for select to authenticated using (user_id = (select auth.uid()));
create policy "vote helpful as yourself" on public.review_helpful_votes
  for insert to authenticated
  with check (user_id = (select auth.uid()) and exists (select 1 from public.reviews r where r.id = review_id));
create policy "remove own helpful vote" on public.review_helpful_votes
  for delete to authenticated using (user_id = (select auth.uid()));

create policy "own bookmarks" on public.bookmarks
  for select to authenticated using (user_id = (select auth.uid()));
create policy "bookmark visible products" on public.bookmarks
  for insert to authenticated
  with check (user_id = (select auth.uid()) and (select private.can_see_product(product_id)));
create policy "remove own bookmarks" on public.bookmarks
  for delete to authenticated using (user_id = (select auth.uid()));

-- =====================================================================
-- Actions (security definer, checked and audited)
-- =====================================================================

-- Replace a product's tags (creates missing tags). Owner only.
create or replace function public.set_product_tags(pid uuid, tag_names text[])
returns void
language plpgsql
security definer
set search_path = ''
as $$
declare
  clean text[];
begin
  if not private.owns_product(pid) then
    raise exception 'not your product' using errcode = '42501';
  end if;
  select coalesce(array_agg(distinct t), '{}') into clean
  from (select left(btrim(lower(x)), 30) as t from unnest(tag_names) as x) s
  where t ~ '^[a-z0-9][a-z0-9 +.#-]{0,29}$';
  if cardinality(clean) > 8 then
    raise exception 'up to 8 tags' using errcode = '22023';
  end if;
  insert into public.tags (slug) select t from unnest(clean) as t on conflict (slug) do nothing;
  delete from public.product_tags where product_id = pid;
  insert into public.product_tags (product_id, tag_id)
    select pid, tg.id from public.tags tg where tg.slug = any (clean::extensions.citext[]);
  update public.products set tag_list = clean where id = pid;
end;
$$;

-- Submit for publishing. Checks completeness, then publishes directly for
-- trusted makers and moderators, or queues for review.
create or replace function public.submit_product(pid uuid, confirm_rights boolean)
returns public.product_status
language plpgsql
security definer
set search_path = ''
as $$
declare
  p public.products;
  me public.profiles;
  v public.product_versions;
  auto_levels text[];
  result public.product_status;
begin
  select * into p from public.products where id = pid for update;
  if not found or p.owner_id <> auth.uid() then
    raise exception 'not your product' using errcode = '42501';
  end if;
  if p.status not in ('draft', 'needs_changes') then
    raise exception 'already submitted' using errcode = '22023';
  end if;
  if not confirm_rights then
    raise exception 'rights not confirmed' using errcode = '22023';
  end if;
  select * into me from public.profiles where id = auth.uid();
  if me.is_suspended then
    raise exception 'account suspended' using errcode = '42501';
  end if;
  if char_length(btrim(p.tagline)) < 10 or p.category_id is null or p.license_type is null or p.build_method is null
     or cardinality(p.kinds) = 0 then
    raise exception 'incomplete' using errcode = '22023';
  end if;
  select * into v from public.product_versions
   where product_id = pid and status = 'draft' order by created_at desc limit 1;
  if not found or not exists (select 1 from public.external_links l where l.version_id = v.id) then
    raise exception 'needs a version with a download link' using errcode = '22023';
  end if;

  select coalesce(array(select jsonb_array_elements_text(value)), array['trusted', 'verified'])
    into auto_levels from public.platform_settings where key = 'products.link_auto_publish_levels';
  if auto_levels is null then auto_levels := array['trusted', 'verified']; end if;

  if private.is_moderator() or me.trust_level::text = any (auto_levels) then
    result := 'published';
    update public.product_versions set status = 'published', published_at = now() where id = v.id;
    update public.products set status = 'published', published_at = coalesce(published_at, now()),
           rights_confirmed_at = now(), moderation_note = null where id = pid;
  else
    result := 'in_review';
    update public.product_versions set status = 'in_review' where id = v.id;
    update public.products set status = 'in_review', rights_confirmed_at = now() where id = pid;
  end if;

  insert into public.audit_logs (actor_id, action, target_type, target_id, details)
  values (auth.uid(), 'product.submit', 'product', pid::text, jsonb_build_object('result', result, 'version', v.version));
  return result;
end;
$$;

-- Moderators approve / reject / request changes / suspend. (UI in Phase 3.)
create or replace function public.moderate_product(pid uuid, decision text, note text default null)
returns public.product_status
language plpgsql
security definer
set search_path = ''
as $$
declare
  new_status public.product_status;
begin
  if not private.is_moderator() then
    raise exception 'moderators only' using errcode = '42501';
  end if;
  new_status := case decision
    when 'approve' then 'published' when 'reject' then 'rejected'
    when 'needs_changes' then 'needs_changes' when 'suspend' then 'suspended' end;
  if new_status is null then
    raise exception 'unknown decision' using errcode = '22023';
  end if;
  update public.products set status = new_status, moderation_note = note,
         published_at = case when new_status = 'published' then coalesce(published_at, now()) else published_at end
   where id = pid;
  if new_status = 'published' then
    update public.product_versions set status = 'published', published_at = now() where product_id = pid and status = 'in_review';
  elsif new_status in ('rejected', 'needs_changes') then
    update public.product_versions set status = case when new_status = 'rejected' then 'rejected'::public.version_status else 'draft'::public.version_status end
     where product_id = pid and status = 'in_review';
  end if;
  insert into public.audit_logs (actor_id, action, target_type, target_id, details)
  values (auth.uid(), 'product.' || decision, 'product', pid::text, jsonb_build_object('note', note));
  return new_status;
end;
$$;

revoke all on function public.set_product_tags(uuid, text[]) from public, anon;
revoke all on function public.submit_product(uuid, boolean) from public, anon;
revoke all on function public.moderate_product(uuid, text, text) from public, anon;
grant execute on function public.set_product_tags(uuid, text[]) to authenticated;
grant execute on function public.submit_product(uuid, boolean) to authenticated;
grant execute on function public.moderate_product(uuid, text, text) to authenticated;

-- =====================================================================
-- Search (runs as the caller, so RLS still applies)
-- =====================================================================
create or replace function public.search_products(
  q text default null, kind text default null, platform text default null,
  sort text default 'trending', lim integer default 24, off integer default 0
)
returns setof public.products
language sql
stable
security invoker
set search_path = ''
as $$
  select p.*
  from public.products p
  where p.status = 'published'
    and (kind is null or kind = any (p.kinds))
    and (platform is null or platform = any (p.platforms))
    and (
      q is null or btrim(q) = ''
      or p.search_vector @@ websearch_to_tsquery('simple', q)
      or p.search_vector @@ websearch_to_tsquery('english', q)
      or extensions.similarity(p.title, q) > 0.25
    )
  order by
    case when q is not null and btrim(q) <> '' then
      ts_rank(p.search_vector, websearch_to_tsquery('english', q)) + extensions.similarity(p.title, q) end desc nulls last,
    case when sort = 'new' then p.updated_at end desc nulls last,
    case when sort = 'rating' then p.rating_avg end desc nulls last,
    p.download_count desc, p.published_at desc
  limit least(greatest(lim, 1), 60) offset greatest(off, 0);
$$;
grant execute on function public.search_products(text, text, text, text, integer, integer) to anon, authenticated;

-- maker follower counts for profile cards
create or replace view public.profile_stats with (security_invoker = true) as
  select pr.id,
         (select count(*) from public.follows f where f.following_id = pr.id) as followers,
         (select count(*) from public.products p where p.owner_id = pr.id and p.status = 'published') as published
  from public.profiles pr;
grant select on public.profile_stats to anon, authenticated;

insert into public.platform_settings (key, value, is_public, description) values
  ('products.link_auto_publish_levels', '["trusted", "verified"]', false, 'Trust levels whose link-only software publishes without review (moderators always do)')
on conflict (key) do nothing;
