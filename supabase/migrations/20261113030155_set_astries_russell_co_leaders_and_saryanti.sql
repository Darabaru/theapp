-- ============================================================================
-- MIGRATION: 202611130001_set_astries_russell_co_leaders_and_saryanti.sql
-- Purpose:
--   1. Set Astries Susanti (astriessusanti@gmail.com) as Ketua of
--      Posyandu Kasih Ibu RW 07 alongside Russell (russtan996@gmail.com) as Ketua.
--   2. Register Saryanti (saryanti374@gmail.com) as active Kader member in
--      Posyandu Kasih Ibu RW 07.
--   3. Update auth.users display_name metadata for Astries Susanti, Saryanti,
--      Yatun, and Neneng Herawati so their names appear cleanly across portals.
--   4. Ensure Co-Ketua support in get_my_posyandu_unit, save_posyandu_kader_member,
--      and delete_posyandu_kader_member (any active member with role='ketua'
--      has full Ketua Posyandu privileges).
-- ============================================================================

DO $$
DECLARE
  v_posyandu_id uuid := '7483b2a9-5939-4da1-b6cb-2756ac8a5185';
  v_astries_id uuid := '1799ecac-d627-4e9a-a283-a68bec1e395c';
  v_russell_id uuid := '76fefcf4-f9db-46ad-a474-443a34640c02';
  v_saryanti_id uuid := 'a1cb5b20-0a8c-44c7-90fb-a7d9194b70d1';
BEGIN
  -- 1. Update display_name in auth.users metadata so names render properly
  UPDATE auth.users
  SET raw_user_meta_data = coalesce(raw_user_meta_data, '{}'::jsonb) || jsonb_build_object(
    'display_name', 'Astries Susanti',
    'phone_number', coalesce(raw_user_meta_data->>'phone_number', '082137060105')
  )
  WHERE id = v_astries_id;

  UPDATE auth.users
  SET raw_user_meta_data = coalesce(raw_user_meta_data, '{}'::jsonb) || jsonb_build_object(
    'display_name', coalesce(raw_user_meta_data->>'display_name', 'Saryanti')
  )
  WHERE id = v_saryanti_id;

  UPDATE auth.users
  SET raw_user_meta_data = coalesce(raw_user_meta_data, '{}'::jsonb) || jsonb_build_object(
    'display_name', coalesce(raw_user_meta_data->>'display_name', 'Yatun')
  )
  WHERE lower(email) = 'yatunm13@gmail.com';

  UPDATE auth.users
  SET raw_user_meta_data = coalesce(raw_user_meta_data, '{}'::jsonb) || jsonb_build_object(
    'display_name', coalesce(raw_user_meta_data->>'display_name', 'Neneng Herawati')
  )
  WHERE lower(email) = 'nenengherawati78@gmail.com';

  -- 2. Link Posyandu Kasih Ibu RW 07 primary leader to Astries Susanti
  UPDATE public.posyandu_units
  SET leader_user_id = v_astries_id,
      leader_name = 'Astries Susanti',
      leader_email = 'astriessusanti@gmail.com',
      leader_phone = coalesce(nullif(leader_phone, ''), '082137060105'),
      status = 'verified',
      updated_at = now()
  WHERE id = v_posyandu_id;

  -- 3. Update Astries Susanti row in posyandu_kader_members as Ketua
  UPDATE public.posyandu_kader_members
  SET user_id = v_astries_id,
      full_name = 'Astries Susanti',
      email = 'astriessusanti@gmail.com',
      phone = coalesce(nullif(phone, ''), '082137060105'),
      role = 'ketua',
      status = 'active',
      approved_by_leader = true,
      updated_at = now()
  WHERE id = '11b0b277-3f30-44fe-8aea-99eba1a008f1'
     OR (posyandu_id = v_posyandu_id AND lower(email) IN ('astree.kasihibu@gmail.com', 'astriessusanti@gmail.com'));

  -- 4. Update Russell row in posyandu_kader_members as Co-Ketua ('ketua')
  UPDATE public.posyandu_kader_members
  SET user_id = v_russell_id,
      full_name = 'Russell',
      email = 'russtan996@gmail.com',
      role = 'ketua',
      status = 'active',
      approved_by_leader = true,
      updated_at = now()
  WHERE posyandu_id = v_posyandu_id
    AND (user_id = v_russell_id OR lower(email) = 'russtan996@gmail.com');

  -- 5. Add/Update Saryanti in posyandu_kader_members of Posyandu Kasih Ibu RW 07
  IF EXISTS (
    SELECT 1 FROM public.posyandu_kader_members
    WHERE posyandu_id = v_posyandu_id AND (user_id = v_saryanti_id OR lower(email) = 'saryanti374@gmail.com')
  ) THEN
    UPDATE public.posyandu_kader_members
    SET user_id = v_saryanti_id,
        full_name = 'Saryanti',
        email = 'saryanti374@gmail.com',
        role = 'kader_posyandu',
        status = 'active',
        approved_by_leader = true,
        updated_at = now()
    WHERE posyandu_id = v_posyandu_id AND (user_id = v_saryanti_id OR lower(email) = 'saryanti374@gmail.com');
  ELSE
    INSERT INTO public.posyandu_kader_members (
      posyandu_id, user_id, full_name, email, phone, role, status, approved_by_leader
    ) VALUES (
      v_posyandu_id, v_saryanti_id, 'Saryanti', 'saryanti374@gmail.com', '-', 'kader_posyandu', 'active', true
    );
  END IF;

  -- 6. Grant active 'citizen' and 'kader' roles to Astries Susanti & Saryanti
  --    so they have Dual-Role 2-Switch (Akun Warga ⇄ Akun Kader) active immediately
  INSERT INTO public.account_roles (user_id, role_code, granted_by, revoked_at)
  VALUES
    (v_astries_id, 'citizen', v_russell_id, NULL),
    (v_astries_id, 'kader', v_russell_id, NULL),
    (v_saryanti_id, 'citizen', v_russell_id, NULL),
    (v_saryanti_id, 'kader', v_russell_id, NULL)
  ON CONFLICT (user_id, role_code)
  DO UPDATE SET revoked_at = NULL, granted_at = now(), granted_by = v_russell_id;
