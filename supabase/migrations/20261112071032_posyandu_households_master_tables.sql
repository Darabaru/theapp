-- DaraBaru Master Tables: Posyandu Units, Kader Roster, Households (Kartu Keluarga), and Household Members (Warga)

CREATE EXTENSION IF NOT EXISTS pgcrypto;

-- 1. Master Posyandu Units
CREATE TABLE IF NOT EXISTS public.posyandu_units (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  name text NOT NULL,
  code text UNIQUE,
  strata text DEFAULT 'madya' CHECK (strata IN ('pratama', 'madya', 'purnama', 'mandiri')),
  city text NOT NULL DEFAULT 'Kota Tangerang',
  district text NOT NULL DEFAULT 'Cipondoh',
  subdistrict text NOT NULL DEFAULT 'Cipondoh Indah',
  rw text NOT NULL,
  rt text,
  address text NOT NULL,
  bank_name text DEFAULT 'Bank BJB',
  bank_account_number text,
  bank_account_holder text,
  leader_user_id uuid REFERENCES auth.users(id),
  leader_name text NOT NULL,
  leader_phone text NOT NULL,
  leader_email text,
  status text NOT NULL DEFAULT 'pending' CHECK (status IN ('pending', 'verified', 'rejected')),
  verified_by uuid REFERENCES auth.users(id),
  verified_at timestamptz,
  verification_notes text,
  operational_schedule text DEFAULT 'Setiap Selasa Minggu Kedua',
  target_sasaran jsonb DEFAULT '{"balita": 54, "bumil": 12, "lansia": 40}'::jsonb,
  sarpras_inventory jsonb DEFAULT '{"timbangan_dacin": 1, "timbangan_digital": 1, "stadiometer": 1, "infantometer": 1, "pita_lila": 5, "tensimeter_digital": 2, "buku_kia": 50}'::jsonb,
  created_at timestamptz NOT NULL DEFAULT now(),
  updated_at timestamptz NOT NULL DEFAULT now()
);

CREATE INDEX IF NOT EXISTS posyandu_units_wilayah_idx ON public.posyandu_units(district, subdistrict, rw);
CREATE INDEX IF NOT EXISTS posyandu_units_status_idx ON public.posyandu_units(status);

-- 2. Master Kader Roster per Posyandu
CREATE TABLE IF NOT EXISTS public.posyandu_kader_members (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  posyandu_id uuid NOT NULL REFERENCES public.posyandu_units(id) ON DELETE CASCADE,
  user_id uuid REFERENCES auth.users(id),
  full_name text NOT NULL,
  nik text,
  email text NOT NULL,
  phone text NOT NULL,
  role text NOT NULL DEFAULT 'kader' CHECK (role IN ('ketua', 'sekretaris', 'bendahara', 'kader_posyandu', 'jumantik')),
  sk_number text,
  sk_date date,
  is_trained boolean DEFAULT true,
  status text NOT NULL DEFAULT 'active' CHECK (status IN ('pending', 'active', 'inactive', 'rejected')),
  approved_by_leader boolean DEFAULT false,
  approved_at timestamptz,
  created_at timestamptz NOT NULL DEFAULT now(),
  updated_at timestamptz NOT NULL DEFAULT now()
);

CREATE INDEX IF NOT EXISTS posyandu_kader_unit_idx ON public.posyandu_kader_members(posyandu_id);
CREATE INDEX IF NOT EXISTS posyandu_kader_user_idx ON public.posyandu_kader_members(user_id);

-- 3. Master Households (Kartu Keluarga / Rumah / House)
CREATE TABLE IF NOT EXISTS public.households (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  kk_number text,
  household_code text UNIQUE DEFAULT ('HOUSE-' || upper(substr(gen_random_uuid()::text, 1, 8))),
  head_name text NOT NULL,
  head_nik text,
  address_street text NOT NULL,
  rt text NOT NULL,
  rw text NOT NULL,
  subdistrict text NOT NULL DEFAULT 'Cipondoh Indah',
  district text NOT NULL DEFAULT 'Cipondoh',
  city text NOT NULL DEFAULT 'Kota Tangerang',
  postal_code text DEFAULT '15148',
  house_landmark text,
  contact_phone text NOT NULL,
  primary_owner_user_id uuid REFERENCES auth.users(id),
  posyandu_id uuid REFERENCES public.posyandu_units(id),
  status text NOT NULL DEFAULT 'active' CHECK (status IN ('active', 'verified_by_kader', 'archived')),
  verified_by_kader_id uuid REFERENCES auth.users(id),
  verified_at timestamptz,
  created_at timestamptz NOT NULL DEFAULT now(),
  updated_at timestamptz NOT NULL DEFAULT now()
);

