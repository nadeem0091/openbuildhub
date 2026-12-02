-- =====================================================================
-- Phase 5: trust and notifications
-- karma ledger (append-only) → automatic trust levels, in-app notifications
-- (raised by the database itself, so no event is ever forgotten), reports with
-- auto-quarantine, and moderator decisions on reports.
-- Every number comes from platform_settings.
-- =====================================================================

insert into public.platform_settings (key, value, is_public, description) values
  ('karma.points', '{"first_product": 50, "product": 20, "downloads_100": 10, "downloads_500": 30, "downloads_2000": 60, "idea_votes_5": 10, "idea_completed": 50, "idea_delivered": 150, "review_helpful": 2, "review_helpful_daily_max": 10, "report_confirmed": 25, "malware_removed": -200, "spam_removed": -20}', true, 'Karma points per event'),
  ('reports.auto_quarantine', '{"malware_reports": 3, "reporter_levels": ["contributor", "trusted", "verified"]}', true, 'Hide a file or software after this many malware reports from these trust levels (or one from a moderator)'),
  ('reports.per_day', '10', true, 'Reports one person can file per day')
on conflict (key) do nothing;

-- ---------------------------------------------------------------------
-- karma ledger
-- ---------------------------------------------------------------------
create table public.karma_transactions (
  id         bigint generated always as identity primary key,
  user_id    uuid not null references public.profiles (id) on delete cascade,
  amount     integer not null check (amount <> 0),
  reason     text not null,
  ref        text not null default '',
  created_at timestamptz not null default now(),
  unique (user_id, reason, ref)          -- the same event never pays twice
);
create index karma_user_idx on public.karma_transactions (user_id, created_at desc);
create trigger karma_append_only before update on public.karma_transactions
  for each row execute function private.forbid_change();

-- ---------------------------------------------------------------------
-- notifications: type + data (words live in the translation files)
-- ---------------------------------------------------------------------
create table public.notifications (
  id           uuid primary key default gen_random_uuid(),
  recipient_id uuid not null references public.profiles (id) on delete cascade,
  type         text not null,
  data         jsonb not null default '{}',
  url          text,
  read_at      timestamptz,
  created_at   timestamptz not null default now()
);
create index notifications_recipient_idx on public.notifications (recipient_id, created_at desc);
create index notifications_unread_idx on public.notifications (recipient_id) where read_at is null;

-- ---------------------------------------------------------------------
-- reports
-- ---------------------------------------------------------------------
create type public.report_reason as enum ('malware', 'copyright', 'cracked', 'scam', 'spam', 'harassment', 'other');
create type public.report_status as enum ('open', 'confirmed', 'dismissed');
create table public.reports (
  id              uuid primary key default gen_random_uuid(),
  reporter_id     uuid not null references public.profiles (id) on delete cascade,
  target_type     text not null check (target_type in ('product', 'file', 'review', 'comment', 'idea', 'user')),
  target_id       uuid not null,
  reason          public.report_reason not null,
  details         text not null default '' check (char_length(details) <= 1000),
  status          public.report_status not null default 'open',
  resolution_note text,
  resolved_by     uuid references public.profiles (id) on delete set null,
  resolved_at     timestamptz,
  created_at      timestamptz not null default now(),
  unique (reporter_id, target_type, target_id)
);
create index reports_open_idx on public.reports (status, created_at);
create index reports_target_idx on public.reports (target_type, target_id);

-- hidden-while-checked flags (auto-quarantine)
alter table public.products add column quarantined_at timestamptz;
alter table public.product_files add column quarantined_at timestamptz;
grant select (quarantined_at) on public.product_files to anon, authenticated;

-- ---------------------------------------------------------------------
-- Privileges + RLS
-- ---------------------------------------------------------------------
revoke all on public.karma_transactions, public.notifications, public.reports from anon, authenticated;
grant select on public.karma_transactions, public.notifications, public.reports to authenticated;
grant update (read_at) on public.notifications to authenticated;
grant delete on public.notifications to authenticated;
grant select, insert, update, delete on public.karma_transactions, public.notifications, public.reports to service_role;

