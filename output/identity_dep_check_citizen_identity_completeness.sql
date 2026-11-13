CREATE OR REPLACE FUNCTION public.check_citizen_identity_completeness(p_email text)
 RETURNS jsonb
 LANGUAGE plpgsql
 SECURITY DEFINER
 SET search_path TO 'public'
AS $function$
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
$function$
