-- DaraBaru Migration: Posyandu Ketua Management & Monthly SPJ Reporting

-- 1. Get Posyandu Unit and Members for Kader/Ketua Management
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

  -- 1. Cari unit posyandu di mana user terdaftar sebagai leader atau anggota kader
  SELECT p.* INTO v_unit
  FROM public.posyandu_units p
  LEFT JOIN public.posyandu_kader_members m ON m.posyandu_id = p.id AND m.user_id = v_uid
  WHERE p.leader_user_id = v_uid OR m.user_id = v_uid
  ORDER BY (p.leader_user_id = v_uid) DESC, p.created_at ASC
  LIMIT 1;

  -- Jika belum ada mapping spesifik, default ke unit pertama (e.g. Posyandu Kasih Ibu RW 07)
  IF NOT FOUND THEN
    SELECT * INTO v_unit
    FROM public.posyandu_units
    ORDER BY created_at ASC
    LIMIT 1;
  END IF;

  IF v_unit.id IS NULL THEN
    RETURN jsonb_build_object('has_posyandu', false);
  END IF;

  IF v_unit.leader_user_id = v_uid OR v_unit.leader_email = (SELECT email FROM auth.users WHERE id = v_uid) THEN
    v_is_leader := true;
  END IF;

  -- 2. Ambil roster kader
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

  -- 3. Hitung statistik wilayah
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

-- 2. Update Profil & Rekening Posyandu (oleh Ketua)
CREATE OR REPLACE FUNCTION public.save_posyandu_unit_profile(
  p_unit_id uuid,
  p_name text,
  p_rw text,
  p_rt text,
  p_address text,
  p_operational_schedule text,
  p_bank_name text,
  p_bank_account_number text,
  p_bank_account_holder text,
  p_leader_name text,
  p_leader_phone text,
  p_leader_email text,
  p_target_sasaran jsonb DEFAULT NULL
)
RETURNS jsonb
LANGUAGE plpgsql
SECURITY DEFINER
SET search_path = public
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

-- 3. Tambah atau Edit Kader Anggota Posyandu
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
BEGIN
  IF v_uid IS NULL THEN
    RETURN jsonb_build_object('error', 'Unauthenticated');
  END IF;

  IF v_unit_id IS NULL THEN
    SELECT id INTO v_unit_id FROM public.posyandu_units LIMIT 1;
  END IF;

  IF p_member_id IS NOT NULL THEN
    UPDATE public.posyandu_kader_members
    SET
      full_name = trim(p_full_name),
      nik = nullif(trim(p_nik), ''),
      email = trim(p_email),
      phone = trim(p_phone),
      role = p_role,
      sk_number = nullif(trim(p_sk_number), ''),
      updated_at = now()
    WHERE id = p_member_id
    RETURNING * INTO v_res;
  ELSE
    INSERT INTO public.posyandu_kader_members (
      posyandu_id, full_name, nik, email, phone, role, sk_number, approved_by_leader, status
    ) VALUES (
      v_unit_id, trim(p_full_name), nullif(trim(p_nik), ''), trim(p_email), trim(p_phone), p_role, nullif(trim(p_sk_number), ''), true, 'active'
    )
    RETURNING * INTO v_res;
  END IF;

  RETURN jsonb_build_object('success', true, 'member', row_to_json(v_res));
END;
$$;

-- 4. Hapus Kader Anggota
CREATE OR REPLACE FUNCTION public.delete_posyandu_kader_member(p_member_id uuid)
RETURNS jsonb
LANGUAGE plpgsql
SECURITY DEFINER
SET search_path = public
AS $$
BEGIN
  DELETE FROM public.posyandu_kader_members WHERE id = p_member_id;
  RETURN jsonb_build_object('success', true);
END;
$$;

-- 5. Rekapitulasi SPJ Laporan Bulanan Posyandu
CREATE OR REPLACE FUNCTION public.get_posyandu_monthly_spj(p_posyandu_id uuid DEFAULT NULL)
RETURNS jsonb
LANGUAGE plpgsql
SECURITY DEFINER
SET search_path = public
AS $$
DECLARE
  v_unit record;
  v_kaders jsonb;
  v_recent_attendance jsonb;
  v_recent_submissions jsonb;
  v_balita_total int := 0;
  v_balita_hadir int := 0;
  v_bumil_total int := 0;
  v_bumil_hadir int := 0;
  v_lansia_total int := 0;
  v_lansia_hadir int := 0;
