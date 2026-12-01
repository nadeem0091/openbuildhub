-- =====================================================================
-- OpenBuild Hub — Phase 1 foundation
-- profiles, roles, follows, platform settings, audit log.
-- Every table has Row Level Security. Users can never change their own
-- karma, trust level, verification, suspension or role.
-- =====================================================================

create extension if not exists pg_trgm with schema extensions;
create extension if not exists citext with schema extensions;

-- Helpers live in a schema that is NOT exposed through the Data API.
create schema if not exists private;
grant usage on schema private to anon, authenticated, service_role;

-- ---------------------------------------------------------------------
-- Types
-- ---------------------------------------------------------------------
create type public.trust_level as enum ('new', 'contributor', 'trusted', 'verified');
create type public.app_role as enum ('moderator', 'admin');

-- ---------------------------------------------------------------------
-- updated_at trigger
-- ---------------------------------------------------------------------
create or replace function private.touch_updated_at()
returns trigger
language plpgsql
set search_path = ''
as $$
begin
  new.updated_at := now();
  return new;
end;
$$;

-- ---------------------------------------------------------------------
-- profiles (one per auth user)
-- ---------------------------------------------------------------------
create table public.profiles (
  id                uuid primary key references auth.users (id) on delete cascade,
  username          extensions.citext not null unique
                    check (username ~ '^[a-z0-9]([a-z0-9-]{1,28}[a-z0-9])$')
                    check (username not in ('admin', 'api', 'auth', 'dashboard', 'explore', 'ideas', 'makers',
                                            'moderator', 'openbuildhub', 'products', 'publish', 'safety',
                                            'settings', 'support', 'root', 'system')),
  display_name      text not null check (char_length(btrim(display_name)) between 1 and 60),
  bio               text check (char_length(bio) <= 280),
  avatar_key        text,
  website_url       text check (website_url ~ '^https://[^\s]+$' and char_length(website_url) <= 200),
  location_text     text check (char_length(location_text) <= 60),
  skills            text[] not null default '{}' check (cardinality(skills) <= 12),
  support_url       text check (support_url ~ '^https://[^\s]+$' and char_length(support_url) <= 200),
  karma             integer not null default 0,
  trust_level       public.trust_level not null default 'new',
  is_verified_maker boolean not null default false,
  is_suspended      boolean not null default false,
  created_at        timestamptz not null default now(),
  updated_at        timestamptz not null default now()
);
comment on table public.profiles is 'Public maker/user profile. karma is a cached sum of karma_transactions (Phase 5).';

create index profiles_username_trgm on public.profiles using gin (username extensions.gin_trgm_ops);
create index profiles_display_name_trgm on public.profiles using gin (display_name extensions.gin_trgm_ops);

create trigger profiles_touch before update on public.profiles
  for each row execute function private.touch_updated_at();

-- ---------------------------------------------------------------------
-- user_roles (moderator / admin). Changed only through admin_set_role().
-- ---------------------------------------------------------------------
create table public.user_roles (
  user_id    uuid not null references public.profiles (id) on delete cascade,
  role       public.app_role not null,
  granted_by uuid references public.profiles (id) on delete set null,
  created_at timestamptz not null default now(),
  primary key (user_id, role)
);

-- ---------------------------------------------------------------------
-- Role helpers (security definer so policies can use them without
-- exposing user_roles). Stable = evaluated once per statement.
-- ---------------------------------------------------------------------
create or replace function private.has_role(check_role public.app_role)
returns boolean
language sql
stable
security definer
set search_path = ''
as $$
  select exists (
    select 1 from public.user_roles
    where user_id = (select auth.uid()) and role = check_role
  );
$$;

create or replace function private.is_admin()
returns boolean language sql stable security definer set search_path = ''
as $$ select private.has_role('admin'); $$;

create or replace function private.is_moderator()
returns boolean language sql stable security definer set search_path = ''
as $$ select private.has_role('moderator') or private.has_role('admin'); $$;

revoke all on function private.has_role(public.app_role) from public;
revoke all on function private.is_admin() from public;
revoke all on function private.is_moderator() from public;
grant execute on function private.has_role(public.app_role) to anon, authenticated;
grant execute on function private.is_admin() to anon, authenticated;
grant execute on function private.is_moderator() to anon, authenticated;

-- ---------------------------------------------------------------------
-- follows
-- ---------------------------------------------------------------------
create table public.follows (
  follower_id  uuid not null references public.profiles (id) on delete cascade,
  following_id uuid not null references public.profiles (id) on delete cascade,
  created_at   timestamptz not null default now(),
  primary key (follower_id, following_id),
  check (follower_id <> following_id)
);
create index follows_following_idx on public.follows (following_id);

