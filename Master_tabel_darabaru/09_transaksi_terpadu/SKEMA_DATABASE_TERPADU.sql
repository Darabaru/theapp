-- ============================================================================
-- ARSIP KONSEP LAMA — BUKAN SKEMA PILOT AKTIF / BUKAN PRODUCTION DDL
-- Rujukan aktif: E:/darabaru/sql/001_pilot_100_schema.sql
-- Tabel merchant, kader, DAUN, dan voucher di bawah tidak termasuk pilot.
-- SKEMA BASIS DATA TERPADU DARABARU (arsip historis v2.0)
-- Direktori: E:\darabaru\Master_tabel_darabaru\09_transaksi_terpadu\
-- Inisiator: Russell ("Sekretarus") - Strata Teritorial RT & Event-Sourced Ledger
-- ============================================================================

CREATE EXTENSION IF NOT EXISTS "uuid-ossp";

-- ----------------------------------------------------------------------------
-- 1. TABEL UTAMA PENGGUNA (WARGA / CONSUMER - STRATA RT)
-- ----------------------------------------------------------------------------
CREATE TABLE users_warga (
    warga_id UUID PRIMARY KEY DEFAULT uuid_generate_v4(),
    phone_number VARCHAR(15) UNIQUE NOT NULL,
    full_name VARCHAR(150) NOT NULL,
    avatar_url TEXT,
    selfie_verification_url TEXT,
    house_photo_url TEXT,
    household_cluster_id UUID,
    nik_hash CHAR(64) UNIQUE NOT NULL, -- SHA-256 Kriptografi Satu Arah (Cold Vault)
    no_kk_hash CHAR(64) NOT NULL,       -- SHA-256 Pengunci 1 KK 1 Kupon Sembako
    birth_date DATE NOT NULL,
    gender CHAR(1) CHECK (gender IN ('L', 'P')),
    marital_status VARCHAR(20) DEFAULT 'BELUM_MENIKAH',
    employment_status VARCHAR(30) DEFAULT 'PENGANGGURAN',
    workplace_sector VARCHAR(100),
    address_street TEXT NOT NULL,
    rt VARCHAR(3) NOT NULL,             -- Kunci Basis Teritorial (e.g. '001', '002', '003', '004')
    rw VARCHAR(3) NOT NULL DEFAULT '006', -- Klaster Blok D
    kelurahan VARCHAR(100) NOT NULL DEFAULT 'Cipondoh Indah',
    kecamatan VARCHAR(100) NOT NULL DEFAULT 'Cipondoh',
    city VARCHAR(100) DEFAULT 'Kota Tangerang',
    latitude DECIMAL(10, 8) NOT NULL,
    longitude DECIMAL(11, 8) NOT NULL,
    family_dependents_count INT DEFAULT 1,
    has_toddler_or_pregnant BOOLEAN DEFAULT FALSE,
    has_elderly BOOLEAN DEFAULT FALSE,
    is_mobility_impaired BOOLEAN DEFAULT FALSE,
    dtks_desil_status VARCHAR(20) DEFAULT 'NON_DTKS', -- DESIL_1, DESIL_2, DESIL_3, DESIL_4, NON_DTKS
    stunting_risk_status VARCHAR(30) DEFAULT 'NORMAL', -- NORMAL, RISIKO_STUNTING, STUNTING, BUMIL_KEK
    spm_pendidikan_flag VARCHAR(30) DEFAULT 'NONE',    -- NONE, IJAZAH_TERTAHAN, RAWAN_DO, PUTUS_SEKOLAH
    stbm_sanitation_flag BOOLEAN DEFAULT TRUE,
    emergency_contact_phone VARCHAR(15),
    personal_qr_secret VARCHAR(64) NOT NULL,
    referral_code VARCHAR(12) UNIQUE NOT NULL,
    referred_by_kader_code VARCHAR(20),                -- e.g. 'MAYANTI-RW06'
    daun_balance INT DEFAULT 0,                        -- Saldo voucher sembako warga
    verification_status VARCHAR(20) DEFAULT 'DRAFT',   -- DRAFT, VERIFIED_ELIGIBLE, DITOLAK
    verified_by_kader_id UUID,                         -- FK ke users_kader
    verification_timestamp TIMESTAMP WITH TIME ZONE,
    composite_vulnerability_score INT DEFAULT 0,       -- Skor Komposit 0-100 (Model 1)
    priority_tier VARCHAR(20) DEFAULT 'STANDARD',      -- RING_1_CRITICAL, RING_2_PRIORITY, STANDARD
    is_active BOOLEAN DEFAULT TRUE,
    created_at TIMESTAMP WITH TIME ZONE DEFAULT CURRENT_TIMESTAMP
);