CREATE INDEX IF NOT EXISTS households_kk_idx ON public.households(kk_number);
CREATE INDEX IF NOT EXISTS households_code_idx ON public.households(household_code);
CREATE INDEX IF NOT EXISTS households_owner_idx ON public.households(primary_owner_user_id);
CREATE INDEX IF NOT EXISTS households_posyandu_idx ON public.households(posyandu_id);

-- 4. Master Household Members (Anggota Keluarga / Profil Rinci Warga)
CREATE TABLE IF NOT EXISTS public.household_members (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  household_id uuid NOT NULL REFERENCES public.households(id) ON DELETE CASCADE,
  user_id uuid REFERENCES auth.users(id),
  nik text NOT NULL,
  full_name text NOT NULL,
  relationship text NOT NULL CHECK (relationship IN ('kepala_keluarga', 'istri', 'suami', 'anak', 'orang_tua', 'mertua', 'famili_lain', 'lainnya')),
  gender text NOT NULL CHECK (gender IN ('L', 'P')),
  birth_place text,
  birth_date date NOT NULL,
  blood_type text CHECK (blood_type IN ('A', 'B', 'AB', 'O', 'tidak_tahu')),
  religion text,
  education text,
  occupation text,
  phone text,
  email text,
  bpjs_number text,
  is_pregnant boolean NOT NULL DEFAULT false,
  pregnancy_trimester integer,
  is_disability boolean NOT NULL DEFAULT false,
  disability_type text,
  qr_token text UNIQUE DEFAULT ('DARABARU-WARGA-' || upper(replace(gen_random_uuid()::text, '-', ''))),
  created_at timestamptz NOT NULL DEFAULT now(),
  updated_at timestamptz NOT NULL DEFAULT now()
);

CREATE INDEX IF NOT EXISTS household_members_hh_idx ON public.household_members(household_id);
CREATE INDEX IF NOT EXISTS household_members_nik_idx ON public.household_members(nik);
CREATE INDEX IF NOT EXISTS household_members_qr_idx ON public.household_members(qr_token);
CREATE INDEX IF NOT EXISTS household_members_user_idx ON public.household_members(user_id);

-- 5. Posyandu Attendance Logs (Pengganti Meja 1 via QR Warga)
CREATE TABLE IF NOT EXISTS public.posyandu_attendance_logs (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  posyandu_id uuid NOT NULL REFERENCES public.posyandu_units(id) ON DELETE CASCADE,
  member_id uuid NOT NULL REFERENCES public.household_members(id) ON DELETE CASCADE,
  household_id uuid NOT NULL REFERENCES public.households(id) ON DELETE CASCADE,
  scanned_by_kader_id uuid REFERENCES auth.users(id),
  attendance_date date NOT NULL DEFAULT CURRENT_DATE,
  check_in_at timestamptz NOT NULL DEFAULT now(),
  service_categories jsonb DEFAULT '["balita"]'::jsonb,
  notes text,
  created_at timestamptz NOT NULL DEFAULT now()
);

CREATE INDEX IF NOT EXISTS posyandu_att_date_idx ON public.posyandu_attendance_logs(posyandu_id, attendance_date);
CREATE INDEX IF NOT EXISTS posyandu_att_member_idx ON public.posyandu_attendance_logs(member_id);

-- Enable RLS
ALTER TABLE public.posyandu_units ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.posyandu_kader_members ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.households ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.household_members ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.posyandu_attendance_logs ENABLE ROW LEVEL SECURITY;

-- RLS Policies
-- posyandu_units: everyone can read verified posyandus, admins & leaders can read all
CREATE POLICY posyandu_select ON public.posyandu_units
  FOR SELECT TO authenticated
  USING (
    status = 'verified'
    OR leader_user_id = auth.uid()
    OR EXISTS (
      SELECT 1 FROM public.account_roles WHERE user_id = auth.uid() AND role_code = 'admin' AND revoked_at IS NULL
    )
  );

CREATE POLICY posyandu_select_anon ON public.posyandu_units
  FOR SELECT TO anon
  USING (status = 'verified');

CREATE POLICY posyandu_insert ON public.posyandu_units
  FOR INSERT TO authenticated
  WITH CHECK (true);

CREATE POLICY posyandu_update ON public.posyandu_units
  FOR UPDATE TO authenticated
  USING (
    leader_user_id = auth.uid()
    OR EXISTS (
      SELECT 1 FROM public.account_roles WHERE user_id = auth.uid() AND role_code = 'admin' AND revoked_at IS NULL
    )
  );

-- posyandu_kader_members
CREATE POLICY kader_members_select ON public.posyandu_kader_members
  FOR SELECT TO authenticated
  USING (
    user_id = auth.uid()
    OR EXISTS (
      SELECT 1 FROM public.posyandu_units u WHERE u.id = posyandu_id AND u.leader_user_id = auth.uid()
    )
    OR EXISTS (
      SELECT 1 FROM public.account_roles WHERE user_id = auth.uid() AND role_code IN ('admin', 'kader') AND revoked_at IS NULL
    )
  );

