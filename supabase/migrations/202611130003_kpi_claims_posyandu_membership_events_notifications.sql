-- ============================================================================
-- MIGRATION: 202611130003_kpi_claims_posyandu_membership_events_notifications.sql
-- Purpose:
--   1. Handover Warga Binaan & Tugas Kunjungan to Ketua Posyandu when Staff
--      DaraBaru approves a Kader's deactivation.
--   2. Enforce KPI Minimum 5 Verified Citizens for Kader-Only Voucher Claims,
--      and enforce Verified Citizen status ('verified') before a Citizen can
--      claim Warga promotions.
--   3. Cross-RW Posyandu Membership & Subscription for Citizens
--      (public.citizen_posyandu_memberships) so citizens can opt-in to follow
--      a Posyandu and receive its schedule/event notifications.
--   4. Master Tables for Posyandu Events (public.posyandu_events) &
--      Notifications (public.posyandu_notifications):
--      - Ketua Posyandu can create events anytime, strictly locked so
--        event_date >= CURRENT_DATE (cannot create events in the past).
--      - Ketua Posyandu sets opening days & hours (open_time, close_time, is_open_now).
--      - Weekly Google Maps & Photo sync tracker (last_gmaps_synced_at).
--      - Event attendance linking to form submissions.
-- ============================================================================

-- ----------------------------------------------------------------------------
-- 1. ADD OPENING HOURS & WEEKLY GMAPS SYNC FIELDS TO POSYANDU_UNITS
-- ----------------------------------------------------------------------------
ALTER TABLE public.posyandu_units
  ADD COLUMN IF NOT EXISTS open_days text DEFAULT 'Selasa Minggu Ke-2 & Ke-4',
  ADD COLUMN IF NOT EXISTS open_time text DEFAULT '08:00',
  ADD COLUMN IF NOT EXISTS close_time text DEFAULT '11:30',
  ADD COLUMN IF NOT EXISTS is_open_now boolean DEFAULT false,
  ADD COLUMN IF NOT EXISTS gmaps_rating numeric(2,1) DEFAULT 4.9,
  ADD COLUMN IF NOT EXISTS gmaps_reviews_count integer DEFAULT 28,
  ADD COLUMN IF NOT EXISTS last_gmaps_synced_at timestamptz DEFAULT now();

-- ----------------------------------------------------------------------------
-- 2. MASTER TABLE: CITIZEN POSYANDU MEMBERSHIPS (OPT-IN MEMBER POSYANDU)
-- ----------------------------------------------------------------------------
CREATE TABLE IF NOT EXISTS public.citizen_posyandu_memberships (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  user_id uuid NOT NULL REFERENCES auth.users(id) ON DELETE CASCADE,
  posyandu_id uuid NOT NULL REFERENCES public.posyandu_units(id) ON DELETE CASCADE,
  household_id uuid REFERENCES public.households(id) ON DELETE SET NULL,
  notify_events boolean NOT NULL DEFAULT true,
  notify_schedule boolean NOT NULL DEFAULT true,
  status text NOT NULL DEFAULT 'active' CHECK (status IN ('active', 'unsubscribed')),
  joined_at timestamptz NOT NULL DEFAULT now(),
  updated_at timestamptz NOT NULL DEFAULT now(),
  UNIQUE (user_id, posyandu_id)
);

ALTER TABLE public.citizen_posyandu_memberships ENABLE ROW LEVEL SECURITY;

DROP POLICY IF EXISTS "Users can view own posyandu memberships" ON public.citizen_posyandu_memberships;
CREATE POLICY "Users can view own posyandu memberships"
  ON public.citizen_posyandu_memberships FOR SELECT
  TO authenticated
  USING (
    user_id = auth.uid()
    OR EXISTS (
      SELECT 1 FROM public.account_roles ar
      WHERE ar.user_id = auth.uid() AND ar.role_code IN ('kader', 'admin') AND ar.revoked_at IS NULL
    )
  );

DROP POLICY IF EXISTS "Users can manage own posyandu memberships" ON public.citizen_posyandu_memberships;
CREATE POLICY "Users can manage own posyandu memberships"
  ON public.citizen_posyandu_memberships FOR ALL
  TO authenticated
  USING (user_id = auth.uid())
  WITH CHECK (user_id = auth.uid());