-- ----------------------------------------------------------------------------
-- 2. TABEL PARTAI POLITIK VERIFIED (MASTER TENANT)
-- ----------------------------------------------------------------------------
CREATE TABLE parties_verified (
    party_id UUID PRIMARY KEY DEFAULT uuid_generate_v4(),
    party_official_name VARCHAR(150) NOT NULL,
    party_short_name VARCHAR(50) NOT NULL,
    party_ballot_number INT,
    logo_icon_url TEXT NOT NULL,
    primary_color_hex VARCHAR(7) DEFAULT '#FFCC00',
    dpd_city_name VARCHAR(100) DEFAULT 'DPD II Kota Tangerang',
    secretariat_address TEXT NOT NULL,
    lead_admin_phone VARCHAR(15) NOT NULL,
    is_master_tenant BOOLEAN DEFAULT TRUE,
    created_at TIMESTAMP WITH TIME ZONE DEFAULT CURRENT_TIMESTAMP
);

-- ----------------------------------------------------------------------------
-- 3. TABEL CALON DEWAN (MERCHANT KAMPANYE & FUNDER)
-- ----------------------------------------------------------------------------
CREATE TABLE users_calon_dewan (
    dewan_id UUID PRIMARY KEY DEFAULT uuid_generate_v4(),
    phone_number VARCHAR(15) UNIQUE NOT NULL,
    full_name_with_title VARCHAR(150) NOT NULL,
    popular_name VARCHAR(100),
    political_party_id UUID REFERENCES parties_verified(party_id),
    electoral_level VARCHAR(20) NOT NULL, -- DPRD_KOTA, DPRD_PROV, DPR_RI
    plain_level_title VARCHAR(100),       -- 'Dewan Urusan Kota Kita'
    dapil_name VARCHAR(150) NOT NULL,     -- 'Dapil 3 Kota Tangerang'
    dapil_covered_districts TEXT,         -- 'Kec. Cipondoh & Kec. Pinang'
    dapil_covered_villages JSONB,         -- Array nama kelurahan cakupan
    ballot_number INT,
    commission_focus VARCHAR(100),       -- 'Komisi IV: Beras & Posyandu'
    what_can_help_desc TEXT,              -- Bahasa rakyat apa yang bisa dibantu
    avatar_url TEXT NOT NULL,
    cover_banner_url TEXT,
    bio_summary VARCHAR(255),
    external_link_url TEXT,
    office_address_public TEXT,
    total_quota_purchased INT DEFAULT 0,
    total_quota_redeemed INT DEFAULT 0,
    total_unique_voters INT DEFAULT 0,
    service_rating_score DECIMAL(3, 2) DEFAULT 5.00,
    is_verified_candidate BOOLEAN DEFAULT TRUE,
    is_active BOOLEAN DEFAULT TRUE,
    created_at TIMESTAMP WITH TIME ZONE DEFAULT CURRENT_TIMESTAMP
);

