-- ==============================================================================
-- GREEN OS: ENTERPRISE RESILIENCY, ADVISORY LOCKS, IDEMPOTENCY & CQRS VIEWS
-- Migration: 20261118100000_green_os_enterprise_resiliency_and_cqrs.sql
-- Target Database: PostgreSQL 15+ (Supabase)
-- Standard: High-Concurrency Warfare, Zero Double-Spending & Zero Connection Exhaustion
-- ==============================================================================

-- ==============================================================================
-- 1. TABEL IDEMPOTENCY KEYS (ANTI-NETWORK-REPLAY & OFFLINE-SYNC DUPLICATION)
-- ==============================================================================
CREATE TABLE IF NOT EXISTS public.green_idempotency_keys (
    idempotency_key VARCHAR(100) PRIMARY KEY, -- UUID v4 dari klien PWA
    scope VARCHAR(50) NOT NULL,                -- 'VOUCHER_REDEEM', 'C1_SUBMIT', 'VOTER_ENROLL'
    caller_user_id UUID,
    request_hash VARCHAR(64) NOT NULL,         -- SHA-256 payload request
    response_payload JSONB NOT NULL,
    status_code INT NOT NULL DEFAULT 200,
    created_at TIMESTAMP WITH TIME ZONE DEFAULT CURRENT_TIMESTAMP,
    expires_at TIMESTAMP WITH TIME ZONE DEFAULT (CURRENT_TIMESTAMP + INTERVAL '24 hours')
);

CREATE INDEX IF NOT EXISTS idx_green_idempotency_expiry ON public.green_idempotency_keys(expires_at);

-- ==============================================================================
-- 2. HARDENED REDEEM PROCEDURE DENGAN POSTGRESQL TRANSACTION ADVISORY LOCKS
-- ==============================================================================
-- Memblokir secara absolut (zero-tolerance) balapan transaksi (race conditions)
-- saat pemilik warung atau hacker mencoba submit 1 kupon secara simultan.
CREATE OR REPLACE FUNCTION public.redeem_green_voucher_v2(
    p_idempotency_key VARCHAR,
    p_voter_nik_hash VARCHAR,
    p_warung_id VARCHAR,
    p_package_id VARCHAR,
    p_tandem_id VARCHAR DEFAULT NULL,
    p_verificator_id VARCHAR DEFAULT NULL,
    p_proof_photo_url VARCHAR DEFAULT NULL
)
RETURNS JSONB AS $$
DECLARE
    v_cached_response JSONB;
    v_req_hash VARCHAR(64);
    v_kk_hash VARCHAR(64);
    v_subsidy INT;
    v_copay INT;
    v_last_claim TIMESTAMP WITH TIME ZONE;
    v_tx_id VARCHAR(50);
    v_lock_key BIGINT;
    v_result JSONB;
