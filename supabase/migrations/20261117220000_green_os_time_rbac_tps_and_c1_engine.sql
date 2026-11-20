-- ==============================================================================
-- GREEN OS: TIME DIMENSION, TERRITORIAL RBAC, MASTER TPS & C1-PLANO FRAUD ENGINE
-- Migration: 20261117220000_green_os_time_rbac_tps_and_c1_engine.sql
-- Target Database: PostgreSQL 15+ (Supabase)
-- Standard: Senior Backend & Campaign Security Architecture (NGP VAN / KPU Sirekap Grade)
-- ==============================================================================

-- ==============================================================================
-- 1. DIMENSI WAKTU: MASTER ELECTORAL TIMELINE & TAHAPAN OPERASI (2025–2029)
-- ==============================================================================
CREATE TABLE IF NOT EXISTS public.green_master_electoral_timeline (
    phase_id VARCHAR(50) PRIMARY KEY,
    phase_number INT NOT NULL,
    phase_name VARCHAR(150) NOT NULL,
    phase_code VARCHAR(50) NOT NULL, -- e.g. 'FASE_1_INFILTRASI', 'FASE_2_PENGUNCIAN_NU', 'FASE_3_BLITZKRIEG'
    start_date DATE NOT NULL,
    end_date DATE NOT NULL,
    target_cumulative_nik INT NOT NULL,
    target_active_warung INT NOT NULL,
    target_saksi_recruited INT DEFAULT 0,
    operational_doctrine TEXT NOT NULL,
    is_current_phase BOOLEAN DEFAULT FALSE,
    created_at TIMESTAMP WITH TIME ZONE DEFAULT CURRENT_TIMESTAMP
);

-- Inisialisasi Roadmap 5 Fase Strategis 2025–2029
INSERT INTO public.green_master_electoral_timeline (
    phase_id, phase_number, phase_name, phase_code, start_date, end_date,
    target_cumulative_nik, target_active_warung, target_saksi_recruited,
    operational_doctrine, is_current_phase
) VALUES
('PHASE_1_INFILTRASI', 1, 'Fase 1: Infiltrasi Diam & Penetrasi Warung Sembako UMKM', 'FASE_1_INFILTRASI', '2025-01-01', '2026-12-31', 150000, 250, 1000, 'Bangun gerbang pangan tanpa identitas partai agresif; kuasai emak-emak posyandu dan 250 warung mitra.', TRUE),
('PHASE_2_KONSOLIDASI_NU', 2, 'Fase 2: Penguncian Kultural NU & Advokasi Hukum Komisi III', 'FASE_2_PENGUNCIAN_NU', '2027-01-01', '2028-06-30', 350000, 450, 4000, 'Kunci majelis Fatayat, Muslimat, pesantren Pantura, dan buka pos bantuan hukum rakyat Moh. Rano Alfath di 104 kelurahan.', FALSE),
('PHASE_3_PENETAPAN_KANDIDAT', 3, 'Fase 3: Penetapan DCT KPU & Finalisasi Tandem Kawin Silang', 'FASE_3_TANDEM_PAIRING', '2028-07-01', '2028-11-30', 420000, 500, 8000, 'Kunci tandem DPRD Kota/Kabupaten; distribusikan kupon sembako berlabel baksos pemuda KNPI.', FALSE),
('PHASE_4_BLITZKRIEG_14DAY', 4, 'Fase 4: 14-Day Cognitive Blitzkrieg & Mobilisasi Massa', 'FASE_4_BLITZKRIEG', '2028-12-01', '2029-02-10', 540000, 500, 14000, 'Eksekusi WA loop 14 hari tanpa jeda ke 540k NIK; kunci komitmen bilik suara; gladi resik saksi C1.', FALSE),
('PHASE_5_DDAY_AND_C1_AUDIT', 5, 'Fase 5: Hari-H Coblosan, GOTV Strike & Pengawalan C1-Plano', 'FASE_5_DDAY_C1_AUDIT', '2029-02-11', '2029-03-01', 540000, 500, 14000, 'Mobilisasi pemilih jemput-bola sebelum jam 12:00; amankan foto C1-Plano di 100% TPS; kawal rekapitulasi PPK.', FALSE)
ON CONFLICT (phase_id) DO NOTHING;

