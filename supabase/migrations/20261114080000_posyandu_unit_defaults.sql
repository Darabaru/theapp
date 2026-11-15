alter table public.posyandu_units alter column strata drop default,
alter column city drop default,
alter column district drop default,
alter column subdistrict drop default,
alter column bank_name drop default,
alter column operational_schedule drop default,
alter column target_sasaran drop default,
alter column sarpras_inventory drop default,
alter column latitude drop default,
alter column longitude drop default,
alter column google_maps_url drop default,
alter column open_days drop default,
alter column open_time drop default,
alter column close_time drop default,
alter column gmaps_rating drop default,
alter column gmaps_reviews_count drop default,
alter column last_gmaps_synced_at drop default;
CREATE OR REPLACE FUNCTION public.save_posyandu_location(p_city text,p_district text,p_village text,p_unit_id uuid DEFAULT NULL::uuid, p_name text DEFAULT ''::text, p_rw text DEFAULT ''::text, p_rt text DEFAULT ''::text, p_address text DEFAULT ''::text, p_latitude double precision DEFAULT null, p_longitude double precision DEFAULT null, p_google_maps_url text DEFAULT ''::text, p_bank_account_number text DEFAULT ''::text, p_leader_name text DEFAULT ''::text, p_leader_phone text DEFAULT ''::text, p_leader_email text DEFAULT ''::text)
 RETURNS jsonb
 LANGUAGE plpgsql
 SECURITY DEFINER
 SET search_path TO 'public'
AS $function$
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

  if nullif(trim(p_city),'') is null or nullif(trim(p_district),'') is null or nullif(trim(p_village),'') is null then raise exception 'Lengkapi wilayah Posyandu'; end if;
  if p_latitude not between -90 and 90 or p_longitude not between -180 and 180 then raise exception 'Koordinat tidak valid'; end if;
  v_code := 'POS-' || upper(regexp_replace(btrim(p_name), '[^A-Za-z0-9]+', '-', 'g'));

  IF p_unit_id IS NOT NULL THEN
    UPDATE public.posyandu_units
    SET
      name = btrim(p_name), city=btrim(p_city),district=btrim(p_district),subdistrict=btrim(p_village),
      rw = btrim(p_rw),
      rt = btrim(p_rt),
      address = btrim(p_address),
      latitude = p_latitude,
      longitude = p_longitude,
      google_maps_url = COALESCE(nullif(btrim(p_google_maps_url), ''), google_maps_url),

      bank_account_number = btrim(p_bank_account_number),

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
      city,district,subdistrict,name, code, rw, rt, address, latitude, longitude, google_maps_url,
      bank_name, bank_account_number, bank_account_holder,
      leader_user_id, leader_name, leader_phone, leader_email,
      status, verified_by, verified_at
    ) VALUES (
      btrim(p_city),btrim(p_district),btrim(p_village),btrim(p_name), v_code, btrim(p_rw), btrim(p_rt), btrim(p_address),
      p_latitude, p_longitude,
      COALESCE(nullif(btrim(p_google_maps_url), ''), 'https://maps.google.com/?q=' || p_latitude || ',' || p_longitude),
      null, nullif(btrim(p_bank_account_number),''), null,
      v_leader_uid, btrim(p_leader_name), btrim(p_leader_phone), nullif(lower(btrim(p_leader_email)), ''),
      'verified', v_actor, now()
    )
    RETURNING * INTO v_unit;
  END IF;

  update public.posyandu_kader_members set status='inactive',updated_at=now() where posyandu_id=v_unit.id and role='ketua' and status='active' and lower(btrim(email)) is distinct from lower(btrim(p_leader_email));
  -- Upsert Ketua into posyandu_kader_members
  IF btrim(p_leader_email) <> '' THEN
    IF EXISTS (
      SELECT 1 FROM public.posyandu_kader_members
      WHERE posyandu_id = v_unit.id AND lower(btrim(email)) = lower(btrim(p_leader_email))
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
      WHERE posyandu_id = v_unit.id AND lower(btrim(email)) = lower(btrim(p_leader_email));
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
$function$;
revoke all on function public.save_posyandu_location(text,text,text,uuid,text,text,text,text,double precision,double precision,text,text,text,text,text) from public,anon; grant execute on function public.save_posyandu_location(text,text,text,uuid,text,text,text,text,double precision,double precision,text,text,text,text,text) to authenticated;
revoke execute on function public.save_posyandu_unit_admin(uuid,text,text,text,text,double precision,double precision,text,text,text,text,text) from public,anon,authenticated;
CREATE OR REPLACE FUNCTION public.get_my_posyandu_unit()
 RETURNS jsonb
 LANGUAGE plpgsql
 SECURITY DEFINER
AS $function$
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
  LEFT JOIN public.posyandu_kader_members m ON m.posyandu_id = p.id AND m.user_id = v_uid AND m.status = 'active'
  WHERE p.leader_user_id = v_uid OR m.user_id = v_uid
  ORDER BY (p.leader_user_id = v_uid) DESC, (m.role = 'ketua') DESC, p.created_at ASC
  LIMIT 1;

  IF NOT FOUND THEN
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
    AND m.status = 'active';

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
  WHERE posyandu_id = v_unit.id;

  SELECT count(*) INTO v_residents_count
  FROM public.household_members m
  JOIN public.households h ON h.id = m.household_id
  WHERE h.posyandu_id = v_unit.id;

  SELECT count(*) INTO v_submissions_count
  FROM public.kader_form_submissions
  WHERE unit_id=v_unit.id;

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
      'latitude', v_unit.latitude,
      'longitude', v_unit.longitude,
      'google_maps_url', v_unit.google_maps_url,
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
      'open_days', v_unit.open_days,
      'open_time', v_unit.open_time,
      'close_time', v_unit.close_time,
      'is_open_now', coalesce(v_unit.is_open_now, false),
      'gmaps_rating', v_unit.gmaps_rating,
      'gmaps_reviews_count', v_unit.gmaps_reviews_count,
      'last_gmaps_synced_at', v_unit.last_gmaps_synced_at,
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
$function$;
CREATE OR REPLACE FUNCTION public.get_citizen_posyandu_feed()
 RETURNS jsonb
 LANGUAGE plpgsql
 SECURITY DEFINER
 SET search_path TO 'public'
AS $function$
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
      'open_days', p.open_days,
      'open_time', p.open_time,
      'close_time', p.close_time,
      'is_open_now', coalesce(p.is_open_now, false),
      'latitude', p.latitude,
      'longitude', p.longitude,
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
$function$;
CREATE OR REPLACE FUNCTION public.list_posyandu_units_admin()
 RETURNS jsonb
 LANGUAGE plpgsql
 SECURITY DEFINER
 SET search_path TO 'public'
AS $function$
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
      'city',p.city, 'district', p.district,
      'subdistrict', p.subdistrict,
      'rw', p.rw,
      'rt', p.rt,
      'address', p.address,
      'latitude', p.latitude,
      'longitude', p.longitude,
      'google_maps_url', p.google_maps_url,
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
      'kader_count', (SELECT count(*) FROM public.posyandu_kader_members k WHERE k.posyandu_id = p.id and k.status='active'),
      'household_count', (SELECT count(*) FROM public.households h WHERE h.posyandu_id = p.id),
      'created_at', p.created_at
    ) ORDER BY p.created_at DESC
  ) INTO v_list
  FROM public.posyandu_units p;

  RETURN coalesce(v_list, '[]'::jsonb);