-- ----------------------------------------------------------------------------
-- 4. TABEL KADER VERIFIKATOR (PETUGAS LAPANGAN - STRATA RT)
-- ----------------------------------------------------------------------------
CREATE TABLE users_kader (
    kader_id UUID PRIMARY KEY DEFAULT uuid_generate_v4(),
    phone_number VARCHAR(15) UNIQUE NOT NULL,
    full_name VARCHAR(150) NOT NULL,
    avatar_url TEXT,
    assigned_kelurahan VARCHAR(100) NOT NULL DEFAULT 'Cipondoh Indah',
    assigned_rw VARCHAR(3) NOT NULL DEFAULT '006',
    assigned_rt_list JSONB NOT NULL,     -- Array RT binaan: ["001", "002", "003", "004"]
    instrument_type VARCHAR(30) NOT NULL, -- POSYANDU_ILP, TPK_STUNTING, SPM_PENDIDIKAN_TGR, PSM_BANSOS_DTKS, STBM_RUMAH_SEHAT, DASAWISMA
    is_rw_coordinator BOOLEAN DEFAULT FALSE,
    badge_id_number VARCHAR(50) NOT NULL,
    referral_code VARCHAR(20) UNIQUE NOT NULL, -- e.g. 'MAYANTI-RW06'
    daun_wallet_balance INT DEFAULT 0,   -- Saldo token DAUN aktif (1 DAUN = Rp 1.000)
    total_daun_earned INT DEFAULT 0,     -- Akumulasi historis reward
    free_print_quota_monthly INT DEFAULT 50, -- Kuota cetak formulir gratis/bln di Hub Blok D
    prints_used_this_month INT DEFAULT 0,
    total_surveys_approved INT DEFAULT 0,
    total_surveys_rejected INT DEFAULT 0,
    supervisor_contact VARCHAR(100) DEFAULT 'Kasie Kemas Kelurahan Cipondoh Indah',
    is_active BOOLEAN DEFAULT TRUE,
    created_at TIMESTAMP WITH TIME ZONE DEFAULT CURRENT_TIMESTAMP
);

-- ----------------------------------------------------------------------------
-- 5. TABEL WARUNG MITRA UMKM (MERCHANT FISIK / AGENT)
-- ----------------------------------------------------------------------------
CREATE TABLE users_merchants (
    merchant_id UUID PRIMARY KEY DEFAULT uuid_generate_v4(),
    phone_number VARCHAR(15) UNIQUE NOT NULL,
    store_name VARCHAR(150) NOT NULL,
    owner_name VARCHAR(150) NOT NULL,
    owner_nik_hash CHAR(64),
    store_photo_url TEXT,
    address_text TEXT NOT NULL,
    rt VARCHAR(3) NOT NULL,
    rw VARCHAR(3) NOT NULL,
    kelurahan VARCHAR(100) NOT NULL DEFAULT 'Cipondoh Indah',
    kecamatan VARCHAR(100) NOT NULL DEFAULT 'Cipondoh',
    latitude DECIMAL(10, 8) NOT NULL,
    longitude DECIMAL(11, 8) NOT NULL,
    physical_stock_quota INT DEFAULT 0,
    wallet_balance_idr NUMERIC(14, 2) DEFAULT 0.00,
    bank_name VARCHAR(50),
    bank_account_number VARCHAR(50),
    bank_account_holder VARCHAR(150),
    total_packages_redeemed INT DEFAULT 0,
    is_store_open BOOLEAN DEFAULT TRUE,
    is_verified BOOLEAN DEFAULT TRUE,
    created_at TIMESTAMP WITH TIME ZONE DEFAULT CURRENT_TIMESTAMP
);

-- ----------------------------------------------------------------------------
-- 6. TABEL PROGRAM VOUCHER & BANSOS
-- ----------------------------------------------------------------------------
CREATE TABLE voucher_programs (
    program_id UUID PRIMARY KEY DEFAULT uuid_generate_v4(),
    dewan_id UUID REFERENCES users_calon_dewan(dewan_id) ON DELETE CASCADE,
    program_title VARCHAR(200) NOT NULL,
    item_description VARCHAR(150) NOT NULL, -- 'Beras Premium 5 Kg'
    unit_cost_idr NUMERIC(12, 2) NOT NULL,
    total_quota INT NOT NULL,
    remaining_quota INT NOT NULL,
    target_kelurahan VARCHAR(100) NOT NULL DEFAULT 'Cipondoh Indah',
    target_rt_list JSONB,                   -- Filter RT sasaran khusus
    is_family_restricted BOOLEAN DEFAULT TRUE,
    start_date DATE NOT NULL,
    end_date DATE NOT NULL,
    status VARCHAR(20) DEFAULT 'ACTIVE'
);