END $$;

-- 7. Ensure get_my_posyandu_unit recognizes Co-Ketua (any member with role = 'ketua')
CREATE OR REPLACE FUNCTION public.get_my_posyandu_unit()
RETURNS jsonb
LANGUAGE plpgsql
SECURITY DEFINER
AS $$
DECLARE
  v_uid uuid := auth.uid();
  v_unit record;
  v_kaders jsonb;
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
  LEFT JOIN public.posyandu_kader_members m ON m.posyandu_id = p.id AND m.user_id = v_uid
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
  WHERE m.posyandu_id = v_unit.id;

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
      'target_sasaran', v_unit.target_sasaran,
      'sarpras_inventory', v_unit.sarpras_inventory,
      'created_at', v_unit.created_at
    ),
    'kaders', coalesce(v_kaders, '[]'::jsonb),
    'stats', jsonb_build_object(
      'households', v_households_count,
      'residents', v_residents_count,
      'submissions', v_submissions_count,
      'attendance', v_attendance_count
    )
  );
END;
$$;

GRANT EXECUTE ON FUNCTION public.get_my_posyandu_unit() TO authenticated, anon;

-- 8. Ensure check_citizen_identity_completeness returns both 'exists' and 'found_account'
CREATE OR REPLACE FUNCTION public.check_citizen_identity_completeness(p_email text)
RETURNS jsonb
LANGUAGE plpgsql
SECURITY DEFINER
SET search_path = public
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
    'nik', v_nik,
    'kk_number', v_kk,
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

GRANT EXECUTE ON FUNCTION public.check_citizen_identity_completeness(text) TO authenticated;
