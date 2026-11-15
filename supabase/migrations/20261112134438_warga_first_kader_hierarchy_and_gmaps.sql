-- DaraBaru Migration: Warga-First Identity Filter for Kader, Posyandu Google Maps Input, and Ketua Promotion Flow

-- 1. Add Google Maps columns to posyandu_units
ALTER TABLE public.posyandu_units
  ADD COLUMN IF NOT EXISTS latitude double precision DEFAULT -6.185265,
  ADD COLUMN IF NOT EXISTS longitude double precision DEFAULT 106.678120,
  ADD COLUMN IF NOT EXISTS google_maps_url text DEFAULT 'https://maps.google.com/?q=-6.185265,106.678120';

UPDATE public.posyandu_units
SET latitude = COALESCE(latitude, -6.185265),
    longitude = COALESCE(longitude, 106.678120),
    google_maps_url = COALESCE(google_maps_url, 'https://maps.google.com/?q=-6.185265,106.678120')
WHERE code = 'POS-KASIH-IBU-RW07';

-- 2. Ensure all existing auth.users have the base 'citizen' (Warga) role
INSERT INTO public.account_roles (user_id, role_code, granted_at, revoked_at)
SELECT u.id, 'citizen', now(), NULL
FROM auth.users u
ON CONFLICT (user_id, role_code) DO UPDATE
SET revoked_at = NULL;

-- 3. Trigger: Every new user signup automatically gets 'citizen' role (Warga dahulu)
CREATE OR REPLACE FUNCTION public.handle_new_user_citizen_role()
RETURNS trigger
LANGUAGE plpgsql
SECURITY DEFINER
SET search_path = public
AS $$
BEGIN
  INSERT INTO public.account_roles (user_id, role_code, granted_at, revoked_at)
  VALUES (NEW.id, 'citizen', now(), NULL)
  ON CONFLICT (user_id, role_code) DO UPDATE
  SET revoked_at = NULL;
  RETURN NEW;
END;
$$;

DROP TRIGGER IF EXISTS on_auth_user_created_citizen_role ON auth.users;
CREATE TRIGGER on_auth_user_created_citizen_role
  AFTER INSERT ON auth.users
  FOR EACH ROW
  EXECUTE FUNCTION public.handle_new_user_citizen_role();

-- 4. Reset the 4 non-admin accounts that registered directly as kader so they must be Warga first
--    and complete their identity on warga.darabaru.online before being appointed by Ketua Posyandu / Admin
UPDATE public.account_roles ar
SET revoked_at = now()
FROM auth.users u
WHERE ar.user_id = u.id
  AND ar.role_code = 'kader'
  AND lower(u.email) IN (
    'yatunm13@gmail.com',
    'astriessusanti@gmail.com',
    'saryanti374@gmail.com',
    'nenengherawati78@gmail.com'
  );

UPDATE auth.users
SET raw_user_meta_data = jsonb_set(
  coalesce(raw_user_meta_data, '{}'::jsonb),
  '{registration_intent}',
  '"warga"'::jsonb
)
WHERE lower(email) IN (
  'yatunm13@gmail.com',
  'astriessusanti@gmail.com',
  'saryanti374@gmail.com',
  'nenengherawati78@gmail.com'
);

-- 5. Update my_roles() so it always reflects active roles accurately
CREATE OR REPLACE FUNCTION public.my_roles()
RETURNS TABLE(role_code text)
LANGUAGE sql
STABLE
SECURITY DEFINER
SET search_path = public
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

-- 6. Helper RPC: Check Citizen Identity Completeness by Email (Filter for Ketua Posyandu & Admin)
CREATE OR REPLACE FUNCTION public.check_citizen_identity_completeness(p_email text)
RETURNS jsonb
LANGUAGE plpgsql
STABLE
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
      'found_account', false,
      'is_complete', false,
      'email', btrim(p_email),
      'missing_fields', jsonb_build_array('Belum membuat akun Warga di warga.darabaru.online'),
      'message', 'Email ini belum terdaftar sebagai akun di warga.darabaru.online.'
    );
  END IF;

  -- Check registration_cases (/warga/daftar)
  SELECT * INTO v_reg
  FROM public.registration_cases r
  WHERE r.owner_user_id = v_user.id
  ORDER BY (r.person_type = 'adult') DESC, r.created_at DESC
  LIMIT 1;

  IF FOUND THEN
    v_has_reg := true;
  END IF;

  -- Check households (/warga/keluarga)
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
      AND (m.user_id = v_user.id OR m.relationship IN ('kepala_keluarga', 'istri', 'suami'))
    ORDER BY (m.user_id = v_user.id) DESC, m.created_at ASC
    LIMIT 1;
  END IF;

  -- Consolidate identity fields from Citizen records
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