alter table public.karma_transactions enable row level security;
alter table public.notifications enable row level security;
alter table public.reports enable row level security;

create policy "own karma" on public.karma_transactions for select to authenticated
  using (user_id = (select auth.uid()) or (select private.is_moderator()));
create policy "own notifications" on public.notifications for select to authenticated using (recipient_id = (select auth.uid()));
create policy "mark own read" on public.notifications for update to authenticated
  using (recipient_id = (select auth.uid())) with check (recipient_id = (select auth.uid()));
create policy "delete own notifications" on public.notifications for delete to authenticated using (recipient_id = (select auth.uid()));
create policy "own reports, moderators all" on public.reports for select to authenticated
  using (reporter_id = (select auth.uid()) or (select private.is_moderator()));

-- quarantined files are not public and can't be downloaded
drop policy "approved files of public software, own files, moderators" on public.product_files;
create policy "approved files of public software, own files, moderators" on public.product_files
  for select to anon, authenticated
  using (approval_status = 'approved' and quarantined_at is null
           and exists (select 1 from public.products p where p.id = product_id and p.status = 'published')
         or uploader_id = (select auth.uid()) or (select private.is_moderator()));

-- =====================================================================
-- Helpers
-- =====================================================================
create or replace function private.notify(uid uuid, kind text, payload jsonb, link text default null)
returns void language sql security definer set search_path = ''
as $$
  insert into public.notifications (recipient_id, type, data, url)
  select uid, kind, coalesce(payload, '{}'), link where uid is not null;
$$;

create or replace function private.points(k text)
returns integer language sql stable security definer set search_path = ''
as $$ select coalesce((select (value ->> k)::int from public.platform_settings where key = 'karma.points'), 0); $$;

/** Recalculate one person's trust level from the settings. "Verified" is given by admins and kept. */
create or replace function private.recompute_trust(uid uuid)
returns void
language plpgsql
security definer
set search_path = ''
as $$
declare
  p public.profiles;
  confirmed boolean;
  c jsonb := private.setting('trust.contributor');
  t jsonb := private.setting('trust.trusted');
  violations int;
  age_days numeric;
  level public.trust_level := 'new';
  rank_of jsonb := '{"new": 0, "contributor": 1, "trusted": 2, "verified": 3}';
begin
  select * into p from public.profiles where id = uid for update;
  if not found then return; end if;
  select email_confirmed_at is not null into confirmed from auth.users where id = uid;
  select count(*) into violations from public.karma_transactions where user_id = uid and reason = 'malware_removed';
  if p.trust_level = 'verified' and violations = 0 then return; end if;
  age_days := extract(epoch from now() - p.created_at) / 86400;
  if p.karma >= coalesce((c ->> 'karma')::int, 50) and age_days >= coalesce((c ->> 'min_account_days')::int, 7)
     and (confirmed or not coalesce((c ->> 'requires_verified_email')::boolean, true)) then
    level := 'contributor';
  end if;
  if level = 'contributor' and p.karma >= coalesce((t ->> 'karma')::int, 200) and age_days >= coalesce((t ->> 'min_account_days')::int, 30)
     and violations <= coalesce((t ->> 'max_confirmed_violations')::int, 0) then
    level := 'trusted';
  end if;
  if level is distinct from p.trust_level then
    update public.profiles set trust_level = level, is_verified_maker = false where id = uid;
    insert into public.audit_logs (actor_id, action, target_type, target_id, details)
    values (null, 'trust.change', 'profile', uid::text, jsonb_build_object('from', p.trust_level, 'to', level, 'karma', p.karma));
    if (rank_of ->> level::text)::int > (rank_of ->> p.trust_level::text)::int then
      perform private.notify(uid, 'trust_up', jsonb_build_object('level', level), '/dashboard');
    end if;
  end if;
