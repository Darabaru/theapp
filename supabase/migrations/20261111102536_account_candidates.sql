-- A self-selected account intent is informational only. Staff access is
-- granted exclusively by DaraBaru admins after review.
create function public.list_account_candidates()
returns table(user_id uuid, email text, display_name text, intent text,
  is_kader boolean, created_at timestamptz)
language sql stable security definer set search_path = ''
as $$
  select u.id,u.email,
    coalesce(nullif(u.raw_user_meta_data->>'display_name',''),u.email),
    case when u.raw_user_meta_data->>'registration_intent'='kader'
      then 'kader' else 'warga' end,
    exists(select 1 from public.account_roles ar where ar.user_id=u.id
      and ar.role_code='kader' and ar.revoked_at is null),
    u.created_at
  from auth.users u
  join public.account_roles me on me.user_id=auth.uid()
    and me.role_code='admin' and me.revoked_at is null
  where auth.jwt()->>'aal'='aal2' and u.email_confirmed_at is not null
    and u.id<>auth.uid()
  order by u.created_at desc limit 200;
$$;
revoke all on function public.list_account_candidates() from public,anon,authenticated;
grant execute on function public.list_account_candidates() to authenticated;