-- ----------------------------------------------------------------------------
-- 7. TABEL CIVIC TOLL GATE (MASUKAN ASPIRASI WAJIB SEBELUM KLAIM)
-- ----------------------------------------------------------------------------
CREATE TABLE civic_aspirations (
    aspiration_id UUID PRIMARY KEY DEFAULT uuid_generate_v4(),
    warga_id UUID REFERENCES users_warga(warga_id),
    dewan_id UUID REFERENCES users_calon_dewan(dewan_id),
    program_id UUID REFERENCES voucher_programs(program_id),
    relevance_rating VARCHAR(30) NOT NULL,
    aspiration_text TEXT NOT NULL, -- Wajib minimal 15 karakter
    submitted_at TIMESTAMP WITH TIME ZONE DEFAULT CURRENT_TIMESTAMP
);

-- ----------------------------------------------------------------------------
-- 8. TABEL KLAIM E-VOUCHER (TRANSAKSI TIKET BER-QR)
-- ----------------------------------------------------------------------------
CREATE TABLE claimed_vouchers (
    voucher_id UUID PRIMARY KEY DEFAULT uuid_generate_v4(),
    voucher_code VARCHAR(32) UNIQUE NOT NULL,
    program_id UUID REFERENCES voucher_programs(program_id),
    warga_id UUID REFERENCES users_warga(warga_id),
    household_cluster_id UUID,
    fulfillment_choice VARCHAR(20) NOT NULL, -- PICKUP_MERCHANT, DELIVERY_RELAWAN
    assigned_merchant_id UUID REFERENCES users_merchants(merchant_id),
    dynamic_qr_token VARCHAR(64) NOT NULL,
    claim_status VARCHAR(20) DEFAULT 'CLAIMED', -- CLAIMED, REDEEMED, DELIVERED, EXPIRED
    claimed_at TIMESTAMP WITH TIME ZONE DEFAULT CURRENT_TIMESTAMP,
    redeemed_at TIMESTAMP WITH TIME ZONE,
    expires_at TIMESTAMP WITH TIME ZONE NOT NULL
);

-- ----------------------------------------------------------------------------
-- ----------------------------------------------------------------------------
-- 8B. TABEL TUGAS PENGANTARAN BANTUAN (MODEL 2: ASSISTED DELIVERY)
-- ----------------------------------------------------------------------------
CREATE TABLE delivery_tasks (
    task_id UUID PRIMARY KEY DEFAULT uuid_generate_v4(),
    voucher_id UUID UNIQUE NOT NULL REFERENCES claimed_vouchers(voucher_id),
    citizen_name VARCHAR(150) NOT NULL,
    delivery_address TEXT NOT NULL,
    rt VARCHAR(3) NOT NULL,
    rw VARCHAR(3) NOT NULL DEFAULT '006',
    kelurahan VARCHAR(100) NOT NULL DEFAULT 'Cipondoh Indah',
    citizen_contact_phone VARCHAR(15) NOT NULL,
    emergency_contact_phone VARCHAR(15),
    assigned_officer_id UUID REFERENCES users_kader(kader_id),
    delivery_status VARCHAR(30) NOT NULL DEFAULT 'REQUESTED',
    -- Nilai: REQUESTED, QUEUED, ASSIGNED, DISPATCHED, HANDED_OVER, FAILED_REATTEMPT, CONFIRMED
    scheduled_date DATE,
    scheduled_window VARCHAR(50), -- 'Pagi (09.00 - 12.00)', 'Sore (14.00 - 17.00)'
    is_benefit_guaranteed BOOLEAN DEFAULT TRUE, -- Hak bantuan terkunci mutlak
    handed_over_at TIMESTAMP WITH TIME ZONE,
    received_by_relation VARCHAR(50), -- 'SENDIRI', 'PASANGAN', 'ANAK', 'TETANGGA_DIKUASAKAN'
    handover_proof_photo TEXT,
    delivery_notes TEXT,
    created_at TIMESTAMP WITH TIME ZONE DEFAULT CURRENT_TIMESTAMP
);

