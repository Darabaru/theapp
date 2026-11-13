CREATE OR REPLACE FUNCTION public.rpc_posyandu_fast_record_balita(p_posyandu_id uuid, p_session_id uuid, p_member_id uuid, p_full_name text, p_birth_date date, p_gender text, p_mother_name text, p_rt text, p_rw text, p_weight_kg numeric, p_height_cm numeric, p_posture text, p_head_circ numeric DEFAULT NULL::numeric, p_arm_circ numeric DEFAULT NULL::numeric, p_vitamin_a boolean DEFAULT false, p_pmt boolean DEFAULT false, p_immunization text DEFAULT NULL::text, p_notes text DEFAULT NULL::text)
 RETURNS jsonb
 LANGUAGE plpgsql
 SECURITY DEFINER
AS $function$
DECLARE
    v_member_id uuid := p_member_id;
    v_household_id uuid;
    v_age_months integer;
    v_haz numeric;
    v_waz numeric;
    v_whz numeric;
    v_status text := 'NORMAL';
    v_claim_token text;
    v_record_id uuid;
    v_kader_user_id uuid := auth.uid();
BEGIN
    -- 1. Hitung usia dalam bulan
    v_age_months := GREATEST(0, (EXTRACT(year FROM CURRENT_DATE) - EXTRACT(year FROM p_birth_date)) * 12 + (EXTRACT(month FROM CURRENT_DATE) - EXTRACT(month FROM p_birth_date)));

    -- 2. Jika balita belum terdaftar di household_members, buat profile instan (Proxy Mode)
    IF v_member_id IS NULL THEN
        -- Buat atau cari household sementara
        INSERT INTO public.households (
            head_name,
            address_street,
            rt,
            rw,
            posyandu_id,
            contact_phone,
            status
        ) VALUES (
            COALESCE(p_mother_name, 'Keluarga ' || p_full_name),
            'Wilayah RT ' || COALESCE(p_rt, '001') || ' / RW ' || COALESCE(p_rw, '001'),
            COALESCE(p_rt, '001'),
            COALESCE(p_rw, '001'),
            p_posyandu_id,
            '-',
            'active'
        )
        RETURNING id INTO v_household_id;

        -- Generate claim token unik
        v_claim_token := 'DB-' || upper(substr(replace(gen_random_uuid()::text, '-', ''), 1, 8));

        -- Insert household member balita
        INSERT INTO public.household_members (
            household_id,
            nik,
            full_name,
            relationship,
            gender,
            birth_date,
            is_proxy,
            claim_token
        ) VALUES (
            v_household_id,
            'TMP-' || to_char(now(), 'YYYYMMDD') || '-' || upper(substr(md5(random()::text), 1, 6)),
            p_full_name,
            'anak',
            p_gender,
            p_birth_date,
            true,
            v_claim_token
        )
        RETURNING id INTO v_member_id;
    ELSE
        SELECT household_id, claim_token INTO v_household_id, v_claim_token
        FROM public.household_members
        WHERE id = v_member_id;
    END IF;

    -- 3. Kalkulasi Z-Score Antropometri Sederhana (WHO Reference Approximation)
    -- Perkiraan Tinggi Normal = 50 + (age_months * 0.8)
    -- Perkiraan Berat Normal = 3.3 + (age_months * 0.45)
    v_haz := ROUND(((p_height_cm - (50.0 + (v_age_months * 0.8))) / 3.0)::numeric, 2);
    v_waz := ROUND(((p_weight_kg - (3.3 + (v_age_months * 0.45))) / 1.2)::numeric, 2);
    v_whz := ROUND(((p_weight_kg - (p_height_cm * 0.12)) / 0.9)::numeric, 2);

    IF v_haz < -3.00 THEN
        v_status := 'SEVERELY_STUNTED';
    ELSIF v_haz < -2.00 THEN
        v_status := 'RISK_STUNTING';
    ELSIF v_waz < -2.00 THEN
        v_status := 'UNDERWEIGHT';
    ELSIF v_waz > 2.00 THEN
        v_status := 'OVERWEIGHT';
    ELSE
        v_status := 'NORMAL';
    END IF;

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
$function$
