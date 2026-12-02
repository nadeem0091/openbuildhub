-- =====================================================================
-- OpenBuild Hub — Phase 3 file pipeline
-- product_files, scan_jobs, file_scan_results, blocked_hashes, downloads.
-- Uploads go to a private quarantine bucket under a random key. Only the
-- scanner worker (service_role) claims jobs and records results. Users never
-- write these tables directly; every step is a checked function.
-- =====================================================================

create type public.scan_status as enum ('uploading', 'queued', 'scanning', 'clean', 'suspicious', 'malicious', 'error');
create type public.file_approval as enum ('pending', 'approved', 'rejected');
create type public.scan_verdict as enum ('clean', 'suspicious', 'malicious', 'error', 'skipped');
create type public.job_status as enum ('queued', 'running', 'done', 'failed');

-- ---------------------------------------------------------------------
-- product_files
-- ---------------------------------------------------------------------
create table public.product_files (
  id                uuid primary key default gen_random_uuid(),
  product_id        uuid not null references public.products (id) on delete cascade,
  version_id        uuid not null references public.product_versions (id) on delete cascade,
  uploader_id       uuid not null references public.profiles (id) on delete cascade,
  storage_bucket    text not null default 'quarantine' check (storage_bucket in ('quarantine', 'approved')),
  storage_key       text not null unique,                          -- random, never user-chosen, never sent to browsers
  original_filename text not null check (char_length(original_filename) between 1 and 200),
  extension         text not null,
  declared_size     bigint not null check (declared_size > 0),
  size_bytes        bigint,                                        -- measured by the scanner (authoritative)
  detected_type     text,
  sha256            text check (sha256 ~ '^[0-9a-f]{64}$'),
  scan_status       public.scan_status not null default 'uploading',
  approval_status   public.file_approval not null default 'pending',
  is_primary        boolean not null default true,
  apk_package       text,
  apk_cert_sha256   text,
  signer_name       text,
  rejected_reason   text,
  scanned_at        timestamptz,
  approved_at       timestamptz,
  approval_source   text check (approval_source in ('scanner', 'moderator')),  -- shown on the public safety panel
  created_at        timestamptz not null default now(),
  updated_at        timestamptz not null default now()
);
create index product_files_product_idx on public.product_files (product_id);
create index product_files_version_idx on public.product_files (version_id);
create index product_files_uploader_day_idx on public.product_files (uploader_id, created_at);
create index product_files_sha_idx on public.product_files (sha256);
create trigger product_files_touch before update on public.product_files
  for each row execute function private.touch_updated_at();

create table public.scan_jobs (
  id              uuid primary key default gen_random_uuid(),
  file_id         uuid not null references public.product_files (id) on delete cascade,
  status          public.job_status not null default 'queued',
  attempts        smallint not null default 0,
  next_attempt_at timestamptz not null default now(),
  locked_at       timestamptz,
  locked_by       text,
  last_error      text,
  created_at      timestamptz not null default now()
);
create index scan_jobs_ready_idx on public.scan_jobs (status, next_attempt_at);

create table public.file_scan_results (
  id              uuid primary key default gen_random_uuid(),
  file_id         uuid not null references public.product_files (id) on delete cascade,
  scanner         text not null,
  scanner_version text,
  verdict         public.scan_verdict not null,
  details         jsonb not null default '{}',
  created_at      timestamptz not null default now()
);
create index file_scan_results_file_idx on public.file_scan_results (file_id);

create table public.blocked_hashes (
  sha256     text primary key check (sha256 ~ '^[0-9a-f]{64}$'),
  reason     text not null,
  created_by uuid references public.profiles (id) on delete set null,
  created_at timestamptz not null default now()
);

-- one row per (file, visitor fingerprint, day): unique downloads, no raw IPs
create table public.downloads (
  id         bigint generated always as identity primary key,
  product_id uuid not null references public.products (id) on delete cascade,
  file_id    uuid not null references public.product_files (id) on delete cascade,
  user_id    uuid references public.profiles (id) on delete set null,
  ip_hash    text not null check (char_length(ip_hash) = 64),
  day        date not null default (now() at time zone 'utc')::date,
  created_at timestamptz not null default now(),
  unique (file_id, ip_hash, day)
);
create index downloads_created_idx on public.downloads (created_at);