BEGIN
    -- 1. Evaluasi Idempotency Cache (Jika request identik diulang akibat retry jaringan)
    v_req_hash := encode(digest(p_voter_nik_hash || '|' || p_warung_id || '|' || p_package_id, 'sha256'), 'hex');
    
    SELECT response_payload INTO v_cached_response
    FROM public.green_idempotency_keys
    WHERE idempotency_key = p_idempotency_key AND scope = 'VOUCHER_REDEEM';

    IF v_cached_response IS NOT NULL THEN
        RETURN v_cached_response; -- Kembalikan respon lama seketika tanpa eksekusi ulang
    END IF;

    -- 2. Ambil KK hash pemilih
    SELECT kk_hash INTO v_kk_hash
    FROM public.green_voter_cognitive_profiles
    WHERE voter_nik_hash = p_voter_nik_hash;

    IF v_kk_hash IS NULL THEN
        RAISE EXCEPTION 'NIK pemilih tidak terdaftar dalam profil Green OS';
    END IF;

    -- 3. ACQUIRE TRANSACTION-LEVEL ADVISORY LOCK (Berdasarkan Hash KK)
    -- Mengunci mutlak KK tersebut hingga transaksi ini COMMIT atau ROLLBACK.
    -- Request lain untuk KK yang sama wajib antre dan tidak bisa race condition!
    v_lock_key := ('x' || substr(md5(v_kk_hash), 1, 15))::bit(64)::bigint;
    PERFORM pg_advisory_xact_lock(v_lock_key);

    -- 4. Validasi Anti-Double-Spending 14 Hari per Kartu Keluarga
    SELECT MAX(redeemed_at) INTO v_last_claim
    FROM public.green_voucher_transactions
    WHERE kk_hash = v_kk_hash AND is_valid = TRUE;

    IF v_last_claim IS NOT NULL AND v_last_claim > (CURRENT_TIMESTAMP - INTERVAL '14 days') THEN
        RAISE EXCEPTION 'Batas Kuota Kupon: KK ini sudah menebus paket sembako pada % (Jeda minimal 14 hari)', v_last_claim;
    END IF;

    -- 5. Ambil Data Subsidi Paket
    SELECT subsidy_amount, warga_copay INTO v_subsidy, v_copay
    FROM public.green_voucher_packages
    WHERE package_id = p_package_id;

    IF v_subsidy IS NULL THEN
        RAISE EXCEPTION 'Paket voucher tidak valid atau tidak aktif';
    END IF;

    -- 6. Generate Transaction ID Deterministic
    v_tx_id := 'TX-' || TO_CHAR(CURRENT_TIMESTAMP, 'YYYYMMDDHH24MISS') || '-' || SUBSTRING(p_voter_nik_hash FROM 1 FOR 6);

    -- 7. Catat Transaksi Finansial Kupon
    INSERT INTO public.green_voucher_transactions (
        transaction_id, voter_nik_hash, kk_hash, warung_id, package_id,
        tandem_id, subsidy_amount, warga_copay, redeemed_at,
        verificator_id, proof_photo_url, is_valid
    ) VALUES (
        v_tx_id, p_voter_nik_hash, v_kk_hash, p_warung_id, p_package_id,
        p_tandem_id, v_subsidy, v_copay, CURRENT_TIMESTAMP,
        p_verificator_id, p_proof_photo_url, TRUE
    );

    -- 8. Update Profil Pemilih: Reset The 14-Day Loop & P_vote Boost
    UPDATE public.green_voter_cognitive_profiles
    SET reciprocity_status = 'TEBUS_SEMBAKO_SELESAI',
        last_exposure_date = CURRENT_DATE,
        days_since_exposure = 0
    WHERE voter_nik_hash = p_voter_nik_hash;

    -- 9. Mutasi Saldo Kas Warung
    UPDATE public.green_warung_mitra
    SET distributed_vouchers_count = distributed_vouchers_count + 1,
        cash_reimbursement_balance = cash_reimbursement_balance + v_subsidy
    WHERE warung_id = p_warung_id;

    -- 10. Catat Log Aktivitas
    INSERT INTO public.green_operation_logs (
        voter_nik_hash, action_type, operator_group, voter_sentiment, notes
    ) VALUES (
        p_voter_nik_hash, 'COUPON_DISTRIBUTION', 'KADER_FATAYAT', 'POSITIF_LOYAL',
        'Penukaran paket ' || p_package_id || ' di warung ' || p_warung_id || ' (Advisory Lock Secured)'
    );

    -- 11. Susun Response Payload & Simpan ke Idempotency Cache
    v_result := jsonb_build_object(
        'success', TRUE,
        'transaction_id', v_tx_id,
        'subsidy_amount', v_subsidy,
        'warga_copay', v_copay,
        'message', 'Voucher berhasil ditebus dengan garansi zero double-spending'
    );

    INSERT INTO public.green_idempotency_keys (
        idempotency_key, scope, request_hash, response_payload, status_code
    ) VALUES (
        p_idempotency_key, 'VOUCHER_REDEEM', v_req_hash, v_result, 200
    ) ON CONFLICT (idempotency_key) DO NOTHING;

    RETURN v_result;
END;
$$ LANGUAGE plpgsql SECURITY DEFINER;

-- ==============================================================================
-- 3. ARSITEKTUR PRESIGNED URL STORAGE DIRECT UPLOAD (ANTI-CONNECTION-EXHAUSTION)
-- ==============================================================================
-- Fungsi membuat token presigned upload untuk upload biner foto C1 atau bukti sengketa
-- langsung ke Cloudflare R2 / S3 tanpa membebani connection pool database Supabase.
CREATE OR REPLACE FUNCTION public.green_fn_generate_presigned_upload_token(
    p_upload_type VARCHAR, -- 'C1_PLANO_PHOTO' atau 'DISPUTE_EVIDENCE'
    p_target_id VARCHAR,   -- tps_id atau incident_id
    p_file_extension VARCHAR DEFAULT 'webp'
)
RETURNS JSONB AS $$
DECLARE
    v_file_key TEXT;
    v_upload_url TEXT;
    v_expires_at BIGINT;
    v_secret_salt TEXT := 'GREEN_STORAGE_VAULT_HMAC_SECRET_2029';
    v_signature VARCHAR(64);
BEGIN
    v_expires_at := EXTRACT(EPOCH FROM CURRENT_TIMESTAMP)::BIGINT + 600; -- 10 Menit TTL

    -- Format File Key Terisolasi
    v_file_key := p_upload_type || '/' || TO_CHAR(CURRENT_TIMESTAMP, 'YYYYMMDD') || '/' || p_target_id || '_' || gen_random_uuid() || '.' || p_file_extension;

    -- HMAC Tanda Tangan Upload
    v_signature := encode(hmac((v_file_key || '|' || v_expires_at::TEXT)::bytea, v_secret_salt::bytea, 'sha256'), 'hex');

    -- Simulasi Target Endpoint R2 / S3 Storage Gateway
    v_upload_url := 'https://vault.greenos.darabaru.id/upload/' || v_file_key || '?expires=' || v_expires_at || '&signature=' || v_signature;

    RETURN jsonb_build_object(
        'success', TRUE,
        'file_key', v_file_key,
        'public_cdn_url', 'https://cdn.greenos.darabaru.id/' || v_file_key,
        'presigned_upload_url', v_upload_url,
        'expires_at', v_expires_at,
        'max_file_size_bytes', 1048576 -- Batas ketat: maksimal 1 MB (Wajib kompresi WebP di PWA)
    );
