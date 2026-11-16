-- ============================================================================
-- MIGRATION: 20261116094500_seed_russell_ketua_posyandu_rw07_data.sql
-- Purpose:
--   1. Set russtan996@gmail.com (Russell) as Ketua Posyandu Kasih Ibu RW 07
--      with full leader privileges and active status.
--   2. Remove the restrictive aal2 filter from list_kader_tasks() and
--      list_registrations() so password-authenticated sessions load tasks.
--   3. Populate rich, realistic Posyandu Kasih Ibu RW 07 data for the live demo:
--      - Active Kader roster (Ketua, Sekretaris, Bendahara, Kader Posyandu, Jumantik)
--      - Active Posyandu events (status = 'scheduled')
--      - Multiple RW 07 households & balita for Meja Timbang
--      - Completed & active Kader tasks (5 completed, 2 assigned)
--      - Completed Kader form submissions & Posyandu attendance logs for SPJ
-- ============================================================================

-- 1. Fix list_kader_tasks() so kader/admin sessions without MFA aal2 can view tasks
CREATE OR REPLACE FUNCTION public.list_kader_tasks()
RETURNS TABLE(
  id uuid,
  registration_id uuid,
  kader_user_id uuid,
  kind text,
  due_on date,
  status text,
  full_name text,
  person_type text,
  guardian_name text,
  contact_phone text,
  visit_address text,
  area_code text,
  outcome text,
  followup text,
  note text
)
LANGUAGE sql
STABLE SECURITY DEFINER
SET search_path TO ''
AS $function$
  with me as (
    select exists(select 1 from public.account_roles ar
      where ar.user_id=auth.uid() and ar.role_code='admin' and ar.revoked_at is null) as is_admin,
    exists(select 1 from public.account_roles ar
      where ar.user_id=auth.uid() and ar.role_code='kader' and ar.revoked_at is null) as is_kader
  )
  select
    t.id,
    t.registration_id,
    t.kader_user_id,
    t.kind,
    t.due_on,
    t.status,
    r.full_name,
    r.person_type,
    r.guardian_name,
    r.contact_phone,
    r.visit_address,
    r.area_code,
    f.outcome,
    f.followup,
    f.note
  from public.kader_tasks t
  join public.registration_cases r on r.id=t.registration_id
  left join public.field_reports f on f.task_id=t.id
  cross join me
  where auth.uid() is not null
    and (me.is_admin or (me.is_kader and t.kader_user_id=auth.uid()))
  order by (t.status = 'assigned') desc, t.due_on desc, t.assigned_at desc;
$function$;

-- 2. Fix list_registrations() so admin/kader sessions can view registrations cleanly
CREATE OR REPLACE FUNCTION public.list_registrations()
RETURNS SETOF public.registration_cases
LANGUAGE sql
STABLE SECURITY DEFINER
SET search_path TO ''
AS $function$
  select r.* from public.registration_cases r
  where (select auth.uid()) is not null and
    (r.owner_user_id = (select auth.uid()) or exists (
      select 1 from public.account_roles ar where ar.user_id = (select auth.uid())
        and ar.role_code in ('admin', 'kader') and ar.revoked_at is null
    ))
  order by r.created_at desc;
$function$;

-- 3. Set Russell (russtan996@gmail.com) as Ketua Posyandu Kasih Ibu RW 07 & seed RW 07 data
DO $$
DECLARE
  v_posyandu_id uuid := '7483b2a9-5939-4da1-b6cb-2756ac8a5185';
  v_russell_id uuid := '76fefcf4-f9db-46ad-a474-443a34640c02';
  v_hh1 uuid := 'aa111111-1111-1111-1111-111111111111';
  v_hh2 uuid := '69db3b7b-3d45-46d5-9383-d1980108139f';
  v_hh3 uuid := 'aa333333-3333-3333-3333-333333333333';
  v_hh4 uuid := 'aa444444-4444-4444-4444-444444444444';
  v_event_id uuid := '00000000-0000-0000-0000-000000000101';
  v_event2_id uuid := '00000000-0000-0000-0000-000000000102';
