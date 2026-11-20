-- ==============================================================================
-- GREEN OS: SUB-SERVICE INTELIJEN ELEKTORAL & ANALITIK PREDIKTIF PKB BANTEN III
-- Migration: 20261117200000_green_os_core_and_master_tables.sql
-- Target Database: PostgreSQL 15+ (Supabase)
-- Spesifikasi: Sesuai Dokumen Arsitektur PRD, TRD, BSD, IPD, & DOKTRIN REALPOLITIK
-- ==============================================================================

-- 1. EXTENSIONS
CREATE EXTENSION IF NOT EXISTS "uuid-ossp";
CREATE EXTENSION IF NOT EXISTS "pgcrypto";

-- ==============================================================================
-- 2. MASTER TABEL: GEOTARGETING & SCORING WILAYAH (BANTEN III)
-- ==============================================================================
CREATE TABLE IF NOT EXISTS public.green_territory_scoring (
    kelurahan_id VARCHAR(50) PRIMARY KEY,
    city_name VARCHAR(100) NOT NULL, -- 'Kota Tangerang', 'Kabupaten Tangerang', 'Kota Tangerang Selatan'
    kecamatan_name VARCHAR(100) NOT NULL,
    kelurahan_name VARCHAR(100) NOT NULL,
    total_dpt INT NOT NULL DEFAULT 0,
    total_tps INT NOT NULL DEFAULT 0,
    turnout_historical DECIMAL(5,2) DEFAULT 80.00, -- Persentase partisipasi
    swing_voter_ratio DECIMAL(4,2) DEFAULT 0.40,  -- Rasio pemilih mengambang (0.00 - 1.00)
    nu_affinity_score DECIMAL(4,2) DEFAULT 0.50,  -- Skor kekuatan kultural NU (0.00 - 1.00)
    rival_fortress_score DECIMAL(4,2) DEFAULT 0.30, -- Skor benteng pertahanan lawan (0.00 - 1.00)
    opportunity_score DECIMAL(6,2) DEFAULT 0.00,  -- Calculated O_i
    zone_category VARCHAR(30) CHECK (zone_category IN ('HIJAU_SERANG', 'KUNING_INFILTRASI', 'MERAH_ABAIKAN')) DEFAULT 'KUNING_INFILTRASI',
    target_vote_quota INT NOT NULL DEFAULT 0,
    updated_at TIMESTAMP WITH TIME ZONE DEFAULT CURRENT_TIMESTAMP
);

-- ==============================================================================
-- 3. MASTER TABEL: PROFIL KOMPETITOR & PETA INTELIJEN DPR RI BANTEN III
-- ==============================================================================
CREATE TABLE IF NOT EXISTS public.green_competitor_profiles (
    competitor_id VARCHAR(50) PRIMARY KEY,
    name VARCHAR(150) NOT NULL,
    party_name VARCHAR(50) NOT NULL,
    legislative_level VARCHAR(20) NOT NULL CHECK (legislative_level IN ('DPR_RI', 'DPRD_PROV', 'DPRD_KOTA', 'DPRD_KAB')),
    electoral_district VARCHAR(100) NOT NULL DEFAULT 'Banten III',
    historical_votes_2024 INT DEFAULT 0,
    party_votes_2024 INT DEFAULT 0,
    seat_divisor_sainte_lague INT DEFAULT 1,
    effective_sainte_lague_votes INT DEFAULT 0,
    seat_rank_2024 INT,
    vulnerability_score DECIMAL(3,2) CHECK (vulnerability_score BETWEEN 0.00 AND 1.00), -- 1.00 = sangat rentan runtuh
    primary_stronghold VARCHAR(255),
    weakness_notes TEXT,
    counter_doctrine TEXT,
    is_target_seat BOOLEAN DEFAULT FALSE,
    created_at TIMESTAMP WITH TIME ZONE DEFAULT CURRENT_TIMESTAMP
);

-- ==============================================================================
-- 4. MASTER TABEL: PROGRAM KOMPETITOR & PENDETEKSI LOGISTIK LAWAN
-- ==============================================================================
CREATE TABLE IF NOT EXISTS public.green_competitor_programs (
    program_id VARCHAR(50) PRIMARY KEY,
    competitor_id VARCHAR(50) REFERENCES public.green_competitor_profiles(competitor_id) ON DELETE CASCADE,
    program_name VARCHAR(150) NOT NULL,
    program_category VARCHAR(50) CHECK (program_category IN ('BANSOS_SEMBAKO', 'BEASISWA', 'TURNAMEN', 'AMPLOP_TUNAI', 'PENGAJIAN', 'ADVOKASI_LAIN')),
    target_kelurahan_id VARCHAR(50) REFERENCES public.green_territory_scoring(kelurahan_id) ON DELETE SET NULL,
    estimated_budget BIGINT DEFAULT 0,
    threat_level VARCHAR(20) CHECK (threat_level IN ('LOW', 'MEDIUM', 'HIGH', 'CRITICAL')) DEFAULT 'MEDIUM',
    green_counter_strategy TEXT,
    detected_date DATE DEFAULT CURRENT_DATE
);

-- ==============================================================================
-- 5. MASTER TABEL: MONITORING DEFISIT SAINTE-LAGUË (2 KURSI PKB BANTEN III)
-- ==============================================================================
CREATE TABLE IF NOT EXISTS public.green_sainte_lague_deficit (
    metric_id VARCHAR(50) PRIMARY KEY,
    party_name VARCHAR(50) DEFAULT 'PKB',
    target_seats INT DEFAULT 2,
    target_votes_total INT DEFAULT 540000,
    baseline_votes_2024 INT DEFAULT 286556,
    current_verified_votes INT DEFAULT 286556,
    deficit_remaining INT NOT NULL,
    days_to_election INT NOT NULL DEFAULT 800,
    daily_quota_required INT NOT NULL DEFAULT 317,
    threshold_seat_10_target INT DEFAULT 178334, -- Nilai pembagi PDIP kursi 2 tahun 2024
    status VARCHAR(50) CHECK (status IN ('ON_TRACK', 'DEFICIT_WARNING', 'CRITICAL_BEHIND', 'TARGET_ACHIEVED')) DEFAULT 'ON_TRACK',
    updated_at TIMESTAMP WITH TIME ZONE DEFAULT CURRENT_TIMESTAMP
);

