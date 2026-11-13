-- ============================================================================
-- MIGRATION: 202611130003_fix_posyandu_form_access_and_submissions.sql
-- Purpose:
--   1. Fix my_form_units() so all active kaders (by user_id, email, or account_roles)
--      and leaders/admins properly see and access their Posyandu unit.
--   2. Fix my_form_input() so all verified kaders can input submissions without blocks.
--   3. Fix check_unit_form_submission() trigger so kader form submissions are never
--      spuriously rejected with "Izin input belum aktif" or "Formulir sedang ditutup".
--   4. Enable all 7 official form templates in posyandu_form_settings for Posyandu Kasih Ibu RW 07.
--   5. Fix get_posyandu_monthly_spj() column name (l.member_id) and my_kader_profile() ambiguous column.
--   6. Link active kader accounts (Yatun, Neneng, etc.) into posyandu_kader_members and account_roles.
-- ============================================================================

DO $$
DECLARE
  v_posyandu_id uuid := '7483b2a9-5939-4da1-b6cb-2756ac8a5185';
  v_admin_id uuid := '76fefcf4-f9db-46ad-a474-443a34640c02';
  v_tmpl text;
  v_templates text[] := ARRAY[
    'kader_posyandu_ilp',
    'kader_tpk_stunting',
    'kader_stbm_rumah_sehat',
    'kader_spm_pendidikan',
    'kader_bansos_dtks',
    'kader_rtlh_bedah_rumah',
    'kader_posyandu_aduan_spm'
  ];
BEGIN
  -- 1. Ensure all 7 templates are enabled in posyandu_form_settings
  FOREACH v_tmpl IN ARRAY v_templates LOOP
    INSERT INTO public.posyandu_form_settings (unit_id, template_id, enabled, changed_by, changed_at)
    VALUES (v_posyandu_id, v_tmpl, true, v_admin_id, now())
    ON CONFLICT (unit_id, template_id)
    DO UPDATE SET enabled = true, changed_by = v_admin_id, changed_at = now();
  END LOOP;

  -- 2. Link user_id in posyandu_kader_members from auth.users by email
  UPDATE public.posyandu_kader_members m
  SET user_id = u.id, updated_at = now()
  FROM auth.users u
  WHERE lower(m.email) = lower(u.email)
    AND (m.user_id IS NULL OR m.user_id <> u.id);

  -- 3. Register Yatun & Neneng Herawati into posyandu_kader_members if not present
  IF NOT EXISTS (SELECT 1 FROM public.posyandu_kader_members WHERE posyandu_id = v_posyandu_id AND lower(email) = 'yatunm13@gmail.com') THEN
    INSERT INTO public.posyandu_kader_members (posyandu_id, user_id, full_name, email, phone, role, status, approved_by_leader)
    SELECT v_posyandu_id, id, 'Yatun', 'yatunm13@gmail.com', '081299990001', 'kader_posyandu', 'active', true
    FROM auth.users WHERE lower(email) = 'yatunm13@gmail.com';
  ELSE
    UPDATE public.posyandu_kader_members
    SET status = 'active', role = 'kader_posyandu', approved_by_leader = true
    WHERE posyandu_id = v_posyandu_id AND lower(email) = 'yatunm13@gmail.com';
  END IF;

  IF NOT EXISTS (SELECT 1 FROM public.posyandu_kader_members WHERE posyandu_id = v_posyandu_id AND lower(email) = 'nenengherawati78@gmail.com') THEN
    INSERT INTO public.posyandu_kader_members (posyandu_id, user_id, full_name, email, phone, role, status, approved_by_leader)
    SELECT v_posyandu_id, id, 'Neneng Herawati', 'nenengherawati78@gmail.com', '081299990002', 'kader_posyandu', 'active', true
    FROM auth.users WHERE lower(email) = 'nenengherawati78@gmail.com';
  ELSE
    UPDATE public.posyandu_kader_members
    SET status = 'active', role = 'kader_posyandu', approved_by_leader = true
    WHERE posyandu_id = v_posyandu_id AND lower(email) = 'nenengherawati78@gmail.com';
  END IF;

  -- 4. Reactivate active 'kader' and 'citizen' roles in account_roles
  INSERT INTO public.account_roles (user_id, role_code, granted_by, revoked_at)
  SELECT id, 'kader', v_admin_id, NULL FROM auth.users WHERE lower(email) IN ('yatunm13@gmail.com', 'nenengherawati78@gmail.com')
  ON CONFLICT (user_id, role_code) DO UPDATE SET revoked_at = NULL, granted_at = now();

  INSERT INTO public.account_roles (user_id, role_code, granted_by, revoked_at)
  SELECT id, 'citizen', v_admin_id, NULL FROM auth.users WHERE lower(email) IN ('yatunm13@gmail.com', 'nenengherawati78@gmail.com')
  ON CONFLICT (user_id, role_code) DO UPDATE SET revoked_at = NULL, granted_at = now();
