--
-- PostgreSQL database dump
--

\restrict lJp2KOkHKONGSWcW3ud0Tb22bUegipqQsIR1GkHbFqx1ZwKmzQdOjyrFTYwcnJh

-- Dumped from database version 17.11
-- Dumped by pg_dump version 17.7

SET statement_timeout = 0;
SET lock_timeout = 0;
SET idle_in_transaction_session_timeout = 0;
SET transaction_timeout = 0;
SET client_encoding = 'UTF8';
SET standard_conforming_strings = on;
SELECT pg_catalog.set_config('search_path', '', false);
SET check_function_bodies = false;
SET xmloption = content;
SET client_min_messages = warning;
SET row_security = off;

--
-- Name: private; Type: SCHEMA; Schema: -; Owner: postgres
--

CREATE SCHEMA private;


ALTER SCHEMA private OWNER TO postgres;

--
-- Name: public; Type: SCHEMA; Schema: -; Owner: pg_database_owner
--

CREATE SCHEMA IF NOT EXISTS public;


ALTER SCHEMA public OWNER TO pg_database_owner;

--
-- Name: SCHEMA public; Type: COMMENT; Schema: -; Owner: pg_database_owner
--

COMMENT ON SCHEMA public IS 'standard public schema';


--
-- Name: capture_legacy_identity(); Type: FUNCTION; Schema: private; Owner: postgres
--

CREATE FUNCTION private.capture_legacy_identity() RETURNS trigger
    LANGUAGE plpgsql SECURITY DEFINER
    SET search_path TO ''
    AS $$
begin
 if coalesce(new.raw_user_meta_data ?| array['nik','kk_number','birth_place','birth_date','gender','religion','blood_type','marital_status','occupation','address_ktp'],false) then
  raise exception 'Gunakan formulir identitas terbaru' using errcode='42501';
 end if;
 return new;
end $$;


ALTER FUNCTION private.capture_legacy_identity() OWNER TO postgres;

--
-- Name: clear_identity_after_correction(); Type: FUNCTION; Schema: private; Owner: postgres
--

CREATE FUNCTION private.clear_identity_after_correction() RETURNS trigger
    LANGUAGE plpgsql
    SET search_path TO ''
    AS $$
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


ALTER FUNCTION private.clear_identity_after_correction() OWNER TO postgres;

--
-- Name: confirm_case_identity(uuid, uuid, text, text, text, text); Type: FUNCTION; Schema: private; Owner: postgres
--

CREATE FUNCTION private.confirm_case_identity(p_token uuid, p_photo_id uuid, p_full_name text, p_guardian_name text, p_contact_phone text, p_visit_address text) RETURNS uuid
    LANGUAGE plpgsql SECURITY DEFINER
    SET search_path TO ''
    AS $_$
declare v_actor uuid := auth.uid(); v_task uuid; v_case uuid; v_before jsonb;
begin
  if v_actor is null or auth.jwt()->>'aal' <> 'aal2' then
    raise exception 'Two-step verification required' using errcode='42501'; end if;
  select t.id,r.id,to_jsonb(r) into v_task,v_case,v_before
  from public.case_qr_tokens q
  join public.registration_cases r on r.id=q.registration_id
  join public.kader_tasks t on t.registration_id=r.id
  join public.account_roles ar on ar.user_id=v_actor and ar.role_code='kader' and ar.revoked_at is null
  where q.token=p_token and q.expires_at>now() and q.consumed_at is null
    and q.issued_by=r.owner_user_id and r.status='assigned'
    and t.kader_user_id=v_actor and t.status='assigned'
  for update of q,r,t;
  if v_case is null or not exists (select 1 from public.identity_photos p
    where p.id=p_photo_id and p.task_id=v_task and p.uploaded_by=v_actor)
  then raise exception 'Valid QR and photo required' using errcode='42501'; end if;
  if p_full_name is null or char_length(btrim(p_full_name)) not between 2 and 120
    or p_contact_phone is null or p_contact_phone !~ '^\+[1-9][0-9]{7,14}$'
    or p_visit_address is null or char_length(btrim(p_visit_address)) not between 10 and 500
    or ((v_before->>'person_type')='child' and char_length(btrim(coalesce(p_guardian_name,''))) not between 2 and 120)
  then raise exception 'Invalid identity details' using errcode='22023'; end if;
  update public.registration_cases set full_name=btrim(p_full_name),
    guardian_name=case when person_type='child' then btrim(p_guardian_name) else null end,
    contact_phone=p_contact_phone, visit_address=btrim(p_visit_address),
    identity_confirmed_at=now(),identity_confirmed_by=v_actor,
    identity_photo_id=p_photo_id,updated_at=now() where id=v_case;
  insert into public.case_edit_events(registration_id,actor_user_id,before_values,after_values)
  select v_case,v_actor,
    jsonb_build_object('full_name',v_before->>'full_name','guardian_name',v_before->>'guardian_name',
      'contact_phone',v_before->>'contact_phone','visit_address',v_before->>'visit_address'),
    jsonb_build_object('full_name',r.full_name,'guardian_name',r.guardian_name,
      'contact_phone',r.contact_phone,'visit_address',r.visit_address)
  from public.registration_cases r where r.id=v_case;
  insert into public.field_reports(task_id,submitted_by,outcome,followup,note)
    values(v_task,v_actor,'met','Identitas diperiksa langsung dan foto bersama tersimpan',null);
  update public.kader_tasks set status='completed',completed_at=now() where id=v_task;
  update public.case_qr_tokens set consumed_at=now() where token=p_token;
  insert into public.audit_events(actor_user_id,action,object_type,object_id)
    values(v_actor,'identity.confirmed','registration',v_case);
  return v_case;
end;
$_$;


ALTER FUNCTION private.confirm_case_identity(p_token uuid, p_photo_id uuid, p_full_name text, p_guardian_name text, p_contact_phone text, p_visit_address text) OWNER TO postgres;

--
-- Name: confirm_case_identity(uuid, uuid, text, text, text, text, boolean); Type: FUNCTION; Schema: private; Owner: postgres
--

CREATE FUNCTION private.confirm_case_identity(p_token uuid, p_photo_id uuid, p_full_name text, p_guardian_name text, p_contact_phone text, p_visit_address text, p_photo_consent boolean) RETURNS uuid
    LANGUAGE plpgsql SECURITY DEFINER
    SET search_path TO ''
    AS $$
declare v_case uuid;
begin
  if p_photo_consent is distinct from true then
    raise exception 'Photo consent required' using errcode='22023'; end if;
  v_case := private.confirm_case_identity(p_token,p_photo_id,p_full_name,
    p_guardian_name,p_contact_phone,p_visit_address);
  update public.registration_cases set photo_consent_at=now() where id=v_case;
  return v_case;
end;
$$;


ALTER FUNCTION private.confirm_case_identity(p_token uuid, p_photo_id uuid, p_full_name text, p_guardian_name text, p_contact_phone text, p_visit_address text, p_photo_consent boolean) OWNER TO postgres;

--
-- Name: family_email(); Type: FUNCTION; Schema: private; Owner: postgres
--

CREATE FUNCTION private.family_email() RETURNS text
    LANGUAGE sql STABLE SECURITY DEFINER
    SET search_path TO ''
    AS $$
 select lower(email) from auth.users where id=auth.uid() and email_confirmed_at is not null
$$;


ALTER FUNCTION private.family_email() OWNER TO postgres;

--
-- Name: family_lookup(text); Type: FUNCTION; Schema: private; Owner: postgres
--

CREATE FUNCTION private.family_lookup(value text) RETURNS bytea
    LANGUAGE sql STABLE STRICT
    SET search_path TO ''
    AS $$
 select extensions.hmac('household-nik:' || trim(value), secret, 'sha256') from private.identity_key where id
$$;


ALTER FUNCTION private.family_lookup(value text) OWNER TO postgres;

--
-- Name: family_mask(text); Type: FUNCTION; Schema: private; Owner: postgres
--

CREATE FUNCTION private.family_mask(value text) RETURNS text
    LANGUAGE sql IMMUTABLE STRICT
    SET search_path TO ''
    AS $$
 select case when value='' then '' when length(value)<=4 then '****' else '************'||right(value,4) end
$$;


ALTER FUNCTION private.family_mask(value text) OWNER TO postgres;

--
-- Name: family_open(bytea); Type: FUNCTION; Schema: private; Owner: postgres
--

CREATE FUNCTION private.family_open(value bytea) RETURNS text
    LANGUAGE sql STABLE STRICT
    SET search_path TO ''
    AS $$
 select extensions.pgp_sym_decrypt(value, secret) from private.identity_key where id
$$;


ALTER FUNCTION private.family_open(value bytea) OWNER TO postgres;

--
-- Name: family_seal(text); Type: FUNCTION; Schema: private; Owner: postgres
--

CREATE FUNCTION private.family_seal(value text) RETURNS bytea
    LANGUAGE sql STRICT
    SET search_path TO ''
    AS $$
 select extensions.pgp_sym_encrypt(value, secret, 'cipher-algo=aes256') from private.identity_key where id
$$;


ALTER FUNCTION private.family_seal(value text) OWNER TO postgres;

--
-- Name: has_home(uuid); Type: FUNCTION; Schema: private; Owner: postgres
--

CREATE FUNCTION private.has_home(u uuid) RETURNS boolean
    LANGUAGE sql STABLE SECURITY DEFINER
    SET search_path TO ''
    AS $$
 select exists(select from public.households where primary_owner_user_id=u)
 or exists(select from public.household_members where user_id=u)
 or exists(select from public.household_accounts where user_id=u)
$$;


ALTER FUNCTION private.has_home(u uuid) OWNER TO postgres;

--
-- Name: lock_assigned_case_qr(uuid); Type: FUNCTION; Schema: private; Owner: postgres
--

CREATE FUNCTION private.lock_assigned_case_qr(p_token uuid) RETURNS uuid
    LANGUAGE plpgsql SECURITY DEFINER
    SET search_path TO ''
    AS $$
declare cid uuid; task uuid;
begin
  select r.id into cid from public.registration_cases r where r.id=(
    select q.registration_id from public.case_qr_tokens q where q.token=p_token) for update;
  select t.id into task from public.kader_tasks t where t.registration_id=cid
    and t.status='assigned' and t.kader_user_id=auth.uid() for update;
  if task is null or not exists(select from public.preview_case_qr(p_token)) then
    raise exception 'Valid assigned QR required' using errcode='42501';
  end if;
  perform 1 from public.case_qr_tokens where token=p_token and consumed_at is null and expires_at>clock_timestamp() for update;
  if not found then raise exception 'Expired QR' using errcode='42501'; end if;
  return task;
end $$;


ALTER FUNCTION private.lock_assigned_case_qr(p_token uuid) OWNER TO postgres;

--
-- Name: purge_due_registrations(); Type: FUNCTION; Schema: private; Owner: postgres
--

CREATE FUNCTION private.purge_due_registrations() RETURNS integer
    LANGUAGE plpgsql SECURITY DEFINER
    SET search_path TO ''
    AS $$
declare v_count integer; v_ids uuid[];
begin
  select array_agg(r.id) into v_ids from public.registration_cases r
  where r.retention_due_at <= now() and r.status = 'verified';
  if v_ids is null then return 0; end if;
  select array_length(v_ids, 1) into v_count;
  update public.registration_cases set identity_photo_id=null where id=any(v_ids);
  delete from public.audit_events where object_type='registration' and object_id=any(v_ids);
  delete from public.field_reports where task_id in (
    select id from public.kader_tasks where registration_id=any(v_ids));
  delete from public.kader_tasks where registration_id=any(v_ids);
  delete from public.registration_cases where id=any(v_ids);
  return v_count;
end;
$$;


ALTER FUNCTION private.purge_due_registrations() OWNER TO postgres;

--
-- Name: qr_legacy_confirm_case_identity(uuid, uuid, text, text, text, text); Type: FUNCTION; Schema: private; Owner: postgres
--

CREATE FUNCTION private.qr_legacy_confirm_case_identity(p_token uuid, p_photo_id uuid DEFAULT NULL::uuid, p_full_name text DEFAULT NULL::text, p_guardian_name text DEFAULT NULL::text, p_contact_phone text DEFAULT NULL::text, p_visit_address text DEFAULT NULL::text) RETURNS uuid
    LANGUAGE plpgsql SECURITY DEFINER
    SET search_path TO ''
    AS $$
DECLARE
  v_actor uuid := auth.uid();
  v_task uuid;
  v_case uuid;
  v_owner_id uuid;
  v_case_name text;
  v_actor_name text;
  v_is_admin boolean := false;
  v_same_hh boolean := false;
BEGIN
  IF v_actor IS NULL OR NOT EXISTS (
    SELECT 1 FROM public.account_roles
    WHERE user_id = v_actor AND role_code IN ('kader', 'admin') AND revoked_at IS NULL
  ) THEN
    RAISE EXCEPTION 'Active kader role required' USING errcode = '42501';
  END IF;

  SELECT EXISTS (
    SELECT 1 FROM public.account_roles
    WHERE user_id = v_actor AND role_code = 'admin' AND revoked_at IS NULL
  ) INTO v_is_admin;

  SELECT r.id, r.owner_user_id, r.full_name
  INTO v_case, v_owner_id, v_case_name
  FROM public.case_qr_tokens q
  JOIN public.registration_cases r ON r.id = q.registration_id
  WHERE q.token = p_token AND q.expires_at > now() AND q.consumed_at IS NULL;

  IF v_case IS NULL THEN
    RAISE EXCEPTION 'Valid and active QR token required' USING errcode = '42501';
  END IF;

  SELECT coalesce(raw_user_meta_data->>'display_name', '') INTO v_actor_name
  FROM auth.users WHERE id = v_actor;

  SELECT EXISTS (
    SELECT 1
    FROM public.households h1
    LEFT JOIN public.household_members m1 ON m1.household_id = h1.id
    LEFT JOIN public.household_members m2 ON m2.household_id = h1.id
    WHERE (h1.primary_owner_user_id = v_actor OR m1.user_id = v_actor)
      AND (h1.primary_owner_user_id = v_owner_id OR m2.user_id = v_owner_id)
  ) INTO v_same_hh;

  IF (v_owner_id = v_actor OR v_same_hh)
     AND (NOT v_is_admin OR lower(btrim(v_case_name)) = lower(btrim(v_actor_name)))
  THEN
    RAISE EXCEPTION 'Konflik Kepentingan: Kader tidak diperbolehkan memverifikasi berkas milik sendiri atau anggota satu Kartu Keluarga sendiri.' USING errcode = '42501';
  END IF;

  UPDATE public.registration_cases
  SET full_name = coalesce(btrim(p_full_name), full_name),
      guardian_name = CASE WHEN person_type = 'child' THEN coalesce(btrim(p_guardian_name), guardian_name) ELSE NULL END,
      contact_phone = coalesce(p_contact_phone, contact_phone),
      visit_address = coalesce(btrim(p_visit_address), visit_address),
      status = 'verified',
      identity_confirmed_at = now(),
      identity_confirmed_by = v_actor,
      identity_photo_id = coalesce(p_photo_id, identity_photo_id),
      updated_at = now()
  WHERE id = v_case;

  SELECT id INTO v_task
  FROM public.kader_tasks
  WHERE registration_id = v_case AND kader_user_id = v_actor;

  IF v_task IS NOT NULL THEN
    UPDATE public.kader_tasks
    SET status = 'completed', completed_at = now()
    WHERE id = v_task;
  ELSE
    INSERT INTO public.kader_tasks(registration_id, kader_user_id, assigned_by, kind, due_on, status, assigned_at, completed_at)
    VALUES (v_case, v_actor, v_actor, 'visit', CURRENT_DATE, 'completed', now(), now());
  END IF;

  UPDATE public.case_qr_tokens
  SET consumed_at = now()
  WHERE token = p_token;

  RETURN v_case;
END;
$$;


ALTER FUNCTION private.qr_legacy_confirm_case_identity(p_token uuid, p_photo_id uuid, p_full_name text, p_guardian_name text, p_contact_phone text, p_visit_address text) OWNER TO postgres;

--
-- Name: qr_legacy_confirm_case_identity(uuid, uuid, text, text, text, text, boolean, boolean); Type: FUNCTION; Schema: private; Owner: postgres
--

CREATE FUNCTION private.qr_legacy_confirm_case_identity(p_token uuid, p_photo_id uuid, p_full_name text, p_guardian_name text, p_contact_phone text, p_visit_address text, p_photo_consent boolean, p_ktp_checked boolean) RETURNS uuid
    LANGUAGE plpgsql SECURITY DEFINER
    SET search_path TO ''
    AS $$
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


ALTER FUNCTION private.qr_legacy_confirm_case_identity(p_token uuid, p_photo_id uuid, p_full_name text, p_guardian_name text, p_contact_phone text, p_visit_address text, p_photo_consent boolean, p_ktp_checked boolean) OWNER TO postgres;

--
-- Name: qr_legacy_reject_case_identity(uuid, text); Type: FUNCTION; Schema: private; Owner: postgres
--

CREATE FUNCTION private.qr_legacy_reject_case_identity(p_token uuid, p_reason text) RETURNS uuid
    LANGUAGE plpgsql SECURITY DEFINER
    SET search_path TO ''
    AS $$
DECLARE 
  v_actor uuid := auth.uid();
  v_case uuid;
BEGIN
  IF v_actor IS NULL THEN
    RAISE EXCEPTION 'Authentication required' USING errcode='42501';
  END IF;

  SELECT r.id INTO v_case
  FROM public.case_qr_tokens q
  JOIN public.registration_cases r ON r.id = q.registration_id
  WHERE q.token = p_token AND q.expires_at > now() AND q.consumed_at IS NULL;

  IF v_case IS NULL THEN
    RAISE EXCEPTION 'Valid QR token required' USING errcode='42501';
  END IF;

  UPDATE public.registration_cases 
  SET status = 'needs_correction',
      decision_note = coalesce(btrim(p_reason), 'Data belum diverifikasi oleh kader.'),
      updated_at = now()
  WHERE id = v_case;

  UPDATE public.case_qr_tokens 
  SET consumed_at = now() 
  WHERE token = p_token;

  RETURN v_case;
END;
$$;


ALTER FUNCTION private.qr_legacy_reject_case_identity(p_token uuid, p_reason text) OWNER TO postgres;

--
-- Name: seal_family_identity(); Type: FUNCTION; Schema: private; Owner: postgres
--

CREATE FUNCTION private.seal_family_identity() RETURNS trigger
    LANGUAGE plpgsql SECURITY DEFINER
    SET search_path TO ''
    AS $$
begin
 if not exists(select from private.identity_key where id) then raise exception 'Kunci identitas tidak tersedia'; end if;
 if tg_table_name='households' then
  if tg_op='INSERT' or old.kk_cipher is null or new.kk_number is distinct from old.kk_number then
   new.kk_cipher:=private.family_seal(new.kk_number);
   new.kk_number:=private.family_mask(new.kk_number);
  end if;
  if tg_op='INSERT' or old.head_nik_cipher is null or new.head_nik is distinct from old.head_nik then
   new.head_nik_cipher:=private.family_seal(new.head_nik);
   new.head_nik:=private.family_mask(new.head_nik);
  end if;
 else
  if tg_op='INSERT' or old.nik_cipher is null or new.nik is distinct from old.nik then
   new.nik_lookup:=private.family_lookup(new.nik);
   new.nik_cipher:=private.family_seal(new.nik);
   new.nik:=private.family_mask(new.nik);
  end if;
 end if;
 return new;
end $$;


ALTER FUNCTION private.seal_family_identity() OWNER TO postgres;

--
-- Name: sync_qr_consumption(); Type: FUNCTION; Schema: private; Owner: postgres
--

CREATE FUNCTION private.sync_qr_consumption() RETURNS trigger
    LANGUAGE plpgsql SECURITY DEFINER
    SET search_path TO ''
    AS $$
begin
  update public.qr_issues set consumed_at=new.consumed_at where id=new.issue_id;
  return new;
end $$;


ALTER FUNCTION private.sync_qr_consumption() OWNER TO postgres;

--
-- Name: active_privacy_notice(); Type: FUNCTION; Schema: public; Owner: postgres
--

CREATE FUNCTION public.active_privacy_notice() RETURNS TABLE(version text, title text, body text)
    LANGUAGE sql STABLE SECURITY DEFINER
    SET search_path TO ''
    AS $$
  select n.version, n.title, n.body from public.privacy_notices n
  where n.published_at is not null and n.published_at <= now()
  order by n.published_at desc limit 1;
$$;


ALTER FUNCTION public.active_privacy_notice() OWNER TO postgres;

--
-- Name: active_service_areas(); Type: FUNCTION; Schema: public; Owner: postgres
--

CREATE FUNCTION public.active_service_areas() RETURNS TABLE(code text, name text, kind text, parent_code text)
    LANGUAGE sql STABLE SECURITY DEFINER
    SET search_path TO ''
    AS $$
  select a.code, a.name, a.kind, a.parent_code
  from public.service_areas a where a.active order by a.kind, a.name;
$$;


ALTER FUNCTION public.active_service_areas() OWNER TO postgres;

--
-- Name: assign_kader_task(uuid, uuid, text, date); Type: FUNCTION; Schema: public; Owner: postgres
--

CREATE FUNCTION public.assign_kader_task(p_registration_id uuid, p_kader_user_id uuid, p_kind text, p_due_on date) RETURNS uuid
    LANGUAGE plpgsql SECURITY DEFINER
    SET search_path TO ''
    AS $$
declare v_actor uuid := auth.uid(); v_id uuid; v_status text;
begin
  if coalesce(auth.jwt()->>'aal', '') <> 'aal2'
  then raise exception 'Two-step verification required' using errcode = '42501'; end if;
  if v_actor is null or not exists (select 1 from public.account_roles ar where ar.user_id = v_actor
    and ar.role_code = 'admin' and ar.revoked_at is null)
  then raise exception 'Admin role required' using errcode = '42501'; end if;
  if p_kind not in ('visit','growth_followup','pregnancy_followup') or p_due_on < current_date
  then raise exception 'Invalid assignment' using errcode = '22023'; end if;
  if not exists (select 1 from public.account_roles ar where ar.user_id = p_kader_user_id
    and ar.role_code = 'kader' and ar.revoked_at is null)
  then raise exception 'Kader account unavailable' using errcode = '22023'; end if;
  select r.status into v_status from public.registration_cases r where r.id = p_registration_id for update;
  if v_status not in ('pending','needs_correction')
  then raise exception 'Registration cannot be assigned' using errcode = '22023'; end if;
  insert into public.kader_tasks(registration_id, kader_user_id, assigned_by, kind, due_on)
  values (p_registration_id, p_kader_user_id, v_actor, p_kind, p_due_on) returning id into v_id;
  update public.registration_cases set status = 'assigned', updated_at = now() where id = p_registration_id;
  insert into public.audit_events(actor_user_id, action, object_type, object_id)
  values (v_actor, 'task.assigned', 'registration', p_registration_id);
  return v_id;
end;
$$;


ALTER FUNCTION public.assign_kader_task(p_registration_id uuid, p_kader_user_id uuid, p_kind text, p_due_on date) OWNER TO postgres;

--
-- Name: check_citizen_identity_completeness(text); Type: FUNCTION; Schema: public; Owner: postgres
--

CREATE FUNCTION public.check_citizen_identity_completeness(p_email text) RETURNS jsonb
    LANGUAGE plpgsql SECURITY DEFINER
    SET search_path TO 'public'
    AS $$
DECLARE
  v_user record;
  v_reg record;
  v_hh record;
  v_member record;
  v_full_name text := '';
  v_nik text := '';
  v_kk text := '';
  v_phone text := '';
  v_address text := '';
  v_rt text := '';
  v_rw text := '';
  v_has_reg boolean := false;
  v_has_hh boolean := false;
  v_is_complete boolean := false;
  v_is_kader boolean := false;
  v_missing text[] := ARRAY[]::text[];
BEGIN
  IF auth.uid() IS NULL THEN
    RAISE EXCEPTION 'Akses ditolak: Silakan masuk terlebih dahulu.';
  END IF;

  if not exists(select from public.account_roles where user_id=auth.uid() and role_code='admin' and revoked_at is null)
    and not exists(select from public.posyandu_units where leader_user_id=auth.uid()) then
    raise exception 'Pemeriksa atau ketua diperlukan' using errcode='42501'; end if;
  SELECT u.id, u.email, u.email_confirmed_at, u.raw_user_meta_data
  INTO v_user
  FROM auth.users u
  WHERE lower(btrim(u.email)) = lower(btrim(p_email))
  LIMIT 1;

  IF NOT FOUND THEN
    RETURN jsonb_build_object(
      'exists', false,
      'found_account', false,
      'is_complete', false,
      'email', btrim(p_email),
      'missing_fields', jsonb_build_array('Belum membuat akun Warga di warga.darabaru.online'),
      'message', 'Email ini belum terdaftar sebagai akun di warga.darabaru.online.'
    );
  END IF;

  SELECT * INTO v_reg
  FROM public.registration_cases r
  WHERE r.owner_user_id = v_user.id
  ORDER BY (r.person_type = 'adult') DESC, r.created_at DESC
  LIMIT 1;

  IF FOUND THEN
    v_has_reg := true;
  END IF;

  SELECT h.* INTO v_hh
  FROM public.households h
  LEFT JOIN public.household_members m ON m.household_id = h.id AND m.user_id = v_user.id
  WHERE h.primary_owner_user_id = v_user.id OR m.user_id = v_user.id
  ORDER BY h.created_at DESC
  LIMIT 1;

  IF FOUND THEN
    v_has_hh := true;
    SELECT m.* INTO v_member
    FROM public.household_members m
    WHERE m.household_id = v_hh.id
      AND (m.user_id = v_user.id OR m.relationship = 'kepala_keluarga')
    ORDER BY (m.user_id = v_user.id) DESC, m.created_at ASC
    LIMIT 1;
  END IF;

  v_full_name := coalesce(
    nullif(btrim(v_member.full_name), ''),
    nullif(btrim(v_hh.head_name), ''),
    nullif(btrim(v_reg.full_name), ''),
    nullif(btrim(v_user.raw_user_meta_data->>'display_name'), ''),
    ''
  );

  v_nik := coalesce(
    nullif(btrim(v_member.nik), ''),
    nullif(btrim(v_hh.head_nik), ''),
    ''
  );

  v_kk := coalesce(
    nullif(btrim(v_hh.kk_number), ''),
    ''
  );

  v_phone := coalesce(
    nullif(btrim(v_hh.contact_phone), ''),
    nullif(btrim(v_reg.contact_phone), ''),
    nullif(btrim(v_member.phone), ''),
    nullif(btrim(v_user.raw_user_meta_data->>'phone_number'), ''),
    nullif(btrim(v_user.raw_user_meta_data->>'phone'), ''),
    ''
  );

  v_address := coalesce(
    nullif(btrim(v_hh.address_street), ''),
    nullif(btrim(v_reg.visit_address), ''),
    ''
  );

  v_rt := coalesce(nullif(btrim(v_hh.rt), ''), '');
  v_rw := coalesce(nullif(btrim(v_hh.rw), ''), '');

  IF NOT v_has_reg AND NOT v_has_hh THEN
    v_missing := array_append(v_missing, 'Formulir Identitas Warga (/warga/daftar) atau Kartu Keluarga (/warga/keluarga)');
  END IF;
  IF v_full_name = '' THEN
    v_missing := array_append(v_missing, 'Nama Lengkap sesuai KTP');
  END IF;
  IF v_phone = '' THEN
    v_missing := array_append(v_missing, 'Nomor WhatsApp / Telepon Aktif');
  END IF;
  IF v_address = '' THEN
    v_missing := array_append(v_missing, 'Alamat Rumah RT/RW');
  END IF;

  v_is_complete := (v_has_reg OR v_has_hh) AND v_full_name <> '' AND v_phone <> '' AND v_address <> '';

  SELECT EXISTS (
    SELECT 1 FROM public.account_roles ar
    WHERE ar.user_id = v_user.id AND ar.role_code = 'kader' AND ar.revoked_at IS NULL
  ) INTO v_is_kader;

  RETURN jsonb_build_object(
    'exists', true,
    'found_account', true,
    'user_id', v_user.id,
    'email', v_user.email,
    'email_confirmed', (v_user.email_confirmed_at IS NOT NULL),
    'is_complete', v_is_complete,
    'has_registration_case', v_has_reg,
    'has_household', v_has_hh,
    'is_already_kader', v_is_kader,
    'full_name', v_full_name,
    'nik', case when v_nik<>'' then '************'||right(v_nik,4) else '' end,
    'kk_number', case when v_kk<>'' then '************'||right(v_kk,4) else '' end,
    'phone', v_phone,
    'address', v_address,
    'rt', v_rt,
    'rw', v_rw,
    'missing_fields', to_jsonb(v_missing),
    'message', CASE
      WHEN v_is_complete THEN 'Identitas warga lengkap dan siap diangkat sebagai Kader.'
      ELSE 'Warga belum melengkapi identitas di warga.darabaru.online (' || array_to_string(v_missing, ', ') || ').'
    END
  );
END;
$$;


ALTER FUNCTION public.check_citizen_identity_completeness(p_email text) OWNER TO postgres;

--
-- Name: check_unit_form_submission(); Type: FUNCTION; Schema: public; Owner: postgres
--

CREATE FUNCTION public.check_unit_form_submission() RETURNS trigger
    LANGUAGE plpgsql SECURITY DEFINER
    SET search_path TO ''
    AS $$
begin
 if new.unit_id is null or auth.uid() is null or not public.my_form_input(new.unit_id) then
   raise exception 'Akses pengisian Posyandu belum tersedia.' using errcode='42501';
 end if;
 if not exists(select from public.posyandu_form_settings s join public.kader_form_templates t
   on t.id=s.template_id where s.unit_id=new.unit_id and s.template_id=new.template_id and s.enabled and t.active) then
   raise exception 'Formulir sedang ditutup.' using errcode='42501';
 end if;
 new.kader_user_id:=auth.uid();
 return new;
end $$;


ALTER FUNCTION public.check_unit_form_submission() OWNER TO postgres;

--
-- Name: confirm_case_identity(uuid, uuid, text, text, text, text); Type: FUNCTION; Schema: public; Owner: postgres
--

CREATE FUNCTION public.confirm_case_identity(p_token uuid, p_photo_id uuid DEFAULT NULL::uuid, p_full_name text DEFAULT NULL::text, p_guardian_name text DEFAULT NULL::text, p_contact_phone text DEFAULT NULL::text, p_visit_address text DEFAULT NULL::text) RETURNS uuid
    LANGUAGE plpgsql SECURITY DEFINER
    SET search_path TO ''
    AS $$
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


ALTER FUNCTION public.confirm_case_identity(p_token uuid, p_photo_id uuid, p_full_name text, p_guardian_name text, p_contact_phone text, p_visit_address text) OWNER TO postgres;

--
-- Name: confirm_case_identity(uuid, uuid, text, text, text, text, boolean, boolean); Type: FUNCTION; Schema: public; Owner: postgres
--

CREATE FUNCTION public.confirm_case_identity(p_token uuid, p_photo_id uuid, p_full_name text, p_guardian_name text, p_contact_phone text, p_visit_address text, p_photo_consent boolean, p_ktp_checked boolean) RETURNS uuid
    LANGUAGE plpgsql SECURITY DEFINER
    SET search_path TO ''
    AS $$
declare task uuid;
begin
  task:=private.lock_assigned_case_qr(p_token);
  if p_photo_id is not null and not exists(select from public.identity_photos where id=p_photo_id and task_id=task and uploaded_by=auth.uid()) then raise exception 'Invalid evidence' using errcode='42501'; end if;
  return private.qr_legacy_confirm_case_identity(p_token,p_photo_id,p_full_name,p_guardian_name,p_contact_phone,p_visit_address,p_photo_consent,p_ktp_checked);
end $$;


ALTER FUNCTION public.confirm_case_identity(p_token uuid, p_photo_id uuid, p_full_name text, p_guardian_name text, p_contact_phone text, p_visit_address text, p_photo_consent boolean, p_ktp_checked boolean) OWNER TO postgres;

--
-- Name: correct_registration(uuid, text, text, text, text, text, text, text); Type: FUNCTION; Schema: public; Owner: postgres
--

CREATE FUNCTION public.correct_registration(p_registration_id uuid, p_full_name text, p_person_type text, p_guardian_name text, p_contact_phone text, p_visit_address text, p_area_code text, p_notice_version text) RETURNS void
    LANGUAGE plpgsql SECURITY DEFINER
    SET search_path TO ''
    AS $_$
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
$_$;


ALTER FUNCTION public.correct_registration(p_registration_id uuid, p_full_name text, p_person_type text, p_guardian_name text, p_contact_phone text, p_visit_address text, p_area_code text, p_notice_version text) OWNER TO postgres;

--
-- Name: create_posyandu_event(uuid, text, text, text, date, text, text, text, text); Type: FUNCTION; Schema: public; Owner: postgres
--

CREATE FUNCTION public.create_posyandu_event(p_posyandu_id uuid, p_title text, p_description text, p_event_type text, p_event_date date, p_start_time text DEFAULT '08:00'::text, p_end_time text DEFAULT '11:30'::text, p_location_note text DEFAULT 'Balai Warga Posyandu'::text, p_linked_template_id text DEFAULT 'kader_posyandu_ilp'::text) RETURNS jsonb
    LANGUAGE plpgsql SECURITY DEFINER
    SET search_path TO 'public'
    AS $$
DECLARE
  v_uid uuid := auth.uid();
  v_unit record;
  v_is_leader boolean := false;
  v_event record;
BEGIN
  IF v_uid IS NULL THEN
    RAISE EXCEPTION 'Akses ditolak: Silakan masuk terlebih dahulu.';
  END IF;

  SELECT * INTO v_unit FROM public.posyandu_units WHERE id = p_posyandu_id;
  IF NOT FOUND THEN
    RAISE EXCEPTION 'Unit Posyandu tidak ditemukan.';
  END IF;

  SELECT (
    v_unit.leader_user_id = v_uid
    OR EXISTS (SELECT 1 FROM public.posyandu_kader_members WHERE posyandu_id = p_posyandu_id AND user_id = v_uid AND role = 'ketua' AND status = 'active')
    OR EXISTS (SELECT 1 FROM public.account_roles WHERE user_id = v_uid AND role_code = 'admin' AND revoked_at IS NULL)
  ) INTO v_is_leader;

  IF NOT v_is_leader THEN
    RAISE EXCEPTION 'Hanya Ketua Posyandu atau Admin DaraBaru yang dapat membuat jadwal acara Posyandu.';
  END IF;

  -- STRICT RULE: Cannot create event for a past date (before today)
  IF p_event_date < CURRENT_DATE THEN
    RAISE EXCEPTION 'Aturan Jadwal Acara: Tanggal acara tidak boleh sebelum hari ini (%). Silakan pilih hari ini atau tanggal mendatang.', to_char(CURRENT_DATE, 'DD-MM-YYYY');
  END IF;

  INSERT INTO public.posyandu_events (
    posyandu_id,
    title,
    description,
    event_type,
    event_date,
    start_time,
    end_time,
    location_note,
    linked_template_id,
    status,
    created_by
  ) VALUES (
    p_posyandu_id,
    btrim(p_title),
    btrim(coalesce(p_description, '')),
    coalesce(p_event_type, 'pelayanan_rutin'),
    p_event_date,
    btrim(coalesce(p_start_time, '08:00')),
    btrim(coalesce(p_end_time, '11:30')),
    btrim(coalesce(p_location_note, v_unit.address)),
    coalesce(p_linked_template_id, 'kader_posyandu_ilp'),
    'scheduled',
    v_uid
  )
  RETURNING * INTO v_event;

  -- Automatically broadcast notification to all citizens subscribed to this Posyandu
  INSERT INTO public.posyandu_notifications (
    posyandu_id,
    event_id,
    kind,
    title,
    body,
    event_date,
    open_hours,
    created_by
  ) VALUES (
    p_posyandu_id,
    v_event.id,
    'event_announcement',
    'Acara Baru ' || v_unit.name || ': ' || v_event.title,
    coalesce(nullif(btrim(p_description), ''), 'Kegiatan Posyandu dijadwalkan pada ' || to_char(p_event_date, 'DD Mon YYYY')) || ' pukul ' || v_event.start_time || ' - ' || v_event.end_time || ' WIB di ' || v_event.location_note || '.',
    p_event_date,
    v_event.start_time || ' - ' || v_event.end_time || ' WIB',
    v_uid
  );

  RETURN to_jsonb(v_event);
END;
$$;


ALTER FUNCTION public.create_posyandu_event(p_posyandu_id uuid, p_title text, p_description text, p_event_type text, p_event_date date, p_start_time text, p_end_time text, p_location_note text, p_linked_template_id text) OWNER TO postgres;

--
-- Name: decide_household_request(uuid, boolean); Type: FUNCTION; Schema: public; Owner: postgres
--

CREATE FUNCTION public.decide_household_request(p_id uuid, p_accept boolean) RETURNS void
    LANGUAGE plpgsql SECURITY DEFINER
    SET search_path TO ''
    AS $$
declare r public.household_requests; u uuid; owner_id uuid;
begin
 select * into r from public.household_requests where id=p_id for update;
 select primary_owner_user_id into owner_id from public.households where id=r.household_id and status<>'archived';
 if owner_id is null or private.family_email() is null or p_accept is null then raise exception 'Permintaan tidak tersedia'; end if;
 if r.kind='invite' and r.email=private.family_email() then u:=auth.uid();
 elsif r.kind='code' and owner_id=auth.uid() then u:=r.applicant;
 else raise exception 'Keputusan tidak diizinkan'; end if;
 if r.status <> 'pending' then return; end if;
 if p_accept then
   perform pg_advisory_xact_lock(hashtextextended(u::text,0));
   if private.has_home(u) then raise exception 'Akun sudah terhubung ke rumah'; end if;
   insert into public.household_accounts values(u,r.household_id);
 end if;
 update public.household_requests set status=case when p_accept then 'accepted' else 'declined' end,decided_at=now() where id=p_id;
end $$;


ALTER FUNCTION public.decide_household_request(p_id uuid, p_accept boolean) OWNER TO postgres;

--
-- Name: delete_posyandu_kader_member(uuid); Type: FUNCTION; Schema: public; Owner: postgres
--

CREATE FUNCTION public.delete_posyandu_kader_member(p_member_id uuid) RETURNS jsonb
    LANGUAGE plpgsql SECURITY DEFINER
    SET search_path TO 'public'
    AS $$
DECLARE
  v_target_uid uuid;
BEGIN
  SELECT user_id INTO v_target_uid FROM public.posyandu_kader_members WHERE id = p_member_id;
  DELETE FROM public.posyandu_kader_members WHERE id = p_member_id;

  IF v_target_uid IS NOT NULL THEN
    IF NOT EXISTS (
      SELECT 1 FROM public.posyandu_kader_members WHERE user_id = v_target_uid AND status = 'active'
    ) AND NOT EXISTS (
      SELECT 1 FROM public.posyandu_units WHERE leader_user_id = v_target_uid AND status = 'verified'
    ) AND NOT EXISTS (
      SELECT 1 FROM public.account_roles WHERE user_id = v_target_uid AND role_code = 'admin' AND revoked_at IS NULL
    ) THEN
      UPDATE public.account_roles
      SET revoked_at = now()
      WHERE user_id = v_target_uid AND role_code = 'kader' AND revoked_at IS NULL;
    END IF;
  END IF;

  RETURN jsonb_build_object('success', true);
END;
$$;


ALTER FUNCTION public.delete_posyandu_kader_member(p_member_id uuid) OWNER TO postgres;

--
-- Name: enforce_program_claim_rules(); Type: FUNCTION; Schema: public; Owner: postgres
--

CREATE FUNCTION public.enforce_program_claim_rules() RETURNS trigger
    LANGUAGE plpgsql SECURITY DEFINER
    SET search_path TO 'public'
    AS $$
DECLARE
  v_prog record;
  v_is_kader boolean := false;
  v_is_admin boolean := false;
  v_verified_count int := 0;
  v_citizen_verified boolean := false;
  v_hh_id uuid := NULL;
BEGIN
  SELECT * INTO v_prog
  FROM public.programs
  WHERE id = NEW.program_id;

  IF NOT FOUND THEN
    RAISE EXCEPTION 'Program promosi/bantuan tidak ditemukan.' USING ERRCODE = '22023';
  END IF;

  SELECT EXISTS (
    SELECT 1 FROM public.account_roles
    WHERE user_id = NEW.citizen_user_id
      AND role_code IN ('kader', 'admin')
      AND revoked_at IS NULL
  ) INTO v_is_kader;

  SELECT EXISTS (
    SELECT 1 FROM public.account_roles
    WHERE user_id = NEW.citizen_user_id
      AND role_code = 'admin'
      AND revoked_at IS NULL
  ) INTO v_is_admin;

  -- Rule A: Kader-only voucher requires active Kader AND minimum 5 verified citizens
  IF v_prog.target_audience = 'kader' THEN
    IF NOT v_is_kader THEN
      RAISE EXCEPTION 'Voucher/Promosi ini khusus untuk Kader Posyandu aktif.' USING ERRCODE = '42501';
    END IF;

    SELECT count(*) INTO v_verified_count
    FROM (
      SELECT id FROM public.kader_tasks WHERE kader_user_id = NEW.citizen_user_id AND status = 'completed'
      UNION
      SELECT id FROM public.registration_cases WHERE identity_confirmed_by = NEW.citizen_user_id
    ) v;

    IF v_verified_count < 5 AND NOT v_is_admin THEN
      RAISE EXCEPTION 'Syarat KPI Kader: Anda baru memverifikasi % dari minimal 5 warga. Verifikasi minimal 5 warga terlebih dahulu untuk membuka klaim Voucher Khusus Kader.', v_verified_count USING ERRCODE = '22023';
    END IF;
  END IF;

  -- Rule B: Warga promotion requires citizen identity to be officially verified by a Kader first
  IF v_prog.target_audience = 'warga' THEN
    SELECT EXISTS (
      SELECT 1 FROM public.registration_cases rc
      WHERE rc.owner_user_id = NEW.citizen_user_id
        AND (rc.status = 'verified' OR rc.identity_confirmed_at IS NOT NULL)
    ) INTO v_citizen_verified;

    IF NOT v_citizen_verified AND NOT v_is_admin THEN
      RAISE EXCEPTION 'Syarat Klaim Promosi Warga: Identitas Anda wajib diverifikasi secara tatap muka (scan QR) oleh Kader terlebih dahulu sebelum dapat mengeklaim promosi/bantuan.' USING ERRCODE = '22023';
    END IF;
  END IF;

  -- Rule C: 1 Email (user_id) = max 1 claim per program
  IF EXISTS (
    SELECT 1 FROM public.claims
    WHERE program_id = NEW.program_id
      AND citizen_user_id = NEW.citizen_user_id
      AND status <> 'cancelled'
  ) THEN
    RAISE EXCEPTION 'Akun email ini sudah pernah mengeklaim promosi/program ini (1 email = 1 klaim, berlaku sama di mode Warga maupun Kader).' USING ERRCODE = '23505';
  END IF;

  -- Resolve household_id
  SELECT h.id INTO v_hh_id
  FROM public.households h
  LEFT JOIN public.household_members m ON m.household_id = h.id AND m.user_id = NEW.citizen_user_id
  WHERE h.primary_owner_user_id = NEW.citizen_user_id OR m.user_id = NEW.citizen_user_id
  ORDER BY h.created_at DESC
  LIMIT 1;

  NEW.household_id := coalesce(NEW.household_id, v_hh_id);

  -- Rule D: Per-Household anti-double claim
  IF v_prog.claim_scope = 'per_household' AND NEW.household_id IS NOT NULL THEN
    IF EXISTS (
      SELECT 1 FROM public.claims c
      WHERE c.program_id = NEW.program_id
        AND c.household_id = NEW.household_id
        AND c.citizen_user_id <> NEW.citizen_user_id
        AND c.status <> 'cancelled'
    ) THEN
      RAISE EXCEPTION 'Keluarga Anda (1 Kartu Keluarga) sudah mengajukan klaim untuk program bantuan ini melalui akun anggota keluarga lainnya.' USING ERRCODE = '23505';
    END IF;
  END IF;

  RETURN NEW;
END;
$$;


ALTER FUNCTION public.enforce_program_claim_rules() OWNER TO postgres;

--
-- Name: family_requests(); Type: FUNCTION; Schema: public; Owner: postgres
--

CREATE FUNCTION public.family_requests() RETURNS TABLE(id uuid, kind text, email text, head_name text, status text, can_decide boolean)
    LANGUAGE sql STABLE SECURITY DEFINER
    SET search_path TO ''
    AS $$
 select r.id,r.kind,r.email,h.head_name,r.status,r.status='pending' and
 case when r.kind='code' then h.primary_owner_user_id=auth.uid() else r.email=private.family_email() end
 from public.household_requests r join public.households h on h.id=r.household_id
 where h.status<>'archived' and (h.primary_owner_user_id=auth.uid() or
 (r.kind='invite' and r.email=private.family_email()) or r.applicant=auth.uid())
 order by (r.status='pending') desc,r.created_at desc
$$;


ALTER FUNCTION public.family_requests() OWNER TO postgres;

--
-- Name: form_admin(); Type: FUNCTION; Schema: public; Owner: postgres
--

CREATE FUNCTION public.form_admin() RETURNS boolean
    LANGUAGE sql STABLE SECURITY DEFINER
    SET search_path TO ''
    AS $$
 select exists(select from public.account_roles where user_id=auth.uid() and role_code='admin' and revoked_at is null)
$$;


ALTER FUNCTION public.form_admin() OWNER TO postgres;

--
-- Name: form_roster(uuid); Type: FUNCTION; Schema: public; Owner: postgres
--

CREATE FUNCTION public.form_roster(p_unit uuid) RETURNS TABLE(kader_id uuid, label text, enabled boolean)
    LANGUAGE sql STABLE SECURITY DEFINER
    SET search_path TO ''
    AS $$
 with members as (
 select m.user_id,m.full_name from public.posyandu_kader_members m where m.posyandu_id=p_unit and m.status='active' and m.user_id is not null
 union all select u.leader_user_id,u.leader_name from public.posyandu_units u where u.id=p_unit and u.status='verified' and u.leader_user_id is not null
 )
 select m.user_id,min(m.full_name),coalesce(p.enabled,false) from members m
 left join public.unit_input_permissions p on p.unit_id=p_unit and p.kader_id=m.user_id
 where m.user_id=auth.uid() or exists(select from public.my_form_units() u where u.id=p_unit and u.can_manage)
 group by m.user_id,p.enabled order by min(m.full_name)
$$;


ALTER FUNCTION public.form_roster(p_unit uuid) OWNER TO postgres;

--
-- Name: get_citizen_posyandu_feed(); Type: FUNCTION; Schema: public; Owner: postgres
--

CREATE FUNCTION public.get_citizen_posyandu_feed() RETURNS jsonb
    LANGUAGE plpgsql SECURITY DEFINER
    SET search_path TO 'public'
    AS $$
DECLARE
  v_uid uuid := auth.uid();
  v_units jsonb;
  v_memberships jsonb := '[]'::jsonb;
  v_notifications jsonb := '[]'::jsonb;
  v_events jsonb := '[]'::jsonb;
  v_verified_case boolean := false;
BEGIN
  SELECT coalesce(jsonb_agg(
    jsonb_build_object(
      'id', p.id,
      'name', p.name,
      'rw', p.rw,
      'rt', p.rt,
      'address', p.address,
      'leader_name', p.leader_name,
      'open_days', coalesce(p.open_days, p.operational_schedule),
      'open_time', coalesce(p.open_time, '08:00'),
      'close_time', coalesce(p.close_time, '11:30'),
      'is_open_now', coalesce(p.is_open_now, false),
      'latitude', coalesce(p.latitude, -6.185265),
      'longitude', coalesce(p.longitude, 106.678120),
      'google_maps_url', p.google_maps_url
    ) ORDER BY p.rw ASC
  ), '[]'::jsonb)
  INTO v_units
  FROM public.posyandu_units p
  WHERE p.status = 'verified';

  IF v_uid IS NOT NULL THEN
    SELECT EXISTS (
      SELECT 1 FROM public.registration_cases rc
      WHERE rc.owner_user_id = v_uid
        AND (rc.status = 'verified' OR rc.identity_confirmed_at IS NOT NULL)
    ) INTO v_verified_case;

    SELECT coalesce(jsonb_agg(m.posyandu_id), '[]'::jsonb)
    INTO v_memberships
    FROM public.citizen_posyandu_memberships m
    WHERE m.user_id = v_uid AND m.status = 'active';

    SELECT coalesce(jsonb_agg(
      jsonb_build_object(
        'id', n.id,
        'posyandu_id', n.posyandu_id,
        'posyandu_name', p.name,
        'posyandu_rw', p.rw,
        'kind', n.kind,
        'title', n.title,
        'body', n.body,
        'event_date', n.event_date,
        'open_hours', n.open_hours,
        'created_at', n.created_at
      ) ORDER BY n.created_at DESC
    ), '[]'::jsonb)
    INTO v_notifications
    FROM public.posyandu_notifications n
    JOIN public.posyandu_units p ON p.id = n.posyandu_id
    JOIN public.citizen_posyandu_memberships m ON m.posyandu_id = n.posyandu_id
    WHERE m.user_id = v_uid AND m.status = 'active';

    SELECT coalesce(jsonb_agg(
      jsonb_build_object(
        'id', e.id,
        'posyandu_id', e.posyandu_id,
        'posyandu_name', p.name,
        'title', e.title,
        'description', e.description,
        'event_type', e.event_type,
        'event_date', e.event_date,
        'start_time', e.start_time,
        'end_time', e.end_time,
        'location_note', e.location_note,
        'status', e.status
      ) ORDER BY e.event_date ASC
    ), '[]'::jsonb)
    INTO v_events
    FROM public.posyandu_events e
    JOIN public.posyandu_units p ON p.id = e.posyandu_id
    JOIN public.citizen_posyandu_memberships m ON m.posyandu_id = e.posyandu_id
    WHERE m.user_id = v_uid AND m.status = 'active' AND e.event_date >= CURRENT_DATE;
  END IF;

  RETURN jsonb_build_object(
    'units', v_units,
    'subscribed_posyandu_ids', v_memberships,
    'notifications', v_notifications,
    'upcoming_events', v_events,
    'is_citizen_verified', v_verified_case
  );
END;
$$;


ALTER FUNCTION public.get_citizen_posyandu_feed() OWNER TO postgres;

--
-- Name: get_identity_photo(uuid); Type: FUNCTION; Schema: public; Owner: postgres
--

CREATE FUNCTION public.get_identity_photo(p_registration_id uuid) RETURNS TABLE(mime_type text, photo_base64 text)
    LANGUAGE sql STABLE SECURITY DEFINER
    SET search_path TO ''
    AS $$
  select p.mime_type,encode(p.photo_bytes,'base64')
  from public.registration_cases r join public.identity_photos p on p.id=r.identity_photo_id
  join public.account_roles ar on ar.user_id=auth.uid()
    and ar.role_code='admin' and ar.revoked_at is null
  where r.id=p_registration_id and auth.jwt()->>'aal'='aal2';
$$;


ALTER FUNCTION public.get_identity_photo(p_registration_id uuid) OWNER TO postgres;

--
-- Name: get_kader_overall_stats(); Type: FUNCTION; Schema: public; Owner: postgres
--

CREATE FUNCTION public.get_kader_overall_stats() RETURNS jsonb
    LANGUAGE plpgsql SECURITY DEFINER
    AS $$
DECLARE
  v_total int;
  v_with_photo int;
  v_with_gps int;
  v_followup int;
  v_by_template jsonb;
BEGIN
  SELECT 
    COUNT(*)::int,
    COUNT(photo_base64)::int,
    COUNT(latitude)::int,
    COUNT(CASE WHEN followup_needed THEN 1 END)::int
  INTO v_total, v_with_photo, v_with_gps, v_followup
  FROM public.kader_form_submissions;

  SELECT jsonb_agg(
    jsonb_build_object(
      'template_id', template_id,
      'title', template_title,
      'agency', agency,
      'category', category,
      'total_submitted', total_submitted,
      'with_photo', with_photo,
      'with_gps', with_gps,
      'followup_needed', followup_needed_count,
      'last_submitted_at', last_submitted_at
    )
  )
  INTO v_by_template
  FROM public.v_kader_form_stats;

  RETURN jsonb_build_object(
    'total_submissions', COALESCE(v_total, 0),
    'with_photo', COALESCE(v_with_photo, 0),
    'with_gps', COALESCE(v_with_gps, 0),
    'followup_needed', COALESCE(v_followup, 0),
    'by_template', COALESCE(v_by_template, '[]'::jsonb)
  );
END;
$$;


ALTER FUNCTION public.get_kader_overall_stats() OWNER TO postgres;

--
-- Name: get_my_household(); Type: FUNCTION; Schema: public; Owner: postgres
--

CREATE FUNCTION public.get_my_household() RETURNS jsonb
    LANGUAGE plpgsql SECURITY DEFINER
    SET search_path TO 'public'
    AS $$
DECLARE
  v_uid uuid := auth.uid();
  v_hh record;
  v_members jsonb;
  v_posyandu jsonb;
BEGIN
  IF v_uid IS NULL THEN
    RETURN jsonb_build_object('error', 'Unauthenticated');
  END IF;

  -- Cari household dari primary_owner atau linked member
  SELECT h.* INTO v_hh
  FROM public.households h
  LEFT JOIN public.household_members m ON m.household_id = h.id AND m.user_id = v_uid
  WHERE h.primary_owner_user_id = v_uid OR m.user_id = v_uid OR EXISTS (SELECT FROM public.household_accounts a WHERE a.household_id=h.id AND a.user_id=v_uid)
  LIMIT 1;

  IF NOT FOUND THEN
    RETURN jsonb_build_object('has_household', false);
  END IF;

  -- Ambil semua anggota
  SELECT jsonb_agg(
    jsonb_build_object(
      'id', m.id,
      'household_id', m.household_id,
      'user_id', m.user_id,
      'nik', case when m.user_id=v_uid or v_hh.primary_owner_user_id=v_uid then private.family_open(m.nik_cipher) else m.nik end,
      'full_name', m.full_name,
      'relationship', m.relationship,
      'gender', m.gender,
      'birth_place', m.birth_place,
      'birth_date', m.birth_date,
      'blood_type', m.blood_type,
      'bpjs_number', m.bpjs_number,
      'is_pregnant', m.is_pregnant,
      'is_disability', m.is_disability,
      'qr_token', m.qr_token,
      'created_at', m.created_at
    ) ORDER BY 
      CASE m.relationship
        WHEN 'kepala_keluarga' THEN 1
        WHEN 'istri' THEN 2
        WHEN 'suami' THEN 3
        WHEN 'anak' THEN 4
        WHEN 'orang_tua' THEN 5
        ELSE 6
      END, m.birth_date ASC
  ) INTO v_members
  FROM public.household_members m
  WHERE m.household_id = v_hh.id;

  -- Ambil data Posyandu terhubung jika ada
  IF v_hh.posyandu_id IS NOT NULL THEN
    SELECT jsonb_build_object(
      'id', p.id,
      'name', p.name,
      'code', p.code,
      'rw', p.rw,
      'rt', p.rt,
      'address', p.address,
      'leader_name', p.leader_name,
      'leader_phone', p.leader_phone,
      'operational_schedule', p.operational_schedule
    ) INTO v_posyandu
    FROM public.posyandu_units p
    WHERE p.id = v_hh.posyandu_id;
  END IF;

  RETURN jsonb_build_object(
    'has_household', true,
    'household', jsonb_build_object('is_owner',v_hh.primary_owner_user_id=v_uid,
      'id', v_hh.id,
      'kk_number', case when v_hh.primary_owner_user_id=v_uid then private.family_open(v_hh.kk_cipher) else v_hh.kk_number end,
      'household_code', v_hh.household_code,
      'head_name', v_hh.head_name,
      'head_nik', case when v_hh.primary_owner_user_id=v_uid then private.family_open(v_hh.head_nik_cipher) else v_hh.head_nik end,
      'address_street', v_hh.address_street,
      'rt', v_hh.rt,
      'rw', v_hh.rw,
      'subdistrict', v_hh.subdistrict,
      'district', v_hh.district,
      'city', v_hh.city,
      'house_landmark', v_hh.house_landmark,
      'contact_phone', v_hh.contact_phone,
      'status', v_hh.status,
      'posyandu_id', v_hh.posyandu_id,
      'posyandu', v_posyandu
    ),
    'members', coalesce(v_members, '[]'::jsonb)
  );
END;
$$;


ALTER FUNCTION public.get_my_household() OWNER TO postgres;

--
-- Name: get_my_identity(); Type: FUNCTION; Schema: public; Owner: postgres
--

CREATE FUNCTION public.get_my_identity() RETURNS jsonb
    LANGUAGE plpgsql SECURITY DEFINER
    SET search_path TO ''
    AS $$
declare result jsonb;
begin
 if auth.uid() is null then raise exception 'Masuk terlebih dahulu' using errcode='42501'; end if;
 select extensions.pgp_sym_decrypt(p.payload,k.secret)::jsonb into result
 from private.identity_profiles p cross join private.identity_key k where p.user_id=auth.uid();
 return coalesce(result,'{}'::jsonb);
end $$;


ALTER FUNCTION public.get_my_identity() OWNER TO postgres;

--
-- Name: get_my_posyandu_unit(); Type: FUNCTION; Schema: public; Owner: postgres
--

CREATE FUNCTION public.get_my_posyandu_unit() RETURNS jsonb
    LANGUAGE plpgsql SECURITY DEFINER
    AS $$
DECLARE
  v_uid uuid := auth.uid();
  v_unit record;
  v_kaders jsonb;
  v_events jsonb;
  v_subscribers_count int := 0;
  v_households_count int := 0;
  v_residents_count int := 0;
  v_submissions_count int := 0;
  v_attendance_count int := 0;
  v_is_leader boolean := false;
BEGIN
  IF v_uid IS NULL THEN
    RETURN jsonb_build_object('error', 'Unauthenticated');
  END IF;

  SELECT p.* INTO v_unit
  FROM public.posyandu_units p
  LEFT JOIN public.posyandu_kader_members m ON m.posyandu_id = p.id AND m.user_id = v_uid AND m.status <> 'inactive'
  WHERE p.leader_user_id = v_uid OR m.user_id = v_uid
  ORDER BY (p.leader_user_id = v_uid) DESC, (m.role = 'ketua') DESC, p.created_at ASC
  LIMIT 1;

  IF NOT FOUND THEN
    SELECT * INTO v_unit
    FROM public.posyandu_units
    ORDER BY created_at ASC
    LIMIT 1;
  END IF;

  IF v_unit.id IS NULL THEN
    RETURN jsonb_build_object('has_posyandu', false);
  END IF;

  IF v_unit.leader_user_id = v_uid
     OR lower(coalesce(v_unit.leader_email, '')) = lower(coalesce((SELECT email FROM auth.users WHERE id = v_uid), ''))
     OR EXISTS (SELECT 1 FROM public.posyandu_kader_members WHERE posyandu_id = v_unit.id AND user_id = v_uid AND role = 'ketua' AND status = 'active')
     OR EXISTS (SELECT 1 FROM public.account_roles WHERE user_id = v_uid AND role_code = 'admin' AND revoked_at IS NULL)
  THEN
    v_is_leader := true;
  END IF;

  SELECT jsonb_agg(
    jsonb_build_object(
      'id', m.id,
      'posyandu_id', m.posyandu_id,
      'user_id', m.user_id,
      'full_name', m.full_name,
      'nik', m.nik,
      'email', m.email,
      'phone', m.phone,
      'role', m.role,
      'sk_number', m.sk_number,
      'is_trained', m.is_trained,
      'status', m.status,
      'deactivation_reason', m.deactivation_reason,
      'deactivation_requested_at', m.deactivation_requested_at,
      'approved_by_leader', m.approved_by_leader,
      'created_at', m.created_at
    ) ORDER BY
      CASE m.role
        WHEN 'ketua' THEN 1
        WHEN 'sekretaris' THEN 2
        WHEN 'bendahara' THEN 3
        WHEN 'kader_posyandu' THEN 4
        ELSE 5
      END, m.full_name ASC
  ) INTO v_kaders
  FROM public.posyandu_kader_members m
  WHERE m.posyandu_id = v_unit.id
    AND m.status <> 'inactive';

  SELECT coalesce(jsonb_agg(
    jsonb_build_object(
      'id', e.id,
      'posyandu_id', e.posyandu_id,
      'title', e.title,
      'description', e.description,
      'event_type', e.event_type,
      'event_date', e.event_date,
      'start_time', e.start_time,
      'end_time', e.end_time,
      'location_note', e.location_note,
      'linked_template_id', e.linked_template_id,
      'status', e.status,
      'attendee_count', (
        SELECT count(*) FROM public.kader_form_submissions s WHERE s.event_id = e.id
      )
    ) ORDER BY e.event_date ASC
  ), '[]'::jsonb)
  INTO v_events
  FROM public.posyandu_events e
  WHERE e.posyandu_id = v_unit.id
    AND e.event_date >= CURRENT_DATE - INTERVAL '7 days';

  SELECT count(*) INTO v_subscribers_count
  FROM public.citizen_posyandu_memberships
  WHERE posyandu_id = v_unit.id AND status = 'active';

  SELECT count(*) INTO v_households_count
  FROM public.households
  WHERE posyandu_id = v_unit.id OR rw = v_unit.rw;

  SELECT count(*) INTO v_residents_count
  FROM public.household_members m
  JOIN public.households h ON h.id = m.household_id
  WHERE h.posyandu_id = v_unit.id OR h.rw = v_unit.rw;

  SELECT count(*) INTO v_submissions_count
  FROM public.kader_form_submissions
  WHERE template_id LIKE 'kader_posyandu%' OR template_id LIKE 'kader_tpk%';

  SELECT count(*) INTO v_attendance_count
  FROM public.posyandu_attendance_logs
  WHERE posyandu_id = v_unit.id;

  RETURN jsonb_build_object(
    'has_posyandu', true,
    'is_leader', v_is_leader,
    'unit', jsonb_build_object(
      'id', v_unit.id,
      'name', v_unit.name,
      'code', v_unit.code,
      'strata', v_unit.strata,
      'city', v_unit.city,
      'district', v_unit.district,
      'subdistrict', v_unit.subdistrict,
      'rw', v_unit.rw,
      'rt', v_unit.rt,
      'address', v_unit.address,
      'latitude', coalesce(v_unit.latitude, -6.185265),
      'longitude', coalesce(v_unit.longitude, 106.678120),
      'google_maps_url', coalesce(v_unit.google_maps_url, 'https://maps.google.com/?q=' || coalesce(v_unit.latitude, -6.185265) || ',' || coalesce(v_unit.longitude, 106.678120)),
      'photo_url', coalesce(v_unit.photo_url, '/assets/community-clean.png'),
      'photo_base64', v_unit.photo_base64,
      'bank_name', v_unit.bank_name,
      'bank_account_number', v_unit.bank_account_number,
      'bank_account_holder', v_unit.bank_account_holder,
      'leader_user_id', v_unit.leader_user_id,
      'leader_name', v_unit.leader_name,
      'leader_phone', v_unit.leader_phone,
      'leader_email', v_unit.leader_email,
      'status', v_unit.status,
      'operational_schedule', v_unit.operational_schedule,
      'open_days', coalesce(v_unit.open_days, 'Selasa Minggu Ke-2 & Ke-4'),
      'open_time', coalesce(v_unit.open_time, '08:00'),
      'close_time', coalesce(v_unit.close_time, '11:30'),
      'is_open_now', coalesce(v_unit.is_open_now, false),
      'gmaps_rating', coalesce(v_unit.gmaps_rating, 4.9),
      'gmaps_reviews_count', coalesce(v_unit.gmaps_reviews_count, 28),
      'last_gmaps_synced_at', coalesce(v_unit.last_gmaps_synced_at, now()),
      'target_sasaran', v_unit.target_sasaran,
      'sarpras_inventory', v_unit.sarpras_inventory,
      'created_at', v_unit.created_at
    ),
    'kaders', coalesce(v_kaders, '[]'::jsonb),
    'events', coalesce(v_events, '[]'::jsonb),
    'stats', jsonb_build_object(
      'households', v_households_count,
      'residents', v_residents_count,
      'submissions', v_submissions_count,
      'attendance', v_attendance_count,
      'subscribers', v_subscribers_count
    )
  );
END;
$$;


ALTER FUNCTION public.get_my_posyandu_unit() OWNER TO postgres;

--
-- Name: get_posyandu_monthly_spj(uuid, integer); Type: FUNCTION; Schema: public; Owner: postgres
--

CREATE FUNCTION public.get_posyandu_monthly_spj(p_unit_id uuid, p_month_offset integer DEFAULT 0) RETURNS jsonb
    LANGUAGE plpgsql STABLE SECURITY DEFINER
    SET search_path TO ''
    AS $$
DECLARE
  v_unit record;
  v_start date;
  v_end date;
  v_kader_count int;
  v_submissions_count int;
  v_attendance_count int;
  v_samples jsonb;
BEGIN
  SELECT * INTO v_unit FROM public.posyandu_units WHERE id = p_unit_id;
  IF v_unit.id IS NULL THEN
    RETURN jsonb_build_object('error', 'Posyandu tidak ditemukan');
  END IF;

  v_start := (date_trunc('month', CURRENT_DATE) + (p_month_offset || ' month')::interval)::date;
  v_end := (date_trunc('month', v_start) + interval '1 month - 1 day')::date;

  SELECT count(*) INTO v_kader_count
  FROM public.posyandu_kader_members
  WHERE posyandu_id = v_unit.id AND status = 'active';

  SELECT count(*) INTO v_submissions_count
  FROM public.kader_form_submissions
  WHERE (unit_id = v_unit.id OR unit_id IS NULL)
    AND submitted_at::date >= v_start AND submitted_at::date <= v_end;

  SELECT count(*) INTO v_attendance_count
  FROM public.posyandu_attendance_logs
  WHERE posyandu_id = v_unit.id
    AND attendance_date >= v_start AND attendance_date <= v_end;

  SELECT coalesce(
    jsonb_agg(
      jsonb_build_object(
        'time', l.check_in_at,
        'name', m.full_name,
        'nik', m.nik,
        'relationship', m.relationship,
        'service_categories', l.service_categories
      ) ORDER BY l.check_in_at DESC
    ),
    '[]'::jsonb
  ) INTO v_samples
  FROM (
    SELECT * FROM public.posyandu_attendance_logs
    WHERE posyandu_id = v_unit.id
      AND attendance_date >= v_start AND attendance_date <= v_end
    ORDER BY check_in_at DESC
    LIMIT 25
  ) l
  JOIN public.household_members m ON m.id = l.member_id;

  RETURN jsonb_build_object(
    'unit_name', v_unit.name,
    'rw', v_unit.rw,
    'rt', v_unit.rt,
    'month_label', to_char(v_start, 'FMMonth YYYY'),
    'start_date', v_start,
    'end_date', v_end,
    'active_kaders', v_kader_count,
    'total_submissions', v_submissions_count,
    'total_attendances', v_attendance_count,
    'sample_logs', coalesce(v_samples, '[]'::jsonb)
  );
END;
$$;


ALTER FUNCTION public.get_posyandu_monthly_spj(p_unit_id uuid, p_month_offset integer) OWNER TO postgres;

--
-- Name: grant_kader_by_email(text); Type: FUNCTION; Schema: public; Owner: postgres
--

CREATE FUNCTION public.grant_kader_by_email(p_email text) RETURNS uuid
    LANGUAGE plpgsql SECURITY DEFINER
    SET search_path TO 'public'
    AS $$
DECLARE
  v_actor uuid := auth.uid();
  v_check jsonb;
  v_target uuid;
  v_ref text;
BEGIN
  IF v_actor IS NULL OR NOT EXISTS (
    SELECT 1 FROM public.account_roles ar
    WHERE ar.user_id = v_actor AND ar.role_code = 'admin' AND ar.revoked_at IS NULL
  ) THEN
    RAISE EXCEPTION 'Admin role required' USING ERRCODE = '42501';
  END IF;

  v_check := public.check_citizen_identity_completeness(p_email);
  IF NOT coalesce((v_check->>'found_account')::boolean, false) THEN
    RAISE EXCEPTION 'Akun dengan email % belum terdaftar di warga.darabaru.online.', p_email USING ERRCODE = '22023';
  END IF;

  IF NOT coalesce((v_check->>'is_complete')::boolean, false) THEN
    RAISE EXCEPTION '%', (v_check->>'message') USING ERRCODE = '22023';
  END IF;

  v_target := (v_check->>'user_id')::uuid;
  v_ref := 'KDR' || upper(substr(replace(v_target::text, '-', ''), 1, 5));

  -- Ensure citizen role remains active
  INSERT INTO public.account_roles(user_id, role_code, granted_by)
  VALUES (v_target, 'citizen', v_actor)
  ON CONFLICT (user_id, role_code) DO UPDATE
    SET revoked_at = NULL;

  -- Grant kader role
  INSERT INTO public.account_roles(user_id, role_code, granted_by, referral_code)
  VALUES (v_target, 'kader', v_actor, v_ref)
  ON CONFLICT (user_id, role_code) DO UPDATE
    SET revoked_at = NULL,
        granted_at = now(),
        granted_by = EXCLUDED.granted_by,
        referral_code = COALESCE(public.account_roles.referral_code, EXCLUDED.referral_code);

  INSERT INTO public.audit_events(actor_user_id, action, object_type, object_id)
  VALUES (v_actor, 'role.kader.granted', 'account', v_target);

  RETURN v_target;
END;
$$;


ALTER FUNCTION public.grant_kader_by_email(p_email text) OWNER TO postgres;

--
-- Name: handle_new_user_citizen_role(); Type: FUNCTION; Schema: public; Owner: postgres
--

CREATE FUNCTION public.handle_new_user_citizen_role() RETURNS trigger
    LANGUAGE plpgsql SECURITY DEFINER
    SET search_path TO 'public'
    AS $$
BEGIN
  INSERT INTO public.account_roles (user_id, role_code, granted_at, revoked_at)
  VALUES (NEW.id, 'citizen', now(), NULL)
  ON CONFLICT (user_id, role_code) DO UPDATE
  SET revoked_at = NULL;
  RETURN NEW;
END;
$$;


ALTER FUNCTION public.handle_new_user_citizen_role() OWNER TO postgres;

--
-- Name: invite_household_email(text); Type: FUNCTION; Schema: public; Owner: postgres
--

CREATE FUNCTION public.invite_household_email(p_email text) RETURNS uuid
    LANGUAGE plpgsql SECURITY DEFINER
    SET search_path TO ''
    AS $_$
declare h uuid; rid uuid; mail text:=lower(trim(p_email));
begin
 select id into h from public.households where primary_owner_user_id=auth.uid() and status<>'archived' for update;
 if h is null or private.family_email() is null then raise exception 'Undangan hanya untuk kepala keluarga'; end if;
 if mail is null or length(mail)>254 or mail!~'^[^[:space:]@]+@[^[:space:]@]+[.][^[:space:]@]+$' or mail=private.family_email() then raise exception 'Periksa email tujuan'; end if;
 select id into rid from public.household_requests where household_id=h and email=mail and kind='invite' and status='pending';
 if rid is not null then return rid; end if;
 if (select count(*) from public.household_requests where household_id=h and kind='invite' and created_at>now()-interval '1 day')>=20 then raise exception 'Batas undangan harian tercapai'; end if;
 insert into public.household_requests(household_id,kind,email) values(h,'invite',mail) returning id into rid;
 return rid;
end $_$;


ALTER FUNCTION public.invite_household_email(p_email text) OWNER TO postgres;

--
-- Name: is_admin(); Type: FUNCTION; Schema: public; Owner: postgres
--

CREATE FUNCTION public.is_admin() RETURNS boolean
    LANGUAGE sql STABLE SECURITY DEFINER
    AS $$
  SELECT EXISTS (
    SELECT 1 FROM public.account_roles
    WHERE user_id = auth.uid()
      AND role_code = 'admin'
      AND revoked_at IS NULL
  );
$$;


ALTER FUNCTION public.is_admin() OWNER TO postgres;

--
-- Name: is_kader_or_admin(); Type: FUNCTION; Schema: public; Owner: postgres
--

CREATE FUNCTION public.is_kader_or_admin() RETURNS boolean
    LANGUAGE sql STABLE SECURITY DEFINER
    AS $$
  SELECT EXISTS (
    SELECT 1 FROM public.account_roles
    WHERE user_id = auth.uid()
      AND role_code IN ('kader', 'admin')
      AND revoked_at IS NULL
  );
$$;


ALTER FUNCTION public.is_kader_or_admin() OWNER TO postgres;

--
-- Name: issue_case_qr(uuid); Type: FUNCTION; Schema: public; Owner: postgres
--

CREATE FUNCTION public.issue_case_qr(p_registration_id uuid) RETURNS uuid
    LANGUAGE sql SECURITY DEFINER
    SET search_path TO ''
    AS $$
  select token from public.issue_case_qr_v2(p_registration_id)
$$;


ALTER FUNCTION public.issue_case_qr(p_registration_id uuid) OWNER TO postgres;

--
-- Name: issue_case_qr_v2(uuid); Type: FUNCTION; Schema: public; Owner: postgres
--

CREATE FUNCTION public.issue_case_qr_v2(p_registration_id uuid) RETURNS TABLE(token uuid, expires_at timestamp with time zone)
    LANGUAGE plpgsql SECURITY DEFINER
    SET search_path TO ''
    AS $$
declare area text; issued timestamptz; expiry timestamptz; ledger bigint;
begin
  select r.area_code into area from public.registration_cases r
    where r.id=p_registration_id and r.owner_user_id=auth.uid() and r.status='assigned'
      and r.identity_confirmed_at is null
      and exists(select from public.kader_tasks t where t.registration_id=r.id and t.status='assigned')
    for update of r;
  if not found then raise exception 'Assigned case required' using errcode='42501'; end if;
  issued:=clock_timestamp(); expiry:=issued+interval '10 minutes';
  update public.qr_issues i set replaced_at=issued where i.id in (
    select q.issue_id from public.case_qr_tokens q where q.registration_id=p_registration_id
      and q.consumed_at is null and q.expires_at>issued);
  delete from public.case_qr_tokens q where q.registration_id=p_registration_id;
  insert into public.qr_issues(purpose,registration_id,area_code,issued_at,expires_at)
    values('identity_verify',p_registration_id,area,issued,expiry) returning id into ledger;
  return query insert into public.case_qr_tokens as q(registration_id,issued_by,expires_at,issue_id)
    values(p_registration_id,auth.uid(),expiry,ledger) returning q.token,q.expires_at;
end $$;


ALTER FUNCTION public.issue_case_qr_v2(p_registration_id uuid) OWNER TO postgres;

--
-- Name: join_household_by_code(text); Type: FUNCTION; Schema: public; Owner: postgres
--

CREATE FUNCTION public.join_household_by_code(p_code text) RETURNS jsonb
    LANGUAGE plpgsql SECURITY DEFINER
    SET search_path TO ''
    AS $$
declare h uuid; mail text:=private.family_email();
begin
 if mail is null or private.has_home(auth.uid()) then raise exception 'Akun belum memenuhi syarat untuk bergabung'; end if;
 select id into h from public.households where household_code=upper(trim(p_code)) and status<>'archived';
 if h is null then raise exception 'Kode rumah tidak ditemukan'; end if;
 insert into public.household_requests(household_id,kind,email,applicant) values(h,'code',mail,auth.uid()) on conflict do nothing;
 return jsonb_build_object('status','pending');
end $$;


ALTER FUNCTION public.join_household_by_code(p_code text) OWNER TO postgres;

--
-- Name: kader_area_summary(); Type: FUNCTION; Schema: public; Owner: postgres
--

CREATE FUNCTION public.kader_area_summary() RETURNS TABLE(level text, area text, unit_count bigint, active_members bigint, unique_accounts bigint, unlinked bigint, field_unconfirmed bigint)
    LANGUAGE sql STABLE SECURITY DEFINER
    SET search_path TO ''
    AS $$
 with allowed as (
 select u.*,v.name village_name,d.name district_name,c.name city_name
 from public.posyandu_units u left join public.service_areas v on v.code=u.village_code
 left join public.service_areas d on d.code=v.parent_code left join public.service_areas c on c.code=d.parent_code
 where public.form_admin() or exists(select from public.kader_dashboard_scopes s where s.viewer_id=auth.uid() and s.area_code in(v.code,d.code,c.code))
 or exists(select from public.unit_form_mandates m where m.unit_id=u.id and m.officer_id=auth.uid() and m.enabled)
 ), base as (
 select a.id unit,m.id member,m.user_id,cl.field_code,
 coalesce(a.city_name,'Wilayah belum dipadankan') city,coalesce(a.district_name,a.district) district,coalesce(a.village_name,a.subdistrict) village,a.rw
 from allowed a left join public.posyandu_kader_members m on m.posyandu_id=a.id and m.status='active'
 left join public.kader_classifications cl on cl.member_id=m.id and cl.type_code='posyandu' and current_date <@ daterange(cl.effective_from,cl.effective_until,'[]')
 )
 select g.kind,g.label,count(distinct unit),count(distinct member),count(distinct user_id),
 count(distinct member) filter(where user_id is null),count(distinct member) filter(where field_code is null)
 from base cross join lateral (values ('Kota',city),('Kecamatan',city||' / '||district),
 ('Kelurahan',city||' / '||district||' / '||village),('RW',city||' / '||district||' / '||village||' / RW '||rw)) g(kind,label)
 group by g.kind,g.label order by g.kind,g.label
$$;


ALTER FUNCTION public.kader_area_summary() OWNER TO postgres;

--
-- Name: kader_classification_options(); Type: FUNCTION; Schema: public; Owner: postgres
--

CREATE FUNCTION public.kader_classification_options() RETURNS jsonb
    LANGUAGE sql STABLE SECURITY DEFINER
    SET search_path TO ''
    AS $$
 select jsonb_build_object('fields',(select jsonb_agg(jsonb_build_object('code',code,'name',name) order by name) from public.posyandu_service_fields),
 'members',coalesce((select jsonb_agg(jsonb_build_object('id',m.id,'name',m.full_name,'unit',u.name,'field',sf.name) order by u.name,m.full_name)
 from public.my_form_units() u join public.posyandu_kader_members m on m.posyandu_id=u.id and m.status='active'
 left join public.kader_classifications cl on cl.member_id=m.id and cl.type_code='posyandu' and current_date <@ daterange(cl.effective_from,cl.effective_until,'[]')
 left join public.posyandu_service_fields sf on sf.code=cl.field_code where u.can_manage),'[]'::jsonb))
$$;


ALTER FUNCTION public.kader_classification_options() OWNER TO postgres;

--
-- Name: list_account_candidates(); Type: FUNCTION; Schema: public; Owner: postgres
--

CREATE FUNCTION public.list_account_candidates() RETURNS TABLE(user_id uuid, email text, display_name text, intent text, is_kader boolean, is_identity_complete boolean, phone text, address text, nik text, created_at timestamp with time zone)
    LANGUAGE sql STABLE SECURITY DEFINER
    SET search_path TO 'public'
    AS $$
  SELECT
    u.id AS user_id,
    u.email,
    coalesce(
      nullif(btrim(h.head_name), ''),
      nullif(btrim(r.full_name), ''),
      nullif(btrim(u.raw_user_meta_data->>'display_name'), ''),
      u.email
    ) AS display_name,
    'warga'::text AS intent,
    EXISTS (
      SELECT 1 FROM public.account_roles ar
      WHERE ar.user_id = u.id AND ar.role_code = 'kader' AND ar.revoked_at IS NULL
    ) AS is_kader,
    (
      (r.id IS NOT NULL OR h.id IS NOT NULL)
      AND coalesce(nullif(btrim(h.head_name), ''), nullif(btrim(r.full_name), ''), nullif(btrim(u.raw_user_meta_data->>'display_name'), '')) IS NOT NULL
      AND coalesce(nullif(btrim(h.contact_phone), ''), nullif(btrim(r.contact_phone), ''), nullif(btrim(u.raw_user_meta_data->>'phone_number'), '')) IS NOT NULL
      AND coalesce(nullif(btrim(h.address_street), ''), nullif(btrim(r.visit_address), '')) IS NOT NULL
    ) AS is_identity_complete,
    coalesce(
      nullif(btrim(h.contact_phone), ''),
      nullif(btrim(r.contact_phone), ''),
      nullif(btrim(u.raw_user_meta_data->>'phone_number'), ''),
      ''
    ) AS phone,
    coalesce(
      nullif(btrim(h.address_street), ''),
      nullif(btrim(r.visit_address), ''),
      ''
    ) AS address,
    ''::text AS nik,
    u.created_at
  FROM auth.users u
  JOIN public.account_roles me ON me.user_id = auth.uid()
    AND me.role_code = 'admin' AND me.revoked_at IS NULL
  LEFT JOIN LATERAL (
    SELECT rc.* FROM public.registration_cases rc
    WHERE rc.owner_user_id = u.id
    ORDER BY (rc.person_type = 'adult') DESC, rc.created_at DESC
    LIMIT 1
  ) r ON true
  LEFT JOIN LATERAL (
    SELECT hh.* FROM public.households hh
    WHERE hh.primary_owner_user_id = u.id
    ORDER BY hh.created_at DESC
    LIMIT 1
  ) h ON true
  WHERE auth.jwt()->>'aal' = 'aal2' AND exists(select from public.account_roles a where a.user_id=auth.uid() and a.role_code='admin' and a.revoked_at is null)
    AND u.email_confirmed_at IS NOT NULL
    AND u.id <> auth.uid()
  ORDER BY u.created_at DESC
  LIMIT 200;
$$;


ALTER FUNCTION public.list_account_candidates() OWNER TO postgres;

--
-- Name: list_case_edits(uuid); Type: FUNCTION; Schema: public; Owner: postgres
--

CREATE FUNCTION public.list_case_edits(p_registration_id uuid) RETURNS TABLE(edited_at timestamp with time zone, actor_user_id uuid, before_values jsonb, after_values jsonb)
    LANGUAGE sql STABLE SECURITY DEFINER
    SET search_path TO ''
    AS $$
  select e.edited_at,e.actor_user_id,e.before_values,e.after_values
  from public.case_edit_events e join public.account_roles ar
    on ar.user_id=auth.uid() and ar.role_code='admin' and ar.revoked_at is null
  where e.registration_id=p_registration_id and auth.jwt()->>'aal'='aal2'
  order by e.edited_at desc;
$$;


ALTER FUNCTION public.list_case_edits(p_registration_id uuid) OWNER TO postgres;

--
-- Name: list_kader_deactivation_requests(); Type: FUNCTION; Schema: public; Owner: postgres
--

CREATE FUNCTION public.list_kader_deactivation_requests() RETURNS jsonb
    LANGUAGE plpgsql SECURITY DEFINER
    SET search_path TO 'public'
    AS $$
DECLARE
  v_uid uuid := auth.uid();
  v_rows jsonb;
BEGIN
  IF v_uid IS NULL OR NOT EXISTS (
    SELECT 1 FROM public.account_roles
    WHERE user_id = v_uid AND role_code = 'admin' AND revoked_at IS NULL
  ) THEN
    RETURN '[]'::jsonb;
  END IF;

  SELECT coalesce(jsonb_agg(
    jsonb_build_object(
      'member_id', m.id,
      'posyandu_id', m.posyandu_id,
      'posyandu_name', p.name,
      'posyandu_rw', p.rw,
      'user_id', m.user_id,
      'full_name', m.full_name,
      'email', m.email,
      'phone', m.phone,
      'role', m.role,
      'status', m.status,
      'deactivation_reason', m.deactivation_reason,
      'deactivation_requested_at', m.deactivation_requested_at,
      'requester_name', coalesce(req_u.raw_user_meta_data->>'display_name', req_u.email, p.leader_name),
      'referral_code', ar.referral_code,
      'referred_warga_count', (
        SELECT count(*) FROM public.registration_cases rc
        WHERE ar.referral_code IS NOT NULL AND upper(btrim(rc.referral_code)) = upper(btrim(ar.referral_code))
      ),
      'completed_tasks_count', (
        SELECT count(*) FROM public.kader_tasks kt
        WHERE kt.kader_user_id = m.user_id AND kt.status = 'completed'
      )
    ) ORDER BY m.deactivation_requested_at DESC NULLS LAST
  ), '[]'::jsonb)
  INTO v_rows
  FROM public.posyandu_kader_members m
  JOIN public.posyandu_units p ON p.id = m.posyandu_id
  LEFT JOIN auth.users req_u ON req_u.id = m.deactivation_requested_by
  LEFT JOIN public.account_roles ar ON ar.user_id = m.user_id AND ar.role_code = 'kader'
  WHERE m.status = 'pending_deactivation';

  RETURN v_rows;
END;
$$;


ALTER FUNCTION public.list_kader_deactivation_requests() OWNER TO postgres;

--
-- Name: list_kader_directory(); Type: FUNCTION; Schema: public; Owner: postgres
--

CREATE FUNCTION public.list_kader_directory() RETURNS TABLE(user_id uuid, display_name text)
    LANGUAGE sql STABLE SECURITY DEFINER
    SET search_path TO ''
    AS $$
  select u.id, coalesce(nullif(u.raw_user_meta_data->>'display_name', ''), u.email)
  from auth.users u join public.account_roles ar on ar.user_id = u.id
  where (select auth.uid()) is not null and auth.jwt()->>'aal' = 'aal2' and ar.role_code = 'kader'
    and ar.revoked_at is null and exists (
      select 1 from public.account_roles me where me.user_id = (select auth.uid())
        and me.role_code = 'admin' and me.revoked_at is null
    ) order by 2;
$$;


ALTER FUNCTION public.list_kader_directory() OWNER TO postgres;

--
-- Name: list_kader_tasks(); Type: FUNCTION; Schema: public; Owner: postgres
--

CREATE FUNCTION public.list_kader_tasks() RETURNS TABLE(id uuid, registration_id uuid, kader_user_id uuid, kind text, due_on date, status text, full_name text, person_type text, guardian_name text, contact_phone text, visit_address text, area_code text, outcome text, followup text, note text)
    LANGUAGE sql STABLE SECURITY DEFINER
    SET search_path TO ''
    AS $$
  with me as (
    select exists(select 1 from public.account_roles ar
      where ar.user_id=auth.uid() and ar.role_code='admin' and ar.revoked_at is null) as is_admin,
    exists(select 1 from public.account_roles ar
      where ar.user_id=auth.uid() and ar.role_code='kader' and ar.revoked_at is null) as is_kader
  )
  select t.id,t.registration_id,t.kader_user_id,t.kind,t.due_on,t.status,
    case when me.is_admin then r.full_name else null end,
    case when me.is_admin then r.person_type else null end,
    case when me.is_admin then r.guardian_name else null end,
    case when me.is_admin then r.contact_phone else null end,
    case when me.is_admin then r.visit_address else null end,
    r.area_code,
    case when me.is_admin then f.outcome else null end,
    case when me.is_admin then f.followup else null end,
    case when me.is_admin then f.note else null end
  from public.kader_tasks t join public.registration_cases r on r.id=t.registration_id
  left join public.field_reports f on f.task_id=t.id cross join me
  where auth.uid() is not null and auth.jwt()->>'aal'='aal2'
    and (me.is_admin or (me.is_kader and t.kader_user_id=auth.uid()))
  order by t.due_on,t.assigned_at;
$$;


ALTER FUNCTION public.list_kader_tasks() OWNER TO postgres;

--
-- Name: list_posyandu_units_admin(); Type: FUNCTION; Schema: public; Owner: postgres
--

CREATE FUNCTION public.list_posyandu_units_admin() RETURNS jsonb
    LANGUAGE plpgsql SECURITY DEFINER
    SET search_path TO 'public'
    AS $$
DECLARE
  v_list jsonb;
BEGIN
  IF NOT EXISTS (
    SELECT 1 FROM public.account_roles WHERE user_id = auth.uid() AND role_code = 'admin' AND revoked_at IS NULL
  ) THEN
    RAISE EXCEPTION 'Akses ditolak: Hanya Admin/Dewan DaraBaru yang dapat mengakses rekapitulasi Posyandu.';
  END IF;

  SELECT jsonb_agg(
    jsonb_build_object(
      'id', p.id,
      'name', p.name,
      'code', p.code,
      'strata', p.strata,
      'district', p.district,
      'subdistrict', p.subdistrict,
      'rw', p.rw,
      'rt', p.rt,
      'address', p.address,
      'latitude', coalesce(p.latitude, -6.185265),
      'longitude', coalesce(p.longitude, 106.678120),
      'google_maps_url', coalesce(p.google_maps_url, 'https://maps.google.com/?q=' || coalesce(p.latitude, -6.185265) || ',' || coalesce(p.longitude, 106.678120)),
      'bank_name', p.bank_name,
      'bank_account_number', p.bank_account_number,
      'bank_account_holder', p.bank_account_holder,
      'leader_user_id', p.leader_user_id,
      'leader_name', p.leader_name,
      'leader_phone', p.leader_phone,
      'leader_email', p.leader_email,
      'status', p.status,
      'verified_at', p.verified_at,
      'operational_schedule', p.operational_schedule,
      'kader_count', (SELECT count(*) FROM public.posyandu_kader_members k WHERE k.posyandu_id = p.id),
      'household_count', (SELECT count(*) FROM public.households h WHERE h.posyandu_id = p.id),
      'created_at', p.created_at
    ) ORDER BY p.created_at DESC
  ) INTO v_list
  FROM public.posyandu_units p;

  RETURN coalesce(v_list, '[]'::jsonb);
END;
$$;


ALTER FUNCTION public.list_posyandu_units_admin() OWNER TO postgres;

SET default_tablespace = '';

SET default_table_access_method = heap;

--
-- Name: registration_cases; Type: TABLE; Schema: public; Owner: postgres
--

CREATE TABLE public.registration_cases (
    id uuid DEFAULT gen_random_uuid() NOT NULL,
    owner_user_id uuid NOT NULL,
    full_name text NOT NULL,
    person_type text NOT NULL,
    guardian_name text,
    contact_phone text NOT NULL,
    visit_address text NOT NULL,
    area_code text NOT NULL,
    status text DEFAULT 'pending'::text NOT NULL,
    notice_version text NOT NULL,
    notice_accepted_at timestamp with time zone NOT NULL,
    decision_note text,
    reviewed_by uuid,
    reviewed_at timestamp with time zone,
    created_at timestamp with time zone DEFAULT now() NOT NULL,
    updated_at timestamp with time zone DEFAULT now() NOT NULL,
    closed_at timestamp with time zone,
    retention_due_at timestamp with time zone,
    identity_confirmed_at timestamp with time zone,
    identity_confirmed_by uuid,
    identity_photo_id uuid,
    photo_consent_at timestamp with time zone,
    ktp_checked_at timestamp with time zone,
    referral_code text,
    referred_by_kader_id uuid,
    CONSTRAINT registration_cases_check CHECK ((((person_type = 'child'::text) AND ((char_length(btrim(COALESCE(guardian_name, ''::text))) >= 2) AND (char_length(btrim(COALESCE(guardian_name, ''::text))) <= 120))) OR ((person_type = 'adult'::text) AND (guardian_name IS NULL)))),
    CONSTRAINT registration_cases_contact_phone_check CHECK ((contact_phone ~ '^\+[1-9][0-9]{7,14}$'::text)),
    CONSTRAINT registration_cases_full_name_check CHECK (((char_length(btrim(full_name)) >= 2) AND (char_length(btrim(full_name)) <= 120))),
    CONSTRAINT registration_cases_person_type_check CHECK ((person_type = ANY (ARRAY['adult'::text, 'child'::text]))),
    CONSTRAINT registration_cases_status_check CHECK ((status = ANY (ARRAY['pending'::text, 'assigned'::text, 'needs_correction'::text, 'verified'::text]))),
    CONSTRAINT registration_cases_visit_address_check CHECK (((char_length(btrim(visit_address)) >= 10) AND (char_length(btrim(visit_address)) <= 500)))
);


ALTER TABLE public.registration_cases OWNER TO postgres;

--
-- Name: list_registrations(); Type: FUNCTION; Schema: public; Owner: postgres
--

CREATE FUNCTION public.list_registrations() RETURNS SETOF public.registration_cases
    LANGUAGE sql STABLE SECURITY DEFINER
    SET search_path TO ''
    AS $$
  select r.* from public.registration_cases r
  where (select auth.uid()) is not null and
    (r.owner_user_id = (select auth.uid()) or exists (
      select 1 from public.account_roles ar where ar.user_id = (select auth.uid())
        and ar.role_code = 'admin' and ar.revoked_at is null
        and auth.jwt()->>'aal' = 'aal2'
    ))
  order by r.created_at desc;
$$;


ALTER FUNCTION public.list_registrations() OWNER TO postgres;

--
-- Name: my_form_input(uuid); Type: FUNCTION; Schema: public; Owner: postgres
--

CREATE FUNCTION public.my_form_input(p_unit uuid) RETURNS boolean
    LANGUAGE sql STABLE SECURITY DEFINER
    SET search_path TO ''
    AS $$
  select public.form_admin() or exists (
    select from public.posyandu_kader_members m where m.posyandu_id=p_unit and m.status='active'
      and (m.user_id=auth.uid() or (m.user_id is null and lower(m.email)=lower(nullif(auth.jwt()->>'email',''))))
  ) or exists (
    select from public.posyandu_units u where u.id=p_unit and
      (u.leader_user_id=auth.uid() or (u.leader_user_id is null and lower(u.leader_email)=lower(nullif(auth.jwt()->>'email',''))))
  )
$$;


ALTER FUNCTION public.my_form_input(p_unit uuid) OWNER TO postgres;

--
-- Name: my_form_units(); Type: FUNCTION; Schema: public; Owner: postgres
--

CREATE FUNCTION public.my_form_units() RETURNS TABLE(id uuid, name text, can_manage boolean)
    LANGUAGE sql STABLE SECURITY DEFINER
    SET search_path TO ''
    AS $$
 select u.id,u.name,public.form_admin() or coalesce(d.enabled,false)
   or u.leader_user_id=auth.uid() or (u.leader_user_id is null and lower(u.leader_email)=lower(nullif(auth.jwt()->>'email','')))
   or exists(select from public.posyandu_kader_members m where m.posyandu_id=u.id and m.role='ketua'
     and m.status='active' and (m.user_id=auth.uid() or (m.user_id is null and lower(m.email)=lower(nullif(auth.jwt()->>'email','')))))
 from public.posyandu_units u left join public.unit_form_mandates d on d.unit_id=u.id and d.officer_id=auth.uid()
 where public.my_form_input(u.id) or coalesce(d.enabled,false) order by u.name,u.id
$$;


ALTER FUNCTION public.my_form_units() OWNER TO postgres;

--
-- Name: my_kader_profile(); Type: FUNCTION; Schema: public; Owner: postgres
--

CREATE FUNCTION public.my_kader_profile() RETURNS jsonb
    LANGUAGE plpgsql STABLE SECURITY DEFINER
    SET search_path TO ''
    AS $$
DECLARE
  v_actor uuid := auth.uid();
  v_ref text;
  v_role record;
BEGIN
  IF v_actor IS NULL THEN
    RETURN jsonb_build_object('is_kader', false, 'reason', 'unauthenticated');
  END IF;

  SELECT referral_code INTO v_ref
  FROM public.account_roles r
  WHERE r.user_id = v_actor AND r.role_code = 'kader' AND r.revoked_at IS NULL
  LIMIT 1;

  IF v_ref IS NULL AND EXISTS (
    SELECT 1 FROM public.account_roles r2 WHERE r2.user_id = v_actor AND r2.role_code = 'kader' AND r2.revoked_at IS NULL
  ) THEN
    v_ref := 'KADER-' || substring(v_actor::text, 1, 6);
  END IF;

  RETURN jsonb_build_object(
    'is_kader', v_ref IS NOT NULL,
    'referral_code', v_ref
  );
END;
$$;


ALTER FUNCTION public.my_kader_profile() OWNER TO postgres;

--
-- Name: my_roles(); Type: FUNCTION; Schema: public; Owner: postgres
--

CREATE FUNCTION public.my_roles() RETURNS TABLE(role_code text)
    LANGUAGE sql STABLE SECURITY DEFINER
    SET search_path TO 'public'
    AS $$
  SELECT DISTINCT r.role_code
  FROM (
    SELECT 'citizen'::text AS role_code
    WHERE auth.uid() IS NOT NULL
    UNION ALL
    SELECT ar.role_code
    FROM public.account_roles ar
    WHERE ar.user_id = auth.uid() AND ar.revoked_at IS NULL
    UNION ALL
    SELECT 'kader'::text AS role_code
    FROM public.posyandu_kader_members m
    WHERE m.user_id = auth.uid() AND m.status = 'active'
    UNION ALL
    SELECT 'kader'::text AS role_code
    FROM public.posyandu_units u
    WHERE u.leader_user_id = auth.uid() AND u.status = 'verified'
  ) r;
$$;


ALTER FUNCTION public.my_roles() OWNER TO postgres;

--
-- Name: my_weighing_members(uuid); Type: FUNCTION; Schema: public; Owner: postgres
--

CREATE FUNCTION public.my_weighing_members(p_unit uuid) RETURNS TABLE(id uuid, full_name text, birth_date date, gender text, head_name text, rt text, rw text)
    LANGUAGE sql STABLE SECURITY DEFINER
    SET search_path TO ''
    AS $$
 select m.id,m.full_name,m.birth_date,m.gender,h.head_name,h.rt,h.rw
 from public.household_members m join public.households h on h.id=m.household_id
 where auth.uid() is not null and public.my_form_input(p_unit) and h.posyandu_id=p_unit
 and m.birth_date<=current_date and m.birth_date>current_date-interval '5 years'
 order by m.full_name,m.id
$$;


ALTER FUNCTION public.my_weighing_members(p_unit uuid) OWNER TO postgres;

--
-- Name: open_identity_review(uuid, text); Type: FUNCTION; Schema: public; Owner: postgres
--

CREATE FUNCTION public.open_identity_review(p_user uuid, p_reason text) RETURNS jsonb
    LANGUAGE plpgsql SECURITY DEFINER
    SET search_path TO ''
    AS $$
declare result jsonb;
begin
 if auth.jwt()->>'aal' is distinct from 'aal2' or not exists(select from private.identity_readers where user_id=auth.uid()) then
 raise exception 'Pemeriksa berwenang diperlukan' using errcode='42501'; end if;
 if length(trim(p_reason))<10 or p_reason is null then raise exception 'Alasan pemeriksaan diperlukan'; end if;
 select extensions.pgp_sym_decrypt(p.payload,k.secret)::jsonb into result from private.identity_profiles p cross join private.identity_key k where p.user_id=p_user;
 insert into private.identity_access_log(actor,subject,reason) values(auth.uid(),p_user,trim(p_reason));
 return result;
end $$;


ALTER FUNCTION public.open_identity_review(p_user uuid, p_reason text) OWNER TO postgres;

--
-- Name: preview_case_qr(uuid); Type: FUNCTION; Schema: public; Owner: postgres
--

CREATE FUNCTION public.preview_case_qr(p_token uuid) RETURNS TABLE(task_id uuid, registration_id uuid, full_name text, person_type text, guardian_name text, contact_phone text, visit_address text, area_code text, referral_code text)
    LANGUAGE sql STABLE SECURITY DEFINER
    SET search_path TO ''
    AS $$
 select t.id,r.id,r.full_name,r.person_type,r.guardian_name,r.contact_phone,r.visit_address,r.area_code,r.referral_code
 from public.case_qr_tokens q join public.registration_cases r on r.id=q.registration_id
 join public.kader_tasks t on t.registration_id=r.id and t.status='assigned' and t.kader_user_id=auth.uid()
 where q.token=p_token and q.expires_at>statement_timestamp() and q.consumed_at is null
 and q.issued_by=r.owner_user_id and r.status='assigned' and r.identity_confirmed_at is null
 and r.owner_user_id<>auth.uid()
 and exists(select from public.account_roles a where a.user_id=auth.uid() and a.role_code in ('admin','kader') and a.revoked_at is null)
 and not exists(select from public.households h where
    (h.primary_owner_user_id=auth.uid() or exists(select from public.household_accounts a where a.household_id=h.id and a.user_id=auth.uid()) or exists(select from public.household_members m where m.household_id=h.id and m.user_id=auth.uid()))
    and (h.primary_owner_user_id=r.owner_user_id or exists(select from public.household_accounts a where a.household_id=h.id and a.user_id=r.owner_user_id) or exists(select from public.household_members m where m.household_id=h.id and m.user_id=r.owner_user_id)))
$$;


ALTER FUNCTION public.preview_case_qr(p_token uuid) OWNER TO postgres;

--
-- Name: reassign_kader_task(uuid, uuid, date); Type: FUNCTION; Schema: public; Owner: postgres
--

CREATE FUNCTION public.reassign_kader_task(p_task_id uuid, p_kader_user_id uuid, p_due_on date) RETURNS void
    LANGUAGE plpgsql SECURITY DEFINER
    SET search_path TO ''
    AS $$
declare v_actor uuid := auth.uid(); v_registration_id uuid;
begin
  if coalesce(auth.jwt()->>'aal', '') <> 'aal2'
  then raise exception 'Two-step verification required' using errcode = '42501'; end if;
  if v_actor is null or not exists (select 1 from public.account_roles ar where ar.user_id = v_actor
    and ar.role_code = 'admin' and ar.revoked_at is null)
  then raise exception 'Admin role required' using errcode = '42501'; end if;
  if p_due_on is null or p_due_on < current_date or not exists (
    select 1 from public.account_roles ar where ar.user_id = p_kader_user_id
      and ar.role_code = 'kader' and ar.revoked_at is null
  ) then raise exception 'Invalid reassignment' using errcode = '22023'; end if;
  select t.registration_id into v_registration_id from public.kader_tasks t
    where t.id = p_task_id and t.status = 'assigned' for update;
  if v_registration_id is null then raise exception 'Open task unavailable' using errcode = '22023'; end if;
  update public.kader_tasks set kader_user_id = p_kader_user_id, assigned_by = v_actor,
    due_on = p_due_on, assigned_at = now() where id = p_task_id;
  insert into public.audit_events(actor_user_id, action, object_type, object_id)
  values (v_actor, 'task.reassigned', 'registration', v_registration_id);
end;
$$;


ALTER FUNCTION public.reassign_kader_task(p_task_id uuid, p_kader_user_id uuid, p_due_on date) OWNER TO postgres;

--
-- Name: record_posyandu_field(uuid, text, date, text); Type: FUNCTION; Schema: public; Owner: postgres
--

CREATE FUNCTION public.record_posyandu_field(p_member uuid, p_field text, p_start date, p_reference text) RETURNS void
    LANGUAGE plpgsql SECURITY DEFINER
    SET search_path TO ''
    AS $$
declare unit uuid; previous public.kader_classifications%rowtype;
begin
 select posyandu_id into unit from public.posyandu_kader_members where id=p_member and status='active' for update;
 if not exists(select from public.my_form_units() u where u.id=unit and u.can_manage) then raise exception 'Tidak berwenang';end if;
 if p_start>current_date then raise exception 'Tanggal belum berlaku';end if;
 select * into previous from public.kader_classifications where member_id=p_member and type_code='posyandu' and effective_until is null for update;
 if found then
   if p_start<=previous.effective_from then raise exception 'Tanggal harus sesudah penetapan sebelumnya';end if;
   update public.kader_classifications set effective_until=p_start-1 where id=previous.id;
 end if;
 insert into public.kader_classifications(member_id,type_code,field_code,effective_from,decision_reference,recorded_by)
 values(p_member,'posyandu',p_field,p_start,trim(p_reference),auth.uid());
end $$;


ALTER FUNCTION public.record_posyandu_field(p_member uuid, p_field text, p_start date, p_reference text) OWNER TO postgres;

--
-- Name: reject_case_identity(uuid, text); Type: FUNCTION; Schema: public; Owner: postgres
--

CREATE FUNCTION public.reject_case_identity(p_token uuid, p_reason text) RETURNS uuid
    LANGUAGE plpgsql SECURITY DEFINER
    SET search_path TO ''
    AS $$
declare task uuid;
begin
  task:=private.lock_assigned_case_qr(p_token);
  return private.qr_legacy_reject_case_identity(p_token,p_reason);
end $$;


ALTER FUNCTION public.reject_case_identity(p_token uuid, p_reason text) OWNER TO postgres;

--
-- Name: request_kader_deactivation(uuid, text); Type: FUNCTION; Schema: public; Owner: postgres
--

CREATE FUNCTION public.request_kader_deactivation(p_member_id uuid, p_reason text) RETURNS jsonb
    LANGUAGE plpgsql SECURITY DEFINER
    SET search_path TO 'public'
    AS $$
DECLARE
  v_uid uuid := auth.uid();
  v_member record;
  v_is_authorized boolean := false;
BEGIN
  IF v_uid IS NULL THEN
    RAISE EXCEPTION 'Akses ditolak: Silakan masuk terlebih dahulu.';
  END IF;

  IF length(coalesce(btrim(p_reason), '')) < 5 THEN
    RAISE EXCEPTION 'Wajib mengisi alasan penonaktifan kader (minimal 5 karakter) untuk diverifikasi oleh Tim Staff DaraBaru.';
  END IF;

  SELECT * INTO v_member
  FROM public.posyandu_kader_members
  WHERE id = p_member_id;

  IF NOT FOUND THEN
    RAISE EXCEPTION 'Data anggota kader tidak ditemukan.';
  END IF;

  IF v_member.role = 'ketua' THEN
    RAISE EXCEPTION 'Ketua Posyandu tidak dapat dinonaktifkan melalui menu ini. Hubungi Staff/Admin DaraBaru.';
  END IF;

  SELECT (
    EXISTS (SELECT 1 FROM public.posyandu_units WHERE id = v_member.posyandu_id AND leader_user_id = v_uid)
    OR EXISTS (SELECT 1 FROM public.posyandu_kader_members WHERE posyandu_id = v_member.posyandu_id AND user_id = v_uid AND role = 'ketua' AND status = 'active')
    OR EXISTS (SELECT 1 FROM public.account_roles WHERE user_id = v_uid AND role_code = 'admin' AND revoked_at IS NULL)
  ) INTO v_is_authorized;

  IF NOT v_is_authorized THEN
    RAISE EXCEPTION 'Hanya Ketua Posyandu atau Admin DaraBaru yang dapat mengajukan penonaktifan kader.';
  END IF;

  UPDATE public.posyandu_kader_members
  SET status = 'pending_deactivation',
      deactivation_reason = btrim(p_reason),
      deactivation_requested_at = now(),
      deactivation_requested_by = v_uid,
      updated_at = now()
  WHERE id = p_member_id;

  RETURN jsonb_build_object(
    'success', true,
    'status', 'pending_deactivation',
    'message', 'Pengajuan penonaktifan kader beserta alasannya telah dikirim ke Staff DaraBaru untuk diverifikasi.'
  );
END;
$$;


ALTER FUNCTION public.request_kader_deactivation(p_member_id uuid, p_reason text) OWNER TO postgres;

--
-- Name: resolve_posyandu_village(); Type: FUNCTION; Schema: public; Owner: postgres
--

CREATE FUNCTION public.resolve_posyandu_village() RETURNS trigger
    LANGUAGE plpgsql SECURITY DEFINER
    SET search_path TO ''
    AS $$
begin
 select case when count(*)=1 then min(v.code) end into new.village_code
 from public.service_areas v join public.service_areas d on d.code=v.parent_code and d.kind='district'
 join public.service_areas c on c.code=d.parent_code and c.kind='city'
 where v.kind='village' and lower(trim(v.name))=lower(trim(new.subdistrict))
 and lower(trim(d.name))=lower(trim(new.district)) and lower(trim(c.name))=lower(trim(new.city));
 return new;
end $$;


ALTER FUNCTION public.resolve_posyandu_village() OWNER TO postgres;

--
-- Name: review_kader_deactivation(uuid, text, text); Type: FUNCTION; Schema: public; Owner: postgres
--

CREATE FUNCTION public.review_kader_deactivation(p_member_id uuid, p_decision text, p_note text DEFAULT NULL::text) RETURNS jsonb
    LANGUAGE plpgsql SECURITY DEFINER
    SET search_path TO 'public'
    AS $$
DECLARE
  v_uid uuid := auth.uid();
  v_member record;
  v_leader_uid uuid;
  v_handed_over_tasks int := 0;
BEGIN
  IF v_uid IS NULL OR NOT EXISTS (
    SELECT 1 FROM public.account_roles
    WHERE user_id = v_uid AND role_code = 'admin' AND revoked_at IS NULL
  ) THEN
    RAISE EXCEPTION 'Hanya Staff/Admin DaraBaru yang berwenang memutuskan penonaktifan kader.';
  END IF;

  SELECT * INTO v_member
  FROM public.posyandu_kader_members
  WHERE id = p_member_id;

  IF NOT FOUND THEN
    RAISE EXCEPTION 'Data kader tidak ditemukan.';
  END IF;

  IF p_decision = 'approve' THEN
    UPDATE public.posyandu_kader_members
    SET status = 'inactive',
        deactivation_reviewed_at = now(),
        deactivation_reviewed_by = v_uid,
        deactivation_review_note = btrim(p_note),
        updated_at = now()
    WHERE id = p_member_id;

    -- Find Ketua Posyandu user_id to receive handover of active citizen tasks
    SELECT coalesce(
      p.leader_user_id,
      (SELECT m.user_id FROM public.posyandu_kader_members m
       WHERE m.posyandu_id = v_member.posyandu_id AND m.role = 'ketua' AND m.status = 'active' AND m.user_id IS NOT NULL
       LIMIT 1),
      v_uid
    )
    INTO v_leader_uid
    FROM public.posyandu_units p
    WHERE p.id = v_member.posyandu_id;

    -- Handover open citizen visit tasks from deactivated kader to Ketua Posyandu
    IF v_member.user_id IS NOT NULL AND v_leader_uid IS NOT NULL THEN
      UPDATE public.kader_tasks
      SET kader_user_id = v_leader_uid,
          assigned_by = v_uid,
          note = coalesce(note || ' | ', '') || 'Dialihkan otomatis ke Ketua Posyandu karena kader sebelumnya dinonaktifkan.'
      WHERE kader_user_id = v_member.user_id
        AND status = 'assigned';
      GET DIAGNOSTICS v_handed_over_tasks = ROW_COUNT;
    END IF;

    -- Safe-Revoke kader role while keeping citizen role intact
    IF v_member.user_id IS NOT NULL THEN
      INSERT INTO public.account_roles (user_id, role_code, granted_by)
      VALUES (v_member.user_id, 'citizen', v_uid)
      ON CONFLICT (user_id, role_code) DO UPDATE SET revoked_at = NULL;

      IF NOT EXISTS (
        SELECT 1 FROM public.posyandu_kader_members
        WHERE user_id = v_member.user_id AND status = 'active' AND id <> p_member_id
      ) AND NOT EXISTS (
        SELECT 1 FROM public.account_roles
        WHERE user_id = v_member.user_id AND role_code = 'admin' AND revoked_at IS NULL
      ) THEN
        UPDATE public.account_roles
        SET revoked_at = now()
        WHERE user_id = v_member.user_id AND role_code = 'kader' AND revoked_at IS NULL;
      END IF;
    END IF;

    RETURN jsonb_build_object(
      'success', true,
      'decision', 'approve',
      'handed_over_tasks', v_handed_over_tasks,
      'message', 'Penonaktifan kader disetujui DaraBaru. ' || v_handed_over_tasks || ' tugas warga binaan otomatis dialihkan ke Ketua Posyandu, dan akun Warga kader tetap aman.'
    );
  ELSIF p_decision = 'reject' THEN
    UPDATE public.posyandu_kader_members
    SET status = 'active',
        deactivation_reason = NULL,
        deactivation_requested_at = NULL,
        deactivation_requested_by = NULL,
        deactivation_reviewed_at = now(),
        deactivation_reviewed_by = v_uid,
        deactivation_review_note = btrim(p_note),
        updated_at = now()
    WHERE id = p_member_id;

    RETURN jsonb_build_object(
      'success', true,
      'decision', 'reject',
      'message', 'Penonaktifan ditolak oleh DaraBaru. Kader tetap bertugas aktif di Posyandu.'
    );
  ELSE
    RAISE EXCEPTION 'Keputusan tidak valid.';
  END IF;
END;
$$;


ALTER FUNCTION public.review_kader_deactivation(p_member_id uuid, p_decision text, p_note text) OWNER TO postgres;

--
-- Name: review_registration(uuid, text, text); Type: FUNCTION; Schema: public; Owner: postgres
--

CREATE FUNCTION public.review_registration(p_registration_id uuid, p_status text, p_note text) RETURNS void
    LANGUAGE plpgsql SECURITY DEFINER
    SET search_path TO ''
    AS $$
declare v_actor uuid := auth.uid(); v_current text;
begin
  if coalesce(auth.jwt()->>'aal','') <> 'aal2' or v_actor is null or not exists (
    select 1 from public.account_roles ar where ar.user_id=v_actor
      and ar.role_code='admin' and ar.revoked_at is null)
  then raise exception 'Verified admin required' using errcode='42501'; end if;
  if p_status not in ('verified','needs_correction') or p_note is null
    or char_length(btrim(p_note)) not between 5 and 500
  then raise exception 'Invalid review' using errcode='22023'; end if;
  select r.status into v_current from public.registration_cases r
    where r.id=p_registration_id for update;
  if v_current not in ('pending','assigned','needs_correction')
  then raise exception 'Registration unavailable for review' using errcode='22023'; end if;
  if p_status='verified' and not exists (
    select 1 from public.registration_cases r join public.kader_tasks t
      on t.registration_id=r.id and t.status='completed'
    where r.id=p_registration_id and r.identity_confirmed_at is not null)
  then raise exception 'Kader identity confirmation required' using errcode='22023'; end if;
  update public.registration_cases set status=p_status,decision_note=btrim(p_note),
    reviewed_by=v_actor,reviewed_at=now(),updated_at=now(),
    closed_at=case when p_status='verified' then now() else null end,
    retention_due_at=case when p_status='verified' then now()+interval '90 days' else null end
  where id=p_registration_id;
  insert into public.audit_events(actor_user_id,action,object_type,object_id)
    values(v_actor,'registration.'||p_status,'registration',p_registration_id);
end;
$$;


ALTER FUNCTION public.review_registration(p_registration_id uuid, p_status text, p_note text) OWNER TO postgres;

--
-- Name: revoke_kader_by_email(text); Type: FUNCTION; Schema: public; Owner: postgres
--

CREATE FUNCTION public.revoke_kader_by_email(p_email text) RETURNS void
    LANGUAGE plpgsql SECURITY DEFINER
    SET search_path TO ''
    AS $$
declare v_actor uuid := auth.uid(); v_target uuid;
begin
  if coalesce(auth.jwt()->>'aal', '') <> 'aal2'
  then raise exception 'Two-step verification required' using errcode = '42501'; end if;
  if v_actor is null or not exists (select 1 from public.account_roles ar where ar.user_id = v_actor
    and ar.role_code = 'admin' and ar.revoked_at is null)
  then raise exception 'Admin role required' using errcode = '42501'; end if;
  select u.id into v_target from auth.users u where lower(u.email) = lower(btrim(p_email));
  if v_target is null then raise exception 'Account unavailable' using errcode = '22023'; end if;
  update public.account_roles set revoked_at = now()
  where user_id = v_target and role_code = 'kader' and revoked_at is null;
  if not found then raise exception 'Active kader role unavailable' using errcode = '22023'; end if;
  insert into public.audit_events(actor_user_id, action, object_type, object_id)
  values (v_actor, 'role.kader.revoked', 'account', v_target);
end;
$$;


ALTER FUNCTION public.revoke_kader_by_email(p_email text) OWNER TO postgres;

--
-- Name: rpc_create_medical_referral(uuid, uuid, text, text, text, text); Type: FUNCTION; Schema: public; Owner: postgres
--

CREATE FUNCTION public.rpc_create_medical_referral(p_member_id uuid, p_origin_posyandu_id uuid, p_destination_hospital_name text, p_diagnosis_category text, p_urgency text, p_clinical_notes text) RETURNS jsonb
    LANGUAGE plpgsql SECURITY DEFINER
    AS $$
DECLARE
    v_referral_id uuid;
    v_referral_code text;
    v_child_name text;
    v_user_id uuid := auth.uid();
BEGIN
 if auth.uid() is null or not public.my_form_input(p_origin_posyandu_id) or not exists(
 select from public.household_members m join public.households h on h.id=m.household_id
 where m.id=p_member_id and h.posyandu_id=p_origin_posyandu_id) then
 raise exception 'Akses anggota Posyandu diperlukan' using errcode='42501'; end if;
    SELECT full_name INTO v_child_name 
    FROM public.household_members 
    WHERE id = p_member_id;

    IF v_child_name IS NULL THEN
        RETURN jsonb_build_object('success', false, 'error', 'Data anak/warga tidak ditemukan');
    END IF;

    v_referral_code := 'RUJ-' || to_char(now(), 'YYYYMMDD') || '-' || upper(substr(replace(gen_random_uuid()::text, '-', ''), 1, 6));

    INSERT INTO public.medical_referrals (
        referral_code,
        member_id,
        origin_posyandu_id,
        destination_hospital_name,
        diagnosis_category,
        urgency,
        clinical_notes,
        created_by_user_id,
        status
    ) VALUES (
        v_referral_code,
        p_member_id,
        p_origin_posyandu_id,
        p_destination_hospital_name,
        p_diagnosis_category,
        COALESCE(p_urgency, 'TINGGI'),
        p_clinical_notes,
        v_user_id,
        'ISSUED'
    ) RETURNING id INTO v_referral_id;

    RETURN jsonb_build_object(
        'success', true,
        'referral_id', v_referral_id,
        'referral_code', v_referral_code,
        'child_name', v_child_name,
        'hospital', p_destination_hospital_name,
        'status', 'ISSUED'
    );
END;
$$;


ALTER FUNCTION public.rpc_create_medical_referral(p_member_id uuid, p_origin_posyandu_id uuid, p_destination_hospital_name text, p_diagnosis_category text, p_urgency text, p_clinical_notes text) OWNER TO postgres;

--
-- Name: rpc_get_child_growth_summary(uuid); Type: FUNCTION; Schema: public; Owner: postgres
--

CREATE FUNCTION public.rpc_get_child_growth_summary(p_member_id uuid) RETURNS jsonb
    LANGUAGE plpgsql SECURITY DEFINER
    AS $$
DECLARE
    v_member record;
    v_latest record;
    v_history jsonb;
    v_total_records integer;
BEGIN
    SELECT id, full_name, gender, birth_date, claim_token INTO v_member
    FROM public.household_members
    WHERE id = p_member_id;

    IF v_member.id IS NULL THEN
        RETURN jsonb_build_object('success', false, 'error', 'Data anak tidak ditemukan');
    END IF;

    SELECT * INTO v_latest
    FROM public.child_growth_records
    WHERE member_id = p_member_id
    ORDER BY measurement_date DESC, created_at DESC
    LIMIT 1;

    SELECT jsonb_agg(
        jsonb_build_object(
            'record_id', r.id,
            'measurement_date', r.measurement_date,
            'age_in_months', r.age_in_months,
            'weight_kg', r.weight_kg,
            'height_cm', r.height_cm,
            'head_circ_cm', r.head_circ_cm,
            'arm_circ_cm', r.arm_circ_cm,
            'waz_score', r.waz_score,
            'haz_score', r.haz_score,
            'whz_score', r.whz_score,
            'growth_status', r.growth_status,
            'vitamin_a_given', r.vitamin_a_given,
            'pmt_received', r.pmt_received,
            'immunization_type', r.immunization_type,
            'kader_notes', r.kader_notes
        ) ORDER BY r.measurement_date ASC
    ) INTO v_history
    FROM public.child_growth_records r
    WHERE r.member_id = p_member_id;

    SELECT COUNT(*) INTO v_total_records
    FROM public.child_growth_records
    WHERE member_id = p_member_id;

    RETURN jsonb_build_object(
        'success', true,
        'child', jsonb_build_object(
            'id', v_member.id,
            'full_name', v_member.full_name,
            'gender', v_member.gender,
            'birth_date', v_member.birth_date,
            'claim_token', v_member.claim_token
        ),
        'has_records', (v_latest.id IS NOT NULL),
        'total_checkups', v_total_records,
        'latest_summary', CASE WHEN v_latest.id IS NOT NULL THEN jsonb_build_object(
            'date', v_latest.measurement_date,
            'age_months', v_latest.age_in_months,
            'weight_kg', v_latest.weight_kg,
            'height_cm', v_latest.height_cm,
            'head_circ_cm', v_latest.head_circ_cm,
            'arm_circ_cm', v_latest.arm_circ_cm,
            'growth_status', v_latest.growth_status,
            'haz_score', v_latest.haz_score,
            'waz_score', v_latest.waz_score,
            'whz_score', v_latest.whz_score,
            'vitamin_a', v_latest.vitamin_a_given,
            'pmt', v_latest.pmt_received,
            'notes', v_latest.kader_notes
        ) ELSE NULL END,
        'history', COALESCE(v_history, '[]'::jsonb)
    );
END;
$$;


ALTER FUNCTION public.rpc_get_child_growth_summary(p_member_id uuid) OWNER TO postgres;

--
-- Name: rpc_get_unit_referrals(uuid); Type: FUNCTION; Schema: public; Owner: postgres
--

CREATE FUNCTION public.rpc_get_unit_referrals(p_posyandu_id uuid) RETURNS jsonb
    LANGUAGE plpgsql SECURITY DEFINER
    AS $$
DECLARE
    v_rows jsonb;
BEGIN
    SELECT jsonb_agg(
        jsonb_build_object(
            'id', r.id,
            'referral_code', r.referral_code,
            'member_id', r.member_id,
            'child_name', m.full_name,
            'hospital', r.destination_hospital_name,
            'diagnosis', r.diagnosis_category,
            'urgency', r.urgency,
            'status', r.status,
            'notes', r.clinical_notes,
            'created_at', r.created_at
        ) ORDER BY r.created_at DESC
    ) INTO v_rows
    FROM public.medical_referrals r
    JOIN public.household_members m ON r.member_id = m.id
    WHERE r.origin_posyandu_id = p_posyandu_id;

    RETURN COALESCE(v_rows, '[]'::jsonb);
END;
$$;


ALTER FUNCTION public.rpc_get_unit_referrals(p_posyandu_id uuid) OWNER TO postgres;

--
-- Name: rpc_posyandu_fast_record_balita(uuid, uuid, uuid, text, date, text, text, text, text, numeric, numeric, text, numeric, numeric, boolean, boolean, text, text); Type: FUNCTION; Schema: public; Owner: postgres
--

CREATE FUNCTION public.rpc_posyandu_fast_record_balita(p_posyandu_id uuid, p_session_id uuid, p_member_id uuid, p_full_name text, p_birth_date date, p_gender text, p_mother_name text, p_rt text, p_rw text, p_weight_kg numeric, p_height_cm numeric, p_posture text, p_head_circ numeric DEFAULT NULL::numeric, p_arm_circ numeric DEFAULT NULL::numeric, p_vitamin_a boolean DEFAULT false, p_pmt boolean DEFAULT false, p_immunization text DEFAULT NULL::text, p_notes text DEFAULT NULL::text) RETURNS jsonb
    LANGUAGE plpgsql SECURITY DEFINER
    SET search_path TO 'public'
    AS $$
DECLARE
    v_member_id uuid := p_member_id;
    v_household_id uuid;
    v_age_months integer;
    v_haz numeric;
    v_waz numeric;
    v_whz numeric;
    v_status text := 'PENDING_REVIEW';
    v_claim_token text;
    v_record_id uuid;
    v_kader_user_id uuid := auth.uid();
BEGIN
    if v_kader_user_id is null or not public.my_form_input(p_posyandu_id) then
      raise exception 'Akses Posyandu diperlukan' using errcode='42501';
    end if;
    if p_member_id is null then raise exception 'Pilih anggota yang terdaftar'; end if;
    select m.household_id into v_household_id from public.household_members m
      join public.households h on h.id=m.household_id
      where m.id=p_member_id and h.posyandu_id=p_posyandu_id
      and m.birth_date=p_birth_date and m.gender=p_gender;
    if not found then raise exception 'Anggota tidak sesuai Posyandu' using errcode='42501'; end if;
    if p_session_id is not null and not exists(select from public.posyandu_operational_sessions
      where id=p_session_id and posyandu_id=p_posyandu_id) then raise exception 'Sesi tidak sesuai'; end if;
    if p_birth_date>current_date or p_weight_kg is null or p_height_cm is null
      or p_weight_kg<=0 or p_height_cm<=0 or p_weight_kg::text='NaN' or p_height_cm::text='NaN'
      or p_posture not in ('BERDIRI','TELENTANG') or p_posture is null
      or p_head_circ<=0 or p_arm_circ<=0 then raise exception 'Periksa isian pengukuran'; end if;
    -- 1. Hitung usia dalam bulan
    v_age_months := GREATEST(0, (EXTRACT(year FROM CURRENT_DATE) - EXTRACT(year FROM p_birth_date)) * 12 + (EXTRACT(month FROM CURRENT_DATE) - EXTRACT(month FROM p_birth_date)));

    -- 2. Jika balita belum terdaftar di household_members, buat profile instan (Proxy Mode)
    select claim_token into v_claim_token from public.household_members where id=v_member_id;
    -- Clinical classification requires validated reference data and review.
    v_haz:=null; v_waz:=null; v_whz:=null;
    -- 4. Masukkan ke rekam pertumbuhan
    INSERT INTO public.child_growth_records (
        session_id,
        posyandu_id,
        member_id,
        household_id,
        recorded_by_kader_id,
        measurement_date,
        age_in_months,
        weight_kg,
        height_cm,
        measurement_posture,
        head_circ_cm,
        arm_circ_cm,
        waz_score,
        haz_score,
        whz_score,
        growth_status,
        vitamin_a_given,
        pmt_received,
        immunization_type,
        kader_notes
    ) VALUES (
        p_session_id,
        p_posyandu_id,
        v_member_id,
        v_household_id,
        v_kader_user_id,
        CURRENT_DATE,
        v_age_months,
        p_weight_kg,
        p_height_cm,
        COALESCE(p_posture, 'TELENTANG'),
        p_head_circ,
        p_arm_circ,
        v_waz,
        v_haz,
        v_whz,
        v_status,
        p_vitamin_a,
        p_pmt,
        p_immunization,
        p_notes
    )
    RETURNING id INTO v_record_id;

    -- Update hitungan sesi
    IF p_session_id IS NOT NULL THEN
        UPDATE public.posyandu_operational_sessions
        SET total_measured = total_measured + 1, updated_at = now()
        WHERE id = p_session_id;
    END IF;

    RETURN jsonb_build_object(
        'success', true,
        'record_id', v_record_id,
        'member_id', v_member_id,
        'claim_token', v_claim_token,
        'age_in_months', v_age_months,
        'haz_score', v_haz,
        'waz_score', v_waz,
        'growth_status', v_status
    );
END;
$$;


ALTER FUNCTION public.rpc_posyandu_fast_record_balita(p_posyandu_id uuid, p_session_id uuid, p_member_id uuid, p_full_name text, p_birth_date date, p_gender text, p_mother_name text, p_rt text, p_rw text, p_weight_kg numeric, p_height_cm numeric, p_posture text, p_head_circ numeric, p_arm_circ numeric, p_vitamin_a boolean, p_pmt boolean, p_immunization text, p_notes text) OWNER TO postgres;

--
-- Name: rpc_warga_claim_child_profile(text); Type: FUNCTION; Schema: public; Owner: postgres
--

CREATE FUNCTION public.rpc_warga_claim_child_profile(p_claim_token text) RETURNS jsonb
    LANGUAGE plpgsql SECURITY DEFINER
    AS $$
DECLARE
    v_user_id uuid := auth.uid();
    v_member record;
BEGIN
    IF v_user_id IS NULL THEN
        RETURN jsonb_build_object('success', false, 'error', 'Wajib login untuk mengklaim profil');
    END IF;

    SELECT id, full_name, is_proxy, claimed_by_user_id INTO v_member
    FROM public.household_members
    WHERE claim_token = UPPER(TRIM(p_claim_token));

    IF v_member.id IS NULL THEN
        RETURN jsonb_build_object('success', false, 'error', 'Token klaim tidak ditemukan');
    END IF;

    IF v_member.claimed_by_user_id IS NOT NULL THEN
        RETURN jsonb_build_object('success', false, 'error', 'Profil balita ini sudah diklaim sebelumnya');
    END IF;

    UPDATE public.household_members
    SET 
        claimed_by_user_id = v_user_id,
        claimed_at = now(),
        is_proxy = false,
        updated_at = now()
    WHERE id = v_member.id;

    RETURN jsonb_build_object(
        'success', true,
        'member_id', v_member.id,
        'full_name', v_member.full_name,
        'message', 'Selamat! Profil balita berhasil terhubung ke akun Anda.'
    );
END;
$$;


ALTER FUNCTION public.rpc_warga_claim_child_profile(p_claim_token text) OWNER TO postgres;

--
-- Name: save_household(text, text, text, text, text, text, text, text, text, text, uuid); Type: FUNCTION; Schema: public; Owner: postgres
--

CREATE FUNCTION public.save_household(p_kk_number text, p_head_name text, p_head_nik text, p_address_street text, p_rt text, p_rw text, p_subdistrict text, p_district text, p_house_landmark text, p_contact_phone text, p_posyandu_id uuid DEFAULT NULL::uuid) RETURNS jsonb
    LANGUAGE plpgsql SECURITY DEFINER
    SET search_path TO 'public'
    AS $$
DECLARE
  v_uid uuid := auth.uid();
  v_hh record;
BEGIN
  IF v_uid IS NULL THEN
    RAISE EXCEPTION 'Akses ditolak: Silakan masuk terlebih dahulu.';
  END IF;

  perform pg_advisory_xact_lock(hashtextextended(v_uid::text,0));
  if private.has_home(v_uid) and not exists(select from public.households where primary_owner_user_id=v_uid) then raise exception 'Akun sudah menjadi anggota rumah'; end if;
  -- Periksa apakah sudah punya rumah
  SELECT * INTO v_hh FROM public.households
  WHERE primary_owner_user_id = v_uid LIMIT 1;

  IF FOUND THEN
    UPDATE public.households
    SET kk_number = p_kk_number,
        head_name = p_head_name,
        head_nik = p_head_nik,
        address_street = p_address_street,
        rt = p_rt,
        rw = p_rw,
        subdistrict = p_subdistrict,
        district = p_district,
        house_landmark = p_house_landmark,
        contact_phone = p_contact_phone,
        posyandu_id = p_posyandu_id,
        updated_at = now()
    WHERE id = v_hh.id
    RETURNING * INTO v_hh;
  ELSE
    INSERT INTO public.households (
      primary_owner_user_id, kk_number, head_name, head_nik, address_street,
      rt, rw, subdistrict, district, city, house_landmark, contact_phone, posyandu_id
    ) VALUES (
      v_uid, p_kk_number, p_head_name, p_head_nik, p_address_street,
      p_rt, p_rw, p_subdistrict, p_district, null,
      p_house_landmark, p_contact_phone, p_posyandu_id
    ) RETURNING * INTO v_hh;
  END IF;

  RETURN jsonb_build_object('success', true, 'household_id', v_hh.id, 'household_code', v_hh.household_code);
END;
$$;


ALTER FUNCTION public.save_household(p_kk_number text, p_head_name text, p_head_nik text, p_address_street text, p_rt text, p_rw text, p_subdistrict text, p_district text, p_house_landmark text, p_contact_phone text, p_posyandu_id uuid) OWNER TO postgres;

--
-- Name: save_household_address(text, text, text, text, text, text, text, text, text, text, text, uuid); Type: FUNCTION; Schema: public; Owner: postgres
--

CREATE FUNCTION public.save_household_address(p_kk_number text, p_head_name text, p_head_nik text, p_address_street text, p_rt text, p_rw text, p_subdistrict text, p_district text, p_house_landmark text, p_contact_phone text, p_city text, p_posyandu_id uuid DEFAULT NULL::uuid) RETURNS jsonb
    LANGUAGE plpgsql SECURITY DEFINER
    SET search_path TO ''
    AS $$
declare result jsonb;
begin
 if nullif(trim(p_city),'') is null then raise exception 'Isi kota atau kabupaten'; end if;
 result:=public.save_household(p_kk_number,p_head_name,p_head_nik,p_address_street,p_rt,p_rw,p_subdistrict,p_district,p_house_landmark,p_contact_phone,p_posyandu_id);
 update public.households set city=trim(p_city) where id=(result->>'household_id')::uuid and primary_owner_user_id=auth.uid();
 return result;
end $$;


ALTER FUNCTION public.save_household_address(p_kk_number text, p_head_name text, p_head_nik text, p_address_street text, p_rt text, p_rw text, p_subdistrict text, p_district text, p_house_landmark text, p_contact_phone text, p_city text, p_posyandu_id uuid) OWNER TO postgres;

--
-- Name: save_household_member(uuid, uuid, text, text, text, text, text, date, text, text, boolean, boolean); Type: FUNCTION; Schema: public; Owner: postgres
--

CREATE FUNCTION public.save_household_member(p_member_id uuid DEFAULT NULL::uuid, p_household_id uuid DEFAULT NULL::uuid, p_nik text DEFAULT NULL::text, p_full_name text DEFAULT NULL::text, p_relationship text DEFAULT 'anak'::text, p_gender text DEFAULT 'L'::text, p_birth_place text DEFAULT NULL::text, p_birth_date date DEFAULT CURRENT_DATE, p_blood_type text DEFAULT 'tidak_tahu'::text, p_bpjs_number text DEFAULT NULL::text, p_is_pregnant boolean DEFAULT false, p_is_disability boolean DEFAULT false) RETURNS jsonb
    LANGUAGE plpgsql SECURITY DEFINER
    SET search_path TO 'public'
    AS $$
DECLARE
  v_uid uuid := auth.uid();
  v_hh_id uuid := p_household_id;
  v_member record;
BEGIN
  IF v_uid IS NULL THEN
    RAISE EXCEPTION 'Akses ditolak: Silakan masuk terlebih dahulu.';
  END IF;

  IF v_hh_id IS NULL THEN
    SELECT id INTO v_hh_id FROM public.households
    WHERE primary_owner_user_id = v_uid LIMIT 1;
  END IF;

  IF v_hh_id IS NULL THEN
    RAISE EXCEPTION 'Data Kartu Keluarga belum dibuat. Simpan data KK terlebih dahulu.';
  END IF;

  if not exists(select from public.households where id=v_hh_id and primary_owner_user_id=v_uid) then
    raise exception 'Hanya kepala keluarga dapat mengubah anggota' using errcode='42501';
  end if;
  IF p_member_id IS NOT NULL THEN
    UPDATE public.household_members
    SET nik = p_nik,
        full_name = p_full_name,
        relationship = p_relationship,
        gender = p_gender,
        birth_place = p_birth_place,
        birth_date = p_birth_date,
        blood_type = p_blood_type,
        bpjs_number = p_bpjs_number,
        is_pregnant = p_is_pregnant,
        is_disability = p_is_disability,
        updated_at = now()
    WHERE id = p_member_id AND household_id = v_hh_id
    RETURNING * INTO v_member;
  ELSE
    INSERT INTO public.household_members (
      household_id, nik, full_name, relationship, gender,
      birth_place, birth_date, blood_type, bpjs_number, is_pregnant, is_disability
    ) VALUES (
      v_hh_id, p_nik, p_full_name, p_relationship, p_gender,
      p_birth_place, p_birth_date, p_blood_type, p_bpjs_number, p_is_pregnant, p_is_disability
    ) RETURNING * INTO v_member;
  END IF;

  if v_member.id is null then raise exception 'Anggota tidak ditemukan'; end if;
  RETURN jsonb_build_object(
    'success', true,
    'member_id', v_member.id,
    'full_name', v_member.full_name,
    'qr_token', v_member.qr_token
  );
END;
$$;


ALTER FUNCTION public.save_household_member(p_member_id uuid, p_household_id uuid, p_nik text, p_full_name text, p_relationship text, p_gender text, p_birth_place text, p_birth_date date, p_blood_type text, p_bpjs_number text, p_is_pregnant boolean, p_is_disability boolean) OWNER TO postgres;

--
-- Name: save_my_identity(jsonb); Type: FUNCTION; Schema: public; Owner: postgres
--

CREATE FUNCTION public.save_my_identity(p_data jsonb) RETURNS void
    LANGUAGE plpgsql SECURITY DEFINER
    SET search_path TO ''
    AS $_$
declare clean jsonb;
begin
 if auth.uid() is null then raise exception 'Masuk terlebih dahulu' using errcode='42501'; end if;
 if p_data->>'nik' !~ '^[0-9]{16}$' or p_data->>'nik' is null then raise exception 'NIK harus 16 angka'; end if;
 select jsonb_object_agg(key,value) into clean from jsonb_each(p_data)
 where key=any(array['nik','kk_number','birth_place','birth_date','gender','religion','blood_type','marital_status','occupation','address_ktp']);
 if octet_length(clean::text)>12000 then raise exception 'Data terlalu panjang'; end if;
 insert into private.identity_profiles(user_id,payload) select auth.uid(),extensions.pgp_sym_encrypt(clean::text,secret,'cipher-algo=aes256') from private.identity_key
 on conflict(user_id) do update set payload=excluded.payload,updated_at=now();
end $_$;


ALTER FUNCTION public.save_my_identity(p_data jsonb) OWNER TO postgres;

--
-- Name: save_posyandu_kader_member(uuid, uuid, text, text, text, text, text, text); Type: FUNCTION; Schema: public; Owner: postgres
--

CREATE FUNCTION public.save_posyandu_kader_member(p_member_id uuid DEFAULT NULL::uuid, p_posyandu_id uuid DEFAULT NULL::uuid, p_full_name text DEFAULT ''::text, p_nik text DEFAULT ''::text, p_email text DEFAULT ''::text, p_phone text DEFAULT ''::text, p_role text DEFAULT 'kader_posyandu'::text, p_sk_number text DEFAULT NULL::text) RETURNS jsonb
    LANGUAGE plpgsql SECURITY DEFINER
    SET search_path TO 'public'
    AS $$
DECLARE
  v_uid uuid := auth.uid();
  v_res record;
  v_unit_id uuid := p_posyandu_id;
  v_check jsonb;
  v_target_user_id uuid := NULL;
  v_final_name text;
  v_final_nik text;
  v_final_phone text;
  v_ref text;
  v_other_posyandu_name text;
BEGIN
  IF v_uid IS NULL THEN
    RETURN jsonb_build_object('error', 'Unauthenticated');
  END IF;

  IF v_unit_id IS NULL THEN
    SELECT id INTO v_unit_id FROM public.posyandu_units ORDER BY created_at ASC LIMIT 1;
  END IF;

  -- Rule 3: 1 Kader = 1 Posyandu Aktif (except superadmin russtan996@gmail.com)
  IF lower(btrim(p_email)) <> 'russtan996@gmail.com' THEN
    SELECT p.name INTO v_other_posyandu_name
    FROM public.posyandu_kader_members m
    JOIN public.posyandu_units p ON p.id = m.posyandu_id
    WHERE lower(btrim(m.email)) = lower(btrim(p_email))
      AND m.posyandu_id <> v_unit_id
      AND m.status IN ('active', 'pending_deactivation')
    LIMIT 1;

    IF v_other_posyandu_name IS NOT NULL THEN
      RAISE EXCEPTION 'Aturan 1 Kader 1 Posyandu: Email % sudah terdaftar aktif di %. Satu kader hanya boleh bertugas di 1 Posyandu aktif.', btrim(p_email), v_other_posyandu_name;
    END IF;
  END IF;

  -- Check citizen identity completeness by email
  v_check := public.check_citizen_identity_completeness(p_email);

  IF NOT coalesce((v_check->>'found_account')::boolean, false) THEN
    RAISE EXCEPTION 'Email % belum terdaftar sebagai akun Warga di warga.darabaru.online. Minta calon kader membuat akun Warga dan mengisi identitas terlebih dahulu.', btrim(p_email);
  END IF;

  IF NOT coalesce((v_check->>'is_complete')::boolean, false) THEN
    RAISE EXCEPTION 'Filter Identitas Warga: % Silakan minta calon kader melengkapi datanya di warga.darabaru.online terlebih dahulu.', (v_check->>'message');
  END IF;

  v_target_user_id := (v_check->>'user_id')::uuid;
  v_final_name := coalesce(nullif(btrim(p_full_name), ''), nullif(btrim(v_check->>'full_name'), ''), btrim(p_email));
  v_final_nik := coalesce(nullif(btrim(p_nik), ''), nullif(btrim(v_check->>'nik'), ''));
  v_final_phone := coalesce(nullif(btrim(p_phone), ''), nullif(btrim(v_check->>'phone'), ''));

  IF p_member_id IS NOT NULL THEN
    UPDATE public.posyandu_kader_members
    SET
      user_id = v_target_user_id,
      full_name = v_final_name,
      nik = v_final_nik,
      email = lower(btrim(p_email)),
      phone = v_final_phone,
      role = p_role,
      sk_number = nullif(btrim(p_sk_number), ''),
      approved_by_leader = true,
      approved_at = coalesce(approved_at, now()),
      status = 'active',
      deactivation_reason = NULL,
      deactivation_requested_at = NULL,
      updated_at = now()
    WHERE id = p_member_id
    RETURNING * INTO v_res;
  ELSE
    SELECT * INTO v_res
    FROM public.posyandu_kader_members
    WHERE posyandu_id = v_unit_id AND lower(btrim(email)) = lower(btrim(p_email))
    LIMIT 1;

    IF FOUND THEN
      UPDATE public.posyandu_kader_members
      SET
        user_id = v_target_user_id,
        full_name = v_final_name,
        nik = v_final_nik,
        phone = v_final_phone,
        role = p_role,
        sk_number = coalesce(nullif(btrim(p_sk_number), ''), sk_number),
        approved_by_leader = true,
        approved_at = now(),
        status = 'active',
        deactivation_reason = NULL,
        deactivation_requested_at = NULL,
        updated_at = now()
      WHERE id = v_res.id
      RETURNING * INTO v_res;
    ELSE
      INSERT INTO public.posyandu_kader_members (
        posyandu_id, user_id, full_name, nik, email, phone, role, sk_number, approved_by_leader, approved_at, status
      ) VALUES (
        v_unit_id, v_target_user_id, v_final_name, v_final_nik, lower(btrim(p_email)), v_final_phone, p_role, nullif(btrim(p_sk_number), ''), true, now(), 'active'
      )
      RETURNING * INTO v_res;
    END IF;
  END IF;

  IF v_target_user_id IS NOT NULL THEN
    v_ref := 'KDR' || upper(substr(replace(v_target_user_id::text, '-', ''), 1, 5));

    INSERT INTO public.account_roles (user_id, role_code, granted_by)
    VALUES (v_target_user_id, 'citizen', v_uid)
    ON CONFLICT (user_id, role_code) DO UPDATE
      SET revoked_at = NULL;

    INSERT INTO public.account_roles (user_id, role_code, granted_by, referral_code)
    VALUES (v_target_user_id, 'kader', v_uid, v_ref)
    ON CONFLICT (user_id, role_code) DO UPDATE
      SET revoked_at = NULL,
          granted_at = now(),
          granted_by = EXCLUDED.granted_by,
          referral_code = COALESCE(public.account_roles.referral_code, EXCLUDED.referral_code);
  END IF;

  RETURN to_jsonb(v_res);
END;
$$;


ALTER FUNCTION public.save_posyandu_kader_member(p_member_id uuid, p_posyandu_id uuid, p_full_name text, p_nik text, p_email text, p_phone text, p_role text, p_sk_number text) OWNER TO postgres;

--
-- Name: save_posyandu_unit_admin(uuid, text, text, text, text, double precision, double precision, text, text, text, text, text); Type: FUNCTION; Schema: public; Owner: postgres
--

CREATE FUNCTION public.save_posyandu_unit_admin(p_unit_id uuid DEFAULT NULL::uuid, p_name text DEFAULT ''::text, p_rw text DEFAULT ''::text, p_rt text DEFAULT ''::text, p_address text DEFAULT ''::text, p_latitude double precision DEFAULT '-6.185265'::numeric, p_longitude double precision DEFAULT 106.678120, p_google_maps_url text DEFAULT ''::text, p_bank_account_number text DEFAULT ''::text, p_leader_name text DEFAULT ''::text, p_leader_phone text DEFAULT ''::text, p_leader_email text DEFAULT ''::text) RETURNS jsonb
    LANGUAGE plpgsql SECURITY DEFINER
    SET search_path TO 'public'
    AS $$
DECLARE
  v_actor uuid := auth.uid();
  v_leader_uid uuid := NULL;
  v_unit record;
  v_code text;
  v_ref text;
BEGIN
  IF v_actor IS NULL OR NOT EXISTS (
    SELECT 1 FROM public.account_roles WHERE user_id = v_actor AND role_code = 'admin' AND revoked_at IS NULL
  ) THEN
    RAISE EXCEPTION 'Akses ditolak: Hanya Admin DaraBaru yang dapat menginput Posyandu dan menetapkan Ketua.';
  END IF;

  IF btrim(p_leader_email) <> '' THEN
    SELECT id INTO v_leader_uid
    FROM auth.users
    WHERE lower(btrim(email)) = lower(btrim(p_leader_email))
    LIMIT 1;
  END IF;

  v_code := 'POS-' || upper(regexp_replace(btrim(p_name), '[^A-Za-z0-9]+', '-', 'g'));

  IF p_unit_id IS NOT NULL THEN
    UPDATE public.posyandu_units
    SET
      name = btrim(p_name),
      rw = btrim(p_rw),
      rt = btrim(p_rt),
      address = btrim(p_address),
      latitude = COALESCE(p_latitude, latitude, -6.185265),
      longitude = COALESCE(p_longitude, longitude, 106.678120),
      google_maps_url = COALESCE(nullif(btrim(p_google_maps_url), ''), google_maps_url),
      bank_name = 'Bank BJB',
      bank_account_number = btrim(p_bank_account_number),
      bank_account_holder = upper(btrim(p_name)),
      leader_user_id = COALESCE(v_leader_uid, leader_user_id),
      leader_name = btrim(p_leader_name),
      leader_phone = btrim(p_leader_phone),
      leader_email = nullif(lower(btrim(p_leader_email)), ''),
      status = 'verified',
      verified_by = v_actor,
      verified_at = now(),
      updated_at = now()
    WHERE id = p_unit_id
    RETURNING * INTO v_unit;
  ELSE
    INSERT INTO public.posyandu_units (
      name, code, rw, rt, address, latitude, longitude, google_maps_url,
      bank_name, bank_account_number, bank_account_holder,
      leader_user_id, leader_name, leader_phone, leader_email,
      status, verified_by, verified_at
    ) VALUES (
      btrim(p_name), v_code, btrim(p_rw), btrim(p_rt), btrim(p_address),
      COALESCE(p_latitude, -6.185265), COALESCE(p_longitude, 106.678120),
      COALESCE(nullif(btrim(p_google_maps_url), ''), 'https://maps.google.com/?q=' || COALESCE(p_latitude, -6.185265) || ',' || COALESCE(p_longitude, 106.678120)),
      'Bank BJB', btrim(p_bank_account_number), upper(btrim(p_name)),
      v_leader_uid, btrim(p_leader_name), btrim(p_leader_phone), nullif(lower(btrim(p_leader_email)), ''),
      'verified', v_actor, now()
    )
    ON CONFLICT (code) DO UPDATE
    SET
      rw = EXCLUDED.rw,
      rt = EXCLUDED.rt,
      address = EXCLUDED.address,
      latitude = EXCLUDED.latitude,
      longitude = EXCLUDED.longitude,
      google_maps_url = EXCLUDED.google_maps_url,
      bank_account_number = EXCLUDED.bank_account_number,
      leader_user_id = COALESCE(EXCLUDED.leader_user_id, public.posyandu_units.leader_user_id),
      leader_name = EXCLUDED.leader_name,
      leader_phone = EXCLUDED.leader_phone,
      leader_email = EXCLUDED.leader_email,
      status = 'verified',
      verified_by = v_actor,
      verified_at = now(),
      updated_at = now()
    RETURNING * INTO v_unit;
  END IF;

  -- Upsert Ketua into posyandu_kader_members
  IF btrim(p_leader_email) <> '' THEN
    IF EXISTS (
      SELECT 1 FROM public.posyandu_kader_members
      WHERE posyandu_id = v_unit.id AND (role = 'ketua' OR lower(btrim(email)) = lower(btrim(p_leader_email)))
    ) THEN
      UPDATE public.posyandu_kader_members
      SET
        user_id = COALESCE(v_leader_uid, user_id),
        full_name = btrim(p_leader_name),
        email = lower(btrim(p_leader_email)),
        phone = btrim(p_leader_phone),
        role = 'ketua',
        approved_by_leader = true,
        approved_at = now(),
        status = 'active',
        updated_at = now()
      WHERE posyandu_id = v_unit.id AND (role = 'ketua' OR lower(btrim(email)) = lower(btrim(p_leader_email)));
    ELSE
      INSERT INTO public.posyandu_kader_members (
        posyandu_id, user_id, full_name, email, phone, role, approved_by_leader, approved_at, status
      ) VALUES (
        v_unit.id, v_leader_uid, btrim(p_leader_name), lower(btrim(p_leader_email)), btrim(p_leader_phone), 'ketua', true, now(), 'active'
      );
    END IF;
  END IF;

  -- If leader already has an account AND completed citizen identity, grant 'kader' role automatically
  IF v_leader_uid IS NOT NULL THEN
    IF coalesce((public.check_citizen_identity_completeness(p_leader_email)->>'is_complete')::boolean, false) THEN
      v_ref := 'KDR' || upper(substr(replace(v_leader_uid::text, '-', ''), 1, 5));
      INSERT INTO public.account_roles (user_id, role_code, granted_by, referral_code)
      VALUES (v_leader_uid, 'kader', v_actor, v_ref)
      ON CONFLICT (user_id, role_code) DO UPDATE
        SET revoked_at = NULL, granted_at = now(), granted_by = v_actor;
    END IF;
  END IF;

  RETURN jsonb_build_object('success', true, 'unit', row_to_json(v_unit));
END;
$$;


ALTER FUNCTION public.save_posyandu_unit_admin(p_unit_id uuid, p_name text, p_rw text, p_rt text, p_address text, p_latitude double precision, p_longitude double precision, p_google_maps_url text, p_bank_account_number text, p_leader_name text, p_leader_phone text, p_leader_email text) OWNER TO postgres;

--
-- Name: save_posyandu_unit_profile(uuid, text, text, text, text, text, text, text, text, text, text, text, jsonb); Type: FUNCTION; Schema: public; Owner: postgres
--

CREATE FUNCTION public.save_posyandu_unit_profile(p_unit_id uuid, p_name text, p_rw text, p_rt text, p_address text, p_operational_schedule text, p_bank_name text, p_bank_account_number text, p_bank_account_holder text, p_leader_name text, p_leader_phone text, p_leader_email text, p_target_sasaran jsonb DEFAULT NULL::jsonb) RETURNS jsonb
    LANGUAGE plpgsql SECURITY DEFINER
    SET search_path TO 'public'
    AS $$
DECLARE
  v_uid uuid := auth.uid();
  v_res record;
BEGIN
  IF v_uid IS NULL THEN
    RETURN jsonb_build_object('error', 'Unauthenticated');
  END IF;

  UPDATE public.posyandu_units
  SET
    name = coalesce(nullif(trim(p_name), ''), name),
    rw = coalesce(nullif(trim(p_rw), ''), rw),
    rt = coalesce(nullif(trim(p_rt), ''), rt),
    address = coalesce(nullif(trim(p_address), ''), address),
    operational_schedule = coalesce(nullif(trim(p_operational_schedule), ''), operational_schedule),
    bank_name = coalesce(nullif(trim(p_bank_name), ''), bank_name),
    bank_account_number = coalesce(nullif(trim(p_bank_account_number), ''), bank_account_number),
    bank_account_holder = coalesce(nullif(trim(p_bank_account_holder), ''), bank_account_holder),
    leader_name = coalesce(nullif(trim(p_leader_name), ''), leader_name),
    leader_phone = coalesce(nullif(trim(p_leader_phone), ''), leader_phone),
    leader_email = coalesce(nullif(trim(p_leader_email), ''), leader_email),
    target_sasaran = coalesce(p_target_sasaran, target_sasaran),
    leader_user_id = coalesce(leader_user_id, v_uid),
    updated_at = now()
  WHERE id = p_unit_id
  RETURNING * INTO v_res;

  IF NOT FOUND THEN
    RETURN jsonb_build_object('error', 'Posyandu unit not found');
  END IF;

  RETURN jsonb_build_object('success', true, 'unit', row_to_json(v_res));
END;
$$;


ALTER FUNCTION public.save_posyandu_unit_profile(p_unit_id uuid, p_name text, p_rw text, p_rt text, p_address text, p_operational_schedule text, p_bank_name text, p_bank_account_number text, p_bank_account_holder text, p_leader_name text, p_leader_phone text, p_leader_email text, p_target_sasaran jsonb) OWNER TO postgres;

--
-- Name: scan_posyandu_citizen_qr(text, uuid); Type: FUNCTION; Schema: public; Owner: postgres
--

CREATE FUNCTION public.scan_posyandu_citizen_qr(p_qr_token text, p_posyandu_id uuid DEFAULT NULL::uuid) RETURNS jsonb
    LANGUAGE plpgsql SECURITY DEFINER
    SET search_path TO 'public'
    AS $$
DECLARE
  v_kader_uid uuid := auth.uid();
  v_member record;
  v_hh record;
  v_pos_id uuid := p_posyandu_id;
  v_age_months integer;
  v_age_years integer;
  v_target_group text;
BEGIN
  -- Pastikan aktor adalah kader atau admin
  IF NOT EXISTS (
    SELECT 1 FROM public.account_roles WHERE user_id = v_kader_uid AND role_code IN ('kader', 'admin') AND revoked_at IS NULL
  ) THEN
    RAISE EXCEPTION 'Akses ditolak: Hanya kader Posyandu terdaftar yang dapat memindai QR Warga.';
  END IF;

  -- Cari data warga berdasarkan QR token atau NIK
  SELECT m.* INTO v_member
  FROM public.household_members m
  WHERE m.qr_token = trim(p_qr_token) OR m.nik_lookup = private.family_lookup(trim(p_qr_token))
  LIMIT 1;

  IF NOT FOUND THEN
    RAISE EXCEPTION 'Warga tidak ditemukan untuk QR Token / NIK ini. Periksa kembali atau daftarkan ke Kartu Keluarga.';
  END IF;

  -- Ambil data household
  SELECT * INTO v_hh FROM public.households WHERE id = v_member.household_id;

  -- Tentukan posyandu_id jika tidak dipass
  IF v_pos_id IS NULL THEN
    v_pos_id := v_hh.posyandu_id;
  END IF;

  IF v_pos_id IS NULL OR public.my_form_input(v_pos_id) IS NOT TRUE THEN
    RAISE EXCEPTION 'Pilih Posyandu yang dapat Anda layani' USING ERRCODE='42501';
  END IF;

  -- Hitung umur dalam bulan & tahun
  v_age_months := (DATE_PART('year', CURRENT_DATE) - DATE_PART('year', v_member.birth_date)) * 12 +
                  (DATE_PART('month', CURRENT_DATE) - DATE_PART('month', v_member.birth_date));
  v_age_years := v_age_months / 12;

  -- Klasifikasi kelompok ILP
  IF v_member.is_pregnant THEN
    v_target_group := 'Ibu Hamil / Nifas';
  ELSIF v_age_months <= 12 THEN
    v_target_group := 'Bayi (0 - 12 Bulan)';
  ELSIF v_age_months <= 71 THEN
    v_target_group := 'Balita (13 - 71 Bulan)';
  ELSIF v_age_years < 19 THEN
    v_target_group := 'Remaja (6 - 18 Tahun)';
  ELSIF v_age_years >= 60 THEN
    v_target_group := 'Lansia (60+ Tahun)';
  ELSE
    v_target_group := 'Usia Dewasa (19 - 59 Tahun)';
  END IF;

  -- Catat kehadiran Meja 1 otomatis di posyandu_attendance_logs
  IF v_pos_id IS NOT NULL THEN
    INSERT INTO public.posyandu_attendance_logs (
      posyandu_id, member_id, household_id, scanned_by_kader_id, attendance_date, service_categories
    ) VALUES (
      v_pos_id, v_member.id, v_hh.id, v_kader_uid, CURRENT_DATE, jsonb_build_array(v_target_group)
    );
  END IF;

  RETURN jsonb_build_object(
    'success', true,
    'member', jsonb_build_object(
      'id', v_member.id,
      'nik', v_member.nik,
      'full_name', v_member.full_name,
      'relationship', v_member.relationship,
      'gender', v_member.gender,
      'birth_date', v_member.birth_date,
      'age_months', v_age_months,
      'age_years', v_age_years,
      'target_group', v_target_group,
      'blood_type', v_member.blood_type,
      'bpjs_number', v_member.bpjs_number,
      'is_pregnant', v_member.is_pregnant,
      'qr_token', v_member.qr_token
    ),
    'household', jsonb_build_object(
      'id', v_hh.id,
      'kk_number', v_hh.kk_number,
      'head_name', v_hh.head_name,
      'head_nik', v_hh.head_nik,
      'address_street', v_hh.address_street,
      'rt', v_hh.rt,
      'rw', v_hh.rw,
      'subdistrict', v_hh.subdistrict,
      'district', v_hh.district,
      'house_landmark', v_hh.house_landmark,
      'contact_phone', v_hh.contact_phone
    ),
    'attendance_recorded', true,
    'scanned_at', now()
  );
END;
$$;


ALTER FUNCTION public.scan_posyandu_citizen_qr(p_qr_token text, p_posyandu_id uuid) OWNER TO postgres;

--
-- Name: set_form_input(uuid, uuid, boolean); Type: FUNCTION; Schema: public; Owner: postgres
--

CREATE FUNCTION public.set_form_input(p_unit uuid, p_kader uuid, p_enabled boolean) RETURNS void
    LANGUAGE plpgsql SECURITY DEFINER
    SET search_path TO ''
    AS $$
begin
 if not exists(select from public.my_form_units() u where u.id=p_unit and u.can_manage)
 or not exists(select from public.form_roster(p_unit) where kader_id=p_kader)
 then raise exception 'Perubahan izin tidak tersedia.';end if;
 insert into public.unit_input_permissions values(p_unit,p_kader,p_enabled,auth.uid(),now())
 on conflict(unit_id,kader_id) do update set enabled=excluded.enabled,changed_by=excluded.changed_by,changed_at=now();
end $$;


ALTER FUNCTION public.set_form_input(p_unit uuid, p_kader uuid, p_enabled boolean) OWNER TO postgres;

--
-- Name: set_form_mandate(uuid, text, boolean); Type: FUNCTION; Schema: public; Owner: postgres
--

CREATE FUNCTION public.set_form_mandate(p_unit uuid, p_email text, p_enabled boolean) RETURNS void
    LANGUAGE plpgsql SECURITY DEFINER
    SET search_path TO ''
    AS $$
declare officer uuid;
begin
 if not public.form_admin() then raise exception 'Hanya admin DaraBaru dapat memberi mandat.';end if;
 select id into officer from auth.users where lower(email)=lower(trim(p_email)) and email_confirmed_at is not null;
 if officer is null then raise exception 'Akun petugas terverifikasi belum ditemukan.';end if;
 insert into public.unit_form_mandates values(p_unit,officer,p_enabled,auth.uid(),now())
 on conflict(unit_id,officer_id) do update set enabled=excluded.enabled,changed_by=excluded.changed_by,changed_at=now();
end $$;


ALTER FUNCTION public.set_form_mandate(p_unit uuid, p_email text, p_enabled boolean) OWNER TO postgres;

--
-- Name: set_kader_dashboard_scope(text, text, boolean); Type: FUNCTION; Schema: public; Owner: postgres
--

CREATE FUNCTION public.set_kader_dashboard_scope(p_email text, p_area text, p_enable boolean) RETURNS void
    LANGUAGE plpgsql SECURITY DEFINER
    SET search_path TO ''
    AS $$
declare uid uuid;
begin
 if not public.form_admin() then raise exception 'Hanya admin';end if;
 select id into strict uid from auth.users where lower(email)=lower(trim(p_email)) and email_confirmed_at is not null;
 if p_enable then insert into public.kader_dashboard_scopes values(uid,p_area) on conflict do nothing;
 else delete from public.kader_dashboard_scopes where viewer_id=uid and area_code=p_area;end if;
end $$;


ALTER FUNCTION public.set_kader_dashboard_scope(p_email text, p_area text, p_enable boolean) OWNER TO postgres;

--
-- Name: set_unit_form(uuid, text, boolean); Type: FUNCTION; Schema: public; Owner: postgres
--

CREATE FUNCTION public.set_unit_form(p_unit uuid, p_template text, p_enabled boolean) RETURNS void
    LANGUAGE plpgsql SECURITY DEFINER
    SET search_path TO ''
    AS $$
begin
  if not exists(select 1 from public.my_form_units() u where u.id=p_unit and u.can_manage)
    then raise exception 'Pengaturan hanya tersedia untuk pengelola unit.'; end if;
  insert into public.posyandu_form_settings(unit_id,template_id,enabled,changed_by)
  values(p_unit,p_template,p_enabled,auth.uid())
  on conflict(unit_id,template_id) do update set enabled=excluded.enabled,changed_by=excluded.changed_by,changed_at=now();
end $$;


ALTER FUNCTION public.set_unit_form(p_unit uuid, p_template text, p_enabled boolean) OWNER TO postgres;

--
-- Name: submit_registration(text, text, text, text, text, text, text, text); Type: FUNCTION; Schema: public; Owner: postgres
--

CREATE FUNCTION public.submit_registration(p_full_name text, p_person_type text, p_guardian_name text, p_contact_phone text, p_visit_address text, p_area_code text, p_notice_version text, p_referral_code text DEFAULT NULL::text) RETURNS uuid
    LANGUAGE plpgsql SECURITY DEFINER
    SET search_path TO ''
    AS $_$
DECLARE
  v_actor uuid := auth.uid();
  v_id uuid;
  v_kader_id uuid;
BEGIN
  IF v_actor IS NULL THEN 
    RAISE EXCEPTION 'Sign-in required' USING errcode = '42501'; 
  END IF;

  IF p_full_name IS NULL OR char_length(btrim(p_full_name)) NOT BETWEEN 2 AND 120
    OR p_person_type NOT IN ('adult', 'child')
    OR (p_person_type = 'child' AND (p_guardian_name IS NULL OR char_length(btrim(p_guardian_name)) NOT BETWEEN 2 AND 120))
    OR (p_person_type = 'adult' AND p_guardian_name IS NOT NULL)
    OR p_contact_phone IS NULL OR p_contact_phone !~ '^\+[1-9][0-9]{7,14}$'
    OR p_visit_address IS NULL OR char_length(btrim(p_visit_address)) NOT BETWEEN 10 AND 500
  THEN 
    RAISE EXCEPTION 'Invalid registration fields' USING errcode = '22023'; 
  END IF;

  IF NOT EXISTS (SELECT 1 FROM public.service_areas a WHERE a.code = p_area_code AND a.active) THEN
    RAISE EXCEPTION 'Service area unavailable' USING errcode = '22023';
  END IF;

  IF NOT EXISTS (SELECT 1 FROM public.privacy_notices n WHERE n.version = p_notice_version) THEN
    RAISE EXCEPTION 'Privacy notice unavailable' USING errcode = '22023';
  END IF;

  -- Check referral code
  IF p_referral_code IS NOT NULL AND btrim(p_referral_code) <> '' THEN
    SELECT user_id INTO v_kader_id 
    FROM public.account_roles 
    WHERE upper(referral_code) = upper(btrim(p_referral_code)) AND role_code = 'kader' AND revoked_at IS NULL
    LIMIT 1;
  END IF;

  -- Insert registration case
  INSERT INTO public.registration_cases(
    owner_user_id, full_name, person_type, guardian_name,
    contact_phone, visit_address, area_code, notice_version, notice_accepted_at,
    status, referral_code, referred_by_kader_id
  ) VALUES (
    v_actor, btrim(p_full_name), p_person_type, 
    CASE WHEN p_person_type = 'child' THEN btrim(p_guardian_name) ELSE NULL END,
    p_contact_phone, btrim(p_visit_address), p_area_code, p_notice_version, now(),
    'assigned', p_referral_code, v_kader_id
  ) RETURNING id INTO v_id;

  -- Auto-create task if referred by kader, or assign to default active kader
  IF v_kader_id IS NOT NULL THEN
    INSERT INTO public.kader_tasks (
      registration_id, kader_user_id, assigned_by, kind, due_on, status, assigned_at
    ) VALUES (
      v_id, v_kader_id, v_kader_id, 'visit', CURRENT_DATE, 'assigned', now()
    );
  END IF;

  RETURN v_id;
END;
$_$;


ALTER FUNCTION public.submit_registration(p_full_name text, p_person_type text, p_guardian_name text, p_contact_phone text, p_visit_address text, p_area_code text, p_notice_version text, p_referral_code text) OWNER TO postgres;

--
-- Name: toggle_citizen_posyandu_membership(uuid, boolean); Type: FUNCTION; Schema: public; Owner: postgres
--

CREATE FUNCTION public.toggle_citizen_posyandu_membership(p_posyandu_id uuid, p_join boolean DEFAULT true) RETURNS jsonb
    LANGUAGE plpgsql SECURITY DEFINER
    SET search_path TO 'public'
    AS $$
DECLARE
  v_uid uuid := auth.uid();
  v_hh_id uuid;
  v_res record;
BEGIN
  IF v_uid IS NULL THEN
    RAISE EXCEPTION 'Silakan masuk terlebih dahulu untuk mengikuti Posyandu.';
  END IF;

  SELECT id INTO v_hh_id
  FROM public.households
  WHERE primary_owner_user_id = v_uid
  ORDER BY created_at DESC
  LIMIT 1;

  IF p_join THEN
    INSERT INTO public.citizen_posyandu_memberships (
      user_id, posyandu_id, household_id, status, notify_events, notify_schedule, updated_at
    ) VALUES (
      v_uid, p_posyandu_id, v_hh_id, 'active', true, true, now()
    )
    ON CONFLICT (user_id, posyandu_id) DO UPDATE
      SET status = 'active',
          notify_events = true,
          notify_schedule = true,
          updated_at = now()
    RETURNING * INTO v_res;

    -- Also link household posyandu_id if household exists
    IF v_hh_id IS NOT NULL THEN
      UPDATE public.households SET posyandu_id = p_posyandu_id WHERE id = v_hh_id;
    END IF;
  ELSE
    UPDATE public.citizen_posyandu_memberships
    SET status = 'unsubscribed',
        updated_at = now()
    WHERE user_id = v_uid AND posyandu_id = p_posyandu_id
    RETURNING * INTO v_res;
  END IF;

  RETURN jsonb_build_object(
    'success', true,
    'status', coalesce(v_res.status, 'unsubscribed'),
    'posyandu_id', p_posyandu_id
  );
END;
$$;


ALTER FUNCTION public.toggle_citizen_posyandu_membership(p_posyandu_id uuid, p_join boolean) OWNER TO postgres;

--
-- Name: unit_form_catalog(uuid); Type: FUNCTION; Schema: public; Owner: postgres
--

CREATE FUNCTION public.unit_form_catalog(p_unit uuid) RETURNS TABLE(template_id text, enabled boolean)
    LANGUAGE sql STABLE SECURITY DEFINER
    SET search_path TO ''
    AS $$
  SELECT t.id, coalesce(s.enabled, true)
  FROM public.kader_form_templates t
  LEFT JOIN public.posyandu_form_settings s ON s.template_id = t.id AND s.unit_id = p_unit
  WHERE t.active;
$$;


ALTER FUNCTION public.unit_form_catalog(p_unit uuid) OWNER TO postgres;

--
-- Name: update_my_profile(text, text, text, text); Type: FUNCTION; Schema: public; Owner: postgres
--

CREATE FUNCTION public.update_my_profile(p_display_name text, p_phone text, p_about text DEFAULT NULL::text, p_avatar_url text DEFAULT NULL::text) RETURNS jsonb
    LANGUAGE plpgsql SECURITY DEFINER
    SET search_path TO 'public'
    AS $$
DECLARE
  v_uid uuid := auth.uid();
BEGIN
  IF v_uid IS NULL THEN
    RAISE EXCEPTION 'Akses ditolak: Silakan masuk terlebih dahulu.';
  END IF;

  -- Update kader member jika user adalah kader
  UPDATE public.posyandu_kader_members
  SET full_name = coalesce(nullif(trim(p_display_name), ''), full_name),
      phone = coalesce(nullif(trim(p_phone), ''), phone),
      updated_at = now()
  WHERE user_id = v_uid;

  -- Update household member jika user terhubung ke anggota keluarga
  UPDATE public.household_members
  SET full_name = coalesce(nullif(trim(p_display_name), ''), full_name),
      phone = coalesce(nullif(trim(p_phone), ''), phone),
      updated_at = now()
  WHERE user_id = v_uid;

  RETURN jsonb_build_object(
    'success', true,
    'user_id', v_uid,
    'display_name', p_display_name,
    'phone', p_phone
  );
END;
$$;


ALTER FUNCTION public.update_my_profile(p_display_name text, p_phone text, p_about text, p_avatar_url text) OWNER TO postgres;

--
-- Name: update_posyandu_photo(uuid, text, text); Type: FUNCTION; Schema: public; Owner: postgres
--

CREATE FUNCTION public.update_posyandu_photo(p_unit_id uuid, p_photo_base64 text, p_photo_url text DEFAULT NULL::text) RETURNS jsonb
    LANGUAGE plpgsql SECURITY DEFINER
    AS $$
DECLARE
  v_uid uuid := auth.uid();
  v_is_authorized boolean := false;
BEGIN
  IF v_uid IS NULL THEN
    RAISE EXCEPTION 'Akses ditolak: Masuk terlebih dahulu.';
  END IF;

  -- Check if user is kader, leader, or admin
  SELECT (
    EXISTS (SELECT 1 FROM public.account_roles WHERE user_id = v_uid AND role_code IN ('kader', 'admin') AND revoked_at IS NULL)
    OR EXISTS (SELECT 1 FROM public.posyandu_units WHERE id = p_unit_id AND leader_user_id = v_uid)
    OR EXISTS (SELECT 1 FROM public.posyandu_kader_members WHERE posyandu_id = p_unit_id AND user_id = v_uid AND status = 'active')
  ) INTO v_is_authorized;

  IF NOT v_is_authorized THEN
    RAISE EXCEPTION 'Akses ditolak: Hanya pengurus Posyandu atau Kader terdaftar yang dapat mengganti foto Posyandu.';
  END IF;

  UPDATE public.posyandu_units
  SET photo_base64 = p_photo_base64,
      photo_url = coalesce(p_photo_url, photo_url),
      updated_at = now()
  WHERE id = p_unit_id;

  RETURN jsonb_build_object(
    'success', true,
    'unit_id', p_unit_id,
    'updated_at', now()
  );
END;
$$;


ALTER FUNCTION public.update_posyandu_photo(p_unit_id uuid, p_photo_base64 text, p_photo_url text) OWNER TO postgres;

--
-- Name: update_posyandu_schedule_and_status(uuid, text, text, text, boolean, boolean); Type: FUNCTION; Schema: public; Owner: postgres
--

CREATE FUNCTION public.update_posyandu_schedule_and_status(p_posyandu_id uuid, p_open_days text, p_open_time text, p_close_time text, p_is_open_now boolean, p_confirm_weekly_gmaps boolean DEFAULT false) RETURNS jsonb
    LANGUAGE plpgsql SECURITY DEFINER
    SET search_path TO 'public'
    AS $$
DECLARE
  v_uid uuid := auth.uid();
  v_unit record;
  v_is_leader boolean := false;
BEGIN
  IF v_uid IS NULL THEN
    RAISE EXCEPTION 'Akses ditolak: Masuk terlebih dahulu.';
  END IF;

  SELECT * INTO v_unit FROM public.posyandu_units WHERE id = p_posyandu_id;
  IF NOT FOUND THEN
    RAISE EXCEPTION 'Unit Posyandu tidak ditemukan.';
  END IF;

  SELECT (
    v_unit.leader_user_id = v_uid
    OR EXISTS (SELECT 1 FROM public.posyandu_kader_members WHERE posyandu_id = p_posyandu_id AND user_id = v_uid AND role = 'ketua' AND status = 'active')
    OR EXISTS (SELECT 1 FROM public.account_roles WHERE user_id = v_uid AND role_code = 'admin' AND revoked_at IS NULL)
  ) INTO v_is_leader;

  IF NOT v_is_leader THEN
    RAISE EXCEPTION 'Hanya Ketua Posyandu yang dapat mengatur jadwal buka/tutup Posyandu.';
  END IF;

  UPDATE public.posyandu_units
  SET open_days = coalesce(nullif(btrim(p_open_days), ''), open_days),
      operational_schedule = coalesce(nullif(btrim(p_open_days), ''), operational_schedule) || ' (' || coalesce(nullif(btrim(p_open_time), ''), '08:00') || ' - ' || coalesce(nullif(btrim(p_close_time), ''), '11:30') || ' WIB)',
      open_time = coalesce(nullif(btrim(p_open_time), ''), open_time),
      close_time = coalesce(nullif(btrim(p_close_time), ''), close_time),
      is_open_now = coalesce(p_is_open_now, is_open_now),
      last_gmaps_synced_at = CASE WHEN p_confirm_weekly_gmaps THEN now() ELSE last_gmaps_synced_at END,
      updated_at = now()
  WHERE id = p_posyandu_id
  RETURNING * INTO v_unit;

  INSERT INTO public.posyandu_notifications (
    posyandu_id,
    kind,
    title,
    body,
    open_hours,
    created_by
  ) VALUES (
    p_posyandu_id,
    'schedule_update',
    CASE WHEN v_unit.is_open_now THEN '🟢 ' || v_unit.name || ' Sedang BUKA Sekarang' ELSE 'Jadwal Operasional ' || v_unit.name || ' Diperbarui' END,
    'Jadwal buka rutin: ' || v_unit.open_days || ' pukul ' || v_unit.open_time || ' - ' || v_unit.close_time || ' WIB.',
    v_unit.open_time || ' - ' || v_unit.close_time || ' WIB',
    v_uid
  );

  RETURN to_jsonb(v_unit);
END;
$$;


ALTER FUNCTION public.update_posyandu_schedule_and_status(p_posyandu_id uuid, p_open_days text, p_open_time text, p_close_time text, p_is_open_now boolean, p_confirm_weekly_gmaps boolean) OWNER TO postgres;

--
-- Name: update_posyandu_weekly_gmaps_rating(uuid, numeric, integer); Type: FUNCTION; Schema: public; Owner: postgres
--

CREATE FUNCTION public.update_posyandu_weekly_gmaps_rating(p_posyandu_id uuid, p_gmaps_rating numeric, p_gmaps_reviews_count integer DEFAULT NULL::integer) RETURNS jsonb
    LANGUAGE plpgsql SECURITY DEFINER
    SET search_path TO 'public'
    AS $$
DECLARE
  v_uid uuid := auth.uid();
  v_unit record;
  v_is_leader boolean := false;
  v_valid_rating numeric;
BEGIN
  IF v_uid IS NULL THEN
    RAISE EXCEPTION 'Akses ditolak: Silakan masuk terlebih dahulu.';
  END IF;

  SELECT * INTO v_unit FROM public.posyandu_units WHERE id = p_posyandu_id;
  IF NOT FOUND THEN
    RAISE EXCEPTION 'Unit Posyandu tidak ditemukan.';
  END IF;

  SELECT (
    v_unit.leader_user_id = v_uid
    OR EXISTS (SELECT 1 FROM public.posyandu_kader_members WHERE posyandu_id = p_posyandu_id AND user_id = v_uid AND role = 'ketua' AND status = 'active')
    OR EXISTS (SELECT 1 FROM public.account_roles WHERE user_id = v_uid AND role_code = 'admin' AND revoked_at IS NULL)
  ) INTO v_is_leader;

  IF NOT v_is_leader THEN
    RAISE EXCEPTION 'Hanya Ketua Posyandu atau Admin DaraBaru yang dapat memperbarui rating Google Maps mingguan.';
  END IF;

  -- Validate rating range between 1.0 and 5.0
  v_valid_rating := round(p_gmaps_rating::numeric, 1);
  IF v_valid_rating < 1.0 OR v_valid_rating > 5.0 THEN
    RAISE EXCEPTION 'Nilai rating Google Maps harus berada di antara 1.0 sampai 5.0 bintang.';
  END IF;

  UPDATE public.posyandu_units
  SET gmaps_rating = v_valid_rating,
      gmaps_reviews_count = coalesce(p_gmaps_reviews_count, gmaps_reviews_count),
      last_gmaps_synced_at = now(),
      updated_at = now()
  WHERE id = p_posyandu_id
  RETURNING * INTO v_unit;

  -- Broadcast weekly update notice to members
  INSERT INTO public.posyandu_notifications (
    posyandu_id,
    kind,
    title,
    body,
    created_by
  ) VALUES (
    p_posyandu_id,
    'gmaps_update',
    '⭐ Rating Google Maps Diperbarui: ' || v_valid_rating || ' Bintang',
    'Pembaruan rating mingguan dari ulasan warga di Google Maps untuk ' || v_unit.name || ' tercatat ' || v_valid_rating || ' (' || coalesce(v_unit.gmaps_reviews_count, 0) || ' ulasan).',
    v_uid
  );

  RETURN to_jsonb(v_unit);
END;
$$;


ALTER FUNCTION public.update_posyandu_weekly_gmaps_rating(p_posyandu_id uuid, p_gmaps_rating numeric, p_gmaps_reviews_count integer) OWNER TO postgres;

--
-- Name: upload_identity_photo(uuid, text, text); Type: FUNCTION; Schema: public; Owner: postgres
--

CREATE FUNCTION public.upload_identity_photo(p_task_id uuid, p_mime_type text, p_photo_base64 text) RETURNS uuid
    LANGUAGE plpgsql SECURITY DEFINER
    SET search_path TO ''
    AS $$
DECLARE 
  v_actor uuid := auth.uid();
  v_photo bytea;
  v_id uuid;
BEGIN
  IF v_actor IS NULL THEN
    RAISE EXCEPTION 'Authentication required' USING errcode='42501';
  END IF;

  IF NOT EXISTS (
    SELECT 1 FROM public.kader_tasks t
    WHERE t.id = p_task_id AND t.kader_user_id = v_actor
  ) THEN
    RAISE EXCEPTION 'Task assignment required' USING errcode='42501';
  END IF;

  IF p_mime_type NOT IN ('image/jpeg', 'image/webp') THEN
    RAISE EXCEPTION 'Invalid mime type' USING errcode='22023';
  END IF;

  v_photo := decode(p_photo_base64, 'base64');
  IF octet_length(v_photo) NOT BETWEEN 1000 AND 250000 THEN
    RAISE EXCEPTION 'Photo size must be between 1KB and 250KB' USING errcode='22023';
  END IF;

  INSERT INTO public.identity_photos(task_id, uploaded_by, mime_type, photo_bytes)
  VALUES (p_task_id, v_actor, p_mime_type, v_photo)
  ON CONFLICT (task_id) DO UPDATE SET 
    mime_type = EXCLUDED.mime_type,
    photo_bytes = EXCLUDED.photo_bytes, 
    uploaded_by = EXCLUDED.uploaded_by, 
    uploaded_at = now()
  RETURNING id INTO v_id;

  RETURN v_id;
END;
$$;


ALTER FUNCTION public.upload_identity_photo(p_task_id uuid, p_mime_type text, p_photo_base64 text) OWNER TO postgres;

--
-- Name: verify_posyandu_unit(uuid, text, text); Type: FUNCTION; Schema: public; Owner: postgres
--

CREATE FUNCTION public.verify_posyandu_unit(p_unit_id uuid, p_status text, p_notes text DEFAULT NULL::text) RETURNS jsonb
    LANGUAGE plpgsql SECURITY DEFINER
    SET search_path TO 'public'
    AS $$
DECLARE
  v_unit record;
BEGIN
  IF NOT EXISTS (
    SELECT 1 FROM public.account_roles WHERE user_id = auth.uid() AND role_code = 'admin' AND revoked_at IS NULL
  ) THEN
    RAISE EXCEPTION 'Akses ditolak: Hanya Dewan/Admin DaraBaru yang dapat memverifikasi Ketua Posyandu.';
  END IF;

  IF p_status NOT IN ('verified', 'rejected') THEN
    RAISE EXCEPTION 'Status tidak valid. Harus verified atau rejected.';
  END IF;

  UPDATE public.posyandu_units
  SET status = p_status,
      verified_by = auth.uid(),
      verified_at = now(),
      verification_notes = p_notes,
      updated_at = now()
  WHERE id = p_unit_id
  RETURNING * INTO v_unit;

  IF NOT FOUND THEN
    RAISE EXCEPTION 'Unit Posyandu tidak ditemukan.';
  END IF;

  -- Jika disetujui dan ada leader_user_id, pastikan akun mendapat peran kader
  IF p_status = 'verified' AND v_unit.leader_user_id IS NOT NULL THEN
    INSERT INTO public.account_roles (user_id, role_code, granted_by)
    VALUES (v_unit.leader_user_id, 'kader', auth.uid())
    ON CONFLICT (user_id, role_code) DO UPDATE
    SET revoked_at = NULL;

    -- Upsert ke posyandu_kader_members sebagai ketua
    INSERT INTO public.posyandu_kader_members (
      posyandu_id, user_id, full_name, email, phone, role, approved_by_leader, status
    ) VALUES (
      v_unit.id, v_unit.leader_user_id, v_unit.leader_name, coalesce(v_unit.leader_email, 'ketua@posyandu.id'), v_unit.leader_phone, 'ketua', true, 'active'
    ) ON CONFLICT DO NOTHING;
  END IF;

  RETURN jsonb_build_object(
    'success', true,
    'unit_id', v_unit.id,
    'status', v_unit.status,
    'leader_name', v_unit.leader_name
  );
END;
$$;


ALTER FUNCTION public.verify_posyandu_unit(p_unit_id uuid, p_status text, p_notes text) OWNER TO postgres;

--
-- Name: identity_access_log; Type: TABLE; Schema: private; Owner: postgres
--

CREATE TABLE private.identity_access_log (
    id bigint NOT NULL,
    actor uuid NOT NULL,
    subject uuid NOT NULL,
    reason text NOT NULL,
    opened_at timestamp with time zone DEFAULT now() NOT NULL
);


ALTER TABLE private.identity_access_log OWNER TO postgres;

--
-- Name: identity_access_log_id_seq; Type: SEQUENCE; Schema: private; Owner: postgres
--

ALTER TABLE private.identity_access_log ALTER COLUMN id ADD GENERATED ALWAYS AS IDENTITY (
    SEQUENCE NAME private.identity_access_log_id_seq
    START WITH 1
    INCREMENT BY 1
    NO MINVALUE
    NO MAXVALUE
    CACHE 1
);


--
-- Name: identity_key; Type: TABLE; Schema: private; Owner: postgres
--

CREATE TABLE private.identity_key (
    id boolean DEFAULT true NOT NULL,
    secret text NOT NULL,
    CONSTRAINT identity_key_id_check CHECK (id)
);


ALTER TABLE private.identity_key OWNER TO postgres;

--
-- Name: identity_profiles; Type: TABLE; Schema: private; Owner: postgres
--

CREATE TABLE private.identity_profiles (
    user_id uuid NOT NULL,
    payload bytea NOT NULL,
    updated_at timestamp with time zone DEFAULT now() NOT NULL
);


ALTER TABLE private.identity_profiles OWNER TO postgres;

--
-- Name: identity_readers; Type: TABLE; Schema: private; Owner: postgres
--

CREATE TABLE private.identity_readers (
    user_id uuid NOT NULL
);


ALTER TABLE private.identity_readers OWNER TO postgres;

--
-- Name: account_roles; Type: TABLE; Schema: public; Owner: postgres
--

CREATE TABLE public.account_roles (
    user_id uuid NOT NULL,
    role_code text NOT NULL,
    granted_at timestamp with time zone DEFAULT now() NOT NULL,
    granted_by uuid,
    revoked_at timestamp with time zone,
    referral_code text,
    CONSTRAINT account_roles_role_code_check CHECK ((role_code = ANY (ARRAY['citizen'::text, 'kader'::text, 'admin'::text])))
);


ALTER TABLE public.account_roles OWNER TO postgres;

--
-- Name: audit_events; Type: TABLE; Schema: public; Owner: postgres
--

CREATE TABLE public.audit_events (
    id bigint NOT NULL,
    actor_user_id uuid,
    action text NOT NULL,
    object_type text NOT NULL,
    object_id uuid NOT NULL,
    occurred_at timestamp with time zone DEFAULT now() NOT NULL
);


ALTER TABLE public.audit_events OWNER TO postgres;

--
-- Name: audit_events_id_seq; Type: SEQUENCE; Schema: public; Owner: postgres
--

ALTER TABLE public.audit_events ALTER COLUMN id ADD GENERATED ALWAYS AS IDENTITY (
    SEQUENCE NAME public.audit_events_id_seq
    START WITH 1
    INCREMENT BY 1
    NO MINVALUE
    NO MAXVALUE
    CACHE 1
);


--
-- Name: case_edit_events; Type: TABLE; Schema: public; Owner: postgres
--

CREATE TABLE public.case_edit_events (
    id bigint NOT NULL,
    registration_id uuid NOT NULL,
    actor_user_id uuid NOT NULL,
    before_values jsonb NOT NULL,
    after_values jsonb NOT NULL,
    edited_at timestamp with time zone DEFAULT now() NOT NULL
);


ALTER TABLE public.case_edit_events OWNER TO postgres;

--
-- Name: case_edit_events_id_seq; Type: SEQUENCE; Schema: public; Owner: postgres
--

ALTER TABLE public.case_edit_events ALTER COLUMN id ADD GENERATED ALWAYS AS IDENTITY (
    SEQUENCE NAME public.case_edit_events_id_seq
    START WITH 1
    INCREMENT BY 1
    NO MINVALUE
    NO MAXVALUE
    CACHE 1
);


--
-- Name: case_qr_tokens; Type: TABLE; Schema: public; Owner: postgres
--

CREATE TABLE public.case_qr_tokens (
    token uuid DEFAULT gen_random_uuid() NOT NULL,
    registration_id uuid NOT NULL,
    issued_by uuid NOT NULL,
    expires_at timestamp with time zone DEFAULT (now() + '00:10:00'::interval) NOT NULL,
    consumed_at timestamp with time zone,
    issue_id bigint NOT NULL
);


ALTER TABLE public.case_qr_tokens OWNER TO postgres;

--
-- Name: child_growth_records; Type: TABLE; Schema: public; Owner: postgres
--

CREATE TABLE public.child_growth_records (
    id uuid DEFAULT gen_random_uuid() NOT NULL,
    session_id uuid,
    posyandu_id uuid NOT NULL,
    member_id uuid NOT NULL,
    household_id uuid,
    recorded_by_kader_id uuid,
    measurement_date date DEFAULT CURRENT_DATE NOT NULL,
    age_in_months smallint NOT NULL,
    weight_kg numeric(5,2) NOT NULL,
    height_cm numeric(5,2) NOT NULL,
    measurement_posture text DEFAULT 'TELENTANG'::text NOT NULL,
    head_circ_cm numeric(4,1),
    arm_circ_cm numeric(4,1),
    waz_score numeric(4,2),
    haz_score numeric(4,2),
    whz_score numeric(4,2),
    growth_status text DEFAULT 'NORMAL'::text NOT NULL,
    vitamin_a_given boolean DEFAULT false NOT NULL,
    pmt_received boolean DEFAULT false NOT NULL,
    immunization_type text,
    kader_notes text,
    created_at timestamp with time zone DEFAULT now() NOT NULL,
    updated_at timestamp with time zone DEFAULT now() NOT NULL,
    CONSTRAINT child_growth_records_growth_status_check CHECK ((growth_status = ANY (ARRAY['PENDING_REVIEW'::text, 'NORMAL'::text, 'UNDERWEIGHT'::text, 'RISK_STUNTING'::text, 'SEVERELY_STUNTED'::text, 'WASTED'::text, 'OVERWEIGHT'::text]))),
    CONSTRAINT child_growth_records_measurement_posture_check CHECK ((measurement_posture = ANY (ARRAY['TELENTANG'::text, 'BERDIRI'::text])))
);


ALTER TABLE public.child_growth_records OWNER TO postgres;

--
-- Name: citizen_posyandu_memberships; Type: TABLE; Schema: public; Owner: postgres
--

CREATE TABLE public.citizen_posyandu_memberships (
    id uuid DEFAULT gen_random_uuid() NOT NULL,
    user_id uuid NOT NULL,
    posyandu_id uuid NOT NULL,
    household_id uuid,
    notify_events boolean DEFAULT true NOT NULL,
    notify_schedule boolean DEFAULT true NOT NULL,
    status text DEFAULT 'active'::text NOT NULL,
    joined_at timestamp with time zone DEFAULT now() NOT NULL,
    updated_at timestamp with time zone DEFAULT now() NOT NULL,
    CONSTRAINT citizen_posyandu_memberships_status_check CHECK ((status = ANY (ARRAY['active'::text, 'unsubscribed'::text])))
);


ALTER TABLE public.citizen_posyandu_memberships OWNER TO postgres;

--
-- Name: civic_feedback; Type: TABLE; Schema: public; Owner: postgres
--

CREATE TABLE public.civic_feedback (
    id uuid DEFAULT gen_random_uuid() NOT NULL,
    citizen_user_id uuid NOT NULL,
    claim_id uuid,
    message text NOT NULL,
    status text DEFAULT 'open'::text NOT NULL,
    resolved_by uuid,
    resolved_at timestamp with time zone,
    created_at timestamp with time zone DEFAULT now() NOT NULL,
    CONSTRAINT civic_feedback_message_check CHECK ((length(btrim(message)) > 0)),
    CONSTRAINT civic_feedback_status_check CHECK ((status = ANY (ARRAY['open'::text, 'resolved'::text])))
);


ALTER TABLE public.civic_feedback OWNER TO postgres;

--
-- Name: claim_events; Type: TABLE; Schema: public; Owner: postgres
--

CREATE TABLE public.claim_events (
    id uuid DEFAULT gen_random_uuid() NOT NULL,
    claim_id uuid NOT NULL,
    from_status text,
    to_status text NOT NULL,
    actor_user_id uuid NOT NULL,
    reason text,
    created_at timestamp with time zone DEFAULT now() NOT NULL
);


ALTER TABLE public.claim_events OWNER TO postgres;

--
-- Name: claims; Type: TABLE; Schema: public; Owner: postgres
--

CREATE TABLE public.claims (
    id uuid DEFAULT gen_random_uuid() NOT NULL,
    program_id uuid NOT NULL,
    citizen_user_id uuid NOT NULL,
    registration_case_id uuid,
    status text DEFAULT 'submitted'::text NOT NULL,
    eligibility_reason text,
    decided_by uuid,
    decided_at timestamp with time zone,
    created_at timestamp with time zone DEFAULT now() NOT NULL,
    updated_at timestamp with time zone DEFAULT now() NOT NULL,
    household_id uuid,
    CONSTRAINT claims_status_check CHECK ((status = ANY (ARRAY['submitted'::text, 'under_review'::text, 'approved'::text, 'rejected'::text, 'cancelled'::text])))
);


ALTER TABLE public.claims OWNER TO postgres;

--
-- Name: delivery_capacity_days; Type: TABLE; Schema: public; Owner: postgres
--

CREATE TABLE public.delivery_capacity_days (
    service_date date NOT NULL,
    rt_code text DEFAULT 'all'::text NOT NULL,
    daily_limit integer DEFAULT 10 NOT NULL,
    booked_count integer DEFAULT 0 NOT NULL,
    CONSTRAINT delivery_capacity_days_booked_count_check CHECK ((booked_count >= 0)),
    CONSTRAINT delivery_capacity_days_check CHECK ((booked_count <= daily_limit)),
    CONSTRAINT delivery_capacity_days_daily_limit_check CHECK ((daily_limit > 0))
);


ALTER TABLE public.delivery_capacity_days OWNER TO postgres;

--
-- Name: delivery_tasks; Type: TABLE; Schema: public; Owner: postgres
--

CREATE TABLE public.delivery_tasks (
    id uuid DEFAULT gen_random_uuid() NOT NULL,
    fulfillment_id uuid NOT NULL,
    assigned_kader_user_id uuid,
    scheduled_date date,
    rt_code text DEFAULT 'RT 01'::text NOT NULL,
    attempt_count integer DEFAULT 0 NOT NULL,
    last_attempt_note text,
    created_at timestamp with time zone DEFAULT now() NOT NULL,
    updated_at timestamp with time zone DEFAULT now() NOT NULL,
    CONSTRAINT delivery_tasks_attempt_count_check CHECK ((attempt_count >= 0))
);


ALTER TABLE public.delivery_tasks OWNER TO postgres;

--
-- Name: field_reports; Type: TABLE; Schema: public; Owner: postgres
--

CREATE TABLE public.field_reports (
    id uuid DEFAULT gen_random_uuid() NOT NULL,
    task_id uuid NOT NULL,
    submitted_by uuid NOT NULL,
    outcome text NOT NULL,
    followup text NOT NULL,
    note text,
    submitted_at timestamp with time zone DEFAULT now() NOT NULL,
    CONSTRAINT field_reports_followup_check CHECK (((char_length(btrim(followup)) >= 2) AND (char_length(btrim(followup)) <= 240))),
    CONSTRAINT field_reports_note_check CHECK ((char_length(note) <= 500)),
    CONSTRAINT field_reports_outcome_check CHECK ((outcome = ANY (ARRAY['met'::text, 'reschedule'::text, 'not_met'::text, 'refer_to_professional'::text])))
);


ALTER TABLE public.field_reports OWNER TO postgres;

--
-- Name: fulfillments; Type: TABLE; Schema: public; Owner: postgres
--

CREATE TABLE public.fulfillments (
    id uuid DEFAULT gen_random_uuid() NOT NULL,
    claim_id uuid NOT NULL,
    method text NOT NULL,
    status text NOT NULL,
    handed_over_by uuid,
    handed_over_at timestamp with time zone,
    confirmed_at timestamp with time zone,
    evidence_note text,
    created_at timestamp with time zone DEFAULT now() NOT NULL,
    updated_at timestamp with time zone DEFAULT now() NOT NULL,
    CONSTRAINT fulfillments_check CHECK ((((method = 'pickup'::text) AND (status = ANY (ARRAY['pickup_scheduled'::text, 'handed_over'::text, 'confirmed'::text, 'disputed'::text]))) OR ((method = 'delivery'::text) AND (status = ANY (ARRAY['delivery_requested'::text, 'delivery_queued'::text, 'delivery_assigned'::text, 'dispatched'::text, 'delivery_failed_reattempt'::text, 'handed_over'::text, 'confirmed'::text, 'disputed'::text]))))),
    CONSTRAINT fulfillments_method_check CHECK ((method = ANY (ARRAY['pickup'::text, 'delivery'::text]))),
    CONSTRAINT fulfillments_status_check CHECK ((status = ANY (ARRAY['pickup_scheduled'::text, 'delivery_requested'::text, 'delivery_queued'::text, 'delivery_assigned'::text, 'dispatched'::text, 'delivery_failed_reattempt'::text, 'handed_over'::text, 'confirmed'::text, 'disputed'::text])))
);


ALTER TABLE public.fulfillments OWNER TO postgres;

--
-- Name: household_accounts; Type: TABLE; Schema: public; Owner: postgres
--

CREATE TABLE public.household_accounts (
    user_id uuid NOT NULL,
    household_id uuid NOT NULL
);


ALTER TABLE public.household_accounts OWNER TO postgres;

--
-- Name: household_members; Type: TABLE; Schema: public; Owner: postgres
--

CREATE TABLE public.household_members (
    id uuid DEFAULT gen_random_uuid() NOT NULL,
    household_id uuid NOT NULL,
    user_id uuid,
    nik text NOT NULL,
    full_name text NOT NULL,
    relationship text NOT NULL,
    gender text NOT NULL,
    birth_place text,
    birth_date date NOT NULL,
    blood_type text,
    religion text,
    education text,
    occupation text,
    phone text,
    email text,
    bpjs_number text,
    is_pregnant boolean DEFAULT false NOT NULL,
    pregnancy_trimester integer,
    is_disability boolean DEFAULT false NOT NULL,
    disability_type text,
    qr_token text DEFAULT ('DARABARU-WARGA-'::text || upper(replace((gen_random_uuid())::text, '-'::text, ''::text))),
    created_at timestamp with time zone DEFAULT now() NOT NULL,
    updated_at timestamp with time zone DEFAULT now() NOT NULL,
    is_proxy boolean DEFAULT false NOT NULL,
    claim_token text DEFAULT ('DB-'::text || upper(substr(replace((gen_random_uuid())::text, '-'::text, ''::text), 1, 8))),
    claimed_at timestamp with time zone,
    claimed_by_user_id uuid,
    nik_cipher bytea,
    nik_lookup bytea,
    CONSTRAINT household_members_blood_type_check CHECK ((blood_type = ANY (ARRAY['A'::text, 'B'::text, 'AB'::text, 'O'::text, 'tidak_tahu'::text]))),
    CONSTRAINT household_members_gender_check CHECK ((gender = ANY (ARRAY['L'::text, 'P'::text]))),
    CONSTRAINT household_members_relationship_check CHECK ((relationship = ANY (ARRAY['kepala_keluarga'::text, 'istri'::text, 'suami'::text, 'anak'::text, 'orang_tua'::text, 'mertua'::text, 'famili_lain'::text, 'lainnya'::text])))
);


ALTER TABLE public.household_members OWNER TO postgres;

--
-- Name: household_requests; Type: TABLE; Schema: public; Owner: postgres
--

CREATE TABLE public.household_requests (
    id uuid DEFAULT gen_random_uuid() NOT NULL,
    household_id uuid NOT NULL,
    kind text NOT NULL,
    email text NOT NULL,
    applicant uuid,
    status text DEFAULT 'pending'::text NOT NULL,
    created_at timestamp with time zone DEFAULT now() NOT NULL,
    decided_at timestamp with time zone,
    CONSTRAINT household_requests_kind_check CHECK ((kind = ANY (ARRAY['invite'::text, 'code'::text]))),
    CONSTRAINT household_requests_status_check CHECK ((status = ANY (ARRAY['pending'::text, 'accepted'::text, 'declined'::text])))
);


ALTER TABLE public.household_requests OWNER TO postgres;

--
-- Name: households; Type: TABLE; Schema: public; Owner: postgres
--

CREATE TABLE public.households (
    id uuid DEFAULT gen_random_uuid() NOT NULL,
    kk_number text,
    household_code text DEFAULT ('HOUSE-'::text || upper(substr((gen_random_uuid())::text, 1, 8))),
    head_name text NOT NULL,
    head_nik text,
    address_street text NOT NULL,
    rt text NOT NULL,
    rw text NOT NULL,
    subdistrict text NOT NULL,
    district text NOT NULL,
    city text,
    postal_code text DEFAULT '15148'::text,
    house_landmark text,
    contact_phone text NOT NULL,
    primary_owner_user_id uuid,
    posyandu_id uuid,
    status text DEFAULT 'active'::text NOT NULL,
    verified_by_kader_id uuid,
    verified_at timestamp with time zone,
    created_at timestamp with time zone DEFAULT now() NOT NULL,
    updated_at timestamp with time zone DEFAULT now() NOT NULL,
    kk_cipher bytea,
    head_nik_cipher bytea,
    CONSTRAINT households_status_check CHECK ((status = ANY (ARRAY['active'::text, 'verified_by_kader'::text, 'archived'::text])))
);


ALTER TABLE public.households OWNER TO postgres;

--
-- Name: identity_options; Type: TABLE; Schema: public; Owner: postgres
--

CREATE TABLE public.identity_options (
    category text NOT NULL,
    code text NOT NULL,
    label text NOT NULL,
    "position" integer NOT NULL
);


ALTER TABLE public.identity_options OWNER TO postgres;

--
-- Name: identity_photos; Type: TABLE; Schema: public; Owner: postgres
--

CREATE TABLE public.identity_photos (
    id uuid DEFAULT gen_random_uuid() NOT NULL,
    task_id uuid NOT NULL,
    mime_type text NOT NULL,
    photo_bytes bytea NOT NULL,
    uploaded_by uuid NOT NULL,
    uploaded_at timestamp with time zone DEFAULT now() NOT NULL,
    CONSTRAINT identity_photos_mime_type_check CHECK ((mime_type = ANY (ARRAY['image/jpeg'::text, 'image/webp'::text]))),
    CONSTRAINT identity_photos_photo_bytes_check CHECK (((octet_length(photo_bytes) >= 1000) AND (octet_length(photo_bytes) <= 250000)))
);


ALTER TABLE public.identity_photos OWNER TO postgres;

--
-- Name: kader_classifications; Type: TABLE; Schema: public; Owner: postgres
--

CREATE TABLE public.kader_classifications (
    id uuid DEFAULT gen_random_uuid() NOT NULL,
    member_id uuid NOT NULL,
    type_code text NOT NULL,
    field_code text,
    effective_from date NOT NULL,
    effective_until date,
    decision_reference text NOT NULL,
    recorded_by uuid NOT NULL,
    CONSTRAINT kader_classifications_check CHECK (((effective_until IS NULL) OR (effective_until >= effective_from))),
    CONSTRAINT kader_classifications_check1 CHECK (((field_code IS NULL) OR (type_code = 'posyandu'::text))),
    CONSTRAINT kader_classifications_decision_reference_check CHECK ((length(TRIM(BOTH FROM decision_reference)) > 0))
);


ALTER TABLE public.kader_classifications OWNER TO postgres;

--
-- Name: kader_dashboard_scopes; Type: TABLE; Schema: public; Owner: postgres
--

CREATE TABLE public.kader_dashboard_scopes (
    viewer_id uuid NOT NULL,
    area_code text NOT NULL
);


ALTER TABLE public.kader_dashboard_scopes OWNER TO postgres;

--
-- Name: kader_form_submissions; Type: TABLE; Schema: public; Owner: postgres
--

CREATE TABLE public.kader_form_submissions (
    id uuid DEFAULT gen_random_uuid() NOT NULL,
    task_id uuid,
    registration_case_id uuid,
    template_id text NOT NULL,
    kader_user_id uuid NOT NULL,
    responses jsonb NOT NULL,
    summary_text text NOT NULL,
    followup_needed boolean DEFAULT false NOT NULL,
    followup_note text,
    submitted_at timestamp with time zone DEFAULT now() NOT NULL,
    photo_base64 text,
    photo_mime_type text,
    latitude numeric(10,7),
    longitude numeric(10,7),
    gps_accuracy numeric(8,2),
    photo_captured_at timestamp with time zone,
    unit_id uuid,
    event_id uuid,
    CONSTRAINT kader_form_submissions_summary_text_check CHECK ((length(btrim(summary_text)) > 0))
);


ALTER TABLE public.kader_form_submissions OWNER TO postgres;

--
-- Name: kader_form_templates; Type: TABLE; Schema: public; Owner: postgres
--

CREATE TABLE public.kader_form_templates (
    id text NOT NULL,
    title text NOT NULL,
    category text NOT NULL,
    agency text NOT NULL,
    description text NOT NULL,
    schema_json jsonb NOT NULL,
    active boolean DEFAULT true NOT NULL,
    created_at timestamp with time zone DEFAULT now() NOT NULL,
    CONSTRAINT kader_form_templates_category_check CHECK ((category = ANY (ARRAY['standar_nasional'::text, 'kota_tangerang'::text, 'spesifik_wilayah'::text])))
);


ALTER TABLE public.kader_form_templates OWNER TO postgres;

--
-- Name: kader_tasks; Type: TABLE; Schema: public; Owner: postgres
--

CREATE TABLE public.kader_tasks (
    id uuid DEFAULT gen_random_uuid() NOT NULL,
    registration_id uuid NOT NULL,
    kader_user_id uuid NOT NULL,
    assigned_by uuid NOT NULL,
    kind text NOT NULL,
    due_on date NOT NULL,
    status text DEFAULT 'assigned'::text NOT NULL,
    assigned_at timestamp with time zone DEFAULT now() NOT NULL,
    completed_at timestamp with time zone,
    CONSTRAINT kader_tasks_kind_check CHECK ((kind = ANY (ARRAY['visit'::text, 'growth_followup'::text, 'pregnancy_followup'::text]))),
    CONSTRAINT kader_tasks_status_check CHECK ((status = ANY (ARRAY['assigned'::text, 'completed'::text])))
);


ALTER TABLE public.kader_tasks OWNER TO postgres;

--
-- Name: kader_types; Type: TABLE; Schema: public; Owner: postgres
--

CREATE TABLE public.kader_types (
    code text NOT NULL,
    name text NOT NULL,
    active boolean DEFAULT false NOT NULL
);


ALTER TABLE public.kader_types OWNER TO postgres;

--
-- Name: medical_referrals; Type: TABLE; Schema: public; Owner: postgres
--

CREATE TABLE public.medical_referrals (
    id uuid DEFAULT gen_random_uuid() NOT NULL,
    referral_code text NOT NULL,
    member_id uuid NOT NULL,
    origin_posyandu_id uuid NOT NULL,
    destination_hospital_name text NOT NULL,
    hospital_type text DEFAULT 'RSUD'::text NOT NULL,
    diagnosis_category text NOT NULL,
    urgency text DEFAULT 'TINGGI'::text NOT NULL,
    clinical_notes text,
    created_by_user_id uuid,
    status text DEFAULT 'ISSUED'::text NOT NULL,
    created_at timestamp with time zone DEFAULT now() NOT NULL,
    updated_at timestamp with time zone DEFAULT now() NOT NULL,
    CONSTRAINT medical_referrals_hospital_type_check CHECK ((hospital_type = ANY (ARRAY['RSUD'::text, 'RSUP'::text, 'RS_SWASTA'::text, 'PUSKESMAS_RAWAT_INAP'::text]))),
    CONSTRAINT medical_referrals_status_check CHECK ((status = ANY (ARRAY['ISSUED'::text, 'ACCEPTED_BY_HOSPITAL'::text, 'UNDER_TREATMENT'::text, 'COMPLETED'::text, 'CANCELLED'::text]))),
    CONSTRAINT medical_referrals_urgency_check CHECK ((urgency = ANY (ARRAY['MENDESAK_DARURAT'::text, 'TINGGI'::text, 'SEDANG'::text])))
);


ALTER TABLE public.medical_referrals OWNER TO postgres;

--
-- Name: posyandu_attendance_logs; Type: TABLE; Schema: public; Owner: postgres
--

CREATE TABLE public.posyandu_attendance_logs (
    id uuid DEFAULT gen_random_uuid() NOT NULL,
    posyandu_id uuid NOT NULL,
    member_id uuid NOT NULL,
    household_id uuid NOT NULL,
    scanned_by_kader_id uuid,
    attendance_date date DEFAULT CURRENT_DATE NOT NULL,
    check_in_at timestamp with time zone DEFAULT now() NOT NULL,
    service_categories jsonb DEFAULT '["balita"]'::jsonb,
    notes text,
    created_at timestamp with time zone DEFAULT now() NOT NULL,
    event_id uuid
);


ALTER TABLE public.posyandu_attendance_logs OWNER TO postgres;

--
-- Name: posyandu_events; Type: TABLE; Schema: public; Owner: postgres
--

CREATE TABLE public.posyandu_events (
    id uuid DEFAULT gen_random_uuid() NOT NULL,
    posyandu_id uuid NOT NULL,
    title text NOT NULL,
    description text,
    event_type text DEFAULT 'pelayanan_rutin'::text NOT NULL,
    event_date date NOT NULL,
    start_time text DEFAULT '08:00'::text NOT NULL,
    end_time text DEFAULT '11:30'::text NOT NULL,
    location_note text DEFAULT 'Balai Warga Posyandu'::text,
    linked_template_id text DEFAULT 'kader_posyandu_ilp'::text,
    status text DEFAULT 'scheduled'::text NOT NULL,
    created_by uuid,
    created_at timestamp with time zone DEFAULT now() NOT NULL,
    updated_at timestamp with time zone DEFAULT now() NOT NULL,
    CONSTRAINT posyandu_events_event_type_check CHECK ((event_type = ANY (ARRAY['pelayanan_rutin'::text, 'imunisasi_pmt'::text, 'kelas_ibu_hamil'::text, 'lansia_ptm'::text, 'kunjungan_khusus'::text]))),
    CONSTRAINT posyandu_events_status_check CHECK ((status = ANY (ARRAY['scheduled'::text, 'ongoing'::text, 'completed'::text, 'cancelled'::text])))
);


ALTER TABLE public.posyandu_events OWNER TO postgres;

--
-- Name: posyandu_form_settings; Type: TABLE; Schema: public; Owner: postgres
--

CREATE TABLE public.posyandu_form_settings (
    unit_id uuid NOT NULL,
    template_id text NOT NULL,
    enabled boolean NOT NULL,
    changed_by uuid NOT NULL,
    changed_at timestamp with time zone DEFAULT now() NOT NULL
);


ALTER TABLE public.posyandu_form_settings OWNER TO postgres;

--
-- Name: posyandu_kader_members; Type: TABLE; Schema: public; Owner: postgres
--

CREATE TABLE public.posyandu_kader_members (
    id uuid DEFAULT gen_random_uuid() NOT NULL,
    posyandu_id uuid NOT NULL,
    user_id uuid,
    full_name text NOT NULL,
    nik text,
    email text NOT NULL,
    phone text NOT NULL,
    role text DEFAULT 'kader'::text NOT NULL,
    sk_number text,
    sk_date date,
    is_trained boolean DEFAULT true,
    status text DEFAULT 'active'::text NOT NULL,
    approved_by_leader boolean DEFAULT false,
    approved_at timestamp with time zone,
    created_at timestamp with time zone DEFAULT now() NOT NULL,
    updated_at timestamp with time zone DEFAULT now() NOT NULL,
    deactivation_reason text,
    deactivation_requested_at timestamp with time zone,
    deactivation_requested_by uuid,
    deactivation_reviewed_at timestamp with time zone,
    deactivation_reviewed_by uuid,
    deactivation_review_note text,
    CONSTRAINT posyandu_kader_members_role_check CHECK ((role = ANY (ARRAY['ketua'::text, 'sekretaris'::text, 'bendahara'::text, 'kader_posyandu'::text, 'jumantik'::text]))),
    CONSTRAINT posyandu_kader_members_status_check CHECK ((status = ANY (ARRAY['pending'::text, 'active'::text, 'inactive'::text, 'rejected'::text])))
);


ALTER TABLE public.posyandu_kader_members OWNER TO postgres;

--
-- Name: posyandu_notifications; Type: TABLE; Schema: public; Owner: postgres
--

CREATE TABLE public.posyandu_notifications (
    id uuid DEFAULT gen_random_uuid() NOT NULL,
    posyandu_id uuid NOT NULL,
    event_id uuid,
    kind text DEFAULT 'event_announcement'::text NOT NULL,
    title text NOT NULL,
    body text NOT NULL,
    event_date date,
    open_hours text,
    created_by uuid,
    created_at timestamp with time zone DEFAULT now() NOT NULL,
    CONSTRAINT posyandu_notifications_kind_check CHECK ((kind = ANY (ARRAY['event_announcement'::text, 'schedule_update'::text, 'open_status'::text, 'gmaps_update'::text])))
);


ALTER TABLE public.posyandu_notifications OWNER TO postgres;

--
-- Name: posyandu_operational_sessions; Type: TABLE; Schema: public; Owner: postgres
--

CREATE TABLE public.posyandu_operational_sessions (
    id uuid DEFAULT gen_random_uuid() NOT NULL,
    posyandu_id uuid NOT NULL,
    opened_by_user_id uuid NOT NULL,
    session_date date DEFAULT CURRENT_DATE NOT NULL,
    session_name text DEFAULT 'Penimbangan Balita Bulanan'::text NOT NULL,
    session_status text DEFAULT 'open'::text NOT NULL,
    total_measured integer DEFAULT 0 NOT NULL,
    opened_at timestamp with time zone DEFAULT now() NOT NULL,
    closed_at timestamp with time zone,
    created_at timestamp with time zone DEFAULT now() NOT NULL,
    updated_at timestamp with time zone DEFAULT now() NOT NULL,
    CONSTRAINT posyandu_operational_sessions_session_status_check CHECK ((session_status = ANY (ARRAY['open'::text, 'closed'::text, 'archived'::text])))
);


ALTER TABLE public.posyandu_operational_sessions OWNER TO postgres;

--
-- Name: posyandu_service_fields; Type: TABLE; Schema: public; Owner: postgres
--

CREATE TABLE public.posyandu_service_fields (
    code text NOT NULL,
    name text NOT NULL
);


ALTER TABLE public.posyandu_service_fields OWNER TO postgres;

--
-- Name: posyandu_units; Type: TABLE; Schema: public; Owner: postgres
--

CREATE TABLE public.posyandu_units (
    id uuid DEFAULT gen_random_uuid() NOT NULL,
    name text NOT NULL,
    code text,
    strata text DEFAULT 'madya'::text,
    city text DEFAULT 'Kota Tangerang'::text NOT NULL,
    district text DEFAULT 'Cipondoh'::text NOT NULL,
    subdistrict text DEFAULT 'Cipondoh Indah'::text NOT NULL,
    rw text NOT NULL,
    rt text,
    address text NOT NULL,
    bank_name text DEFAULT 'Bank BJB'::text,
    bank_account_number text,
    bank_account_holder text,
    leader_user_id uuid,
    leader_name text NOT NULL,
    leader_phone text NOT NULL,
    leader_email text,
    status text DEFAULT 'pending'::text NOT NULL,
    verified_by uuid,
    verified_at timestamp with time zone,
    verification_notes text,
    operational_schedule text DEFAULT 'Setiap Selasa Minggu Kedua'::text,
    target_sasaran jsonb DEFAULT '{"bumil": 12, "balita": 54, "lansia": 40}'::jsonb,
    sarpras_inventory jsonb DEFAULT '{"buku_kia": 50, "pita_lila": 5, "stadiometer": 1, "infantometer": 1, "timbangan_dacin": 1, "timbangan_digital": 1, "tensimeter_digital": 2}'::jsonb,
    created_at timestamp with time zone DEFAULT now() NOT NULL,
    updated_at timestamp with time zone DEFAULT now() NOT NULL,
    latitude double precision DEFAULT '-6.185265'::numeric,
    longitude double precision DEFAULT 106.678120,
    google_maps_url text DEFAULT 'https://maps.google.com/?q=-6.185265,106.678120'::text,
    photo_url text,
    photo_base64 text,
    village_code text,
    open_days text DEFAULT 'Selasa Minggu Ke-2 & Ke-4'::text,
    open_time text DEFAULT '08:00'::text,
    close_time text DEFAULT '11:30'::text,
    is_open_now boolean DEFAULT false,
    gmaps_rating numeric(2,1) DEFAULT 4.9,
    gmaps_reviews_count integer DEFAULT 28,
    last_gmaps_synced_at timestamp with time zone DEFAULT now(),
    CONSTRAINT posyandu_units_status_check CHECK ((status = ANY (ARRAY['pending'::text, 'verified'::text, 'rejected'::text]))),
    CONSTRAINT posyandu_units_strata_check CHECK ((strata = ANY (ARRAY['pratama'::text, 'madya'::text, 'purnama'::text, 'mandiri'::text])))
);


ALTER TABLE public.posyandu_units OWNER TO postgres;

--
-- Name: privacy_notices; Type: TABLE; Schema: public; Owner: postgres
--

CREATE TABLE public.privacy_notices (
    version text NOT NULL,
    title text NOT NULL,
    body text NOT NULL,
    published_at timestamp with time zone,
    created_at timestamp with time zone DEFAULT now() NOT NULL
);


ALTER TABLE public.privacy_notices OWNER TO postgres;

--
-- Name: program_resources; Type: TABLE; Schema: public; Owner: postgres
--

CREATE TABLE public.program_resources (
    id uuid DEFAULT gen_random_uuid() NOT NULL,
    program_id uuid NOT NULL,
    source_kind text NOT NULL,
    description text NOT NULL,
    committed_quantity numeric(14,2) NOT NULL,
    received_quantity numeric(14,2) DEFAULT 0 NOT NULL,
    unit_label text NOT NULL,
    evidence_reference text,
    verified_by uuid,
    verified_at timestamp with time zone,
    created_at timestamp with time zone DEFAULT now() NOT NULL,
    CONSTRAINT program_resources_check CHECK ((received_quantity <= committed_quantity)),
    CONSTRAINT program_resources_committed_quantity_check CHECK ((committed_quantity > (0)::numeric)),
    CONSTRAINT program_resources_received_quantity_check CHECK ((received_quantity >= (0)::numeric)),
    CONSTRAINT program_resources_source_kind_check CHECK ((source_kind = ANY (ARRAY['money'::text, 'goods'::text, 'service'::text])))
);


ALTER TABLE public.program_resources OWNER TO postgres;

--
-- Name: program_stock_movements; Type: TABLE; Schema: public; Owner: postgres
--

CREATE TABLE public.program_stock_movements (
    id uuid DEFAULT gen_random_uuid() NOT NULL,
    program_id uuid NOT NULL,
    program_resource_id uuid,
    movement_kind text NOT NULL,
    quantity integer NOT NULL,
    fulfillment_id uuid,
    actor_user_id uuid NOT NULL,
    factual_note text NOT NULL,
    evidence_reference text,
    created_at timestamp with time zone DEFAULT now() NOT NULL,
    CONSTRAINT program_stock_movements_factual_note_check CHECK ((length(btrim(factual_note)) > 0)),
    CONSTRAINT program_stock_movements_movement_kind_check CHECK ((movement_kind = ANY (ARRAY['received'::text, 'adjusted_in'::text, 'adjusted_out'::text, 'handed_over'::text, 'returned'::text]))),
    CONSTRAINT program_stock_movements_quantity_check CHECK ((quantity > 0))
);


ALTER TABLE public.program_stock_movements OWNER TO postgres;

--
-- Name: programs; Type: TABLE; Schema: public; Owner: postgres
--

CREATE TABLE public.programs (
    id uuid DEFAULT gen_random_uuid() NOT NULL,
    dewan_user_id uuid,
    title text NOT NULL,
    benefit_description text NOT NULL,
    area_code text NOT NULL,
    eligibility_text text NOT NULL,
    benefit_unit_label text DEFAULT 'paket'::text NOT NULL,
    total_quota integer NOT NULL,
    reserved_quota integer DEFAULT 0 NOT NULL,
    fulfilled_quota integer DEFAULT 0 NOT NULL,
    status text DEFAULT 'published'::text NOT NULL,
    starts_at timestamp with time zone DEFAULT now() NOT NULL,
    ends_at timestamp with time zone DEFAULT (now() + '90 days'::interval) NOT NULL,
    approved_by uuid,
    approved_at timestamp with time zone,
    created_at timestamp with time zone DEFAULT now() NOT NULL,
    updated_at timestamp with time zone DEFAULT now() NOT NULL,
    target_audience text DEFAULT 'warga'::text NOT NULL,
    claim_scope text DEFAULT 'per_household'::text NOT NULL,
    CONSTRAINT programs_check CHECK ((ends_at > starts_at)),
    CONSTRAINT programs_check1 CHECK (((reserved_quota + fulfilled_quota) <= total_quota)),
    CONSTRAINT programs_claim_scope_check CHECK ((claim_scope = ANY (ARRAY['per_user'::text, 'per_household'::text]))),
    CONSTRAINT programs_fulfilled_quota_check CHECK ((fulfilled_quota >= 0)),
    CONSTRAINT programs_reserved_quota_check CHECK ((reserved_quota >= 0)),
    CONSTRAINT programs_status_check CHECK ((status = ANY (ARRAY['draft'::text, 'review'::text, 'approved'::text, 'published'::text, 'paused'::text, 'closed'::text]))),
    CONSTRAINT programs_target_audience_check CHECK ((target_audience = ANY (ARRAY['warga'::text, 'kader'::text]))),
    CONSTRAINT programs_total_quota_check CHECK ((total_quota > 0))
);


ALTER TABLE public.programs OWNER TO postgres;

--
-- Name: qr_issues; Type: TABLE; Schema: public; Owner: postgres
--

CREATE TABLE public.qr_issues (
    id bigint NOT NULL,
    purpose text NOT NULL,
    registration_id uuid NOT NULL,
    area_code text NOT NULL,
    issued_at timestamp with time zone NOT NULL,
    expires_at timestamp with time zone NOT NULL,
    consumed_at timestamp with time zone,
    replaced_at timestamp with time zone,
    CONSTRAINT qr_issues_purpose_check CHECK ((purpose = 'identity_verify'::text))
);


ALTER TABLE public.qr_issues OWNER TO postgres;

--
-- Name: qr_issues_id_seq; Type: SEQUENCE; Schema: public; Owner: postgres
--

ALTER TABLE public.qr_issues ALTER COLUMN id ADD GENERATED ALWAYS AS IDENTITY (
    SEQUENCE NAME public.qr_issues_id_seq
    START WITH 1
    INCREMENT BY 1
    NO MINVALUE
    NO MAXVALUE
    CACHE 1
);


--
-- Name: service_areas; Type: TABLE; Schema: public; Owner: postgres
--

CREATE TABLE public.service_areas (
    code text NOT NULL,
    name text NOT NULL,
    kind text NOT NULL,
    parent_code text,
    active boolean DEFAULT true NOT NULL,
    created_at timestamp with time zone DEFAULT now() NOT NULL,
    CONSTRAINT service_areas_kind_check CHECK ((kind = ANY (ARRAY['city'::text, 'district'::text, 'village'::text])))
);


ALTER TABLE public.service_areas OWNER TO postgres;

--
-- Name: unit_form_mandates; Type: TABLE; Schema: public; Owner: postgres
--

CREATE TABLE public.unit_form_mandates (
    unit_id uuid NOT NULL,
    officer_id uuid NOT NULL,
    enabled boolean NOT NULL,
    changed_by uuid NOT NULL,
    changed_at timestamp with time zone DEFAULT now() NOT NULL
);


ALTER TABLE public.unit_form_mandates OWNER TO postgres;

--
-- Name: unit_input_permissions; Type: TABLE; Schema: public; Owner: postgres
--

CREATE TABLE public.unit_input_permissions (
    unit_id uuid NOT NULL,
    kader_id uuid NOT NULL,
    enabled boolean NOT NULL,
    changed_by uuid NOT NULL,
    changed_at timestamp with time zone DEFAULT now() NOT NULL
);


ALTER TABLE public.unit_input_permissions OWNER TO postgres;

--
-- Name: v_kader_form_stats; Type: VIEW; Schema: public; Owner: postgres
--

CREATE VIEW public.v_kader_form_stats AS
 SELECT t.id AS template_id,
    t.title AS template_title,
    t.agency,
    t.category,
    (count(s.id))::integer AS total_submitted,
    (count(s.photo_base64))::integer AS with_photo,
    (count(s.latitude))::integer AS with_gps,
    (count(
        CASE
            WHEN s.followup_needed THEN 1
            ELSE NULL::integer
        END))::integer AS followup_needed_count,
    max(s.submitted_at) AS last_submitted_at
   FROM (public.kader_form_templates t
     LEFT JOIN public.kader_form_submissions s ON ((t.id = s.template_id)))
  GROUP BY t.id, t.title, t.agency, t.category
  ORDER BY ((count(s.id))::integer) DESC, t.title;


ALTER VIEW public.v_kader_form_stats OWNER TO postgres;

--
-- Name: verified_partner_hospitals; Type: TABLE; Schema: public; Owner: postgres
--

CREATE TABLE public.verified_partner_hospitals (
    id uuid DEFAULT gen_random_uuid() NOT NULL,
    name text NOT NULL,
    hospital_type text DEFAULT 'RSUD'::text NOT NULL,
    city text DEFAULT 'Kota Tangerang'::text NOT NULL,
    address text NOT NULL,
    emergency_hotline text,
    specialized_services text[] DEFAULT ARRAY['Poli Tumbuh Kembang'::text, 'Klinik Gizi Anak'::text, 'IGD 24 Jam'::text],
    is_active boolean DEFAULT true NOT NULL,
    created_at timestamp with time zone DEFAULT now() NOT NULL
);


ALTER TABLE public.verified_partner_hospitals OWNER TO postgres;

--
-- Name: identity_access_log identity_access_log_pkey; Type: CONSTRAINT; Schema: private; Owner: postgres
--

ALTER TABLE ONLY private.identity_access_log
    ADD CONSTRAINT identity_access_log_pkey PRIMARY KEY (id);


--
-- Name: identity_key identity_key_pkey; Type: CONSTRAINT; Schema: private; Owner: postgres
--

ALTER TABLE ONLY private.identity_key
    ADD CONSTRAINT identity_key_pkey PRIMARY KEY (id);


--
-- Name: identity_profiles identity_profiles_pkey; Type: CONSTRAINT; Schema: private; Owner: postgres
--

ALTER TABLE ONLY private.identity_profiles
    ADD CONSTRAINT identity_profiles_pkey PRIMARY KEY (user_id);


--
-- Name: identity_readers identity_readers_pkey; Type: CONSTRAINT; Schema: private; Owner: postgres
--

ALTER TABLE ONLY private.identity_readers
    ADD CONSTRAINT identity_readers_pkey PRIMARY KEY (user_id);


--
-- Name: account_roles account_roles_pkey; Type: CONSTRAINT; Schema: public; Owner: postgres
--

ALTER TABLE ONLY public.account_roles
    ADD CONSTRAINT account_roles_pkey PRIMARY KEY (user_id, role_code);


--
-- Name: audit_events audit_events_pkey; Type: CONSTRAINT; Schema: public; Owner: postgres
--

ALTER TABLE ONLY public.audit_events
    ADD CONSTRAINT audit_events_pkey PRIMARY KEY (id);


--
-- Name: case_edit_events case_edit_events_pkey; Type: CONSTRAINT; Schema: public; Owner: postgres
--

ALTER TABLE ONLY public.case_edit_events
    ADD CONSTRAINT case_edit_events_pkey PRIMARY KEY (id);


--
-- Name: case_qr_tokens case_qr_tokens_issue_id_key; Type: CONSTRAINT; Schema: public; Owner: postgres
--

ALTER TABLE ONLY public.case_qr_tokens
    ADD CONSTRAINT case_qr_tokens_issue_id_key UNIQUE (issue_id);


--
-- Name: case_qr_tokens case_qr_tokens_pkey; Type: CONSTRAINT; Schema: public; Owner: postgres
--

ALTER TABLE ONLY public.case_qr_tokens
    ADD CONSTRAINT case_qr_tokens_pkey PRIMARY KEY (token);


--
-- Name: child_growth_records child_growth_records_pkey; Type: CONSTRAINT; Schema: public; Owner: postgres
--

ALTER TABLE ONLY public.child_growth_records
    ADD CONSTRAINT child_growth_records_pkey PRIMARY KEY (id);


--
-- Name: citizen_posyandu_memberships citizen_posyandu_memberships_pkey; Type: CONSTRAINT; Schema: public; Owner: postgres
--

ALTER TABLE ONLY public.citizen_posyandu_memberships
    ADD CONSTRAINT citizen_posyandu_memberships_pkey PRIMARY KEY (id);


--
-- Name: citizen_posyandu_memberships citizen_posyandu_memberships_user_id_posyandu_id_key; Type: CONSTRAINT; Schema: public; Owner: postgres
--

ALTER TABLE ONLY public.citizen_posyandu_memberships
    ADD CONSTRAINT citizen_posyandu_memberships_user_id_posyandu_id_key UNIQUE (user_id, posyandu_id);


--
-- Name: civic_feedback civic_feedback_pkey; Type: CONSTRAINT; Schema: public; Owner: postgres
--

ALTER TABLE ONLY public.civic_feedback
    ADD CONSTRAINT civic_feedback_pkey PRIMARY KEY (id);


--
-- Name: claim_events claim_events_pkey; Type: CONSTRAINT; Schema: public; Owner: postgres
--

ALTER TABLE ONLY public.claim_events
    ADD CONSTRAINT claim_events_pkey PRIMARY KEY (id);


--
-- Name: claims claims_pkey; Type: CONSTRAINT; Schema: public; Owner: postgres
--

ALTER TABLE ONLY public.claims
    ADD CONSTRAINT claims_pkey PRIMARY KEY (id);


--
-- Name: claims claims_program_id_citizen_user_id_key; Type: CONSTRAINT; Schema: public; Owner: postgres
--

ALTER TABLE ONLY public.claims
    ADD CONSTRAINT claims_program_id_citizen_user_id_key UNIQUE (program_id, citizen_user_id);


--
-- Name: delivery_capacity_days delivery_capacity_days_pkey; Type: CONSTRAINT; Schema: public; Owner: postgres
--

ALTER TABLE ONLY public.delivery_capacity_days
    ADD CONSTRAINT delivery_capacity_days_pkey PRIMARY KEY (service_date, rt_code);


--
-- Name: delivery_tasks delivery_tasks_fulfillment_id_key; Type: CONSTRAINT; Schema: public; Owner: postgres
--

ALTER TABLE ONLY public.delivery_tasks
    ADD CONSTRAINT delivery_tasks_fulfillment_id_key UNIQUE (fulfillment_id);


--
-- Name: delivery_tasks delivery_tasks_pkey; Type: CONSTRAINT; Schema: public; Owner: postgres
--

ALTER TABLE ONLY public.delivery_tasks
    ADD CONSTRAINT delivery_tasks_pkey PRIMARY KEY (id);


--
-- Name: field_reports field_reports_pkey; Type: CONSTRAINT; Schema: public; Owner: postgres
--

ALTER TABLE ONLY public.field_reports
    ADD CONSTRAINT field_reports_pkey PRIMARY KEY (id);


--
-- Name: field_reports field_reports_task_id_key; Type: CONSTRAINT; Schema: public; Owner: postgres
--

ALTER TABLE ONLY public.field_reports
    ADD CONSTRAINT field_reports_task_id_key UNIQUE (task_id);


--
-- Name: fulfillments fulfillments_claim_id_key; Type: CONSTRAINT; Schema: public; Owner: postgres
--

ALTER TABLE ONLY public.fulfillments
    ADD CONSTRAINT fulfillments_claim_id_key UNIQUE (claim_id);


--
-- Name: fulfillments fulfillments_pkey; Type: CONSTRAINT; Schema: public; Owner: postgres
--

ALTER TABLE ONLY public.fulfillments
    ADD CONSTRAINT fulfillments_pkey PRIMARY KEY (id);


--
-- Name: household_accounts household_accounts_pkey; Type: CONSTRAINT; Schema: public; Owner: postgres
--

ALTER TABLE ONLY public.household_accounts
    ADD CONSTRAINT household_accounts_pkey PRIMARY KEY (user_id);


--
-- Name: household_members household_members_claim_token_key; Type: CONSTRAINT; Schema: public; Owner: postgres
--

ALTER TABLE ONLY public.household_members
    ADD CONSTRAINT household_members_claim_token_key UNIQUE (claim_token);


--
-- Name: household_members household_members_pkey; Type: CONSTRAINT; Schema: public; Owner: postgres
--

ALTER TABLE ONLY public.household_members
    ADD CONSTRAINT household_members_pkey PRIMARY KEY (id);


--
-- Name: household_members household_members_qr_token_key; Type: CONSTRAINT; Schema: public; Owner: postgres
--

ALTER TABLE ONLY public.household_members
    ADD CONSTRAINT household_members_qr_token_key UNIQUE (qr_token);


--
-- Name: household_requests household_requests_pkey; Type: CONSTRAINT; Schema: public; Owner: postgres
--

ALTER TABLE ONLY public.household_requests
    ADD CONSTRAINT household_requests_pkey PRIMARY KEY (id);


--
-- Name: households households_household_code_key; Type: CONSTRAINT; Schema: public; Owner: postgres
--

ALTER TABLE ONLY public.households
    ADD CONSTRAINT households_household_code_key UNIQUE (household_code);


--
-- Name: households households_pkey; Type: CONSTRAINT; Schema: public; Owner: postgres
--

ALTER TABLE ONLY public.households
    ADD CONSTRAINT households_pkey PRIMARY KEY (id);


--
-- Name: identity_options identity_options_pkey; Type: CONSTRAINT; Schema: public; Owner: postgres
--

ALTER TABLE ONLY public.identity_options
    ADD CONSTRAINT identity_options_pkey PRIMARY KEY (category, code);


--
-- Name: identity_photos identity_photos_pkey; Type: CONSTRAINT; Schema: public; Owner: postgres
--

ALTER TABLE ONLY public.identity_photos
    ADD CONSTRAINT identity_photos_pkey PRIMARY KEY (id);


--
-- Name: identity_photos identity_photos_task_id_key; Type: CONSTRAINT; Schema: public; Owner: postgres
--

ALTER TABLE ONLY public.identity_photos
    ADD CONSTRAINT identity_photos_task_id_key UNIQUE (task_id);


--
-- Name: kader_classifications kader_classifications_member_id_type_code_daterange_excl; Type: CONSTRAINT; Schema: public; Owner: postgres
--

ALTER TABLE ONLY public.kader_classifications
    ADD CONSTRAINT kader_classifications_member_id_type_code_daterange_excl EXCLUDE USING gist (member_id WITH =, type_code WITH =, daterange(effective_from, effective_until, '[]'::text) WITH &&);


--
-- Name: kader_classifications kader_classifications_pkey; Type: CONSTRAINT; Schema: public; Owner: postgres
--

ALTER TABLE ONLY public.kader_classifications
    ADD CONSTRAINT kader_classifications_pkey PRIMARY KEY (id);


--
-- Name: kader_dashboard_scopes kader_dashboard_scopes_pkey; Type: CONSTRAINT; Schema: public; Owner: postgres
--

ALTER TABLE ONLY public.kader_dashboard_scopes
    ADD CONSTRAINT kader_dashboard_scopes_pkey PRIMARY KEY (viewer_id, area_code);


--
-- Name: kader_form_submissions kader_form_submissions_pkey; Type: CONSTRAINT; Schema: public; Owner: postgres
--

ALTER TABLE ONLY public.kader_form_submissions
    ADD CONSTRAINT kader_form_submissions_pkey PRIMARY KEY (id);


--
-- Name: kader_form_templates kader_form_templates_pkey; Type: CONSTRAINT; Schema: public; Owner: postgres
--

ALTER TABLE ONLY public.kader_form_templates
    ADD CONSTRAINT kader_form_templates_pkey PRIMARY KEY (id);


--
-- Name: kader_tasks kader_tasks_pkey; Type: CONSTRAINT; Schema: public; Owner: postgres
--

ALTER TABLE ONLY public.kader_tasks
    ADD CONSTRAINT kader_tasks_pkey PRIMARY KEY (id);


--
-- Name: kader_types kader_types_pkey; Type: CONSTRAINT; Schema: public; Owner: postgres
--

ALTER TABLE ONLY public.kader_types
    ADD CONSTRAINT kader_types_pkey PRIMARY KEY (code);


--
-- Name: medical_referrals medical_referrals_pkey; Type: CONSTRAINT; Schema: public; Owner: postgres
--

ALTER TABLE ONLY public.medical_referrals
    ADD CONSTRAINT medical_referrals_pkey PRIMARY KEY (id);


--
-- Name: medical_referrals medical_referrals_referral_code_key; Type: CONSTRAINT; Schema: public; Owner: postgres
--

ALTER TABLE ONLY public.medical_referrals
    ADD CONSTRAINT medical_referrals_referral_code_key UNIQUE (referral_code);


--
-- Name: posyandu_attendance_logs posyandu_attendance_logs_pkey; Type: CONSTRAINT; Schema: public; Owner: postgres
--

ALTER TABLE ONLY public.posyandu_attendance_logs
    ADD CONSTRAINT posyandu_attendance_logs_pkey PRIMARY KEY (id);


--
-- Name: posyandu_events posyandu_events_pkey; Type: CONSTRAINT; Schema: public; Owner: postgres
--

ALTER TABLE ONLY public.posyandu_events
    ADD CONSTRAINT posyandu_events_pkey PRIMARY KEY (id);


--
-- Name: posyandu_form_settings posyandu_form_settings_pkey; Type: CONSTRAINT; Schema: public; Owner: postgres
--

ALTER TABLE ONLY public.posyandu_form_settings
    ADD CONSTRAINT posyandu_form_settings_pkey PRIMARY KEY (unit_id, template_id);


--
-- Name: posyandu_kader_members posyandu_kader_members_pkey; Type: CONSTRAINT; Schema: public; Owner: postgres
--

ALTER TABLE ONLY public.posyandu_kader_members
    ADD CONSTRAINT posyandu_kader_members_pkey PRIMARY KEY (id);


--
-- Name: posyandu_notifications posyandu_notifications_pkey; Type: CONSTRAINT; Schema: public; Owner: postgres
--

ALTER TABLE ONLY public.posyandu_notifications
    ADD CONSTRAINT posyandu_notifications_pkey PRIMARY KEY (id);


--
-- Name: posyandu_operational_sessions posyandu_operational_sessions_pkey; Type: CONSTRAINT; Schema: public; Owner: postgres
--

ALTER TABLE ONLY public.posyandu_operational_sessions
    ADD CONSTRAINT posyandu_operational_sessions_pkey PRIMARY KEY (id);


--
-- Name: posyandu_service_fields posyandu_service_fields_pkey; Type: CONSTRAINT; Schema: public; Owner: postgres
--

ALTER TABLE ONLY public.posyandu_service_fields
    ADD CONSTRAINT posyandu_service_fields_pkey PRIMARY KEY (code);


--
-- Name: posyandu_units posyandu_units_code_key; Type: CONSTRAINT; Schema: public; Owner: postgres
--

ALTER TABLE ONLY public.posyandu_units
    ADD CONSTRAINT posyandu_units_code_key UNIQUE (code);


--
-- Name: posyandu_units posyandu_units_pkey; Type: CONSTRAINT; Schema: public; Owner: postgres
--

ALTER TABLE ONLY public.posyandu_units
    ADD CONSTRAINT posyandu_units_pkey PRIMARY KEY (id);


--
-- Name: privacy_notices privacy_notices_pkey; Type: CONSTRAINT; Schema: public; Owner: postgres
--

ALTER TABLE ONLY public.privacy_notices
    ADD CONSTRAINT privacy_notices_pkey PRIMARY KEY (version);


--
-- Name: program_resources program_resources_pkey; Type: CONSTRAINT; Schema: public; Owner: postgres
--

ALTER TABLE ONLY public.program_resources
    ADD CONSTRAINT program_resources_pkey PRIMARY KEY (id);


--
-- Name: program_stock_movements program_stock_movements_pkey; Type: CONSTRAINT; Schema: public; Owner: postgres
--

ALTER TABLE ONLY public.program_stock_movements
    ADD CONSTRAINT program_stock_movements_pkey PRIMARY KEY (id);


--
-- Name: programs programs_pkey; Type: CONSTRAINT; Schema: public; Owner: postgres
--

ALTER TABLE ONLY public.programs
    ADD CONSTRAINT programs_pkey PRIMARY KEY (id);


--
-- Name: qr_issues qr_issues_pkey; Type: CONSTRAINT; Schema: public; Owner: postgres
--

ALTER TABLE ONLY public.qr_issues
    ADD CONSTRAINT qr_issues_pkey PRIMARY KEY (id);


--
-- Name: registration_cases registration_cases_pkey; Type: CONSTRAINT; Schema: public; Owner: postgres
--

ALTER TABLE ONLY public.registration_cases
    ADD CONSTRAINT registration_cases_pkey PRIMARY KEY (id);


--
-- Name: service_areas service_areas_pkey; Type: CONSTRAINT; Schema: public; Owner: postgres
--

ALTER TABLE ONLY public.service_areas
    ADD CONSTRAINT service_areas_pkey PRIMARY KEY (code);


--
-- Name: unit_form_mandates unit_form_mandates_pkey; Type: CONSTRAINT; Schema: public; Owner: postgres
--

ALTER TABLE ONLY public.unit_form_mandates
    ADD CONSTRAINT unit_form_mandates_pkey PRIMARY KEY (unit_id, officer_id);


--
-- Name: unit_input_permissions unit_input_permissions_pkey; Type: CONSTRAINT; Schema: public; Owner: postgres
--

ALTER TABLE ONLY public.unit_input_permissions
    ADD CONSTRAINT unit_input_permissions_pkey PRIMARY KEY (unit_id, kader_id);


--
-- Name: verified_partner_hospitals verified_partner_hospitals_pkey; Type: CONSTRAINT; Schema: public; Owner: postgres
--

ALTER TABLE ONLY public.verified_partner_hospitals
    ADD CONSTRAINT verified_partner_hospitals_pkey PRIMARY KEY (id);


--
-- Name: account_roles_referral_idx; Type: INDEX; Schema: public; Owner: postgres
--

CREATE UNIQUE INDEX account_roles_referral_idx ON public.account_roles USING btree (referral_code) WHERE (referral_code IS NOT NULL);


--
-- Name: audit_events_object_idx; Type: INDEX; Schema: public; Owner: postgres
--

CREATE INDEX audit_events_object_idx ON public.audit_events USING btree (object_type, object_id, occurred_at);


--
-- Name: case_edit_events_case_idx; Type: INDEX; Schema: public; Owner: postgres
--

CREATE INDEX case_edit_events_case_idx ON public.case_edit_events USING btree (registration_id, edited_at);


--
-- Name: case_qr_tokens_case_idx; Type: INDEX; Schema: public; Owner: postgres
--

CREATE INDEX case_qr_tokens_case_idx ON public.case_qr_tokens USING btree (registration_id, expires_at);


--
-- Name: claims_queue_idx; Type: INDEX; Schema: public; Owner: postgres
--

CREATE INDEX claims_queue_idx ON public.claims USING btree (status, created_at);


--
-- Name: household_members_hh_idx; Type: INDEX; Schema: public; Owner: postgres
--

CREATE INDEX household_members_hh_idx ON public.household_members USING btree (household_id);


--
-- Name: household_members_nik_idx; Type: INDEX; Schema: public; Owner: postgres
--

CREATE INDEX household_members_nik_idx ON public.household_members USING btree (nik);


--
-- Name: household_members_nik_lookup_idx; Type: INDEX; Schema: public; Owner: postgres
--

CREATE INDEX household_members_nik_lookup_idx ON public.household_members USING btree (nik_lookup);


--
-- Name: household_members_qr_idx; Type: INDEX; Schema: public; Owner: postgres
--

CREATE INDEX household_members_qr_idx ON public.household_members USING btree (qr_token);


--
-- Name: household_members_user_idx; Type: INDEX; Schema: public; Owner: postgres
--

CREATE INDEX household_members_user_idx ON public.household_members USING btree (user_id);


--
-- Name: household_pending_email; Type: INDEX; Schema: public; Owner: postgres
--

CREATE UNIQUE INDEX household_pending_email ON public.household_requests USING btree (household_id, email, kind) WHERE (status = 'pending'::text);


--
-- Name: households_code_idx; Type: INDEX; Schema: public; Owner: postgres
--

CREATE INDEX households_code_idx ON public.households USING btree (household_code);


--
-- Name: households_kk_idx; Type: INDEX; Schema: public; Owner: postgres
--

CREATE INDEX households_kk_idx ON public.households USING btree (kk_number);


--
-- Name: households_owner_idx; Type: INDEX; Schema: public; Owner: postgres
--

CREATE INDEX households_owner_idx ON public.households USING btree (primary_owner_user_id);


--
-- Name: households_posyandu_idx; Type: INDEX; Schema: public; Owner: postgres
--

CREATE INDEX households_posyandu_idx ON public.households USING btree (posyandu_id);


--
-- Name: idx_growth_records_member; Type: INDEX; Schema: public; Owner: postgres
--

CREATE INDEX idx_growth_records_member ON public.child_growth_records USING btree (member_id, measurement_date DESC);


--
-- Name: idx_growth_records_session; Type: INDEX; Schema: public; Owner: postgres
--

CREATE INDEX idx_growth_records_session ON public.child_growth_records USING btree (session_id);


--
-- Name: idx_growth_records_unit; Type: INDEX; Schema: public; Owner: postgres
--

CREATE INDEX idx_growth_records_unit ON public.child_growth_records USING btree (posyandu_id, measurement_date DESC);


--
-- Name: idx_household_members_claim_token; Type: INDEX; Schema: public; Owner: postgres
--

CREATE INDEX idx_household_members_claim_token ON public.household_members USING btree (claim_token);


--
-- Name: idx_posyandu_sessions_unit; Type: INDEX; Schema: public; Owner: postgres
--

CREATE INDEX idx_posyandu_sessions_unit ON public.posyandu_operational_sessions USING btree (posyandu_id, session_date DESC);


--
-- Name: idx_referrals_member; Type: INDEX; Schema: public; Owner: postgres
--

CREATE INDEX idx_referrals_member ON public.medical_referrals USING btree (member_id);


--
-- Name: idx_referrals_unit; Type: INDEX; Schema: public; Owner: postgres
--

CREATE INDEX idx_referrals_unit ON public.medical_referrals USING btree (origin_posyandu_id);


--
-- Name: kader_form_subs_case_idx; Type: INDEX; Schema: public; Owner: postgres
--

CREATE INDEX kader_form_subs_case_idx ON public.kader_form_submissions USING btree (registration_case_id);


--
-- Name: kader_form_subs_kader_idx; Type: INDEX; Schema: public; Owner: postgres
--

CREATE INDEX kader_form_subs_kader_idx ON public.kader_form_submissions USING btree (kader_user_id, submitted_at);


--
-- Name: kader_form_subs_task_idx; Type: INDEX; Schema: public; Owner: postgres
--

CREATE INDEX kader_form_subs_task_idx ON public.kader_form_submissions USING btree (task_id);


--
-- Name: kader_tasks_assignee_idx; Type: INDEX; Schema: public; Owner: postgres
--

CREATE INDEX kader_tasks_assignee_idx ON public.kader_tasks USING btree (kader_user_id, due_on);


--
-- Name: kader_tasks_one_open_idx; Type: INDEX; Schema: public; Owner: postgres
--

CREATE UNIQUE INDEX kader_tasks_one_open_idx ON public.kader_tasks USING btree (registration_id) WHERE (status = 'assigned'::text);


--
-- Name: posyandu_att_date_idx; Type: INDEX; Schema: public; Owner: postgres
--

CREATE INDEX posyandu_att_date_idx ON public.posyandu_attendance_logs USING btree (posyandu_id, attendance_date);


--
-- Name: posyandu_att_member_idx; Type: INDEX; Schema: public; Owner: postgres
--

CREATE INDEX posyandu_att_member_idx ON public.posyandu_attendance_logs USING btree (member_id);


--
-- Name: posyandu_kader_unit_idx; Type: INDEX; Schema: public; Owner: postgres
--

CREATE INDEX posyandu_kader_unit_idx ON public.posyandu_kader_members USING btree (posyandu_id);


--
-- Name: posyandu_kader_user_idx; Type: INDEX; Schema: public; Owner: postgres
--

CREATE INDEX posyandu_kader_user_idx ON public.posyandu_kader_members USING btree (user_id);


--
-- Name: posyandu_units_status_idx; Type: INDEX; Schema: public; Owner: postgres
--

CREATE INDEX posyandu_units_status_idx ON public.posyandu_units USING btree (status);


--
-- Name: posyandu_units_wilayah_idx; Type: INDEX; Schema: public; Owner: postgres
--

CREATE INDEX posyandu_units_wilayah_idx ON public.posyandu_units USING btree (district, subdistrict, rw);


--
-- Name: programs_public_idx; Type: INDEX; Schema: public; Owner: postgres
--

CREATE INDEX programs_public_idx ON public.programs USING btree (status, area_code, starts_at, ends_at);


--
-- Name: qr_issues_area_date; Type: INDEX; Schema: public; Owner: postgres
--

CREATE INDEX qr_issues_area_date ON public.qr_issues USING btree (area_code, issued_at);


--
-- Name: registration_cases_one_adult_per_owner_idx; Type: INDEX; Schema: public; Owner: postgres
--

CREATE UNIQUE INDEX registration_cases_one_adult_per_owner_idx ON public.registration_cases USING btree (owner_user_id) WHERE (person_type = 'adult'::text);


--
-- Name: registration_cases_owner_idx; Type: INDEX; Schema: public; Owner: postgres
--

CREATE INDEX registration_cases_owner_idx ON public.registration_cases USING btree (owner_user_id, created_at DESC);


--
-- Name: registration_cases_queue_idx; Type: INDEX; Schema: public; Owner: postgres
--

CREATE INDEX registration_cases_queue_idx ON public.registration_cases USING btree (status, created_at);


--
-- Name: registration_cases_retention_idx; Type: INDEX; Schema: public; Owner: postgres
--

CREATE INDEX registration_cases_retention_idx ON public.registration_cases USING btree (retention_due_at) WHERE (retention_due_at IS NOT NULL);


--
-- Name: registration_cases clear_identity_after_correction; Type: TRIGGER; Schema: public; Owner: postgres
--

CREATE TRIGGER clear_identity_after_correction BEFORE UPDATE ON public.registration_cases FOR EACH ROW EXECUTE FUNCTION private.clear_identity_after_correction();


--
-- Name: kader_form_submissions enforce_unit_form; Type: TRIGGER; Schema: public; Owner: postgres
--

CREATE TRIGGER enforce_unit_form BEFORE INSERT ON public.kader_form_submissions FOR EACH ROW EXECUTE FUNCTION public.check_unit_form_submission();


--
-- Name: case_qr_tokens qr_consumption; Type: TRIGGER; Schema: public; Owner: postgres
--

CREATE TRIGGER qr_consumption AFTER UPDATE OF consumed_at ON public.case_qr_tokens FOR EACH ROW WHEN (((old.consumed_at IS NULL) AND (new.consumed_at IS NOT NULL))) EXECUTE FUNCTION private.sync_qr_consumption();


--
-- Name: households seal_household; Type: TRIGGER; Schema: public; Owner: postgres
--

CREATE TRIGGER seal_household BEFORE INSERT OR UPDATE OF kk_number, head_nik ON public.households FOR EACH ROW EXECUTE FUNCTION private.seal_family_identity();


--
-- Name: household_members seal_member; Type: TRIGGER; Schema: public; Owner: postgres
--

CREATE TRIGGER seal_member BEFORE INSERT OR UPDATE OF nik ON public.household_members FOR EACH ROW EXECUTE FUNCTION private.seal_family_identity();


--
-- Name: posyandu_units sync_posyandu_village; Type: TRIGGER; Schema: public; Owner: postgres
--

CREATE TRIGGER sync_posyandu_village BEFORE INSERT OR UPDATE OF subdistrict, district, city, village_code ON public.posyandu_units FOR EACH ROW EXECUTE FUNCTION public.resolve_posyandu_village();


--
-- Name: claims trg_enforce_program_claim_rules; Type: TRIGGER; Schema: public; Owner: postgres
--

CREATE TRIGGER trg_enforce_program_claim_rules BEFORE INSERT ON public.claims FOR EACH ROW EXECUTE FUNCTION public.enforce_program_claim_rules();


--
-- Name: identity_profiles identity_profiles_user_id_fkey; Type: FK CONSTRAINT; Schema: private; Owner: postgres
--

ALTER TABLE ONLY private.identity_profiles
    ADD CONSTRAINT identity_profiles_user_id_fkey FOREIGN KEY (user_id) REFERENCES auth.users(id) ON DELETE CASCADE;


--
-- Name: identity_readers identity_readers_user_id_fkey; Type: FK CONSTRAINT; Schema: private; Owner: postgres
--

ALTER TABLE ONLY private.identity_readers
    ADD CONSTRAINT identity_readers_user_id_fkey FOREIGN KEY (user_id) REFERENCES auth.users(id);


--
-- Name: account_roles account_roles_granted_by_fkey; Type: FK CONSTRAINT; Schema: public; Owner: postgres
--

ALTER TABLE ONLY public.account_roles
    ADD CONSTRAINT account_roles_granted_by_fkey FOREIGN KEY (granted_by) REFERENCES auth.users(id);


--
-- Name: account_roles account_roles_user_id_fkey; Type: FK CONSTRAINT; Schema: public; Owner: postgres
--

ALTER TABLE ONLY public.account_roles
    ADD CONSTRAINT account_roles_user_id_fkey FOREIGN KEY (user_id) REFERENCES auth.users(id) ON DELETE CASCADE;


--
-- Name: audit_events audit_events_actor_user_id_fkey; Type: FK CONSTRAINT; Schema: public; Owner: postgres
--

ALTER TABLE ONLY public.audit_events
    ADD CONSTRAINT audit_events_actor_user_id_fkey FOREIGN KEY (actor_user_id) REFERENCES auth.users(id);


--
-- Name: case_edit_events case_edit_events_actor_user_id_fkey; Type: FK CONSTRAINT; Schema: public; Owner: postgres
--

ALTER TABLE ONLY public.case_edit_events
    ADD CONSTRAINT case_edit_events_actor_user_id_fkey FOREIGN KEY (actor_user_id) REFERENCES auth.users(id);


--
-- Name: case_edit_events case_edit_events_registration_id_fkey; Type: FK CONSTRAINT; Schema: public; Owner: postgres
--

ALTER TABLE ONLY public.case_edit_events
    ADD CONSTRAINT case_edit_events_registration_id_fkey FOREIGN KEY (registration_id) REFERENCES public.registration_cases(id) ON DELETE CASCADE;


--
-- Name: case_qr_tokens case_qr_tokens_issue_id_fkey; Type: FK CONSTRAINT; Schema: public; Owner: postgres
--

ALTER TABLE ONLY public.case_qr_tokens
    ADD CONSTRAINT case_qr_tokens_issue_id_fkey FOREIGN KEY (issue_id) REFERENCES public.qr_issues(id);


--
-- Name: case_qr_tokens case_qr_tokens_issued_by_fkey; Type: FK CONSTRAINT; Schema: public; Owner: postgres
--

ALTER TABLE ONLY public.case_qr_tokens
    ADD CONSTRAINT case_qr_tokens_issued_by_fkey FOREIGN KEY (issued_by) REFERENCES auth.users(id);


--
-- Name: case_qr_tokens case_qr_tokens_registration_id_fkey; Type: FK CONSTRAINT; Schema: public; Owner: postgres
--

ALTER TABLE ONLY public.case_qr_tokens
    ADD CONSTRAINT case_qr_tokens_registration_id_fkey FOREIGN KEY (registration_id) REFERENCES public.registration_cases(id) ON DELETE CASCADE;


--
-- Name: child_growth_records child_growth_records_household_id_fkey; Type: FK CONSTRAINT; Schema: public; Owner: postgres
--

ALTER TABLE ONLY public.child_growth_records
    ADD CONSTRAINT child_growth_records_household_id_fkey FOREIGN KEY (household_id) REFERENCES public.households(id) ON DELETE SET NULL;


--
-- Name: child_growth_records child_growth_records_member_id_fkey; Type: FK CONSTRAINT; Schema: public; Owner: postgres
--

ALTER TABLE ONLY public.child_growth_records
    ADD CONSTRAINT child_growth_records_member_id_fkey FOREIGN KEY (member_id) REFERENCES public.household_members(id) ON DELETE CASCADE;


--
-- Name: child_growth_records child_growth_records_posyandu_id_fkey; Type: FK CONSTRAINT; Schema: public; Owner: postgres
--

ALTER TABLE ONLY public.child_growth_records
    ADD CONSTRAINT child_growth_records_posyandu_id_fkey FOREIGN KEY (posyandu_id) REFERENCES public.posyandu_units(id) ON DELETE CASCADE;


--
-- Name: child_growth_records child_growth_records_recorded_by_kader_id_fkey; Type: FK CONSTRAINT; Schema: public; Owner: postgres
--

ALTER TABLE ONLY public.child_growth_records
    ADD CONSTRAINT child_growth_records_recorded_by_kader_id_fkey FOREIGN KEY (recorded_by_kader_id) REFERENCES auth.users(id);


--
-- Name: child_growth_records child_growth_records_session_id_fkey; Type: FK CONSTRAINT; Schema: public; Owner: postgres
--

ALTER TABLE ONLY public.child_growth_records
    ADD CONSTRAINT child_growth_records_session_id_fkey FOREIGN KEY (session_id) REFERENCES public.posyandu_operational_sessions(id) ON DELETE SET NULL;


--
-- Name: citizen_posyandu_memberships citizen_posyandu_memberships_household_id_fkey; Type: FK CONSTRAINT; Schema: public; Owner: postgres
--

ALTER TABLE ONLY public.citizen_posyandu_memberships
    ADD CONSTRAINT citizen_posyandu_memberships_household_id_fkey FOREIGN KEY (household_id) REFERENCES public.households(id) ON DELETE SET NULL;


--
-- Name: citizen_posyandu_memberships citizen_posyandu_memberships_posyandu_id_fkey; Type: FK CONSTRAINT; Schema: public; Owner: postgres
--

ALTER TABLE ONLY public.citizen_posyandu_memberships
    ADD CONSTRAINT citizen_posyandu_memberships_posyandu_id_fkey FOREIGN KEY (posyandu_id) REFERENCES public.posyandu_units(id) ON DELETE CASCADE;


--
-- Name: citizen_posyandu_memberships citizen_posyandu_memberships_user_id_fkey; Type: FK CONSTRAINT; Schema: public; Owner: postgres
--

ALTER TABLE ONLY public.citizen_posyandu_memberships
    ADD CONSTRAINT citizen_posyandu_memberships_user_id_fkey FOREIGN KEY (user_id) REFERENCES auth.users(id) ON DELETE CASCADE;


--
-- Name: civic_feedback civic_feedback_citizen_user_id_fkey; Type: FK CONSTRAINT; Schema: public; Owner: postgres
--

ALTER TABLE ONLY public.civic_feedback
    ADD CONSTRAINT civic_feedback_citizen_user_id_fkey FOREIGN KEY (citizen_user_id) REFERENCES auth.users(id);


--
-- Name: civic_feedback civic_feedback_claim_id_fkey; Type: FK CONSTRAINT; Schema: public; Owner: postgres
--

ALTER TABLE ONLY public.civic_feedback
    ADD CONSTRAINT civic_feedback_claim_id_fkey FOREIGN KEY (claim_id) REFERENCES public.claims(id);


--
-- Name: civic_feedback civic_feedback_resolved_by_fkey; Type: FK CONSTRAINT; Schema: public; Owner: postgres
--

ALTER TABLE ONLY public.civic_feedback
    ADD CONSTRAINT civic_feedback_resolved_by_fkey FOREIGN KEY (resolved_by) REFERENCES auth.users(id);


--
-- Name: claim_events claim_events_actor_user_id_fkey; Type: FK CONSTRAINT; Schema: public; Owner: postgres
--

ALTER TABLE ONLY public.claim_events
    ADD CONSTRAINT claim_events_actor_user_id_fkey FOREIGN KEY (actor_user_id) REFERENCES auth.users(id);


--
-- Name: claim_events claim_events_claim_id_fkey; Type: FK CONSTRAINT; Schema: public; Owner: postgres
--

ALTER TABLE ONLY public.claim_events
    ADD CONSTRAINT claim_events_claim_id_fkey FOREIGN KEY (claim_id) REFERENCES public.claims(id) ON DELETE CASCADE;


--
-- Name: claims claims_citizen_user_id_fkey; Type: FK CONSTRAINT; Schema: public; Owner: postgres
--

ALTER TABLE ONLY public.claims
    ADD CONSTRAINT claims_citizen_user_id_fkey FOREIGN KEY (citizen_user_id) REFERENCES auth.users(id);


--
-- Name: claims claims_decided_by_fkey; Type: FK CONSTRAINT; Schema: public; Owner: postgres
--

ALTER TABLE ONLY public.claims
    ADD CONSTRAINT claims_decided_by_fkey FOREIGN KEY (decided_by) REFERENCES auth.users(id);


--
-- Name: claims claims_household_id_fkey; Type: FK CONSTRAINT; Schema: public; Owner: postgres
--

ALTER TABLE ONLY public.claims
    ADD CONSTRAINT claims_household_id_fkey FOREIGN KEY (household_id) REFERENCES public.households(id) ON DELETE SET NULL;


--
-- Name: claims claims_program_id_fkey; Type: FK CONSTRAINT; Schema: public; Owner: postgres
--

ALTER TABLE ONLY public.claims
    ADD CONSTRAINT claims_program_id_fkey FOREIGN KEY (program_id) REFERENCES public.programs(id) ON DELETE RESTRICT;


--
-- Name: claims claims_registration_case_id_fkey; Type: FK CONSTRAINT; Schema: public; Owner: postgres
--

ALTER TABLE ONLY public.claims
    ADD CONSTRAINT claims_registration_case_id_fkey FOREIGN KEY (registration_case_id) REFERENCES public.registration_cases(id);


--
-- Name: delivery_tasks delivery_tasks_assigned_kader_user_id_fkey; Type: FK CONSTRAINT; Schema: public; Owner: postgres
--

ALTER TABLE ONLY public.delivery_tasks
    ADD CONSTRAINT delivery_tasks_assigned_kader_user_id_fkey FOREIGN KEY (assigned_kader_user_id) REFERENCES auth.users(id);


--
-- Name: delivery_tasks delivery_tasks_fulfillment_id_fkey; Type: FK CONSTRAINT; Schema: public; Owner: postgres
--

ALTER TABLE ONLY public.delivery_tasks
    ADD CONSTRAINT delivery_tasks_fulfillment_id_fkey FOREIGN KEY (fulfillment_id) REFERENCES public.fulfillments(id) ON DELETE CASCADE;


--
-- Name: field_reports field_reports_submitted_by_fkey; Type: FK CONSTRAINT; Schema: public; Owner: postgres
--

ALTER TABLE ONLY public.field_reports
    ADD CONSTRAINT field_reports_submitted_by_fkey FOREIGN KEY (submitted_by) REFERENCES auth.users(id);


--
-- Name: field_reports field_reports_task_id_fkey; Type: FK CONSTRAINT; Schema: public; Owner: postgres
--

ALTER TABLE ONLY public.field_reports
    ADD CONSTRAINT field_reports_task_id_fkey FOREIGN KEY (task_id) REFERENCES public.kader_tasks(id);


--
-- Name: fulfillments fulfillments_claim_id_fkey; Type: FK CONSTRAINT; Schema: public; Owner: postgres
--

ALTER TABLE ONLY public.fulfillments
    ADD CONSTRAINT fulfillments_claim_id_fkey FOREIGN KEY (claim_id) REFERENCES public.claims(id) ON DELETE CASCADE;


--
-- Name: fulfillments fulfillments_handed_over_by_fkey; Type: FK CONSTRAINT; Schema: public; Owner: postgres
--

ALTER TABLE ONLY public.fulfillments
    ADD CONSTRAINT fulfillments_handed_over_by_fkey FOREIGN KEY (handed_over_by) REFERENCES auth.users(id);


--
-- Name: household_accounts household_accounts_household_id_fkey; Type: FK CONSTRAINT; Schema: public; Owner: postgres
--

ALTER TABLE ONLY public.household_accounts
    ADD CONSTRAINT household_accounts_household_id_fkey FOREIGN KEY (household_id) REFERENCES public.households(id) ON DELETE CASCADE;


--
-- Name: household_accounts household_accounts_user_id_fkey; Type: FK CONSTRAINT; Schema: public; Owner: postgres
--

ALTER TABLE ONLY public.household_accounts
    ADD CONSTRAINT household_accounts_user_id_fkey FOREIGN KEY (user_id) REFERENCES auth.users(id) ON DELETE CASCADE;


--
-- Name: household_members household_members_claimed_by_user_id_fkey; Type: FK CONSTRAINT; Schema: public; Owner: postgres
--

ALTER TABLE ONLY public.household_members
    ADD CONSTRAINT household_members_claimed_by_user_id_fkey FOREIGN KEY (claimed_by_user_id) REFERENCES auth.users(id);


--
-- Name: household_members household_members_household_id_fkey; Type: FK CONSTRAINT; Schema: public; Owner: postgres
--

ALTER TABLE ONLY public.household_members
    ADD CONSTRAINT household_members_household_id_fkey FOREIGN KEY (household_id) REFERENCES public.households(id) ON DELETE CASCADE;


--
-- Name: household_members household_members_user_id_fkey; Type: FK CONSTRAINT; Schema: public; Owner: postgres
--

ALTER TABLE ONLY public.household_members
    ADD CONSTRAINT household_members_user_id_fkey FOREIGN KEY (user_id) REFERENCES auth.users(id);


--
-- Name: household_requests household_requests_applicant_fkey; Type: FK CONSTRAINT; Schema: public; Owner: postgres
--

ALTER TABLE ONLY public.household_requests
    ADD CONSTRAINT household_requests_applicant_fkey FOREIGN KEY (applicant) REFERENCES auth.users(id) ON DELETE CASCADE;


--
-- Name: household_requests household_requests_household_id_fkey; Type: FK CONSTRAINT; Schema: public; Owner: postgres
--

ALTER TABLE ONLY public.household_requests
    ADD CONSTRAINT household_requests_household_id_fkey FOREIGN KEY (household_id) REFERENCES public.households(id) ON DELETE CASCADE;


--
-- Name: households households_posyandu_id_fkey; Type: FK CONSTRAINT; Schema: public; Owner: postgres
--

ALTER TABLE ONLY public.households
    ADD CONSTRAINT households_posyandu_id_fkey FOREIGN KEY (posyandu_id) REFERENCES public.posyandu_units(id);


--
-- Name: households households_primary_owner_user_id_fkey; Type: FK CONSTRAINT; Schema: public; Owner: postgres
--

ALTER TABLE ONLY public.households
    ADD CONSTRAINT households_primary_owner_user_id_fkey FOREIGN KEY (primary_owner_user_id) REFERENCES auth.users(id);


--
-- Name: households households_verified_by_kader_id_fkey; Type: FK CONSTRAINT; Schema: public; Owner: postgres
--

ALTER TABLE ONLY public.households
    ADD CONSTRAINT households_verified_by_kader_id_fkey FOREIGN KEY (verified_by_kader_id) REFERENCES auth.users(id);


--
-- Name: identity_photos identity_photos_task_id_fkey; Type: FK CONSTRAINT; Schema: public; Owner: postgres
--

ALTER TABLE ONLY public.identity_photos
    ADD CONSTRAINT identity_photos_task_id_fkey FOREIGN KEY (task_id) REFERENCES public.kader_tasks(id) ON DELETE CASCADE;


--
-- Name: identity_photos identity_photos_uploaded_by_fkey; Type: FK CONSTRAINT; Schema: public; Owner: postgres
--

ALTER TABLE ONLY public.identity_photos
    ADD CONSTRAINT identity_photos_uploaded_by_fkey FOREIGN KEY (uploaded_by) REFERENCES auth.users(id);


--
-- Name: kader_classifications kader_classifications_field_code_fkey; Type: FK CONSTRAINT; Schema: public; Owner: postgres
--

ALTER TABLE ONLY public.kader_classifications
    ADD CONSTRAINT kader_classifications_field_code_fkey FOREIGN KEY (field_code) REFERENCES public.posyandu_service_fields(code);


--
-- Name: kader_classifications kader_classifications_member_id_fkey; Type: FK CONSTRAINT; Schema: public; Owner: postgres
--

ALTER TABLE ONLY public.kader_classifications
    ADD CONSTRAINT kader_classifications_member_id_fkey FOREIGN KEY (member_id) REFERENCES public.posyandu_kader_members(id);


--
-- Name: kader_classifications kader_classifications_recorded_by_fkey; Type: FK CONSTRAINT; Schema: public; Owner: postgres
--

ALTER TABLE ONLY public.kader_classifications
    ADD CONSTRAINT kader_classifications_recorded_by_fkey FOREIGN KEY (recorded_by) REFERENCES auth.users(id);


--
-- Name: kader_classifications kader_classifications_type_code_fkey; Type: FK CONSTRAINT; Schema: public; Owner: postgres
--

ALTER TABLE ONLY public.kader_classifications
    ADD CONSTRAINT kader_classifications_type_code_fkey FOREIGN KEY (type_code) REFERENCES public.kader_types(code);


--
-- Name: kader_dashboard_scopes kader_dashboard_scopes_area_code_fkey; Type: FK CONSTRAINT; Schema: public; Owner: postgres
--

ALTER TABLE ONLY public.kader_dashboard_scopes
    ADD CONSTRAINT kader_dashboard_scopes_area_code_fkey FOREIGN KEY (area_code) REFERENCES public.service_areas(code);


--
-- Name: kader_dashboard_scopes kader_dashboard_scopes_viewer_id_fkey; Type: FK CONSTRAINT; Schema: public; Owner: postgres
--

ALTER TABLE ONLY public.kader_dashboard_scopes
    ADD CONSTRAINT kader_dashboard_scopes_viewer_id_fkey FOREIGN KEY (viewer_id) REFERENCES auth.users(id);


--
-- Name: kader_form_submissions kader_form_submissions_event_id_fkey; Type: FK CONSTRAINT; Schema: public; Owner: postgres
--

ALTER TABLE ONLY public.kader_form_submissions
    ADD CONSTRAINT kader_form_submissions_event_id_fkey FOREIGN KEY (event_id) REFERENCES public.posyandu_events(id) ON DELETE SET NULL;


--
-- Name: kader_form_submissions kader_form_submissions_kader_user_id_fkey; Type: FK CONSTRAINT; Schema: public; Owner: postgres
--

ALTER TABLE ONLY public.kader_form_submissions
    ADD CONSTRAINT kader_form_submissions_kader_user_id_fkey FOREIGN KEY (kader_user_id) REFERENCES auth.users(id);


--
-- Name: kader_form_submissions kader_form_submissions_registration_case_id_fkey; Type: FK CONSTRAINT; Schema: public; Owner: postgres
--

ALTER TABLE ONLY public.kader_form_submissions
    ADD CONSTRAINT kader_form_submissions_registration_case_id_fkey FOREIGN KEY (registration_case_id) REFERENCES public.registration_cases(id) ON DELETE CASCADE;


--
-- Name: kader_form_submissions kader_form_submissions_task_id_fkey; Type: FK CONSTRAINT; Schema: public; Owner: postgres
--

ALTER TABLE ONLY public.kader_form_submissions
    ADD CONSTRAINT kader_form_submissions_task_id_fkey FOREIGN KEY (task_id) REFERENCES public.kader_tasks(id) ON DELETE SET NULL;


--
-- Name: kader_form_submissions kader_form_submissions_template_id_fkey; Type: FK CONSTRAINT; Schema: public; Owner: postgres
--

ALTER TABLE ONLY public.kader_form_submissions
    ADD CONSTRAINT kader_form_submissions_template_id_fkey FOREIGN KEY (template_id) REFERENCES public.kader_form_templates(id);


--
-- Name: kader_form_submissions kader_form_submissions_unit_id_fkey; Type: FK CONSTRAINT; Schema: public; Owner: postgres
--

ALTER TABLE ONLY public.kader_form_submissions
    ADD CONSTRAINT kader_form_submissions_unit_id_fkey FOREIGN KEY (unit_id) REFERENCES public.posyandu_units(id);


--
-- Name: kader_tasks kader_tasks_assigned_by_fkey; Type: FK CONSTRAINT; Schema: public; Owner: postgres
--

ALTER TABLE ONLY public.kader_tasks
    ADD CONSTRAINT kader_tasks_assigned_by_fkey FOREIGN KEY (assigned_by) REFERENCES auth.users(id);


--
-- Name: kader_tasks kader_tasks_kader_user_id_fkey; Type: FK CONSTRAINT; Schema: public; Owner: postgres
--

ALTER TABLE ONLY public.kader_tasks
    ADD CONSTRAINT kader_tasks_kader_user_id_fkey FOREIGN KEY (kader_user_id) REFERENCES auth.users(id);


--
-- Name: kader_tasks kader_tasks_registration_id_fkey; Type: FK CONSTRAINT; Schema: public; Owner: postgres
--

ALTER TABLE ONLY public.kader_tasks
    ADD CONSTRAINT kader_tasks_registration_id_fkey FOREIGN KEY (registration_id) REFERENCES public.registration_cases(id);


--
-- Name: medical_referrals medical_referrals_created_by_user_id_fkey; Type: FK CONSTRAINT; Schema: public; Owner: postgres
--

ALTER TABLE ONLY public.medical_referrals
    ADD CONSTRAINT medical_referrals_created_by_user_id_fkey FOREIGN KEY (created_by_user_id) REFERENCES auth.users(id);


--
-- Name: medical_referrals medical_referrals_member_id_fkey; Type: FK CONSTRAINT; Schema: public; Owner: postgres
--

ALTER TABLE ONLY public.medical_referrals
    ADD CONSTRAINT medical_referrals_member_id_fkey FOREIGN KEY (member_id) REFERENCES public.household_members(id) ON DELETE CASCADE;


--
-- Name: medical_referrals medical_referrals_origin_posyandu_id_fkey; Type: FK CONSTRAINT; Schema: public; Owner: postgres
--

ALTER TABLE ONLY public.medical_referrals
    ADD CONSTRAINT medical_referrals_origin_posyandu_id_fkey FOREIGN KEY (origin_posyandu_id) REFERENCES public.posyandu_units(id) ON DELETE CASCADE;


--
-- Name: posyandu_attendance_logs posyandu_attendance_logs_event_id_fkey; Type: FK CONSTRAINT; Schema: public; Owner: postgres
--

ALTER TABLE ONLY public.posyandu_attendance_logs
    ADD CONSTRAINT posyandu_attendance_logs_event_id_fkey FOREIGN KEY (event_id) REFERENCES public.posyandu_events(id) ON DELETE SET NULL;


--
-- Name: posyandu_attendance_logs posyandu_attendance_logs_household_id_fkey; Type: FK CONSTRAINT; Schema: public; Owner: postgres
--

ALTER TABLE ONLY public.posyandu_attendance_logs
    ADD CONSTRAINT posyandu_attendance_logs_household_id_fkey FOREIGN KEY (household_id) REFERENCES public.households(id) ON DELETE CASCADE;


--
-- Name: posyandu_attendance_logs posyandu_attendance_logs_member_id_fkey; Type: FK CONSTRAINT; Schema: public; Owner: postgres
--

ALTER TABLE ONLY public.posyandu_attendance_logs
    ADD CONSTRAINT posyandu_attendance_logs_member_id_fkey FOREIGN KEY (member_id) REFERENCES public.household_members(id) ON DELETE CASCADE;


--
-- Name: posyandu_attendance_logs posyandu_attendance_logs_posyandu_id_fkey; Type: FK CONSTRAINT; Schema: public; Owner: postgres
--

ALTER TABLE ONLY public.posyandu_attendance_logs
    ADD CONSTRAINT posyandu_attendance_logs_posyandu_id_fkey FOREIGN KEY (posyandu_id) REFERENCES public.posyandu_units(id) ON DELETE CASCADE;


--
-- Name: posyandu_attendance_logs posyandu_attendance_logs_scanned_by_kader_id_fkey; Type: FK CONSTRAINT; Schema: public; Owner: postgres
--

ALTER TABLE ONLY public.posyandu_attendance_logs
    ADD CONSTRAINT posyandu_attendance_logs_scanned_by_kader_id_fkey FOREIGN KEY (scanned_by_kader_id) REFERENCES auth.users(id);


--
-- Name: posyandu_events posyandu_events_created_by_fkey; Type: FK CONSTRAINT; Schema: public; Owner: postgres
--

ALTER TABLE ONLY public.posyandu_events
    ADD CONSTRAINT posyandu_events_created_by_fkey FOREIGN KEY (created_by) REFERENCES auth.users(id) ON DELETE SET NULL;


--
-- Name: posyandu_events posyandu_events_posyandu_id_fkey; Type: FK CONSTRAINT; Schema: public; Owner: postgres
--

ALTER TABLE ONLY public.posyandu_events
    ADD CONSTRAINT posyandu_events_posyandu_id_fkey FOREIGN KEY (posyandu_id) REFERENCES public.posyandu_units(id) ON DELETE CASCADE;


--
-- Name: posyandu_form_settings posyandu_form_settings_changed_by_fkey; Type: FK CONSTRAINT; Schema: public; Owner: postgres
--

ALTER TABLE ONLY public.posyandu_form_settings
    ADD CONSTRAINT posyandu_form_settings_changed_by_fkey FOREIGN KEY (changed_by) REFERENCES auth.users(id);


--
-- Name: posyandu_form_settings posyandu_form_settings_template_id_fkey; Type: FK CONSTRAINT; Schema: public; Owner: postgres
--

ALTER TABLE ONLY public.posyandu_form_settings
    ADD CONSTRAINT posyandu_form_settings_template_id_fkey FOREIGN KEY (template_id) REFERENCES public.kader_form_templates(id);


--
-- Name: posyandu_form_settings posyandu_form_settings_unit_id_fkey; Type: FK CONSTRAINT; Schema: public; Owner: postgres
--

ALTER TABLE ONLY public.posyandu_form_settings
    ADD CONSTRAINT posyandu_form_settings_unit_id_fkey FOREIGN KEY (unit_id) REFERENCES public.posyandu_units(id);


--
-- Name: posyandu_kader_members posyandu_kader_members_deactivation_requested_by_fkey; Type: FK CONSTRAINT; Schema: public; Owner: postgres
--

ALTER TABLE ONLY public.posyandu_kader_members
    ADD CONSTRAINT posyandu_kader_members_deactivation_requested_by_fkey FOREIGN KEY (deactivation_requested_by) REFERENCES auth.users(id);


--
-- Name: posyandu_kader_members posyandu_kader_members_deactivation_reviewed_by_fkey; Type: FK CONSTRAINT; Schema: public; Owner: postgres
--

ALTER TABLE ONLY public.posyandu_kader_members
    ADD CONSTRAINT posyandu_kader_members_deactivation_reviewed_by_fkey FOREIGN KEY (deactivation_reviewed_by) REFERENCES auth.users(id);


--
-- Name: posyandu_kader_members posyandu_kader_members_posyandu_id_fkey; Type: FK CONSTRAINT; Schema: public; Owner: postgres
--

ALTER TABLE ONLY public.posyandu_kader_members
    ADD CONSTRAINT posyandu_kader_members_posyandu_id_fkey FOREIGN KEY (posyandu_id) REFERENCES public.posyandu_units(id) ON DELETE CASCADE;


--
-- Name: posyandu_kader_members posyandu_kader_members_user_id_fkey; Type: FK CONSTRAINT; Schema: public; Owner: postgres
--

ALTER TABLE ONLY public.posyandu_kader_members
    ADD CONSTRAINT posyandu_kader_members_user_id_fkey FOREIGN KEY (user_id) REFERENCES auth.users(id);


--
-- Name: posyandu_notifications posyandu_notifications_created_by_fkey; Type: FK CONSTRAINT; Schema: public; Owner: postgres
--

ALTER TABLE ONLY public.posyandu_notifications
    ADD CONSTRAINT posyandu_notifications_created_by_fkey FOREIGN KEY (created_by) REFERENCES auth.users(id) ON DELETE SET NULL;


--
-- Name: posyandu_notifications posyandu_notifications_event_id_fkey; Type: FK CONSTRAINT; Schema: public; Owner: postgres
--

ALTER TABLE ONLY public.posyandu_notifications
    ADD CONSTRAINT posyandu_notifications_event_id_fkey FOREIGN KEY (event_id) REFERENCES public.posyandu_events(id) ON DELETE CASCADE;


--
-- Name: posyandu_notifications posyandu_notifications_posyandu_id_fkey; Type: FK CONSTRAINT; Schema: public; Owner: postgres
--

ALTER TABLE ONLY public.posyandu_notifications
    ADD CONSTRAINT posyandu_notifications_posyandu_id_fkey FOREIGN KEY (posyandu_id) REFERENCES public.posyandu_units(id) ON DELETE CASCADE;


--
-- Name: posyandu_operational_sessions posyandu_operational_sessions_opened_by_user_id_fkey; Type: FK CONSTRAINT; Schema: public; Owner: postgres
--

ALTER TABLE ONLY public.posyandu_operational_sessions
    ADD CONSTRAINT posyandu_operational_sessions_opened_by_user_id_fkey FOREIGN KEY (opened_by_user_id) REFERENCES auth.users(id);


--
-- Name: posyandu_operational_sessions posyandu_operational_sessions_posyandu_id_fkey; Type: FK CONSTRAINT; Schema: public; Owner: postgres
--

ALTER TABLE ONLY public.posyandu_operational_sessions
    ADD CONSTRAINT posyandu_operational_sessions_posyandu_id_fkey FOREIGN KEY (posyandu_id) REFERENCES public.posyandu_units(id) ON DELETE CASCADE;


--
-- Name: posyandu_units posyandu_units_leader_user_id_fkey; Type: FK CONSTRAINT; Schema: public; Owner: postgres
--

ALTER TABLE ONLY public.posyandu_units
    ADD CONSTRAINT posyandu_units_leader_user_id_fkey FOREIGN KEY (leader_user_id) REFERENCES auth.users(id);


--
-- Name: posyandu_units posyandu_units_verified_by_fkey; Type: FK CONSTRAINT; Schema: public; Owner: postgres
--

ALTER TABLE ONLY public.posyandu_units
    ADD CONSTRAINT posyandu_units_verified_by_fkey FOREIGN KEY (verified_by) REFERENCES auth.users(id);


--
-- Name: posyandu_units posyandu_units_village_code_fkey; Type: FK CONSTRAINT; Schema: public; Owner: postgres
--

ALTER TABLE ONLY public.posyandu_units
    ADD CONSTRAINT posyandu_units_village_code_fkey FOREIGN KEY (village_code) REFERENCES public.service_areas(code);


--
-- Name: program_resources program_resources_program_id_fkey; Type: FK CONSTRAINT; Schema: public; Owner: postgres
--

ALTER TABLE ONLY public.program_resources
    ADD CONSTRAINT program_resources_program_id_fkey FOREIGN KEY (program_id) REFERENCES public.programs(id) ON DELETE CASCADE;


--
-- Name: program_resources program_resources_verified_by_fkey; Type: FK CONSTRAINT; Schema: public; Owner: postgres
--

ALTER TABLE ONLY public.program_resources
    ADD CONSTRAINT program_resources_verified_by_fkey FOREIGN KEY (verified_by) REFERENCES auth.users(id);


--
-- Name: program_stock_movements program_stock_movements_actor_user_id_fkey; Type: FK CONSTRAINT; Schema: public; Owner: postgres
--

ALTER TABLE ONLY public.program_stock_movements
    ADD CONSTRAINT program_stock_movements_actor_user_id_fkey FOREIGN KEY (actor_user_id) REFERENCES auth.users(id);


--
-- Name: program_stock_movements program_stock_movements_fulfillment_id_fkey; Type: FK CONSTRAINT; Schema: public; Owner: postgres
--

ALTER TABLE ONLY public.program_stock_movements
    ADD CONSTRAINT program_stock_movements_fulfillment_id_fkey FOREIGN KEY (fulfillment_id) REFERENCES public.fulfillments(id);


--
-- Name: program_stock_movements program_stock_movements_program_id_fkey; Type: FK CONSTRAINT; Schema: public; Owner: postgres
--

ALTER TABLE ONLY public.program_stock_movements
    ADD CONSTRAINT program_stock_movements_program_id_fkey FOREIGN KEY (program_id) REFERENCES public.programs(id) ON DELETE RESTRICT;


--
-- Name: program_stock_movements program_stock_movements_program_resource_id_fkey; Type: FK CONSTRAINT; Schema: public; Owner: postgres
--

ALTER TABLE ONLY public.program_stock_movements
    ADD CONSTRAINT program_stock_movements_program_resource_id_fkey FOREIGN KEY (program_resource_id) REFERENCES public.program_resources(id);


--
-- Name: programs programs_approved_by_fkey; Type: FK CONSTRAINT; Schema: public; Owner: postgres
--

ALTER TABLE ONLY public.programs
    ADD CONSTRAINT programs_approved_by_fkey FOREIGN KEY (approved_by) REFERENCES auth.users(id);


--
-- Name: programs programs_area_code_fkey; Type: FK CONSTRAINT; Schema: public; Owner: postgres
--

ALTER TABLE ONLY public.programs
    ADD CONSTRAINT programs_area_code_fkey FOREIGN KEY (area_code) REFERENCES public.service_areas(code);


--
-- Name: programs programs_dewan_user_id_fkey; Type: FK CONSTRAINT; Schema: public; Owner: postgres
--

ALTER TABLE ONLY public.programs
    ADD CONSTRAINT programs_dewan_user_id_fkey FOREIGN KEY (dewan_user_id) REFERENCES auth.users(id);


--
-- Name: registration_cases registration_cases_area_code_fkey; Type: FK CONSTRAINT; Schema: public; Owner: postgres
--

ALTER TABLE ONLY public.registration_cases
    ADD CONSTRAINT registration_cases_area_code_fkey FOREIGN KEY (area_code) REFERENCES public.service_areas(code);


--
-- Name: registration_cases registration_cases_identity_confirmed_by_fkey; Type: FK CONSTRAINT; Schema: public; Owner: postgres
--

ALTER TABLE ONLY public.registration_cases
    ADD CONSTRAINT registration_cases_identity_confirmed_by_fkey FOREIGN KEY (identity_confirmed_by) REFERENCES auth.users(id);


--
-- Name: registration_cases registration_cases_identity_photo_id_fkey; Type: FK CONSTRAINT; Schema: public; Owner: postgres
--

ALTER TABLE ONLY public.registration_cases
    ADD CONSTRAINT registration_cases_identity_photo_id_fkey FOREIGN KEY (identity_photo_id) REFERENCES public.identity_photos(id);


--
-- Name: registration_cases registration_cases_notice_version_fkey; Type: FK CONSTRAINT; Schema: public; Owner: postgres
--

ALTER TABLE ONLY public.registration_cases
    ADD CONSTRAINT registration_cases_notice_version_fkey FOREIGN KEY (notice_version) REFERENCES public.privacy_notices(version);


--
-- Name: registration_cases registration_cases_owner_user_id_fkey; Type: FK CONSTRAINT; Schema: public; Owner: postgres
--

ALTER TABLE ONLY public.registration_cases
    ADD CONSTRAINT registration_cases_owner_user_id_fkey FOREIGN KEY (owner_user_id) REFERENCES auth.users(id);


--
-- Name: registration_cases registration_cases_referred_by_kader_id_fkey; Type: FK CONSTRAINT; Schema: public; Owner: postgres
--

ALTER TABLE ONLY public.registration_cases
    ADD CONSTRAINT registration_cases_referred_by_kader_id_fkey FOREIGN KEY (referred_by_kader_id) REFERENCES auth.users(id);


--
-- Name: registration_cases registration_cases_reviewed_by_fkey; Type: FK CONSTRAINT; Schema: public; Owner: postgres
--

ALTER TABLE ONLY public.registration_cases
    ADD CONSTRAINT registration_cases_reviewed_by_fkey FOREIGN KEY (reviewed_by) REFERENCES auth.users(id);


--
-- Name: service_areas service_areas_parent_code_fkey; Type: FK CONSTRAINT; Schema: public; Owner: postgres
--

ALTER TABLE ONLY public.service_areas
    ADD CONSTRAINT service_areas_parent_code_fkey FOREIGN KEY (parent_code) REFERENCES public.service_areas(code);


--
-- Name: unit_form_mandates unit_form_mandates_changed_by_fkey; Type: FK CONSTRAINT; Schema: public; Owner: postgres
--

ALTER TABLE ONLY public.unit_form_mandates
    ADD CONSTRAINT unit_form_mandates_changed_by_fkey FOREIGN KEY (changed_by) REFERENCES auth.users(id);


--
-- Name: unit_form_mandates unit_form_mandates_officer_id_fkey; Type: FK CONSTRAINT; Schema: public; Owner: postgres
--

ALTER TABLE ONLY public.unit_form_mandates
    ADD CONSTRAINT unit_form_mandates_officer_id_fkey FOREIGN KEY (officer_id) REFERENCES auth.users(id);


--
-- Name: unit_form_mandates unit_form_mandates_unit_id_fkey; Type: FK CONSTRAINT; Schema: public; Owner: postgres
--

ALTER TABLE ONLY public.unit_form_mandates
    ADD CONSTRAINT unit_form_mandates_unit_id_fkey FOREIGN KEY (unit_id) REFERENCES public.posyandu_units(id);


--
-- Name: unit_input_permissions unit_input_permissions_changed_by_fkey; Type: FK CONSTRAINT; Schema: public; Owner: postgres
--

ALTER TABLE ONLY public.unit_input_permissions
    ADD CONSTRAINT unit_input_permissions_changed_by_fkey FOREIGN KEY (changed_by) REFERENCES auth.users(id);


--
-- Name: unit_input_permissions unit_input_permissions_kader_id_fkey; Type: FK CONSTRAINT; Schema: public; Owner: postgres
--

ALTER TABLE ONLY public.unit_input_permissions
    ADD CONSTRAINT unit_input_permissions_kader_id_fkey FOREIGN KEY (kader_id) REFERENCES auth.users(id);


--
-- Name: unit_input_permissions unit_input_permissions_unit_id_fkey; Type: FK CONSTRAINT; Schema: public; Owner: postgres
--

ALTER TABLE ONLY public.unit_input_permissions
    ADD CONSTRAINT unit_input_permissions_unit_id_fkey FOREIGN KEY (unit_id) REFERENCES public.posyandu_units(id);


--
-- Name: posyandu_events Anyone can read posyandu events; Type: POLICY; Schema: public; Owner: postgres
--

CREATE POLICY "Anyone can read posyandu events" ON public.posyandu_events FOR SELECT TO authenticated, anon USING (true);


--
-- Name: posyandu_notifications Authenticated users can read posyandu notifications; Type: POLICY; Schema: public; Owner: postgres
--

CREATE POLICY "Authenticated users can read posyandu notifications" ON public.posyandu_notifications FOR SELECT TO authenticated, anon USING (true);


--
-- Name: citizen_posyandu_memberships Users can manage own posyandu memberships; Type: POLICY; Schema: public; Owner: postgres
--

CREATE POLICY "Users can manage own posyandu memberships" ON public.citizen_posyandu_memberships TO authenticated USING ((user_id = auth.uid())) WITH CHECK ((user_id = auth.uid()));


--
-- Name: citizen_posyandu_memberships Users can view own posyandu memberships; Type: POLICY; Schema: public; Owner: postgres
--

CREATE POLICY "Users can view own posyandu memberships" ON public.citizen_posyandu_memberships FOR SELECT TO authenticated USING (((user_id = auth.uid()) OR (EXISTS ( SELECT 1
   FROM public.account_roles ar
  WHERE ((ar.user_id = auth.uid()) AND (ar.role_code = ANY (ARRAY['kader'::text, 'admin'::text])) AND (ar.revoked_at IS NULL))))));


--
-- Name: account_roles; Type: ROW SECURITY; Schema: public; Owner: postgres
--

ALTER TABLE public.account_roles ENABLE ROW LEVEL SECURITY;

--
-- Name: account_roles account_roles_select; Type: POLICY; Schema: public; Owner: postgres
--

CREATE POLICY account_roles_select ON public.account_roles FOR SELECT TO authenticated USING (true);


--
-- Name: account_roles account_roles_select_anon; Type: POLICY; Schema: public; Owner: postgres
--

CREATE POLICY account_roles_select_anon ON public.account_roles FOR SELECT TO anon USING (true);


--
-- Name: posyandu_attendance_logs attendance_insert; Type: POLICY; Schema: public; Owner: postgres
--

CREATE POLICY attendance_insert ON public.posyandu_attendance_logs FOR INSERT TO authenticated WITH CHECK ((EXISTS ( SELECT 1
   FROM public.account_roles
  WHERE ((account_roles.user_id = auth.uid()) AND (account_roles.role_code = ANY (ARRAY['kader'::text, 'admin'::text])) AND (account_roles.revoked_at IS NULL)))));


--
-- Name: posyandu_attendance_logs attendance_select; Type: POLICY; Schema: public; Owner: postgres
--

CREATE POLICY attendance_select ON public.posyandu_attendance_logs FOR SELECT TO authenticated USING (((scanned_by_kader_id = auth.uid()) OR (EXISTS ( SELECT 1
   FROM public.posyandu_units u
  WHERE ((u.id = posyandu_attendance_logs.posyandu_id) AND (u.leader_user_id = auth.uid())))) OR (EXISTS ( SELECT 1
   FROM public.account_roles
  WHERE ((account_roles.user_id = auth.uid()) AND (account_roles.role_code = ANY (ARRAY['kader'::text, 'admin'::text])) AND (account_roles.revoked_at IS NULL))))));


--
-- Name: audit_events; Type: ROW SECURITY; Schema: public; Owner: postgres
--

ALTER TABLE public.audit_events ENABLE ROW LEVEL SECURITY;

--
-- Name: case_edit_events; Type: ROW SECURITY; Schema: public; Owner: postgres
--

ALTER TABLE public.case_edit_events ENABLE ROW LEVEL SECURITY;

--
-- Name: case_qr_tokens; Type: ROW SECURITY; Schema: public; Owner: postgres
--

ALTER TABLE public.case_qr_tokens ENABLE ROW LEVEL SECURITY;

--
-- Name: citizen_posyandu_memberships; Type: ROW SECURITY; Schema: public; Owner: postgres
--

ALTER TABLE public.citizen_posyandu_memberships ENABLE ROW LEVEL SECURITY;

--
-- Name: civic_feedback; Type: ROW SECURITY; Schema: public; Owner: postgres
--

ALTER TABLE public.civic_feedback ENABLE ROW LEVEL SECURITY;

--
-- Name: claim_events; Type: ROW SECURITY; Schema: public; Owner: postgres
--

ALTER TABLE public.claim_events ENABLE ROW LEVEL SECURITY;

--
-- Name: claims; Type: ROW SECURITY; Schema: public; Owner: postgres
--

ALTER TABLE public.claims ENABLE ROW LEVEL SECURITY;

--
-- Name: claims claims_insert_user; Type: POLICY; Schema: public; Owner: postgres
--

CREATE POLICY claims_insert_user ON public.claims FOR INSERT TO authenticated WITH CHECK ((citizen_user_id = auth.uid()));


--
-- Name: claims claims_select_user; Type: POLICY; Schema: public; Owner: postgres
--

CREATE POLICY claims_select_user ON public.claims FOR SELECT TO authenticated USING (((citizen_user_id = auth.uid()) OR (EXISTS ( SELECT 1
   FROM public.account_roles
  WHERE ((account_roles.user_id = auth.uid()) AND (account_roles.role_code = ANY (ARRAY['admin'::text, 'kader'::text])) AND (account_roles.revoked_at IS NULL))))));


--
-- Name: delivery_capacity_days; Type: ROW SECURITY; Schema: public; Owner: postgres
--

ALTER TABLE public.delivery_capacity_days ENABLE ROW LEVEL SECURITY;

--
-- Name: delivery_tasks; Type: ROW SECURITY; Schema: public; Owner: postgres
--

ALTER TABLE public.delivery_tasks ENABLE ROW LEVEL SECURITY;

--
-- Name: delivery_tasks delivery_tasks_select; Type: POLICY; Schema: public; Owner: postgres
--

CREATE POLICY delivery_tasks_select ON public.delivery_tasks FOR SELECT TO authenticated USING (((EXISTS ( SELECT 1
   FROM public.account_roles
  WHERE ((account_roles.user_id = auth.uid()) AND (account_roles.role_code = ANY (ARRAY['admin'::text, 'kader'::text])) AND (account_roles.revoked_at IS NULL)))) OR (EXISTS ( SELECT 1
   FROM (public.fulfillments f
     JOIN public.claims c ON ((c.id = f.claim_id)))
  WHERE ((f.id = delivery_tasks.fulfillment_id) AND (c.citizen_user_id = auth.uid()))))));


--
-- Name: civic_feedback feedback_insert; Type: POLICY; Schema: public; Owner: postgres
--

CREATE POLICY feedback_insert ON public.civic_feedback FOR INSERT TO authenticated WITH CHECK ((citizen_user_id = auth.uid()));


--
-- Name: civic_feedback feedback_select; Type: POLICY; Schema: public; Owner: postgres
--

CREATE POLICY feedback_select ON public.civic_feedback FOR SELECT TO authenticated USING (((citizen_user_id = auth.uid()) OR (EXISTS ( SELECT 1
   FROM public.account_roles
  WHERE ((account_roles.user_id = auth.uid()) AND (account_roles.role_code = 'admin'::text) AND (account_roles.revoked_at IS NULL))))));


--
-- Name: field_reports; Type: ROW SECURITY; Schema: public; Owner: postgres
--

ALTER TABLE public.field_reports ENABLE ROW LEVEL SECURITY;

--
-- Name: fulfillments; Type: ROW SECURITY; Schema: public; Owner: postgres
--

ALTER TABLE public.fulfillments ENABLE ROW LEVEL SECURITY;

--
-- Name: fulfillments fulfillments_select; Type: POLICY; Schema: public; Owner: postgres
--

CREATE POLICY fulfillments_select ON public.fulfillments FOR SELECT TO authenticated USING ((EXISTS ( SELECT 1
   FROM public.claims c
  WHERE ((c.id = fulfillments.claim_id) AND ((c.citizen_user_id = auth.uid()) OR (EXISTS ( SELECT 1
           FROM public.account_roles
          WHERE ((account_roles.user_id = auth.uid()) AND (account_roles.role_code = ANY (ARRAY['admin'::text, 'kader'::text])) AND (account_roles.revoked_at IS NULL)))))))));


--
-- Name: household_accounts; Type: ROW SECURITY; Schema: public; Owner: postgres
--

ALTER TABLE public.household_accounts ENABLE ROW LEVEL SECURITY;

--
-- Name: household_members; Type: ROW SECURITY; Schema: public; Owner: postgres
--

ALTER TABLE public.household_members ENABLE ROW LEVEL SECURITY;

--
-- Name: household_requests; Type: ROW SECURITY; Schema: public; Owner: postgres
--

ALTER TABLE public.household_requests ENABLE ROW LEVEL SECURITY;

--
-- Name: households; Type: ROW SECURITY; Schema: public; Owner: postgres
--

ALTER TABLE public.households ENABLE ROW LEVEL SECURITY;

--
-- Name: households households_insert; Type: POLICY; Schema: public; Owner: postgres
--

CREATE POLICY households_insert ON public.households FOR INSERT TO authenticated WITH CHECK (((primary_owner_user_id = auth.uid()) OR (EXISTS ( SELECT 1
   FROM public.account_roles
  WHERE ((account_roles.user_id = auth.uid()) AND (account_roles.role_code = ANY (ARRAY['kader'::text, 'admin'::text])) AND (account_roles.revoked_at IS NULL))))));


--
-- Name: households households_select; Type: POLICY; Schema: public; Owner: postgres
--

CREATE POLICY households_select ON public.households FOR SELECT TO authenticated USING (((primary_owner_user_id = auth.uid()) OR (EXISTS ( SELECT 1
   FROM public.household_members m
  WHERE ((m.household_id = m.id) AND (m.user_id = auth.uid())))) OR (EXISTS ( SELECT 1
   FROM public.account_roles
  WHERE ((account_roles.user_id = auth.uid()) AND (account_roles.role_code = ANY (ARRAY['kader'::text, 'admin'::text])) AND (account_roles.revoked_at IS NULL))))));


--
-- Name: households households_update; Type: POLICY; Schema: public; Owner: postgres
--

CREATE POLICY households_update ON public.households FOR UPDATE TO authenticated USING (((primary_owner_user_id = auth.uid()) OR (EXISTS ( SELECT 1
   FROM public.account_roles
  WHERE ((account_roles.user_id = auth.uid()) AND (account_roles.role_code = ANY (ARRAY['kader'::text, 'admin'::text])) AND (account_roles.revoked_at IS NULL))))));


--
-- Name: identity_options; Type: ROW SECURITY; Schema: public; Owner: postgres
--

ALTER TABLE public.identity_options ENABLE ROW LEVEL SECURITY;

--
-- Name: identity_photos; Type: ROW SECURITY; Schema: public; Owner: postgres
--

ALTER TABLE public.identity_photos ENABLE ROW LEVEL SECURITY;

--
-- Name: kader_classifications; Type: ROW SECURITY; Schema: public; Owner: postgres
--

ALTER TABLE public.kader_classifications ENABLE ROW LEVEL SECURITY;

--
-- Name: kader_dashboard_scopes; Type: ROW SECURITY; Schema: public; Owner: postgres
--

ALTER TABLE public.kader_dashboard_scopes ENABLE ROW LEVEL SECURITY;

--
-- Name: kader_form_submissions; Type: ROW SECURITY; Schema: public; Owner: postgres
--

ALTER TABLE public.kader_form_submissions ENABLE ROW LEVEL SECURITY;

--
-- Name: kader_form_templates; Type: ROW SECURITY; Schema: public; Owner: postgres
--

ALTER TABLE public.kader_form_templates ENABLE ROW LEVEL SECURITY;

--
-- Name: posyandu_kader_members kader_members_insert; Type: POLICY; Schema: public; Owner: postgres
--

CREATE POLICY kader_members_insert ON public.posyandu_kader_members FOR INSERT TO authenticated WITH CHECK (((EXISTS ( SELECT 1
   FROM public.posyandu_units u
  WHERE ((u.id = posyandu_kader_members.posyandu_id) AND (u.leader_user_id = auth.uid())))) OR (EXISTS ( SELECT 1
   FROM public.account_roles
  WHERE ((account_roles.user_id = auth.uid()) AND (account_roles.role_code = 'admin'::text) AND (account_roles.revoked_at IS NULL))))));


--
-- Name: posyandu_kader_members kader_members_select; Type: POLICY; Schema: public; Owner: postgres
--

CREATE POLICY kader_members_select ON public.posyandu_kader_members FOR SELECT TO authenticated USING (((user_id = auth.uid()) OR (EXISTS ( SELECT 1
   FROM public.posyandu_units u
  WHERE ((u.id = posyandu_kader_members.posyandu_id) AND (u.leader_user_id = auth.uid())))) OR (EXISTS ( SELECT 1
   FROM public.account_roles
  WHERE ((account_roles.user_id = auth.uid()) AND (account_roles.role_code = ANY (ARRAY['admin'::text, 'kader'::text])) AND (account_roles.revoked_at IS NULL))))));


--
-- Name: kader_tasks; Type: ROW SECURITY; Schema: public; Owner: postgres
--

ALTER TABLE public.kader_tasks ENABLE ROW LEVEL SECURITY;

--
-- Name: kader_types; Type: ROW SECURITY; Schema: public; Owner: postgres
--

ALTER TABLE public.kader_types ENABLE ROW LEVEL SECURITY;

--
-- Name: household_members members_insert; Type: POLICY; Schema: public; Owner: postgres
--

CREATE POLICY members_insert ON public.household_members FOR INSERT TO authenticated WITH CHECK ((EXISTS ( SELECT 1
   FROM public.households h
  WHERE ((h.id = household_members.household_id) AND ((h.primary_owner_user_id = auth.uid()) OR (EXISTS ( SELECT 1
           FROM public.account_roles
          WHERE ((account_roles.user_id = auth.uid()) AND (account_roles.role_code = ANY (ARRAY['kader'::text, 'admin'::text])) AND (account_roles.revoked_at IS NULL)))))))));


--
-- Name: household_members members_select; Type: POLICY; Schema: public; Owner: postgres
--

CREATE POLICY members_select ON public.household_members FOR SELECT TO authenticated USING (((user_id = auth.uid()) OR (EXISTS ( SELECT 1
   FROM public.households h
  WHERE ((h.id = household_members.household_id) AND ((h.primary_owner_user_id = auth.uid()) OR (EXISTS ( SELECT 1
           FROM public.household_members m2
          WHERE ((m2.household_id = h.id) AND (m2.user_id = auth.uid())))))))) OR (EXISTS ( SELECT 1
   FROM public.account_roles
  WHERE ((account_roles.user_id = auth.uid()) AND (account_roles.role_code = ANY (ARRAY['kader'::text, 'admin'::text])) AND (account_roles.revoked_at IS NULL))))));


--
-- Name: household_members members_update; Type: POLICY; Schema: public; Owner: postgres
--

CREATE POLICY members_update ON public.household_members FOR UPDATE TO authenticated USING (((user_id = auth.uid()) OR (EXISTS ( SELECT 1
   FROM public.households h
  WHERE ((h.id = household_members.household_id) AND (h.primary_owner_user_id = auth.uid())))) OR (EXISTS ( SELECT 1
   FROM public.account_roles
  WHERE ((account_roles.user_id = auth.uid()) AND (account_roles.role_code = ANY (ARRAY['kader'::text, 'admin'::text])) AND (account_roles.revoked_at IS NULL))))));


--
-- Name: posyandu_attendance_logs; Type: ROW SECURITY; Schema: public; Owner: postgres
--

ALTER TABLE public.posyandu_attendance_logs ENABLE ROW LEVEL SECURITY;

--
-- Name: posyandu_events; Type: ROW SECURITY; Schema: public; Owner: postgres
--

ALTER TABLE public.posyandu_events ENABLE ROW LEVEL SECURITY;

--
-- Name: posyandu_form_settings; Type: ROW SECURITY; Schema: public; Owner: postgres
--

ALTER TABLE public.posyandu_form_settings ENABLE ROW LEVEL SECURITY;

--
-- Name: posyandu_units posyandu_insert; Type: POLICY; Schema: public; Owner: postgres
--

CREATE POLICY posyandu_insert ON public.posyandu_units FOR INSERT TO authenticated WITH CHECK (true);


--
-- Name: posyandu_kader_members; Type: ROW SECURITY; Schema: public; Owner: postgres
--

ALTER TABLE public.posyandu_kader_members ENABLE ROW LEVEL SECURITY;

--
-- Name: posyandu_notifications; Type: ROW SECURITY; Schema: public; Owner: postgres
--

ALTER TABLE public.posyandu_notifications ENABLE ROW LEVEL SECURITY;

--
-- Name: posyandu_units posyandu_select; Type: POLICY; Schema: public; Owner: postgres
--

CREATE POLICY posyandu_select ON public.posyandu_units FOR SELECT TO authenticated USING (((status = 'verified'::text) OR (leader_user_id = auth.uid()) OR (EXISTS ( SELECT 1
   FROM public.account_roles
  WHERE ((account_roles.user_id = auth.uid()) AND (account_roles.role_code = 'admin'::text) AND (account_roles.revoked_at IS NULL))))));


--
-- Name: posyandu_units posyandu_select_anon; Type: POLICY; Schema: public; Owner: postgres
--

CREATE POLICY posyandu_select_anon ON public.posyandu_units FOR SELECT TO anon USING ((status = 'verified'::text));


--
-- Name: posyandu_service_fields; Type: ROW SECURITY; Schema: public; Owner: postgres
--

ALTER TABLE public.posyandu_service_fields ENABLE ROW LEVEL SECURITY;

--
-- Name: posyandu_units; Type: ROW SECURITY; Schema: public; Owner: postgres
--

ALTER TABLE public.posyandu_units ENABLE ROW LEVEL SECURITY;

--
-- Name: posyandu_units posyandu_update; Type: POLICY; Schema: public; Owner: postgres
--

CREATE POLICY posyandu_update ON public.posyandu_units FOR UPDATE TO authenticated USING (((leader_user_id = auth.uid()) OR (EXISTS ( SELECT 1
   FROM public.account_roles
  WHERE ((account_roles.user_id = auth.uid()) AND (account_roles.role_code = 'admin'::text) AND (account_roles.revoked_at IS NULL))))));


--
-- Name: privacy_notices; Type: ROW SECURITY; Schema: public; Owner: postgres
--

ALTER TABLE public.privacy_notices ENABLE ROW LEVEL SECURITY;

--
-- Name: program_resources; Type: ROW SECURITY; Schema: public; Owner: postgres
--

ALTER TABLE public.program_resources ENABLE ROW LEVEL SECURITY;

--
-- Name: program_stock_movements; Type: ROW SECURITY; Schema: public; Owner: postgres
--

ALTER TABLE public.program_stock_movements ENABLE ROW LEVEL SECURITY;

--
-- Name: programs; Type: ROW SECURITY; Schema: public; Owner: postgres
--

ALTER TABLE public.programs ENABLE ROW LEVEL SECURITY;

--
-- Name: programs programs_select_anon; Type: POLICY; Schema: public; Owner: postgres
--

CREATE POLICY programs_select_anon ON public.programs FOR SELECT TO anon USING ((status = 'published'::text));


--
-- Name: programs programs_select_published; Type: POLICY; Schema: public; Owner: postgres
--

CREATE POLICY programs_select_published ON public.programs FOR SELECT TO authenticated USING (((status = 'published'::text) OR (EXISTS ( SELECT 1
   FROM public.account_roles
  WHERE ((account_roles.user_id = auth.uid()) AND (account_roles.role_code = ANY (ARRAY['admin'::text, 'kader'::text])) AND (account_roles.revoked_at IS NULL))))));


--
-- Name: qr_issues; Type: ROW SECURITY; Schema: public; Owner: postgres
--

ALTER TABLE public.qr_issues ENABLE ROW LEVEL SECURITY;

--
-- Name: identity_options read_identity_options; Type: POLICY; Schema: public; Owner: postgres
--

CREATE POLICY read_identity_options ON public.identity_options FOR SELECT TO authenticated USING (true);


--
-- Name: registration_cases; Type: ROW SECURITY; Schema: public; Owner: postgres
--

ALTER TABLE public.registration_cases ENABLE ROW LEVEL SECURITY;

--
-- Name: service_areas; Type: ROW SECURITY; Schema: public; Owner: postgres
--

ALTER TABLE public.service_areas ENABLE ROW LEVEL SECURITY;

--
-- Name: kader_form_submissions submissions_delete; Type: POLICY; Schema: public; Owner: postgres
--

CREATE POLICY submissions_delete ON public.kader_form_submissions FOR DELETE TO authenticated USING (((kader_user_id = auth.uid()) OR public.is_admin()));


--
-- Name: kader_form_submissions submissions_insert; Type: POLICY; Schema: public; Owner: postgres
--

CREATE POLICY submissions_insert ON public.kader_form_submissions FOR INSERT TO authenticated WITH CHECK ((kader_user_id = auth.uid()));


--
-- Name: kader_form_submissions submissions_select; Type: POLICY; Schema: public; Owner: postgres
--

CREATE POLICY submissions_select ON public.kader_form_submissions FOR SELECT TO authenticated, anon USING (true);


--
-- Name: kader_form_submissions submissions_update; Type: POLICY; Schema: public; Owner: postgres
--

CREATE POLICY submissions_update ON public.kader_form_submissions FOR UPDATE TO authenticated USING (((kader_user_id = auth.uid()) OR public.is_admin())) WITH CHECK (((kader_user_id = auth.uid()) OR public.is_admin()));


--
-- Name: kader_form_templates templates_select_all; Type: POLICY; Schema: public; Owner: postgres
--

CREATE POLICY templates_select_all ON public.kader_form_templates FOR SELECT TO authenticated USING ((active = true));


--
-- Name: kader_form_templates templates_select_anon; Type: POLICY; Schema: public; Owner: postgres
--

CREATE POLICY templates_select_anon ON public.kader_form_templates FOR SELECT TO anon USING ((active = true));


--
-- Name: unit_form_mandates; Type: ROW SECURITY; Schema: public; Owner: postgres
--

ALTER TABLE public.unit_form_mandates ENABLE ROW LEVEL SECURITY;

--
-- Name: unit_input_permissions; Type: ROW SECURITY; Schema: public; Owner: postgres
--

ALTER TABLE public.unit_input_permissions ENABLE ROW LEVEL SECURITY;

--
-- Name: SCHEMA public; Type: ACL; Schema: -; Owner: pg_database_owner
--

GRANT USAGE ON SCHEMA public TO postgres;
GRANT USAGE ON SCHEMA public TO anon;
GRANT USAGE ON SCHEMA public TO authenticated;
GRANT USAGE ON SCHEMA public TO service_role;


--
-- Name: FUNCTION capture_legacy_identity(); Type: ACL; Schema: private; Owner: postgres
--

REVOKE ALL ON FUNCTION private.capture_legacy_identity() FROM PUBLIC;


--
-- Name: FUNCTION confirm_case_identity(p_token uuid, p_photo_id uuid, p_full_name text, p_guardian_name text, p_contact_phone text, p_visit_address text); Type: ACL; Schema: private; Owner: postgres
--

REVOKE ALL ON FUNCTION private.confirm_case_identity(p_token uuid, p_photo_id uuid, p_full_name text, p_guardian_name text, p_contact_phone text, p_visit_address text) FROM PUBLIC;
GRANT ALL ON FUNCTION private.confirm_case_identity(p_token uuid, p_photo_id uuid, p_full_name text, p_guardian_name text, p_contact_phone text, p_visit_address text) TO service_role;


--
-- Name: FUNCTION confirm_case_identity(p_token uuid, p_photo_id uuid, p_full_name text, p_guardian_name text, p_contact_phone text, p_visit_address text, p_photo_consent boolean); Type: ACL; Schema: private; Owner: postgres
--

REVOKE ALL ON FUNCTION private.confirm_case_identity(p_token uuid, p_photo_id uuid, p_full_name text, p_guardian_name text, p_contact_phone text, p_visit_address text, p_photo_consent boolean) FROM PUBLIC;
GRANT ALL ON FUNCTION private.confirm_case_identity(p_token uuid, p_photo_id uuid, p_full_name text, p_guardian_name text, p_contact_phone text, p_visit_address text, p_photo_consent boolean) TO service_role;


--
-- Name: FUNCTION family_email(); Type: ACL; Schema: private; Owner: postgres
--

REVOKE ALL ON FUNCTION private.family_email() FROM PUBLIC;


--
-- Name: FUNCTION family_lookup(value text); Type: ACL; Schema: private; Owner: postgres
--

REVOKE ALL ON FUNCTION private.family_lookup(value text) FROM PUBLIC;


--
-- Name: FUNCTION family_mask(value text); Type: ACL; Schema: private; Owner: postgres
--

REVOKE ALL ON FUNCTION private.family_mask(value text) FROM PUBLIC;


--
-- Name: FUNCTION family_open(value bytea); Type: ACL; Schema: private; Owner: postgres
--

REVOKE ALL ON FUNCTION private.family_open(value bytea) FROM PUBLIC;


--
-- Name: FUNCTION family_seal(value text); Type: ACL; Schema: private; Owner: postgres
--

REVOKE ALL ON FUNCTION private.family_seal(value text) FROM PUBLIC;


--
-- Name: FUNCTION has_home(u uuid); Type: ACL; Schema: private; Owner: postgres
--

REVOKE ALL ON FUNCTION private.has_home(u uuid) FROM PUBLIC;


--
-- Name: FUNCTION lock_assigned_case_qr(p_token uuid); Type: ACL; Schema: private; Owner: postgres
--

REVOKE ALL ON FUNCTION private.lock_assigned_case_qr(p_token uuid) FROM PUBLIC;


--
-- Name: FUNCTION purge_due_registrations(); Type: ACL; Schema: private; Owner: postgres
--

REVOKE ALL ON FUNCTION private.purge_due_registrations() FROM PUBLIC;


--
-- Name: FUNCTION qr_legacy_confirm_case_identity(p_token uuid, p_photo_id uuid, p_full_name text, p_guardian_name text, p_contact_phone text, p_visit_address text); Type: ACL; Schema: private; Owner: postgres
--

REVOKE ALL ON FUNCTION private.qr_legacy_confirm_case_identity(p_token uuid, p_photo_id uuid, p_full_name text, p_guardian_name text, p_contact_phone text, p_visit_address text) FROM PUBLIC;
GRANT ALL ON FUNCTION private.qr_legacy_confirm_case_identity(p_token uuid, p_photo_id uuid, p_full_name text, p_guardian_name text, p_contact_phone text, p_visit_address text) TO service_role;


--
-- Name: FUNCTION qr_legacy_confirm_case_identity(p_token uuid, p_photo_id uuid, p_full_name text, p_guardian_name text, p_contact_phone text, p_visit_address text, p_photo_consent boolean, p_ktp_checked boolean); Type: ACL; Schema: private; Owner: postgres
--

REVOKE ALL ON FUNCTION private.qr_legacy_confirm_case_identity(p_token uuid, p_photo_id uuid, p_full_name text, p_guardian_name text, p_contact_phone text, p_visit_address text, p_photo_consent boolean, p_ktp_checked boolean) FROM PUBLIC;
GRANT ALL ON FUNCTION private.qr_legacy_confirm_case_identity(p_token uuid, p_photo_id uuid, p_full_name text, p_guardian_name text, p_contact_phone text, p_visit_address text, p_photo_consent boolean, p_ktp_checked boolean) TO service_role;


--
-- Name: FUNCTION qr_legacy_reject_case_identity(p_token uuid, p_reason text); Type: ACL; Schema: private; Owner: postgres
--

REVOKE ALL ON FUNCTION private.qr_legacy_reject_case_identity(p_token uuid, p_reason text) FROM PUBLIC;
GRANT ALL ON FUNCTION private.qr_legacy_reject_case_identity(p_token uuid, p_reason text) TO service_role;


--
-- Name: FUNCTION seal_family_identity(); Type: ACL; Schema: private; Owner: postgres
--

REVOKE ALL ON FUNCTION private.seal_family_identity() FROM PUBLIC;


--
-- Name: FUNCTION sync_qr_consumption(); Type: ACL; Schema: private; Owner: postgres
--

REVOKE ALL ON FUNCTION private.sync_qr_consumption() FROM PUBLIC;


--
-- Name: FUNCTION active_privacy_notice(); Type: ACL; Schema: public; Owner: postgres
--

REVOKE ALL ON FUNCTION public.active_privacy_notice() FROM PUBLIC;
GRANT ALL ON FUNCTION public.active_privacy_notice() TO service_role;
GRANT ALL ON FUNCTION public.active_privacy_notice() TO authenticated;
GRANT ALL ON FUNCTION public.active_privacy_notice() TO anon;


--
-- Name: FUNCTION active_service_areas(); Type: ACL; Schema: public; Owner: postgres
--

REVOKE ALL ON FUNCTION public.active_service_areas() FROM PUBLIC;
GRANT ALL ON FUNCTION public.active_service_areas() TO service_role;
GRANT ALL ON FUNCTION public.active_service_areas() TO authenticated;
GRANT ALL ON FUNCTION public.active_service_areas() TO anon;


--
-- Name: FUNCTION assign_kader_task(p_registration_id uuid, p_kader_user_id uuid, p_kind text, p_due_on date); Type: ACL; Schema: public; Owner: postgres
--

REVOKE ALL ON FUNCTION public.assign_kader_task(p_registration_id uuid, p_kader_user_id uuid, p_kind text, p_due_on date) FROM PUBLIC;
GRANT ALL ON FUNCTION public.assign_kader_task(p_registration_id uuid, p_kader_user_id uuid, p_kind text, p_due_on date) TO service_role;
GRANT ALL ON FUNCTION public.assign_kader_task(p_registration_id uuid, p_kader_user_id uuid, p_kind text, p_due_on date) TO authenticated;


--
-- Name: FUNCTION check_citizen_identity_completeness(p_email text); Type: ACL; Schema: public; Owner: postgres
--

GRANT ALL ON FUNCTION public.check_citizen_identity_completeness(p_email text) TO anon;
GRANT ALL ON FUNCTION public.check_citizen_identity_completeness(p_email text) TO authenticated;
GRANT ALL ON FUNCTION public.check_citizen_identity_completeness(p_email text) TO service_role;


--
-- Name: FUNCTION check_unit_form_submission(); Type: ACL; Schema: public; Owner: postgres
--

REVOKE ALL ON FUNCTION public.check_unit_form_submission() FROM PUBLIC;
GRANT ALL ON FUNCTION public.check_unit_form_submission() TO authenticated;
GRANT ALL ON FUNCTION public.check_unit_form_submission() TO service_role;


--
-- Name: FUNCTION confirm_case_identity(p_token uuid, p_photo_id uuid, p_full_name text, p_guardian_name text, p_contact_phone text, p_visit_address text); Type: ACL; Schema: public; Owner: postgres
--

REVOKE ALL ON FUNCTION public.confirm_case_identity(p_token uuid, p_photo_id uuid, p_full_name text, p_guardian_name text, p_contact_phone text, p_visit_address text) FROM PUBLIC;
GRANT ALL ON FUNCTION public.confirm_case_identity(p_token uuid, p_photo_id uuid, p_full_name text, p_guardian_name text, p_contact_phone text, p_visit_address text) TO authenticated;
GRANT ALL ON FUNCTION public.confirm_case_identity(p_token uuid, p_photo_id uuid, p_full_name text, p_guardian_name text, p_contact_phone text, p_visit_address text) TO service_role;


--
-- Name: FUNCTION confirm_case_identity(p_token uuid, p_photo_id uuid, p_full_name text, p_guardian_name text, p_contact_phone text, p_visit_address text, p_photo_consent boolean, p_ktp_checked boolean); Type: ACL; Schema: public; Owner: postgres
--

REVOKE ALL ON FUNCTION public.confirm_case_identity(p_token uuid, p_photo_id uuid, p_full_name text, p_guardian_name text, p_contact_phone text, p_visit_address text, p_photo_consent boolean, p_ktp_checked boolean) FROM PUBLIC;
GRANT ALL ON FUNCTION public.confirm_case_identity(p_token uuid, p_photo_id uuid, p_full_name text, p_guardian_name text, p_contact_phone text, p_visit_address text, p_photo_consent boolean, p_ktp_checked boolean) TO authenticated;
GRANT ALL ON FUNCTION public.confirm_case_identity(p_token uuid, p_photo_id uuid, p_full_name text, p_guardian_name text, p_contact_phone text, p_visit_address text, p_photo_consent boolean, p_ktp_checked boolean) TO service_role;


--
-- Name: FUNCTION correct_registration(p_registration_id uuid, p_full_name text, p_person_type text, p_guardian_name text, p_contact_phone text, p_visit_address text, p_area_code text, p_notice_version text); Type: ACL; Schema: public; Owner: postgres
--

REVOKE ALL ON FUNCTION public.correct_registration(p_registration_id uuid, p_full_name text, p_person_type text, p_guardian_name text, p_contact_phone text, p_visit_address text, p_area_code text, p_notice_version text) FROM PUBLIC;
GRANT ALL ON FUNCTION public.correct_registration(p_registration_id uuid, p_full_name text, p_person_type text, p_guardian_name text, p_contact_phone text, p_visit_address text, p_area_code text, p_notice_version text) TO service_role;
GRANT ALL ON FUNCTION public.correct_registration(p_registration_id uuid, p_full_name text, p_person_type text, p_guardian_name text, p_contact_phone text, p_visit_address text, p_area_code text, p_notice_version text) TO authenticated;


--
-- Name: FUNCTION create_posyandu_event(p_posyandu_id uuid, p_title text, p_description text, p_event_type text, p_event_date date, p_start_time text, p_end_time text, p_location_note text, p_linked_template_id text); Type: ACL; Schema: public; Owner: postgres
--

GRANT ALL ON FUNCTION public.create_posyandu_event(p_posyandu_id uuid, p_title text, p_description text, p_event_type text, p_event_date date, p_start_time text, p_end_time text, p_location_note text, p_linked_template_id text) TO anon;
GRANT ALL ON FUNCTION public.create_posyandu_event(p_posyandu_id uuid, p_title text, p_description text, p_event_type text, p_event_date date, p_start_time text, p_end_time text, p_location_note text, p_linked_template_id text) TO authenticated;
GRANT ALL ON FUNCTION public.create_posyandu_event(p_posyandu_id uuid, p_title text, p_description text, p_event_type text, p_event_date date, p_start_time text, p_end_time text, p_location_note text, p_linked_template_id text) TO service_role;


--
-- Name: FUNCTION decide_household_request(p_id uuid, p_accept boolean); Type: ACL; Schema: public; Owner: postgres
--

REVOKE ALL ON FUNCTION public.decide_household_request(p_id uuid, p_accept boolean) FROM PUBLIC;
GRANT ALL ON FUNCTION public.decide_household_request(p_id uuid, p_accept boolean) TO authenticated;
GRANT ALL ON FUNCTION public.decide_household_request(p_id uuid, p_accept boolean) TO service_role;


--
-- Name: FUNCTION delete_posyandu_kader_member(p_member_id uuid); Type: ACL; Schema: public; Owner: postgres
--

GRANT ALL ON FUNCTION public.delete_posyandu_kader_member(p_member_id uuid) TO anon;
GRANT ALL ON FUNCTION public.delete_posyandu_kader_member(p_member_id uuid) TO authenticated;
GRANT ALL ON FUNCTION public.delete_posyandu_kader_member(p_member_id uuid) TO service_role;


--
-- Name: FUNCTION enforce_program_claim_rules(); Type: ACL; Schema: public; Owner: postgres
--

GRANT ALL ON FUNCTION public.enforce_program_claim_rules() TO anon;
GRANT ALL ON FUNCTION public.enforce_program_claim_rules() TO authenticated;
GRANT ALL ON FUNCTION public.enforce_program_claim_rules() TO service_role;


--
-- Name: FUNCTION family_requests(); Type: ACL; Schema: public; Owner: postgres
--

REVOKE ALL ON FUNCTION public.family_requests() FROM PUBLIC;
GRANT ALL ON FUNCTION public.family_requests() TO authenticated;
GRANT ALL ON FUNCTION public.family_requests() TO service_role;


--
-- Name: FUNCTION form_admin(); Type: ACL; Schema: public; Owner: postgres
--

REVOKE ALL ON FUNCTION public.form_admin() FROM PUBLIC;
GRANT ALL ON FUNCTION public.form_admin() TO authenticated;
GRANT ALL ON FUNCTION public.form_admin() TO service_role;


--
-- Name: FUNCTION form_roster(p_unit uuid); Type: ACL; Schema: public; Owner: postgres
--

REVOKE ALL ON FUNCTION public.form_roster(p_unit uuid) FROM PUBLIC;
GRANT ALL ON FUNCTION public.form_roster(p_unit uuid) TO authenticated;
GRANT ALL ON FUNCTION public.form_roster(p_unit uuid) TO service_role;


--
-- Name: FUNCTION get_citizen_posyandu_feed(); Type: ACL; Schema: public; Owner: postgres
--

GRANT ALL ON FUNCTION public.get_citizen_posyandu_feed() TO anon;
GRANT ALL ON FUNCTION public.get_citizen_posyandu_feed() TO authenticated;
GRANT ALL ON FUNCTION public.get_citizen_posyandu_feed() TO service_role;


--
-- Name: FUNCTION get_identity_photo(p_registration_id uuid); Type: ACL; Schema: public; Owner: postgres
--

REVOKE ALL ON FUNCTION public.get_identity_photo(p_registration_id uuid) FROM PUBLIC;
GRANT ALL ON FUNCTION public.get_identity_photo(p_registration_id uuid) TO service_role;
GRANT ALL ON FUNCTION public.get_identity_photo(p_registration_id uuid) TO authenticated;


--
-- Name: FUNCTION get_kader_overall_stats(); Type: ACL; Schema: public; Owner: postgres
--

GRANT ALL ON FUNCTION public.get_kader_overall_stats() TO anon;
GRANT ALL ON FUNCTION public.get_kader_overall_stats() TO authenticated;
GRANT ALL ON FUNCTION public.get_kader_overall_stats() TO service_role;


--
-- Name: FUNCTION get_my_household(); Type: ACL; Schema: public; Owner: postgres
--

GRANT ALL ON FUNCTION public.get_my_household() TO anon;
GRANT ALL ON FUNCTION public.get_my_household() TO authenticated;
GRANT ALL ON FUNCTION public.get_my_household() TO service_role;


--
-- Name: FUNCTION get_my_identity(); Type: ACL; Schema: public; Owner: postgres
--

REVOKE ALL ON FUNCTION public.get_my_identity() FROM PUBLIC;
GRANT ALL ON FUNCTION public.get_my_identity() TO authenticated;
GRANT ALL ON FUNCTION public.get_my_identity() TO service_role;


--
-- Name: FUNCTION get_my_posyandu_unit(); Type: ACL; Schema: public; Owner: postgres
--

GRANT ALL ON FUNCTION public.get_my_posyandu_unit() TO anon;
GRANT ALL ON FUNCTION public.get_my_posyandu_unit() TO authenticated;
GRANT ALL ON FUNCTION public.get_my_posyandu_unit() TO service_role;


--
-- Name: FUNCTION get_posyandu_monthly_spj(p_unit_id uuid, p_month_offset integer); Type: ACL; Schema: public; Owner: postgres
--

GRANT ALL ON FUNCTION public.get_posyandu_monthly_spj(p_unit_id uuid, p_month_offset integer) TO anon;
GRANT ALL ON FUNCTION public.get_posyandu_monthly_spj(p_unit_id uuid, p_month_offset integer) TO authenticated;
GRANT ALL ON FUNCTION public.get_posyandu_monthly_spj(p_unit_id uuid, p_month_offset integer) TO service_role;


--
-- Name: FUNCTION grant_kader_by_email(p_email text); Type: ACL; Schema: public; Owner: postgres
--

REVOKE ALL ON FUNCTION public.grant_kader_by_email(p_email text) FROM PUBLIC;
GRANT ALL ON FUNCTION public.grant_kader_by_email(p_email text) TO service_role;
GRANT ALL ON FUNCTION public.grant_kader_by_email(p_email text) TO authenticated;


--
-- Name: FUNCTION handle_new_user_citizen_role(); Type: ACL; Schema: public; Owner: postgres
--

GRANT ALL ON FUNCTION public.handle_new_user_citizen_role() TO anon;
GRANT ALL ON FUNCTION public.handle_new_user_citizen_role() TO authenticated;
GRANT ALL ON FUNCTION public.handle_new_user_citizen_role() TO service_role;


--
-- Name: FUNCTION invite_household_email(p_email text); Type: ACL; Schema: public; Owner: postgres
--

REVOKE ALL ON FUNCTION public.invite_household_email(p_email text) FROM PUBLIC;
GRANT ALL ON FUNCTION public.invite_household_email(p_email text) TO authenticated;
GRANT ALL ON FUNCTION public.invite_household_email(p_email text) TO service_role;


--
-- Name: FUNCTION is_admin(); Type: ACL; Schema: public; Owner: postgres
--

GRANT ALL ON FUNCTION public.is_admin() TO anon;
GRANT ALL ON FUNCTION public.is_admin() TO authenticated;
GRANT ALL ON FUNCTION public.is_admin() TO service_role;


--
-- Name: FUNCTION is_kader_or_admin(); Type: ACL; Schema: public; Owner: postgres
--

GRANT ALL ON FUNCTION public.is_kader_or_admin() TO anon;
GRANT ALL ON FUNCTION public.is_kader_or_admin() TO authenticated;
GRANT ALL ON FUNCTION public.is_kader_or_admin() TO service_role;


--
-- Name: FUNCTION issue_case_qr(p_registration_id uuid); Type: ACL; Schema: public; Owner: postgres
--

REVOKE ALL ON FUNCTION public.issue_case_qr(p_registration_id uuid) FROM PUBLIC;
GRANT ALL ON FUNCTION public.issue_case_qr(p_registration_id uuid) TO service_role;
GRANT ALL ON FUNCTION public.issue_case_qr(p_registration_id uuid) TO authenticated;


--
-- Name: FUNCTION issue_case_qr_v2(p_registration_id uuid); Type: ACL; Schema: public; Owner: postgres
--

REVOKE ALL ON FUNCTION public.issue_case_qr_v2(p_registration_id uuid) FROM PUBLIC;
GRANT ALL ON FUNCTION public.issue_case_qr_v2(p_registration_id uuid) TO authenticated;
GRANT ALL ON FUNCTION public.issue_case_qr_v2(p_registration_id uuid) TO service_role;


--
-- Name: FUNCTION join_household_by_code(p_code text); Type: ACL; Schema: public; Owner: postgres
--

REVOKE ALL ON FUNCTION public.join_household_by_code(p_code text) FROM PUBLIC;
GRANT ALL ON FUNCTION public.join_household_by_code(p_code text) TO authenticated;
GRANT ALL ON FUNCTION public.join_household_by_code(p_code text) TO service_role;


--
-- Name: FUNCTION kader_area_summary(); Type: ACL; Schema: public; Owner: postgres
--

REVOKE ALL ON FUNCTION public.kader_area_summary() FROM PUBLIC;
GRANT ALL ON FUNCTION public.kader_area_summary() TO authenticated;
GRANT ALL ON FUNCTION public.kader_area_summary() TO service_role;


--
-- Name: FUNCTION kader_classification_options(); Type: ACL; Schema: public; Owner: postgres
--

REVOKE ALL ON FUNCTION public.kader_classification_options() FROM PUBLIC;
GRANT ALL ON FUNCTION public.kader_classification_options() TO authenticated;
GRANT ALL ON FUNCTION public.kader_classification_options() TO service_role;


--
-- Name: FUNCTION list_account_candidates(); Type: ACL; Schema: public; Owner: postgres
--

REVOKE ALL ON FUNCTION public.list_account_candidates() FROM PUBLIC;
GRANT ALL ON FUNCTION public.list_account_candidates() TO service_role;
GRANT ALL ON FUNCTION public.list_account_candidates() TO authenticated;


--
-- Name: FUNCTION list_case_edits(p_registration_id uuid); Type: ACL; Schema: public; Owner: postgres
--

REVOKE ALL ON FUNCTION public.list_case_edits(p_registration_id uuid) FROM PUBLIC;
GRANT ALL ON FUNCTION public.list_case_edits(p_registration_id uuid) TO service_role;
GRANT ALL ON FUNCTION public.list_case_edits(p_registration_id uuid) TO authenticated;


--
-- Name: FUNCTION list_kader_deactivation_requests(); Type: ACL; Schema: public; Owner: postgres
--

GRANT ALL ON FUNCTION public.list_kader_deactivation_requests() TO anon;
GRANT ALL ON FUNCTION public.list_kader_deactivation_requests() TO authenticated;
GRANT ALL ON FUNCTION public.list_kader_deactivation_requests() TO service_role;


--
-- Name: FUNCTION list_kader_directory(); Type: ACL; Schema: public; Owner: postgres
--

REVOKE ALL ON FUNCTION public.list_kader_directory() FROM PUBLIC;
GRANT ALL ON FUNCTION public.list_kader_directory() TO service_role;
GRANT ALL ON FUNCTION public.list_kader_directory() TO authenticated;


--
-- Name: FUNCTION list_kader_tasks(); Type: ACL; Schema: public; Owner: postgres
--

REVOKE ALL ON FUNCTION public.list_kader_tasks() FROM PUBLIC;
GRANT ALL ON FUNCTION public.list_kader_tasks() TO service_role;
GRANT ALL ON FUNCTION public.list_kader_tasks() TO authenticated;


--
-- Name: FUNCTION list_posyandu_units_admin(); Type: ACL; Schema: public; Owner: postgres
--

GRANT ALL ON FUNCTION public.list_posyandu_units_admin() TO anon;
GRANT ALL ON FUNCTION public.list_posyandu_units_admin() TO authenticated;
GRANT ALL ON FUNCTION public.list_posyandu_units_admin() TO service_role;


--
-- Name: TABLE registration_cases; Type: ACL; Schema: public; Owner: postgres
--

GRANT ALL ON TABLE public.registration_cases TO service_role;


--
-- Name: FUNCTION list_registrations(); Type: ACL; Schema: public; Owner: postgres
--

REVOKE ALL ON FUNCTION public.list_registrations() FROM PUBLIC;
GRANT ALL ON FUNCTION public.list_registrations() TO service_role;
GRANT ALL ON FUNCTION public.list_registrations() TO authenticated;


--
-- Name: FUNCTION my_form_input(p_unit uuid); Type: ACL; Schema: public; Owner: postgres
--

REVOKE ALL ON FUNCTION public.my_form_input(p_unit uuid) FROM PUBLIC;
GRANT ALL ON FUNCTION public.my_form_input(p_unit uuid) TO authenticated;
GRANT ALL ON FUNCTION public.my_form_input(p_unit uuid) TO service_role;


--
-- Name: FUNCTION my_form_units(); Type: ACL; Schema: public; Owner: postgres
--

REVOKE ALL ON FUNCTION public.my_form_units() FROM PUBLIC;
GRANT ALL ON FUNCTION public.my_form_units() TO authenticated;
GRANT ALL ON FUNCTION public.my_form_units() TO service_role;


--
-- Name: FUNCTION my_kader_profile(); Type: ACL; Schema: public; Owner: postgres
--

GRANT ALL ON FUNCTION public.my_kader_profile() TO anon;
GRANT ALL ON FUNCTION public.my_kader_profile() TO authenticated;
GRANT ALL ON FUNCTION public.my_kader_profile() TO service_role;


--
-- Name: FUNCTION my_roles(); Type: ACL; Schema: public; Owner: postgres
--

REVOKE ALL ON FUNCTION public.my_roles() FROM PUBLIC;
GRANT ALL ON FUNCTION public.my_roles() TO service_role;
GRANT ALL ON FUNCTION public.my_roles() TO authenticated;


--
-- Name: FUNCTION my_weighing_members(p_unit uuid); Type: ACL; Schema: public; Owner: postgres
--

REVOKE ALL ON FUNCTION public.my_weighing_members(p_unit uuid) FROM PUBLIC;
GRANT ALL ON FUNCTION public.my_weighing_members(p_unit uuid) TO authenticated;
GRANT ALL ON FUNCTION public.my_weighing_members(p_unit uuid) TO service_role;


--
-- Name: FUNCTION open_identity_review(p_user uuid, p_reason text); Type: ACL; Schema: public; Owner: postgres
--

REVOKE ALL ON FUNCTION public.open_identity_review(p_user uuid, p_reason text) FROM PUBLIC;
GRANT ALL ON FUNCTION public.open_identity_review(p_user uuid, p_reason text) TO authenticated;
GRANT ALL ON FUNCTION public.open_identity_review(p_user uuid, p_reason text) TO service_role;


--
-- Name: FUNCTION preview_case_qr(p_token uuid); Type: ACL; Schema: public; Owner: postgres
--

REVOKE ALL ON FUNCTION public.preview_case_qr(p_token uuid) FROM PUBLIC;
GRANT ALL ON FUNCTION public.preview_case_qr(p_token uuid) TO authenticated;
GRANT ALL ON FUNCTION public.preview_case_qr(p_token uuid) TO service_role;


--
-- Name: FUNCTION reassign_kader_task(p_task_id uuid, p_kader_user_id uuid, p_due_on date); Type: ACL; Schema: public; Owner: postgres
--

REVOKE ALL ON FUNCTION public.reassign_kader_task(p_task_id uuid, p_kader_user_id uuid, p_due_on date) FROM PUBLIC;
GRANT ALL ON FUNCTION public.reassign_kader_task(p_task_id uuid, p_kader_user_id uuid, p_due_on date) TO service_role;
GRANT ALL ON FUNCTION public.reassign_kader_task(p_task_id uuid, p_kader_user_id uuid, p_due_on date) TO authenticated;


--
-- Name: FUNCTION record_posyandu_field(p_member uuid, p_field text, p_start date, p_reference text); Type: ACL; Schema: public; Owner: postgres
--

REVOKE ALL ON FUNCTION public.record_posyandu_field(p_member uuid, p_field text, p_start date, p_reference text) FROM PUBLIC;
GRANT ALL ON FUNCTION public.record_posyandu_field(p_member uuid, p_field text, p_start date, p_reference text) TO authenticated;
GRANT ALL ON FUNCTION public.record_posyandu_field(p_member uuid, p_field text, p_start date, p_reference text) TO service_role;


--
-- Name: FUNCTION reject_case_identity(p_token uuid, p_reason text); Type: ACL; Schema: public; Owner: postgres
--

REVOKE ALL ON FUNCTION public.reject_case_identity(p_token uuid, p_reason text) FROM PUBLIC;
GRANT ALL ON FUNCTION public.reject_case_identity(p_token uuid, p_reason text) TO authenticated;
GRANT ALL ON FUNCTION public.reject_case_identity(p_token uuid, p_reason text) TO service_role;


--
-- Name: FUNCTION request_kader_deactivation(p_member_id uuid, p_reason text); Type: ACL; Schema: public; Owner: postgres
--

GRANT ALL ON FUNCTION public.request_kader_deactivation(p_member_id uuid, p_reason text) TO anon;
GRANT ALL ON FUNCTION public.request_kader_deactivation(p_member_id uuid, p_reason text) TO authenticated;
GRANT ALL ON FUNCTION public.request_kader_deactivation(p_member_id uuid, p_reason text) TO service_role;


--
-- Name: FUNCTION resolve_posyandu_village(); Type: ACL; Schema: public; Owner: postgres
--

GRANT ALL ON FUNCTION public.resolve_posyandu_village() TO anon;
GRANT ALL ON FUNCTION public.resolve_posyandu_village() TO authenticated;
GRANT ALL ON FUNCTION public.resolve_posyandu_village() TO service_role;


--
-- Name: FUNCTION review_kader_deactivation(p_member_id uuid, p_decision text, p_note text); Type: ACL; Schema: public; Owner: postgres
--

GRANT ALL ON FUNCTION public.review_kader_deactivation(p_member_id uuid, p_decision text, p_note text) TO anon;
GRANT ALL ON FUNCTION public.review_kader_deactivation(p_member_id uuid, p_decision text, p_note text) TO authenticated;
GRANT ALL ON FUNCTION public.review_kader_deactivation(p_member_id uuid, p_decision text, p_note text) TO service_role;


--
-- Name: FUNCTION review_registration(p_registration_id uuid, p_status text, p_note text); Type: ACL; Schema: public; Owner: postgres
--

REVOKE ALL ON FUNCTION public.review_registration(p_registration_id uuid, p_status text, p_note text) FROM PUBLIC;
GRANT ALL ON FUNCTION public.review_registration(p_registration_id uuid, p_status text, p_note text) TO service_role;
GRANT ALL ON FUNCTION public.review_registration(p_registration_id uuid, p_status text, p_note text) TO authenticated;


--
-- Name: FUNCTION revoke_kader_by_email(p_email text); Type: ACL; Schema: public; Owner: postgres
--

REVOKE ALL ON FUNCTION public.revoke_kader_by_email(p_email text) FROM PUBLIC;
GRANT ALL ON FUNCTION public.revoke_kader_by_email(p_email text) TO service_role;
GRANT ALL ON FUNCTION public.revoke_kader_by_email(p_email text) TO authenticated;


--
-- Name: FUNCTION rpc_create_medical_referral(p_member_id uuid, p_origin_posyandu_id uuid, p_destination_hospital_name text, p_diagnosis_category text, p_urgency text, p_clinical_notes text); Type: ACL; Schema: public; Owner: postgres
--

REVOKE ALL ON FUNCTION public.rpc_create_medical_referral(p_member_id uuid, p_origin_posyandu_id uuid, p_destination_hospital_name text, p_diagnosis_category text, p_urgency text, p_clinical_notes text) FROM PUBLIC;
GRANT ALL ON FUNCTION public.rpc_create_medical_referral(p_member_id uuid, p_origin_posyandu_id uuid, p_destination_hospital_name text, p_diagnosis_category text, p_urgency text, p_clinical_notes text) TO authenticated;
GRANT ALL ON FUNCTION public.rpc_create_medical_referral(p_member_id uuid, p_origin_posyandu_id uuid, p_destination_hospital_name text, p_diagnosis_category text, p_urgency text, p_clinical_notes text) TO service_role;


--
-- Name: FUNCTION rpc_get_child_growth_summary(p_member_id uuid); Type: ACL; Schema: public; Owner: postgres
--

GRANT ALL ON FUNCTION public.rpc_get_child_growth_summary(p_member_id uuid) TO anon;
GRANT ALL ON FUNCTION public.rpc_get_child_growth_summary(p_member_id uuid) TO authenticated;
GRANT ALL ON FUNCTION public.rpc_get_child_growth_summary(p_member_id uuid) TO service_role;


--
-- Name: FUNCTION rpc_get_unit_referrals(p_posyandu_id uuid); Type: ACL; Schema: public; Owner: postgres
--

GRANT ALL ON FUNCTION public.rpc_get_unit_referrals(p_posyandu_id uuid) TO anon;
GRANT ALL ON FUNCTION public.rpc_get_unit_referrals(p_posyandu_id uuid) TO authenticated;
GRANT ALL ON FUNCTION public.rpc_get_unit_referrals(p_posyandu_id uuid) TO service_role;


--
-- Name: FUNCTION rpc_posyandu_fast_record_balita(p_posyandu_id uuid, p_session_id uuid, p_member_id uuid, p_full_name text, p_birth_date date, p_gender text, p_mother_name text, p_rt text, p_rw text, p_weight_kg numeric, p_height_cm numeric, p_posture text, p_head_circ numeric, p_arm_circ numeric, p_vitamin_a boolean, p_pmt boolean, p_immunization text, p_notes text); Type: ACL; Schema: public; Owner: postgres
--

REVOKE ALL ON FUNCTION public.rpc_posyandu_fast_record_balita(p_posyandu_id uuid, p_session_id uuid, p_member_id uuid, p_full_name text, p_birth_date date, p_gender text, p_mother_name text, p_rt text, p_rw text, p_weight_kg numeric, p_height_cm numeric, p_posture text, p_head_circ numeric, p_arm_circ numeric, p_vitamin_a boolean, p_pmt boolean, p_immunization text, p_notes text) FROM PUBLIC;
GRANT ALL ON FUNCTION public.rpc_posyandu_fast_record_balita(p_posyandu_id uuid, p_session_id uuid, p_member_id uuid, p_full_name text, p_birth_date date, p_gender text, p_mother_name text, p_rt text, p_rw text, p_weight_kg numeric, p_height_cm numeric, p_posture text, p_head_circ numeric, p_arm_circ numeric, p_vitamin_a boolean, p_pmt boolean, p_immunization text, p_notes text) TO authenticated;
GRANT ALL ON FUNCTION public.rpc_posyandu_fast_record_balita(p_posyandu_id uuid, p_session_id uuid, p_member_id uuid, p_full_name text, p_birth_date date, p_gender text, p_mother_name text, p_rt text, p_rw text, p_weight_kg numeric, p_height_cm numeric, p_posture text, p_head_circ numeric, p_arm_circ numeric, p_vitamin_a boolean, p_pmt boolean, p_immunization text, p_notes text) TO service_role;


--
-- Name: FUNCTION rpc_warga_claim_child_profile(p_claim_token text); Type: ACL; Schema: public; Owner: postgres
--

GRANT ALL ON FUNCTION public.rpc_warga_claim_child_profile(p_claim_token text) TO anon;
GRANT ALL ON FUNCTION public.rpc_warga_claim_child_profile(p_claim_token text) TO authenticated;
GRANT ALL ON FUNCTION public.rpc_warga_claim_child_profile(p_claim_token text) TO service_role;


--
-- Name: FUNCTION save_household(p_kk_number text, p_head_name text, p_head_nik text, p_address_street text, p_rt text, p_rw text, p_subdistrict text, p_district text, p_house_landmark text, p_contact_phone text, p_posyandu_id uuid); Type: ACL; Schema: public; Owner: postgres
--

GRANT ALL ON FUNCTION public.save_household(p_kk_number text, p_head_name text, p_head_nik text, p_address_street text, p_rt text, p_rw text, p_subdistrict text, p_district text, p_house_landmark text, p_contact_phone text, p_posyandu_id uuid) TO anon;
GRANT ALL ON FUNCTION public.save_household(p_kk_number text, p_head_name text, p_head_nik text, p_address_street text, p_rt text, p_rw text, p_subdistrict text, p_district text, p_house_landmark text, p_contact_phone text, p_posyandu_id uuid) TO authenticated;
GRANT ALL ON FUNCTION public.save_household(p_kk_number text, p_head_name text, p_head_nik text, p_address_street text, p_rt text, p_rw text, p_subdistrict text, p_district text, p_house_landmark text, p_contact_phone text, p_posyandu_id uuid) TO service_role;


--
-- Name: FUNCTION save_household_address(p_kk_number text, p_head_name text, p_head_nik text, p_address_street text, p_rt text, p_rw text, p_subdistrict text, p_district text, p_house_landmark text, p_contact_phone text, p_city text, p_posyandu_id uuid); Type: ACL; Schema: public; Owner: postgres
--

REVOKE ALL ON FUNCTION public.save_household_address(p_kk_number text, p_head_name text, p_head_nik text, p_address_street text, p_rt text, p_rw text, p_subdistrict text, p_district text, p_house_landmark text, p_contact_phone text, p_city text, p_posyandu_id uuid) FROM PUBLIC;
GRANT ALL ON FUNCTION public.save_household_address(p_kk_number text, p_head_name text, p_head_nik text, p_address_street text, p_rt text, p_rw text, p_subdistrict text, p_district text, p_house_landmark text, p_contact_phone text, p_city text, p_posyandu_id uuid) TO authenticated;
GRANT ALL ON FUNCTION public.save_household_address(p_kk_number text, p_head_name text, p_head_nik text, p_address_street text, p_rt text, p_rw text, p_subdistrict text, p_district text, p_house_landmark text, p_contact_phone text, p_city text, p_posyandu_id uuid) TO service_role;


--
-- Name: FUNCTION save_household_member(p_member_id uuid, p_household_id uuid, p_nik text, p_full_name text, p_relationship text, p_gender text, p_birth_place text, p_birth_date date, p_blood_type text, p_bpjs_number text, p_is_pregnant boolean, p_is_disability boolean); Type: ACL; Schema: public; Owner: postgres
--

REVOKE ALL ON FUNCTION public.save_household_member(p_member_id uuid, p_household_id uuid, p_nik text, p_full_name text, p_relationship text, p_gender text, p_birth_place text, p_birth_date date, p_blood_type text, p_bpjs_number text, p_is_pregnant boolean, p_is_disability boolean) FROM PUBLIC;
GRANT ALL ON FUNCTION public.save_household_member(p_member_id uuid, p_household_id uuid, p_nik text, p_full_name text, p_relationship text, p_gender text, p_birth_place text, p_birth_date date, p_blood_type text, p_bpjs_number text, p_is_pregnant boolean, p_is_disability boolean) TO authenticated;
GRANT ALL ON FUNCTION public.save_household_member(p_member_id uuid, p_household_id uuid, p_nik text, p_full_name text, p_relationship text, p_gender text, p_birth_place text, p_birth_date date, p_blood_type text, p_bpjs_number text, p_is_pregnant boolean, p_is_disability boolean) TO service_role;


--
-- Name: FUNCTION save_my_identity(p_data jsonb); Type: ACL; Schema: public; Owner: postgres
--

REVOKE ALL ON FUNCTION public.save_my_identity(p_data jsonb) FROM PUBLIC;
GRANT ALL ON FUNCTION public.save_my_identity(p_data jsonb) TO authenticated;
GRANT ALL ON FUNCTION public.save_my_identity(p_data jsonb) TO service_role;


--
-- Name: FUNCTION save_posyandu_kader_member(p_member_id uuid, p_posyandu_id uuid, p_full_name text, p_nik text, p_email text, p_phone text, p_role text, p_sk_number text); Type: ACL; Schema: public; Owner: postgres
--

GRANT ALL ON FUNCTION public.save_posyandu_kader_member(p_member_id uuid, p_posyandu_id uuid, p_full_name text, p_nik text, p_email text, p_phone text, p_role text, p_sk_number text) TO anon;
GRANT ALL ON FUNCTION public.save_posyandu_kader_member(p_member_id uuid, p_posyandu_id uuid, p_full_name text, p_nik text, p_email text, p_phone text, p_role text, p_sk_number text) TO authenticated;
GRANT ALL ON FUNCTION public.save_posyandu_kader_member(p_member_id uuid, p_posyandu_id uuid, p_full_name text, p_nik text, p_email text, p_phone text, p_role text, p_sk_number text) TO service_role;


--
-- Name: FUNCTION save_posyandu_unit_admin(p_unit_id uuid, p_name text, p_rw text, p_rt text, p_address text, p_latitude double precision, p_longitude double precision, p_google_maps_url text, p_bank_account_number text, p_leader_name text, p_leader_phone text, p_leader_email text); Type: ACL; Schema: public; Owner: postgres
--

GRANT ALL ON FUNCTION public.save_posyandu_unit_admin(p_unit_id uuid, p_name text, p_rw text, p_rt text, p_address text, p_latitude double precision, p_longitude double precision, p_google_maps_url text, p_bank_account_number text, p_leader_name text, p_leader_phone text, p_leader_email text) TO anon;
GRANT ALL ON FUNCTION public.save_posyandu_unit_admin(p_unit_id uuid, p_name text, p_rw text, p_rt text, p_address text, p_latitude double precision, p_longitude double precision, p_google_maps_url text, p_bank_account_number text, p_leader_name text, p_leader_phone text, p_leader_email text) TO authenticated;
GRANT ALL ON FUNCTION public.save_posyandu_unit_admin(p_unit_id uuid, p_name text, p_rw text, p_rt text, p_address text, p_latitude double precision, p_longitude double precision, p_google_maps_url text, p_bank_account_number text, p_leader_name text, p_leader_phone text, p_leader_email text) TO service_role;


--
-- Name: FUNCTION save_posyandu_unit_profile(p_unit_id uuid, p_name text, p_rw text, p_rt text, p_address text, p_operational_schedule text, p_bank_name text, p_bank_account_number text, p_bank_account_holder text, p_leader_name text, p_leader_phone text, p_leader_email text, p_target_sasaran jsonb); Type: ACL; Schema: public; Owner: postgres
--

GRANT ALL ON FUNCTION public.save_posyandu_unit_profile(p_unit_id uuid, p_name text, p_rw text, p_rt text, p_address text, p_operational_schedule text, p_bank_name text, p_bank_account_number text, p_bank_account_holder text, p_leader_name text, p_leader_phone text, p_leader_email text, p_target_sasaran jsonb) TO anon;
GRANT ALL ON FUNCTION public.save_posyandu_unit_profile(p_unit_id uuid, p_name text, p_rw text, p_rt text, p_address text, p_operational_schedule text, p_bank_name text, p_bank_account_number text, p_bank_account_holder text, p_leader_name text, p_leader_phone text, p_leader_email text, p_target_sasaran jsonb) TO authenticated;
GRANT ALL ON FUNCTION public.save_posyandu_unit_profile(p_unit_id uuid, p_name text, p_rw text, p_rt text, p_address text, p_operational_schedule text, p_bank_name text, p_bank_account_number text, p_bank_account_holder text, p_leader_name text, p_leader_phone text, p_leader_email text, p_target_sasaran jsonb) TO service_role;


--
-- Name: FUNCTION scan_posyandu_citizen_qr(p_qr_token text, p_posyandu_id uuid); Type: ACL; Schema: public; Owner: postgres
--

GRANT ALL ON FUNCTION public.scan_posyandu_citizen_qr(p_qr_token text, p_posyandu_id uuid) TO anon;
GRANT ALL ON FUNCTION public.scan_posyandu_citizen_qr(p_qr_token text, p_posyandu_id uuid) TO authenticated;
GRANT ALL ON FUNCTION public.scan_posyandu_citizen_qr(p_qr_token text, p_posyandu_id uuid) TO service_role;


--
-- Name: FUNCTION set_form_input(p_unit uuid, p_kader uuid, p_enabled boolean); Type: ACL; Schema: public; Owner: postgres
--

REVOKE ALL ON FUNCTION public.set_form_input(p_unit uuid, p_kader uuid, p_enabled boolean) FROM PUBLIC;
GRANT ALL ON FUNCTION public.set_form_input(p_unit uuid, p_kader uuid, p_enabled boolean) TO service_role;


--
-- Name: FUNCTION set_form_mandate(p_unit uuid, p_email text, p_enabled boolean); Type: ACL; Schema: public; Owner: postgres
--

REVOKE ALL ON FUNCTION public.set_form_mandate(p_unit uuid, p_email text, p_enabled boolean) FROM PUBLIC;
GRANT ALL ON FUNCTION public.set_form_mandate(p_unit uuid, p_email text, p_enabled boolean) TO authenticated;
GRANT ALL ON FUNCTION public.set_form_mandate(p_unit uuid, p_email text, p_enabled boolean) TO service_role;


--
-- Name: FUNCTION set_kader_dashboard_scope(p_email text, p_area text, p_enable boolean); Type: ACL; Schema: public; Owner: postgres
--

REVOKE ALL ON FUNCTION public.set_kader_dashboard_scope(p_email text, p_area text, p_enable boolean) FROM PUBLIC;
GRANT ALL ON FUNCTION public.set_kader_dashboard_scope(p_email text, p_area text, p_enable boolean) TO authenticated;
GRANT ALL ON FUNCTION public.set_kader_dashboard_scope(p_email text, p_area text, p_enable boolean) TO service_role;


--
-- Name: FUNCTION set_unit_form(p_unit uuid, p_template text, p_enabled boolean); Type: ACL; Schema: public; Owner: postgres
--

REVOKE ALL ON FUNCTION public.set_unit_form(p_unit uuid, p_template text, p_enabled boolean) FROM PUBLIC;
GRANT ALL ON FUNCTION public.set_unit_form(p_unit uuid, p_template text, p_enabled boolean) TO authenticated;
GRANT ALL ON FUNCTION public.set_unit_form(p_unit uuid, p_template text, p_enabled boolean) TO service_role;


--
-- Name: FUNCTION submit_registration(p_full_name text, p_person_type text, p_guardian_name text, p_contact_phone text, p_visit_address text, p_area_code text, p_notice_version text, p_referral_code text); Type: ACL; Schema: public; Owner: postgres
--

GRANT ALL ON FUNCTION public.submit_registration(p_full_name text, p_person_type text, p_guardian_name text, p_contact_phone text, p_visit_address text, p_area_code text, p_notice_version text, p_referral_code text) TO anon;
GRANT ALL ON FUNCTION public.submit_registration(p_full_name text, p_person_type text, p_guardian_name text, p_contact_phone text, p_visit_address text, p_area_code text, p_notice_version text, p_referral_code text) TO authenticated;
GRANT ALL ON FUNCTION public.submit_registration(p_full_name text, p_person_type text, p_guardian_name text, p_contact_phone text, p_visit_address text, p_area_code text, p_notice_version text, p_referral_code text) TO service_role;


--
-- Name: FUNCTION toggle_citizen_posyandu_membership(p_posyandu_id uuid, p_join boolean); Type: ACL; Schema: public; Owner: postgres
--

GRANT ALL ON FUNCTION public.toggle_citizen_posyandu_membership(p_posyandu_id uuid, p_join boolean) TO anon;
GRANT ALL ON FUNCTION public.toggle_citizen_posyandu_membership(p_posyandu_id uuid, p_join boolean) TO authenticated;
GRANT ALL ON FUNCTION public.toggle_citizen_posyandu_membership(p_posyandu_id uuid, p_join boolean) TO service_role;


--
-- Name: FUNCTION unit_form_catalog(p_unit uuid); Type: ACL; Schema: public; Owner: postgres
--

REVOKE ALL ON FUNCTION public.unit_form_catalog(p_unit uuid) FROM PUBLIC;
GRANT ALL ON FUNCTION public.unit_form_catalog(p_unit uuid) TO authenticated;
GRANT ALL ON FUNCTION public.unit_form_catalog(p_unit uuid) TO service_role;


--
-- Name: FUNCTION update_my_profile(p_display_name text, p_phone text, p_about text, p_avatar_url text); Type: ACL; Schema: public; Owner: postgres
--

GRANT ALL ON FUNCTION public.update_my_profile(p_display_name text, p_phone text, p_about text, p_avatar_url text) TO anon;
GRANT ALL ON FUNCTION public.update_my_profile(p_display_name text, p_phone text, p_about text, p_avatar_url text) TO authenticated;
GRANT ALL ON FUNCTION public.update_my_profile(p_display_name text, p_phone text, p_about text, p_avatar_url text) TO service_role;


--
-- Name: FUNCTION update_posyandu_photo(p_unit_id uuid, p_photo_base64 text, p_photo_url text); Type: ACL; Schema: public; Owner: postgres
--

GRANT ALL ON FUNCTION public.update_posyandu_photo(p_unit_id uuid, p_photo_base64 text, p_photo_url text) TO anon;
GRANT ALL ON FUNCTION public.update_posyandu_photo(p_unit_id uuid, p_photo_base64 text, p_photo_url text) TO authenticated;
GRANT ALL ON FUNCTION public.update_posyandu_photo(p_unit_id uuid, p_photo_base64 text, p_photo_url text) TO service_role;


--
-- Name: FUNCTION update_posyandu_schedule_and_status(p_posyandu_id uuid, p_open_days text, p_open_time text, p_close_time text, p_is_open_now boolean, p_confirm_weekly_gmaps boolean); Type: ACL; Schema: public; Owner: postgres
--

GRANT ALL ON FUNCTION public.update_posyandu_schedule_and_status(p_posyandu_id uuid, p_open_days text, p_open_time text, p_close_time text, p_is_open_now boolean, p_confirm_weekly_gmaps boolean) TO anon;
GRANT ALL ON FUNCTION public.update_posyandu_schedule_and_status(p_posyandu_id uuid, p_open_days text, p_open_time text, p_close_time text, p_is_open_now boolean, p_confirm_weekly_gmaps boolean) TO authenticated;
GRANT ALL ON FUNCTION public.update_posyandu_schedule_and_status(p_posyandu_id uuid, p_open_days text, p_open_time text, p_close_time text, p_is_open_now boolean, p_confirm_weekly_gmaps boolean) TO service_role;


--
-- Name: FUNCTION update_posyandu_weekly_gmaps_rating(p_posyandu_id uuid, p_gmaps_rating numeric, p_gmaps_reviews_count integer); Type: ACL; Schema: public; Owner: postgres
--

GRANT ALL ON FUNCTION public.update_posyandu_weekly_gmaps_rating(p_posyandu_id uuid, p_gmaps_rating numeric, p_gmaps_reviews_count integer) TO anon;
GRANT ALL ON FUNCTION public.update_posyandu_weekly_gmaps_rating(p_posyandu_id uuid, p_gmaps_rating numeric, p_gmaps_reviews_count integer) TO authenticated;
GRANT ALL ON FUNCTION public.update_posyandu_weekly_gmaps_rating(p_posyandu_id uuid, p_gmaps_rating numeric, p_gmaps_reviews_count integer) TO service_role;


--
-- Name: FUNCTION upload_identity_photo(p_task_id uuid, p_mime_type text, p_photo_base64 text); Type: ACL; Schema: public; Owner: postgres
--

REVOKE ALL ON FUNCTION public.upload_identity_photo(p_task_id uuid, p_mime_type text, p_photo_base64 text) FROM PUBLIC;
GRANT ALL ON FUNCTION public.upload_identity_photo(p_task_id uuid, p_mime_type text, p_photo_base64 text) TO service_role;
GRANT ALL ON FUNCTION public.upload_identity_photo(p_task_id uuid, p_mime_type text, p_photo_base64 text) TO authenticated;


--
-- Name: FUNCTION verify_posyandu_unit(p_unit_id uuid, p_status text, p_notes text); Type: ACL; Schema: public; Owner: postgres
--

GRANT ALL ON FUNCTION public.verify_posyandu_unit(p_unit_id uuid, p_status text, p_notes text) TO anon;
GRANT ALL ON FUNCTION public.verify_posyandu_unit(p_unit_id uuid, p_status text, p_notes text) TO authenticated;
GRANT ALL ON FUNCTION public.verify_posyandu_unit(p_unit_id uuid, p_status text, p_notes text) TO service_role;


--
-- Name: TABLE account_roles; Type: ACL; Schema: public; Owner: postgres
--

GRANT ALL ON TABLE public.account_roles TO service_role;
GRANT SELECT ON TABLE public.account_roles TO authenticated;
GRANT SELECT ON TABLE public.account_roles TO anon;


--
-- Name: TABLE audit_events; Type: ACL; Schema: public; Owner: postgres
--

GRANT ALL ON TABLE public.audit_events TO service_role;


--
-- Name: SEQUENCE audit_events_id_seq; Type: ACL; Schema: public; Owner: postgres
--

GRANT ALL ON SEQUENCE public.audit_events_id_seq TO service_role;


--
-- Name: TABLE case_edit_events; Type: ACL; Schema: public; Owner: postgres
--

GRANT ALL ON TABLE public.case_edit_events TO service_role;


--
-- Name: SEQUENCE case_edit_events_id_seq; Type: ACL; Schema: public; Owner: postgres
--

GRANT ALL ON SEQUENCE public.case_edit_events_id_seq TO service_role;


--
-- Name: TABLE case_qr_tokens; Type: ACL; Schema: public; Owner: postgres
--

GRANT ALL ON TABLE public.case_qr_tokens TO service_role;


--
-- Name: TABLE child_growth_records; Type: ACL; Schema: public; Owner: postgres
--

GRANT ALL ON TABLE public.child_growth_records TO anon;
GRANT ALL ON TABLE public.child_growth_records TO authenticated;
GRANT ALL ON TABLE public.child_growth_records TO service_role;


--
-- Name: TABLE citizen_posyandu_memberships; Type: ACL; Schema: public; Owner: postgres
--

GRANT ALL ON TABLE public.citizen_posyandu_memberships TO anon;
GRANT ALL ON TABLE public.citizen_posyandu_memberships TO authenticated;
GRANT ALL ON TABLE public.citizen_posyandu_memberships TO service_role;


--
-- Name: TABLE civic_feedback; Type: ACL; Schema: public; Owner: postgres
--

GRANT ALL ON TABLE public.civic_feedback TO anon;
GRANT ALL ON TABLE public.civic_feedback TO authenticated;
GRANT ALL ON TABLE public.civic_feedback TO service_role;


--
-- Name: TABLE claim_events; Type: ACL; Schema: public; Owner: postgres
--

GRANT ALL ON TABLE public.claim_events TO anon;
GRANT ALL ON TABLE public.claim_events TO authenticated;
GRANT ALL ON TABLE public.claim_events TO service_role;


--
-- Name: TABLE claims; Type: ACL; Schema: public; Owner: postgres
--

GRANT ALL ON TABLE public.claims TO anon;
GRANT ALL ON TABLE public.claims TO authenticated;
GRANT ALL ON TABLE public.claims TO service_role;


--
-- Name: TABLE delivery_capacity_days; Type: ACL; Schema: public; Owner: postgres
--

GRANT ALL ON TABLE public.delivery_capacity_days TO anon;
GRANT ALL ON TABLE public.delivery_capacity_days TO authenticated;
GRANT ALL ON TABLE public.delivery_capacity_days TO service_role;


--
-- Name: TABLE delivery_tasks; Type: ACL; Schema: public; Owner: postgres
--

GRANT ALL ON TABLE public.delivery_tasks TO anon;
GRANT ALL ON TABLE public.delivery_tasks TO authenticated;
GRANT ALL ON TABLE public.delivery_tasks TO service_role;


--
-- Name: TABLE field_reports; Type: ACL; Schema: public; Owner: postgres
--

GRANT ALL ON TABLE public.field_reports TO service_role;


--
-- Name: TABLE fulfillments; Type: ACL; Schema: public; Owner: postgres
--

GRANT ALL ON TABLE public.fulfillments TO anon;
GRANT ALL ON TABLE public.fulfillments TO authenticated;
GRANT ALL ON TABLE public.fulfillments TO service_role;


--
-- Name: TABLE household_accounts; Type: ACL; Schema: public; Owner: postgres
--

GRANT ALL ON TABLE public.household_accounts TO service_role;


--
-- Name: TABLE household_members; Type: ACL; Schema: public; Owner: postgres
--

GRANT ALL ON TABLE public.household_members TO service_role;


--
-- Name: COLUMN household_members.id; Type: ACL; Schema: public; Owner: postgres
--

GRANT SELECT(id) ON TABLE public.household_members TO authenticated;


--
-- Name: COLUMN household_members.household_id; Type: ACL; Schema: public; Owner: postgres
--

GRANT SELECT(household_id) ON TABLE public.household_members TO authenticated;


--
-- Name: COLUMN household_members.user_id; Type: ACL; Schema: public; Owner: postgres
--

GRANT SELECT(user_id) ON TABLE public.household_members TO authenticated;


--
-- Name: COLUMN household_members.nik; Type: ACL; Schema: public; Owner: postgres
--

GRANT SELECT(nik) ON TABLE public.household_members TO authenticated;


--
-- Name: COLUMN household_members.full_name; Type: ACL; Schema: public; Owner: postgres
--

GRANT SELECT(full_name) ON TABLE public.household_members TO authenticated;


--
-- Name: COLUMN household_members.relationship; Type: ACL; Schema: public; Owner: postgres
--

GRANT SELECT(relationship) ON TABLE public.household_members TO authenticated;


--
-- Name: COLUMN household_members.gender; Type: ACL; Schema: public; Owner: postgres
--

GRANT SELECT(gender) ON TABLE public.household_members TO authenticated;


--
-- Name: COLUMN household_members.birth_place; Type: ACL; Schema: public; Owner: postgres
--

GRANT SELECT(birth_place) ON TABLE public.household_members TO authenticated;


--
-- Name: COLUMN household_members.birth_date; Type: ACL; Schema: public; Owner: postgres
--

GRANT SELECT(birth_date) ON TABLE public.household_members TO authenticated;


--
-- Name: COLUMN household_members.blood_type; Type: ACL; Schema: public; Owner: postgres
--

GRANT SELECT(blood_type) ON TABLE public.household_members TO authenticated;


--
-- Name: COLUMN household_members.religion; Type: ACL; Schema: public; Owner: postgres
--

GRANT SELECT(religion) ON TABLE public.household_members TO authenticated;


--
-- Name: COLUMN household_members.education; Type: ACL; Schema: public; Owner: postgres
--

GRANT SELECT(education) ON TABLE public.household_members TO authenticated;


--
-- Name: COLUMN household_members.occupation; Type: ACL; Schema: public; Owner: postgres
--

GRANT SELECT(occupation) ON TABLE public.household_members TO authenticated;


--
-- Name: COLUMN household_members.phone; Type: ACL; Schema: public; Owner: postgres
--

GRANT SELECT(phone) ON TABLE public.household_members TO authenticated;


--
-- Name: COLUMN household_members.email; Type: ACL; Schema: public; Owner: postgres
--

GRANT SELECT(email) ON TABLE public.household_members TO authenticated;


--
-- Name: COLUMN household_members.bpjs_number; Type: ACL; Schema: public; Owner: postgres
--

GRANT SELECT(bpjs_number) ON TABLE public.household_members TO authenticated;


--
-- Name: COLUMN household_members.is_pregnant; Type: ACL; Schema: public; Owner: postgres
--

GRANT SELECT(is_pregnant) ON TABLE public.household_members TO authenticated;


--
-- Name: COLUMN household_members.pregnancy_trimester; Type: ACL; Schema: public; Owner: postgres
--

GRANT SELECT(pregnancy_trimester) ON TABLE public.household_members TO authenticated;


--
-- Name: COLUMN household_members.is_disability; Type: ACL; Schema: public; Owner: postgres
--

GRANT SELECT(is_disability) ON TABLE public.household_members TO authenticated;


--
-- Name: COLUMN household_members.disability_type; Type: ACL; Schema: public; Owner: postgres
--

GRANT SELECT(disability_type) ON TABLE public.household_members TO authenticated;


--
-- Name: COLUMN household_members.qr_token; Type: ACL; Schema: public; Owner: postgres
--

GRANT SELECT(qr_token) ON TABLE public.household_members TO authenticated;


--
-- Name: COLUMN household_members.created_at; Type: ACL; Schema: public; Owner: postgres
--

GRANT SELECT(created_at) ON TABLE public.household_members TO authenticated;


--
-- Name: COLUMN household_members.updated_at; Type: ACL; Schema: public; Owner: postgres
--

GRANT SELECT(updated_at) ON TABLE public.household_members TO authenticated;


--
-- Name: COLUMN household_members.is_proxy; Type: ACL; Schema: public; Owner: postgres
--

GRANT SELECT(is_proxy) ON TABLE public.household_members TO authenticated;


--
-- Name: COLUMN household_members.claim_token; Type: ACL; Schema: public; Owner: postgres
--

GRANT SELECT(claim_token) ON TABLE public.household_members TO authenticated;


--
-- Name: COLUMN household_members.claimed_at; Type: ACL; Schema: public; Owner: postgres
--

GRANT SELECT(claimed_at) ON TABLE public.household_members TO authenticated;


--
-- Name: COLUMN household_members.claimed_by_user_id; Type: ACL; Schema: public; Owner: postgres
--

GRANT SELECT(claimed_by_user_id) ON TABLE public.household_members TO authenticated;


--
-- Name: TABLE household_requests; Type: ACL; Schema: public; Owner: postgres
--

GRANT ALL ON TABLE public.household_requests TO service_role;


--
-- Name: TABLE households; Type: ACL; Schema: public; Owner: postgres
--

GRANT ALL ON TABLE public.households TO service_role;


--
-- Name: COLUMN households.id; Type: ACL; Schema: public; Owner: postgres
--

GRANT SELECT(id) ON TABLE public.households TO authenticated;


--
-- Name: COLUMN households.kk_number; Type: ACL; Schema: public; Owner: postgres
--

GRANT SELECT(kk_number) ON TABLE public.households TO authenticated;


--
-- Name: COLUMN households.household_code; Type: ACL; Schema: public; Owner: postgres
--

GRANT SELECT(household_code) ON TABLE public.households TO authenticated;


--
-- Name: COLUMN households.head_name; Type: ACL; Schema: public; Owner: postgres
--

GRANT SELECT(head_name) ON TABLE public.households TO authenticated;


--
-- Name: COLUMN households.head_nik; Type: ACL; Schema: public; Owner: postgres
--

GRANT SELECT(head_nik) ON TABLE public.households TO authenticated;


--
-- Name: COLUMN households.address_street; Type: ACL; Schema: public; Owner: postgres
--

GRANT SELECT(address_street) ON TABLE public.households TO authenticated;


--
-- Name: COLUMN households.rt; Type: ACL; Schema: public; Owner: postgres
--

GRANT SELECT(rt) ON TABLE public.households TO authenticated;


--
-- Name: COLUMN households.rw; Type: ACL; Schema: public; Owner: postgres
--

GRANT SELECT(rw) ON TABLE public.households TO authenticated;


--
-- Name: COLUMN households.subdistrict; Type: ACL; Schema: public; Owner: postgres
--

GRANT SELECT(subdistrict) ON TABLE public.households TO authenticated;


--
-- Name: COLUMN households.district; Type: ACL; Schema: public; Owner: postgres
--

GRANT SELECT(district) ON TABLE public.households TO authenticated;


--
-- Name: COLUMN households.city; Type: ACL; Schema: public; Owner: postgres
--

GRANT SELECT(city) ON TABLE public.households TO authenticated;


--
-- Name: COLUMN households.postal_code; Type: ACL; Schema: public; Owner: postgres
--

GRANT SELECT(postal_code) ON TABLE public.households TO authenticated;


--
-- Name: COLUMN households.house_landmark; Type: ACL; Schema: public; Owner: postgres
--

GRANT SELECT(house_landmark) ON TABLE public.households TO authenticated;


--
-- Name: COLUMN households.contact_phone; Type: ACL; Schema: public; Owner: postgres
--

GRANT SELECT(contact_phone) ON TABLE public.households TO authenticated;


--
-- Name: COLUMN households.primary_owner_user_id; Type: ACL; Schema: public; Owner: postgres
--

GRANT SELECT(primary_owner_user_id) ON TABLE public.households TO authenticated;


--
-- Name: COLUMN households.posyandu_id; Type: ACL; Schema: public; Owner: postgres
--

GRANT SELECT(posyandu_id) ON TABLE public.households TO authenticated;


--
-- Name: COLUMN households.status; Type: ACL; Schema: public; Owner: postgres
--

GRANT SELECT(status) ON TABLE public.households TO authenticated;


--
-- Name: COLUMN households.verified_by_kader_id; Type: ACL; Schema: public; Owner: postgres
--

GRANT SELECT(verified_by_kader_id) ON TABLE public.households TO authenticated;


--
-- Name: COLUMN households.verified_at; Type: ACL; Schema: public; Owner: postgres
--

GRANT SELECT(verified_at) ON TABLE public.households TO authenticated;


--
-- Name: COLUMN households.created_at; Type: ACL; Schema: public; Owner: postgres
--

GRANT SELECT(created_at) ON TABLE public.households TO authenticated;


--
-- Name: COLUMN households.updated_at; Type: ACL; Schema: public; Owner: postgres
--

GRANT SELECT(updated_at) ON TABLE public.households TO authenticated;


--
-- Name: TABLE identity_options; Type: ACL; Schema: public; Owner: postgres
--

GRANT ALL ON TABLE public.identity_options TO service_role;
GRANT SELECT ON TABLE public.identity_options TO authenticated;


--
-- Name: TABLE identity_photos; Type: ACL; Schema: public; Owner: postgres
--

GRANT ALL ON TABLE public.identity_photos TO service_role;


--
-- Name: TABLE kader_classifications; Type: ACL; Schema: public; Owner: postgres
--

GRANT ALL ON TABLE public.kader_classifications TO service_role;


--
-- Name: TABLE kader_dashboard_scopes; Type: ACL; Schema: public; Owner: postgres
--

GRANT ALL ON TABLE public.kader_dashboard_scopes TO service_role;


--
-- Name: TABLE kader_form_submissions; Type: ACL; Schema: public; Owner: postgres
--

GRANT ALL ON TABLE public.kader_form_submissions TO anon;
GRANT ALL ON TABLE public.kader_form_submissions TO authenticated;
GRANT ALL ON TABLE public.kader_form_submissions TO service_role;


--
-- Name: TABLE kader_form_templates; Type: ACL; Schema: public; Owner: postgres
--

GRANT ALL ON TABLE public.kader_form_templates TO anon;
GRANT ALL ON TABLE public.kader_form_templates TO authenticated;
GRANT ALL ON TABLE public.kader_form_templates TO service_role;


--
-- Name: TABLE kader_tasks; Type: ACL; Schema: public; Owner: postgres
--

GRANT ALL ON TABLE public.kader_tasks TO service_role;


--
-- Name: TABLE kader_types; Type: ACL; Schema: public; Owner: postgres
--

GRANT ALL ON TABLE public.kader_types TO service_role;


--
-- Name: TABLE medical_referrals; Type: ACL; Schema: public; Owner: postgres
--

GRANT ALL ON TABLE public.medical_referrals TO anon;
GRANT ALL ON TABLE public.medical_referrals TO authenticated;
GRANT ALL ON TABLE public.medical_referrals TO service_role;


--
-- Name: TABLE posyandu_attendance_logs; Type: ACL; Schema: public; Owner: postgres
--

GRANT ALL ON TABLE public.posyandu_attendance_logs TO anon;
GRANT ALL ON TABLE public.posyandu_attendance_logs TO authenticated;
GRANT ALL ON TABLE public.posyandu_attendance_logs TO service_role;


--
-- Name: TABLE posyandu_events; Type: ACL; Schema: public; Owner: postgres
--

GRANT ALL ON TABLE public.posyandu_events TO anon;
GRANT ALL ON TABLE public.posyandu_events TO authenticated;
GRANT ALL ON TABLE public.posyandu_events TO service_role;


--
-- Name: TABLE posyandu_form_settings; Type: ACL; Schema: public; Owner: postgres
--

GRANT ALL ON TABLE public.posyandu_form_settings TO service_role;


--
-- Name: TABLE posyandu_kader_members; Type: ACL; Schema: public; Owner: postgres
--

GRANT ALL ON TABLE public.posyandu_kader_members TO anon;
GRANT ALL ON TABLE public.posyandu_kader_members TO authenticated;
GRANT ALL ON TABLE public.posyandu_kader_members TO service_role;


--
-- Name: TABLE posyandu_notifications; Type: ACL; Schema: public; Owner: postgres
--

GRANT ALL ON TABLE public.posyandu_notifications TO anon;
GRANT ALL ON TABLE public.posyandu_notifications TO authenticated;
GRANT ALL ON TABLE public.posyandu_notifications TO service_role;


--
-- Name: TABLE posyandu_operational_sessions; Type: ACL; Schema: public; Owner: postgres
--

GRANT ALL ON TABLE public.posyandu_operational_sessions TO anon;
GRANT ALL ON TABLE public.posyandu_operational_sessions TO authenticated;
GRANT ALL ON TABLE public.posyandu_operational_sessions TO service_role;


--
-- Name: TABLE posyandu_service_fields; Type: ACL; Schema: public; Owner: postgres
--

GRANT ALL ON TABLE public.posyandu_service_fields TO service_role;


--
-- Name: TABLE posyandu_units; Type: ACL; Schema: public; Owner: postgres
--

GRANT ALL ON TABLE public.posyandu_units TO anon;
GRANT ALL ON TABLE public.posyandu_units TO authenticated;
GRANT ALL ON TABLE public.posyandu_units TO service_role;


--
-- Name: TABLE privacy_notices; Type: ACL; Schema: public; Owner: postgres
--

GRANT ALL ON TABLE public.privacy_notices TO service_role;


--
-- Name: TABLE program_resources; Type: ACL; Schema: public; Owner: postgres
--

GRANT ALL ON TABLE public.program_resources TO anon;
GRANT ALL ON TABLE public.program_resources TO authenticated;
GRANT ALL ON TABLE public.program_resources TO service_role;


--
-- Name: TABLE program_stock_movements; Type: ACL; Schema: public; Owner: postgres
--

GRANT ALL ON TABLE public.program_stock_movements TO anon;
GRANT ALL ON TABLE public.program_stock_movements TO authenticated;
GRANT ALL ON TABLE public.program_stock_movements TO service_role;


--
-- Name: TABLE programs; Type: ACL; Schema: public; Owner: postgres
--

GRANT ALL ON TABLE public.programs TO anon;
GRANT ALL ON TABLE public.programs TO authenticated;
GRANT ALL ON TABLE public.programs TO service_role;


--
-- Name: TABLE qr_issues; Type: ACL; Schema: public; Owner: postgres
--

GRANT ALL ON TABLE public.qr_issues TO service_role;


--
-- Name: SEQUENCE qr_issues_id_seq; Type: ACL; Schema: public; Owner: postgres
--

GRANT ALL ON SEQUENCE public.qr_issues_id_seq TO anon;
GRANT ALL ON SEQUENCE public.qr_issues_id_seq TO authenticated;
GRANT ALL ON SEQUENCE public.qr_issues_id_seq TO service_role;


--
-- Name: TABLE service_areas; Type: ACL; Schema: public; Owner: postgres
--

GRANT ALL ON TABLE public.service_areas TO service_role;


--
-- Name: TABLE unit_form_mandates; Type: ACL; Schema: public; Owner: postgres
--

GRANT ALL ON TABLE public.unit_form_mandates TO service_role;


--
-- Name: TABLE unit_input_permissions; Type: ACL; Schema: public; Owner: postgres
--

GRANT ALL ON TABLE public.unit_input_permissions TO service_role;


--
-- Name: TABLE v_kader_form_stats; Type: ACL; Schema: public; Owner: postgres
--

GRANT ALL ON TABLE public.v_kader_form_stats TO anon;
GRANT ALL ON TABLE public.v_kader_form_stats TO authenticated;
GRANT ALL ON TABLE public.v_kader_form_stats TO service_role;


--
-- Name: TABLE verified_partner_hospitals; Type: ACL; Schema: public; Owner: postgres
--

GRANT ALL ON TABLE public.verified_partner_hospitals TO anon;
GRANT ALL ON TABLE public.verified_partner_hospitals TO authenticated;
GRANT ALL ON TABLE public.verified_partner_hospitals TO service_role;


--
-- Name: DEFAULT PRIVILEGES FOR SEQUENCES; Type: DEFAULT ACL; Schema: public; Owner: postgres
--

ALTER DEFAULT PRIVILEGES FOR ROLE postgres IN SCHEMA public GRANT ALL ON SEQUENCES TO postgres;
ALTER DEFAULT PRIVILEGES FOR ROLE postgres IN SCHEMA public GRANT ALL ON SEQUENCES TO anon;
ALTER DEFAULT PRIVILEGES FOR ROLE postgres IN SCHEMA public GRANT ALL ON SEQUENCES TO authenticated;
ALTER DEFAULT PRIVILEGES FOR ROLE postgres IN SCHEMA public GRANT ALL ON SEQUENCES TO service_role;


--
-- Name: DEFAULT PRIVILEGES FOR SEQUENCES; Type: DEFAULT ACL; Schema: public; Owner: supabase_admin
--

ALTER DEFAULT PRIVILEGES FOR ROLE supabase_admin IN SCHEMA public GRANT ALL ON SEQUENCES TO postgres;
ALTER DEFAULT PRIVILEGES FOR ROLE supabase_admin IN SCHEMA public GRANT ALL ON SEQUENCES TO anon;
ALTER DEFAULT PRIVILEGES FOR ROLE supabase_admin IN SCHEMA public GRANT ALL ON SEQUENCES TO authenticated;
ALTER DEFAULT PRIVILEGES FOR ROLE supabase_admin IN SCHEMA public GRANT ALL ON SEQUENCES TO service_role;


--
-- Name: DEFAULT PRIVILEGES FOR FUNCTIONS; Type: DEFAULT ACL; Schema: public; Owner: postgres
--

ALTER DEFAULT PRIVILEGES FOR ROLE postgres IN SCHEMA public GRANT ALL ON FUNCTIONS TO postgres;
ALTER DEFAULT PRIVILEGES FOR ROLE postgres IN SCHEMA public GRANT ALL ON FUNCTIONS TO anon;
ALTER DEFAULT PRIVILEGES FOR ROLE postgres IN SCHEMA public GRANT ALL ON FUNCTIONS TO authenticated;
ALTER DEFAULT PRIVILEGES FOR ROLE postgres IN SCHEMA public GRANT ALL ON FUNCTIONS TO service_role;


--
-- Name: DEFAULT PRIVILEGES FOR FUNCTIONS; Type: DEFAULT ACL; Schema: public; Owner: supabase_admin
--

ALTER DEFAULT PRIVILEGES FOR ROLE supabase_admin IN SCHEMA public GRANT ALL ON FUNCTIONS TO postgres;
ALTER DEFAULT PRIVILEGES FOR ROLE supabase_admin IN SCHEMA public GRANT ALL ON FUNCTIONS TO anon;
ALTER DEFAULT PRIVILEGES FOR ROLE supabase_admin IN SCHEMA public GRANT ALL ON FUNCTIONS TO authenticated;
ALTER DEFAULT PRIVILEGES FOR ROLE supabase_admin IN SCHEMA public GRANT ALL ON FUNCTIONS TO service_role;


--
-- Name: DEFAULT PRIVILEGES FOR TABLES; Type: DEFAULT ACL; Schema: public; Owner: postgres
--

ALTER DEFAULT PRIVILEGES FOR ROLE postgres IN SCHEMA public GRANT ALL ON TABLES TO postgres;
ALTER DEFAULT PRIVILEGES FOR ROLE postgres IN SCHEMA public GRANT ALL ON TABLES TO anon;
ALTER DEFAULT PRIVILEGES FOR ROLE postgres IN SCHEMA public GRANT ALL ON TABLES TO authenticated;
ALTER DEFAULT PRIVILEGES FOR ROLE postgres IN SCHEMA public GRANT ALL ON TABLES TO service_role;


--
-- Name: DEFAULT PRIVILEGES FOR TABLES; Type: DEFAULT ACL; Schema: public; Owner: supabase_admin
--

ALTER DEFAULT PRIVILEGES FOR ROLE supabase_admin IN SCHEMA public GRANT ALL ON TABLES TO postgres;
ALTER DEFAULT PRIVILEGES FOR ROLE supabase_admin IN SCHEMA public GRANT ALL ON TABLES TO anon;
ALTER DEFAULT PRIVILEGES FOR ROLE supabase_admin IN SCHEMA public GRANT ALL ON TABLES TO authenticated;
ALTER DEFAULT PRIVILEGES FOR ROLE supabase_admin IN SCHEMA public GRANT ALL ON TABLES TO service_role;


--
-- PostgreSQL database dump complete
--

\unrestrict lJp2KOkHKONGSWcW3ud0Tb22bUegipqQsIR1GkHbFqx1ZwKmzQdOjyrFTYwcnJh


