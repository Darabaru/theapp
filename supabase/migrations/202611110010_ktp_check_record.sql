alter table public.registration_cases add column ktp_checked_at timestamptz;

alter function public.confirm_case_identity(uuid,uuid,text,text,text,text,boolean)
  set schema private;
revoke all on function private.confirm_case_identity(uuid,uuid,text,text,text,text,boolean)
  from public,anon,authenticated;

create function public.confirm_case_identity(p_token uuid,p_photo_id uuid,
  p_full_name text,p_guardian_name text,p_contact_phone text,p_visit_address text,
  p_photo_consent boolean,p_ktp_checked boolean) returns uuid
language plpgsql security definer set search_path = ''
as $$
declare v_case uuid;
begin
  if p_ktp_checked is distinct from true then
    raise exception 'In-person KTP check required' using errcode='22023'; end if;
  v_case:=private.confirm_case_identity(p_token,p_photo_id,p_full_name,
    p_guardian_name,p_contact_phone,p_visit_address,p_photo_consent);
  update public.registration_cases set ktp_checked_at=now() where id=v_case;
  return v_case;
end;
$$;
revoke all on function public.confirm_case_identity(uuid,uuid,text,text,text,text,boolean,boolean)
  from public,anon,authenticated;
grant execute on function public.confirm_case_identity(uuid,uuid,text,text,text,text,boolean,boolean)
  to authenticated;

create or replace function private.clear_identity_after_correction()
returns trigger language plpgsql set search_path = ''
as $$
begin
  if old.status='needs_correction' and new.status='pending' then
    new.identity_confirmed_at:=null;
    new.identity_confirmed_by:=null;
    new.identity_photo_id:=null;
    new.photo_consent_at:=null;
    new.ktp_checked_at:=null;
  end if;
  return new;
end;
$$;
