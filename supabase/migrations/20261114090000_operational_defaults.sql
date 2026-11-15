alter table public.posyandu_events alter start_time drop default, alter end_time drop default, alter location_note drop default, alter linked_template_id drop default;
alter table public.verified_partner_hospitals alter city drop default, alter specialized_services drop default, alter hospital_type drop default;
revoke insert, update, delete, truncate on public.verified_partner_hospitals from public,anon,authenticated;
CREATE OR REPLACE FUNCTION public.create_posyandu_event(p_posyandu_id uuid, p_title text, p_description text, p_event_type text, p_event_date date, p_start_time text DEFAULT null, p_end_time text DEFAULT null, p_location_note text DEFAULT null, p_linked_template_id text DEFAULT null)
 RETURNS jsonb
 LANGUAGE plpgsql
 SECURITY DEFINER
 SET search_path TO 'public'
AS $function$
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

  IF v_is_leader IS NOT TRUE THEN
    RAISE EXCEPTION 'Hanya Ketua Posyandu atau Admin DaraBaru yang dapat membuat jadwal acara Posyandu.';
  END IF;

  -- STRICT RULE: Cannot create event for a past date (before today)
  IF p_event_date < CURRENT_DATE THEN
    RAISE EXCEPTION 'Aturan Jadwal Acara: Tanggal acara tidak boleh sebelum hari ini (%). Silakan pilih hari ini atau tanggal mendatang.', to_char(CURRENT_DATE, 'DD-MM-YYYY');
  END IF;

  if p_start_time is null or p_end_time is null or p_start_time !~ '^([01][0-9]|2[0-3]):[0-5][0-9]$' or p_end_time !~ '^([01][0-9]|2[0-3]):[0-5][0-9]$' or p_end_time<=p_start_time then
    raise exception 'Isi jam mulai dan selesai yang valid';
  end if;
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
    p_start_time,
    p_end_time,
    btrim(coalesce(p_location_note, v_unit.address)),
    p_linked_template_id,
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
$function$;