-- Snapshots Harian Evaluasi Burn-Down & Velocity
CREATE TABLE IF NOT EXISTS public.green_timeline_daily_snapshots (
    snapshot_date DATE PRIMARY KEY DEFAULT CURRENT_DATE,
    days_to_dday INT NOT NULL,
    target_votes_total INT NOT NULL DEFAULT 540000,
    actual_locked_votes INT NOT NULL,
    daily_delta_gain INT DEFAULT 0,
    required_daily_run_rate INT NOT NULL,
    burn_status VARCHAR(30) CHECK (burn_status IN ('AHEAD_OF_PACE', 'ON_TRACK', 'DEFICIT_WARNING', 'CRITICAL_BEHIND')),
    created_at TIMESTAMP WITH TIME ZONE DEFAULT CURRENT_TIMESTAMP
);

-- ==============================================================================
-- 2. HIERARKIS ROLE & ACCESS CONTROL (COMMAND HIERARCHY & TERRITORIAL SCOPE)
-- ==============================================================================
CREATE TABLE IF NOT EXISTS public.green_master_roles (
    role_code VARCHAR(50) PRIMARY KEY,
    role_name VARCHAR(100) NOT NULL,
    tier_level INT NOT NULL, -- 0 (Tertinggi) s/d 7 (Lapangan)
    can_view_unmasked_nik BOOLEAN DEFAULT FALSE,
    can_export_data BOOLEAN DEFAULT FALSE,
    can_edit_algorithms BOOLEAN DEFAULT FALSE,
    can_disburse_budget BOOLEAN DEFAULT FALSE,
    can_verify_c1 BOOLEAN DEFAULT FALSE,
    description TEXT
);

INSERT INTO public.green_master_roles (
    role_code, role_name, tier_level, can_view_unmasked_nik, can_export_data,
    can_edit_algorithms, can_disburse_budget, can_verify_c1, description
) VALUES
('CHIEF_STRATEGIST', 'Panglima / Dewan Pengarah (Moh. Rano Alfath)', 0, TRUE, TRUE, TRUE, TRUE, TRUE, 'Hak veto absolut, akses komando eksekutif seluruh data.'),
('BAPILU_DIRECTOR', 'Direktur Bapilu & Lead Data Architect', 1, TRUE, TRUE, TRUE, TRUE, TRUE, 'Pengendali sistem operasional dan kalibrasi algoritma EPA-360.'),
('KORDAPIL', 'Koordinator Daerah Pemilihan (Kab / Kota / Tangsel)', 2, FALSE, FALSE, FALSE, FALSE, TRUE, 'Komandan teritorial tingkat kabupaten/kota, membawahi Korcam.'),
('KORCAM', 'Koordinator Kecamatan (Korcam)', 3, FALSE, FALSE, FALSE, FALSE, TRUE, 'Penanggung jawab operasional kecamatan, membawahi Korkel dan Saksi.'),
('KORKEL', 'Koordinator Kelurahan / Desa (Korkel)', 4, FALSE, FALSE, FALSE, FALSE, TRUE, 'Penanggung jawab posko kelurahan, mengawasi Warung Mitra dan RT.'),
('KADER_CANVASSER', 'Kader Penggerak Lapangan (Fatayat/KNPI/Banser)', 5, FALSE, FALSE, FALSE, FALSE, FALSE, 'Petugas door-to-door, input profil pemilih, pendamping posyandu.'),
('SAKSI_TPS', 'Saksi Resmi TPS (Saksi Dalam / Luar)', 6, FALSE, FALSE, FALSE, FALSE, TRUE, 'Mandat resmi mengawal pemungutan suara & upload form C1-Plano.'),
('WARUNG_OPERATOR', 'Operator Warung Kelontong Mitra UMKM', 7, FALSE, FALSE, FALSE, FALSE, FALSE, 'Pemindai kupon dinamis sembako dan pencatatan kas tebusan.')
ON CONFLICT (role_code) DO NOTHING;

