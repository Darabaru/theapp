-- ============================================================================
-- MIGRATION: 202611130002_architecture_locks_claims_selfverify_deactivation.sql
-- Purpose:
--   1. Program & Claim Architecture:
--      - Add target_audience ('warga' | 'kader') & claim_scope ('per_user' | 'per_household')
--        to public.programs.
--      - Add household_id to public.claims + trigger to prevent double-claiming
--        across Warga/Kader switch or within the same Household (KK), and restrict
--        'kader' programs exclusively to active Kaders.
--      - Seed a Kader-exclusive operational voucher program.
--   2. Anti Self-Verification (Conflict of Interest Lock):
--      - Prevent a Kader from verifying their own QR code or their own household's
--        registration case in preview_case_qr and confirm_case_identity.
--   3. 1 Kader = 1 Active Posyandu Rule:
--      - Prevent registering the same kader email in multiple Posyandu units.
--   4. Staff DaraBaru Verification Gate for Kader Deactivation:
--      - When a Ketua Posyandu deactivates a Kader, require a reason and set status
--        to 'pending_deactivation'.
--      - Staff/Admin DaraBaru reviews the reason + salesman/referral track record
--        and either approves (revokes 'kader' role while keeping 'citizen' account intact)
--        or rejects (restores Kader to 'active').
-- ============================================================================

-- ----------------------------------------------------------------------------
-- 1. PROGRAMS & CLAIMS: TARGET AUDIENCE & ANTI-DOUBLE CLAIM (USER + HOUSEHOLD)
-- ----------------------------------------------------------------------------
ALTER TABLE public.programs
  ADD COLUMN IF NOT EXISTS target_audience text NOT NULL DEFAULT 'warga'
    CHECK (target_audience IN ('warga', 'kader')),
  ADD COLUMN IF NOT EXISTS claim_scope text NOT NULL DEFAULT 'per_household'
    CHECK (claim_scope IN ('per_user', 'per_household'));

ALTER TABLE public.claims
  ADD COLUMN IF NOT EXISTS household_id uuid REFERENCES public.households(id) ON DELETE SET NULL;

-- Ensure existing citizen program has target_audience = 'warga' & claim_scope = 'per_household'
UPDATE public.programs
SET target_audience = 'warga',
    claim_scope = 'per_household'
WHERE id = '00000000-0000-0000-0000-000000000001';

-- Seed 1 Kader-Only Voucher / Incentive Program so Kader Portal has its own exclusive promo
INSERT INTO public.programs (
  id,
  title,
  benefit_description,
  area_code,
  eligibility_text,
  benefit_unit_label,
  total_quota,
  reserved_quota,
  fulfilled_quota,
  status,
  target_audience,
  claim_scope
) VALUES (
  '00000000-0000-0000-0000-000000000002',
  'Voucher Operasional & Kuota Data Kader Posyandu',
  'Voucher dukungan kuota internet lapangan Rp 50.000 & paket multivitamin khusus petugas Kader Posyandu aktif.',
  'cipondoh-indah',
  'Khusus Kader Posyandu aktif yang terdaftar resmi di Posyandu binaan DaraBaru (1 klaim per akun kader).',
  'voucher',
  50,
  0,
  0,
  'published',
  'kader',
  'per_user'
)
ON CONFLICT (id) DO UPDATE
SET title = EXCLUDED.title,
    benefit_description = EXCLUDED.benefit_description,
    eligibility_text = EXCLUDED.eligibility_text,
    target_audience = 'kader',
    claim_scope = 'per_user',
    status = 'published';

-- Trigger function to enforce claim rules (target_audience + per_user + per_household)
CREATE OR REPLACE FUNCTION public.enforce_program_claim_rules()
RETURNS trigger
LANGUAGE plpgsql
SECURITY DEFINER
SET search_path = public
AS $$
DECLARE
  v_prog record;
  v_is_kader boolean := false;
  v_hh_id uuid := NULL;