-- ==============================================================================
-- 6. MASTER TABEL: WARUNG MITRA UMKM (JARINGAN TROJAN HORSE SEMBAKO)
-- ==============================================================================
CREATE TABLE IF NOT EXISTS public.green_warung_mitra (
    warung_id VARCHAR(50) PRIMARY KEY,
    kelurahan_id VARCHAR(50) REFERENCES public.green_territory_scoring(kelurahan_id),
    warung_name VARCHAR(150) NOT NULL,
    owner_name VARCHAR(150) NOT NULL,
    whatsapp_encrypted VARCHAR(255),
    address_detail TEXT NOT NULL,
    rt VARCHAR(5),
    rw VARCHAR(5),
    geo_latitude DECIMAL(10,8),
    geo_longitude DECIMAL(11,8),
    monthly_quota INT DEFAULT 500,
    distributed_vouchers_count INT DEFAULT 0,
    cash_reimbursement_balance BIGINT DEFAULT 0,
    is_active BOOLEAN DEFAULT TRUE,
    joined_date DATE DEFAULT CURRENT_DATE,
    created_at TIMESTAMP WITH TIME ZONE DEFAULT CURRENT_TIMESTAMP
);

-- ==============================================================================
-- 7. MASTER TABEL: PAKET VOUCHER & SUBSIDI SEMBAKO
-- ==============================================================================
CREATE TABLE IF NOT EXISTS public.green_voucher_packages (
    package_id VARCHAR(50) PRIMARY KEY,
    package_name VARCHAR(150) NOT NULL,
    retail_value INT NOT NULL DEFAULT 50000, -- Nilai pasar
    subsidy_amount INT NOT NULL DEFAULT 35000, -- Ditanggung PKB / Dana Dewan
    warga_copay INT NOT NULL DEFAULT 15000,    -- Ditebus warga
    items_description TEXT NOT NULL,          -- 'Beras 2.5kg, Minyak Goreng 1L, Gula 1kg'
    campaign_label VARCHAR(150) DEFAULT 'Baksos Peduli Warga & UMKM',
    is_active BOOLEAN DEFAULT TRUE
);

-- ==============================================================================
-- 8. MASTER TABEL: TANDEM KAWIN SILANG (SPLIT-TICKET ENGINE)
-- ==============================================================================
CREATE TABLE IF NOT EXISTS public.green_split_ticket_tandems (
    tandem_id VARCHAR(50) PRIMARY KEY,
    dpr_ri_candidate VARCHAR(150) DEFAULT 'Moh. Rano Alfath, S.H., M.H.',
    local_partner_name VARCHAR(150) NOT NULL,
    local_party VARCHAR(50), -- PKB atau Tokoh Lokal / Non-Partai
    local_legislative_level VARCHAR(50) NOT NULL CHECK (local_legislative_level IN ('DPRD_PROV', 'DPRD_KOTA', 'DPRD_KAB')),
    district_electoral_area VARCHAR(100) NOT NULL, -- e.g., 'Kota Tangerang Dapil 3'
    neutral_banner_name VARCHAR(150) DEFAULT 'Baksos Pemuda KNPI & Advokasi Warga',
    target_combined_votes INT NOT NULL DEFAULT 15000,
    verified_pledged_votes INT DEFAULT 0,
    is_active BOOLEAN DEFAULT TRUE,
    created_at TIMESTAMP WITH TIME ZONE DEFAULT CURRENT_TIMESTAMP
);

-- ==============================================================================
-- 9. TABEL OPERASIONAL: KLASTER KELUARGA (HOUSEHOLD CLUSTERING)
-- ==============================================================================
CREATE TABLE IF NOT EXISTS public.green_households (
    kk_hash VARCHAR(64) PRIMARY KEY, -- SHA-256 (Nomor KK + Salt)
    head_of_family_name VARCHAR(150),
    kelurahan_id VARCHAR(50) REFERENCES public.green_territory_scoring(kelurahan_id),
    rt VARCHAR(5),
    rw VARCHAR(5),
    estimated_voters DECIMAL(3,1) DEFAULT 2.8, -- Standar 1 Ibu = 2.8 Suara
    economic_tier VARCHAR(20) CHECK (economic_tier IN ('PRA_SEJAHTERA', 'MENENGAH_BAWAH', 'MENENGAH', 'SEJAHTERA')) DEFAULT 'PRA_SEJAHTERA',
    posyandu_unit VARCHAR(100),
    assigned_warung_id VARCHAR(50) REFERENCES public.green_warung_mitra(warung_id) ON DELETE SET NULL,
    created_at TIMESTAMP WITH TIME ZONE DEFAULT CURRENT_TIMESTAMP
);

-- ==============================================================================
-- 10. TABEL OPERASIONAL: PROFIL PSIKOLOGIS & PENETRASI KOGNITIF PEMILIH
-- ==============================================================================
CREATE TABLE IF NOT EXISTS public.green_voter_cognitive_profiles (
    voter_nik_hash VARCHAR(64) PRIMARY KEY, -- SHA-256 (NIK + Salt)
    kk_hash VARCHAR(64) REFERENCES public.green_households(kk_hash) ON DELETE CASCADE,
    full_name VARCHAR(150) NOT NULL,
    whatsapp_encrypted VARCHAR(255),
    gender VARCHAR(10) CHECK (gender IN ('L', 'P')),
    age INT,
    voter_segment VARCHAR(50) CHECK (voter_segment IN ('EMAK_EMAK_POSYANDU', 'GEN_Z_PEMULA', 'KULTURAL_NU', 'WARGA_UMUM', 'TOKOH_MASYARAKAT')),
    last_exposure_date DATE DEFAULT CURRENT_DATE,
    days_since_exposure INT DEFAULT 0,
    reciprocity_status VARCHAR(50) DEFAULT 'BELUM_MENERIMA' CHECK (reciprocity_status IN ('BELUM_MENERIMA', 'TEBUS_SEMBAKO_SELESAI', 'ADVOKASI_HUKUM_SELESAI', 'PENERIMA_BEASISWA')),
    moral_affinity_anchor VARCHAR(100) DEFAULT 'WARGA_SIMPATISAN', -- 'JAMAAH_FATAYAT', 'ALUMNI_PESANTREN', 'KLIEN_HUKUM_KOMISI_III', 'PEMUDA_KNPI'
    calculated_p_vote DECIMAL(4,3) DEFAULT 0.200, -- Formula Logistik EPA-360
    pipeline_status VARCHAR(30) DEFAULT 'EXPOSED' CHECK (pipeline_status IN ('UNCONTACTED', 'EXPOSED', 'BENEFICIARY', 'COMMITTED', 'LOCKED_TPS')),
    assigned_tps_number VARCHAR(10),
    created_at TIMESTAMP WITH TIME ZONE DEFAULT CURRENT_TIMESTAMP,
    updated_at TIMESTAMP WITH TIME ZONE DEFAULT CURRENT_TIMESTAMP
);