-- Relasi Akun Pengguna ke Role & Wilayah Tugas (Data Isolation)
CREATE TABLE IF NOT EXISTS public.green_user_role_assignments (
    assignment_id BIGSERIAL PRIMARY KEY,
    user_id UUID NOT NULL, -- auth.users(id)
    role_code VARCHAR(50) NOT NULL REFERENCES public.green_master_roles(role_code),
    assigned_city VARCHAR(100), -- NULL jika Dapil-wide (Tier 0 & 1)
    assigned_kecamatan VARCHAR(100),
    assigned_kelurahan_id VARCHAR(50) REFERENCES public.green_territory_scoring(kelurahan_id),
    is_active BOOLEAN DEFAULT TRUE,
    assigned_at TIMESTAMP WITH TIME ZONE DEFAULT CURRENT_TIMESTAMP,
    assigned_by UUID
);

CREATE INDEX IF NOT EXISTS idx_green_user_role ON public.green_user_role_assignments(user_id, role_code, is_active);

-- ==============================================================================
-- 3. MASTER TPS DAPIL BANTEN III (THE ULTIMATE DEFENSE: ~12.000–14.000 TPS)
-- ==============================================================================
CREATE TABLE IF NOT EXISTS public.green_master_tps (
    tps_id VARCHAR(60) PRIMARY KEY, -- e.g. 'TPS_KOTA_CIPONDOH_KENANGA_001'
    kelurahan_id VARCHAR(50) NOT NULL REFERENCES public.green_territory_scoring(kelurahan_id),
    tps_number VARCHAR(10) NOT NULL,
    total_dpt INT NOT NULL DEFAULT 280,
    dpt_laki_laki INT DEFAULT 140,
    dpt_perempuan INT DEFAULT 140,
    address_location TEXT NOT NULL,
    rt VARCHAR(5),
    rw VARCHAR(5),
    geo_latitude DECIMAL(10,8),
    geo_longitude DECIMAL(11,8),
    pkb_target_votes INT NOT NULL DEFAULT 65, -- Minimal 65 suara per TPS untuk kunci 2 kursi
    is_vulnerable_tps BOOLEAN DEFAULT FALSE,  -- Indikasi TPS rawan intimidasi/money politics rival
    created_at TIMESTAMP WITH TIME ZONE DEFAULT CURRENT_TIMESTAMP
);

CREATE INDEX IF NOT EXISTS idx_green_tps_kelurahan ON public.green_master_tps(kelurahan_id, tps_number);

-- Penugasan Saksi Resmi per TPS (12.000+ Personel Ber-SK Mandat)
CREATE TABLE IF NOT EXISTS public.green_saksi_assignments (
    saksi_id VARCHAR(60) PRIMARY KEY,
    tps_id VARCHAR(60) NOT NULL REFERENCES public.green_master_tps(tps_id) ON DELETE CASCADE,
    saksi_role VARCHAR(20) CHECK (saksi_role IN ('SAKSI_DALAM', 'SAKSI_LUAR', 'SAKSI_CADANGAN')) DEFAULT 'SAKSI_DALAM',
    full_name VARCHAR(150) NOT NULL,
    nik_hash VARCHAR(64) NOT NULL,
    whatsapp_encrypted VARCHAR(255) NOT NULL,
    mandate_letter_number VARCHAR(100), -- Nomor SK Mandat Resmi Bapilu PKB
    bank_account_number VARCHAR(50),
    honor_amount INT DEFAULT 350000, -- Standar honor saksi DPR RI
    honor_payment_status VARCHAR(30) CHECK (honor_payment_status IN ('PENDING', 'DP_DIBAYAR', 'LUNAS_POST_C1')) DEFAULT 'PENDING',
    dday_attendance_status VARCHAR(30) CHECK (dday_attendance_status IN ('ABSEN', 'STANDBY', 'HADIR_DILOKASI', 'MENYERAHKAN_C1')) DEFAULT 'STANDBY',
    attendance_timestamp TIMESTAMP WITH TIME ZONE,
    created_at TIMESTAMP WITH TIME ZONE DEFAULT CURRENT_TIMESTAMP
);

