-- Every file type may be uploaded (code in any language, TradingView .pine, videos, ...).
-- Still refused: a few shortcut/trick types that only hide other programs.
-- The old per-kind list is used again when files.allow_any_type is off.
insert into public.platform_settings (key, value, is_public, description) values
  ('files.allow_any_type', 'true', true, 'Allow every file type (except the blocked ones)'),
  ('files.blocked_extensions', '["lnk","scr","pif","cpl","hta","url","scf"]', true, 'File types nobody can upload')
on conflict (key) do nothing;

-- scripts that run by themselves count as programs (reviewed more strictly)
update public.platform_settings set value = (
  select jsonb_agg(distinct x) from jsonb_array_elements(value || '["bat","cmd","com","ps1","vbs","jar","sh","run","ex4","ex5"]'::jsonb) x)
 where key = 'files.executable_extensions';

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
  ext text := coalesce(private.file_extension(file_name), 'none');
  allowed jsonb := private.setting('files.allowed_extensions');
  any_type boolean := coalesce((private.setting('files.allow_any_type') #>> '{}')::boolean, false);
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

  if cardinality(p.kinds) = 0 or coalesce(private.setting('files.blocked_extensions'), '[]') ? ext then raise exception 'file type not allowed' using errcode = '22023'; end if;
  ok_ext := any_type;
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
