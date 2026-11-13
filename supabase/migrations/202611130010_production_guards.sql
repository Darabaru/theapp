CREATE OR REPLACE FUNCTION public.save_household_member(p_member_id uuid DEFAULT NULL::uuid, p_household_id uuid DEFAULT NULL::uuid, p_nik text DEFAULT NULL::text, p_full_name text DEFAULT NULL::text, p_relationship text DEFAULT 'anak'::text, p_gender text DEFAULT 'L'::text, p_birth_place text DEFAULT NULL::text, p_birth_date date DEFAULT CURRENT_DATE, p_blood_type text DEFAULT 'tidak_tahu'::text, p_bpjs_number text DEFAULT NULL::text, p_is_pregnant boolean DEFAULT false, p_is_disability boolean DEFAULT false)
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

alter table public.child_growth_records drop constraint child_growth_records_growth_status_check;
alter table public.child_growth_records add constraint child_growth_records_growth_status_check check (
 growth_status in ('PENDING_REVIEW','NORMAL','UNDERWEIGHT','RISK_STUNTING','SEVERELY_STUNTED','WASTED','OVERWEIGHT'));
CREATE OR REPLACE FUNCTION public.rpc_posyandu_fast_record_balita(p_posyandu_id uuid, p_session_id uuid, p_member_id uuid, p_full_name text, p_birth_date date, p_gender text, p_mother_name text, p_rt text, p_rw text, p_weight_kg numeric, p_height_cm numeric, p_posture text, p_head_circ numeric DEFAULT NULL::numeric, p_arm_circ numeric DEFAULT NULL::numeric, p_vitamin_a boolean DEFAULT false, p_pmt boolean DEFAULT false, p_immunization text DEFAULT NULL::text, p_notes text DEFAULT NULL::text)
 RETURNS jsonb
 LANGUAGE plpgsql
 SECURITY DEFINER
 SET search_path TO public
AS $function$
DECLARE
    v_member_id uuid := p_member_id;
    v_household_id uuid;
    v_age_months integer;
    v_haz numeric;
    v_waz numeric;
    v_whz numeric;
    v_status text := 'PENDING_REVIEW';
    v_claim_token text;
    v_record_id uuid;
    v_kader_user_id uuid := auth.uid();
BEGIN
    if v_kader_user_id is null or not public.my_form_input(p_posyandu_id) then
      raise exception 'Akses Posyandu diperlukan' using errcode='42501';
    end if;
    if p_member_id is null then raise exception 'Pilih anggota yang terdaftar'; end if;
    select m.household_id into v_household_id from public.household_members m
      join public.households h on h.id=m.household_id
      where m.id=p_member_id and h.posyandu_id=p_posyandu_id
      and m.birth_date=p_birth_date and m.gender=p_gender;
    if not found then raise exception 'Anggota tidak sesuai Posyandu' using errcode='42501'; end if;
    if p_session_id is not null and not exists(select from public.posyandu_operational_sessions
      where id=p_session_id and posyandu_id=p_posyandu_id) then raise exception 'Sesi tidak sesuai'; end if;
    if p_birth_date>current_date or p_weight_kg is null or p_height_cm is null
      or p_weight_kg<=0 or p_height_cm<=0 or p_weight_kg::text='NaN' or p_height_cm::text='NaN'
      or p_posture not in ('BERDIRI','TELENTANG') or p_posture is null
      or p_head_circ<=0 or p_arm_circ<=0 then raise exception 'Periksa isian pengukuran'; end if;
    -- 1. Hitung usia dalam bulan
    v_age_months := GREATEST(0, (EXTRACT(year FROM CURRENT_DATE) - EXTRACT(year FROM p_birth_date)) * 12 + (EXTRACT(month FROM CURRENT_DATE) - EXTRACT(month FROM p_birth_date)));

    -- 2. Jika balita belum terdaftar di household_members, buat profile instan (Proxy Mode)
    select claim_token into v_claim_token from public.household_members where id=v_member_id;
    -- Clinical classification requires validated reference data and review.
    v_haz:=null; v_waz:=null; v_whz:=null;
    -- 4. Masukkan ke rekam pertumbuhan
    INSERT INTO public.child_growth_records (
        session_id,
        posyandu_id,
        member_id,
        household_id,
        recorded_by_kader_id,
        measurement_date,
        age_in_months,
        weight_kg,
        height_cm,
        measurement_posture,
        head_circ_cm,
        arm_circ_cm,
        waz_score,
        haz_score,
        whz_score,
        growth_status,
        vitamin_a_given,
        pmt_received,
        immunization_type,
        kader_notes
    ) VALUES (
        p_session_id,
        p_posyandu_id,
        v_member_id,
        v_household_id,
        v_kader_user_id,
        CURRENT_DATE,
        v_age_months,
        p_weight_kg,
        p_height_cm,
        COALESCE(p_posture, 'TELENTANG'),
        p_head_circ,
        p_arm_circ,
        v_waz,
        v_haz,
        v_whz,
        v_status,
        p_vitamin_a,
        p_pmt,
        p_immunization,
        p_notes
    )
    RETURNING id INTO v_record_id;

    -- Update hitungan sesi
    IF p_session_id IS NOT NULL THEN
        UPDATE public.posyandu_operational_sessions
        SET total_measured = total_measured + 1, updated_at = now()
        WHERE id = p_session_id;
    END IF;

    RETURN jsonb_build_object(
        'success', true,
        'record_id', v_record_id,
        'member_id', v_member_id,
        'claim_token', v_claim_token,
        'age_in_months', v_age_months,
        'haz_score', v_haz,
        'waz_score', v_waz,
        'growth_status', v_status
    );
END;
$function$;

do $$ declare f record; begin
 for f in select p.oid::regprocedure signature from pg_proc p where pronamespace='public'::regnamespace
 and proname in ('save_household_member','rpc_posyandu_fast_record_balita') loop
 execute format('revoke all on function %s from public,anon',f.signature);
 execute format('grant execute on function %s to authenticated',f.signature);
 end loop;
end $$;
create function public.my_weighing_members(p_unit uuid) returns table(id uuid,full_name text,birth_date date,gender text,head_name text,rt text,rw text)
language sql stable security definer set search_path='' as $$
 select m.id,m.full_name,m.birth_date,m.gender,h.head_name,h.rt,h.rw
 from public.household_members m join public.households h on h.id=m.household_id
 where auth.uid() is not null and public.my_form_input(p_unit) and h.posyandu_id=p_unit
 and m.birth_date<=current_date and m.birth_date>current_date-interval '5 years'
 order by m.full_name,m.id
$$;
revoke all on function public.my_weighing_members(uuid) from public,anon;
grant execute on function public.my_weighing_members(uuid) to authenticated;
