-- Kader records field identity. Staff makes the final registration decision.
create or replace function public.confirm_case_identity(
  p_token uuid, p_photo_id uuid default null, p_full_name text default null,
  p_guardian_name text default null, p_contact_phone text default null,
  p_visit_address text default null
) returns uuid language plpgsql security definer set search_path='' as $$
declare task uuid; case_id uuid;
begin
  task := private.lock_assigned_case_qr(p_token);
  if p_photo_id is not null and not exists (
    select from public.identity_photos where id=p_photo_id and task_id=task and uploaded_by=auth.uid()
  ) then raise exception 'Invalid evidence' using errcode='42501'; end if;
  case_id := private.qr_legacy_confirm_case_identity(p_token,p_photo_id,p_full_name,
    p_guardian_name,p_contact_phone,p_visit_address);
  update public.registration_cases set status='assigned'
    where id=case_id and status='verified';
  return case_id;
end $$;