END;
$function$;
CREATE OR REPLACE FUNCTION public.update_posyandu_schedule_and_status(p_posyandu_id uuid, p_open_days text, p_open_time text, p_close_time text, p_is_open_now boolean, p_confirm_weekly_gmaps boolean DEFAULT false)
 RETURNS jsonb
 LANGUAGE plpgsql
 SECURITY DEFINER
 SET search_path TO 'public'
AS $function$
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
    concat_ws(' ', 'Jadwal layanan diperbarui.',v_unit.open_days,v_unit.open_time,v_unit.close_time),
    v_unit.open_time || ' - ' || v_unit.close_time || ' WIB',
    v_uid
  );

  RETURN to_jsonb(v_unit);
END;
$function$;

-- Remove only the exact legacy template bio from accounts without membership at that unit.
update auth.users a set raw_user_meta_data=raw_user_meta_data-'about' where trim(raw_user_meta_data->>'about')='🩺 Kader Posyandu Kasih Ibu RW 07' and not exists (select from public.posyandu_kader_members m join public.posyandu_units p on p.id=m.posyandu_id where m.user_id=a.id and m.status='active' and p.code='POS-KASIH-IBU-RW07');

CREATE OR REPLACE FUNCTION public.save_posyandu_kader_member(p_member_id uuid DEFAULT NULL::uuid, p_posyandu_id uuid DEFAULT NULL::uuid, p_full_name text DEFAULT ''::text, p_nik text DEFAULT ''::text, p_email text DEFAULT ''::text, p_phone text DEFAULT ''::text, p_role text DEFAULT 'kader_posyandu'::text, p_sk_number text DEFAULT NULL::text)
 RETURNS jsonb
 LANGUAGE plpgsql
 SECURITY DEFINER
 SET search_path TO 'public'
AS $function$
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
    raise exception 'Pilih Posyandu terlebih dahulu';
  END IF;

  -- Enforce active membership consistently for each account.
  IF true THEN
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
$function$;