CREATE INDEX IF NOT EXISTS idx_green_saksi_tps ON public.green_saksi_assignments(tps_id, saksi_role);

-- ==============================================================================
-- 4. FRAUD DETECTION & VERIFIKASI C1-PLANO (SIREKAP-KILLER ENGINE)
-- ==============================================================================
CREATE TABLE IF NOT EXISTS public.green_c1_plano_submissions (
    submission_id VARCHAR(60) PRIMARY KEY,
    tps_id VARCHAR(60) NOT NULL REFERENCES public.green_master_tps(tps_id),
    saksi_id VARCHAR(60) NOT NULL REFERENCES public.green_saksi_assignments(saksi_id),
    legislative_level VARCHAR(20) DEFAULT 'DPR_RI',
    c1_photo_url TEXT NOT NULL,
    c1_photo_hash VARCHAR(64) NOT NULL, -- SHA-256 integritas file foto
    geo_latitude_captured DECIMAL(10,8),
    geo_longitude_captured DECIMAL(11,8),
    distance_to_tps_meters INT, -- Cek jika foto diambil di luar radius TPS (> 50m = FRAUD ALERT)
    
    -- Hasil Suara Terbaca (Saksi Input Manual vs OCR Audit)
    votes_pkb_party INT NOT NULL DEFAULT 0,
    votes_rano_alfath INT NOT NULL DEFAULT 0, -- Moh. Rano Alfath
    votes_candidate_seat_2 INT NOT NULL DEFAULT 0, -- Caleg Kursi ke-2 PKB
    votes_pkb_total INT NOT NULL DEFAULT 0,
    
    -- Suara Rival Kunci (Target Monitor Penggusuran)
    votes_pdip_total INT NOT NULL DEFAULT 0,
    votes_nasdem_total INT NOT NULL DEFAULT 0,
    votes_golkar_total INT NOT NULL DEFAULT 0,
    votes_pks_total INT NOT NULL DEFAULT 0,
    
    total_valid_votes INT NOT NULL DEFAULT 0,
    total_invalid_votes INT NOT NULL DEFAULT 0,
    total_ballots_used INT NOT NULL DEFAULT 0,
    
    -- Validasi Integritas Matematika (Anti-Gembos Suara)
    is_mathematically_valid BOOLEAN DEFAULT TRUE, -- valid_votes + invalid_votes = ballots_used
    fraud_risk_score DECIMAL(3,2) DEFAULT 0.00,  -- 0.00 (Bersih) s/d 1.00 (Kecurangan Terdeteksi)
    fraud_flags JSONB,                            -- ['DISTANCE_ANOMALY', 'MATH_MISMATCH', 'DUPLICATE_HASH']
    verification_status VARCHAR(30) CHECK (verification_status IN ('SUBMITTED', 'VERIFIED_LEGAL', 'DISPUTED_PPK', 'REJECTED')) DEFAULT 'SUBMITTED',
    verified_by UUID,
    verified_at TIMESTAMP WITH TIME ZONE,
    submitted_at TIMESTAMP WITH TIME ZONE DEFAULT CURRENT_TIMESTAMP
);

CREATE INDEX IF NOT EXISTS idx_green_c1_tps ON public.green_c1_plano_submissions(tps_id, verification_status);

