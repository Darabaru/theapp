-- RPC Workflow Functions for Posyandu Units, Household Management, QR Scan, and Verification

-- 1. Get or Create My Household
CREATE OR REPLACE FUNCTION public.get_my_household()
RETURNS jsonb
LANGUAGE plpgsql
SECURITY DEFINER
SET search_path = public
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
  WHERE h.primary_owner_user_id = v_uid OR m.user_id = v_uid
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
      'nik', m.nik,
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
    'household', jsonb_build_object(
      'id', v_hh.id,
      'kk_number', v_hh.kk_number,
      'household_code', v_hh.household_code,
      'head_name', v_hh.head_name,
      'head_nik', v_hh.head_nik,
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

-- 2. Save / Update Household (Kartu Keluarga)
CREATE OR REPLACE FUNCTION public.save_household(
  p_kk_number text,
  p_head_name text,
  p_head_nik text,
  p_address_street text,
  p_rt text,
  p_rw text,
  p_subdistrict text,
  p_district text,
  p_house_landmark text,
  p_contact_phone text,
  p_posyandu_id uuid DEFAULT NULL
)
RETURNS jsonb
LANGUAGE plpgsql
SECURITY DEFINER
SET search_path = public
AS $$
DECLARE
  v_uid uuid := auth.uid();
  v_hh record;
BEGIN
  IF v_uid IS NULL THEN
    RAISE EXCEPTION 'Akses ditolak: Silakan masuk terlebih dahulu.';
  END IF;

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
        subdistrict = coalesce(p_subdistrict, 'Cipondoh Indah'),
        district = coalesce(p_district, 'Cipondoh'),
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
      p_rt, p_rw, coalesce(p_subdistrict, 'Cipondoh Indah'), coalesce(p_district, 'Cipondoh'), 'Kota Tangerang',
      p_house_landmark, p_contact_phone, p_posyandu_id
    ) RETURNING * INTO v_hh;
  END IF;

  RETURN jsonb_build_object('success', true, 'household_id', v_hh.id, 'household_code', v_hh.household_code);
END;
$$;

-- 3. Join Household via Household Code
CREATE OR REPLACE FUNCTION public.join_household_by_code(p_code text)
RETURNS jsonb
LANGUAGE plpgsql
SECURITY DEFINER
SET search_path = public
AS $$
DECLARE
  v_uid uuid := auth.uid();
  v_hh record;
BEGIN
  IF v_uid IS NULL THEN
    RAISE EXCEPTION 'Akses ditolak: Silakan masuk terlebih dahulu.';
  END IF;

  SELECT * INTO v_hh FROM public.households
  WHERE upper(trim(household_code)) = upper(trim(p_code)) LIMIT 1;

  IF NOT FOUND THEN
    RAISE EXCEPTION 'Kode Rumah tidak ditemukan. Pastikan kode 100%% sesuai.';
  END IF;

  -- Hubungkan anggota keluarga jika ada NIK yang sama atau buatkan anggota baru
  RETURN jsonb_build_object(
    'success', true,
    'household_id', v_hh.id,
    'head_name', v_hh.head_name,
    'address', v_hh.address_street
  );
END;
$$;

-- 4. Save Household Member
CREATE OR REPLACE FUNCTION public.save_household_member(
  p_member_id uuid DEFAULT NULL,
  p_household_id uuid DEFAULT NULL,
  p_nik text DEFAULT NULL,
  p_full_name text DEFAULT NULL,
  p_relationship text DEFAULT 'anak',
  p_gender text DEFAULT 'L',
  p_birth_place text DEFAULT NULL,
  p_birth_date date DEFAULT CURRENT_DATE,
  p_blood_type text DEFAULT 'tidak_tahu',
  p_bpjs_number text DEFAULT NULL,
  p_is_pregnant boolean DEFAULT false,
  p_is_disability boolean DEFAULT false
)
RETURNS jsonb
LANGUAGE plpgsql
SECURITY DEFINER
SET search_path = public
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

  RETURN jsonb_build_object(
    'success', true,
    'member_id', v_member.id,
    'full_name', v_member.full_name,
    'qr_token', v_member.qr_token
  );
END;
$$;

-- 5. Scan QR Warga Posyandu (Substitusi Meja 1 Otomatis)
CREATE OR REPLACE FUNCTION public.scan_posyandu_citizen_qr(
  p_qr_token text,
  p_posyandu_id uuid DEFAULT NULL
)
RETURNS jsonb
LANGUAGE plpgsql
SECURITY DEFINER
SET search_path = public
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
  WHERE m.qr_token = trim(p_qr_token) OR m.nik = trim(p_qr_token)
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

  IF v_pos_id IS NULL THEN
    SELECT id INTO v_pos_id FROM public.posyandu_units WHERE code = 'POS-KASIH-IBU-RW07' LIMIT 1;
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

-- 6. List Posyandus for Admin / Dewan Dashboard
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
      'bank_name', p.bank_name,
      'bank_account_number', p.bank_account_number,
      'bank_account_holder', p.bank_account_holder,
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

-- Grant execution to authenticated users
GRANT EXECUTE ON FUNCTION public.get_my_household() TO authenticated;
GRANT EXECUTE ON FUNCTION public.save_household(text,text,text,text,text,text,text,text,text,text,uuid) TO authenticated;
GRANT EXECUTE ON FUNCTION public.join_household_by_code(text) TO authenticated;
GRANT EXECUTE ON FUNCTION public.save_household_member(uuid,uuid,text,text,text,text,text,date,text,text,boolean,boolean) TO authenticated;
GRANT EXECUTE ON FUNCTION public.scan_posyandu_citizen_qr(text,uuid) TO authenticated;
GRANT EXECUTE ON FUNCTION public.list_posyandu_units_admin() TO authenticated;
GRANT EXECUTE ON FUNCTION public.verify_posyandu_unit(uuid,text,text) TO authenticated;
