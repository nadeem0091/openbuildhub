-- Scanning switch (owner decision, 2 Dec 2026: no scanner server yet).
-- files.scan_required = true  : the original rule, nothing is approved before a scan.
-- files.scan_required = false : an unscanned file may be approved, but ONLY by a moderator.
-- Scan jobs are still queued, so files can be scanned later. Turning the switch back on
-- blocks downloads of every file that was never scanned.
insert into public.platform_settings (key, value, is_public, description) values
  ('files.scan_required', 'true', true, 'Files must be scanned before anyone can download them')
on conflict (key) do nothing;

create or replace function private.scan_required()
returns boolean language sql stable security definer set search_path = ''
as $$ select coalesce((private.setting('files.scan_required') #>> '{}')::boolean, true); $$;
revoke all on function private.scan_required() from public;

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
  if exists (select 1 from public.product_files where version_id = v
              and (scan_status = 'uploading' or (private.scan_required() and scan_status in ('queued', 'scanning')))) then
    return;  -- still waiting for the upload or the scanner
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

create or replace function public.moderator_promote_file(fid uuid)
returns void
language plpgsql
security definer
set search_path = ''
as $$
declare
  f public.product_files;
begin
  if not private.is_moderator() then raise exception 'moderators only' using errcode = '42501'; end if;
  select * into f from public.product_files where id = fid for update;
  if not found or f.approval_status <> 'pending' then raise exception 'cannot approve this file' using errcode = '22023'; end if;
  if f.scan_status in ('queued', 'scanning') and not private.scan_required() then
    update public.product_files set approval_status = 'approved', storage_bucket = 'approved', approved_at = now(), approval_source = 'moderator'
     where id = fid;
    insert into public.audit_logs (actor_id, action, target_type, target_id, details)
    values (auth.uid(), 'file.approve_unscanned', 'product_file', fid::text, jsonb_build_object('name', f.original_filename));
    perform private.settle_product(f.product_id);
  else
    perform public.promote_file(fid);
    update public.product_files set approval_source = 'moderator' where id = fid;
  end if;
end;
$$;

-- downloads: never-scanned files only while scanning is switched off (rest unchanged)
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
   where pf.id = fid and pf.approval_status = 'approved' and pf.storage_bucket = 'approved' and pf.quarantined_at is null and p.status = 'published'
     and (pf.scan_status in ('clean', 'suspicious', 'error') or (pf.scan_status in ('queued', 'scanning') and not private.scan_required()));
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