BEGIN
  SELECT * INTO v_prog
  FROM public.programs
  WHERE id = NEW.program_id;

  IF NOT FOUND THEN
    RAISE EXCEPTION 'Program promosi/bantuan tidak ditemukan.' USING ERRCODE = '22023';
  END IF;

  -- Check if user has active kader role
  SELECT EXISTS (
    SELECT 1 FROM public.account_roles
    WHERE user_id = NEW.citizen_user_id
      AND role_code IN ('kader', 'admin')
      AND revoked_at IS NULL
  ) INTO v_is_kader;

  -- Rule 1A: Kader-only program cannot be claimed by regular citizen
  IF v_prog.target_audience = 'kader' AND NOT v_is_kader THEN
    RAISE EXCEPTION 'Voucher/Promosi ini khusus untuk Kader Posyandu aktif.' USING ERRCODE = '42501';
  END IF;

  -- Rule 1B: 1 Email (user_id) = max 1 claim per program (already backed by UNIQUE constraint, friendly error here)
  IF EXISTS (
    SELECT 1 FROM public.claims
    WHERE program_id = NEW.program_id
      AND citizen_user_id = NEW.citizen_user_id
      AND status <> 'cancelled'
  ) THEN
    RAISE EXCEPTION 'Akun email ini sudah pernah mengeklaim promosi/program ini (1 email = 1 klaim, berlaku sama di mode Warga maupun Kader).' USING ERRCODE = '23505';
  END IF;

  -- Resolve household_id for this user
  SELECT h.id INTO v_hh_id
  FROM public.households h
  LEFT JOIN public.household_members m ON m.household_id = h.id AND m.user_id = NEW.citizen_user_id
  WHERE h.primary_owner_user_id = NEW.citizen_user_id OR m.user_id = NEW.citizen_user_id
  ORDER BY h.created_at DESC
  LIMIT 1;

  NEW.household_id := coalesce(NEW.household_id, v_hh_id);

  -- Rule 1C: If claim_scope = 'per_household', block double claim from another email in the same KK/Household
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

DROP TRIGGER IF EXISTS trg_enforce_program_claim_rules ON public.claims;
CREATE TRIGGER trg_enforce_program_claim_rules
  BEFORE INSERT ON public.claims
  FOR EACH ROW
  EXECUTE FUNCTION public.enforce_program_claim_rules();

-- ----------------------------------------------------------------------------
-- 2. ANTI SELF-VERIFY: BLOCK KADER FROM VERIFYING OWN OR OWN HOUSEHOLD'S QR
-- ----------------------------------------------------------------------------
CREATE OR REPLACE FUNCTION public.preview_case_qr(p_token uuid)
RETURNS TABLE(
  task_id uuid,
  registration_id uuid,
  full_name text,
  person_type text,
  guardian_name text,
  contact_phone text,
  visit_address text,
  area_code text,
  referral_code text
)
LANGUAGE plpgsql
SECURITY DEFINER
SET search_path = ''
AS $$
DECLARE
  v_actor uuid := auth.uid();
  v_case_id uuid;
  v_owner_id uuid;
  v_case_name text;
  v_actor_name text;
  v_is_admin boolean := false;
  v_same_hh boolean := false;
  v_task_id uuid;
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

  SELECT q.registration_id, r.owner_user_id, r.full_name
  INTO v_case_id, v_owner_id, v_case_name
  FROM public.case_qr_tokens q
  JOIN public.registration_cases r ON r.id = q.registration_id
  WHERE q.token = p_token
    AND q.expires_at > now()
    AND q.consumed_at IS NULL
    AND r.status IN ('assigned', 'pending');

  IF v_case_id IS NULL THEN
    RETURN;
  END IF;

  -- Check if actor is trying to verify their own registration or same household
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
    RAISE EXCEPTION 'Konflik Kepentingan: Kader tidak diperbolehkan memverifikasi QR milik sendiri atau anggota satu Kartu Keluarga sendiri. Silakan minta rekan Kader lain atau Ketua Posyandu untuk memverifikasi.' USING errcode = '42501';
  END IF;

  SELECT t.id INTO v_task_id
  FROM public.kader_tasks t
  WHERE t.registration_id = v_case_id AND t.kader_user_id = v_actor
  LIMIT 1;

  IF v_task_id IS NULL THEN
    INSERT INTO public.kader_tasks (
      registration_id, kader_user_id, assigned_by, kind, due_on, status, assigned_at
    ) VALUES (
      v_case_id, v_actor, v_actor, 'visit', CURRENT_DATE, 'assigned', now()
    ) RETURNING id INTO v_task_id;
  END IF;

  RETURN QUERY
  SELECT
    v_task_id,
    r.id,
    r.full_name,
    r.person_type,
    r.guardian_name,
    r.contact_phone,
    r.visit_address,
    r.area_code,
    r.referral_code
  FROM public.registration_cases r
  WHERE r.id = v_case_id;