-- ----------------------------------------------------------------------------
-- 8C. TABEL REKAM TINDAKAN PETUGAS PENGANTARAN (OFFICER ACTION LOGS)
-- ----------------------------------------------------------------------------
CREATE TABLE officer_action_logs (
    log_id UUID PRIMARY KEY DEFAULT uuid_generate_v4(),
    task_id UUID NOT NULL REFERENCES delivery_tasks(task_id),
    officer_id UUID NOT NULL,
    action_type VARCHAR(50) NOT NULL, 
    -- Nilai: ASSIGN_OFFICER, RESCHEDULE, RECORD_DISPATCH, RECORD_HANDOVER, RECORD_ATTEMPT_FAILED, ESCALATE_SPECIAL_CASE
    reason_or_notes TEXT NOT NULL,
    performed_at TIMESTAMP WITH TIME ZONE DEFAULT CURRENT_TIMESTAMP
);

-- ----------------------------------------------------------------------------
-- 9. TABEL SURVEI LAPANGAN KADER (BEBAN PEMBUKTIAN)
-- ----------------------------------------------------------------------------
CREATE TABLE field_verifications (
    verification_id UUID PRIMARY KEY DEFAULT uuid_generate_v4(),
    warga_id UUID REFERENCES users_warga(warga_id),
    kader_id UUID REFERENCES users_kader(kader_id),
    visit_timestamp TIMESTAMP WITH TIME ZONE DEFAULT CURRENT_TIMESTAMP,
    is_approved BOOLEAN NOT NULL,
    rejection_reason TEXT,
    rejection_proof_photo TEXT,
    rt_confirmation_note TEXT
);

-- ----------------------------------------------------------------------------
-- 10. TABEL BUKU KAS GANDA TOKEN DAUN (EVENT-SOURCED MUTATION LEDGER)
-- ----------------------------------------------------------------------------
CREATE TABLE daun_ledger_transactions (
    tx_id UUID PRIMARY KEY DEFAULT uuid_generate_v4(),
    kader_id UUID REFERENCES users_kader(kader_id),
    warga_id UUID REFERENCES users_warga(warga_id),
    tx_type VARCHAR(10) CHECK (tx_type IN ('CREDIT', 'DEBIT')),
    amount_daun INT NOT NULL,
    trigger_event VARCHAR(50) NOT NULL, -- 'SURVEY_VERIFIED', 'REDEEM_GROCERY', 'REFERRAL_BONUS', 'DELIVERY_HANDOVER'
    reference_id VARCHAR(64),           -- UUID warga, ID voucher, atau ID program
    balance_after INT NOT NULL,
    notes TEXT,
    created_at TIMESTAMP WITH TIME ZONE DEFAULT CURRENT_TIMESTAMP
);

-- ----------------------------------------------------------------------------
-- 11. TABEL PENCAIRAN KAS WARGA & REKONSILIASI WARUNG (MERCHANT SETTLEMENTS)
-- ----------------------------------------------------------------------------
CREATE TABLE merchant_settlements (
    settlement_id UUID PRIMARY KEY DEFAULT uuid_generate_v4(),
    merchant_id UUID REFERENCES users_merchants(merchant_id),
    settlement_cycle_date DATE NOT NULL,
    total_packages_settled INT NOT NULL,
    total_amount_idr NUMERIC(14, 2) NOT NULL,
    payment_proof_url TEXT,
    transfer_bank_reference VARCHAR(100),
    settlement_status VARCHAR(20) DEFAULT 'PENDING', -- PENDING, TRANSFERRED, CONFIRMED
    processed_at TIMESTAMP WITH TIME ZONE DEFAULT CURRENT_TIMESTAMP
);

-- ----------------------------------------------------------------------------
-- 12. TABEL LOG CETAK FORMULIR FISIK HUB (PRINT STATION AUDIT)
-- ----------------------------------------------------------------------------
CREATE TABLE print_station_logs (
    print_id UUID PRIMARY KEY DEFAULT uuid_generate_v4(),
    kader_id UUID REFERENCES users_kader(kader_id),
    document_template_id VARCHAR(100) NOT NULL, -- 'DTKS_KEMENSOS', 'SPM_PENDIDIKAN', 'POSYANDU_ILP', 'STBM_DINKES'
    sheet_count INT DEFAULT 1,
    watermark_qr_code VARCHAR(64) NOT NULL,
    hub_location VARCHAR(100) DEFAULT 'DaraBaru Hub Blok D RW 06',
    printed_at TIMESTAMP WITH TIME ZONE DEFAULT CURRENT_TIMESTAMP
);

