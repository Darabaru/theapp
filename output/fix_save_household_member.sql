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
$function$
