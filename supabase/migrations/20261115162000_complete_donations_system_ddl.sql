-- ============================================================================
-- DARABARU PRODUCTION ENGINE: COMPLETE DONATIONS, WMS, AND CAMPAIGN DDL
-- Migration: 20261115162000_complete_donations_system_ddl.sql
-- Kepatuhan: UU Perlindungan Data Pribadi No. 27/2022 (Zero-NIK & Masked Privacy)
-- Fitur: Lead Time H+7, Expiry 21 Hari/Custom, 3x Kuis + 30s Lock, Live Camera Only,
--        Geofence 20 Meter, No Cash Refund (Perputaran Stok Sisa), Team Collaboration Ready.
-- ============================================================================

-- 0. EKSTENSI POSTGRESQL WAJIB
CREATE EXTENSION IF NOT EXISTS "uuid-ossp";
CREATE EXTENSION IF NOT EXISTS "pgcrypto";

-- ============================================================================
-- 1. MASTER REFERENSI SISTEM
-- ============================================================================

-- A. Master Partai Politik
CREATE TABLE IF NOT EXISTS public.ref_political_parties (
    id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
    ballot_number INTEGER UNIQUE NOT NULL,
    party_code VARCHAR(30) UNIQUE NOT NULL,
    party_name VARCHAR(150) NOT NULL,
    acronym VARCHAR(30) NOT NULL,
    logo_url TEXT,
    theme_color_hex VARCHAR(10) DEFAULT '#1E40AF',
    is_active BOOLEAN DEFAULT TRUE,
    created_at TIMESTAMPTZ DEFAULT NOW()
);

-- B. Master Kategori Bantuan Donasi
CREATE TABLE IF NOT EXISTS public.ref_donation_categories (
    id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
    category_code VARCHAR(50) UNIQUE NOT NULL,
    category_name VARCHAR(100) NOT NULL,
    description TEXT,
    icon_name VARCHAR(50),
    is_active BOOLEAN DEFAULT TRUE,
    created_at TIMESTAMPTZ DEFAULT NOW()
);

-- C. Master Titik Penukaran / Pos Layanan (Posyandu, Balai RW, Kantor Kelurahan)
CREATE TABLE IF NOT EXISTS public.ref_distribution_points (
    id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
    point_code VARCHAR(50) UNIQUE NOT NULL,
    point_name VARCHAR(150) NOT NULL,
    point_type VARCHAR(50) NOT NULL DEFAULT 'posyandu' CHECK (point_type IN ('posyandu', 'balai_rw', 'kantor_kelurahan', 'pos_darabaru')),
    
    provinsi VARCHAR(100) NOT NULL DEFAULT 'DKI JAKARTA',
    kota_kabupaten VARCHAR(100) NOT NULL DEFAULT 'JAKARTA SELATAN',
    kecamatan VARCHAR(100) NOT NULL,
    kelurahan VARCHAR(100) NOT NULL,
    rw VARCHAR(10) NOT NULL,
    rt VARCHAR(10),
    address_detail TEXT NOT NULL,
    
    -- Koordinat Resmi untuk Penguncian Geofence (Akurasi 10-20 Meter)
    latitude DOUBLE PRECISION NOT NULL,
    longitude DOUBLE PRECISION NOT NULL,
    geofence_radius_meters INTEGER NOT NULL DEFAULT 20, -- Maksimal 20 meter toleransi
    
    is_active BOOLEAN DEFAULT TRUE,
    created_at TIMESTAMPTZ DEFAULT NOW()
);

-- D. Master Kriteria Kelayakan Sasaran Warga
CREATE TABLE IF NOT EXISTS public.ref_demographic_criteria (
    id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
    criteria_code VARCHAR(50) UNIQUE NOT NULL,
    criteria_name VARCHAR(100) NOT NULL,
    description TEXT,
    is_active BOOLEAN DEFAULT TRUE,
    created_at TIMESTAMPTZ DEFAULT NOW()
);

-- ============================================================================
-- 2. MASTER PROFIL DONATUR & STRUKTUR TIM (COLLABORATION READY)
-- ============================================================================

-- Master Profil Donatur (Berakar dari Akun Warga Terverifikasi)
CREATE TABLE IF NOT EXISTS public.donors_profiles (
    id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
    citizen_user_id UUID NOT NULL REFERENCES auth.users(id) ON DELETE CASCADE,
    
    entity_type VARCHAR(30) NOT NULL CHECK (entity_type IN ('dewan_caleg', 'dewan_incumbent', 'corporate_csr', 'individual_backer', 'anonymous')),
    sub_role VARCHAR(20) NOT NULL DEFAULT 'creator' CHECK (sub_role IN ('creator', 'backer')),
    
    display_name VARCHAR(150) NOT NULL,
    title_prefix VARCHAR(50),
    title_suffix VARCHAR(50),
    avatar_url TEXT,
    bio_summary VARCHAR(255),
    
    -- Konfigurasi Visibilitas Publik
    show_party BOOLEAN DEFAULT TRUE,
    is_profile_hidden BOOLEAN DEFAULT FALSE, -- Opsi anonim publik
    
    political_party_id UUID REFERENCES public.ref_political_parties(id),
    electoral_level VARCHAR(30) CHECK (electoral_level IN ('DPR_RI', 'DPRD_PROV', 'DPRD_KOTA', 'NON_POLITIK')),
    dapil_name VARCHAR(150),
    dapil_areas JSONB DEFAULT '[]'::jsonb,
    
    company_name VARCHAR(200),
    npwp_number VARCHAR(30),
    pic_contact_phone VARCHAR(30),
    
    kyc_status VARCHAR(20) DEFAULT 'pending' CHECK (kyc_status IN ('unverified', 'pending', 'verified', 'rejected')),
    verified_at TIMESTAMPTZ,
    verified_by_staff_id UUID REFERENCES auth.users(id),
    
    created_at TIMESTAMPTZ DEFAULT NOW(),
    updated_at TIMESTAMPTZ DEFAULT NOW()
);