insert into public.platform_settings (key, value, is_public, description) values
  ('files.max_per_version', '5', true, 'Files allowed per version'),
  ('files.allowed_extensions', '{"desktop": ["exe","msi","zip","dmg","pkg","appimage","deb","rpm","tar.gz"], "mobile": ["apk"], "web": ["zip","tar.gz"], "templates": ["zip","tar.gz","md","json","pdf"], "ai": ["zip","tar.gz","md","json","pdf","exe","msi","dmg","appimage","deb"], "extensions": ["zip","crx"], "scripts": ["zip","tar.gz","md","json"]}', true, 'Allowed file types per kind of software'),
  ('files.executable_extensions', '["exe","msi","apk","dmg","pkg","appimage","deb","rpm","crx"]', false, 'Treated as programs: always human-reviewed unless the maker is trusted'),
  ('files.auto_approve_levels', '{"executable": ["trusted", "verified"], "other": ["contributor", "trusted", "verified"]}', false, 'Clean files from these trust levels skip manual review'),
  ('downloads.per_minute', '20', false, 'Downloads allowed per visitor fingerprint per minute')
on conflict (key) do nothing;

-- =====================================================================
-- Privileges + RLS. Users only READ (and only what they may see).
-- storage_key / storage_bucket are never readable through the API.
-- =====================================================================
revoke all on public.product_files, public.scan_jobs, public.file_scan_results, public.blocked_hashes, public.downloads
  from anon, authenticated;
grant select (id, product_id, version_id, uploader_id, original_filename, extension, declared_size, size_bytes, detected_type,
              sha256, scan_status, approval_status, is_primary, apk_package, apk_cert_sha256, signer_name, rejected_reason,
              scanned_at, approved_at, approval_source, created_at, updated_at)
  on public.product_files to anon, authenticated;
grant select on public.file_scan_results to anon, authenticated;
grant select on public.blocked_hashes to authenticated;

alter table public.product_files enable row level security;
alter table public.scan_jobs enable row level security;
alter table public.file_scan_results enable row level security;
alter table public.blocked_hashes enable row level security;
alter table public.downloads enable row level security;

create policy "approved files of public software, own files, moderators" on public.product_files
  for select to anon, authenticated
  using (approval_status = 'approved' and exists (select 1 from public.products p where p.id = product_id and p.status = 'published')
         or uploader_id = (select auth.uid()) or (select private.is_moderator()));
create policy "results follow file" on public.file_scan_results
  for select to anon, authenticated
  using (exists (select 1 from public.product_files f where f.id = file_id));  -- product_files RLS applies inside
create policy "moderators see blocked hashes" on public.blocked_hashes
  for select to authenticated using ((select private.is_moderator()));
-- scan_jobs and downloads: no policies → no API access except service_role (worker).

-- =====================================================================
-- Helpers
-- =====================================================================
create or replace function private.file_extension(name text)
returns text language sql immutable set search_path = ''
as $$
  select case when lower(name) like '%.tar.gz' then 'tar.gz' else lower(substring(name from '\.([A-Za-z0-9]{1,10})$')) end;
$$;

create or replace function private.setting(k text)
returns jsonb language sql stable security definer set search_path = ''
as $$ select value from public.platform_settings where key = k; $$;

-- Decide what happens to submitted software once no file of its version is waiting for a scan:
-- publish (owner is moderator/trusted, nothing pending, has a link or an approved file) or review.
create or replace function private.settle_product(pid uuid)
returns void
language plpgsql
security definer
set search_path = ''
as $$
declare
  p public.products;
  owner public.profiles;
  v uuid;
  auto_levels text[];
  owner_auto boolean;
  pending boolean;
  has_ok boolean;