end;
$$;

/** Pay karma once per (person, reason, ref), keep the cached total, re-check the trust level. */
create or replace function private.award(uid uuid, why text, ref_key text, pts integer default null)
returns boolean
language plpgsql
security definer
set search_path = ''
as $$
declare
  amount int := coalesce(pts, private.points(why));
  done int;
begin
  if uid is null or amount = 0 then return false; end if;
  insert into public.karma_transactions (user_id, amount, reason, ref) values (uid, amount, why, coalesce(ref_key, ''))
  on conflict (user_id, reason, ref) do nothing;
  get diagnostics done = row_count;
  if done = 0 then return false; end if;
  update public.profiles set karma = karma + amount where id = uid;
  perform private.recompute_trust(uid);
  return true;
end;
$$;

-- =====================================================================
-- Events → karma + notifications
-- =====================================================================
create or replace function private.on_product_change()
returns trigger
language plpgsql
security definer
set search_path = ''
as $$
declare
  th int;
  link text := '/products/' || new.slug;
begin
  if new.status is distinct from old.status then
    if new.status = 'published' then
      if not exists (select 1 from public.karma_transactions where user_id = new.owner_id and reason = 'first_product') then
        perform private.award(new.owner_id, 'first_product', new.id::text);
      elsif not exists (select 1 from public.karma_transactions where user_id = new.owner_id and reason = 'first_product' and ref = new.id::text) then
        perform private.award(new.owner_id, 'product', new.id::text);
      end if;
      perform private.notify(new.owner_id, 'product_published', jsonb_build_object('title', new.title), link);
    elsif new.status in ('needs_changes', 'rejected', 'suspended') then
      perform private.notify(new.owner_id, 'product_' || new.status::text, jsonb_build_object('title', new.title, 'note', new.moderation_note), '/dashboard');
    end if;
  end if;
  if new.download_count > old.download_count then
    foreach th in array array[100, 500, 2000] loop
      if old.download_count < th and new.download_count >= th then
        perform private.award(new.owner_id, 'downloads_' || th, new.id::text);
        perform private.notify(new.owner_id, 'downloads_milestone', jsonb_build_object('title', new.title, 'count', th), link);
      end if;
    end loop;
  end if;
  return null;
end;
$$;
create trigger products_events after update on public.products
  for each row execute function private.on_product_change();

create or replace function private.on_file_change()
returns trigger
language plpgsql
security definer
set search_path = ''
as $$
begin
  if new.scan_status = 'malicious' and old.scan_status is distinct from 'malicious' then
    perform private.notify(new.uploader_id, 'file_malware', jsonb_build_object('name', new.original_filename), '/dashboard');
  elsif new.approval_status = 'rejected' and old.approval_status <> 'rejected' then
    perform private.notify(new.uploader_id, 'file_rejected', jsonb_build_object('name', new.original_filename, 'note', new.rejected_reason), '/dashboard');
  end if;
  return null;
end;
$$;
create trigger product_files_events after update on public.product_files
  for each row execute function private.on_file_change();

create or replace function private.on_idea_change()
returns trigger
language plpgsql
security definer
set search_path = ''
as $$
declare
  link text := '/ideas/' || new.slug;
  builder uuid;
  old_builder uuid;