-- Anggota Tim Akun Dewan (Forward-Compatible Multi-User)
CREATE TABLE IF NOT EXISTS public.donor_team_members (
    id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
    donor_id UUID NOT NULL REFERENCES public.donors_profiles(id) ON DELETE CASCADE,
    user_id UUID NOT NULL REFERENCES auth.users(id) ON DELETE CASCADE,
    team_role VARCHAR(30) NOT NULL DEFAULT 'viewer' CHECK (team_role IN ('owner', 'campaign_editor', 'field_coordinator', 'finance_viewer', 'viewer')),
    is_active BOOLEAN DEFAULT TRUE,
    invited_at TIMESTAMPTZ DEFAULT NOW(),
    accepted_at TIMESTAMPTZ,
    UNIQUE(donor_id, user_id)
);

-- ============================================================================
-- 3. MASTER KAMPANYE, AD SETS, KREATIF, & KUIS
-- ============================================================================

-- Kampanye Utama
CREATE TABLE IF NOT EXISTS public.donor_campaigns (
    id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
    donor_id UUID NOT NULL REFERENCES public.donors_profiles(id) ON DELETE CASCADE,
    category_id UUID REFERENCES public.ref_donation_categories(id),
    
    title VARCHAR(200) NOT NULL,
    campaign_slug VARCHAR(220) UNIQUE,
    description TEXT,
    
    -- Aturan Waktu: Wajib Minimal H+7 dari Tanggal Submit Pembuatan
    start_date DATE NOT NULL,
    end_date DATE NOT NULL,
    CONSTRAINT check_lead_time_h7 CHECK (start_date >= (CURRENT_DATE + INTERVAL '7 days')),
    CONSTRAINT check_date_sequence CHECK (end_date >= start_date),
    
    -- Aturan Kedaluwarsa Voucher (Default 21 Hari atau Custom Range)
    expiry_mode VARCHAR(30) NOT NULL DEFAULT 'default_21_days' CHECK (expiry_mode IN ('default_21_days', 'custom_fixed_date')),
    expiry_days INTEGER DEFAULT 21,
    custom_expiry_date DATE,
    
    -- Pengaturan Logistik & Anggaran
    logistics_type VARCHAR(30) NOT NULL DEFAULT 'managed_by_darabaru' CHECK (logistics_type IN ('self_handled', 'managed_by_darabaru')),
    total_budget NUMERIC(14,2) NOT NULL DEFAULT 0.00,
    unit_package_nominal NUMERIC(12,2) NOT NULL DEFAULT 0.00,
    target_voucher_quota INTEGER NOT NULL DEFAULT 0,
    
    -- Siklus Status Kampanye
    status VARCHAR(30) NOT NULL DEFAULT 'draft' CHECK (status IN (
        'draft', 'pending_review', 'approved_funded', 'active', 'paused', 'completed', 'reconciled', 'rejected'
    )),
    rejection_reason TEXT,
    approved_by_staff_id UUID REFERENCES auth.users(id),
    approved_at TIMESTAMPTZ,
    
    created_at TIMESTAMPTZ DEFAULT NOW(),
    updated_at TIMESTAMPTZ DEFAULT NOW()
);

-- Sub-Program / Ad Sets (Penargetan Wilayah, Kuota Harian, & Kriteria)
CREATE TABLE IF NOT EXISTS public.donor_ad_sets (
    id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
    campaign_id UUID NOT NULL REFERENCES public.donor_campaigns(id) ON DELETE CASCADE,
    ad_set_name VARCHAR(150) NOT NULL,
    
    -- Target Wilayah Administrasi
    target_provinsi VARCHAR(100) NOT NULL DEFAULT 'DKI JAKARTA',
    target_kota_kabupaten VARCHAR(100) NOT NULL DEFAULT 'JAKARTA SELATAN',
    target_kecamatan VARCHAR(100) NOT NULL,
    target_kelurahan VARCHAR(100) NOT NULL,
    target_rw VARCHAR(10),
    target_point_id UUID REFERENCES public.ref_distribution_points(id),
    target_criteria_id UUID REFERENCES public.ref_demographic_criteria(id),
    
    -- Pengaturan Kuota & Ritme Penyaluran (Drip-Feeding vs Blast)
    allocated_quota INTEGER NOT NULL DEFAULT 0,
    claimed_quota INTEGER NOT NULL DEFAULT 0,
    redeemed_quota INTEGER NOT NULL DEFAULT 0,
    
    drip_schedule_type VARCHAR(30) DEFAULT 'blast' CHECK (drip_schedule_type IN ('blast', 'daily_drip', 'weekly_drip')),
    daily_quota_limit INTEGER DEFAULT 0, -- 0 jika blast bebas, >0 jika diatur bertahap per hari
    
    -- Batas Klaim per Warga (Anti-Spam)
    claim_frequency_rule VARCHAR(30) NOT NULL DEFAULT '1_per_nik' CHECK (claim_frequency_rule IN ('1_per_nik', '1_per_kk', 'interval_14_days')),
    
    is_active BOOLEAN DEFAULT TRUE,
    created_at TIMESTAMPTZ DEFAULT NOW(),
    updated_at TIMESTAMPTZ DEFAULT NOW()
);

-- Aset Kreatif Media (Maksimal 10 Foto Karosel HD + 1 Video)
CREATE TABLE IF NOT EXISTS public.donor_ad_creatives (
    id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
    campaign_id UUID NOT NULL REFERENCES public.donor_campaigns(id) ON DELETE CASCADE,
    
    slide_index INTEGER NOT NULL CHECK (slide_index BETWEEN 1 AND 10),
    media_type VARCHAR(10) NOT NULL DEFAULT 'photo' CHECK (media_type IN ('photo', 'video')),
    media_url TEXT NOT NULL,
    thumbnail_url TEXT,
    caption_title VARCHAR(150),
    caption_body TEXT,
    auto_slide_duration_seconds INTEGER DEFAULT 3, -- 3 detik default per slide
    
    created_at TIMESTAMPTZ DEFAULT NOW(),
    UNIQUE(campaign_id, slide_index)
);

-- Kuis Edukasi & Pemahaman Pilihan Ganda A, B, C, D
CREATE TABLE IF NOT EXISTS public.donor_ad_quizzes (
    id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
    campaign_id UUID NOT NULL REFERENCES public.donor_campaigns(id) ON DELETE CASCADE,
    
    question_text TEXT NOT NULL,
    option_a VARCHAR(255) NOT NULL,
    option_b VARCHAR(255) NOT NULL,
    option_c VARCHAR(255) NOT NULL,
    option_d VARCHAR(255) NOT NULL,
    correct_option CHAR(1) NOT NULL CHECK (correct_option IN ('A', 'B', 'C', 'D')),
    
    explanation_notes TEXT,
    is_active BOOLEAN DEFAULT TRUE,
    created_at TIMESTAMPTZ DEFAULT NOW()
);