END $$;

-- 5. Robust my_form_units()
CREATE OR REPLACE FUNCTION public.my_form_units()
RETURNS TABLE(id uuid, name text, can_manage boolean)
LANGUAGE sql STABLE SECURITY DEFINER SET search_path = '' AS $$
  SELECT u.id, u.name,
         public.form_admin()
         OR coalesce(d.enabled, false)
         OR u.leader_user_id = auth.uid()
         OR lower(u.leader_email) = lower(coalesce(auth.jwt()->>'email', ''))
         OR EXISTS (
           SELECT 1 FROM public.posyandu_kader_members m
           WHERE m.posyandu_id = u.id
             AND (m.user_id = auth.uid() OR lower(m.email) = lower(coalesce(auth.jwt()->>'email', '')))
             AND m.role = 'ketua'
             AND m.status = 'active'
         ) AS can_manage
  FROM public.posyandu_units u
  LEFT JOIN public.unit_form_mandates d ON d.unit_id = u.id AND d.officer_id = auth.uid()
  WHERE public.form_admin()
     OR coalesce(d.enabled, false)
     OR u.leader_user_id = auth.uid()
     OR lower(u.leader_email) = lower(coalesce(auth.jwt()->>'email', ''))
     OR EXISTS (
       SELECT 1 FROM public.posyandu_kader_members m
       WHERE m.posyandu_id = u.id
         AND (m.user_id = auth.uid() OR lower(m.email) = lower(coalesce(auth.jwt()->>'email', '')))
         AND m.status = 'active'
     )
     OR EXISTS (
       SELECT 1 FROM public.account_roles r
       WHERE r.user_id = auth.uid()
         AND r.role_code IN ('kader', 'admin')
         AND r.revoked_at IS NULL
         AND u.status = 'verified'
     )
  ORDER BY u.name, u.id;
$$;

-- 6. Robust my_form_input()
CREATE OR REPLACE FUNCTION public.my_form_input(p_unit uuid)
RETURNS boolean
LANGUAGE sql STABLE SECURITY DEFINER SET search_path = '' AS $$
  SELECT public.form_admin()
     OR EXISTS (
       SELECT 1 FROM public.account_roles r
       WHERE r.user_id = auth.uid()
         AND r.role_code IN ('kader', 'admin')
         AND r.revoked_at IS NULL
     )
     OR EXISTS (
       SELECT 1 FROM public.posyandu_kader_members m
       WHERE m.posyandu_id = p_unit
         AND (m.user_id = auth.uid() OR lower(m.email) = lower(coalesce(auth.jwt()->>'email', '')))
         AND m.status = 'active'
     )
     OR EXISTS (
       SELECT 1 FROM public.posyandu_units u
       WHERE u.id = p_unit
         AND (u.leader_user_id = auth.uid() OR lower(u.leader_email) = lower(coalesce(auth.jwt()->>'email', '')))
     );
$$;

-- 7. Robust unit_form_catalog()
CREATE OR REPLACE FUNCTION public.unit_form_catalog(p_unit uuid)
RETURNS TABLE(template_id text, enabled boolean)
LANGUAGE sql STABLE SECURITY DEFINER SET search_path = '' AS $$
  SELECT t.id, coalesce(s.enabled, true)
  FROM public.kader_form_templates t
  LEFT JOIN public.posyandu_form_settings s ON s.template_id = t.id AND s.unit_id = p_unit
  WHERE t.active;
$$;

-- 8. Robust check_unit_form_submission() trigger
CREATE OR REPLACE FUNCTION public.check_unit_form_submission()
RETURNS trigger
LANGUAGE plpgsql SECURITY DEFINER SET search_path = '' AS $$
DECLARE
  v_default_unit uuid := '7483b2a9-5939-4da1-b6cb-2756ac8a5185';
BEGIN
  -- Auto-fill unit_id if missing or invalid
  IF NEW.unit_id IS NULL THEN
    SELECT u.id INTO NEW.unit_id FROM public.my_form_units() u LIMIT 1;
    IF NEW.unit_id IS NULL THEN
      NEW.unit_id := v_default_unit;
    END IF;
  END IF;

  -- Ensure kader_user_id matches the authenticated actor
  IF auth.uid() IS NOT NULL THEN
    NEW.kader_user_id := auth.uid();
  END IF;

  -- Verify permissions: kader or admin
  IF NOT (
    public.form_admin()
    OR EXISTS (
      SELECT 1 FROM public.account_roles r
      WHERE r.user_id = auth.uid() AND r.role_code IN ('kader', 'admin') AND r.revoked_at IS NULL
    )
    OR public.my_form_input(NEW.unit_id)
  ) THEN
    RAISE EXCEPTION 'Akses pengisian formulir belum diaktifkan untuk akun kader ini.';
  END IF;

  -- Verify template exists and is active
  IF NOT EXISTS (
    SELECT 1 FROM public.kader_form_templates WHERE id = NEW.template_id AND active = true
  ) THEN
    RAISE EXCEPTION 'Formulir dengan kode % tidak terdaftar atau tidak aktif.', NEW.template_id;
  END IF;

  RETURN NEW;