begin
  if old.upvote_count < 5 and new.upvote_count >= 5 then
    perform private.award(new.creator_id, 'idea_votes_5', new.id::text);
  end if;
  if new.status is distinct from old.status then
    select maker_id into builder from public.idea_proposals where id = new.selected_proposal_id;
    if new.status = 'builder_selected' then
      perform private.notify(builder, 'builder_selected', jsonb_build_object('title', new.title), link);
    elsif new.status = 'completed' then
      perform private.award(new.creator_id, 'idea_completed', new.id::text);
      perform private.award(builder, 'idea_delivered', new.id::text);
      perform private.notify(new.creator_id, 'idea_completed', jsonb_build_object('title', new.title), link);
      -- everyone who wanted it
      insert into public.notifications (recipient_id, type, data, url)
      select v.user_id, 'idea_completed', jsonb_build_object('title', new.title), link
        from public.idea_votes v where v.idea_id = new.id and v.user_id not in (new.creator_id, coalesce(builder, new.creator_id));
    elsif new.status = 'receiving_proposals' and old.status in ('builder_selected', 'in_progress', 'beta') then
      select maker_id into old_builder from public.idea_proposals where id = old.selected_proposal_id;
      perform private.notify(old_builder, 'builder_released', jsonb_build_object('title', new.title), link);
      perform private.notify(new.creator_id, 'idea_reopened', jsonb_build_object('title', new.title), link);
    end if;
  end if;
  return null;
end;
$$;
create trigger ideas_events after update on public.ideas
  for each row execute function private.on_idea_change();

create or replace function private.on_proposal_insert()
returns trigger
language plpgsql
security definer
set search_path = ''
as $$
declare
  i public.ideas;
begin
  select * into i from public.ideas where id = new.idea_id;
  perform private.notify(i.creator_id, 'new_proposal',
    jsonb_build_object('title', i.title, 'name', (select display_name from public.profiles where id = new.maker_id)), '/ideas/' || i.slug);
  return null;
end;
$$;
create trigger idea_proposals_events after insert on public.idea_proposals
  for each row execute function private.on_proposal_insert();

create or replace function private.on_idea_update_insert()
returns trigger
language plpgsql
security definer
set search_path = ''
as $$
declare
  i public.ideas;
begin
  select * into i from public.ideas where id = new.idea_id;
  perform private.notify(i.creator_id, 'idea_update', jsonb_build_object('title', i.title, 'progress', new.progress), '/ideas/' || i.slug);
  return null;
end;
$$;
create trigger idea_updates_events after insert on public.idea_updates
  for each row execute function private.on_idea_update_insert();

create or replace function private.on_comment_insert()
returns trigger
language plpgsql
security definer
set search_path = ''
as $$
declare
  i public.ideas;
begin
  if new.idea_id is null then return null; end if;
  select * into i from public.ideas where id = new.idea_id;
  if i.creator_id <> new.author_id then
    perform private.notify(i.creator_id, 'idea_comment',
      jsonb_build_object('title', i.title, 'name', (select display_name from public.profiles where id = new.author_id)), '/ideas/' || i.slug);
  end if;
  return null;
end;
$$;
create trigger comments_events after insert on public.comments
  for each row execute function private.on_comment_insert();

create or replace function private.on_review_insert()
returns trigger
language plpgsql
security definer
set search_path = ''
as $$
declare
  p public.products;
begin
  select * into p from public.products where id = new.product_id;
  perform private.notify(p.owner_id, 'new_review',
    jsonb_build_object('title', p.title, 'rating', new.rating, 'name', (select display_name from public.profiles where id = new.author_id)), '/products/' || p.slug);
  return null;
end;
$$;
create trigger reviews_events after insert on public.reviews
  for each row execute function private.on_review_insert();

/** Helpful votes pay the review's author, up to a daily maximum. */
create or replace function private.on_helpful_insert()
returns trigger
language plpgsql
security definer
set search_path = ''
as $$
declare
  author uuid;
  today int;
begin
  select author_id into author from public.reviews where id = new.review_id;
  select coalesce(sum(amount), 0) into today from public.karma_transactions
   where user_id = author and reason = 'review_helpful' and created_at > now() - interval '1 day';
  if today + private.points('review_helpful') <= private.points('review_helpful_daily_max') then
    perform private.award(author, 'review_helpful', new.review_id::text || ':' || new.user_id::text);
  end if;
  return null;