-- ----------------------------------------------------------------------------
-- 13. TABEL GUDANG TERISOLASI KREDENSIAL (AIR-GAPPED COLD VAULT)
-- ----------------------------------------------------------------------------
CREATE TABLE identity_vault_ktp (
    vault_id UUID PRIMARY KEY DEFAULT uuid_generate_v4(),
    warga_id UUID UNIQUE NOT NULL,
    raw_nik_encrypted BYTEA NOT NULL,
    ktp_photo_encrypted BYTEA NOT NULL,
    encryption_algorithm VARCHAR(20) DEFAULT 'AES-256-GCM',
    last_audited_at TIMESTAMP WITH TIME ZONE DEFAULT CURRENT_TIMESTAMP
);

-- ----------------------------------------------------------------------------
-- INDEKS PERFORMA & KUNCI TERITORIAL STRATA RT
-- ----------------------------------------------------------------------------
CREATE INDEX idx_warga_territory ON users_warga(kelurahan, rw, rt);
CREATE INDEX idx_warga_no_kk ON users_warga(no_kk_hash);
CREATE INDEX idx_kader_territory ON users_kader(assigned_kelurahan, assigned_rw);
CREATE INDEX idx_merchants_gps ON users_merchants(kelurahan, latitude, longitude);
CREATE INDEX idx_vouchers_user ON claimed_vouchers(warga_id, claim_status);
CREATE INDEX idx_ledger_kader ON daun_ledger_transactions(kader_id, created_at);

-- ----------------------------------------------------------------------------
-- 14. VIEW ANALITIK: AGREGAT TERITORIAL PER RT (MODEL 3: KLASTER-KE-KLASTER)
-- ----------------------------------------------------------------------------
CREATE OR REPLACE VIEW view_rt_territorial_aggregates AS
SELECT 
    kelurahan,
    rw,
    rt,
    COUNT(warga_id) AS total_kk_registered,
    SUM(family_dependents_count) AS total_estimated_souls,
    COUNT(CASE WHEN stunting_risk_status IN ('STUNTING', 'RISIKO_STUNTING') THEN 1 END) AS count_stunting_cases,
    COUNT(CASE WHEN spm_pendidikan_flag IN ('IJAZAH_TERTAHAN', 'PUTUS_SEKOLAH', 'RAWAN_DO') THEN 1 END) AS count_spm_education_issues,
    COUNT(CASE WHEN dtks_desil_status IN ('DESIL_1', 'DESIL_2') THEN 1 END) AS count_extreme_poverty_kk,
    COUNT(CASE WHEN is_mobility_impaired = TRUE THEN 1 END) AS count_disabled_elderly,
    COUNT(CASE WHEN priority_tier = 'RING_1_CRITICAL' THEN 1 END) AS count_ring1_critical_beneficiaries,
    SUM(daun_balance) AS total_daun_circulating_in_rt
FROM users_warga
WHERE is_active = TRUE
GROUP BY kelurahan, rw, rt;

-- ----------------------------------------------------------------------------
-- 15. VIEW ANALITIK: AUDIT PERFORMA KADER & INTEGRITAS LAPANGAN
-- ----------------------------------------------------------------------------
CREATE OR REPLACE VIEW view_kader_performance_audit AS
SELECT 
    k.kader_id,
    k.full_name,
    k.assigned_kelurahan,
    k.assigned_rw,
    k.assigned_rt_list,
    k.instrument_type,
    k.daun_wallet_balance,
    k.total_daun_earned,
    k.prints_used_this_month,
    k.total_surveys_approved,
    k.total_surveys_rejected,
    ROUND((k.total_surveys_approved::DECIMAL / NULLIF(k.total_surveys_approved + k.total_surveys_rejected, 0)) * 100, 2) AS approval_success_rate_pct
FROM users_kader k;