END;
$$ LANGUAGE plpgsql SECURITY DEFINER;

-- ==============================================================================
-- 4. CQRS PATTERN: MATERIALIZED VIEWS UNTUK DASHBOARD WAR ROOM SUPER CEPAT
-- ==============================================================================

-- A. Materialized View: Skor Sainte-Laguë & Defisit Real-Time
CREATE MATERIALIZED VIEW IF NOT EXISTS public.green_mv_sainte_lague_scoreboard AS
SELECT
    d.metric_id,
    d.party_name,
    d.target_seats,
    d.target_votes_total,
    d.baseline_votes_2024,
    d.current_verified_votes,
    d.deficit_remaining,
    d.daily_quota_required,
    d.threshold_seat_10_target,
    d.status,
    ROUND((d.current_verified_votes::DECIMAL / 3.0), 0) AS pkb_seat_2_divisor,
    GREATEST(0, d.threshold_seat_10_target - ROUND((d.current_verified_votes::DECIMAL / 3.0), 0)) AS gap_to_overtake_pdip,
    COUNT(DISTINCT h.kk_hash) AS total_households_secured,
    COUNT(DISTINCT v.voter_nik_hash) AS total_nik_enrolled,
    COUNT(DISTINCT CASE WHEN v.calculated_p_vote >= 0.70 THEN v.voter_nik_hash END) AS locked_tps_voters,
    CURRENT_TIMESTAMP AS cached_at
FROM public.green_sainte_lague_deficit d
LEFT JOIN public.green_households h ON TRUE
LEFT JOIN public.green_voter_cognitive_profiles v ON h.kk_hash = v.kk_hash
WHERE d.metric_id = 'BANTEN_III_2029'
GROUP BY d.metric_id, d.party_name, d.target_seats, d.target_votes_total, d.baseline_votes_2024,
         d.current_verified_votes, d.deficit_remaining, d.daily_quota_required, d.threshold_seat_10_target, d.status;

CREATE UNIQUE INDEX IF NOT EXISTS idx_mv_sainte_lague_pk ON public.green_mv_sainte_lague_scoreboard(metric_id);

-- B. Materialized View: Ringkasan Analitik Geotargeting 104 Kelurahan
CREATE MATERIALIZED VIEW IF NOT EXISTS public.green_mv_territory_analytics AS
SELECT
    t.kelurahan_id,
    t.city_name,
    t.kecamatan_name,
    t.kelurahan_name,
    t.total_dpt,
    t.total_tps,
    t.opportunity_score,
    t.zone_category,
    t.target_vote_quota,
    COALESCE(COUNT(DISTINCT h.kk_hash), 0) AS secured_households,
    COALESCE(COUNT(DISTINCT CASE WHEN v.calculated_p_vote >= 0.70 THEN v.voter_nik_hash END), 0) AS locked_voters,
    COALESCE(COUNT(DISTINCT w.warung_id), 0) AS active_warungs,
    CURRENT_TIMESTAMP AS cached_at
FROM public.green_territory_scoring t
LEFT JOIN public.green_households h ON t.kelurahan_id = h.kelurahan_id
LEFT JOIN public.green_voter_cognitive_profiles v ON h.kk_hash = v.kk_hash
LEFT JOIN public.green_warung_mitra w ON t.kelurahan_id = w.kelurahan_id AND w.is_active = TRUE
GROUP BY t.kelurahan_id, t.city_name, t.kecamatan_name, t.kelurahan_name, t.total_dpt, t.total_tps, t.opportunity_score, t.zone_category, t.target_vote_quota;

CREATE UNIQUE INDEX IF NOT EXISTS idx_mv_territory_pk ON public.green_mv_territory_analytics(kelurahan_id);

-- C. Fungsi Refresh Materialized View Tanpa Mengunci Tabel (CONCURRENTLY)
CREATE OR REPLACE FUNCTION public.green_rpc_refresh_war_room_views()
RETURNS JSONB AS $$
BEGIN
    REFRESH MATERIALIZED VIEW CONCURRENTLY public.green_mv_sainte_lague_scoreboard;
    REFRESH MATERIALIZED VIEW CONCURRENTLY public.green_mv_territory_analytics;

    RETURN jsonb_build_object(
        'success', TRUE,
        'refreshed_at', CURRENT_TIMESTAMP,
        'message', 'Materialized views war room berhasil di-refresh concurrently tanpa table lock'
    );
END;
$$ LANGUAGE plpgsql SECURITY DEFINER;

-- ==============================================================================
-- 5. RLS POLICIES UNTUK IDEMPOTENCY
-- ==============================================================================
ALTER TABLE public.green_idempotency_keys ENABLE ROW LEVEL SECURITY;

DROP POLICY IF EXISTS "Authenticated Full Access Idempotency" ON public.green_idempotency_keys;
CREATE POLICY "Authenticated Full Access Idempotency" ON public.green_idempotency_keys
    FOR ALL TO authenticated USING (TRUE);