-- ============================================================================
-- 4. LOGISTIK, WMS GUDANG, & DISPOSISI SISA KEDALUWARSA
-- ============================================================================

-- Katalog Paket Fisik Barang
CREATE TABLE IF NOT EXISTS public.wms_inventory_items (
    id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
    sku VARCHAR(50) UNIQUE NOT NULL,
    item_name VARCHAR(150) NOT NULL,
    package_description TEXT NOT NULL,
    unit_cost_estimate NUMERIC(12,2) NOT NULL DEFAULT 0.00,
    current_warehouse_stock INTEGER NOT NULL DEFAULT 0,
    created_at TIMESTAMPTZ DEFAULT NOW()
);

-- Pencatatan Belanja Grosir Staf DaraBaru (Nota & Faktur Fisik)
CREATE TABLE IF NOT EXISTS public.wms_purchase_orders (
    id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
    campaign_id UUID NOT NULL REFERENCES public.donor_campaigns(id) ON DELETE CASCADE,
    po_number VARCHAR(80) UNIQUE NOT NULL,
    supplier_name VARCHAR(150) NOT NULL,
    
    total_spend_amount NUMERIC(14,2) NOT NULL DEFAULT 0.00,
    invoice_photo_url TEXT NOT NULL,
    payment_receipt_url TEXT NOT NULL,
    goods_received_photo_url TEXT NOT NULL,
    
    handled_by_staff_id UUID NOT NULL REFERENCES auth.users(id),
    verified_at TIMESTAMPTZ DEFAULT NOW(),
    created_at TIMESTAMPTZ DEFAULT NOW()
);

-- Alokasi Stok ke Titik Pos Layanan (Surat Jalan DO)
CREATE TABLE IF NOT EXISTS public.wms_campaign_allocations (
    id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
    campaign_id UUID NOT NULL REFERENCES public.donor_campaigns(id) ON DELETE CASCADE,
    ad_set_id UUID NOT NULL REFERENCES public.donor_ad_sets(id) ON DELETE CASCADE,
    point_id UUID NOT NULL REFERENCES public.ref_distribution_points(id),
    
    allocated_quantity INTEGER NOT NULL,
    delivered_quantity INTEGER NOT NULL DEFAULT 0,
    redeemed_quantity INTEGER NOT NULL DEFAULT 0,
    unclaimed_quantity INTEGER GENERATED ALWAYS AS (allocated_quantity - redeemed_quantity) STORED,
    
    delivery_order_number VARCHAR(80),
    status VARCHAR(30) DEFAULT 'allocated' CHECK (status IN ('allocated', 'in_transit', 'delivered_at_pos', 'reconciled')),
    delivered_at TIMESTAMPTZ,
    received_by_kader_code VARCHAR(50),
    
    created_at TIMESTAMPTZ DEFAULT NOW()
);

-- Berita Acara Disposisi & Perputaran Sisa Barang (No Cash Refund - Rollover)
CREATE TABLE IF NOT EXISTS public.wms_unclaimed_stock_dispositions (
    id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
    campaign_id UUID NOT NULL REFERENCES public.donor_campaigns(id) ON DELETE CASCADE,
    allocation_id UUID NOT NULL REFERENCES public.wms_campaign_allocations(id) ON DELETE CASCADE,
    
    unclaimed_units INTEGER NOT NULL CHECK (unclaimed_units > 0),
    disposition_action VARCHAR(50) NOT NULL CHECK (disposition_action IN (
        'recirculate_next_campaign', 'bundle_package', 'kader_posyandu_incentive', 'stunting_emergency_aid'
    )),
    
    disposition_notes TEXT NOT NULL,
    official_minutes_number VARCHAR(100) UNIQUE NOT NULL,
    minutes_document_url TEXT NOT NULL,
    
    approved_by_staff_id UUID NOT NULL REFERENCES auth.users(id),
    created_at TIMESTAMPTZ DEFAULT NOW()
);

-- ============================================================================
-- 5. PENUGASAN KADER, VOUCHER WARGA, & VALIDASI LIVE KAMERA (20M GEOFENCE)
-- ============================================================================

-- Penugasan Kader Lapangan dengan Duty Code Anonim
CREATE TABLE IF NOT EXISTS public.donor_kader_assignments (
    id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
    campaign_id UUID NOT NULL REFERENCES public.donor_campaigns(id) ON DELETE CASCADE,
    point_id UUID NOT NULL REFERENCES public.ref_distribution_points(id),
    kader_user_id UUID NOT NULL REFERENCES auth.users(id),
    
    duty_code VARCHAR(50) NOT NULL, -- Contoh: KDR-CPD-01 (Mencegah nama asli terekspos di laporan publik)
    is_active BOOLEAN DEFAULT TRUE,
    assigned_at TIMESTAMPTZ DEFAULT NOW(),
    UNIQUE(campaign_id, point_id, kader_user_id)
);

-- Master Voucher Warga
CREATE TABLE IF NOT EXISTS public.citizen_vouchers (
    id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
    campaign_id UUID NOT NULL REFERENCES public.donor_campaigns(id) ON DELETE CASCADE,
    ad_set_id UUID NOT NULL REFERENCES public.donor_ad_sets(id) ON DELETE CASCADE,
    point_id UUID NOT NULL REFERENCES public.ref_distribution_points(id),
    
    citizen_user_id UUID NOT NULL REFERENCES auth.users(id),
    citizen_nik_hash VARCHAR(64) NOT NULL, -- Hash untuk verifikasi frekuensi klaim
    citizen_kk_hash VARCHAR(64),
    
    voucher_qr_token VARCHAR(120) UNIQUE NOT NULL,
    emergency_code_6digit CHAR(6) NOT NULL, -- Kode darurat jika sinyal blank spot di posyandu
    
    claimed_at TIMESTAMPTZ DEFAULT NOW(),
    expires_at TIMESTAMPTZ NOT NULL, -- Dihitung berdasarkan 21 hari atau custom date
    redeemed_at TIMESTAMPTZ,
    
    status VARCHAR(30) NOT NULL DEFAULT 'claimed' CHECK (status IN ('claimed', 'redeemed', 'expired', 'canceled')),
    
    created_at TIMESTAMPTZ DEFAULT NOW()
);

