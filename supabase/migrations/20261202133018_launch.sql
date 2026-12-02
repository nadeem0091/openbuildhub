-- =====================================================================
-- Phase 7: launch
-- 1. File hosting switch: off until a scanner server runs (makers use links).
-- 2. Copyright takedown requests from anyone (also people without an account),
--    signed by the website like downloads, limited per sender per day.
-- =====================================================================

insert into public.platform_settings (key, value, is_public, description) values
  ('files.hosting_enabled', 'false', true, 'Allow file uploads (turn on only while the scanner is running)'),
  ('takedowns.per_day', '3', false, 'Takedown requests one sender can file per day')
on conflict (key) do nothing;

-- every new upload goes through product_files: refuse it while hosting is off
create or replace function private.file_hosting_guard()
returns trigger
language plpgsql
security definer
set search_path = ''
as $$
begin
  if not coalesce((private.setting('files.hosting_enabled') #>> '{}')::boolean, false) then
    raise exception 'file hosting is off' using errcode = '55000';
  end if;
  return new;
end;
$$;
create trigger product_files_hosting_guard before insert on public.product_files
  for each row execute function private.file_hosting_guard();

-- ---------------------------------------------------------------------
-- takedown requests
-- ---------------------------------------------------------------------
create type public.takedown_status as enum ('open', 'removed', 'rejected');
create table public.takedown_requests (
  id            uuid primary key default gen_random_uuid(),
  sender_hash   text not null check (sender_hash ~ '^[0-9a-f]{64}$'),   -- daily hash of the sender, never a raw IP
  user_id       uuid references public.profiles (id) on delete set null,
  name          text not null check (char_length(btrim(name)) between 2 and 120),
  email         text not null check (email ~ '^[^@\s]+@[^@\s]+\.[^@\s]+$' and char_length(email) <= 200),
  kind          text not null default 'copyright' check (kind in ('copyright', 'privacy', 'other')),
  organisation  text not null default '' check (char_length(organisation) <= 200),
  work          text not null check (char_length(btrim(work)) between 5 and 2000),     -- the original work / the request
  infringing_url text check (infringing_url ~ '^https?://\S+$' and char_length(infringing_url) <= 500),
  statement     boolean not null check (statement),                                     -- good-faith + accuracy statement
  check (kind <> 'copyright' or infringing_url is not null),
  status        public.takedown_status not null default 'open',
  resolution    text,
  resolved_by   uuid references public.profiles (id) on delete set null,
  resolved_at   timestamptz,
  created_at    timestamptz not null default now()
);
create index takedown_open_idx on public.takedown_requests (status, created_at);
create index takedown_sender_idx on public.takedown_requests (sender_hash, created_at);

revoke all on public.takedown_requests from anon, authenticated;
grant select on public.takedown_requests to authenticated;
grant select, insert, update, delete on public.takedown_requests to service_role;
alter table public.takedown_requests enable row level security;
create policy "moderators read takedowns" on public.takedown_requests for select to authenticated using ((select private.is_moderator()));

/** Called by the website's takedown form. The signature proves the call came from the website. */
create or replace function public.submit_takedown(
  sender text, ts bigint, sig text, name text, email text, organisation text, work text, infringing_url text, statement boolean,
  kind text default 'copyright'
)
returns uuid
language plpgsql
security definer
set search_path = ''
as $$
#variable_conflict use_column
declare
  secret text := (select value from private.app_secrets where app_secrets.name = 'download_signing');
  per_day int := coalesce((private.setting('takedowns.per_day') #>> '{}')::int, 3);
  new_id uuid;
begin
  if secret is null then raise exception 'not configured' using errcode = '55000'; end if;
  if sender !~ '^[0-9a-f]{64}$' or abs(extract(epoch from now()) - ts) > 120
     or sig is distinct from encode(extensions.hmac('takedown:' || sender || ':' || ts::text, secret, 'sha256'), 'hex') then
    raise exception 'bad request' using errcode = '22023';
  end if;
  if (select count(*) from public.takedown_requests t where t.sender_hash = sender and t.created_at > now() - interval '1 day') >= per_day then
    raise exception 'too many requests' using errcode = '54000';
  end if;
  insert into public.takedown_requests (sender_hash, user_id, kind, name, email, organisation, work, infringing_url, statement)
  values (sender, auth.uid(), coalesce(kind, 'copyright'), btrim(name), btrim(lower(email)), btrim(coalesce(organisation, '')), btrim(work),
          nullif(btrim(coalesce(infringing_url, '')), ''), statement)
  returning id into new_id;
  insert into public.audit_logs (actor_id, action, target_type, target_id, details)
  values (auth.uid(), 'takedown.submit', 'takedown', new_id::text, jsonb_build_object('kind', kind, 'url', infringing_url));
  return new_id;
end;
$$;

/** Moderators answer a takedown: the content itself is removed with the normal tools (reports, review queue). */
create or replace function public.resolve_takedown(tid uuid, decision text, note text default null)
returns void
language plpgsql
security definer
set search_path = ''
as $$
begin
  if not private.is_moderator() then raise exception 'moderators only' using errcode = '42501'; end if;
  if decision not in ('removed', 'rejected') then raise exception 'unknown decision' using errcode = '22023'; end if;
  update public.takedown_requests set status = decision::public.takedown_status, resolution = note, resolved_by = auth.uid(), resolved_at = now()
   where id = tid and status = 'open';
  if not found then raise exception 'not open' using errcode = '22023'; end if;
  insert into public.audit_logs (actor_id, action, target_type, target_id, details)
  values (auth.uid(), 'takedown.' || decision, 'takedown', tid::text, jsonb_build_object('note', note));
end;
$$;

-- personal data: takedown senders' details are deleted a year after the decision
create or replace function public.purge_old_takedowns()
returns integer language sql security definer set search_path = ''
as $$ with d as (delete from public.takedown_requests where status <> 'open' and resolved_at < now() - interval '365 days' returning 1) select count(*)::int from d; $$;

revoke all on function private.file_hosting_guard() from public;
revoke all on function public.submit_takedown(text, bigint, text, text, text, text, text, text, boolean, text) from public;
revoke all on function public.resolve_takedown(uuid, text, text) from public, anon;
revoke all on function public.purge_old_takedowns() from public, anon, authenticated;
grant execute on function public.submit_takedown(text, bigint, text, text, text, text, text, text, boolean, text) to anon, authenticated;
grant execute on function public.resolve_takedown(uuid, text, text) to authenticated;
grant execute on function public.purge_old_takedowns() to service_role;

do $$
begin
  if exists (select 1 from pg_extension where extname = 'pg_cron') then
    perform cron.schedule('purge-takedowns', '50 3 * * 0', 'select public.purge_old_takedowns()');
  end if;
end;
$$;