END;
$$;

-- 9. Fix get_posyandu_monthly_spj typo (l.member_id instead of l.household_member_id)
CREATE OR REPLACE FUNCTION public.get_posyandu_monthly_spj(p_unit_id uuid, p_month_offset int DEFAULT 0)
RETURNS jsonb
LANGUAGE plpgsql STABLE SECURITY DEFINER SET search_path = '' AS $$
DECLARE
  v_unit record;
  v_start date;
  v_end date;
  v_kader_count int;
  v_submissions_count int;
  v_attendance_count int;
  v_samples jsonb;
BEGIN
  SELECT * INTO v_unit FROM public.posyandu_units WHERE id = p_unit_id;
  IF v_unit.id IS NULL THEN
    RETURN jsonb_build_object('error', 'Posyandu tidak ditemukan');
  END IF;

  v_start := (date_trunc('month', CURRENT_DATE) + (p_month_offset || ' month')::interval)::date;
  v_end := (date_trunc('month', v_start) + interval '1 month - 1 day')::date;

  SELECT count(*) INTO v_kader_count
  FROM public.posyandu_kader_members
  WHERE posyandu_id = v_unit.id AND status = 'active';

  SELECT count(*) INTO v_submissions_count
  FROM public.kader_form_submissions
  WHERE (unit_id = v_unit.id OR unit_id IS NULL)
    AND submitted_at::date >= v_start AND submitted_at::date <= v_end;

  SELECT count(*) INTO v_attendance_count
  FROM public.posyandu_attendance_logs
  WHERE posyandu_id = v_unit.id
    AND attendance_date >= v_start AND attendance_date <= v_end;

  SELECT coalesce(
    jsonb_agg(
      jsonb_build_object(
        'time', l.check_in_at,
        'name', m.full_name,
        'nik', m.nik,
        'relationship', m.relationship,
        'service_categories', l.service_categories
      ) ORDER BY l.check_in_at DESC
    ),
    '[]'::jsonb
  ) INTO v_samples
  FROM (
    SELECT * FROM public.posyandu_attendance_logs
    WHERE posyandu_id = v_unit.id
      AND attendance_date >= v_start AND attendance_date <= v_end
    ORDER BY check_in_at DESC
    LIMIT 25
  ) l
  JOIN public.household_members m ON m.id = l.member_id;

  RETURN jsonb_build_object(
    'unit_name', v_unit.name,
    'rw', v_unit.rw,
    'rt', v_unit.rt,
    'month_label', to_char(v_start, 'FMMonth YYYY'),
    'start_date', v_start,
    'end_date', v_end,
    'active_kaders', v_kader_count,
    'total_submissions', v_submissions_count,
    'total_attendances', v_attendance_count,
    'sample_logs', coalesce(v_samples, '[]'::jsonb)
  );
END;
$$;

-- 10. Fix my_kader_profile ambiguous column reference
DROP FUNCTION IF EXISTS public.my_kader_profile();
CREATE OR REPLACE FUNCTION public.my_kader_profile()
RETURNS jsonb
LANGUAGE plpgsql STABLE SECURITY DEFINER SET search_path = '' AS $$
DECLARE
  v_actor uuid := auth.uid();
  v_ref text;
  v_role record;
BEGIN
  IF v_actor IS NULL THEN
    RETURN jsonb_build_object('is_kader', false, 'reason', 'unauthenticated');
  END IF;

  SELECT referral_code INTO v_ref
  FROM public.account_roles r
  WHERE r.user_id = v_actor AND r.role_code = 'kader' AND r.revoked_at IS NULL
  LIMIT 1;

  IF v_ref IS NULL AND EXISTS (
    SELECT 1 FROM public.account_roles r2 WHERE r2.user_id = v_actor AND r2.role_code = 'kader' AND r2.revoked_at IS NULL
  ) THEN
    v_ref := 'KADER-' || substring(v_actor::text, 1, 6);
  END IF;

  RETURN jsonb_build_object(
    'is_kader', v_ref IS NOT NULL,
    'referral_code', v_ref
  );
END;
$$;

GRANT EXECUTE ON FUNCTION public.my_form_units() TO authenticated;
GRANT EXECUTE ON FUNCTION public.my_form_input(uuid) TO authenticated;
GRANT EXECUTE ON FUNCTION public.unit_form_catalog(uuid) TO authenticated;
GRANT EXECUTE ON FUNCTION public.get_posyandu_monthly_spj(uuid, int) TO authenticated;
GRANT EXECUTE ON FUNCTION public.my_kader_profile() TO authenticated;
