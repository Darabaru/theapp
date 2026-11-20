-- ==============================================================================
-- GREEN OS: BACKEND CORE RPCs, ATOMIC PIPELINES & 14-DAY AUTOMATION ENGINE
-- Migration: 20261117210000_green_os_backend_rpcs_and_jobs.sql
-- Database: PostgreSQL 15+ (Supabase)
-- ==============================================================================

-- ==============================================================================
-- 1. TABEL QUEUE DISPATCH WHATSAPP (THE 14-DAY COGNITIVE LOOP)
-- ==============================================================================
CREATE TABLE IF NOT EXISTS public.green_wa_blast_queue (
    queue_id BIGSERIAL PRIMARY KEY,
    voter_nik_hash VARCHAR(64) NOT NULL REFERENCES public.green_voter_cognitive_profiles(voter_nik_hash) ON DELETE CASCADE,
    phone_encrypted VARCHAR(255),
    voter_segment VARCHAR(50) NOT NULL,
    template_code VARCHAR(100) NOT NULL, -- e.g. 'SEMBAKO_REMINDER_14D', 'POSYANDU_SEHAT_NUTRISI', 'KOMISI3_LEGAL_AID', 'KNPI_ESPORT'
    message_payload TEXT NOT NULL,
    status VARCHAR(30) CHECK (status IN ('PENDING', 'DISPATCHED', 'FAILED', 'CANCELLED')) DEFAULT 'PENDING',
    retry_count INT DEFAULT 0,
    scheduled_for TIMESTAMP WITH TIME ZONE DEFAULT CURRENT_TIMESTAMP,
    dispatched_at TIMESTAMP WITH TIME ZONE,
    error_message TEXT,
    created_at TIMESTAMP WITH TIME ZONE DEFAULT CURRENT_TIMESTAMP
);

CREATE INDEX IF NOT EXISTS idx_green_wa_queue_status ON public.green_wa_blast_queue(status, scheduled_for);

-- ==============================================================================
-- 2. KRIPTOGRAFI: DYNAMIC SIGNED QR TOKEN ENGINE (ANTI-FRAUD REDEMPTION)
-- ==============================================================================

-- Fungsi membuat payload QR dinamis bertanda tangan digital (HMAC-SHA256)
CREATE OR REPLACE FUNCTION public.green_fn_sign_qr_token(
    p_voter_nik_hash VARCHAR,
    p_package_id VARCHAR,
    p_ttl_seconds INT DEFAULT 900 -- 15 menit masa berlaku
)
RETURNS JSONB AS $$
DECLARE
    v_timestamp BIGINT;
    v_expires_at BIGINT;
    v_secret_salt TEXT := 'GREEN_OS_PKB_BANTEN_III_SECRET_2029';
    v_raw_signature TEXT;
    v_signature VARCHAR(64);
    v_token TEXT;
BEGIN
    v_timestamp := EXTRACT(EPOCH FROM CURRENT_TIMESTAMP)::BIGINT;
    v_expires_at := v_timestamp + p_ttl_seconds;

    -- HMAC signature dari (NIK_HASH + PACKAGE_ID + EXPIRES_AT)
    v_raw_signature := p_voter_nik_hash || '|' || p_package_id || '|' || v_expires_at::TEXT;
    v_signature := encode(hmac(v_raw_signature::bytea, v_secret_salt::bytea, 'sha256'), 'hex');

    -- Gabungkan token: NIK:PACKAGE:EXPIRES:SIG
    v_token := p_voter_nik_hash || ':' || p_package_id || ':' || v_expires_at::TEXT || ':' || v_signature;

    RETURN jsonb_build_object(
        'token', v_token,
        'voter_nik_hash', p_voter_nik_hash,
        'package_id', p_package_id,
        'expires_at', v_expires_at,
        'expires_at_iso', TO_TIMESTAMP(v_expires_at)
    );
END;
$$ LANGUAGE plpgsql SECURITY DEFINER;

-- Fungsi memvalidasi QR Token di Warung Mitra
CREATE OR REPLACE FUNCTION public.green_fn_validate_qr_token(
    p_token TEXT
)
RETURNS JSONB AS $$
DECLARE
    v_parts TEXT[];
    v_voter_nik_hash VARCHAR(64);
    v_package_id VARCHAR(50);
    v_expires_at BIGINT;
    v_provided_sig VARCHAR(64);
    v_secret_salt TEXT := 'GREEN_OS_PKB_BANTEN_III_SECRET_2029';
    v_raw_payload TEXT;
    v_expected_sig VARCHAR(64);
    v_now BIGINT;