BEGIN
  IF p_posyandu_id IS NOT NULL THEN
    SELECT * INTO v_unit FROM public.posyandu_units WHERE id = p_posyandu_id;
  ELSE
    SELECT * INTO v_unit FROM public.posyandu_units ORDER BY created_at ASC LIMIT 1;
  END IF;

  IF NOT FOUND THEN
    RETURN jsonb_build_object('error', 'Unit posyandu tidak ditemukan');
  END IF;

  -- Kaders
  SELECT jsonb_agg(
    jsonb_build_object(
      'name', full_name,
      'role', role,
      'phone', phone,
      'sk', sk_number
    )
  ) INTO v_kaders
  FROM public.posyandu_kader_members
  WHERE posyandu_id = v_unit.id;

  -- Balita (age < 5 thn)
  SELECT count(*) INTO v_balita_total
  FROM public.household_members m
  JOIN public.households h ON h.id = m.household_id
  WHERE (h.posyandu_id = v_unit.id OR h.rw = v_unit.rw)
    AND m.birth_date >= (CURRENT_DATE - INTERVAL '5 years');

  -- Bumil
  SELECT count(*) INTO v_bumil_total
  FROM public.household_members m
  JOIN public.households h ON h.id = m.household_id
  WHERE (h.posyandu_id = v_unit.id OR h.rw = v_unit.rw)
    AND m.is_pregnant = true;

  -- Lansia (age >= 60 thn)
  SELECT count(*) INTO v_lansia_total
  FROM public.household_members m
  JOIN public.households h ON h.id = m.household_id
  WHERE (h.posyandu_id = v_unit.id OR h.rw = v_unit.rw)
    AND m.birth_date <= (CURRENT_DATE - INTERVAL '60 years');

  -- Recent Attendance
  SELECT jsonb_agg(
    jsonb_build_object(
      'time', l.scanned_at,
      'name', m.full_name,
      'nik', m.nik,
      'relationship', m.relationship,
      'service_categories', l.service_categories
    ) ORDER BY l.scanned_at DESC
  ) INTO v_recent_attendance
  FROM public.posyandu_attendance_logs l
  JOIN public.household_members m ON m.id = l.household_member_id
  WHERE l.posyandu_id = v_unit.id
  LIMIT 25;

  -- Recent Submissions (ILP / Stunting)
  SELECT jsonb_agg(
    jsonb_build_object(
      'id', s.id,
      'time', s.submitted_at,
      'template', s.template_id,
      'summary', s.summary_text
    ) ORDER BY s.submitted_at DESC
  ) INTO v_recent_submissions
  FROM public.kader_form_submissions s
  WHERE s.template_id LIKE 'kader_posyandu%' OR s.template_id LIKE 'kader_tpk%'
  LIMIT 25;

  RETURN jsonb_build_object(
    'unit', jsonb_build_object(
      'id', v_unit.id,
      'name', v_unit.name,
      'rw', v_unit.rw,
      'rt', v_unit.rt,
      'subdistrict', v_unit.subdistrict,
      'district', v_unit.district,
      'city', v_unit.city,
      'address', v_unit.address,
      'bank_name', v_unit.bank_name,
      'bank_account_number', v_unit.bank_account_number,
      'bank_account_holder', v_unit.bank_account_holder,
      'leader_name', v_unit.leader_name,
      'leader_phone', v_unit.leader_phone,
      'operational_schedule', v_unit.operational_schedule,
      'target_sasaran', v_unit.target_sasaran
    ),
    'kaders', coalesce(v_kaders, '[]'::jsonb),
    'stats', jsonb_build_object(
      'balita_target', coalesce((v_unit.target_sasaran->>'balita')::int, 54),
      'balita_total_data', v_balita_total,
      'bumil_target', coalesce((v_unit.target_sasaran->>'bumil')::int, 12),
      'bumil_total_data', v_bumil_total,
      'lansia_target', coalesce((v_unit.target_sasaran->>'lansia')::int, 40),
      'lansia_total_data', v_lansia_total
    ),
    'attendance', coalesce(v_recent_attendance, '[]'::jsonb),
    'submissions', coalesce(v_recent_submissions, '[]'::jsonb)
  );
END;
$$;

-- Grants
GRANT EXECUTE ON FUNCTION public.get_my_posyandu_unit() TO authenticated;
GRANT EXECUTE ON FUNCTION public.save_posyandu_unit_profile(uuid, text, text, text, text, text, text, text, text, text, text, text, jsonb) TO authenticated;
GRANT EXECUTE ON FUNCTION public.save_posyandu_kader_member(uuid, uuid, text, text, text, text, text, text) TO authenticated;
GRANT EXECUTE ON FUNCTION public.delete_posyandu_kader_member(uuid) TO authenticated;
GRANT EXECUTE ON FUNCTION public.get_posyandu_monthly_spj(uuid) TO authenticated;