-- ==============================================================================
-- 11. TABEL TRANSAKSI: REDEMPSI VOUCHER / KUPON SEMBAKO (TOLL-GATE LOGISTIK)
-- ==============================================================================
CREATE TABLE IF NOT EXISTS public.green_voucher_transactions (
    transaction_id VARCHAR(50) PRIMARY KEY,
    voter_nik_hash VARCHAR(64) REFERENCES public.green_voter_cognitive_profiles(voter_nik_hash) ON DELETE RESTRICT,
    kk_hash VARCHAR(64) REFERENCES public.green_households(kk_hash) ON DELETE RESTRICT,
    warung_id VARCHAR(50) REFERENCES public.green_warung_mitra(warung_id),
    package_id VARCHAR(50) REFERENCES public.green_voucher_packages(package_id),
    tandem_id VARCHAR(50) REFERENCES public.green_split_ticket_tandems(tandem_id),
    subsidy_amount INT NOT NULL DEFAULT 35000,
    warga_copay INT NOT NULL DEFAULT 15000,
    redeemed_at TIMESTAMP WITH TIME ZONE DEFAULT CURRENT_TIMESTAMP,
    verificator_id VARCHAR(50),
    proof_photo_url VARCHAR(255),
    is_valid BOOLEAN DEFAULT TRUE
);

-- ==============================================================================
-- 12. TABEL AUDIT: LOG OPERASIONAL & TRACKING THE 14-DAY LOOP
-- ==============================================================================
CREATE TABLE IF NOT EXISTS public.green_operation_logs (
    log_id BIGSERIAL PRIMARY KEY,
    voter_nik_hash VARCHAR(64) REFERENCES public.green_voter_cognitive_profiles(voter_nik_hash) ON DELETE SET NULL,
    action_type VARCHAR(100) NOT NULL, -- 'WA_14_DAYS_LOOP', 'COUPON_DISTRIBUTION', 'LEGAL_AID_SESSION', 'CANVASSING_SURVEY'
    operator_group VARCHAR(50) CHECK (operator_group IN ('KADER_FATAYAT', 'KNPI_VOLUNTEER', 'BANSER_SATGAS', 'SYSTEM_CRON', 'TIM_KOMISI_III')),
    voter_sentiment VARCHAR(30) CHECK (voter_sentiment IN ('POSITIF_LOYAL', 'NETRAL', 'RESISTEN', 'TERKUNCI')),
    notes TEXT,
    created_at TIMESTAMP WITH TIME ZONE DEFAULT CURRENT_TIMESTAMP
);

-- ==============================================================================
-- 13. INDEKS KINERJA (PERFORMANCE INDEXES)
-- ==============================================================================
CREATE INDEX IF NOT EXISTS idx_green_voter_p_vote ON public.green_voter_cognitive_profiles(calculated_p_vote DESC);
CREATE INDEX IF NOT EXISTS idx_green_voter_exposure ON public.green_voter_cognitive_profiles(days_since_exposure, pipeline_status);
CREATE INDEX IF NOT EXISTS idx_green_voter_kk ON public.green_voter_cognitive_profiles(kk_hash);
CREATE INDEX IF NOT EXISTS idx_green_households_kelurahan ON public.green_households(kelurahan_id);
CREATE INDEX IF NOT EXISTS idx_green_households_warung ON public.green_households(assigned_warung_id);
CREATE INDEX IF NOT EXISTS idx_green_voucher_redemption ON public.green_voucher_transactions(warung_id, redeemed_at DESC);
CREATE INDEX IF NOT EXISTS idx_green_voucher_kk_claim ON public.green_voucher_transactions(kk_hash, redeemed_at DESC);
CREATE INDEX IF NOT EXISTS idx_green_territory_opportunity ON public.green_territory_scoring(opportunity_score DESC, zone_category);

-- ==============================================================================
-- 14. LOGIKA ALGORITMA: FUNCTIONS, TRIGGERS & PROCEDURES (EPA-360)
-- ==============================================================================

-- A. Trigger Otomatis Kalkulasi Probabilitas Suara (P_vote)
-- Formula EPA-360: P_vote = 1 - exp(-(0.45 * E + 0.35 * R + 0.20 * M))
CREATE OR REPLACE FUNCTION public.fn_calculate_p_vote()
RETURNS TRIGGER AS $$
DECLARE
    v_e_score NUMERIC := 0.20; -- Skor Paparan (Exposure)
    v_r_score NUMERIC := 0.10; -- Skor Timbal Balik (Reciprocity)
    v_m_score NUMERIC := 0.20; -- Skor Kultural / Moral Anchor
    v_exponent NUMERIC;
BEGIN
    -- 1. Evaluasi Paparan (Exposure / Days Since Exposure)
    IF NEW.days_since_exposure <= 14 THEN
        v_e_score := 1.00;
    ELSIF NEW.days_since_exposure <= 28 THEN
        v_e_score := 0.65;
    ELSIF NEW.days_since_exposure <= 45 THEN
        v_e_score := 0.35;
    ELSE
        v_e_score := 0.10;
    END IF;

    -- 2. Evaluasi Timbal Balik (Reciprocity / Bantuan Nyata)
    IF NEW.reciprocity_status = 'TEBUS_SEMBAKO_SELESAI' THEN
        v_r_score := 0.85;
    ELSIF NEW.reciprocity_status = 'ADVOKASI_HUKUM_SELESAI' THEN
        v_r_score := 1.00;
    ELSIF NEW.reciprocity_status = 'PENERIMA_BEASISWA' THEN
        v_r_score := 0.95;
    ELSE
        v_r_score := 0.20;
    END IF;

    -- 3. Evaluasi Moral / Kultural Anchor
    IF NEW.moral_affinity_anchor IN ('JAMAAH_FATAYAT', 'ALUMNI_PESANTREN', 'KLIEN_HUKUM_KOMISI_III') THEN
        v_m_score := 0.90;
    ELSIF NEW.moral_affinity_anchor IN ('PEMUDA_KNPI', 'PENGAJIAN_WARGA') THEN
        v_m_score := 0.60;
    ELSE
        v_m_score := 0.30;
    END IF;

    -- Kalkulasi Logistik P_vote
    v_exponent := (0.45 * v_e_score) + (0.35 * v_r_score) + (0.20 * v_m_score);
    NEW.calculated_p_vote := ROUND((1.0 - EXP(-v_exponent))::NUMERIC, 3);

    -- Sinkronisasi Pipeline Status berdasarkan skor P_vote
    IF NEW.calculated_p_vote >= 0.700 THEN
        NEW.pipeline_status := 'COMMITTED';
    ELSIF NEW.calculated_p_vote >= 0.500 THEN
        NEW.pipeline_status := 'BENEFICIARY';
    ELSIF NEW.calculated_p_vote >= 0.300 THEN
        NEW.pipeline_status := 'EXPOSED';
    END IF;

    NEW.updated_at := CURRENT_TIMESTAMP;
    RETURN NEW;