CREATE POLICY kader_members_insert ON public.posyandu_kader_members
  FOR INSERT TO authenticated
  WITH CHECK (
    EXISTS (
      SELECT 1 FROM public.posyandu_units u WHERE u.id = posyandu_id AND u.leader_user_id = auth.uid()
    )
    OR EXISTS (
      SELECT 1 FROM public.account_roles WHERE user_id = auth.uid() AND role_code = 'admin' AND revoked_at IS NULL
    )
  );

-- households: owner can select/update, kader & admin can select
CREATE POLICY households_select ON public.households
  FOR SELECT TO authenticated
  USING (
    primary_owner_user_id = auth.uid()
    OR EXISTS (
      SELECT 1 FROM public.household_members m WHERE m.household_id = id AND m.user_id = auth.uid()
    )
    OR EXISTS (
      SELECT 1 FROM public.account_roles WHERE user_id = auth.uid() AND role_code IN ('kader', 'admin') AND revoked_at IS NULL
    )
  );

CREATE POLICY households_insert ON public.households
  FOR INSERT TO authenticated
  WITH CHECK (primary_owner_user_id = auth.uid() OR EXISTS (
    SELECT 1 FROM public.account_roles WHERE user_id = auth.uid() AND role_code IN ('kader', 'admin') AND revoked_at IS NULL
  ));

CREATE POLICY households_update ON public.households
  FOR UPDATE TO authenticated
  USING (
    primary_owner_user_id = auth.uid()
    OR EXISTS (
      SELECT 1 FROM public.account_roles WHERE user_id = auth.uid() AND role_code IN ('kader', 'admin') AND revoked_at IS NULL
    )
  );

-- household_members
CREATE POLICY members_select ON public.household_members
  FOR SELECT TO authenticated
  USING (
    user_id = auth.uid()
    OR EXISTS (
      SELECT 1 FROM public.households h WHERE h.id = household_id AND (
        h.primary_owner_user_id = auth.uid()
        OR EXISTS (SELECT 1 FROM public.household_members m2 WHERE m2.household_id = h.id AND m2.user_id = auth.uid())
      )
    )
    OR EXISTS (
      SELECT 1 FROM public.account_roles WHERE user_id = auth.uid() AND role_code IN ('kader', 'admin') AND revoked_at IS NULL
    )
  );

CREATE POLICY members_insert ON public.household_members
  FOR INSERT TO authenticated
  WITH CHECK (
    EXISTS (
      SELECT 1 FROM public.households h WHERE h.id = household_id AND (
        h.primary_owner_user_id = auth.uid()
        OR EXISTS (SELECT 1 FROM public.account_roles WHERE user_id = auth.uid() AND role_code IN ('kader', 'admin') AND revoked_at IS NULL)
      )
    )
  );

CREATE POLICY members_update ON public.household_members
  FOR UPDATE TO authenticated
  USING (
    user_id = auth.uid()
    OR EXISTS (
      SELECT 1 FROM public.households h WHERE h.id = household_id AND h.primary_owner_user_id = auth.uid()
    )
    OR EXISTS (
      SELECT 1 FROM public.account_roles WHERE user_id = auth.uid() AND role_code IN ('kader', 'admin') AND revoked_at IS NULL
    )
  );

-- attendance logs
CREATE POLICY attendance_select ON public.posyandu_attendance_logs
  FOR SELECT TO authenticated
  USING (
    scanned_by_kader_id = auth.uid()
    OR EXISTS (
      SELECT 1 FROM public.posyandu_units u WHERE u.id = posyandu_id AND u.leader_user_id = auth.uid()
    )
    OR EXISTS (
      SELECT 1 FROM public.account_roles WHERE user_id = auth.uid() AND role_code IN ('kader', 'admin') AND revoked_at IS NULL
    )
  );

CREATE POLICY attendance_insert ON public.posyandu_attendance_logs
  FOR INSERT TO authenticated
  WITH CHECK (
    EXISTS (
      SELECT 1 FROM public.account_roles WHERE user_id = auth.uid() AND role_code IN ('kader', 'admin') AND revoked_at IS NULL
    )
  );

-- RPC: Verify Posyandu Unit by DaraBaru Central
CREATE OR REPLACE FUNCTION public.verify_posyandu_unit(
  p_unit_id uuid,
  p_status text,
  p_notes text DEFAULT NULL
)
RETURNS jsonb
LANGUAGE plpgsql
SECURITY DEFINER
SET search_path = public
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