-- Log Upaya Pengerjaan Kuis Warga (Maksimal 3 Kali & Kunci 30 Detik)
CREATE TABLE IF NOT EXISTS public.citizen_quiz_attempts (
    id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
    campaign_id UUID NOT NULL REFERENCES public.donor_campaigns(id) ON DELETE CASCADE,
    quiz_id UUID NOT NULL REFERENCES public.donor_ad_quizzes(id) ON DELETE CASCADE,
    citizen_user_id UUID NOT NULL REFERENCES auth.users(id),
    
    attempt_number INTEGER NOT NULL CHECK (attempt_number BETWEEN 1 AND 3),
    chosen_option CHAR(1) NOT NULL CHECK (chosen_option IN ('A', 'B', 'C', 'D')),
    is_correct BOOLEAN NOT NULL,
    viewing_duration_seconds INTEGER NOT NULL DEFAULT 0, -- Wajib >= 30 detik
    
    locked_until TIMESTAMPTZ, -- Diisi +30s jika salah upaya 1 & 2; diisi +24h jika salah upaya ke-3
    created_at TIMESTAMPTZ DEFAULT NOW()
);

-- Bukti Serah Terima Paket Fisik (Wajib Jepret Live Kamera & Geofence <= 20 Meter)
CREATE TABLE IF NOT EXISTS public.citizen_redemption_evidences (
    id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
    voucher_id UUID UNIQUE NOT NULL REFERENCES public.citizen_vouchers(id) ON DELETE CASCADE,
    point_id UUID NOT NULL REFERENCES public.ref_distribution_points(id),
    kader_assignment_id UUID NOT NULL REFERENCES public.donor_kader_assignments(id),
    
    -- Foto Wajib Live Camera Snapshot Langsung
    proof_photo_url TEXT NOT NULL,
    is_live_camera_capture BOOLEAN NOT NULL DEFAULT TRUE CHECK (is_live_camera_capture = TRUE),
    
    -- Verifikasi Titik GPS Scanner Kader
    scan_latitude DOUBLE PRECISION NOT NULL,
    scan_longitude DOUBLE PRECISION NOT NULL,
    gps_accuracy_meters DOUBLE PRECISION NOT NULL,
    distance_to_point_meters DOUBLE PRECISION NOT NULL,
    
    -- Validasi Toleransi Maksimal 20 Meter
    CONSTRAINT check_geofence_20m CHECK (distance_to_point_meters <= 20.0),
    
    device_model VARCHAR(100),
    captured_at TIMESTAMPTZ DEFAULT NOW()
);

-- Evaluasi Kepuasan Warga (Micro-Survey 1-Klik)
CREATE TABLE IF NOT EXISTS public.citizen_satisfaction_surveys (
    id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
    voucher_id UUID UNIQUE NOT NULL REFERENCES public.citizen_vouchers(id) ON DELETE CASCADE,
    campaign_id UUID NOT NULL REFERENCES public.donor_campaigns(id) ON DELETE CASCADE,
    
    rating_emoticon VARCHAR(20) NOT NULL CHECK (rating_emoticon IN ('sangat_bermanfaat', 'cukup', 'kurang')),
    numeric_score INTEGER NOT NULL CHECK (numeric_score IN (100, 75, 40)),
    
    helpful_for_kitchen BOOLEAN DEFAULT TRUE,
    friendly_service BOOLEAN DEFAULT TRUE,
    wish_more_programs BOOLEAN DEFAULT TRUE,
    
    citizen_note VARCHAR(150), -- Maksimal 150 karakter aspirasi
    submitted_at TIMESTAMPTZ DEFAULT NOW()
);

-- ============================================================================
-- 6. BUKU BESAR KEUANGAN & AUDIT TRAIL LOGS
-- ============================================================================

-- Buku Besar Pagu Donasi (No Cash Refund - Rollover Accounting)
CREATE TABLE IF NOT EXISTS public.donor_financial_ledger (
    id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
    campaign_id UUID NOT NULL REFERENCES public.donor_campaigns(id) ON DELETE CASCADE,
    donor_id UUID NOT NULL REFERENCES public.donors_profiles(id) ON DELETE CASCADE,
    
    entry_type VARCHAR(50) NOT NULL CHECK (entry_type IN (
        'budget_deposit_paid', 'wholesale_goods_spent', 'supervision_fee_darabaru', 'recirculated_unclaimed_stock'
    )),
    
    amount NUMERIC(14,2) NOT NULL,
    bank_reference_number VARCHAR(100),
    proof_attachment_url TEXT,
    notes TEXT,
    
    recorded_by_staff_id UUID NOT NULL REFERENCES auth.users(id),
    created_at TIMESTAMPTZ DEFAULT NOW()
);

-- Log Audit Transisi Status Kampanye
CREATE TABLE IF NOT EXISTS public.campaign_audit_logs (
    id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
    campaign_id UUID NOT NULL REFERENCES public.donor_campaigns(id) ON DELETE CASCADE,
    previous_status VARCHAR(30),
    new_status VARCHAR(30) NOT NULL,
    change_reason TEXT,
    actor_user_id UUID NOT NULL REFERENCES auth.users(id),
    created_at TIMESTAMPTZ DEFAULT NOW()
);

-- Log Deteksi Kecurangan / Anomali Lapangan
CREATE TABLE IF NOT EXISTS public.voucher_fraud_detection_logs (
    id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
    voucher_id UUID REFERENCES public.citizen_vouchers(id),
    point_id UUID REFERENCES public.ref_distribution_points(id),
    kader_user_id UUID REFERENCES auth.users(id),
    
    fraud_type VARCHAR(50) NOT NULL CHECK (fraud_type IN (
        'geofence_breach_gt_20m', 'mock_location_detected', 'gallery_upload_blocked', 'duplicate_scan_attempt'
    )),
    detected_distance_meters DOUBLE PRECISION,
    raw_payload JSONB,
    detected_at TIMESTAMPTZ DEFAULT NOW()
);

-- ============================================================================
-- 7. FUNGSI HITUNG JARAK (HAVERSINE) & REDEEM TERPADU
-- ============================================================================