-- ---------------------------------------------------------------------
-- platform_settings — every limit and feature flag. Changed only through
-- admin_update_setting(). Public flags are readable by everyone.
-- ---------------------------------------------------------------------
create table public.platform_settings (
  key         text primary key check (key ~ '^[a-z0-9_.]+$'),
  value       jsonb not null,
  is_public   boolean not null default false,
  description text not null,
  updated_by  uuid references public.profiles (id) on delete set null,
  updated_at  timestamptz not null default now()
);

-- ---------------------------------------------------------------------
-- audit_logs — append-only record of privileged actions.
-- ---------------------------------------------------------------------
create table public.audit_logs (
  id          bigint generated always as identity primary key,
  actor_id    uuid references public.profiles (id) on delete set null,
  action      text not null,
  target_type text not null,
  target_id   text,
  details     jsonb not null default '{}',
  created_at  timestamptz not null default now()
);
create index audit_logs_created_idx on public.audit_logs (created_at desc);
create index audit_logs_actor_idx on public.audit_logs (actor_id);

create or replace function private.forbid_change()
returns trigger language plpgsql set search_path = ''
as $$
begin
  raise exception 'audit_logs is append-only';
end;
$$;
create trigger audit_logs_append_only before update or delete on public.audit_logs
  for each row execute function private.forbid_change();

-- =====================================================================
-- Privileges. Start from nothing, then grant only what is needed.
-- =====================================================================
revoke all on public.profiles, public.user_roles, public.follows,
              public.platform_settings, public.audit_logs
  from anon, authenticated;

grant select on public.profiles to anon, authenticated;
-- Column-level: users may only ever write these profile fields.
grant update (username, display_name, bio, avatar_key, website_url, location_text, skills, support_url)
  on public.profiles to authenticated;

grant select on public.user_roles to authenticated;
grant select on public.follows to anon, authenticated;
grant insert, delete on public.follows to authenticated;
grant select on public.platform_settings to anon, authenticated;
grant select on public.audit_logs to authenticated;

-- =====================================================================
-- Row Level Security
-- =====================================================================
alter table public.profiles enable row level security;
alter table public.user_roles enable row level security;
alter table public.follows enable row level security;
alter table public.platform_settings enable row level security;
alter table public.audit_logs enable row level security;

-- profiles: public read; suspended profiles are visible only to themselves and moderators.
create policy "profiles are public" on public.profiles
  for select to anon, authenticated
  using (not is_suspended or id = (select auth.uid()) or (select private.is_moderator()));

create policy "users update their own profile" on public.profiles
  for update to authenticated
  using (id = (select auth.uid()))
  with check (id = (select auth.uid()));

-- user_roles: you can see your own roles; admins see all.
create policy "read own roles" on public.user_roles
  for select to authenticated
  using (user_id = (select auth.uid()) or (select private.is_admin()));

-- follows
create policy "follows are public" on public.follows
  for select to anon, authenticated using (true);
create policy "follow as yourself" on public.follows
  for insert to authenticated with check (follower_id = (select auth.uid()));
create policy "unfollow as yourself" on public.follows
  for delete to authenticated using (follower_id = (select auth.uid()));

-- platform_settings
create policy "public settings are readable" on public.platform_settings
  for select to anon, authenticated
  using (is_public or (select private.is_moderator()));

-- audit_logs: admins read all; moderators read their own actions.
create policy "admins read audit log" on public.audit_logs
  for select to authenticated
  using ((select private.is_admin()) or (actor_id = (select auth.uid()) and (select private.is_moderator())));

-- =====================================================================
-- New user → profile (runs as the table owner, not the user).
-- =====================================================================
create or replace function private.slugify_username(raw text)
returns text language sql immutable set search_path = ''
as $$
  select left(btrim(regexp_replace(lower(coalesce(raw, '')), '[^a-z0-9]+', '-', 'g'), '-'), 24);
$$;

create or replace function private.handle_new_user()
returns trigger
language plpgsql
security definer
set search_path = ''
as $$
declare
  wanted   text := private.slugify_username(coalesce(new.raw_user_meta_data ->> 'username', split_part(new.email, '@', 1)));
  candidate text;
  display  text := left(btrim(coalesce(new.raw_user_meta_data ->> 'display_name', new.raw_user_meta_data ->> 'full_name', split_part(new.email, '@', 1))), 60);
begin
  if char_length(wanted) < 3 or wanted in ('admin', 'api', 'auth', 'dashboard', 'explore', 'ideas', 'makers',
      'moderator', 'openbuildhub', 'products', 'publish', 'safety', 'settings', 'support', 'root', 'system') then
    wanted := 'maker';
  end if;
  candidate := wanted;
  while exists (select 1 from public.profiles where username = candidate::extensions.citext) loop
    candidate := left(wanted, 24) || '-' || substr(md5(random()::text), 1, 4);
  end loop;

  insert into public.profiles (id, username, display_name)
  values (new.id, candidate, coalesce(nullif(display, ''), candidate));
  return new;