BEGIN
  PERFORM set_config('request.jwt.claim.sub', v_russell_id::text, true);
  PERFORM set_config('request.jwt.claims', json_build_object('sub', v_russell_id::text, 'email', 'russtan996@gmail.com', 'role', 'authenticated')::text, true);
  -- Ensure Russell has citizen, kader, and admin roles active
  INSERT INTO public.account_roles (user_id, role_code, granted_by, revoked_at)
  VALUES
    (v_russell_id, 'citizen', v_russell_id, NULL),
    (v_russell_id, 'kader', v_russell_id, NULL),
    (v_russell_id, 'admin', v_russell_id, NULL)
  ON CONFLICT (user_id, role_code)
  DO UPDATE SET revoked_at = NULL;

  -- Make Russell primary Ketua of Posyandu Kasih Ibu RW 07
  UPDATE public.posyandu_units
  SET leader_user_id = v_russell_id,
      leader_name = 'Russell (Ketua Posyandu RW 07)',
      leader_email = 'russtan996@gmail.com',
      leader_phone = '089958485184',
      status = 'verified',
      is_open_now = true,
      operational_schedule = 'Selasa Minggu Ke-2 & Ke-4 (08:00 - 11:30 WIB)',
      target_sasaran = '{"bumil": 14, "balita": 58, "lansia": 42}'::jsonb,
      updated_at = now()
  WHERE id = v_posyandu_id;

  -- Ensure Russell & RW 07 Kader roster are active
  UPDATE public.posyandu_kader_members
  SET role = 'ketua',
      full_name = 'Russell (Ketua Posyandu)',
      status = 'active',
      approved_by_leader = true,
      is_trained = true,
      sk_number = 'SK-LPM/RW07/2026/001',
      updated_at = now()
  WHERE posyandu_id = v_posyandu_id
    AND (user_id = v_russell_id OR lower(email) = 'russtan996@gmail.com');

  UPDATE public.posyandu_kader_members
  SET status = 'active',
      approved_by_leader = true,
      updated_at = now()
  WHERE posyandu_id = v_posyandu_id
    AND id IN (
      '11b0b277-3f30-44fe-8aea-99eba1a008f1',
      '1ac48f09-dfa8-464b-95b7-4577d26788ae',
      '77222e11-2461-4a2f-a581-3a62735bc4f6',
      'b697f5e3-cc8b-4004-9b25-cc7af33d496e',
      '5a665ec4-422e-49e5-9b5a-f247be8a94ec'
    );

  -- Activate RW 07 Posyandu Events
  UPDATE public.posyandu_events
  SET status = 'scheduled',
      event_date = CURRENT_DATE + 2,
      title = 'Pelayanan Posyandu Siklus Hidup (ILP) & Penimbangan Balita RW 07',
      description = 'Penimbangan balita, KMS, audit gizi & PMT, pemeriksaan ibu hamil, serta cek tensi lansia.',
      location_note = 'Balai Warga RW 07 Komplek Poris Indah, Cipondoh Indah'
  WHERE id = v_event_id;

  INSERT INTO public.posyandu_events (
    id, posyandu_id, title, description, event_type, event_date, start_time, end_time, location_note, linked_template_id, status, created_by
  ) VALUES (
    v_event2_id,
    v_posyandu_id,
    'Kelas Ibu Balita & Pembagian PMT Gizi Sehat RW 07',
    'Edukasi menu MPASI bergizi lokal, higienitas dapur rumah tangga, dan distribusi paket tambahan gizi.',
    'pelayanan_rutin',
    CURRENT_DATE + 9,
    '08:30',
    '11:00',
    'Posyandu Kasih Ibu RT 08 / RW 07 Cipondoh Indah',
    'kader_tpk_stunting',
    'scheduled',
    v_russell_id
  )
  ON CONFLICT (id) DO UPDATE SET
    status = 'scheduled',
    event_date = CURRENT_DATE + 9;

  -- Add 2 more RW 07 Households & Balita so Meja Timbang & RW 07 stats are well populated
  INSERT INTO public.households (
    id, kk_number, household_code, head_name, head_nik, address_street, rt, rw, subdistrict, district, city, postal_code, house_landmark, contact_phone, posyandu_id, status, verified_by_kader_id, verified_at
  ) VALUES
    (v_hh3, '************0007', 'HOUSE-RW07-03', 'Bapak Hendra Wijaya', '************0007', 'Jl. Durian Raya Blok D No. 4 RT 08 RW 07', '08', '07', 'Cipondoh Indah', 'Cipondoh', 'Kota Tangerang', '15148', 'Samping Pos Kamling RT 08', '081288776655', v_posyandu_id, 'verified_by_kader', v_russell_id, now()),
    (v_hh4, '************0008', 'HOUSE-RW07-04', 'Bapak Dedi Kurniawan', '************0008', 'Jl. Durian Raya Blok B No. 9 RT 07 RW 07', '07', '07', 'Cipondoh Indah', 'Cipondoh', 'Kota Tangerang', '15148', 'Rumah cat krem pagar hitam', '081377665544', v_posyandu_id, 'verified_by_kader', v_russell_id, now())
  ON CONFLICT (id) DO NOTHING;

  INSERT INTO public.household_members (
    id, household_id, nik, full_name, relationship, gender, birth_place, birth_date, blood_type, bpjs_number, qr_token, claim_token
  ) VALUES
    ('bb444444-4444-4444-4444-444444444441', v_hh3, '************0011', 'Aisyah Putri Wijaya', 'anak', 'P', 'Kota Tangerang', '2023-09-14', 'A', '0001882992011', 'DARABARU-WARGA-AISYAH-07', 'DB-AISYAH07'),
    ('bb444444-4444-4444-4444-444444444442', v_hh3, '************0012', 'Rafa Alfarizi Wijaya', 'anak', 'L', 'Kota Tangerang', '2025-01-20', 'O', '0001882992012', 'DARABARU-WARGA-RAFA-07', 'DB-RAFA07'),
    ('bb444444-4444-4444-4444-444444444443', v_hh4, '************0013', 'Nabila Azzahra Kurniawan', 'anak', 'P', 'Kota Tangerang', '2024-03-08', 'B', '0001882992013', 'DARABARU-WARGA-NABILA-07', 'DB-NABILA07')
  ON CONFLICT (id) DO NOTHING;

  -- Ensure citizen_posyandu_memberships has active subscribers for RW 07
  INSERT INTO public.citizen_posyandu_memberships (
    id, user_id, posyandu_id, household_id, notify_events, notify_schedule, status
  ) VALUES
    ('cc111111-1111-1111-1111-111111111111', v_russell_id, v_posyandu_id, v_hh2, true, true, 'active')
  ON CONFLICT (id) DO NOTHING;

  -- Seed 5 completed registration cases & kader_tasks for Russell in RW 07 so KPI is 5/5 (100%) + 2 active tasks
  INSERT INTO public.registration_cases (
    id, owner_user_id, full_name, person_type, guardian_name, contact_phone, visit_address, area_code, status, notice_version, notice_accepted_at, identity_confirmed_at, identity_confirmed_by
  ) VALUES
    ('337331a9-39db-4a06-b93b-552de65dc101', v_russell_id, 'Aisyah Putri Wijaya (Balita RW 07)', 'child', 'Ibu Rina Wijaya', '+6281288776655', 'Jl. Durian Raya Blok D No. 4 RT 08/RW 07, Cipondoh Indah', 'cipondoh-indah', 'verified', '2026-11-11-v2', now() - interval '5 days', now() - interval '4 days', v_russell_id),
    ('337331a9-39db-4a06-b93b-552de65dc102', v_russell_id, 'Nabila Azzahra Kurniawan (Balita RW 07)', 'child', 'Ibu Siti Kurniawan', '+6281377665544', 'Jl. Durian Raya Blok B No. 9 RT 07/RW 07, Cipondoh Indah', 'cipondoh-indah', 'verified', '2026-11-11-v2', now() - interval '4 days', now() - interval '3 days', v_russell_id),
    ('337331a9-39db-4a06-b93b-552de65dc103', v_russell_id, 'Rafa Alfarizi Wijaya (Balita RW 07)', 'child', 'Bpk. Hendra Wijaya', '+6281298761122', 'Jl. Durian Raya Blok A No. 2 RT 08/RW 07, Cipondoh Indah', 'cipondoh-indah', 'verified', '2026-11-11-v2', now() - interval '3 days', now() - interval '2 days', v_russell_id),
    ('337331a9-39db-4a06-b93b-552de65dc104', v_russell_id, 'Bagas Pratama Supriyadi (Balita RW 07)', 'child', 'Ibu Dewi Sartika', '+6281298763344', 'Jl. Durian Raya Blok C No. 18 RT 08/RW 07, Cipondoh Indah', 'cipondoh-indah', 'verified', '2026-11-11-v2', now() - interval '2 days', now() - interval '1 day', v_russell_id),
    ('337331a9-39db-4a06-b93b-552de65dc105', v_russell_id, 'Zahra Khairunnisa (Balita RW 07)', 'child', 'Bpk. Ahmad Supriyadi', '+6281298765432', 'Jl. Durian Raya Blok C No. 12 RT 08/RW 07, Cipondoh Indah', 'cipondoh-indah', 'verified', '2026-11-11-v2', now() - interval '2 days', now() - interval '1 day', v_russell_id)
  ON CONFLICT (id) DO NOTHING;

  INSERT INTO public.kader_tasks (
    id, registration_id, kader_user_id, assigned_by, kind, due_on, status, assigned_at, completed_at
  ) VALUES
    ('2b765f9c-976e-4ac5-a08f-f4f0f1504101', '337331a9-39db-4a06-b93b-552de65dc101', v_russell_id, v_russell_id, 'growth_followup', CURRENT_DATE - 3, 'completed', now() - interval '4 days', now() - interval '3 days'),
    ('2b765f9c-976e-4ac5-a08f-f4f0f1504102', '337331a9-39db-4a06-b93b-552de65dc102', v_russell_id, v_russell_id, 'growth_followup', CURRENT_DATE - 2, 'completed', now() - interval '3 days', now() - interval '2 days'),
    ('2b765f9c-976e-4ac5-a08f-f4f0f1504103', '337331a9-39db-4a06-b93b-552de65dc103', v_russell_id, v_russell_id, 'visit', CURRENT_DATE - 2, 'completed', now() - interval '3 days', now() - interval '2 days'),
    ('2b765f9c-976e-4ac5-a08f-f4f0f1504104', '337331a9-39db-4a06-b93b-552de65dc104', v_russell_id, v_russell_id, 'visit', CURRENT_DATE - 1, 'completed', now() - interval '2 days', now() - interval '1 day'),
    ('2b765f9c-976e-4ac5-a08f-f4f0f1504105', '337331a9-39db-4a06-b93b-552de65dc105', v_russell_id, v_russell_id, 'visit', CURRENT_DATE - 1, 'completed', now() - interval '2 days', now() - interval '1 day')
  ON CONFLICT (id) DO NOTHING;

  -- Update existing 2 assigned tasks to have RW 07 addresses and current due dates
  UPDATE public.registration_cases
  SET visit_address = 'Jl. Durian Raya Blok C No. 14 RT 08/RW 07, Cipondoh Indah'
  WHERE id = '2135b8c2-3d0f-4af0-8d4a-2bc3600768e0';

  UPDATE public.registration_cases
  SET visit_address = 'Jl. Durian Raya Blok D No. 7 RT 08/RW 07, Cipondoh Indah'
  WHERE id = '337331a9-39db-4a06-b93b-552de65dc167';

  UPDATE public.kader_tasks
  SET due_on = CURRENT_DATE + 1
  WHERE id IN ('8d6baee3-8766-4b24-a2c7-60c6de5ea4da', '2b765f9c-976e-4ac5-a08f-f4f0f1504744');

  -- Seed completed Kader Form Submissions for Posyandu Kasih Ibu RW 07
  INSERT INTO public.kader_form_submissions (
    id, task_id, registration_case_id, template_id, kader_user_id, unit_id, event_id, responses, summary_text, followup_needed, followup_note, submitted_at, latitude, longitude, gps_accuracy
  ) VALUES
    (
      'dd111111-1111-1111-1111-111111111101',
      '2b765f9c-976e-4ac5-a08f-f4f0f1504101',
      '337331a9-39db-4a06-b93b-552de65dc101',
      'kader_posyandu_ilp',
      v_russell_id,
      v_posyandu_id,
      v_event_id,
      '{"nama_sasaran": "Muhammad Rayyan Al-Fatih", "kelompok_sasaran": "Balita (0-5 Tahun)", "berat_badan_kg": "11.8", "tinggi_badan_cm": "87.5", "lingkar_lengan_cm": "15.2", "status_kms": "Naik (N) - Gizi Baik", "menu_makan_harian": "Nasi Tim Hati Ayam, Bayam & Kaldu", "tempat_masak": "Dapur Rumah Tangga Sendiri", "juru_masak": "Ibu Kandung", "proses_masak": "Direbus dan dihaluskan segar pagi hari", "pemberian_pmt": "Ya - Paket PMT Telur & Susu"}'::jsonb,
      'Penimbangan Balita Muhammad Rayyan Al-Fatih (RW 07): BB 11.8 kg, TB 87.5 cm (KMS Normal/Naik). Asupan MPASI: Nasi Tim Hati Ayam dimasak Ibu Kandung di dapur rumah.',
      false,
      'Pertumbuhan balita optimal sesuai grafik KMS.',
      now() - interval '3 days',
      -6.185265,
      106.678120,
      4.5
    ),
    (
      'dd111111-1111-1111-1111-111111111102',
      '2b765f9c-976e-4ac5-a08f-f4f0f1504102',
      '337331a9-39db-4a06-b93b-552de65dc102',
      'kader_tpk_stunting',
      v_russell_id,
      v_posyandu_id,
      v_event_id,
      '{"nama_balita": "Nabila Azzahra Kurniawan", "berat_badan_kg": "10.4", "tinggi_badan_cm": "83.0", "menu_mpasi": "Bubur Ikan Kembung & Wortel", "juru_masak": "Ibu Kandung", "sanitasi_dapur": "Bersih, Air PAM Terlindung", "intervensi_pmt": "Diberikan PMT Protein Hewani 14 Hari"}'::jsonb,
      'Audit Gizi & TPK Balita Nabila Azzahra (RT 07/RW 07): BB 10.4 kg, TB 83.0 cm. Menu ikan kembung & sayur dimasak sendiri di rumah.',
      true,
      'Pemantauan rutin timbang bulan depan di Posyandu Kasih Ibu RW 07.',
      now() - interval '2 days',
      -6.185310,
      106.678210,
      5.0
    ),
    (
      'dd111111-1111-1111-1111-111111111103',
      '2b765f9c-976e-4ac5-a08f-f4f0f1504104',
      '337331a9-39db-4a06-b93b-552de65dc104',
      'kader_posyandu_ilp',
      v_russell_id,
      v_posyandu_id,
      v_event_id,
      '{"nama_sasaran": "Ibu Dewi Sartika", "kelompok_sasaran": "Ibu Hamil", "usia_kehamilan_minggu": "24", "tensi_darah": "115/75 mmHg", "lila_cm": "25.5", "tablet_tambah_darah": "Sudah Diberikan 30 Tablet"}'::jsonb,
      'Pemeriksaan Ibu Hamil Dewi Sartika (RT 08/RW 07): Tensi 115/75 mmHg, LiLA 25.5 cm (Normal), distribusi TTD & PMT Ibu Hamil.',
      false,
      'Kondisi kehamilan sehat.',
      now() - interval '1 day',
      -6.185190,
      106.678050,
      4.2
    ),
    (
      'dd111111-1111-1111-1111-111111111104',
      '2b765f9c-976e-4ac5-a08f-f4f0f1504105',
      '337331a9-39db-4a06-b93b-552de65dc105',
      'kader_bansos_dtks',
      v_russell_id,
      v_posyandu_id,
      NULL,
      '{"nama_kk": "Bapak Ahmad Supriyadi", "alamat_rt_rw": "RT 08 / RW 07 Cipondoh Indah", "status_rumah": "Layak Huni", "rekomendasi": "Terverifikasi Warga Aktif RW 07"}'::jsonb,
      'Verifikasi KK & Domisili Warga RW 07: Bapak Ahmad Supriyadi (Jl. Durian Raya Blok C No. 12 RT 08/RW 07).',
      false,
      'Data KK sinkron dengan Posyandu Kasih Ibu RW 07.',
      now() - interval '12 hours',
      -6.185220,
      106.678180,
      4.8
    )
  ON CONFLICT (id) DO NOTHING;

  -- Seed Posyandu Attendance Logs for RW 07
  INSERT INTO public.posyandu_attendance_logs (
    id, posyandu_id, member_id, household_id, scanned_by_kader_id, attendance_date, check_in_at, service_categories, notes, event_id
  ) VALUES
    ('ee111111-1111-1111-1111-111111111101', v_posyandu_id, 'bb333333-3333-3333-3333-333333333333', v_hh1, v_russell_id, CURRENT_DATE - 3, now() - interval '3 days', '["timbang_balita", "pmt_gizi"]'::jsonb, 'Hadir penimbangan rutin & ambil PMT', v_event_id),
    ('ee111111-1111-1111-1111-111111111102', v_posyandu_id, '5d7078c1-da0e-4761-82ad-e697534b673d', v_hh2, v_russell_id, CURRENT_DATE - 2, now() - interval '2 days', '["timbang_balita", "imunisasi"]'::jsonb, 'KMS Normal Naik', v_event_id),
    ('ee111111-1111-1111-1111-111111111103', v_posyandu_id, 'bb444444-4444-4444-4444-444444444441', v_hh3, v_russell_id, CURRENT_DATE - 1, now() - interval '1 day', '["timbang_balita", "pmt_gizi"]'::jsonb, 'Penimbangan & Vitamin A', v_event_id),
    ('ee111111-1111-1111-1111-111111111104', v_posyandu_id, 'bb444444-4444-4444-4444-444444444443', v_hh4, v_russell_id, CURRENT_DATE - 1, now() - interval '1 day', '["timbang_balita", "konseling_gizi"]'::jsonb, 'Edukasi gizi dapur keluarga', v_event_id)
  ON CONFLICT (id) DO NOTHING;
END $$;