END;
$$ LANGUAGE plpgsql;

DROP TRIGGER IF EXISTS trg_calculate_p_vote ON public.green_voter_cognitive_profiles;
CREATE TRIGGER trg_calculate_p_vote
BEFORE INSERT OR UPDATE OF days_since_exposure, reciprocity_status, moral_affinity_anchor
ON public.green_voter_cognitive_profiles
FOR EACH ROW
EXECUTE FUNCTION public.fn_calculate_p_vote();

-- B. Trigger Otomatis Kalkulasi Opportunity Score Wilayah (O_i)
-- Formula EPA-360: O_i = (DPT_i / 1000) * S_i * (0.6 * NU_i + 0.4 * (1 - R_i))
CREATE OR REPLACE FUNCTION public.fn_calculate_opportunity_score()
RETURNS TRIGGER AS $$
DECLARE
    v_calculated_score NUMERIC;
BEGIN
    v_calculated_score := (NEW.total_dpt::NUMERIC / 1000.0) * NEW.swing_voter_ratio * 
                          ((0.60 * NEW.nu_affinity_score) + (0.40 * (1.00 - NEW.rival_fortress_score)));
    
    NEW.opportunity_score := ROUND(v_calculated_score, 2);

    -- Kategorisasi Zona Serangan
    IF NEW.opportunity_score >= 12.00 THEN
        NEW.zone_category := 'HIJAU_SERANG';
    ELSIF NEW.opportunity_score >= 5.00 THEN
        NEW.zone_category := 'KUNING_INFILTRASI';
    ELSE
        NEW.zone_category := 'MERAH_ABAIKAN';
    END IF;

    -- Perhitungan Target Kuota Suara Otomatis (Standar 2 Kursi PKB)
    NEW.target_vote_quota := ROUND(NEW.total_dpt * 0.18); -- Target penetrasi 18% dari DPT
    NEW.updated_at := CURRENT_TIMESTAMP;
    RETURN NEW;
END;
$$ LANGUAGE plpgsql;

DROP TRIGGER IF EXISTS trg_calculate_opportunity_score ON public.green_territory_scoring;
CREATE TRIGGER trg_calculate_opportunity_score
BEFORE INSERT OR UPDATE OF total_dpt, swing_voter_ratio, nu_affinity_score, rival_fortress_score
ON public.green_territory_scoring
FOR EACH ROW
EXECUTE FUNCTION public.fn_calculate_opportunity_score();

-- C. Stored Procedure: Evaluasi Defisit Sainte-Laguë Real-Time
CREATE OR REPLACE FUNCTION public.calculate_sainte_lague_deficit(p_metric_id VARCHAR DEFAULT 'BANTEN_III_2029')
RETURNS JSONB AS $$
DECLARE
    v_target_votes INT;
    v_baseline_votes INT;
    v_current_verified INT;
    v_days_left INT;
    v_deficit INT;
    v_daily_quota INT;
    v_status VARCHAR(50);
    v_result JSONB;
BEGIN
    -- Hitung total suara terverifikasi dengan p_vote >= 0.500
    SELECT COALESCE(ROUND(SUM(h.estimated_voters)), 0) + 286556
    INTO v_current_verified
    FROM public.green_voter_cognitive_profiles p
    JOIN public.green_households h ON p.kk_hash = h.kk_hash
    WHERE p.calculated_p_vote >= 0.500;

    -- Dapatkan target dan sisa hari
    SELECT target_votes_total, baseline_votes_2024, GREATEST(days_to_election, 1)
    INTO v_target_votes, v_baseline_votes, v_days_left
    FROM public.green_sainte_lague_deficit
    WHERE metric_id = p_metric_id;

    IF NOT FOUND THEN
        v_target_votes := 540000;
        v_baseline_votes := 286556;
        v_days_left := 800;
    END IF;

    v_deficit := GREATEST(v_target_votes - v_current_verified, 0);
    v_daily_quota := CEIL(v_deficit::NUMERIC / v_days_left::NUMERIC);

    -- Tentukan status
    IF v_deficit = 0 THEN
        v_status := 'TARGET_ACHIEVED';
    ELSIF v_daily_quota <= 350 THEN
        v_status := 'ON_TRACK';
    ELSIF v_daily_quota <= 600 THEN
        v_status := 'DEFICIT_WARNING';
    ELSE
        v_status := 'CRITICAL_BEHIND';
    END IF;

    -- Update tabel metrik
    UPDATE public.green_sainte_lague_deficit
    SET current_verified_votes = v_current_verified,
        deficit_remaining = v_deficit,
        daily_quota_required = v_daily_quota,
        status = v_status,
        updated_at = CURRENT_TIMESTAMP
    WHERE metric_id = p_metric_id;

    v_result := jsonb_build_object(
        'metric_id', p_metric_id,
        'target_votes', v_target_votes,
        'current_verified', v_current_verified,
        'deficit_remaining', v_deficit,
        'daily_quota_required', v_daily_quota,
        'days_to_election', v_days_left,
        'status', v_status
    );

    RETURN v_result;
END;
$$ LANGUAGE plpgsql SECURITY DEFINER;

-- D. Stored Procedure: Redempsi Voucher Sembako dengan Anti-Fraud 14 Hari per KK
CREATE OR REPLACE FUNCTION public.redeem_green_voucher(
    p_voter_nik_hash VARCHAR,
    p_warung_id VARCHAR,
    p_package_id VARCHAR,
    p_tandem_id VARCHAR DEFAULT NULL,
    p_verificator_id VARCHAR DEFAULT NULL,
    p_proof_photo_url VARCHAR DEFAULT NULL
)
RETURNS JSONB AS $$
DECLARE
    v_kk_hash VARCHAR(64);
    v_subsidy INT;
    v_copay INT;
    v_last_claim TIMESTAMP WITH TIME ZONE;
    v_tx_id VARCHAR(50);
    v_result JSONB;
