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
        COALESCE(p_urgency, 'TINGGI'),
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
do $$ declare f regprocedure; begin
 for f in select oid::regprocedure from pg_proc where pronamespace='public'::regnamespace and proname='rpc_create_medical_referral' loop
 execute format('revoke all on function %s from public,anon',f);
 execute format('grant execute on function %s to authenticated',f);
 end loop;
end $$;