end;
$$;
create trigger review_helpful_events after insert on public.review_helpful_votes
  for each row execute function private.on_helpful_insert();

create or replace function private.on_follow_insert()
returns trigger
language plpgsql
security definer
set search_path = ''
as $$
declare
  who public.profiles;
begin
  select * into who from public.profiles where id = new.follower_id;
  perform private.notify(new.following_id, 'new_follower', jsonb_build_object('name', who.display_name), '/makers/' || who.username);
  return null;
end;
$$;
create trigger follows_events after insert on public.follows
  for each row execute function private.on_follow_insert();

-- =====================================================================
-- Reports
-- =====================================================================
/** Who is responsible for a reported thing (for karma), and where it lives (for links). */
create or replace function private.report_target(kind text, tid uuid, out owner_id uuid, out link text)
language plpgsql stable security definer set search_path = ''
as $$
begin
  case kind
    when 'product' then select p.owner_id, '/products/' || p.slug into owner_id, link from public.products p where p.id = tid;
    when 'file' then select f.uploader_id, '/products/' || p.slug into owner_id, link from public.product_files f join public.products p on p.id = f.product_id where f.id = tid;
    when 'review' then select r.author_id, '/products/' || p.slug into owner_id, link from public.reviews r join public.products p on p.id = r.product_id where r.id = tid;
    when 'comment' then select c.author_id, '/ideas/' || i.slug into owner_id, link from public.comments c left join public.ideas i on i.id = c.idea_id where c.id = tid;
    when 'idea' then select i.creator_id, '/ideas/' || i.slug into owner_id, link from public.ideas i where i.id = tid;
    when 'user' then select u.id, '/makers/' || u.username into owner_id, link from public.profiles u where u.id = tid;
    else null;
  end case;
end;
$$;