-- Fungsi Murni SQL: Hitung Jarak Meter Dua Titik Koordinat GPS
CREATE OR REPLACE FUNCTION public.calculate_distance_meters(
    p_lat1 DOUBLE PRECISION,
    p_lon1 DOUBLE PRECISION,
    p_lat2 DOUBLE PRECISION,
    p_lon2 DOUBLE PRECISION
)
RETURNS DOUBLE PRECISION AS $$
DECLARE
    r CONSTANT DOUBLE PRECISION := 6371000.0; -- Radius Bumi dalam Meter
    dlat DOUBLE PRECISION;
    dlon DOUBLE PRECISION;
    a DOUBLE PRECISION;
    c DOUBLE PRECISION;
BEGIN
    dlat := radians(p_lat2 - p_lat1);
    dlon := radians(p_lon2 - p_lon1);
    a := sin(dlat / 2.0) * sin(dlat / 2.0) +
         cos(radians(p_lat1)) * cos(radians(p_lat2)) *
         sin(dlon / 2.0) * sin(dlon / 2.0);
    c := 2.0 * atan2(sqrt(a), sqrt(1.0 - a));
    RETURN r * c;
END;
$$ LANGUAGE plpgsql IMMUTABLE;

-- Prosedur Validasi Penukaran Voucher di Posyandu (Atomic Transaction)
CREATE OR REPLACE FUNCTION public.rpc_redeem_citizen_voucher(
    p_voucher_qr VARCHAR,
    p_proof_photo_url TEXT,
    p_is_live_camera BOOLEAN,
    p_scan_lat DOUBLE PRECISION,
    p_scan_lng DOUBLE PRECISION,
    p_gps_accuracy DOUBLE PRECISION,
    p_kader_user_id UUID
)
RETURNS JSONB AS $$
DECLARE
    v_voucher public.citizen_vouchers%ROWTYPE;
    v_point public.ref_distribution_points%ROWTYPE;
    v_kader_assign public.donor_kader_assignments%ROWTYPE;
    v_dist DOUBLE PRECISION;
BEGIN
    -- 1. Cari Voucher Berdasarkan QR
    SELECT * INTO v_voucher FROM public.citizen_vouchers WHERE voucher_qr_token = p_voucher_qr FOR UPDATE;
    IF NOT FOUND THEN
        RETURN jsonb_build_object('success', false, 'error_code', 'VOUCHER_NOT_FOUND', 'message', 'QR Voucher tidak dikenali.');
    END IF;

    -- 2. Cek Status Voucher
    IF v_voucher.status = 'redeemed' THEN
        RETURN jsonb_build_object('success', false, 'error_code', 'ALREADY_REDEEMED', 'message', 'Voucher ini sudah pernah ditebus.');
    ELSIF v_voucher.status = 'expired' OR v_voucher.expires_at < NOW() THEN
        RETURN jsonb_build_object('success', false, 'error_code', 'EXPIRED_VOUCHER', 'message', 'Masa berlaku voucher telah kedaluwarsa.');
    ELSIF v_voucher.status <> 'claimed' THEN
        RETURN jsonb_build_object('success', false, 'error_code', 'INVALID_STATUS', 'message', 'Status voucher tidak valid untuk penebusan.');
    END IF;

    -- 3. Cek Kamera Live (Dilarang Galeri)
    IF p_is_live_camera IS NOT TRUE THEN
        INSERT INTO public.voucher_fraud_detection_logs (voucher_id, kader_user_id, fraud_type)
        VALUES (v_voucher.id, p_kader_user_id, 'gallery_upload_blocked');
        RETURN jsonb_build_object('success', false, 'error_code', 'CAMERA_NOT_LIVE', 'message', 'Wajib jepret langsung dari kamera!');
    END IF;

    -- 4. Ambil Koordinat Pos Layanan Terdaftar
    SELECT * INTO v_point FROM public.ref_distribution_points WHERE id = v_voucher.point_id;
    IF NOT FOUND THEN
        RETURN jsonb_build_object('success', false, 'error_code', 'POINT_NOT_FOUND', 'message', 'Titik penukaran tidak ditemukan.');
    END IF;

    -- 5. Hitung Jarak Geofence ke Pos
    v_dist := public.calculate_distance_meters(p_scan_lat, p_scan_lng, v_point.latitude, v_point.longitude);

    IF v_dist > 20.0 THEN
        -- Catat Log Fraud Pelanggaran Radius Geofence
        INSERT INTO public.voucher_fraud_detection_logs (voucher_id, point_id, kader_user_id, fraud_type, detected_distance_meters)
        VALUES (v_voucher.id, v_point.id, p_kader_user_id, 'geofence_breach_gt_20m', v_dist);

        RETURN jsonb_build_object(
            'success', false, 
            'error_code', 'OUTSIDE_GEOFENCE', 
            'message', format('Anda berada di luar radius posyandu (Jarak: %s m, Maksimal: 20 m).', round(v_dist::numeric, 1))
        );
    END IF;

    -- 6. Cari Assignment Kader Aktif
    SELECT * INTO v_kader_assign FROM public.donor_kader_assignments 
    WHERE campaign_id = v_voucher.campaign_id AND point_id = v_voucher.point_id AND kader_user_id = p_kader_user_id;

    IF NOT FOUND THEN
        RETURN jsonb_build_object('success', false, 'error_code', 'KADER_UNAUTHORIZED', 'message', 'Petugas tidak ditugaskan di pos layanan ini.');
    END IF;

    -- 7. Update Status Voucher Menjadi Redeemed
    UPDATE public.citizen_vouchers 
    SET status = 'redeemed', redeemed_at = NOW()
    WHERE id = v_voucher.id;

    -- 8. Simpan Bukti Serah Terima
    INSERT INTO public.citizen_redemption_evidences (
        voucher_id, point_id, kader_assignment_id, proof_photo_url, 
        is_live_camera_capture, scan_latitude, scan_longitude, gps_accuracy_meters, distance_to_point_meters
    ) VALUES (
        v_voucher.id, v_point.id, v_kader_assign.id, p_proof_photo_url, 
        TRUE, p_scan_lat, p_scan_lng, p_gps_accuracy, v_dist
    );

    -- 9. Update Counter Kuota Ad Set & Alokasi WMS
    UPDATE public.donor_ad_sets SET redeemed_quota = redeemed_quota + 1 WHERE id = v_voucher.ad_set_id;
    UPDATE public.wms_campaign_allocations SET redeemed_quantity = redeemed_quantity + 1 WHERE ad_set_id = v_voucher.ad_set_id;

    RETURN jsonb_build_object(
        'success', true, 
        'voucher_id', v_voucher.id,
        'duty_code', v_kader_assign.duty_code,
        'redeemed_at', NOW(),
        'distance_meters', round(v_dist::numeric, 1)
    );