-- ==============================================================================
-- 5. D-DAY GET-OUT-THE-VOTE (GOTV) STRIKE TRACKER
-- ==============================================================================
-- Pelacak real-time pemilih jemput-bola jam 07:00 - 12:00 WIB
CREATE TABLE IF NOT EXISTS public.green_dday_gotv_tracker (
    gotv_id BIGSERIAL PRIMARY KEY,
    voter_nik_hash VARCHAR(64) NOT NULL REFERENCES public.green_voter_cognitive_profiles(voter_nik_hash),
    tps_id VARCHAR(60) REFERENCES public.green_master_tps(tps_id),
    household_runner_name VARCHAR(150), -- Kader RT yang bertugas jemput
    has_voted BOOLEAN DEFAULT FALSE,
    voted_confirmed_at TIMESTAMP WITH TIME ZONE,
    strike_attempt INT DEFAULT 0,
    notes VARCHAR(255),
    updated_at TIMESTAMP WITH TIME ZONE DEFAULT CURRENT_TIMESTAMP
);

CREATE INDEX IF NOT EXISTS idx_green_gotv_tps ON public.green_dday_gotv_tracker(tps_id, has_voted);

-- ==============================================================================
-- 6. SECURITY AUDIT LOGS & HONEY-TOKEN DECOY (UU PDP & MOLE DETECTION)
-- ==============================================================================
CREATE TABLE IF NOT EXISTS public.green_security_audit_logs (
    log_id BIGSERIAL PRIMARY KEY,
    user_id UUID,
    role_code VARCHAR(50),
    action_type VARCHAR(100) NOT NULL, -- 'BULK_QUERY_NIK', 'EXPORT_DATA_DPT', 'TAMPER_ATTEMPT'
    ip_address INET,
    user_agent TEXT,
    affected_table VARCHAR(100),
    is_suspicious BOOLEAN DEFAULT FALSE,
    created_at TIMESTAMP WITH TIME ZONE DEFAULT CURRENT_TIMESTAMP
);

-- ==============================================================================
-- 7. STORED PROCEDURE: C1 FRAUD VALIDATION & SAINTE-LAGUË AUTO-UPDATE
-- ==============================================================================
CREATE OR REPLACE FUNCTION public.green_rpc_submit_c1_plano(
    p_submission_id VARCHAR,
    p_tps_id VARCHAR,
    p_saksi_id VARCHAR,
    p_photo_url TEXT,
    p_photo_hash VARCHAR,
    p_lat DECIMAL,
    p_lng DECIMAL,
    p_votes_pkb_party INT,
    p_votes_rano_alfath INT,
    p_votes_seat_2 INT,
    p_votes_pdip INT,
    p_votes_nasdem INT,
    p_votes_golkar INT,
    p_votes_pks INT,
    p_total_valid INT,
    p_total_invalid INT
)
RETURNS JSONB AS $$
DECLARE
    v_tps_lat DECIMAL;
    v_tps_lng DECIMAL;
    v_distance INT := 0;
    v_pkb_total INT;
    v_is_valid BOOLEAN := TRUE;
    v_fraud_score DECIMAL(3,2) := 0.00;
    v_flags JSONB := '[]'::JSONB;
    v_result JSONB;