-- Seed Ground-Truth Posyandu Kasih Ibu RW 07 Cipondoh Indah
INSERT INTO public.posyandu_units (
  name, code, strata, city, district, subdistrict, rw, rt, address,
  bank_name, bank_account_number, bank_account_holder, leader_name, leader_phone, leader_email,
  status, operational_schedule, target_sasaran
) VALUES (
  'Posyandu Kasih Ibu RW 07',
  'POS-KASIH-IBU-RW07',
  'madya',
  'Kota Tangerang',
  'Cipondoh',
  'Cipondoh Indah',
  '07',
  '08',
  'Jl. Durian Raya RT 08 RW 07 Komplek Poris Indah',
  'Bank BJB',
  '0113705468101',
  'POSYANDU KASIH IBU RW 07',
  'Astree Susanti',
  '082137060105',
  'astree.kasihibu@gmail.com',
  'verified',
  'Setiap Selasa Minggu Kedua',
  '{"balita": 54, "bumil": 12, "lansia": 40}'::jsonb
) ON CONFLICT (code) DO UPDATE
SET bank_account_number = EXCLUDED.bank_account_number,
    leader_name = EXCLUDED.leader_name,
    leader_phone = EXCLUDED.leader_phone,
    status = 'verified';

-- Seed Cadre Roster for Kasih Ibu RW 07
WITH unit AS (SELECT id FROM public.posyandu_units WHERE code = 'POS-KASIH-IBU-RW07' LIMIT 1)
INSERT INTO public.posyandu_kader_members (posyandu_id, full_name, nik, email, phone, role, is_trained, status, approved_by_leader)
SELECT 
  unit.id,
  c.full_name,
  c.nik,
  c.email,
  c.phone,
  c.role,
  true,
  'active',
  true
FROM unit
CROSS JOIN (VALUES
  ('Astree Susanti', '3671045209800001', 'astree.kasihibu@gmail.com', '082137060105', 'ketua'),
  ('Ibu Sri Wahyuni', '3671046104820002', 'sri.wahyuni.kader@gmail.com', '081289123401', 'sekretaris'),
  ('Ibu Ratna Dewi', '3671044405850003', 'ratna.dewi.kader@gmail.com', '081398123402', 'bendahara'),
  ('Ibu Siti Maryam', '3671047008880004', 'siti.maryam.kader@gmail.com', '081512345603', 'kader_posyandu'),
  ('Ibu Nurhasanah', '3671045511900005', 'nurhasanah.kader@gmail.com', '085712345604', 'jumantik')
) AS c(full_name, nik, email, phone, role)
ON CONFLICT DO NOTHING;

-- Seed Sample Household & Members for instant QR scan testing
WITH unit AS (SELECT id FROM public.posyandu_units WHERE code = 'POS-KASIH-IBU-RW07' LIMIT 1)
INSERT INTO public.households (
  id, kk_number, household_code, head_name, head_nik, address_street, rt, rw, subdistrict, district, city, house_landmark, contact_phone, posyandu_id, status
)
SELECT
  'aa111111-1111-1111-1111-111111111111'::uuid,
  '3671042001090001',
  'HOUSE-CIPONDOH07',
  'Bapak Ahmad Supriyadi',
  '3671041205820001',
  'Jl. Durian Raya Blok C No. 12 RT 08 RW 07',
  '08',
  '07',
  'Cipondoh Indah',
  'Cipondoh',
  'Kota Tangerang',
  'Rumah pagar hijau seberang taman RT 08',
  '081298765432',
  unit.id,
  'verified_by_kader'
FROM unit
ON CONFLICT (id) DO NOTHING;

-- Seed Family Members (Kepala Keluarga, Istri, Balita)
INSERT INTO public.household_members (
  id, household_id, nik, full_name, relationship, gender, birth_place, birth_date, blood_type, bpjs_number, qr_token
) VALUES 
(
  'bb111111-1111-1111-1111-111111111111'::uuid,
  'aa111111-1111-1111-1111-111111111111'::uuid,
  '3671041205820001',
  'Ahmad Supriyadi',
  'kepala_keluarga',
  'L',
  'Tangerang',
  '1982-05-12',
  'O',
  '0001234567891',
  'DARABARU-WARGA-AHMAD-01'
),
(
  'bb222222-2222-2222-2222-222222222222'::uuid,
  'aa111111-1111-1111-1111-111111111111'::uuid,
  '3671045208850002',
  'Nurul Hidayah',
  'istri',
  'P',
  'Jakarta',
  '1985-08-12',
  'A',
  '0001234567892',
  'DARABARU-WARGA-NURUL-02'
),
(
  'bb333333-3333-3333-3333-333333333333'::uuid,
  'aa111111-1111-1111-1111-111111111111'::uuid,
  '3671041506240003',
  'Muhammad Rayyan Al-Fatih',
  'anak',
  'L',
  'Kota Tangerang',
  '2024-06-15',
  'O',
  '0001234567893',
  'DARABARU-WARGA-RAYYAN-03'
)
ON CONFLICT (id) DO NOTHING;
