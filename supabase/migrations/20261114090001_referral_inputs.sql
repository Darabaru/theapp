alter table public.medical_referrals alter urgency drop default;
CREATE OR REPLACE FUNCTION public.rpc_create_medical_referral(p_member_id uuid, p_origin_posyandu_id uuid, p_destination_hospital_name text, p_diagnosis_category text, p_urgency text, p_clinical_notes text)
 RETURNS jsonb
 LANGUAGE plpgsql
 SECURITY DEFINER
AS $function$
DECLARE
    v_referral_id uuid;
    v_referral_code text;
    v_child_name text;
    v_user_id uuid := auth.uid();
BEGIN
 if auth.uid() is null or not public.my_form_input(p_origin_posyandu_id) or not exists(
 select from public.household_members m join public.households h on h.id=m.household_id
 where m.id=p_member_id and h.posyandu_id=p_origin_posyandu_id) then
 raise exception 'Akses anggota Posyandu diperlukan' using errcode='42501'; end if;
    SELECT full_name INTO v_child_name 
    FROM public.household_members 
    WHERE id = p_member_id;

    IF v_child_name IS NULL THEN
        RETURN jsonb_build_object('success', false, 'error', 'Data anak/warga tidak ditemukan');
    END IF;

    if p_urgency is null or p_urgency not in ('SEDANG','TINGGI','MENDESAK_DARURAT') or nullif(trim(p_diagnosis_category),'') is null then
      raise exception 'Lengkapi tingkat urgensi dan alasan rujukan';
    end if;
    if not exists(select from public.verified_partner_hospitals where is_active and name=p_destination_hospital_name) then
      raise exception 'Pilih rumah sakit aktif dari daftar mitra';
    end if;
    v_referral_code := 'RUJ-' || to_char(now(), 'YYYYMMDD') || '-' || upper(substr(replace(gen_random_uuid()::text, '-', ''), 1, 6));

    INSERT INTO public.medical_referrals (
        referral_code,
        member_id,
        origin_posyandu_id,
        destination_hospital_name,
        diagnosis_category,
        urgency,
        clinical_notes,
        created_by_user_id,
        status
    ) VALUES (
        v_referral_code,
        p_member_id,
        p_origin_posyandu_id,
        p_destination_hospital_name,
        p_diagnosis_category,
        p_urgency,
        p_clinical_notes,
        v_user_id,
        'ISSUED'
    ) RETURNING id INTO v_referral_id;

    RETURN jsonb_build_object(
        'success', true,
        'referral_id', v_referral_id,
        'referral_code', v_referral_code,
        'child_name', v_child_name,
        'hospital', p_destination_hospital_name,
        'status', 'ISSUED'
    );
END;
$function$;