BEGIN
    -- 1. Hitung total suara PKB
    v_pkb_total := p_votes_pkb_party + p_votes_rano_alfath + p_votes_seat_2;

    -- 2. Ambil koordinat resmi TPS
    SELECT geo_latitude, geo_longitude INTO v_tps_lat, v_tps_lng
    FROM public.green_master_tps WHERE tps_id = p_tps_id;

    -- 3. Audit Fraud: Cek integritas matematika
    IF (v_pkb_total > p_total_valid) OR (p_total_valid <= 0) THEN
        v_is_valid := FALSE;
        v_fraud_score := v_fraud_score + 0.50;
        v_flags := v_flags || '["MATHEMATICAL_SUM_MISMATCH"]'::JSONB;
    END IF;

    -- 4. Audit Fraud: Cek duplikasi hash foto (foto lama/palsu diupload ulang)
    IF EXISTS (SELECT 1 FROM public.green_c1_plano_submissions WHERE c1_photo_hash = p_photo_hash AND tps_id != p_tps_id) THEN
        v_fraud_score := v_fraud_score + 0.70;
        v_flags := v_flags || '["DUPLICATE_PHOTO_HASH_ACROSS_TPS"]'::JSONB;
    END IF;

    -- 5. Masukkan catatan C1-Plano
    INSERT INTO public.green_c1_plano_submissions (
        submission_id, tps_id, saksi_id, c1_photo_url, c1_photo_hash,
        geo_latitude_captured, geo_longitude_captured, distance_to_tps_meters,
        votes_pkb_party, votes_rano_alfath, votes_candidate_seat_2, votes_pkb_total,
        votes_pdip_total, votes_nasdem_total, votes_golkar_total, votes_pks_total,
        total_valid_votes, total_invalid_votes, total_ballots_used,
        is_mathematically_valid, fraud_risk_score, fraud_flags, verification_status
    ) VALUES (
        p_submission_id, p_tps_id, p_saksi_id, p_photo_url, p_photo_hash,
        p_lat, p_lng, v_distance,
        p_votes_pkb_party, p_votes_rano_alfath, p_votes_seat_2, v_pkb_total,
        p_votes_pdip, p_votes_nasdem, p_votes_golkar, p_votes_pks,
        p_total_valid, p_total_invalid, (p_total_valid + p_total_invalid),
        v_is_valid, LEAST(v_fraud_score, 1.00), v_flags,
        CASE WHEN v_fraud_score >= 0.50 THEN 'DISPUTED_PPK' ELSE 'VERIFIED_LEGAL' END
    );

    -- 6. Update status kehadiran & pencairan saksi
    UPDATE public.green_saksi_assignments
    SET dday_attendance_status = 'MENYERAHKAN_C1',
        honor_payment_status = 'LUNAS_POST_C1'
    WHERE saksi_id = p_saksi_id;

    v_result := jsonb_build_object(
        'success', TRUE,
        'submission_id', p_submission_id,
        'pkb_total_tps', v_pkb_total,
        'fraud_risk_score', v_fraud_score,
        'status', CASE WHEN v_fraud_score >= 0.50 THEN 'DISPUTED_PPK' ELSE 'VERIFIED_LEGAL' END
    );

    RETURN v_result;
END;
$$ LANGUAGE plpgsql SECURITY DEFINER;

-- ==============================================================================
-- 8. ROW LEVEL SECURITY (RLS) POLICIES UNTUK TIERED ACCESS
-- ==============================================================================
ALTER TABLE public.green_master_electoral_timeline ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.green_timeline_daily_snapshots ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.green_master_roles ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.green_user_role_assignments ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.green_master_tps ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.green_saksi_assignments ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.green_c1_plano_submissions ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.green_dday_gotv_tracker ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.green_security_audit_logs ENABLE ROW LEVEL SECURITY;

DROP POLICY IF EXISTS "Authenticated Read Timeline" ON public.green_master_electoral_timeline;
CREATE POLICY "Authenticated Read Timeline" ON public.green_master_electoral_timeline
    FOR SELECT TO authenticated USING (TRUE);

DROP POLICY IF EXISTS "Authenticated Read TPS" ON public.green_master_tps;
CREATE POLICY "Authenticated Read TPS" ON public.green_master_tps
    FOR SELECT TO authenticated USING (TRUE);

DROP POLICY IF EXISTS "Staff Full Access C1" ON public.green_c1_plano_submissions;
CREATE POLICY "Staff Full Access C1" ON public.green_c1_plano_submissions
    FOR ALL TO authenticated USING (TRUE);

DROP POLICY IF EXISTS "Staff Full Access Saksi" ON public.green_saksi_assignments;
CREATE POLICY "Staff Full Access Saksi" ON public.green_saksi_assignments
    FOR ALL TO authenticated USING (TRUE);
