CREATE OR REPLACE FUNCTION public.save_household_member(p_member_id uuid DEFAULT NULL::uuid, p_household_id uuid DEFAULT NULL::uuid, p_nik text DEFAULT NULL::text, p_full_name text DEFAULT NULL::text, p_relationship text DEFAULT null, p_gender text DEFAULT null, p_birth_place text DEFAULT NULL::text, p_birth_date date DEFAULT null, p_blood_type text DEFAULT 'tidak_tahu'::text, p_bpjs_number text DEFAULT NULL::text, p_is_pregnant boolean DEFAULT false, p_is_disability boolean DEFAULT false)
 RETURNS jsonb
 LANGUAGE plpgsql
 SECURITY DEFINER
 SET search_path TO 'public'
AS $function$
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

  if not exists(select from public.households where id=v_hh_id and primary_owner_user_id=v_uid) then
    raise exception 'Hanya kepala keluarga dapat mengubah anggota' using errcode='42501';
  end if;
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

  if v_member.id is null then raise exception 'Anggota tidak ditemukan'; end if;
  RETURN jsonb_build_object(
    'success', true,
    'member_id', v_member.id,
    'full_name', v_member.full_name,
    'qr_token', v_member.qr_token
  );
END;
$function$;
CREATE OR REPLACE FUNCTION public.get_citizen_posyandu_feed()
 RETURNS jsonb
 LANGUAGE plpgsql
 SECURITY DEFINER
 SET search_path TO 'public'
AS $function$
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
      'open_days', p.open_days,
      'open_time', p.open_time,
      'close_time', p.close_time,
      'is_open_now', coalesce(p.is_open_now, false),
      'latitude', p.latitude,
      'longitude', p.longitude,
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
    WHERE not exists(select from public.posyandu_events cancelled where cancelled.id=n.event_id and cancelled.status='cancelled') and m.user_id = v_uid AND m.status = 'active';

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
    WHERE m.user_id = v_uid AND m.status = 'active' AND e.status <> 'cancelled' AND e.event_date >= CURRENT_DATE;
  END IF;

  RETURN jsonb_build_object(
    'units', v_units,
    'subscribed_posyandu_ids', v_memberships,
    'notifications', v_notifications,
    'upcoming_events', v_events,
    'is_citizen_verified', v_verified_case
  );
END;
$function$;
alter table public.posyandu_kader_members alter is_trained drop default;
-- Withdraw only the original seed offers without claims or stock movements.
update public.programs p set status='paused' where (id,title) in (
 ('00000000-0000-0000-0000-000000000001','Paket Kebutuhan Pokok Keluarga'),
 ('00000000-0000-0000-0000-000000000002','Voucher Operasional & Kuota Data Kader Posyandu'))
 and status='published' and reserved_quota=0 and fulfilled_quota=0 and not exists(select from public.claims c where c.program_id=p.id)
 and not exists(select from public.program_stock_movements m where m.program_id=p.id);
update public.posyandu_events e set status='cancelled' where id='00000000-0000-0000-0000-000000000101'
 and title='Pelayanan Posyandu Siklus Hidup (ILP) & Pembagian PMT' and status='scheduled' and created_by is null
 and not exists(select from public.kader_form_submissions s where s.event_id=e.id);