BEGIN
    -- Split token
    v_parts := string_to_array(p_token, ':');
    IF array_length(v_parts, 1) != 4 THEN
        RETURN jsonb_build_object('valid', FALSE, 'reason', 'Format token QR tidak valid');
    END IF;

    v_voter_nik_hash := v_parts[1];
    v_package_id := v_parts[2];
    v_expires_at := v_parts[3]::BIGINT;
    v_provided_sig := v_parts[4];

    -- Cek Kedaluwarsa
    v_now := EXTRACT(EPOCH FROM CURRENT_TIMESTAMP)::BIGINT;
    IF v_now > v_expires_at THEN
        RETURN jsonb_build_object('valid', FALSE, 'reason', 'Token QR sudah kedaluwarsa. Minta warga generate ulang.');
    END IF;

    -- Validasi HMAC Signature
    v_raw_payload := v_voter_nik_hash || '|' || v_package_id || '|' || v_expires_at::TEXT;
    v_expected_sig := encode(hmac(v_raw_payload::bytea, v_secret_salt::bytea, 'sha256'), 'hex');

    IF v_provided_sig != v_expected_sig THEN
        RETURN jsonb_build_object('valid', FALSE, 'reason', 'Tanda tangan digital QR palsu / dimanipulasi');
    END IF;

    RETURN jsonb_build_object(
        'valid', TRUE,
        'voter_nik_hash', v_voter_nik_hash,
        'package_id', v_package_id,
        'expires_at', v_expires_at
    );
END;
$$ LANGUAGE plpgsql SECURITY DEFINER;

-- ==============================================================================
-- 3. ATOMIC RPC: REGISTRASI KELUARGA & PEMILIH TERPADU
-- ==============================================================================
CREATE OR REPLACE FUNCTION public.green_rpc_register_household_voter(
    p_kk_hash VARCHAR,
    p_head_of_family_name VARCHAR,
    p_kelurahan_id VARCHAR,
    p_rt VARCHAR,
    p_rw VARCHAR,
    p_economic_tier VARCHAR,
    p_assigned_warung_id VARCHAR,
    p_voter_nik_hash VARCHAR,
    p_full_name VARCHAR,
    p_whatsapp_encrypted VARCHAR,
    p_gender VARCHAR,
    p_age INT,
    p_voter_segment VARCHAR,
    p_moral_affinity_anchor VARCHAR DEFAULT 'WARGA_SIMPATISAN'
)
RETURNS JSONB AS $$
DECLARE
    v_result JSONB;
BEGIN
    -- 1. Insert or update household
    INSERT INTO public.green_households (
        kk_hash, head_of_family_name, kelurahan_id, rt, rw,
        economic_tier, assigned_warung_id
    ) VALUES (
        p_kk_hash, p_head_of_family_name, p_kelurahan_id, p_rt, p_rw,
        p_economic_tier, p_assigned_warung_id
    ) ON CONFLICT (kk_hash) DO UPDATE SET
        head_of_family_name = EXCLUDED.head_of_family_name,
        assigned_warung_id = COALESCE(EXCLUDED.assigned_warung_id, green_households.assigned_warung_id);

    -- 2. Insert or update voter cognitive profile
    INSERT INTO public.green_voter_cognitive_profiles (
        voter_nik_hash, kk_hash, full_name, whatsapp_encrypted,
        gender, age, voter_segment, moral_affinity_anchor,
        last_exposure_date, days_since_exposure, reciprocity_status
    ) VALUES (
        p_voter_nik_hash, p_kk_hash, p_full_name, p_whatsapp_encrypted,
        p_gender, p_age, p_voter_segment, p_moral_affinity_anchor,
        CURRENT_DATE, 0, 'BELUM_MENERIMA'
    ) ON CONFLICT (voter_nik_hash) DO UPDATE SET
        whatsapp_encrypted = EXCLUDED.whatsapp_encrypted,
        moral_affinity_anchor = EXCLUDED.moral_affinity_anchor;

    -- 3. Log initial operation
    INSERT INTO public.green_operation_logs (
        voter_nik_hash, action_type, operator_group, voter_sentiment, notes
    ) VALUES (
        p_voter_nik_hash, 'CANVASSING_SURVEY', 'KADER_FATAYAT', 'NETRAL',
        'Pendaftaran keluarga baru di kelurahan ' || p_kelurahan_id
    );

    -- 4. Refresh Sainte-Laguë
    PERFORM public.calculate_sainte_lague_deficit('BANTEN_III_2029');

    v_result := jsonb_build_object(
        'success', TRUE,
        'kk_hash', p_kk_hash,
        'voter_nik_hash', p_voter_nik_hash,
        'message', 'Klaster keluarga dan pemilih berhasil didaftarkan secara atomik'
    );

    RETURN v_result;