create or replace function public.file_report(target_type text, target_id uuid, reason public.report_reason, details text default '')
returns text  -- 'reported' or 'quarantined'
language plpgsql
security definer
set search_path = ''
as $$
#variable_conflict use_variable
declare
  me public.profiles := private.me_active();
  tgt record;
  per_day int := coalesce((private.setting('reports.per_day') #>> '{}')::int, 10);
  aq jsonb := private.setting('reports.auto_quarantine');
  strong int;
  result text := 'reported';
begin
  select * into tgt from private.report_target(target_type, target_id);
  if tgt.owner_id is null then raise exception 'unknown target' using errcode = 'P0002'; end if;
  if tgt.owner_id = me.id then raise exception 'own content' using errcode = '22023'; end if;
  if (select count(*) from public.reports r where r.reporter_id = me.id and r.created_at > now() - interval '1 day') >= per_day then
    raise exception 'too many reports' using errcode = '54000';
  end if;
  insert into public.reports (reporter_id, target_type, target_id, reason, details)
  values (me.id, target_type, target_id, reason, left(btrim(coalesce(details, '')), 1000))
  on conflict on constraint reports_reporter_id_target_type_target_id_key do update set reason = excluded.reason, details = excluded.details
    where public.reports.status = 'open';

  -- auto-quarantine: enough malware reports from established members, or one from a moderator
  if reason = 'malware' and target_type in ('product', 'file') then
    select count(distinct r.reporter_id) into strong
      from public.reports r join public.profiles p on p.id = r.reporter_id
     where r.target_type = target_type and r.target_id = target_id and r.status = 'open' and r.reason = 'malware'
       and p.trust_level::text in (select jsonb_array_elements_text(coalesce(aq -> 'reporter_levels', '["contributor","trusted","verified"]')));
    if private.is_moderator() or strong >= coalesce((aq ->> 'malware_reports')::int, 3) then
      if target_type = 'product' then
        update public.products set status = 'in_review', quarantined_at = now(),
               moderation_note = 'Hidden while a moderator checks malware reports.'
         where id = target_id and status = 'published';
      else
        update public.product_files set quarantined_at = now() where id = target_id and quarantined_at is null;
      end if;
      if found then
        result := 'quarantined';
        insert into public.audit_logs (actor_id, action, target_type, target_id, details)
        values (me.id, 'report.auto_quarantine', target_type, target_id::text, jsonb_build_object('reports', strong));
        perform private.notify(tgt.owner_id, 'quarantined', jsonb_build_object('kind', target_type), '/dashboard');
      end if;
    end if;
  end if;
  return result;
end;
$$;

/**
 * Moderators decide. confirm: reporters earn karma; action 'hide' removes the content
 * (and takes karma for spam or malware). dismiss: anything auto-hidden comes back.
 */
create or replace function public.resolve_report(rid uuid, decision text, action text default 'none', note text default null)
returns void
language plpgsql
security definer
set search_path = ''
as $$
declare
  r public.reports;
  tgt record;
  rep record;
  is_malware boolean;
begin
  if not private.is_moderator() then raise exception 'moderators only' using errcode = '42501'; end if;
  select * into r from public.reports where id = rid for update;
  if not found then raise exception 'unknown report' using errcode = 'P0002'; end if;
  if decision not in ('confirm', 'dismiss') or action not in ('none', 'hide') then raise exception 'unknown decision' using errcode = '22023'; end if;
  select * into tgt from private.report_target(r.target_type, r.target_id);
  is_malware := exists (select 1 from public.reports x where x.target_type = r.target_type and x.target_id = r.target_id
                         and x.status = 'open' and x.reason in ('malware', 'cracked'));

  -- every open report on the same thing gets the same answer
  for rep in update public.reports set status = case when decision = 'confirm' then 'confirmed'::public.report_status else 'dismissed'::public.report_status end,
               resolution_note = note, resolved_by = auth.uid(), resolved_at = now()
             where target_type = r.target_type and target_id = r.target_id and status = 'open'
             returning id, reporter_id
  loop
    if decision = 'confirm' then perform private.award(rep.reporter_id, 'report_confirmed', rep.id::text); end if;
    perform private.notify(rep.reporter_id, 'report_' || case when decision = 'confirm' then 'confirmed' else 'dismissed' end, '{}', tgt.link);
  end loop;

  if decision = 'confirm' and action = 'hide' then
    case r.target_type
      when 'product' then update public.products set status = 'suspended', moderation_note = coalesce(note, 'Removed after reports.') where id = r.target_id;
      when 'file' then
        update public.product_files set approval_status = 'rejected', rejected_reason = coalesce(note, 'Removed after reports.') where id = r.target_id;
        if is_malware then
          insert into public.blocked_hashes (sha256, reason, created_by)
          select sha256, 'confirmed malware report', auth.uid() from public.product_files where id = r.target_id and sha256 is not null
          on conflict do nothing;
        end if;
      when 'review' then update public.reviews set status = 'hidden' where id = r.target_id;
      when 'comment' then update public.comments set status = 'hidden' where id = r.target_id;
      when 'idea' then update public.ideas set status = 'closed', closed_reason = coalesce(note, 'removed after reports') where id = r.target_id;
      when 'user' then update public.profiles set is_suspended = true where id = r.target_id;
    end case;
    if is_malware and r.target_type in ('product', 'file') then
      -- confirmed malware/piracy: big karma loss and back to "new"
      perform private.award(tgt.owner_id, 'malware_removed', r.target_type || ':' || r.target_id::text);
      update public.profiles set trust_level = 'new', is_verified_maker = false where id = tgt.owner_id;
    elsif r.reason = 'spam' then
      perform private.award(tgt.owner_id, 'spam_removed', r.target_type || ':' || r.target_id::text);
    end if;
  elsif decision = 'dismiss' then
    update public.products set status = 'published', quarantined_at = null, moderation_note = null
     where r.target_type = 'product' and id = r.target_id and quarantined_at is not null and status = 'in_review';
    update public.product_files set quarantined_at = null where r.target_type = 'file' and id = r.target_id;
  end if;

  insert into public.audit_logs (actor_id, action, target_type, target_id, details)
  values (auth.uid(), 'report.' || decision, r.target_type, r.target_id::text, jsonb_build_object('action', action, 'note', note, 'report', rid));
end;
$$;

-- downloads also skip quarantined files (replaces the Phase 3 version, same signature)
create or replace function public.record_download(fid uuid, visitor_hash text, ts bigint, sig text)
returns table (storage_key text, original_filename text)
language plpgsql
security definer
set search_path = ''
as $$
#variable_conflict use_column
declare
  f public.product_files;
  per_min int := coalesce((private.setting('downloads.per_minute') #>> '{}')::int, 20);
  secret text := (select value from private.app_secrets where name = 'download_signing');
  inserted int;
begin
  if secret is null then raise exception 'downloads not configured' using errcode = '55000'; end if;
  if visitor_hash !~ '^[0-9a-f]{64}$' or abs(extract(epoch from now()) - ts) > 120
     or sig is distinct from encode(extensions.hmac(fid::text || ':' || visitor_hash || ':' || ts::text, secret, 'sha256'), 'hex') then
    raise exception 'bad request' using errcode = '22023';
  end if;
  select pf.* into f from public.product_files pf join public.products p on p.id = pf.product_id
   where pf.id = fid and pf.approval_status = 'approved' and pf.storage_bucket = 'approved' and pf.quarantined_at is null and p.status = 'published';
  if not found then raise exception 'not available' using errcode = 'P0002'; end if;
  if (select count(*) from public.downloads d where d.ip_hash = visitor_hash and d.created_at > now() - interval '1 minute') >= per_min then
    raise exception 'too many downloads' using errcode = '54000';
  end if;
  insert into public.downloads (product_id, file_id, user_id, ip_hash)
  values (f.product_id, f.id, auth.uid(), visitor_hash)
  on conflict (file_id, ip_hash, day) do nothing;
  get diagnostics inserted = row_count;
  -- the maker's own downloads don't count
  if inserted > 0 and auth.uid() is distinct from (select owner_id from public.products where id = f.product_id) then
    update public.products set download_count = download_count + 1 where id = f.product_id;
  end if;
  return query select f.storage_key, f.original_filename;
end;
$$;

/** Daily: promote people whose account became old enough (karma alone triggers it immediately). */
create or replace function public.run_trust_housekeeping()
returns integer
language plpgsql
security definer
set search_path = ''
as $$
declare
  u record;
  n int := 0;
begin
  for u in select id from public.profiles where trust_level in ('new', 'contributor')
             and karma >= coalesce((private.setting('trust.contributor') ->> 'karma')::int, 50) loop
    perform private.recompute_trust(u.id);
    n := n + 1;
  end loop;
  return n;
end;
$$;

-- =====================================================================
-- Function permissions
-- =====================================================================
revoke all on function private.notify(uuid, text, jsonb, text) from public;
revoke all on function private.points(text) from public;
revoke all on function private.recompute_trust(uuid) from public;
revoke all on function private.award(uuid, text, text, integer) from public;
revoke all on function private.report_target(text, uuid) from public;
revoke all on function public.file_report(text, uuid, public.report_reason, text) from public, anon;
revoke all on function public.resolve_report(uuid, text, text, text) from public, anon;
revoke all on function public.run_trust_housekeeping() from public, anon, authenticated;
grant execute on function public.file_report(text, uuid, public.report_reason, text) to authenticated;
grant execute on function public.resolve_report(uuid, text, text, text) to authenticated;
grant execute on function public.run_trust_housekeeping() to service_role;

do $$
begin
  if exists (select 1 from pg_extension where extname = 'pg_cron') then
    perform cron.schedule('trust-housekeeping', '45 3 * * *', 'select public.run_trust_housekeeping()');
  end if;
end;
$$;
