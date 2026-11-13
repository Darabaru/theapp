create or replace function public.my_form_input(p_unit uuid)
returns boolean language sql stable security definer set search_path='' as $$
  select exists (
    select from public.posyandu_kader_members
    where posyandu_id = p_unit and user_id = auth.uid() and status = 'active'
  ) or exists (
    select from public.posyandu_units
    where id = p_unit and leader_user_id = auth.uid() and status = 'verified'
  )
$$;

-- Retain historical decisions but retire the individual grant operation.
revoke execute on function public.set_form_input(uuid,uuid,boolean) from authenticated, anon, public;
