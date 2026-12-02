-- =====================================================================
-- Phase 6: admin panel
-- Safer settings changes (a value must keep its shape), user management
-- (suspend, verify maker), overview numbers, storage use, people search.
-- Everything is checked here and written to the audit log.
-- =====================================================================

/** True when b has the same JSON shape as a: same types, same object keys, arrays of the same element type. */
create or replace function private.same_shape(a jsonb, b jsonb)
returns boolean
language plpgsql
immutable
set search_path = ''
as $$
declare
  k text;
  ta text := jsonb_typeof(a);
begin
  if ta <> jsonb_typeof(b) then return false; end if;
  if ta = 'object' then
    if (select array_agg(x order by x) from jsonb_object_keys(a) x) is distinct from (select array_agg(x order by x) from jsonb_object_keys(b) x) then
      return false;
    end if;
    for k in select jsonb_object_keys(a) loop
      if not private.same_shape(a -> k, b -> k) then return false; end if;
    end loop;
  elsif ta = 'array' then
    -- every new element must be a string (all list settings are lists of words)
    if exists (select 1 from jsonb_array_elements(b) e where jsonb_typeof(e) <> 'string' or char_length(e #>> '{}') not between 1 and 40) then
      return false;
    end if;
  end if;
  return true;
end;
$$;

/** No negative numbers, except karma points (some events take karma away). */
create or replace function private.numbers_ok(v jsonb, allow_negative boolean)
returns boolean
language sql
immutable
set search_path = ''
as $$
  select case jsonb_typeof(v)
    when 'number' then (allow_negative or (v #>> '{}')::numeric >= 0) and abs((v #>> '{}')::numeric) <= 1000000
    when 'object' then coalesce((select bool_and(private.numbers_ok(e.value, allow_negative)) from jsonb_each(v) e), true)
    else true end;
$$;

-- replaces the Phase 1 version: same name and arguments, now refuses values that would break the site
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
  if new_value is null or not private.same_shape(old_value, new_value) then
    raise exception 'wrong shape for %', setting_key using errcode = '22023';
  end if;
  if not private.numbers_ok(new_value, setting_key = 'karma.points') then
    raise exception 'number out of range for %', setting_key using errcode = '22023';
  end if;
  if old_value = new_value then return; end if;
  update public.platform_settings
     set value = new_value, updated_by = auth.uid(), updated_at = now()
   where key = setting_key;
  insert into public.audit_logs (actor_id, action, target_type, target_id, details)
  values (auth.uid(), 'setting.update', 'platform_setting', setting_key,
          jsonb_build_object('from', old_value, 'to', new_value));
end;
$$;

/** Moderators suspend/unsuspend; admins also verify makers. */
create or replace function public.admin_set_user(target uuid, suspend boolean default null, verify boolean default null, note text default null)
returns void
language plpgsql
security definer
set search_path = ''
as $$
declare
  p public.profiles;
begin
  if not private.is_moderator() then raise exception 'moderators only' using errcode = '42501'; end if;
  if verify is not null and not private.is_admin() then raise exception 'only admins verify makers' using errcode = '42501'; end if;
  if target = auth.uid() then raise exception 'not on yourself' using errcode = '22023'; end if;
  select * into p from public.profiles where id = target for update;
  if not found then raise exception 'unknown user' using errcode = 'P0002'; end if;
  if suspend is not null and exists (select 1 from public.user_roles r where r.user_id = target and r.role = 'admin') and not private.is_admin() then
    raise exception 'only admins can suspend an admin' using errcode = '42501';
  end if;

  if suspend is not null and suspend is distinct from p.is_suspended then
    update public.profiles set is_suspended = suspend where id = target;
    insert into public.audit_logs (actor_id, action, target_type, target_id, details)
    values (auth.uid(), case when suspend then 'user.suspend' else 'user.unsuspend' end, 'profile', target::text, jsonb_build_object('note', note));
    perform private.notify(target, case when suspend then 'account_suspended' else 'account_restored' end, jsonb_build_object('note', coalesce(note, '')), null);
  end if;

  if verify is not null and verify is distinct from p.is_verified_maker then
    if verify then
      update public.profiles set is_verified_maker = true, trust_level = 'verified' where id = target;
      perform private.notify(target, 'trust_up', jsonb_build_object('level', 'verified'), '/dashboard');
    else
      update public.profiles set is_verified_maker = false, trust_level = 'trusted' where id = target;
      perform private.recompute_trust(target);
    end if;
    insert into public.audit_logs (actor_id, action, target_type, target_id, details)
    values (auth.uid(), case when verify then 'user.verify' else 'user.unverify' end, 'profile', target::text, jsonb_build_object('note', note));
  end if;
end;
$$;

/** People search for the admin "Users" page (usernames/names only; emails stay private). */
create or replace function public.admin_find_users(q text default '', lim integer default 50)
returns table (id uuid, username text, display_name text, trust_level public.trust_level, karma integer, is_suspended boolean,
               is_verified_maker boolean, roles text[], products integer, storage_bytes bigint, created_at timestamptz)
language plpgsql
stable
security definer
set search_path = ''
as $$
#variable_conflict use_column
begin
  if not private.is_moderator() then raise exception 'moderators only' using errcode = '42501'; end if;
  return query
    select p.id, p.username::text, p.display_name, p.trust_level, p.karma, p.is_suspended, p.is_verified_maker,
           coalesce((select array_agg(r.role::text order by r.role) from public.user_roles r where r.user_id = p.id), '{}'),
           (select count(*)::int from public.products x where x.owner_id = p.id),
           coalesce((select sum(coalesce(f.size_bytes, f.declared_size)) from public.product_files f where f.uploader_id = p.id and f.approval_status <> 'rejected'), 0)::bigint,
           p.created_at
      from public.profiles p
     where coalesce(btrim(q), '') = '' or p.username::text ilike '%' || btrim(q) || '%' or p.display_name ilike '%' || btrim(q) || '%'
     order by p.created_at desc
     limit least(greatest(lim, 1), 200);
end;
$$;

/** Numbers for the admin overview and storage pages. */
create or replace function public.admin_overview()
returns jsonb
language plpgsql
stable
security definer
set search_path = ''
as $$
declare
  budget_gb numeric := coalesce((private.setting('limits.global_storage_gb') #>> '{}')::numeric, 8);
begin
  if not private.is_moderator() then raise exception 'moderators only' using errcode = '42501'; end if;
  return jsonb_build_object(
    'users', (select count(*) from public.profiles),
    'users_7d', (select count(*) from public.profiles where created_at > now() - interval '7 days'),
    'suspended', (select count(*) from public.profiles where is_suspended),
    'products', (select jsonb_object_agg(status, n) from (select status, count(*) n from public.products group by status) s),
    'ideas', (select jsonb_object_agg(status, n) from (select status, count(*) n from public.ideas group by status) s),
    'trust', (select jsonb_object_agg(trust_level, n) from (select trust_level, count(*) n from public.profiles group by trust_level) s),
    'review_queue', (select count(*) from public.products where status = 'in_review'),
    'files_pending', (select count(*) from public.product_files where approval_status = 'pending' and scan_status not in ('uploading')),
    'open_reports', (select count(*) from public.reports where status = 'open'),
    'downloads_7d', (select count(*) from public.downloads where created_at > now() - interval '7 days'),
    'storage', jsonb_build_object(
      'budget_bytes', (budget_gb * 1024 * 1024 * 1024)::bigint,
      'approved_bytes', (select coalesce(sum(coalesce(size_bytes, declared_size)), 0) from public.product_files where storage_bucket = 'approved' and approval_status = 'approved'),
      'quarantine_bytes', (select coalesce(sum(coalesce(size_bytes, declared_size)), 0) from public.product_files where storage_bucket = 'quarantine' and approval_status <> 'rejected'),
      'rejected_bytes', (select coalesce(sum(coalesce(size_bytes, declared_size)), 0) from public.product_files where approval_status = 'rejected'),
      'files', (select count(*) from public.product_files),
      'top', (select coalesce(jsonb_agg(t), '[]') from (
                select p.username, sum(coalesce(f.size_bytes, f.declared_size))::bigint as bytes, count(*)::int as files
                  from public.product_files f join public.profiles p on p.id = f.uploader_id
                 where f.approval_status <> 'rejected'
                 group by p.username order by bytes desc limit 10) t)
    )
  );
end;
$$;

revoke all on function private.same_shape(jsonb, jsonb) from public;
revoke all on function private.numbers_ok(jsonb, boolean) from public;
revoke all on function public.admin_set_user(uuid, boolean, boolean, text) from public, anon;
revoke all on function public.admin_find_users(text, integer) from public, anon;
revoke all on function public.admin_overview() from public, anon;
grant execute on function public.admin_set_user(uuid, boolean, boolean, text) to authenticated;
grant execute on function public.admin_find_users(text, integer) to authenticated;
grant execute on function public.admin_overview() to authenticated;