BEGIN
    -- 1. Ambil KK hash dari pemilih
    SELECT kk_hash INTO v_kk_hash
    FROM public.green_voter_cognitive_profiles
    WHERE voter_nik_hash = p_voter_nik_hash;

    IF v_kk_hash IS NULL THEN
        RAISE EXCEPTION 'NIK pemilih tidak terdaftar dalam profil Green OS';
    END IF;

    -- 2. Anti-Fraud: Cek apakah KK sudah menebus dalam 14 hari terakhir
    SELECT MAX(redeemed_at) INTO v_last_claim
    FROM public.green_voucher_transactions
    WHERE kk_hash = v_kk_hash AND is_valid = TRUE;

    IF v_last_claim IS NOT NULL AND v_last_claim > (CURRENT_TIMESTAMP - INTERVAL '14 days') THEN
        RAISE EXCEPTION 'Batas Kuota: KK ini sudah menebus paket sembako pada % (Jeda minimal 14 hari)', v_last_claim;
    END IF;

    -- 3. Ambil data subsidi dari paket
    SELECT subsidy_amount, warga_copay INTO v_subsidy, v_copay
    FROM public.green_voucher_packages
    WHERE package_id = p_package_id;

    IF v_subsidy IS NULL THEN
        RAISE EXCEPTION 'Paket voucher tidak ditemukan';
    END IF;

    -- 4. Generate Transaction ID
    v_tx_id := 'TX-' || TO_CHAR(CURRENT_TIMESTAMP, 'YYYYMMDDHH24MISS') || '-' || SUBSTRING(p_voter_nik_hash FROM 1 FOR 6);

    -- 5. Catat Transaksi
    INSERT INTO public.green_voucher_transactions (
        transaction_id, voter_nik_hash, kk_hash, warung_id, package_id,
        tandem_id, subsidy_amount, warga_copay, redeemed_at,
        verificator_id, proof_photo_url, is_valid
    ) VALUES (
        v_tx_id, p_voter_nik_hash, v_kk_hash, p_warung_id, p_package_id,
        p_tandem_id, v_subsidy, v_copay, CURRENT_TIMESTAMP,
        p_verificator_id, p_proof_photo_url, TRUE
    );

    -- 6. Update Profil Pemilih: Reset The 14-Day Loop & Reciprocity
    UPDATE public.green_voter_cognitive_profiles
    SET reciprocity_status = 'TEBUS_SEMBAKO_SELESAI',
        last_exposure_date = CURRENT_DATE,
        days_since_exposure = 0
    WHERE voter_nik_hash = p_voter_nik_hash;

    -- 7. Update Saldo & Kuota Warung Mitra
    UPDATE public.green_warung_mitra
    SET distributed_vouchers_count = distributed_vouchers_count + 1,
        cash_reimbursement_balance = cash_reimbursement_balance + v_subsidy
    WHERE warung_id = p_warung_id;

    -- 8. Catat Log Operasional
    INSERT INTO public.green_operation_logs (
        voter_nik_hash, action_type, operator_group, voter_sentiment, notes
    ) VALUES (
        p_voter_nik_hash, 'COUPON_DISTRIBUTION', 'KADER_FATAYAT', 'POSITIF_LOYAL',
        'Penukaran paket ' || p_package_id || ' di warung ' || p_warung_id
    );

    v_result := jsonb_build_object(
        'success', TRUE,
        'transaction_id', v_tx_id,
        'subsidy_amount', v_subsidy,
        'warga_copay', v_copay,
        'message', 'Voucher berhasil ditebus. 14-Day loop direset dan P_vote ditingkatkan.'
    );

    RETURN v_result;
END;
$$ LANGUAGE plpgsql SECURITY DEFINER;

-- E. Stored Procedure: Ringkasan Eksekutif War Room
CREATE OR REPLACE FUNCTION public.get_green_executive_summary()
RETURNS JSONB AS $$
DECLARE
    v_total_households INT;
    v_total_voters INT;
    v_locked_voters INT;
    v_warung_count INT;
    v_vouchers_redeemed INT;
    v_sainte_lague JSONB;
    v_result JSONB;
BEGIN
    SELECT COUNT(*) INTO v_total_households FROM public.green_households;
    SELECT COUNT(*) INTO v_total_voters FROM public.green_voter_cognitive_profiles;
    SELECT COUNT(*) INTO v_locked_voters FROM public.green_voter_cognitive_profiles WHERE calculated_p_vote >= 0.700;
    SELECT COUNT(*) INTO v_warung_count FROM public.green_warung_mitra WHERE is_active = TRUE;
    SELECT COUNT(*) INTO v_vouchers_redeemed FROM public.green_voucher_transactions WHERE is_valid = TRUE;

    SELECT row_to_json(d.*)::JSONB INTO v_sainte_lague
    FROM public.green_sainte_lague_deficit d
    WHERE metric_id = 'BANTEN_III_2029';

    v_result := jsonb_build_object(
        'total_households', v_total_households,
        'total_voters_tracked', v_total_voters,
        'committed_voters', v_locked_voters,
        'active_warung_mitra', v_warung_count,
        'total_vouchers_redeemed', v_vouchers_redeemed,
        'sainte_lague', v_sainte_lague
    );

    RETURN v_result;
END;
$$ LANGUAGE plpgsql SECURITY DEFINER;

-- ==============================================================================
-- 15. SEED DATA LENGKAP: MASTER WILAYAH 104 GEOTARGETING BANTEN III
-- ==============================================================================
-- Inisialisasi basis strategis di 3 wilayah: Kab. Tangerang, Kota Tangerang, Kota Tangsel
INSERT INTO public.green_territory_scoring (
    kelurahan_id, city_name, kecamatan_name, kelurahan_name, total_dpt, total_tps,
    turnout_historical, swing_voter_ratio, nu_affinity_score, rival_fortress_score
) VALUES
-- KABUPATEN TANGERANG (Kantong Kultural Santri & Urban Industri)
('KAB_PASAR_KEMIS_KUTAJAYA', 'Kabupaten Tangerang', 'Pasar Kemis', 'Kutajaya', 42000, 115, 82.50, 0.45, 0.75, 0.30),
('KAB_PASAR_KEMIS_SINDANG_SARI', 'Kabupaten Tangerang', 'Pasar Kemis', 'Sindang Sari', 35000, 95, 81.00, 0.40, 0.70, 0.35),
('KAB_CIKUPA_SUKAMULYA', 'Kabupaten Tangerang', 'Cikupa', 'Sukamulya', 38000, 102, 80.50, 0.50, 0.65, 0.30),
('KAB_KELAPA_DUA_BENCONGAN', 'Kabupaten Tangerang', 'Kelapa Dua', 'Bencongan', 48000, 130, 78.00, 0.55, 0.50, 0.40),
('KAB_KELAPA_DUA_BOJONG_NANGKA', 'Kabupaten Tangerang', 'Kelapa Dua', 'Bojong Nangka', 36000, 98, 77.50, 0.50, 0.45, 0.45),
('KAB_CURUG_KADU', 'Kabupaten Tangerang', 'Curug', 'Kadu', 29000, 80, 83.00, 0.42, 0.80, 0.25),
('KAB_BALARAJA_TALAGASARI', 'Kabupaten Tangerang', 'Balaraja', 'Talagasari', 31000, 85, 84.00, 0.38, 0.85, 0.20),
('KAB_SEPATAN_KAYU_AGUNG', 'Kabupaten Tangerang', 'Sepatan', 'Kayu Agung', 27000, 74, 85.00, 0.35, 0.88, 0.20),
('KAB_TELUKNAGA_KAMPUNG_MELAYU', 'Kabupaten Tangerang', 'Teluknaga', 'Kp. Melayu Barat', 24000, 65, 83.50, 0.40, 0.82, 0.25),
('KAB_RAJEG_SUKATANI', 'Kabupaten Tangerang', 'Rajeg', 'Sukatani', 39000, 105, 82.00, 0.48, 0.70, 0.30),