END;
$$ LANGUAGE plpgsql SECURITY DEFINER;

-- ============================================================================
-- 8. VIEW LAPORAN AMAN UNTUK DONATUR (ZERO-NIK & MASKED PRIVACY)
-- ============================================================================

CREATE OR REPLACE VIEW public.v_donor_redemption_reports AS
SELECT 
    v.id AS voucher_id,
    v.campaign_id,
    c.title AS campaign_title,
    ads.ad_set_name,
    
    -- ZERO-NIK COMPLIANCE: NIK Sama Sekali Tidak Dimunculkan
    -- Nama Warga Disamarkan Otomatis (Contoh: Budi S*****)
    CASE 
        WHEN p.raw_user_meta_data->>'full_name' IS NOT NULL THEN
            overlay(p.raw_user_meta_data->>'full_name' placing '*****' from 5 for 20)
        ELSE 'Warga Penerima'
    END AS masked_citizen_name,
    
    pt.point_name AS distribution_point_name,
    pt.kecamatan,
    pt.kelurahan,
    pt.rw,
    
    v.status AS voucher_status,
    v.claimed_at,
    v.redeemed_at,
    v.expires_at,
    
    ev.proof_photo_url,
    ev.distance_to_point_meters,
    ka.duty_code AS verified_by_duty_code, -- Menggunakan kode samaran tugas
    
    cs.rating_emoticon,
    cs.numeric_score AS satisfaction_score,
    cs.citizen_note AS citizen_aspirasi_text
    
FROM public.citizen_vouchers v
JOIN public.donor_campaigns c ON v.campaign_id = c.id
JOIN public.donor_ad_sets ads ON v.ad_set_id = ads.id
JOIN public.ref_distribution_points pt ON v.point_id = pt.id
LEFT JOIN auth.users p ON v.citizen_user_id = p.id
LEFT JOIN public.citizen_redemption_evidences ev ON v.id = ev.voucher_id
LEFT JOIN public.donor_kader_assignments ka ON ev.kader_assignment_id = ka.id
LEFT JOIN public.citizen_satisfaction_surveys cs ON v.id = cs.voucher_id;

-- ============================================================================
-- 9. PROSEDUR KUIS WARGA (3x KESEMPATAN & KUNCI 30 DETIK)
-- ============================================================================

CREATE OR REPLACE FUNCTION public.rpc_submit_citizen_quiz_answer(
    p_campaign_id UUID,
    p_quiz_id UUID,
    p_chosen_option CHAR(1),
    p_viewing_seconds INTEGER,
    p_citizen_user_id UUID
)
RETURNS JSONB AS $$
DECLARE
    v_quiz public.donor_ad_quizzes%ROWTYPE;
    v_last_attempt public.citizen_quiz_attempts%ROWTYPE;
    v_next_attempt INTEGER := 1;
    v_is_correct BOOLEAN := FALSE;
    v_lock_until TIMESTAMPTZ := NULL;
BEGIN
    -- 1. Validasi Kuis Ada
    SELECT * INTO v_quiz FROM public.donor_ad_quizzes WHERE id = p_quiz_id AND campaign_id = p_campaign_id;
    IF NOT FOUND THEN
        RETURN jsonb_build_object('success', false, 'error_code', 'QUIZ_NOT_FOUND', 'message', 'Soal kuis tidak ditemukan.');
    END IF;

    -- 2. Cek Riwayat Upaya Terakhir
    SELECT * INTO v_last_attempt 
    FROM public.citizen_quiz_attempts 
    WHERE campaign_id = p_campaign_id AND quiz_id = p_quiz_id AND citizen_user_id = p_citizen_user_id 
    ORDER BY created_at DESC LIMIT 1;

    IF FOUND THEN
        -- Cek Apakah Sedang Terkunci
        IF v_last_attempt.locked_until IS NOT NULL AND v_last_attempt.locked_until > NOW() THEN
            RETURN jsonb_build_object(
                'success', false, 
                'error_code', 'STILL_LOCKED', 
                'locked_until', v_last_attempt.locked_until,
                'message', 'Tombol terkunci. Silakan simak kembali materi edukasi selama 30 detik.'
            );
        END IF;

        IF v_last_attempt.is_correct THEN
            RETURN jsonb_build_object('success', true, 'already_passed', true, 'message', 'Anda sudah berhasil menyelesaikan kuis ini.');
        END IF;

        IF v_last_attempt.attempt_number >= 3 AND (v_last_attempt.created_at + INTERVAL '24 hours') > NOW() THEN
            RETURN jsonb_build_object(
                'success', false, 
                'error_code', 'MAX_ATTEMPTS_EXCEEDED', 
                'message', 'Batas 3 kali percobaan terlampaui. Anda baru dapat mencoba kembali setelah 24 jam.'
            );
        END IF;

        IF v_last_attempt.attempt_number < 3 THEN
            v_next_attempt := v_last_attempt.attempt_number + 1;
        ELSE
            v_next_attempt := 1; -- Reset setelah 24 jam
        END IF;
    END IF;

    -- 3. Cek Durasi Menyimak Materi (Wajib Minimal 30 Detik)
    IF p_viewing_seconds < 30 THEN
        RETURN jsonb_build_object(
            'success', false, 
            'error_code', 'VIEWING_TOO_SHORT', 
            'message', 'Anda wajib mempelajari materi karosel minimal 30 detik sebelum menjawab kuis.'
        );
    END IF;

    -- 4. Validasi Kunci Jawaban
    IF UPPER(p_chosen_option) = UPPER(v_quiz.correct_option) THEN
        v_is_correct := TRUE;
        v_lock_until := NULL;
    ELSE
        v_is_correct := FALSE;
        IF v_next_attempt < 3 THEN
            -- Kunci ulang 30 detik untuk percobaan berikutnya
            v_lock_until := NOW() + INTERVAL '30 seconds';
        ELSE
            -- Kunci 24 jam jika gagal pada percobaan ke-3
            v_lock_until := NOW() + INTERVAL '24 hours';
        END IF;
    END IF;

    -- 5. Rekam Log Pengerjaan Kuis
    INSERT INTO public.citizen_quiz_attempts (
        campaign_id, quiz_id, citizen_user_id, attempt_number, chosen_option, is_correct, viewing_duration_seconds, locked_until
    ) VALUES (
        p_campaign_id, p_quiz_id, p_citizen_user_id, v_next_attempt, UPPER(p_chosen_option), v_is_correct, p_viewing_seconds, v_lock_until
    );

    IF v_is_correct THEN
        RETURN jsonb_build_object(
            'success', true, 
            'is_correct', true, 
            'attempt_number', v_next_attempt, 
            'message', 'Jawaban tepat! Anda berhak mengklaim voucher bantuan.'
        );
    ELSE
        RETURN jsonb_build_object(
            'success', false, 
            'is_correct', false, 
            'attempt_number', v_next_attempt, 
            'remaining_attempts', (3 - v_next_attempt),
            'locked_until', v_lock_until,
            'message', CASE 
                WHEN v_next_attempt < 3 THEN 'Jawaban belum tepat. Silakan pelajari kembali slide karosel selama 30 detik.'
                ELSE 'Batas 3 kali percobaan terlampaui. Silakan coba kembali besok.'
            END
        );
    END IF;
