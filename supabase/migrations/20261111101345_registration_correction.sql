create function public.correct_registration(
  p_registration_id uuid, p_full_name text, p_person_type text,
  p_guardian_name text, p_contact_phone text, p_visit_address text,
  p_area_code text, p_notice_version text
) returns void
language plpgsql security definer set search_path = ''
as $$
declare v_actor uuid := auth.uid();
begin
  if v_actor is null or not exists (
    select 1 from auth.users u where u.id = v_actor and u.email_confirmed_at is not null
  ) then raise exception 'Verified sign-in required' using errcode = '42501'; end if;
  if p_full_name is null or char_length(btrim(p_full_name)) not between 2 and 120
    or p_person_type not in ('adult', 'child')
    or (p_person_type = 'child' and (p_guardian_name is null or char_length(btrim(p_guardian_name)) not between 2 and 120))
    or (p_person_type = 'adult' and p_guardian_name is not null)
    or p_contact_phone is null or p_contact_phone !~ '^\+[1-9][0-9]{7,14}$'
    or p_visit_address is null or char_length(btrim(p_visit_address)) not between 10 and 500
    or not exists (select 1 from public.service_areas a where a.code = p_area_code and a.active and a.kind = 'village')
    or not exists (select 1 from public.privacy_notices n where n.version = p_notice_version and n.published_at <= now())
  then raise exception 'Invalid registration fields' using errcode = '22023'; end if;
  update public.registration_cases r set
    full_name = btrim(p_full_name), person_type = p_person_type,
    guardian_name = nullif(btrim(p_guardian_name), ''), contact_phone = p_contact_phone,
    visit_address = btrim(p_visit_address), area_code = p_area_code,
    notice_version = p_notice_version, notice_accepted_at = now(),
    status = 'pending', decision_note = null, updated_at = now()
  where r.id = p_registration_id and r.owner_user_id = v_actor
    and r.status = 'needs_correction';
  if not found then raise exception 'Registration unavailable' using errcode = '42501'; end if;
  insert into public.audit_events(actor_user_id, action, object_type, object_id)
  values (v_actor, 'registration.corrected', 'registration', p_registration_id);
end;
$$;
revoke all on function public.correct_registration(uuid,text,text,text,text,text,text,text)
  from public, anon, authenticated;
grant execute on function public.correct_registration(uuid,text,text,text,text,text,text,text)
  to authenticated;