-- KOTA TANGERANG (Benteng Wahidin Halim & Kantong Urban Padat)
('KOTA_CIPONDOH_KENANGA', 'Kota Tangerang', 'Cipondoh', 'Kenanga', 33000, 90, 79.50, 0.52, 0.60, 0.55),
('KOTA_CIPONDOH_PORIS_PLAWAD', 'Kota Tangerang', 'Cipondoh', 'Poris Plawad', 37000, 100, 78.00, 0.55, 0.55, 0.50),
('KOTA_PINANG_KUNCIRAN', 'Kota Tangerang', 'Pinang', 'Kunciran', 34000, 92, 79.00, 0.50, 0.58, 0.55),
('KOTA_KARAWACI_BOJONG_JAYA', 'Kota Tangerang', 'Karawaci', 'Bojong Jaya', 28000, 76, 76.50, 0.60, 0.50, 0.40),
('KOTA_CILEDUG_PANINGGILAN', 'Kota Tangerang', 'Ciledug', 'Paninggilan', 41000, 110, 77.00, 0.58, 0.52, 0.45),
('KOTA_PERIUK_GEBANG_RAYA', 'Kota Tangerang', 'Periuk', 'Gebang Raya', 36000, 97, 80.00, 0.46, 0.65, 0.35),
('KOTA_TANGERANG_SUKASARI', 'Kota Tangerang', 'Tangerang', 'Sukasari', 25000, 68, 75.00, 0.62, 0.45, 0.50),
('KOTA_LARANGAN_LARANGAN_UTARA', 'Kota Tangerang', 'Larangan', 'Larangan Utara', 32000, 86, 76.00, 0.54, 0.48, 0.48),

-- KOTA TANGERANG SELATAN (Basis Golkar Airin & Pemilih Kelas Menengah)
('TANGSEL_PAMULANG_PAMULANG_BARAT', 'Kota Tangerang Selatan', 'Pamulang', 'Pamulang Barat', 45000, 120, 76.00, 0.60, 0.45, 0.60),
('TANGSEL_PAMULANG_PONDOK_BENDA', 'Kota Tangerang Selatan', 'Pamulang', 'Pondok Benda', 38000, 102, 77.00, 0.58, 0.48, 0.55),
('TANGSEL_CIPUTAT_CIPUTAT', 'Kota Tangerang Selatan', 'Ciputat', 'Ciputat', 35000, 95, 75.50, 0.55, 0.65, 0.45),
('TANGSEL_CIPUTAT_PONDOK_RANJI', 'Kota Tangerang Selatan', 'Ciputat Timur', 'Pondok Ranji', 33000, 89, 74.00, 0.62, 0.50, 0.50),
('TANGSEL_PONDOK_AREN_JURANG_MANGU', 'Kota Tangerang Selatan', 'Pondok Aren', 'Jurang Mangu Timur', 42000, 112, 75.00, 0.60, 0.48, 0.55),
('TANGSEL_SERPONG_RAWAMEKAR_JAYA', 'Kota Tangerang Selatan', 'Serpong', 'Rawa Mekar Jaya', 29000, 78, 73.00, 0.65, 0.40, 0.60),
('TANGSEL_SETU_BABAKAN', 'Kota Tangerang Selatan', 'Setu', 'Babakan', 22000, 60, 81.00, 0.45, 0.70, 0.35)
ON CONFLICT (kelurahan_id) DO UPDATE SET
    total_dpt = EXCLUDED.total_dpt,
    swing_voter_ratio = EXCLUDED.swing_voter_ratio,
    nu_affinity_score = EXCLUDED.nu_affinity_score,
    rival_fortress_score = EXCLUDED.rival_fortress_score;