begin
  select * into p from public.products where id = pid for update;
  if not found or p.status <> 'scanning' then return; end if;
  select id into v from public.product_versions where product_id = pid and status in ('draft', 'in_review') order by created_at desc limit 1;
  if v is null then return; end if;
  if exists (select 1 from public.product_files where version_id = v and scan_status in ('uploading', 'queued', 'scanning')) then
    return;  -- still waiting for the scanner
  end if;
  select * into owner from public.profiles where id = p.owner_id;
  select coalesce(array(select jsonb_array_elements_text(private.setting('products.link_auto_publish_levels'))), array['trusted', 'verified']) into auto_levels;
  owner_auto := exists (select 1 from public.user_roles r where r.user_id = p.owner_id) or owner.trust_level::text = any (auto_levels);
  pending := exists (select 1 from public.product_files where version_id = v and approval_status = 'pending');
  has_ok := exists (select 1 from public.product_files where version_id = v and approval_status = 'approved')
            or exists (select 1 from public.external_links where version_id = v);
  if owner_auto and not pending and has_ok then
    update public.product_versions set status = 'published', published_at = now() where id = v;
    update public.products set status = 'published', published_at = coalesce(published_at, now()) where id = pid;
  else
    update public.product_versions set status = 'in_review' where id = v;
    update public.products set status = 'in_review' where id = pid;
  end if;
end;
$$;