-- ----------------------------------------------------------------------------
-- 3. MASTER TABLE: POSYANDU EVENTS (ACARA & JADWAL KEGIATAN POSYANDU)
-- ----------------------------------------------------------------------------
CREATE TABLE IF NOT EXISTS public.posyandu_events (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  posyandu_id uuid NOT NULL REFERENCES public.posyandu_units(id) ON DELETE CASCADE,
  title text NOT NULL,
  description text,
  event_type text NOT NULL DEFAULT 'pelayanan_rutin'
    CHECK (event_type IN ('pelayanan_rutin', 'imunisasi_pmt', 'kelas_ibu_hamil', 'lansia_ptm', 'kunjungan_khusus')),
  event_date date NOT NULL,
  start_time text NOT NULL DEFAULT '08:00',
  end_time text NOT NULL DEFAULT '11:30',
  location_note text DEFAULT 'Balai Warga Posyandu',
  linked_template_id text DEFAULT 'kader_posyandu_ilp',
  status text NOT NULL DEFAULT 'scheduled' CHECK (status IN ('scheduled', 'ongoing', 'completed', 'cancelled')),
  created_by uuid REFERENCES auth.users(id) ON DELETE SET NULL,
  created_at timestamptz NOT NULL DEFAULT now(),
  updated_at timestamptz NOT NULL DEFAULT now()
);

ALTER TABLE public.posyandu_events ENABLE ROW LEVEL SECURITY;

DROP POLICY IF EXISTS "Anyone can read posyandu events" ON public.posyandu_events;
CREATE POLICY "Anyone can read posyandu events"
  ON public.posyandu_events FOR SELECT
  TO authenticated, anon
  USING (true);

-- Link form submissions & attendance logs to posyandu_events
ALTER TABLE public.kader_form_submissions
  ADD COLUMN IF NOT EXISTS event_id uuid REFERENCES public.posyandu_events(id) ON DELETE SET NULL;

ALTER TABLE public.posyandu_attendance_logs
  ADD COLUMN IF NOT EXISTS event_id uuid REFERENCES public.posyandu_events(id) ON DELETE SET NULL;

-- ----------------------------------------------------------------------------
-- 4. MASTER TABLE: POSYANDU NOTIFICATIONS (UNTUK WARGA MEMBER POSYANDU)
-- ----------------------------------------------------------------------------
CREATE TABLE IF NOT EXISTS public.posyandu_notifications (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  posyandu_id uuid NOT NULL REFERENCES public.posyandu_units(id) ON DELETE CASCADE,
  event_id uuid REFERENCES public.posyandu_events(id) ON DELETE CASCADE,
  kind text NOT NULL DEFAULT 'event_announcement'
    CHECK (kind IN ('event_announcement', 'schedule_update', 'open_status', 'gmaps_update')),
  title text NOT NULL,
  body text NOT NULL,
  event_date date,
  open_hours text,
  created_by uuid REFERENCES auth.users(id) ON DELETE SET NULL,
  created_at timestamptz NOT NULL DEFAULT now()
);

ALTER TABLE public.posyandu_notifications ENABLE ROW LEVEL SECURITY;

DROP POLICY IF EXISTS "Authenticated users can read posyandu notifications" ON public.posyandu_notifications;
CREATE POLICY "Authenticated users can read posyandu notifications"
  ON public.posyandu_notifications FOR SELECT
  TO authenticated, anon
  USING (true);

-- Seed 1 upcoming event for Posyandu Kasih Ibu RW 07 so notifications & form linking work out of the box
INSERT INTO public.posyandu_events (
  id,
  posyandu_id,
  title,
  description,
  event_type,
  event_date,
  start_time,
  end_time,
  location_note,
  linked_template_id,
  status
) VALUES (
  '00000000-0000-0000-0000-000000000101',
  '7483b2a9-5939-4da1-b6cb-2756ac8a5185',
  'Pelayanan Posyandu Siklus Hidup (ILP) & Pembagian PMT',
  'Penimbangan balita, pemeriksaan ibu hamil, cek tensi/gula darah lansia, dan pembagian paket PMT sehat.',
  'pelayanan_rutin',
  CURRENT_DATE + INTERVAL '3 days',
  '08:00',
  '11:30',
  'Balai Warga RW 07 Cipondoh Indah',
  'kader_posyandu_ilp',
  'scheduled'
)
ON CONFLICT (id) DO NOTHING;

INSERT INTO public.posyandu_notifications (
  id,
  posyandu_id,
  event_id,
  kind,
  title,
  body,
  event_date,
  open_hours
) VALUES (
  '00000000-0000-0000-0000-000000000201',
  '7483b2a9-5939-4da1-b6cb-2756ac8a5185',
  '00000000-0000-0000-0000-000000000101',
  'event_announcement',
  'Jadwal Buka & Acara Posyandu Kasih Ibu RW 07',
  'Pelayanan Posyandu Siklus Hidup (ILP) & Pembagian PMT dibuka pukul 08:00 - 11:30 WIB di Balai Warga RW 07. Bawa QR Posyandu keluarga Anda.',
  (CURRENT_DATE + INTERVAL '3 days')::date,
  '08:00 - 11:30 WIB'
)
ON CONFLICT (id) DO NOTHING;