END;
$$ LANGUAGE plpgsql SECURITY DEFINER;

-- ==============================================================================
-- 4. AUTOMATION ENGINE: DAILY DECAY, 14-DAY LOOP AUDIT & QUEUE GENERATION
-- ==============================================================================
CREATE OR REPLACE FUNCTION public.green_rpc_daily_decay_and_exposure_audit()
RETURNS JSONB AS $$
DECLARE
    v_updated_voters_count INT := 0;
    v_enqueued_count INT := 0;
    v_deficit_summary JSONB;
BEGIN
    -- 1. Inkrementasi days_since_exposure untuk semua pemilih
    -- Ini akan memicu trigger trg_calculate_p_vote untuk memperbarui P_vote (penurunan skor kognitif)
    UPDATE public.green_voter_cognitive_profiles
    SET days_since_exposure = days_since_exposure + 1;

    GET DIAGNOSTICS v_updated_voters_count = ROW_COUNT;

    -- 2. Masukkan ke Queue WhatsApp bagi pemilih yang mencapai titik kritis (days_since_exposure = 14)
    INSERT INTO public.green_wa_blast_queue (
        voter_nik_hash, phone_encrypted, voter_segment, template_code, message_payload, status
    )
    SELECT
        p.voter_nik_hash,
        p.whatsapp_encrypted,
        p.voter_segment,
        CASE
            WHEN p.voter_segment = 'EMAK_EMAK_POSYANDU' THEN 'SEMBAKO_REMINDER_14D'
            WHEN p.voter_segment = 'KULTURAL_NU' THEN 'ASWAJA_DOA_BAROKAH_14D'
            WHEN p.voter_segment = 'GEN_Z_PEMULA' THEN 'KNPI_SKILL_ESPORT_14D'
            ELSE 'INFO_ADVOKASI_WARGA_14D'
        END,
        CASE
            WHEN p.voter_segment = 'EMAK_EMAK_POSYANDU' THEN
                'Salam hangat Ibu ' || p.full_name || '. Program Sembako Subsidi Warung Mitra Anda sudah dapat ditebus kembali untuk 14 hari ke depan. Kunjungi warung mitra terdekat.'
            WHEN p.voter_segment = 'KULTURAL_NU' THEN
                'Assalamu alaikum wr. wb. Sahabat ' || p.full_name || '. Majelis Sholawat & Konsultasi Warga PKB Peduli hadir pekan ini. Semoga keberkahan menyertai panjenengan sekeluarga.'
            WHEN p.voter_segment = 'GEN_Z_PEMULA' THEN
                'Halo Bro/Sis ' || p.full_name || '! Kompetisi e-Sport & Workshop Kreatif Pemuda KNPI Tangerang Raya kembali dibuka. Daftar gratis dan raih beasiswa!'
            ELSE
                'Yth. Bpk/Ibu ' || p.full_name || ', Pos Bantuan Hukum Komisi III DPR RI (Moh. Rano Alfath) siap melayani konsultasi hukum gratis bagi warga.'
        END,
        'PENDING'
    FROM public.green_voter_cognitive_profiles p
    LEFT JOIN public.green_wa_blast_queue q
        ON p.voter_nik_hash = q.voter_nik_hash
        AND q.created_at >= (CURRENT_TIMESTAMP - INTERVAL '10 days')
    WHERE p.days_since_exposure >= 14
      AND p.whatsapp_encrypted IS NOT NULL
      AND q.queue_id IS NULL; -- Hindari duplikasi antrean dalam 10 hari

    GET DIAGNOSTICS v_enqueued_count = ROW_COUNT;

    -- 3. Refresh Defisit Sainte-Laguë & Kuota Harian
    v_deficit_summary := public.calculate_sainte_lague_deficit('BANTEN_III_2029');

    RETURN jsonb_build_object(
        'success', TRUE,
        'audited_voters', v_updated_voters_count,
        'wa_enqueued', v_enqueued_count,
        'sainte_lague', v_deficit_summary
    );
END;
$$ LANGUAGE plpgsql SECURITY DEFINER;

