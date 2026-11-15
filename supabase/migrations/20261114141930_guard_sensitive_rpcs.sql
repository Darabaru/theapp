-- Keep legacy implementations in the unexposed schema and authorize public entry points.
alter function public.rpc_get_child_growth_summary(uuid) set schema private;
revoke all on function private.rpc_get_child_growth_summary(uuid) from public, anon, authenticated;

create function public.rpc_get_child_growth_summary(p_member_id uuid)
returns jsonb language plpgsql security definer set search_path = '' as $$
declare v_result jsonb;
begin
  if (select auth.uid()) is null or not exists (
    select 1 from public.household_members m
    join public.households h on h.id = m.household_id
    where m.id = p_member_id and (
      m.user_id = (select auth.uid()) or h.primary_owner_user_id = (select auth.uid())
      or exists (select 1 from public.household_accounts a
        where a.household_id = h.id and a.user_id = (select auth.uid()))
    )
  ) then raise exception 'Akses data keluarga ditolak' using errcode = '42501'; end if;
  v_result := private.rpc_get_child_growth_summary(p_member_id);
  return v_result #- '{child,claim_token}';
end $$;
revoke all on function public.rpc_get_child_growth_summary(uuid) from public, anon;
grant execute on function public.rpc_get_child_growth_summary(uuid) to authenticated;

alter function public.rpc_get_unit_referrals(uuid) set schema private;
revoke all on function private.rpc_get_unit_referrals(uuid) from public, anon, authenticated;

create function public.rpc_get_unit_referrals(p_posyandu_id uuid)
returns jsonb language plpgsql security definer set search_path = '' as $$
begin
  if (select auth.uid()) is null or (select auth.jwt()->>'aal') <> 'aal2'
    or not exists (
      select 1 from public.posyandu_units p where p.id = p_posyandu_id
        and (p.leader_user_id = (select auth.uid())
          or exists (select 1 from public.posyandu_kader_members m
            where m.posyandu_id = p.id and m.user_id = (select auth.uid()) and m.status = 'active')
          or exists (select 1 from public.account_roles r
            where r.user_id = (select auth.uid()) and r.role_code = 'admin' and r.revoked_at is null))
    ) then raise exception 'Akses rujukan unit ditolak' using errcode = '42501'; end if;
  return private.rpc_get_unit_referrals(p_posyandu_id);
end $$;
revoke all on function public.rpc_get_unit_referrals(uuid) from public, anon;
grant execute on function public.rpc_get_unit_referrals(uuid) to authenticated;

-- This unused legacy report includes individual NIK values and has no authorization check.
revoke all on function public.get_posyandu_monthly_spj(uuid,integer) from public, anon, authenticated;