-- =====================================================================
-- Upload (called by the signed-in maker through the website)
-- =====================================================================
create or replace function public.begin_file_upload(pid uuid, file_name text, file_size bigint)
returns table (file_id uuid, storage_key text)
language plpgsql
security definer
set search_path = ''
as $$
#variable_conflict use_column
declare
  p public.products;
  me public.profiles;
  v uuid;
  ext text := private.file_extension(file_name);
  allowed jsonb := private.setting('files.allowed_extensions');
  ok_ext boolean := false;
  k text;
  max_mb int := coalesce((private.setting('limits.max_file_mb') #>> '{}')::int, 500);
  per_day int;
  quota_mb int;
  used bigint;
  global_used bigint;
  new_key text := gen_random_uuid()::text;
  new_id uuid;
begin
  select * into p from public.products where id = pid;
  if not found or p.owner_id <> auth.uid() then
    raise exception 'not your software' using errcode = '42501';
  end if;
  select * into me from public.profiles where id = auth.uid();
  if me.is_suspended then raise exception 'account suspended' using errcode = '42501'; end if;
  if p.status not in ('draft', 'needs_changes') then
    raise exception 'files can only be added to drafts' using errcode = '22023';
  end if;
  select id into v from public.product_versions where product_id = pid and status = 'draft' order by created_at desc limit 1;
  if v is null then raise exception 'save the draft first' using errcode = '22023'; end if;

  if ext is null or cardinality(p.kinds) = 0 then raise exception 'file type not allowed' using errcode = '22023'; end if;
  foreach k in array p.kinds loop
    if allowed -> k ? ext then ok_ext := true; end if;
  end loop;
  if not ok_ext then raise exception 'file type not allowed' using errcode = '22023'; end if;
  if file_size <= 0 or file_size > max_mb::bigint * 1024 * 1024 then
    raise exception 'file too large' using errcode = '22023';
  end if;
  if char_length(file_name) > 200 or file_name ~ '[/\\[:cntrl:]]' then
    raise exception 'bad file name' using errcode = '22023';
  end if;
  if (select count(*) from public.product_files where version_id = v and approval_status <> 'rejected')
     >= coalesce((private.setting('files.max_per_version') #>> '{}')::int, 5) then
    raise exception 'too many files' using errcode = '22023';
  end if;

  per_day := coalesce((private.setting('limits.uploads_per_day') ->> me.trust_level::text)::int, 2);
  if (select count(*) from public.product_files where uploader_id = me.id and created_at > now() - interval '1 day') >= per_day then
    raise exception 'daily upload limit' using errcode = '22023';
  end if;
  quota_mb := coalesce((private.setting('limits.user_storage_mb') ->> case when me.is_verified_maker then 'verified' else 'default' end)::int, 1024);
  select coalesce(sum(coalesce(size_bytes, declared_size)), 0) into used from public.product_files
   where uploader_id = me.id and approval_status <> 'rejected';
  if used + file_size > quota_mb::bigint * 1024 * 1024 then
    raise exception 'storage quota' using errcode = '22023';
  end if;
  select coalesce(sum(coalesce(size_bytes, declared_size)), 0) into global_used from public.product_files where approval_status <> 'rejected';
  if global_used + file_size > coalesce((private.setting('limits.global_storage_gb') #>> '{}')::numeric, 8) * 1024 * 1024 * 1024 then
    raise exception 'platform storage full' using errcode = '22023';
  end if;

  insert into public.product_files (product_id, version_id, uploader_id, storage_key, original_filename, extension, declared_size)
  values (pid, v, me.id, new_key, btrim(file_name), ext, file_size)
  returning id into new_id;
  return query select new_id, new_key;
end;
$$;

-- After the browser finished uploading: queue the scan.
create or replace function public.finish_file_upload(fid uuid)
returns void
language plpgsql
security definer
set search_path = ''
as $$
begin
  update public.product_files set scan_status = 'queued'
   where id = fid and uploader_id = auth.uid() and scan_status = 'uploading';
  if not found then raise exception 'not your upload' using errcode = '42501'; end if;
  insert into public.scan_jobs (file_id) values (fid);
end;
$$;

-- The maker removes a file that isn't approved yet (or a stuck upload).
create or replace function public.remove_my_file(fid uuid)
returns text  -- the storage key, so the website can delete the object
language plpgsql
security definer
set search_path = ''
as $$
declare
  k text;
begin
  delete from public.product_files
   where id = fid and uploader_id = auth.uid() and approval_status <> 'approved' and scan_status <> 'malicious'
         and exists (select 1 from public.products p where p.id = product_id and p.status in ('draft', 'needs_changes'))
  returning storage_key into k;
  if k is null then raise exception 'cannot remove this file' using errcode = '42501'; end if;
  return k;
end;
$$;

-- =====================================================================
-- Scanner worker (service_role only)
-- =====================================================================
create or replace function public.claim_scan_job(worker text)
returns table (job_id uuid, file_id uuid, storage_key text, extension text, declared_size bigint, product_id uuid, kinds text[], attempts smallint)
language plpgsql
security definer
set search_path = ''
as $$
#variable_conflict use_column
declare
  j public.scan_jobs;
begin
  -- jobs stuck "running" for 15 minutes are retried
  update public.scan_jobs set status = 'queued', locked_at = null, locked_by = null
   where status = 'running' and locked_at < now() - interval '15 minutes';
  select * into j from public.scan_jobs
   where status = 'queued' and next_attempt_at <= now()
   order by created_at
   for update skip locked
   limit 1;
  if not found then return; end if;
  update public.scan_jobs set status = 'running', locked_at = now(), locked_by = worker, attempts = attempts + 1 where id = j.id;
  update public.product_files set scan_status = 'scanning' where id = j.file_id;
  return query
    select j.id, f.id, f.storage_key, f.extension, f.declared_size, f.product_id, p.kinds, (j.attempts + 1)::smallint
    from public.product_files f join public.products p on p.id = f.product_id
    where f.id = j.file_id;
end;
$$;

-- Records results and decides. Returns 'approve' (worker copies to the approved bucket
-- and calls promote_file), 'review', or 'reject'.
create or replace function public.complete_scan(
  job uuid, fid uuid, sha text, measured_size bigint, file_type text, overall public.scan_verdict, results jsonb,
  apk_pkg text default null, apk_cert text default null, signer text default null
)
returns text
language plpgsql
security definer
set search_path = ''
as $$
declare
  f public.product_files;
  owner public.profiles;
  is_exec boolean;
  levels jsonb := private.setting('files.auto_approve_levels');
  auto boolean;
  r jsonb;
  decision text;
begin
  select * into f from public.product_files where id = fid for update;
  if not found then raise exception 'unknown file'; end if;
  for r in select * from jsonb_array_elements(results) loop
    insert into public.file_scan_results (file_id, scanner, scanner_version, verdict, details)
    values (fid, r ->> 'scanner', r ->> 'version', (r ->> 'verdict')::public.scan_verdict, coalesce(r -> 'details', '{}'));
  end loop;
  update public.product_files set sha256 = sha, size_bytes = measured_size, detected_type = file_type,
         scan_status = case overall when 'clean' then 'clean' when 'suspicious' then 'suspicious' when 'malicious' then 'malicious' else 'error' end::public.scan_status,
         apk_package = apk_pkg, apk_cert_sha256 = apk_cert, signer_name = signer, scanned_at = now()
   where id = fid;
  update public.scan_jobs set status = 'done', locked_at = null where id = job;

  if overall = 'malicious' then
    update public.product_files set approval_status = 'rejected', rejected_reason = 'malware detected' where id = fid;
    insert into public.blocked_hashes (sha256, reason) values (sha, 'malware detected by scanner') on conflict do nothing;
    update public.products set moderation_note = 'A file was flagged as malware and rejected.' where id = f.product_id;
    insert into public.audit_logs (actor_id, action, target_type, target_id, details)
    values (null, 'file.malware', 'product_file', fid::text, jsonb_build_object('sha256', sha, 'uploader', f.uploader_id));
    decision := 'reject';
  else
    select * into owner from public.profiles where id = f.uploader_id;
    is_exec := private.setting('files.executable_extensions') ? f.extension;
    auto := overall = 'clean' and (
      exists (select 1 from public.user_roles x where x.user_id = owner.id)
      or (levels -> case when is_exec then 'executable' else 'other' end) ? owner.trust_level::text);
    decision := case when auto then 'approve' else 'review' end;
  end if;
  if decision <> 'approve' then
    perform private.settle_product(f.product_id);  -- 'approve' settles in promote_file, after the copy
  end if;
  return decision;
end;
$$;

-- After the worker (or website, for a moderator) copied the object to the approved bucket.
create or replace function public.promote_file(fid uuid)
returns void
language plpgsql
security definer
set search_path = ''
as $$
declare
  pid uuid;
begin
  update public.product_files set approval_status = 'approved', storage_bucket = 'approved', approved_at = now(), approval_source = 'scanner'
   where id = fid and scan_status in ('clean', 'suspicious', 'error')
  returning product_id into pid;
  if pid is null then raise exception 'cannot approve this file'; end if;
  perform private.settle_product(pid);
end;
$$;

create or replace function public.fail_scan_job(job uuid, err text)
returns void
language plpgsql
security definer
set search_path = ''
as $$
declare
  j public.scan_jobs;
begin
  select * into j from public.scan_jobs where id = job for update;
  if j.attempts >= 3 then
    update public.scan_jobs set status = 'failed', last_error = left(err, 500), locked_at = null where id = job;
    update public.product_files set scan_status = 'error' where id = j.file_id;   -- goes to manual review
    perform private.settle_product((select product_id from public.product_files where id = j.file_id));
  else
    update public.scan_jobs set status = 'queued', last_error = left(err, 500), locked_at = null,
           next_attempt_at = now() + make_interval(mins => power(2, j.attempts)::int) where id = job;
    update public.product_files set scan_status = 'queued' where id = j.file_id;
  end if;
end;
$$;

-- =====================================================================
-- Moderators
-- =====================================================================
create or replace function public.moderate_file(fid uuid, decision text, note text default null)
returns text  -- storage key: on 'approve' the website copies the object, then calls promote_file
language plpgsql
security definer
set search_path = ''
as $$
declare
  f public.product_files;
begin
  if not private.is_moderator() then raise exception 'moderators only' using errcode = '42501'; end if;
  select * into f from public.product_files where id = fid for update;
  if not found then raise exception 'unknown file'; end if;
  if decision = 'reject' then
    update public.product_files set approval_status = 'rejected', rejected_reason = coalesce(note, 'rejected by a moderator') where id = fid;
  elsif decision = 'block' then
    update public.product_files set approval_status = 'rejected', rejected_reason = coalesce(note, 'blocked by a moderator') where id = fid;
    if f.sha256 is not null then
      insert into public.blocked_hashes (sha256, reason, created_by) values (f.sha256, coalesce(note, 'blocked by a moderator'), auth.uid()) on conflict do nothing;
    end if;
  elsif decision <> 'approve' then
    raise exception 'unknown decision' using errcode = '22023';
  elsif f.scan_status = 'malicious' then
    raise exception 'malicious files cannot be approved' using errcode = '22023';
  end if;
  insert into public.audit_logs (actor_id, action, target_type, target_id, details)
  values (auth.uid(), 'file.' || decision, 'product_file', fid::text, jsonb_build_object('note', note));
  return f.storage_key;
end;
$$;

create or replace function public.am_i_moderator()
returns boolean language sql stable security definer set search_path = ''
as $$ select private.is_moderator(); $$;

-- moderators also approve files through promote_file (after the website copied the object)
create or replace function public.moderator_promote_file(fid uuid)
returns void
language plpgsql
security definer
set search_path = ''
as $$
begin
  if not private.is_moderator() then raise exception 'moderators only' using errcode = '42501'; end if;
  perform public.promote_file(fid);
  update public.product_files set approval_source = 'moderator' where id = fid;
end;
$$;

-- =====================================================================
-- Submit / moderate products now understand files (replaces Phase 2 versions)
-- =====================================================================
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
  has_link boolean;
  has_files boolean;
begin
  select * into p from public.products where id = pid for update;
  if not found or p.owner_id <> auth.uid() then raise exception 'not your product' using errcode = '42501'; end if;
  if p.status not in ('draft', 'needs_changes') then raise exception 'already submitted' using errcode = '22023'; end if;
  if not confirm_rights then raise exception 'rights not confirmed' using errcode = '22023'; end if;
  select * into me from public.profiles where id = auth.uid();
  if me.is_suspended then raise exception 'account suspended' using errcode = '42501'; end if;
  if char_length(btrim(p.tagline)) < 10 or p.category_id is null or p.license_type is null or p.build_method is null or cardinality(p.kinds) = 0 then
    raise exception 'incomplete' using errcode = '22023';
  end if;
  select * into v from public.product_versions where product_id = pid and status = 'draft' order by created_at desc limit 1;
  if not found then raise exception 'needs a version with a download link or file' using errcode = '22023'; end if;
  has_link := exists (select 1 from public.external_links l where l.version_id = v.id);
  has_files := exists (select 1 from public.product_files f where f.version_id = v.id and f.approval_status <> 'rejected' and f.scan_status <> 'uploading');
  if not has_link and not has_files then raise exception 'needs a version with a download link or file' using errcode = '22023'; end if;

  update public.products set status = 'scanning', rights_confirmed_at = now(), moderation_note = null where id = pid;
  -- settle_product publishes at once for trusted makers when nothing waits for a scan;
  -- otherwise the software stays "scanning" until the scanner is done, then goes to review.
  perform private.settle_product(pid);
  insert into public.audit_logs (actor_id, action, target_type, target_id, details)
  values (auth.uid(), 'product.submit', 'product', pid::text, jsonb_build_object('version', v.version, 'files', has_files));
  return (select status from public.products where id = pid);
end;
$$;

create or replace function public.moderate_product(pid uuid, decision text, note text default null)
returns public.product_status
language plpgsql
security definer
set search_path = ''
as $$
declare
  new_status public.product_status;
begin
  if not private.is_moderator() then raise exception 'moderators only' using errcode = '42501'; end if;
  new_status := case decision when 'approve' then 'published' when 'reject' then 'rejected'
                              when 'needs_changes' then 'needs_changes' when 'suspend' then 'suspended' end;
  if new_status is null then raise exception 'unknown decision' using errcode = '22023'; end if;
  if new_status = 'published' and exists (
       select 1 from public.product_files f join public.product_versions v on v.id = f.version_id
        where f.product_id = pid and v.status in ('in_review', 'draft') and f.approval_status = 'pending') then
    raise exception 'approve or reject each file first' using errcode = '22023';
  end if;
  update public.products set status = new_status, moderation_note = note,
         published_at = case when new_status = 'published' then coalesce(published_at, now()) else published_at end
   where id = pid;
  if new_status = 'published' then
    update public.product_versions set status = 'published', published_at = now() where product_id = pid and status in ('in_review', 'draft');
  elsif new_status in ('rejected', 'needs_changes') then
    update public.product_versions set status = case when new_status = 'rejected' then 'rejected'::public.version_status else 'draft'::public.version_status end
     where product_id = pid and status = 'in_review';
  end if;
  insert into public.audit_logs (actor_id, action, target_type, target_id, details)
  values (auth.uid(), 'product.' || decision, 'product', pid::text, jsonb_build_object('note', note));
  return new_status;
end;
$$;

-- =====================================================================
-- Downloads (called by the website's download route, as a visitor)
-- =====================================================================
-- The website signs each call (HMAC with a secret only it and the database know), so nobody
-- can call this directly through the API to inflate counts or fish for storage keys.
create table private.app_secrets (name text primary key, value text not null check (char_length(value) >= 32));
revoke all on private.app_secrets from public, anon, authenticated;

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
   where pf.id = fid and pf.approval_status = 'approved' and pf.storage_bucket = 'approved' and p.status = 'published';
  if not found then raise exception 'not available' using errcode = 'P0002'; end if;
  if (select count(*) from public.downloads d where d.ip_hash = visitor_hash and d.created_at > now() - interval '1 minute') >= per_min then
    raise exception 'too many downloads' using errcode = '54000';
  end if;
  insert into public.downloads (product_id, file_id, user_id, ip_hash)
  values (f.product_id, f.id, auth.uid(), visitor_hash)
  on conflict (file_id, ip_hash, day) do nothing;
  get diagnostics inserted = row_count;
  if inserted > 0 then
    update public.products set download_count = download_count + 1 where id = f.product_id;
  end if;
  return query select f.storage_key, f.original_filename;
end;
$$;

-- privacy: download fingerprints are deleted after 30 days (run daily; pg_cron at launch)
create or replace function public.purge_old_download_rows()
returns integer language sql security definer set search_path = ''
as $$ with d as (delete from public.downloads where created_at < now() - interval '30 days' returning 1) select count(*)::int from d; $$;

-- =====================================================================
-- Function permissions
-- =====================================================================
revoke all on function public.begin_file_upload(uuid, text, bigint) from public, anon;
revoke all on function public.finish_file_upload(uuid) from public, anon;
revoke all on function public.remove_my_file(uuid) from public, anon;
revoke all on function public.moderate_file(uuid, text, text) from public, anon;
revoke all on function public.moderator_promote_file(uuid) from public, anon;
revoke all on function public.am_i_moderator() from public;
grant execute on function public.begin_file_upload(uuid, text, bigint) to authenticated;
grant execute on function public.finish_file_upload(uuid) to authenticated;
grant execute on function public.remove_my_file(uuid) to authenticated;
grant execute on function public.moderate_file(uuid, text, text) to authenticated;
grant execute on function public.moderator_promote_file(uuid) to authenticated;
grant execute on function public.am_i_moderator() to anon, authenticated;

-- worker-only
revoke all on function public.claim_scan_job(text) from public, anon, authenticated;
revoke all on function public.complete_scan(uuid, uuid, text, bigint, text, public.scan_verdict, jsonb, text, text, text) from public, anon, authenticated;
revoke all on function public.promote_file(uuid) from public, anon, authenticated;
revoke all on function public.fail_scan_job(uuid, text) from public, anon, authenticated;
revoke all on function public.purge_old_download_rows() from public, anon, authenticated;
grant execute on function public.claim_scan_job(text) to service_role;
grant execute on function public.complete_scan(uuid, uuid, text, bigint, text, public.scan_verdict, jsonb, text, text, text) to service_role;
grant execute on function public.promote_file(uuid) to service_role;
grant execute on function public.fail_scan_job(uuid, text) to service_role;
grant execute on function public.purge_old_download_rows() to service_role;

-- the scanner worker (service_role) works on the file tables directly and reads related rows
grant select, insert, update, delete on public.product_files, public.scan_jobs, public.file_scan_results, public.blocked_hashes, public.downloads to service_role;
grant select on public.products, public.product_versions, public.profiles, public.platform_settings, public.user_roles to service_role;

-- downloads: any visitor may ask (the function checks everything)
revoke all on function public.record_download(uuid, text, bigint, text) from public;
grant execute on function public.record_download(uuid, text, bigint, text) to anon, authenticated;

revoke all on function private.setting(text) from public;
revoke all on function private.settle_product(uuid) from public;