-- ----------------------------------------------------------------------------
-- 5. RPC: CREATE POSYANDU EVENT (LOCKED: EVENT_DATE >= CURRENT_DATE)
-- ----------------------------------------------------------------------------
CREATE OR REPLACE FUNCTION public.create_posyandu_event(
  p_posyandu_id uuid,
  p_title text,
  p_description text,
  p_event_type text,
  p_event_date date,
  p_start_time text DEFAULT '08:00',
  p_end_time text DEFAULT '11:30',
  p_location_note text DEFAULT 'Balai Warga Posyandu',
  p_linked_template_id text DEFAULT 'kader_posyandu_ilp'
)
RETURNS jsonb
LANGUAGE plpgsql
SECURITY DEFINER
SET search_path = public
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

GRANT EXECUTE ON FUNCTION public.create_posyandu_event(uuid, text, text, text, date, text, text, text, text) TO authenticated;

-- ----------------------------------------------------------------------------
-- 6. RPC: UPDATE POSYANDU SCHEDULE, OPEN/CLOSE HOURS & WEEKLY GMAPS CHECK
-- ----------------------------------------------------------------------------
CREATE OR REPLACE FUNCTION public.update_posyandu_schedule_and_status(
  p_posyandu_id uuid,
  p_open_days text,
  p_open_time text,
  p_close_time text,
  p_is_open_now boolean,
  p_confirm_weekly_gmaps boolean DEFAULT false
)
RETURNS jsonb
LANGUAGE plpgsql
SECURITY DEFINER
SET search_path = public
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

GRANT EXECUTE ON FUNCTION public.update_posyandu_schedule_and_status(uuid, text, text, text, boolean, boolean) TO authenticated;

-- ----------------------------------------------------------------------------
-- 7. RPC: CITIZEN SUBSCRIBE / JOIN POSYANDU & FETCH NOTIFICATIONS
-- ----------------------------------------------------------------------------
CREATE OR REPLACE FUNCTION public.toggle_citizen_posyandu_membership(
  p_posyandu_id uuid,
  p_join boolean DEFAULT true
)
RETURNS jsonb
LANGUAGE plpgsql
SECURITY DEFINER
SET search_path = public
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

GRANT EXECUTE ON FUNCTION public.toggle_citizen_posyandu_membership(uuid, boolean) TO authenticated;

CREATE OR REPLACE FUNCTION public.get_citizen_posyandu_feed()
RETURNS jsonb
LANGUAGE plpgsql
SECURITY DEFINER
SET search_path = public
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

GRANT EXECUTE ON FUNCTION public.get_citizen_posyandu_feed() TO authenticated, anon;

-- ----------------------------------------------------------------------------
-- 8. UPDATE CLAIM TRIGGER:
--    - WARGA PROMO REQUIRES CITIZEN TO BE VERIFIED BY KADER FIRST
--    - KADER VOUCHER REQUIRES KADER TO HAVE VERIFIED AT LEAST 5 CITIZENS
-- ----------------------------------------------------------------------------
CREATE OR REPLACE FUNCTION public.enforce_program_claim_rules()
RETURNS trigger
LANGUAGE plpgsql
SECURITY DEFINER
SET search_path = public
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

-- ----------------------------------------------------------------------------
-- 9. UPDATE REVIEW_KADER_DEACTIVATION: HANDOVER WARGA BINAAN TO KETUA POSYANDU
-- ----------------------------------------------------------------------------
CREATE OR REPLACE FUNCTION public.review_kader_deactivation(
  p_member_id uuid,
  p_decision text,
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

GRANT EXECUTE ON FUNCTION public.review_kader_deactivation(uuid, text, text) TO authenticated;

-- ----------------------------------------------------------------------------
-- 10. UPDATE GET_MY_POSYANDU_UNIT TO RETURN EVENTS, OPEN HOURS & GMAPS SYNC
-- ----------------------------------------------------------------------------
CREATE OR REPLACE FUNCTION public.get_my_posyandu_unit()
RETURNS jsonb
LANGUAGE plpgsql
SECURITY DEFINER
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

GRANT EXECUTE ON FUNCTION public.get_my_posyandu_unit() TO authenticated, anon;
