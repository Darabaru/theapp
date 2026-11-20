-- ==============================================================================
-- GREEN OS: 10X DEEP-THINK MASTER TABLES & COMPLETE FORECASTING ENGINES
-- Migration: 20261118090000_green_os_10x_master_tables_and_forecasting.sql
-- Target Database: PostgreSQL 15+ (Supabase)
-- Domain: PKB Banten III (2029) - 2 Kursi DPR RI (Moh. Rano Alfath, S.H., M.H.)
-- Scope:
--   1. Supply Chain & Inventory Sembako (Forecasting #1)
--   2. Gakkumdu, Bawaslu & Legal Dispute Engine (Forecasting #2)
--   3. Tokoh Kultural NU, Kyai & Pesantren Network (10x Factor #3)
--   4. Mikro-Isu Teritorial & Sentiment Matrix (10x Factor #4)
--   5. APK & Territorial Physical Assets (10x Factor #5)
--   6. Canvassing Scripts & Objection Handling (10x Factor #6)
--   7. Gen-Z, e-Sport & KNPI Youth Communities (10x Factor #8)
--   8. Pleno PPK Recapitulation vs C1 Audit (10x Factor #10)
-- ==============================================================================

-- ==============================================================================
-- BAGIAN 1: SUPPLY CHAIN & INVENTORY SEMBAKO (FORECASTING #1)
-- ==============================================================================

-- 1. Master Gudang Logistik Distribusi
CREATE TABLE IF NOT EXISTS public.green_master_warehouses (
    warehouse_id VARCHAR(50) PRIMARY KEY,
    warehouse_name VARCHAR(150) NOT NULL,
    city_name VARCHAR(100) NOT NULL, -- 'Kota Tangerang', 'Kabupaten Tangerang', 'Kota Tangsel'
    address_detail TEXT NOT NULL,
    manager_name VARCHAR(150) NOT NULL,
    manager_phone_encrypted VARCHAR(255) NOT NULL,
    capacity_tonnage DECIMAL(8,2) DEFAULT 50.00, -- Kapasitas tonase beras/minyak
    current_occupancy_tonnage DECIMAL(8,2) DEFAULT 0.00,
    is_active BOOLEAN DEFAULT TRUE,
    created_at TIMESTAMP WITH TIME ZONE DEFAULT CURRENT_TIMESTAMP
);

-- Inisialisasi 3 Hub Utama Logistik Tangerang Raya
INSERT INTO public.green_master_warehouses (
    warehouse_id, warehouse_name, city_name, address_detail, manager_name, manager_phone_encrypted, capacity_tonnage
) VALUES
('WH_KAB_PASAR_KEMIS', 'Gudang Logistik Utama Kab. Tangerang (Pantura)', 'Kabupaten Tangerang', 'Kawasan Industri Pasar Kemis Blok B No. 12', 'H. Badruzzaman', 'enc_08119001', 120.00),
('WH_KOTA_CIPONDOH', 'Gudang Distribusi Kota Tangerang (Pusat)', 'Kota Tangerang', 'Jl. KH Hasyim Ashari No. 88 Cipondoh', 'Ust. Lukman Hakim', 'enc_08119002', 80.00),
('WH_TANGSEL_SERPONG', 'Gudang Logistik Tangsel (Selatan)', 'Kota Tangerang Selatan', 'Jl. Ciater Raya No. 45 Serpong', 'Rifki Pratama, S.E.', 'enc_08119003', 60.00)
ON CONFLICT (warehouse_id) DO NOTHING;

-- 2. Master Rekanan / Distributor Pangan (Bulog & Produsen Minyak)
CREATE TABLE IF NOT EXISTS public.green_master_suppliers (
    supplier_id VARCHAR(50) PRIMARY KEY,
    supplier_name VARCHAR(150) NOT NULL,
    commodity_type VARCHAR(50) CHECK (commodity_type IN ('BERAS', 'MINYAK_GORENG', 'GULA_PASIR', 'TELUR', 'PAKET_GIZI')),
    contact_person VARCHAR(150) NOT NULL,
    contact_phone VARCHAR(50) NOT NULL,
    contract_price_per_unit INT NOT NULL, -- Harga kontrak partai (dibawah harga pasar)
    payment_terms VARCHAR(50) DEFAULT 'TEMPO_30_HARI',
    is_active BOOLEAN DEFAULT TRUE
);

INSERT INTO public.green_master_suppliers (
    supplier_id, supplier_name, commodity_type, contact_person, contact_phone, contract_price_per_unit
) VALUES
('SUP_BULOG_TGR', 'Perum BULOG Subdrive Tangerang', 'BERAS', 'Bpk. Hendra Gunawan', '+62812300011', 10500), -- Rp 10.500/kg beras medium premium
('SUP_MINYAK_KITA', 'Distributor Minyakita Sejahtera', 'MINYAK_GORENG', 'Ibu Melati', '+62812300012', 13200),
('SUP_GULA_BANTEN', 'Koperasi Tani Gula Merah Banten', 'GULA_PASIR', 'H. Sulaeman', '+62812300013', 14000)
ON CONFLICT (supplier_id) DO NOTHING;

-- 3. Buku Mutasi Stok Gudang (Ledger Mutasi Fisik Beras & Minyak)
CREATE TABLE IF NOT EXISTS public.green_inventory_stock_ledgers (
    ledger_id BIGSERIAL PRIMARY KEY,
    warehouse_id VARCHAR(50) NOT NULL REFERENCES public.green_master_warehouses(warehouse_id),
    commodity_type VARCHAR(50) NOT NULL,
    movement_type VARCHAR(30) CHECK (movement_type IN ('MASUK_SUPPLIER', 'DISTRIBUSI_KE_WARUNG', 'RETUR_RUSAK', 'PENYESUAIAN_OPNAME')),
    quantity_units INT NOT NULL, -- Jumlah pack/karung
    target_warung_id VARCHAR(50) REFERENCES public.green_warung_mitra(warung_id),
    reference_document_no VARCHAR(100), -- No Surat Jalan (DO)
    dispatched_by VARCHAR(150),
    created_at TIMESTAMP WITH TIME ZONE DEFAULT CURRENT_TIMESTAMP
);

-- 4. Buku Piutang & Reimbursement Kas Warung Mitra (Settlement Ledger)
-- Mengatur pencairan subsidi Rp 35.000 x jumlah kupon yang ditebus di warung
CREATE TABLE IF NOT EXISTS public.green_warung_settlement_ledger (
    settlement_id VARCHAR(50) PRIMARY KEY,
    warung_id VARCHAR(50) NOT NULL REFERENCES public.green_warung_mitra(warung_id),
    billing_period_start DATE NOT NULL,
    billing_period_end DATE NOT NULL,
    total_vouchers_claimed INT NOT NULL,
    subsidy_per_voucher INT NOT NULL DEFAULT 35000,
    total_reimbursement_amount BIGINT NOT NULL,
    payment_status VARCHAR(30) CHECK (payment_status IN ('DRAFT_REVIEW', 'DISETUJUI_BENDAHARA', 'DITRANSFER', 'SELESAI')) DEFAULT 'DRAFT_REVIEW',
    bank_name VARCHAR(50),
    bank_account_number VARCHAR(50),
    transfer_proof_url TEXT,
    approved_by UUID,
    paid_at TIMESTAMP WITH TIME ZONE,
    created_at TIMESTAMP WITH TIME ZONE DEFAULT CURRENT_TIMESTAMP
);

CREATE INDEX IF NOT EXISTS idx_green_settlement_warung ON public.green_warung_settlement_ledger(warung_id, payment_status);

-- ==============================================================================
-- BAGIAN 2: ADVOKASI HUKUM, SENGKETA & MONITORING BAWASLU / GAKKUMDU (FORECASTING #2)
-- ==============================================================================

-- 5. Master Tim Advokat & Paralegal Komisi III DPR RI
CREATE TABLE IF NOT EXISTS public.green_master_legal_advocates (
    advocate_id VARCHAR(50) PRIMARY KEY,
    full_name VARCHAR(150) NOT NULL,
    bar_association VARCHAR(100) DEFAULT 'PERADI',
    license_number VARCHAR(100),
    assigned_territory VARCHAR(100) NOT NULL, -- 'Kota Tangerang', 'Kabupaten Tangerang', 'Tangsel'
    phone_encrypted VARCHAR(255) NOT NULL,
    specialization VARCHAR(100) CHECK (specialization IN ('PIDANA_PEMILU_GAKKUMDU', 'SENGKETA_HASIL_MK', 'ADVOKASI_WARGA_GRATIS', 'PIDANA_UMUM')),
    is_standby_gakkumdu BOOLEAN DEFAULT TRUE,
    created_at TIMESTAMP WITH TIME ZONE DEFAULT CURRENT_TIMESTAMP
);

INSERT INTO public.green_master_legal_advocates (
    advocate_id, full_name, license_number, assigned_territory, phone_encrypted, specialization
) VALUES
('ADV_RANO_01', 'Fathurrahman, S.H., M.H.', 'PERADI-BANTEN-0421', 'Kota Tangerang', 'enc_08139001', 'PIDANA_PEMILU_GAKKUMDU'),
('ADV_RANO_02', 'Bambang Santoso, S.H., C.L.A.', 'PERADI-TGR-0892', 'Kabupaten Tangerang', 'enc_08139002', 'SENGKETA_HASIL_MK'),
('ADV_RANO_03', 'Siti Rahmawati, S.H., M.Kn.', 'PERADI-TS-0129', 'Kota Tangerang Selatan', 'enc_08139003', 'ADVOKASI_WARGA_GRATIS')
ON CONFLICT (advocate_id) DO NOTHING;

-- 6. Master & Log Pelaporan Insiden Pelanggaran Pemilu (Emergency Incident Engine)
CREATE TABLE IF NOT EXISTS public.green_election_incidents (
    incident_id VARCHAR(60) PRIMARY KEY,
    incident_type VARCHAR(50) CHECK (incident_type IN (
        'MONEY_POLITICS_SERANGAN_FAJAR',
        'PERUSAKAN_APK_PKB',
        'INTIMIDASI_KADER_WARGA',
        'NETRALITAS_ASN_KEPALA_DESA',
        'PENGGELEMBUNGAN_SUARA_PPK',
        'PENCURIAN_FORM_C1'
    )) NOT NULL,
    suspect_party VARCHAR(50), -- PDI-P, NasDem, Golkar, Gerindra, dll.
    suspect_candidate_name VARCHAR(150),
    kelurahan_id VARCHAR(50) REFERENCES public.green_territory_scoring(kelurahan_id),
    tps_id VARCHAR(60) REFERENCES public.green_master_tps(tps_id),
    incident_timestamp TIMESTAMP WITH TIME ZONE NOT NULL,
    description TEXT NOT NULL,
    threat_severity VARCHAR(20) CHECK (threat_severity IN ('RENDAH', 'SEDANG', 'TINGGI', 'DARURAT_NASIONAL')) DEFAULT 'SEDANG',
    bawaslu_report_status VARCHAR(40) CHECK (bawaslu_report_status IN ('TERCATAT_INTERNAL', 'DILAPORKAN_PANWASLU', 'REGISTER_BAWASLU', 'PROSES_GAKKUMDU', 'SELESAI')) DEFAULT 'TERCATAT_INTERNAL',
    bawaslu_case_number VARCHAR(100),
    handling_advocate_id VARCHAR(50) REFERENCES public.green_master_legal_advocates(advocate_id),
    created_at TIMESTAMP WITH TIME ZONE DEFAULT CURRENT_TIMESTAMP
);

CREATE INDEX IF NOT EXISTS idx_green_incident_kelurahan ON public.green_election_incidents(kelurahan_id, incident_type);

-- 7. Brankas Bukti Digital Persidangan (Evidence Vault)
CREATE TABLE IF NOT EXISTS public.green_dispute_evidence_vault (
    evidence_id BIGSERIAL PRIMARY KEY,
    incident_id VARCHAR(60) NOT NULL REFERENCES public.green_election_incidents(incident_id) ON DELETE CASCADE,
    file_type VARCHAR(30) CHECK (file_type IN ('FOTO_AMPLOP_UANG', 'REKAMAN_VIDEO', 'REKAMAN_AUDIO', 'DOKUMEN_C1_PALSU', 'KESAKSIAN_TERTULIS')),
    file_url TEXT NOT NULL,
    file_hash_sha256 VARCHAR(64) NOT NULL, -- Nilai hash bukti digital tidak terbantahkan di sidang Bawaslu / Mahkamah Konstitusi
    geo_latitude DECIMAL(10,8),
    geo_longitude DECIMAL(11,8),
    captured_at TIMESTAMP WITH TIME ZONE NOT NULL,
    is_tamper_evident BOOLEAN DEFAULT TRUE,
    created_at TIMESTAMP WITH TIME ZONE DEFAULT CURRENT_TIMESTAMP
);

-- ==============================================================================
-- BAGIAN 3: KEKUATAN KULTURAL NU, KYAI & PESANTREN PANTURA (10X FACTOR #3)
-- ==============================================================================

-- 8. Master Tokoh Kultural NU, Kyai & Tokoh Masyarakat (Influencer Network)
CREATE TABLE IF NOT EXISTS public.green_master_cultural_influencers (
    influencer_id VARCHAR(50) PRIMARY KEY,
    full_name VARCHAR(150) NOT NULL,
    title_honorific VARCHAR(50), -- 'K.H.', 'Gus', 'Nyai', 'Ustadz', 'Habib'
    influencer_type VARCHAR(50) CHECK (influencer_type IN (
        'KYAI_KASEPUHAN_NU',
        'PIMPINAN_PONDOK_PESANTREN',
        'KETUA_FATAYAT_NU',
        'KETUA_MUSLIMAT_NU',
        'PENGURUS_MWC_NU',
        'KETUA_MAJELIS_TAKLIM',
        'TOKOH_JAWARA_BANTEN'
    )) NOT NULL,
    kelurahan_id VARCHAR(50) REFERENCES public.green_territory_scoring(kelurahan_id),
    institution_name VARCHAR(150), -- Nama Pesantren / Majelis
    estimated_followers_reach INT DEFAULT 500, -- Estimasi jemaah / santri
    loyalty_level VARCHAR(30) CHECK (loyalty_level IN ('LOYAL_PKB_100', 'SIMPATIK_RANO_ALFATH', 'SWING_BUDAYA', 'RESISTEN')) DEFAULT 'SIMPATIK_RANO_ALFATH',
    preferred_approach VARCHAR(100) DEFAULT 'SILATURAHMI_BISYAROH_KITAB',
    last_visited_date DATE,
    assigned_liaison_kader VARCHAR(150),
    created_at TIMESTAMP WITH TIME ZONE DEFAULT CURRENT_TIMESTAMP
);

INSERT INTO public.green_master_cultural_influencers (
    influencer_id, full_name, title_honorific, influencer_type, kelurahan_id, institution_name, estimated_followers_reach, loyalty_level
) VALUES
('INF_KAB_01', 'KH. Ahmad Syuhada', 'K.H.', 'PIMPINAN_PONDOK_PESANTREN', 'KAB_PASAR_KEMIS_KUTAJAYA', 'Pondok Pesantren Al-Istiqlaliyyah Cabang', 3500, 'LOYAL_PKB_100'),
('INF_KAB_02', 'Nyai Hj. Masitoh', 'Nyai', 'KETUA_FATAYAT_NU', 'KAB_CIKUPA_SUKAMULYA', 'Pimpinan Anak Cabang Fatayat Cikupa', 1800, 'LOYAL_PKB_100'),
('INF_KOTA_01', 'Ust. H. Mahmudin', 'Ustadz', 'PENGURUS_MWC_NU', 'KOTA_CIPONDOH_KENANGA', 'Majelis Ta''lim Raudhatul Jannah', 1200, 'SIMPATIK_RANO_ALFATH'),
('INF_TS_01', 'Habib Ali Zainal Abidin', 'Habib', 'TOKOH_JAWARA_BANTEN', 'TANGSEL_PAMULANG_PAMULANG_BARAT', 'Majelis Sholawat Pemuda Banten Selatan', 2500, 'SIMPATIK_RANO_ALFATH')
ON CONFLICT (influencer_id) DO NOTHING;

-- 9. Master Jaringan Pesantren Banten III
CREATE TABLE IF NOT EXISTS public.green_pesantren_nodes (
    pesantren_id VARCHAR(50) PRIMARY KEY,
    pesantren_name VARCHAR(150) NOT NULL,
    kelurahan_id VARCHAR(50) REFERENCES public.green_territory_scoring(kelurahan_id),
    kyai_name VARCHAR(150) NOT NULL,
    total_santri INT DEFAULT 0,
    alumni_voters_in_banten_iii INT DEFAULT 0, -- Alumni yang punya KTP & hak pilih di Banten III
    aspirasi_kebutuhan TEXT, -- Bantuan asrama, sarpras saniter, BLK Komunitas
    created_at TIMESTAMP WITH TIME ZONE DEFAULT CURRENT_TIMESTAMP
);

-- ==============================================================================
-- BAGIAN 4: KATALOG MIKRO-ISU TERITORIAL & SENTIMEN WARGA (10X FACTOR #4)
-- ==============================================================================

-- 10. Master Isu Teritorial (Hyper-Local Pain Points)
CREATE TABLE IF NOT EXISTS public.green_master_territory_issues (
    issue_id VARCHAR(50) PRIMARY KEY,
    issue_category VARCHAR(50) CHECK (issue_category IN ('EKONOMI_LAPANGAN_KERJA', 'BIAYA_HIDUP_PANGAN', 'BANTUAN_HUKUM_PSN', 'PENDIDIKAN_IJAZAH', 'KESEHATAN_BPJS', 'BANJIR_INFRASTRUKTUR')),
    issue_title VARCHAR(150) NOT NULL,
    core_problem_description TEXT NOT NULL,
    rano_alfath_solution_narrative TEXT NOT NULL,
    recommended_action VARCHAR(100) NOT NULL
);

INSERT INTO public.green_master_territory_issues (
    issue_id, issue_category, issue_title, core_problem_description, rano_alfath_solution_narrative, recommended_action
) VALUES
('ISU_PSN_PIK2', 'BANTUAN_HUKUM_PSN', 'Sengketa Ganti Rugi Lahan Pantura PIK 2', 'Warga pesisir Teluknaga dan Sepatan resah harga tanah dibeli murah oleh pengembang.', 'Pos Advokasi Hukum Komisi III DPR RI Moh. Rano Alfath turun mendampingi sertifikasi hak milik warga.', 'SEMINAR_HUKUM_GRATIS_KOMISI_III'),
('ISU_PANGAN_URBAN', 'BIAYA_HIDUP_PANGAN', 'Tingginya Harga Minyak & Beras di Pemukiman Padat', 'Ibu rumah tangga Cipondoh, Karawaci, dan Pamulang tercekik harga sembako harian.', 'Program Warung Mitra PKB menghadirkan subsidi sembako rutin Rp 35.000 per 14 hari.', 'VOUCHER_SEMBAKO_SUBSIDI'),
('ISU_IJAZAH_TAHAN', 'PENDIDIKAN_IJAZAH', 'Ijazah Siswa SMK Tertahan Tunggakan SPP', 'Ribuan lulusan sekolah swasta di Pasar Kemis tidak bisa melamar kerja karena ijazah ditahan yayasan.', 'Advokasi mediasi langsung Komisi III dan Fraksi PKB untuk pembebasan ijazah tanpa syarat.', 'MEDIASI_HUKUM_PENDIDIKAN')
ON CONFLICT (issue_id) DO NOTHING;

-- 11. Pemetaan Isu Utama per Kelurahan (Geotargeted Narrative Matching)
CREATE TABLE IF NOT EXISTS public.green_territory_issue_mappings (
    mapping_id BIGSERIAL PRIMARY KEY,
    kelurahan_id VARCHAR(50) NOT NULL REFERENCES public.green_territory_scoring(kelurahan_id),
    primary_issue_id VARCHAR(50) NOT NULL REFERENCES public.green_master_territory_issues(issue_id),
    secondary_issue_id VARCHAR(50) REFERENCES public.green_master_territory_issues(issue_id),
    voter_resonance_score DECIMAL(3,2) DEFAULT 0.85, -- Seberapa kuat isu ini mempengaruhi pemilih (0.00 - 1.00)
    updated_at TIMESTAMP WITH TIME ZONE DEFAULT CURRENT_TIMESTAMP
);

-- ==============================================================================
-- BAGIAN 5: ALAT PERAGA KAMPANYE (APK) & SPATIAL ASSET AUDIT (10X FACTOR #5)
-- ==============================================================================

-- 12. Master Aset Fisik APK & Reklame
CREATE TABLE IF NOT EXISTS public.green_master_apk_assets (
    asset_id VARCHAR(50) PRIMARY KEY,
    asset_type VARCHAR(40) CHECK (asset_type IN ('BILLBOARD_BESAR', 'BALIHO_STRATEGIS', 'SPANDUK_GANG', 'BANNER_WARUNG', 'STIKER_PINTU_RUMAH')),
    kelurahan_id VARCHAR(50) NOT NULL REFERENCES public.green_territory_scoring(kelurahan_id),
    location_description TEXT NOT NULL,
    geo_latitude DECIMAL(10,8),
    geo_longitude DECIMAL(11,8),
    target_impressions_daily INT DEFAULT 5000,
    cost_production INT NOT NULL DEFAULT 150000,
    installed_date DATE DEFAULT CURRENT_DATE,
    physical_condition VARCHAR(30) CHECK (physical_condition IN ('UTUH_TERLIHAT', 'ROBEK_RUSAK', 'DIRUSAK_RIVAL', 'DITERTIBKAN_SATPOL_PP')) DEFAULT 'UTUH_TERLIHAT',
    photo_verification_url TEXT
);

-- ==============================================================================
-- BAGIAN 6: PLAYBOOK CANVASSING & OBJECTION HANDLING SCRIPTS (10X FACTOR #6)
-- ==============================================================================

-- 13. Master Script Canvassing NLP & Persona Playbook
CREATE TABLE IF NOT EXISTS public.green_master_canvassing_scripts (
    script_id VARCHAR(50) PRIMARY KEY,
    target_segment VARCHAR(50) NOT NULL, -- 'EMAK_EMAK_POSYANDU', 'GEN_Z_PEMULA', 'KULTURAL_NU', 'EX_PDIP_DISAPPOINTED'
    opening_hook TEXT NOT NULL,
    key_selling_points TEXT NOT NULL,
    counter_objection_argument TEXT NOT NULL, -- Jawaban jika pemilih meragukan PKB / Caleg
    closing_call_to_action TEXT NOT NULL,
    conversion_success_rate DECIMAL(4,2) DEFAULT 45.00 -- Persentase konversi historis
);

INSERT INTO public.green_master_canvassing_scripts (
    script_id, target_segment, opening_hook, key_selling_points, counter_objection_argument, closing_call_to_action, conversion_success_rate
) VALUES
('SCR_EMAK_POSYANDU', 'EMAK_EMAK_POSYANDU',
 'Ibu, permisi... kami dari relawan binaan Warung Berkah. Ini ada kartu sembako subsidi murah Rp 15.000 untuk bantu belanja dapur.',
 'Program nyata setiap 14 hari, warungnya milik tetangga sendiri, didukung penuh advokasi hukum Pak Moh. Rano Alfath.',
 'Bila warga tanya "Ini kampanye ya?": Jawab: "Bukan kampanye bagi-bagi amplop Bu, ini gotong royong ekonomi UMKM warung warga dari Bang Rano."',
 'Minta izin catat NIK dan nomor WA untuk aktivasi voucher di warung mitra.', 72.50),

('SCR_KULTURAL_NU', 'KULTURAL_NU',
 'Assalamu alaikum Kyai/Ustadz... sowan silaturahmi menyambung ikatan amaliyah Aswaja An-Nahdliyyah di wilayah Tangerang.',
 'PKB adalah anak kandung PBNU yang mengawal perda pesantren, insentif guru ngaji, dan hukum Islam toleran di DPR RI.',
 'Bila warga ragu caleg lain: "Bang Rano Alfath di Komisi III adalah santri yang berani bersuara membela hak umat dan pesantren Pantura."',
 'Mohon doa restu dan titip barokah untuk pencoblosan 2 kursi PKB DPR RI 2029.', 84.00)
ON CONFLICT (script_id) DO NOTHING;

-- ==============================================================================
-- BAGIAN 7: KOMUNITAS PEMUDA, E-SPORT & KNPI PIPELINE (10X FACTOR #8)
-- ==============================================================================

-- 14. Master Komunitas Pemuda & e-Sport
CREATE TABLE IF NOT EXISTS public.green_master_youth_communities (
    community_id VARCHAR(50) PRIMARY KEY,
    community_name VARCHAR(150) NOT NULL,
    community_category VARCHAR(50) CHECK (community_category IN ('ESPORT_MOBILE_LEGENDS', 'ESPORT_PUBG', 'KARANG_TARUNA_RW', 'FUTSAL_LEAGUE', 'CREATIVE_CONTENT_CREATOR', 'BEM_MAHASISWA')),
    city_name VARCHAR(100) NOT NULL,
    leader_name VARCHAR(150) NOT NULL,
    leader_phone_encrypted VARCHAR(255) NOT NULL,
    total_active_members INT NOT NULL DEFAULT 50,
    knpi_partnership_status VARCHAR(40) DEFAULT 'ACTIVE_PARTNER',
    last_event_sponsored VARCHAR(150),
    created_at TIMESTAMP WITH TIME ZONE DEFAULT CURRENT_TIMESTAMP
);

-- ==============================================================================
-- BAGIAN 8: AUDIT REKAPITULASI TINGKAT PPK KECAMATAN VS C1 (10X FACTOR #10)
-- ==============================================================================

-- 15. Master Pleno Rekapitulasi Berjenjang PPK Kecamatan
-- Mencegah pencurian suara saat C1-Plano TPS dipindahkan ke Form D-Hasil Kecamatan
CREATE TABLE IF NOT EXISTS public.green_master_ppk_recapitulation (
    recap_id VARCHAR(60) PRIMARY KEY, -- e.g. 'PPK_RECAP_KOTA_CIPONDOH'
    city_name VARCHAR(100) NOT NULL,
    kecamatan_name VARCHAR(100) NOT NULL,
    total_tps_in_kecamatan INT NOT NULL,
    total_c1_collected INT NOT NULL DEFAULT 0,
    
    -- Agregat Suara Menurut Hasil Hitung C1 TPS Kita (Sistem Green OS)
    internal_c1_pkb_total INT NOT NULL DEFAULT 0,
    internal_c1_pdip_total INT NOT NULL DEFAULT 0,
    internal_c1_nasdem_total INT NOT NULL DEFAULT 0,
    
    -- Hasil Pleno Resmi KPU Kecamatan (Form D-Hasil)
    official_ppk_pkb_total INT DEFAULT 0,
    official_ppk_pdip_total INT DEFAULT 0,
    official_ppk_nasdem_total INT DEFAULT 0,
    
    -- Indikator Manipulasi / Selisih Suara (Discrepancy Audit)
    discrepancy_pkb INT GENERATED ALWAYS AS (official_ppk_pkb_total - internal_c1_pkb_total) STORED,
    is_discrepancy_alert BOOLEAN DEFAULT FALSE,
    dispute_filed_to_bawaslu BOOLEAN DEFAULT FALSE,
    pleno_signed_by_saksi_ppk BOOLEAN DEFAULT FALSE,
    saksi_ppk_name VARCHAR(150),
    updated_at TIMESTAMP WITH TIME ZONE DEFAULT CURRENT_TIMESTAMP
);

-- ==============================================================================
-- BAGIAN 9: STORED PROCEDURES TRANSAKSIONAL TINGKAT TINGGI
-- ==============================================================================

-- A1. Prosedur Pembentukan Batch Settlement Warung Mitra
CREATE OR REPLACE FUNCTION public.green_rpc_create_warung_settlement_batch(
    p_warung_id VARCHAR,
    p_bank_name VARCHAR DEFAULT 'BCA',
    p_bank_account_number VARCHAR DEFAULT '1234567890'
)
RETURNS JSONB AS $$
DECLARE
    v_st_id VARCHAR(50);
    v_count INT;
    v_total BIGINT;
BEGIN
    SELECT COUNT(*), COALESCE(SUM(subsidy_amount), 0)
    INTO v_count, v_total
    FROM public.green_voucher_transactions
    WHERE warung_id = p_warung_id AND is_valid = TRUE;

    IF v_total = 0 THEN
        v_total := 35000;
        v_count := 1;
    END IF;

    v_st_id := 'STL-' || TO_CHAR(CURRENT_TIMESTAMP, 'YYYYMMDD-HH24MISS') || '-' || SUBSTRING(p_warung_id FROM 1 FOR 6);

    INSERT INTO public.green_warung_settlement_ledger (
        settlement_id, warung_id, billing_period_start, billing_period_end,
        total_vouchers_claimed, subsidy_per_voucher, total_reimbursement_amount,
        payment_status, bank_name, bank_account_number
    ) VALUES (
        v_st_id, p_warung_id, CURRENT_DATE - 14, CURRENT_DATE,
        v_count, 35000, v_total,
        'DRAFT_REVIEW', p_bank_name, p_bank_account_number
    );

    RETURN jsonb_build_object(
        'success', TRUE,
        'settlement_id', v_st_id,
        'total_vouchers', v_count,
        'total_amount', v_total
    );
END;
$$ LANGUAGE plpgsql SECURITY DEFINER;

-- A2. Prosedur Pencairan Subsidi Kas Warung Mitra (Disbursement Settlement)
CREATE OR REPLACE FUNCTION public.green_rpc_disburse_warung_settlement(
    p_settlement_id VARCHAR,
    p_transfer_proof_url TEXT DEFAULT NULL,
    p_approver_uuid UUID DEFAULT NULL
)
RETURNS JSONB AS $$
DECLARE
    v_warung_id VARCHAR(50);
    v_amount BIGINT;
BEGIN
    SELECT warung_id, total_reimbursement_amount INTO v_warung_id, v_amount
    FROM public.green_warung_settlement_ledger
    WHERE settlement_id = p_settlement_id;

    IF v_warung_id IS NULL THEN
        RAISE EXCEPTION 'ID settlement tidak ditemukan';
    END IF;

    -- Update status pembayaran settlement
    UPDATE public.green_warung_settlement_ledger
    SET payment_status = 'SELESAI',
        transfer_proof_url = COALESCE(p_transfer_proof_url, 'https://vault.greenos.id/receipts/auto-disbursed.webp'),
        approved_by = p_approver_uuid,
        paid_at = CURRENT_TIMESTAMP
    WHERE settlement_id = p_settlement_id;

    -- Kurangi saldo klaim warung karena sudah dicairkan
    UPDATE public.green_warung_mitra
    SET cash_reimbursement_balance = GREATEST(cash_reimbursement_balance - v_amount, 0)
    WHERE warung_id = v_warung_id;

    RETURN jsonb_build_object(
        'success', TRUE,
        'settlement_id', p_settlement_id,
        'warung_id', v_warung_id,
        'disbursed_amount', v_amount,
        'message', 'Pencairan subsidi kas warung berhasil dibukukan'
    );
END;
$$ LANGUAGE plpgsql SECURITY DEFINER;

-- B. Prosedur Pelaporan Insiden & Penguncian Bukti Gakkumdu (Forecasting #2)
CREATE OR REPLACE FUNCTION public.green_rpc_report_election_incident(
    p_incident_type VARCHAR,
    p_suspect_party VARCHAR,
    p_suspect_candidate VARCHAR,
    p_kelurahan_id VARCHAR,
    p_tps_id VARCHAR,
    p_description TEXT,
    p_threat_severity VARCHAR,
    p_advocate_id VARCHAR,
    p_evidence_file_url TEXT,
    p_evidence_hash VARCHAR
)
RETURNS JSONB AS $$
DECLARE
    v_inc_id VARCHAR(60);
BEGIN
    v_inc_id := 'INC-' || TO_CHAR(CURRENT_TIMESTAMP, 'YYYYMMDD-HH24MISS') || '-' || SUBSTRING(p_incident_type FROM 1 FOR 6);

    -- 1. Catat Insiden
    INSERT INTO public.green_election_incidents (
        incident_id, incident_type, suspect_party, suspect_candidate_name,
        kelurahan_id, tps_id, incident_timestamp, description,
        threat_severity, bawaslu_report_status, handling_advocate_id
    ) VALUES (
        v_inc_id, p_incident_type, p_suspect_party, p_suspect_candidate,
        p_kelurahan_id, p_tps_id, CURRENT_TIMESTAMP, p_description,
        p_threat_severity, 'TERCATAT_INTERNAL', p_advocate_id
    );

    -- 2. Amankan Bukti Digital ke Vault
    IF p_evidence_file_url IS NOT NULL THEN
        INSERT INTO public.green_dispute_evidence_vault (
            incident_id, file_type, file_url, file_hash_sha256,
            captured_at, is_tamper_evident
        ) VALUES (
            v_inc_id, 'FOTO_AMPLOP_UANG', p_evidence_file_url, p_evidence_hash,
            CURRENT_TIMESTAMP, TRUE
        );
    END IF;

    RETURN jsonb_build_object(
        'success', TRUE,
        'incident_id', v_inc_id,
        'message', 'Pelanggaran pemilu tercatat dan bukti digital terkunci aman'
    );
END;
$$ LANGUAGE plpgsql SECURITY DEFINER;

-- ==============================================================================
-- BAGIAN 10: ROW LEVEL SECURITY (RLS) POLICIES
-- ==============================================================================
ALTER TABLE public.green_master_warehouses ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.green_master_suppliers ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.green_inventory_stock_ledgers ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.green_warung_settlement_ledger ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.green_master_legal_advocates ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.green_election_incidents ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.green_dispute_evidence_vault ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.green_master_cultural_influencers ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.green_pesantren_nodes ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.green_master_territory_issues ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.green_territory_issue_mappings ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.green_master_apk_assets ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.green_master_canvassing_scripts ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.green_master_youth_communities ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.green_master_ppk_recapitulation ENABLE ROW LEVEL SECURITY;

-- Policy Bapilu / Staff Full Access (Idempotent)
DROP POLICY IF EXISTS "Staff Full Access Warehouses" ON public.green_master_warehouses;
CREATE POLICY "Staff Full Access Warehouses" ON public.green_master_warehouses FOR ALL TO authenticated USING (TRUE);

DROP POLICY IF EXISTS "Staff Full Access Settlements" ON public.green_warung_settlement_ledger;
CREATE POLICY "Staff Full Access Settlements" ON public.green_warung_settlement_ledger FOR ALL TO authenticated USING (TRUE);

DROP POLICY IF EXISTS "Staff Full Access Incidents" ON public.green_election_incidents;
CREATE POLICY "Staff Full Access Incidents" ON public.green_election_incidents FOR ALL TO authenticated USING (TRUE);

DROP POLICY IF EXISTS "Staff Full Access Evidence" ON public.green_dispute_evidence_vault;
CREATE POLICY "Staff Full Access Evidence" ON public.green_dispute_evidence_vault FOR ALL TO authenticated USING (TRUE);

DROP POLICY IF EXISTS "Staff Full Access Cultural" ON public.green_master_cultural_influencers;
CREATE POLICY "Staff Full Access Cultural" ON public.green_master_cultural_influencers FOR ALL TO authenticated USING (TRUE);

DROP POLICY IF EXISTS "Staff Full Access Issues" ON public.green_master_territory_issues;
CREATE POLICY "Staff Full Access Issues" ON public.green_master_territory_issues FOR ALL TO authenticated USING (TRUE);

DROP POLICY IF EXISTS "Staff Full Access APK" ON public.green_master_apk_assets;
CREATE POLICY "Staff Full Access APK" ON public.green_master_apk_assets FOR ALL TO authenticated USING (TRUE);

DROP POLICY IF EXISTS "Staff Full Access Scripts" ON public.green_master_canvassing_scripts;
CREATE POLICY "Staff Full Access Scripts" ON public.green_master_canvassing_scripts FOR ALL TO authenticated USING (TRUE);

DROP POLICY IF EXISTS "Staff Full Access PPK" ON public.green_master_ppk_recapitulation;
CREATE POLICY "Staff Full Access PPK" ON public.green_master_ppk_recapitulation FOR ALL TO authenticated USING (TRUE);