end;
$$;

create trigger on_auth_user_created
  after insert on auth.users
  for each row execute function private.handle_new_user();

-- =====================================================================
-- Privileged actions (security definer, checked + audited)
-- =====================================================================
create or replace function public.admin_set_role(target uuid, target_role public.app_role, grant_role boolean)
returns void
language plpgsql
security definer
set search_path = ''
as $$
begin
  if not private.is_admin() then
    raise exception 'only admins can change roles' using errcode = '42501';
  end if;
  if target = auth.uid() and target_role = 'admin' and not grant_role then
    raise exception 'admins cannot remove their own admin role' using errcode = '42501';
  end if;

  if grant_role then
    insert into public.user_roles (user_id, role, granted_by)
    values (target, target_role, auth.uid())
    on conflict do nothing;
  else
    delete from public.user_roles ur where ur.user_id = target and ur.role = target_role;
  end if;

  insert into public.audit_logs (actor_id, action, target_type, target_id, details)
  values (auth.uid(), case when grant_role then 'role.grant' else 'role.revoke' end, 'profile', target::text,
          jsonb_build_object('role', target_role));
end;
$$;

create or replace function public.admin_update_setting(setting_key text, new_value jsonb)
returns void
language plpgsql
security definer
set search_path = ''
as $$
declare
  old_value jsonb;
begin
  if not private.is_admin() then
    raise exception 'only admins can change settings' using errcode = '42501';
  end if;
  select value into old_value from public.platform_settings where key = setting_key for update;
  if not found then
    raise exception 'unknown setting %', setting_key using errcode = 'P0002';
  end if;
  update public.platform_settings
     set value = new_value, updated_by = auth.uid(), updated_at = now()
   where key = setting_key;
  insert into public.audit_logs (actor_id, action, target_type, target_id, details)
  values (auth.uid(), 'setting.update', 'platform_setting', setting_key,
          jsonb_build_object('from', old_value, 'to', new_value));
end;
$$;

-- Account deletion: removes the auth user; the profile and follows cascade.
-- (Phase 2+ will anonymise published products instead of deleting them.)
create or replace function public.delete_my_account()
returns void
language plpgsql
security definer
set search_path = ''
as $$
declare
  me uuid := auth.uid();
begin
  if me is null then
    raise exception 'not signed in' using errcode = '42501';
  end if;
  insert into public.audit_logs (actor_id, action, target_type, target_id)
  values (null, 'account.delete', 'profile', me::text);
  delete from auth.users where id = me;
end;
$$;

revoke all on function public.admin_set_role(uuid, public.app_role, boolean) from public, anon;
revoke all on function public.admin_update_setting(text, jsonb) from public, anon;
revoke all on function public.delete_my_account() from public, anon;
grant execute on function public.admin_set_role(uuid, public.app_role, boolean) to authenticated;
grant execute on function public.admin_update_setting(text, jsonb) to authenticated;
grant execute on function public.delete_my_account() to authenticated;

-- =====================================================================
-- Default settings (real defaults, not sample data — needed in production)
-- =====================================================================
insert into public.platform_settings (key, value, is_public, description) values
  ('trust.contributor', '{"karma": 50, "min_account_days": 7, "requires_verified_email": true}', true, 'Requirements for the Contributor trust level'),
  ('trust.trusted', '{"karma": 200, "min_account_days": 30, "max_confirmed_violations": 0}', true, 'Requirements for the Trusted trust level'),
  ('limits.uploads_per_day', '{"new": 2, "contributor": 5, "trusted": 15, "verified": 30}', true, 'Uploads allowed per day, by trust level'),
  ('limits.ideas_per_day', '{"new": 3, "contributor": 5, "trusted": 10, "verified": 10}', true, 'Ideas allowed per day, by trust level'),
  ('limits.max_file_mb', '500', true, 'Largest single file, in MB'),
  ('limits.user_storage_mb', '{"default": 1024, "verified": 5120}', true, 'Storage per user, in MB'),
  ('limits.global_storage_gb', '8', false, 'Total hosted storage budget, in GB'),
  ('limits.versions_kept', '3', true, 'How many versions keep their files per product'),
  ('ideas.update_interval_days', '14', true, 'Builder must post a progress update at least this often'),
  ('ideas.release_after_days', '30', true, 'Selection is released after this many days without an update'),
  ('ideas.auto_select_builder', 'false', false, 'Auto-select the highest-rated proposer when the owner is inactive'),
  ('reviews.min_account_hours', '24', true, 'Accounts must be this old to write reviews'),
  ('scanning.virustotal_enabled', 'false', false, 'Use VirusTotal hash lookups (needs permission or a paid key)'),
  ('features.ai_blueprint', 'false', false, 'AI Idea Blueprint (Later feature)');