END;
$$ LANGUAGE plpgsql SECURITY DEFINER;

-- ============================================================================
-- 10. PROSEDUR KLAIM VOUCHER ATOMIK WARGA (ANTI-RACE CONDITION & 21 HARI)
-- ============================================================================

CREATE OR REPLACE FUNCTION public.rpc_claim_donor_voucher(
    p_ad_set_id UUID,
    p_citizen_nik_hash VARCHAR,
    p_citizen_kk_hash VARCHAR,
    p_citizen_user_id UUID
)
RETURNS JSONB AS $$
DECLARE
    v_ad_set public.donor_ad_sets%ROWTYPE;
    v_campaign public.donor_campaigns%ROWTYPE;
    v_quiz_passed BOOLEAN := FALSE;
    v_existing_claim public.citizen_vouchers%ROWTYPE;
    v_today_claimed_count INTEGER := 0;
    v_expires_at TIMESTAMPTZ;
    v_qr_token VARCHAR(120);
    v_emergency_code CHAR(6);
    v_new_voucher_id UUID;
BEGIN
    -- 1. Kunci Baris Kuota Ad Set Secara Atomik (FOR UPDATE)
    SELECT * INTO v_ad_set FROM public.donor_ad_sets WHERE id = p_ad_set_id AND is_active = TRUE FOR UPDATE;
    IF NOT FOUND THEN
        RETURN jsonb_build_object('success', false, 'error_code', 'AD_SET_NOT_FOUND', 'message', 'Paket program penukaran tidak ditemukan.');
    END IF;

    -- 2. Ambil Data Kampanye Induk
    SELECT * INTO v_campaign FROM public.donor_campaigns WHERE id = v_ad_set.campaign_id;
    IF v_campaign.status <> 'active' THEN
        RETURN jsonb_build_object('success', false, 'error_code', 'CAMPAIGN_NOT_ACTIVE', 'message', 'Program belum atau sudah tidak aktif.');
    END IF;

    -- 3. Cek Ketersediaan Kuota Fisik
    IF v_ad_set.claimed_quota >= v_ad_set.allocated_quota THEN
        RETURN jsonb_build_object('success', false, 'error_code', 'QUOTA_EXHAUSTED', 'message', 'Mohon maaf, kuota voucher untuk wilayah ini telah habis.');
    END IF;

    -- 4. Cek Drip-Feeding Harian (Jika Dijadwalkan Bertahap)
    IF v_ad_set.drip_schedule_type = 'daily_drip' AND v_ad_set.daily_quota_limit > 0 THEN
        SELECT COUNT(*) INTO v_today_claimed_count 
        FROM public.citizen_vouchers 
        WHERE ad_set_id = p_ad_set_id AND claimed_at >= CURRENT_DATE;

        IF v_today_claimed_count >= v_ad_set.daily_quota_limit THEN
            RETURN jsonb_build_object('success', false, 'error_code', 'DAILY_QUOTA_REACHED', 'message', 'Kuota hari ini telah penuh. Kuota baru akan dibuka besok pagi.');
        END IF;
    END IF;

    -- 5. Validasi Kelulusan Kuis
    SELECT EXISTS (
        SELECT 1 FROM public.citizen_quiz_attempts 
        WHERE campaign_id = v_campaign.id AND citizen_user_id = p_citizen_user_id AND is_correct = TRUE
    ) INTO v_quiz_passed;

    IF NOT v_quiz_passed THEN
        RETURN jsonb_build_object('success', false, 'error_code', 'QUIZ_NOT_PASSED', 'message', 'Anda wajib menjawab kuis pemahaman materi terlebih dahulu.');
    END IF;

    -- 6. Validasi Aturan Frekuensi Klaim (Anti-Spam NIK & KK)
    IF v_ad_set.claim_frequency_rule = '1_per_nik' THEN
        SELECT * INTO v_existing_claim 
        FROM public.citizen_vouchers 
        WHERE campaign_id = v_campaign.id AND citizen_nik_hash = p_citizen_nik_hash AND status IN ('claimed', 'redeemed');

        IF FOUND THEN
            RETURN jsonb_build_object('success', false, 'error_code', 'NIK_ALREADY_CLAIMED', 'message', 'NIK Anda sudah pernah mengklaim voucher pada program ini.');
        END IF;
    ELSIF v_ad_set.claim_frequency_rule = '1_per_kk' THEN
        IF p_citizen_kk_hash IS NOT NULL THEN
            SELECT * INTO v_existing_claim 
            FROM public.citizen_vouchers 
            WHERE campaign_id = v_campaign.id AND citizen_kk_hash = p_citizen_kk_hash AND status IN ('claimed', 'redeemed');

            IF FOUND THEN
                RETURN jsonb_build_object('success', false, 'error_code', 'KK_ALREADY_CLAIMED', 'message', 'Kartu Keluarga (KK) Anda sudah pernah mengklaim kuota pada program ini.');
            END IF;
        END IF;
    END IF;

    -- 7. Hitung Waktu Kedaluwarsa (Default 21 Hari atau Custom Range)
    IF v_campaign.expiry_mode = 'custom_fixed_date' AND v_campaign.custom_expiry_date IS NOT NULL THEN
        v_expires_at := (v_campaign.custom_expiry_date::text || ' 23:59:59')::timestamptz;
    ELSE
        v_expires_at := NOW() + (COALESCE(v_campaign.expiry_days, 21) || ' days')::interval;
    END IF;

    -- 8. Generate Token QR & Kode Darurat 6-Karakter
    v_qr_token := 'DBV-' || UPPER(encode(gen_random_bytes(16), 'hex'));
    v_emergency_code := UPPER(substring(encode(gen_random_bytes(4), 'hex') from 1 for 6));

    -- 9. Insert Voucher Baru
    INSERT INTO public.citizen_vouchers (
        campaign_id, ad_set_id, point_id, citizen_user_id, citizen_nik_hash, citizen_kk_hash,
        voucher_qr_token, emergency_code_6digit, expires_at, status
    ) VALUES (
        v_campaign.id, v_ad_set.id, v_ad_set.target_point_id, p_citizen_user_id, p_citizen_nik_hash, p_citizen_kk_hash,
        v_qr_token, v_emergency_code, v_expires_at, 'claimed'
    ) RETURNING id INTO v_new_voucher_id;

    -- 10. Update Kuota Terklaim pada Ad Set
    UPDATE public.donor_ad_sets SET claimed_quota = claimed_quota + 1, updated_at = NOW() WHERE id = v_ad_set.id;

    RETURN jsonb_build_object(
        'success', true, 
        'voucher_id', v_new_voucher_id,
        'voucher_qr_token', v_qr_token,
        'emergency_code', v_emergency_code,
        'expires_at', v_expires_at,
        'message', 'Voucher berhasil diklaim! Tunjukkan QR Code ini di pos layanan sebelum masa berlaku habis.'
    );