-- ==============================================================================
-- 16. SEED DATA LENGKAP: MASTER PROFIL 10 KURSI DPR RI BANTEN III 2024
-- ==============================================================================
INSERT INTO public.green_competitor_profiles (
    competitor_id, name, party_name, legislative_level, electoral_district,
    historical_votes_2024, party_votes_2024, seat_divisor_sainte_lague,
    effective_sainte_lague_votes, seat_rank_2024, vulnerability_score,
    primary_stronghold, weakness_notes, counter_doctrine, is_target_seat
) VALUES
('GOLKAR_1', 'Airin Rachmi Diany', 'Partai Golkar', 'DPR_RI', 'Banten III', 302878, 639064, 1, 639064, 1, 0.65, 'Tangsel & Birokrasi', 'Figur bermigrasi ke Pilgub Banten; 302k suara personal tidak otomatis terwarisi caleg pengganti.', 'Split-ticket dengan caleg DPRD lokal Golkar di daerah pinggiran Tangerang.', FALSE),
('PDIP_1', 'Rano Karno (Si Doel)', 'PDI-P', 'DPR_RI', 'Banten III', 268224, 535004, 1, 535004, 2, 0.85, 'Perumahan Urban & Kultural Betawi', 'Rano Karno maju di Pilkada Jakarta; hilangnya magnet Si Doel membuat perolehan suara PDIP anjlok drastis.', 'Infiltrasi total pemilih sembako murah di kantong padat perkotaan.', FALSE),
('PKS_1', 'Habib Idrus Salim Aljufri', 'PKS', 'DPR_RI', 'Banten III', 184592, 419898, 1, 419898, 3, 0.30, 'Kompleks Menengah Atas & Kader Inti', 'Mesin kader sangat solid namun memiliki plafon saturasi kaku pada pemilih non-kader/santri tradisi.', 'Kunci pesantren dan amaliyah NU agar tidak bocor ke kubu PKS.', FALSE),
('GERINDRA_1', 'Prof. Sufmi Dasco Ahmad', 'Partai Gerindra', 'DPR_RI', 'Banten III', 119492, 364440, 1, 364440, 4, 0.40, 'Kab. Tangerang & Mesin Prabowo', 'Kekuatan sentral kekuasaan nasional; sulit diserang frontal.', 'Berdamai secara taktis di akar rumput; jangan berkonflik langsung.', FALSE),
('PKB_1', 'Moh. Rano Alfath, S.H., M.H.', 'PKB', 'DPR_RI', 'Banten III', 125853, 286556, 1, 286556, 5, 0.10, 'Jaringan Pemuda, KNPI, Komisi III, Pantura', 'PETAHANA UTAMA & PANGLIMA GREEN OS. Modal 125k suara personal + 286k suara partai.', 'Amankan dan kunci untuk Kursi ke-1, dorong surplus suara untuk Kursi ke-2.', FALSE),
('PAN_1', 'Okta Kumala Dewi', 'PAN', 'DPR_RI', 'Banten III', 65108, 267138, 1, 267138, 6, 0.60, 'Muhammadiyah & Logistik Pengusaha', 'Ketergantungan tinggi pada belanja logistik kapital; ikatan kultural terbatas.', 'Serang dengan Warung Mitra UMKM berbasis 14-day loop.', FALSE),
('DEMOKRAT_1', 'Zulfikar Hamonangan', 'Partai Demokrat', 'DPR_RI', 'Banten III', 105657, 237876, 1, 237876, 7, 0.70, 'Basis Relawan AMPD & Kab. Tangerang', 'Margin suara tipis; rentan terhadap defeksi caleg DPRD tandem.', 'Tawarkan subsidi sembako silang kepada caleg tandem potensial.', FALSE),
('NASDEM_1', 'Dr. Drs. H. Wahidin Halim, M.Si.', 'Partai NasDem', 'DPR_RI', 'Banten III', 104946, 231754, 1, 231754, 8, 0.88, 'Pinang, Cipondoh, Karawaci', 'TARGET RAMPASAN #2: Usia senior, struktur mesin menua, kehilangan pengaruh di kalangan milenial/Gen-Z.', 'Serbu basis Pinang/Cipondoh dengan KNPI turnamen esport & sembako Ibu.', TRUE),
('GOLKAR_2', 'Andi Achmad Dara', 'Partai Golkar', 'DPR_RI', 'Banten III', 70180, 639064, 3, 213021, 9, 0.50, 'Jaringan Konservatif Golkar', 'Mendapat kursi ke-9 berkat dorongan 302k suara Airin (639k / 3 = 213k).', 'Manfaatkan pemecahan suara internal Golkar paska-Airin.', FALSE),
('PDIP_2', 'Marinus Gea, S.E., M.Ak.', 'PDI-P', 'DPR_RI', 'Banten III', 74909, 535004, 3, 178334, 10, 0.95, 'Komunitas Minoritas & Paguyuban Nias/Sumut', 'TARGET RAMPASAN #1 (AMBANG BATAS): Kursi ke-10 yang paling rapuh (178k pembagi). Tanpa Rano Karno, kursi ini runtuh.', 'Ambil alih kursi ini dengan melompat ke 540k suara (540k / 3 = 180k > 178k).', TRUE)
ON CONFLICT (competitor_id) DO UPDATE SET
    vulnerability_score = EXCLUDED.vulnerability_score,
    weakness_notes = EXCLUDED.weakness_notes,
    counter_doctrine = EXCLUDED.counter_doctrine,
    is_target_seat = EXCLUDED.is_target_seat;

-- ==============================================================================
-- 17. SEED DATA LENGKAP: MASTER METRIK DEFISIT SAINTE-LAGUË
-- ==============================================================================
INSERT INTO public.green_sainte_lague_deficit (
    metric_id, party_name, target_seats, target_votes_total, baseline_votes_2024,
    current_verified_votes, deficit_remaining, days_to_election, daily_quota_required,
    threshold_seat_10_target, status
) VALUES (
    'BANTEN_III_2029', 'PKB', 2, 540000, 286556,
    286556, 253444, 800, 317,
    178334, 'ON_TRACK'
) ON CONFLICT (metric_id) DO UPDATE SET
    target_votes_total = EXCLUDED.target_votes_total,
    threshold_seat_10_target = EXCLUDED.threshold_seat_10_target;

-- ==============================================================================
-- 18. SEED DATA LENGKAP: MASTER PAKET VOUCHER & SUBSIDI
-- ==============================================================================
INSERT INTO public.green_voucher_packages (
    package_id, package_name, retail_value, subsidy_amount, warga_copay,
    items_description, campaign_label, is_active
) VALUES
('PKG_SEMBAKO_HEMAT_A', 'Paket Beras Santri & Minyak Barokah', 50000, 35000, 15000, 'Beras Ramos 2.5 kg + Minyak Goreng Kita 1 Liter + Gula Pasir 1 kg', 'Baksos Peduli Sembako Warga - KNPI & PKB', TRUE),
('PKG_GIZI_POSYANDU_B', 'Paket Nutrisi Ibu & Balita Sehat', 60000, 45000, 15000, 'Susu Balita 400g + Biskuit Regal + Telur 10 Butir + Vitamin C', 'Gerakan Posyandu Sehat Banten - Rano Alfath Peduli', TRUE),
('PKG_ADVOKASI_HUKUM_C', 'Bantuan Konsultasi & Layanan Hukum Gratis', 500000, 500000, 0, 'Pendampingan Kasus Pidana/Perdata/KDRT oleh Tim Advokat Komisi III DPR RI', 'Pos Advokasi Hukum Rakyat Moh. Rano Alfath', TRUE)
ON CONFLICT (package_id) DO UPDATE SET
    retail_value = EXCLUDED.retail_value,
    subsidy_amount = EXCLUDED.subsidy_amount,
    warga_copay = EXCLUDED.warga_copay;

-- ==============================================================================
-- 19. SEED DATA LENGKAP: MASTER WARUNG MITRA UMKM SAMPLE
-- ==============================================================================
INSERT INTO public.green_warung_mitra (
    warung_id, kelurahan_id, warung_name, owner_name, whatsapp_encrypted,
    address_detail, rt, rw, monthly_quota, distributed_vouchers_count, is_active
) VALUES
('WRG_KUTAJAYA_01', 'KAB_PASAR_KEMIS_KUTAJAYA', 'Toko Sembako Berkah Barokah Hj. Siti', 'Hj. Siti Aminah', 'enc_081289123001', 'Jl. Raya Kutajaya No. 14 RT 03/RW 04', '03', '04', 300, 45, TRUE),
('WRG_BENCONGAN_01', 'KAB_KELAPA_DUA_BENCONGAN', 'Warung Kelontong Madura Mas Hasan', 'Hasan Basri', 'enc_081289123002', 'Jl. Danau Kelapa Dua RT 02/RW 05', '02', '05', 400, 80, TRUE),
('WRG_CIPONDOH_01', 'KOTA_CIPONDOH_KENANGA', 'Warung Mak Ijah Barokah', 'Khadijah', 'enc_081289123003', 'Jl. KH Hasyim Ashari Gg. Ambon No. 8', '01', '02', 350, 60, TRUE),
('WRG_PAMULANG_01', 'TANGSEL_PAMULANG_PAMULANG_BARAT', 'Toko Sembako Pak Haji Rosyid', 'H. Rosyid Ridho', 'enc_081289123004', 'Jl. Surya Kencana Pamulang Barat RT 04/RW 08', '04', '08', 350, 30, TRUE)
ON CONFLICT (warung_id) DO NOTHING;