-- 7. Upgrade list_account_candidates() so Admin can see citizen identity completeness
DROP FUNCTION IF EXISTS public.list_account_candidates();
CREATE FUNCTION public.list_account_candidates()
RETURNS TABLE(
  user_id uuid,
  email text,
  display_name text,
  intent text,
  is_kader boolean,
  is_identity_complete boolean,
  phone text,
  address text,
  nik text,
  created_at timestamptz
)
LANGUAGE sql
STABLE
SECURITY DEFINER
SET search_path = public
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
    coalesce(nullif(btrim(h.head_nik), ''), '') AS nik,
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
  WHERE auth.jwt()->>'aal' = 'aal2'
    AND u.email_confirmed_at IS NOT NULL
    AND u.id <> auth.uid()
  ORDER BY u.created_at DESC
  LIMIT 200;
$$;

REVOKE ALL ON FUNCTION public.list_account_candidates() FROM public, anon, authenticated;
GRANT EXECUTE ON FUNCTION public.list_account_candidates() TO authenticated;

-- 8. Update grant_kader_by_email to enforce Citizen Identity Completeness & keep 'citizen' role active
CREATE OR REPLACE FUNCTION public.grant_kader_by_email(p_email text)
RETURNS uuid
LANGUAGE plpgsql
SECURITY DEFINER
SET search_path = public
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

-- 9. Update save_posyandu_kader_member: Enforce Citizen Identity Filter & Auto-Grant Kader Role
CREATE OR REPLACE FUNCTION public.save_posyandu_kader_member(
  p_member_id uuid DEFAULT NULL,
  p_posyandu_id uuid DEFAULT NULL,
  p_full_name text DEFAULT '',
  p_nik text DEFAULT '',
  p_email text DEFAULT '',
  p_phone text DEFAULT '',
  p_role text DEFAULT 'kader_posyandu',
  p_sk_number text DEFAULT NULL
)
RETURNS jsonb
LANGUAGE plpgsql
SECURITY DEFINER
SET search_path = public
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
BEGIN
  IF v_uid IS NULL THEN
    RETURN jsonb_build_object('error', 'Unauthenticated');
  END IF;

  IF v_unit_id IS NULL THEN
    SELECT id INTO v_unit_id FROM public.posyandu_units ORDER BY created_at ASC LIMIT 1;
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
      updated_at = now()
    WHERE id = p_member_id
    RETURNING * INTO v_res;
  ELSE
    -- Check if this email already exists in this posyandu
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

  -- Automatically grant both 'citizen' and 'kader' roles in account_roles so 2-Switch is unlocked!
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
          granted_by = v_uid,
          referral_code = COALESCE(public.account_roles.referral_code, EXCLUDED.referral_code);
  END IF;

  RETURN jsonb_build_object('success', true, 'member', row_to_json(v_res));
END;
$$;

-- 10. Update delete_posyandu_kader_member so removing a kader also revokes their kader role if not in another unit
CREATE OR REPLACE FUNCTION public.delete_posyandu_kader_member(p_member_id uuid)
RETURNS jsonb
LANGUAGE plpgsql
SECURITY DEFINER
SET search_path = public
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

-- 11. Admin RPC: Save / Register Posyandu Unit from Google Maps & Assign Ketua Posyandu
CREATE OR REPLACE FUNCTION public.save_posyandu_unit_admin(
  p_unit_id uuid DEFAULT NULL,
  p_name text DEFAULT '',
  p_rw text DEFAULT '',
  p_rt text DEFAULT '',
  p_address text DEFAULT '',
  p_latitude double precision DEFAULT -6.185265,
  p_longitude double precision DEFAULT 106.678120,
  p_google_maps_url text DEFAULT '',
  p_bank_account_number text DEFAULT '',
  p_leader_name text DEFAULT '',
  p_leader_phone text DEFAULT '',
  p_leader_email text DEFAULT ''
)
RETURNS jsonb
LANGUAGE plpgsql
SECURITY DEFINER
SET search_path = public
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

GRANT EXECUTE ON FUNCTION public.save_posyandu_unit_admin(uuid, text, text, text, text, double precision, double precision, text, text, text, text, text) TO authenticated;

-- 12. Update list_posyandu_units_admin() and get_my_posyandu_unit() to return Google Maps fields
CREATE OR REPLACE FUNCTION public.list_posyandu_units_admin()
RETURNS jsonb
LANGUAGE plpgsql
SECURITY DEFINER
SET search_path = public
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

CREATE OR REPLACE FUNCTION public.get_my_posyandu_unit()
RETURNS jsonb
LANGUAGE plpgsql
SECURITY DEFINER
SET search_path = public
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
  ORDER BY (p.leader_user_id = v_uid) DESC, p.created_at ASC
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
      'households_count', v_households_count,
      'residents_count', v_residents_count,
      'submissions_count', v_submissions_count,
      'attendance_count', v_attendance_count
    )
  );
END;
$$;