END;
$$ LANGUAGE plpgsql SECURITY DEFINER;

-- ============================================================================
-- 11. PEKERJA OTOMASI KEDALUWARSA VOUCHER (AUTO-EXPIRE WORKER)
-- ============================================================================

CREATE OR REPLACE FUNCTION public.rpc_auto_expire_vouchers()
RETURNS JSONB AS $$
DECLARE
    v_expired_count INTEGER := 0;
BEGIN
    WITH expired_batch AS (
        UPDATE public.citizen_vouchers
        SET status = 'expired'
        WHERE status = 'claimed' AND expires_at < NOW()
        RETURNING id, ad_set_id, campaign_id
    )
    SELECT COUNT(*) INTO v_expired_count FROM expired_batch;

    RETURN jsonb_build_object(
        'success', true,
        'expired_vouchers_processed', v_expired_count,
        'timestamp', NOW()
    );
END;
$$ LANGUAGE plpgsql SECURITY DEFINER;

-- ============================================================================
-- 12. ROW-LEVEL SECURITY (RLS) POLICIES PADA SUBDOMAIN DONATUR
-- ============================================================================

-- Aktifkan RLS di Seluruh Tabel Donasi & WMS
ALTER TABLE public.ref_political_parties ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.ref_donation_categories ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.ref_distribution_points ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.ref_demographic_criteria ENABLE ROW LEVEL SECURITY;

ALTER TABLE public.donors_profiles ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.donor_team_members ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.donor_campaigns ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.donor_ad_sets ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.donor_ad_creatives ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.donor_ad_quizzes ENABLE ROW LEVEL SECURITY;

ALTER TABLE public.wms_inventory_items ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.wms_purchase_orders ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.wms_campaign_allocations ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.wms_unclaimed_stock_dispositions ENABLE ROW LEVEL SECURITY;

ALTER TABLE public.donor_kader_assignments ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.citizen_vouchers ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.citizen_quiz_attempts ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.citizen_redemption_evidences ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.citizen_satisfaction_surveys ENABLE ROW LEVEL SECURITY;

ALTER TABLE public.donor_financial_ledger ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.campaign_audit_logs ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.voucher_fraud_detection_logs ENABLE ROW LEVEL SECURITY;

-- POLICIES: Referensi Publik Bebas Dibaca (Read-Only)
CREATE POLICY "Public read political parties" ON public.ref_political_parties FOR SELECT USING (true);
CREATE POLICY "Public read donation categories" ON public.ref_donation_categories FOR SELECT USING (true);
CREATE POLICY "Public read distribution points" ON public.ref_distribution_points FOR SELECT USING (true);
CREATE POLICY "Public read demographic criteria" ON public.ref_demographic_criteria FOR SELECT USING (true);

-- POLICIES: Donatur Profil & Kampanye (Hanya Pemilik & Timnya)
CREATE POLICY "Donors manage own profile" ON public.donors_profiles 
    FOR ALL USING (auth.uid() = citizen_user_id);

CREATE POLICY "Campaign owners and team can view campaigns" ON public.donor_campaigns 
    FOR SELECT USING (
        EXISTS (SELECT 1 FROM public.donors_profiles dp WHERE dp.id = donor_id AND dp.citizen_user_id = auth.uid()) OR
        EXISTS (SELECT 1 FROM public.donor_team_members dtm WHERE dtm.donor_id = donor_campaigns.donor_id AND dtm.user_id = auth.uid())
    );

CREATE POLICY "Campaign owners can modify draft campaigns" ON public.donor_campaigns 
    FOR UPDATE USING (
        EXISTS (SELECT 1 FROM public.donors_profiles dp WHERE dp.id = donor_id AND dp.citizen_user_id = auth.uid()) AND status = 'draft'
    );

-- POLICIES: Warga Hanya Boleh Melihat Voucher & Kuis Sendiri
CREATE POLICY "Citizen view own vouchers" ON public.citizen_vouchers 
    FOR SELECT USING (auth.uid() = citizen_user_id);

CREATE POLICY "Citizen view own quiz attempts" ON public.citizen_quiz_attempts 
    FOR SELECT USING (auth.uid() = citizen_user_id);

-- POLICIES: Bukti Foto & Survei Kepuasan
CREATE POLICY "Citizen submit survey" ON public.citizen_satisfaction_surveys 
    FOR INSERT WITH CHECK (
        EXISTS (SELECT 1 FROM public.citizen_vouchers cv WHERE cv.id = voucher_id AND cv.citizen_user_id = auth.uid())
    );