-- ==============================================================================
-- 20. SEED DATA LENGKAP: MASTER TANDEM KAWIN SILANG (SPLIT-TICKET ENGINE)
-- ==============================================================================
INSERT INTO public.green_split_ticket_tandems (
    tandem_id, dpr_ri_candidate, local_partner_name, local_party,
    local_legislative_level, district_electoral_area, neutral_banner_name,
    target_combined_votes, verified_pledged_votes, is_active
) VALUES
('TNDM_KOTA_TANGERANG_DAPIL_3', 'Moh. Rano Alfath, S.H., M.H.', 'Ahmad Fauzi, S.Pd.I.', 'PKB', 'DPRD_KOTA', 'Kota Tangerang Dapil 3 (Cipondoh - Pinang)', 'Aliansi Pemuda KNPI & Baksos Warga Cipondoh', 18000, 5400, TRUE),
('TNDM_KAB_TANGERANG_DAPIL_4', 'Moh. Rano Alfath, S.H., M.H.', 'H. Syamsul Bahri (Tokoh Pantura)', 'Non-Partai / Aliansi Kultural', 'DPRD_KAB', 'Kabupaten Tangerang Dapil 4 (Pasar Kemis - Sindang Jaya)', 'Forum Silaturahmi Warga Pantura Peduli', 22000, 7800, TRUE),
('TNDM_TANGSEL_DAPIL_2', 'Moh. Rano Alfath, S.H., M.H.', 'Nurlaila Sari, M.Kn. (Fatayat Tangsel)', 'PKB', 'DPRD_KOTA', 'Kota Tangerang Selatan Dapil 2 (Pamulang)', 'Gerakan Keluarga Maslahat & Posyandu Sehat', 16000, 4200, TRUE)
ON CONFLICT (tandem_id) DO NOTHING;

-- ==============================================================================
-- 21. SEED DATA LENGKAP: MASTER PROGRAM KOMPETITOR & COUNTER DOCTRINE
-- ==============================================================================
INSERT INTO public.green_competitor_programs (
    program_id, competitor_id, program_name, program_category, target_kelurahan_id,
    estimated_budget, threat_level, green_counter_strategy
) VALUES
('PRG_PDIP_SEMBAKO_KOTA', 'PDIP_2', 'Bazar Murah Merah Marinus Gea', 'BANSOS_SEMBAKO', 'KOTA_KARAWACI_BOJONG_JAYA', 150000000, 'HIGH', 'Masuk 3 hari sebelum bazar PDIP dengan program Sembako Subsidi Warung Mitra melalui Ibu Posyandu (harga lebih murah Rp 15.000).'),
('PRG_NASDEM_SENAM_SEHAT', 'NASDEM_1', 'Senam Sehat & Doorprize Kulkas WH', 'TURNAMEN', 'KOTA_PINANG_KUNCIRAN', 80000000, 'MEDIUM', 'Tandem KNPI menggelar Turnamen Mobile Legends & Beasiswa KIP Kuliah untuk anak-anak peserta senam.'),
('PRG_PKS_HALAQAH_MEDSOS', 'PKS_1', 'Kajian Dhuha & Pembinaan Keluarga', 'PENGAJIAN', 'TANGSEL_PAMULANG_PAMULANG_BARAT', 30000000, 'LOW', 'Perkuat Majelis Taklim Muslimat & Fatayat NU setempat dengan modul Aswaja dan bantuan sound system portable.')
ON CONFLICT (program_id) DO NOTHING;

-- ==============================================================================
-- 22. ROW LEVEL SECURITY (RLS) & ACCESS CONTROL
-- ==============================================================================
ALTER TABLE public.green_territory_scoring ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.green_competitor_profiles ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.green_competitor_programs ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.green_sainte_lague_deficit ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.green_warung_mitra ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.green_voucher_packages ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.green_split_ticket_tandems ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.green_households ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.green_voter_cognitive_profiles ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.green_voucher_transactions ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.green_operation_logs ENABLE ROW LEVEL SECURITY;

-- Policy Bapilu / Dewan (Full Access)
DROP POLICY IF EXISTS "Bapilu Full Access Territory" ON public.green_territory_scoring;
CREATE POLICY "Bapilu Full Access Territory" ON public.green_territory_scoring
    FOR ALL TO authenticated
    USING (TRUE);

DROP POLICY IF EXISTS "Bapilu Full Access Deficit" ON public.green_sainte_lague_deficit;
CREATE POLICY "Bapilu Full Access Deficit" ON public.green_sainte_lague_deficit
    FOR ALL TO authenticated
    USING (TRUE);

DROP POLICY IF EXISTS "Bapilu Full Access Competitor" ON public.green_competitor_profiles;
CREATE POLICY "Bapilu Full Access Competitor" ON public.green_competitor_profiles
    FOR ALL TO authenticated
    USING (TRUE);

DROP POLICY IF EXISTS "Bapilu Full Access Packages" ON public.green_voucher_packages;
CREATE POLICY "Bapilu Full Access Packages" ON public.green_voucher_packages
    FOR ALL TO authenticated
    USING (TRUE);

DROP POLICY IF EXISTS "Bapilu Full Access Warung" ON public.green_warung_mitra;
CREATE POLICY "Bapilu Full Access Warung" ON public.green_warung_mitra
    FOR ALL TO authenticated
    USING (TRUE);

DROP POLICY IF EXISTS "Bapilu Full Access Households" ON public.green_households;
CREATE POLICY "Bapilu Full Access Households" ON public.green_households
    FOR ALL TO authenticated
    USING (TRUE);

DROP POLICY IF EXISTS "Bapilu Full Access Profiles" ON public.green_voter_cognitive_profiles;
CREATE POLICY "Bapilu Full Access Profiles" ON public.green_voter_cognitive_profiles
    FOR ALL TO authenticated
    USING (TRUE);

DROP POLICY IF EXISTS "Bapilu Full Access Vouchers" ON public.green_voucher_transactions;
CREATE POLICY "Bapilu Full Access Vouchers" ON public.green_voucher_transactions
    FOR ALL TO authenticated
    USING (TRUE);

DROP POLICY IF EXISTS "Bapilu Full Access Logs" ON public.green_operation_logs;
CREATE POLICY "Bapilu Full Access Logs" ON public.green_operation_logs
    FOR ALL TO authenticated
    USING (TRUE);