END;
$$;

CREATE OR REPLACE FUNCTION public.confirm_case_identity(
  p_token uuid,
  p_photo_id uuid DEFAULT NULL::uuid,
  p_full_name text DEFAULT NULL::text,
  p_guardian_name text DEFAULT NULL::text,
  p_contact_phone text DEFAULT NULL::text,
  p_visit_address text DEFAULT NULL::text
)
RETURNS uuid
LANGUAGE plpgsql
SECURITY DEFINER
SET search_path = ''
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

-- ----------------------------------------------------------------------------
-- 3 & 4. 1 KADER = 1 POSYANDU AKTIF + STAFF DARABARU DEACTIVATION VERIFICATION
-- ----------------------------------------------------------------------------
ALTER TABLE public.posyandu_kader_members
  ADD COLUMN IF NOT EXISTS deactivation_reason text,
  ADD COLUMN IF NOT EXISTS deactivation_requested_at timestamptz,
  ADD COLUMN IF NOT EXISTS deactivation_requested_by uuid REFERENCES auth.users(id),
  ADD COLUMN IF NOT EXISTS deactivation_reviewed_at timestamptz,
  ADD COLUMN IF NOT EXISTS deactivation_reviewed_by uuid REFERENCES auth.users(id),
  ADD COLUMN IF NOT EXISTS deactivation_review_note text;

-- Update save_posyandu_kader_member to enforce 1 Kader = 1 Active Posyandu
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

GRANT EXECUTE ON FUNCTION public.save_posyandu_kader_member(uuid, uuid, text, text, text, text, text, text) TO authenticated;

-- Rule 4A: Ketua Posyandu requests deactivation with mandatory reason (must be verified by Staff DaraBaru)
CREATE OR REPLACE FUNCTION public.request_kader_deactivation(
  p_member_id uuid,
  p_reason text
)
RETURNS jsonb
LANGUAGE plpgsql
SECURITY DEFINER
SET search_path = public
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

GRANT EXECUTE ON FUNCTION public.request_kader_deactivation(uuid, text) TO authenticated;

-- Rule 4B: Staff DaraBaru lists pending kader deactivation requests with salesman/referral metrics
CREATE OR REPLACE FUNCTION public.list_kader_deactivation_requests()
RETURNS jsonb
LANGUAGE plpgsql
SECURITY DEFINER
SET search_path = public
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

GRANT EXECUTE ON FUNCTION public.list_kader_deactivation_requests() TO authenticated;

-- Rule 4C: Staff DaraBaru approves or rejects kader deactivation
CREATE OR REPLACE FUNCTION public.review_kader_deactivation(
  p_member_id uuid,
  p_decision text, -- 'approve' | 'reject'
  p_note text DEFAULT NULL
)
RETURNS jsonb
LANGUAGE plpgsql
SECURITY DEFINER
SET search_path = public
AS $$
DECLARE
  v_uid uuid := auth.uid();
  v_member record;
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

    -- Safe-Revoke: Revoke 'kader' role only if not active in any other Posyandu and not Admin,
    -- while preserving 'citizen' role and all citizen/family/referral history!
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
      'message', 'Penonaktifan kader disetujui oleh DaraBaru. Akses kader dicabut, namun akun Warga & data keluarganya tetap aktif dan aman.'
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
    RAISE EXCEPTION 'Keputusan tidak valid (gunakan approve atau reject).';
  END IF;
END;
$$;

GRANT EXECUTE ON FUNCTION public.review_kader_deactivation(uuid, text, text) TO authenticated;

-- Update get_my_posyandu_unit so kaders list includes deactivation_reason & excludes 'inactive' rows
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