-- ==============================================================================
-- 5. RPC: MARK WHATSAPP DISPATCHED & RESET 14-DAY LOOP
-- ==============================================================================
CREATE OR REPLACE FUNCTION public.green_rpc_mark_wa_dispatched(
    p_queue_id BIGINT,
    p_status VARCHAR DEFAULT 'DISPATCHED',
    p_error_message TEXT DEFAULT NULL
)
RETURNS JSONB AS $$
DECLARE
    v_nik_hash VARCHAR(64);
BEGIN
    UPDATE public.green_wa_blast_queue
    SET status = p_status,
        dispatched_at = CASE WHEN p_status = 'DISPATCHED' THEN CURRENT_TIMESTAMP ELSE NULL END,
        error_message = p_error_message
    WHERE queue_id = p_queue_id
    RETURNING voter_nik_hash INTO v_nik_hash;

    IF v_nik_hash IS NOT NULL AND p_status = 'DISPATCHED' THEN
        -- Reset 14-Day loop pada profil kognitif pemilih
        UPDATE public.green_voter_cognitive_profiles
        SET last_exposure_date = CURRENT_DATE,
            days_since_exposure = 0
        WHERE voter_nik_hash = v_nik_hash;

        -- Catat ke log operasional
        INSERT INTO public.green_operation_logs (
            voter_nik_hash, action_type, operator_group, voter_sentiment, notes
        ) VALUES (
            v_nik_hash, 'WA_14_DAYS_LOOP', 'SYSTEM_CRON', 'POSITIF_LOYAL',
            'Pesan WhatsApp otomatis terkirim (Queue ID: ' || p_queue_id || ')'
        );
    END IF;

    RETURN jsonb_build_object('success', TRUE, 'queue_id', p_queue_id, 'status', p_status);
END;
$$ LANGUAGE plpgsql SECURITY DEFINER;

-- ==============================================================================
-- 6. RPC ANALITIK LANJUTAN: REAL-TIME TERRITORY BREAKDOWN
-- ==============================================================================
CREATE OR REPLACE FUNCTION public.green_rpc_get_territory_analytics(p_city_name VARCHAR DEFAULT NULL)
RETURNS TABLE (
    kelurahan_id VARCHAR,
    city_name VARCHAR,
    kecamatan_name VARCHAR,
    kelurahan_name VARCHAR,
    total_dpt INT,
    opportunity_score DECIMAL,
    zone_category VARCHAR,
    target_vote_quota INT,
    registered_households BIGINT,
    locked_voters BIGINT,
    quota_fulfillment_rate DECIMAL
) AS $$
BEGIN
    RETURN QUERY
    SELECT
        t.kelurahan_id,
        t.city_name,
        t.kecamatan_name,
        t.kelurahan_name,
        t.total_dpt,
        t.opportunity_score,
        t.zone_category,
        t.target_vote_quota,
        COALESCE(COUNT(DISTINCT h.kk_hash), 0) AS registered_households,
        COALESCE(COUNT(DISTINCT CASE WHEN v.calculated_p_vote >= 0.70 THEN v.voter_nik_hash END), 0) AS locked_voters,
        CASE
            WHEN t.target_vote_quota > 0 THEN
                ROUND((COALESCE(COUNT(DISTINCT CASE WHEN v.calculated_p_vote >= 0.70 THEN v.voter_nik_hash END), 0)::DECIMAL / t.target_vote_quota::DECIMAL) * 100, 2)
            ELSE 0.00
        END AS quota_fulfillment_rate
    FROM public.green_territory_scoring t
    LEFT JOIN public.green_households h ON t.kelurahan_id = h.kelurahan_id
    LEFT JOIN public.green_voter_cognitive_profiles v ON h.kk_hash = v.kk_hash
    WHERE (p_city_name IS NULL OR t.city_name = p_city_name)
    GROUP BY t.kelurahan_id, t.city_name, t.kecamatan_name, t.kelurahan_name, t.total_dpt, t.opportunity_score, t.zone_category, t.target_vote_quota
    ORDER BY t.opportunity_score DESC;
END;
$$ LANGUAGE plpgsql SECURITY DEFINER;

-- ==============================================================================
-- 7. RLS POLICIES UNTUK QUEUE
-- ==============================================================================
ALTER TABLE public.green_wa_blast_queue ENABLE ROW LEVEL SECURITY;

DROP POLICY IF EXISTS "Bapilu Full Access WA Queue" ON public.green_wa_blast_queue;
CREATE POLICY "Bapilu Full Access WA Queue" ON public.green_wa_blast_queue
    FOR ALL TO authenticated
    USING (TRUE);
