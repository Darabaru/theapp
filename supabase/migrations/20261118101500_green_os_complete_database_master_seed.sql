-- ==============================================================================
-- GREEN OS: COMPLETE MASTER DATA SEED (DATABASE AS SINGLE SOURCE OF TRUTH)
-- Migration: 20261118101500_green_os_complete_database_master_seed.sql
-- Target Database: PostgreSQL 15+ (Supabase)
-- Purpose: Mengeliminasi data hardcoded di frontend dan memindahkan seluruh
--          parameter teritorial, TPS, saksi, insiden, APK, & pemuda ke tabel database.
-- ==============================================================================

-- 1. SEED MASTER TPS & PENUGASAN SAKSI SAMPLE
INSERT INTO public.green_master_tps (
    tps_id, kelurahan_id, tps_number, total_dpt, dpt_laki_laki, dpt_perempuan,
    address_location, rt, rw, geo_latitude, geo_longitude, pkb_target_votes, is_vulnerable_tps
) VALUES
('TPS_KOTA_CIPONDOH_KENANGA_001', 'KOTA_CIPONDOH_KENANGA', '001', 285, 142, 143, 'Halaman SDN Kenanga 1 Jl. Hasyim Ashari', '01', '02', -6.18520, 106.67410, 75, FALSE),
('TPS_KOTA_CIPONDOH_KENANGA_002', 'KOTA_CIPONDOH_KENANGA', '002', 290, 145, 145, 'Balai Warga RT 02/RW 02 Gg. Ambon', '02', '02', -6.18580, 106.67480, 70, FALSE),
('TPS_KAB_PASAR_KEMIS_KUTAJAYA_001', 'KAB_PASAR_KEMIS_KUTAJAYA', '001', 278, 140, 138, 'Posyandu Mawar RT 03/RW 04 Kutajaya', '03', '04', -6.16230, 106.53120, 85, FALSE),
('TPS_KAB_PASAR_KEMIS_KUTAJAYA_002', 'KAB_PASAR_KEMIS_KUTAJAYA', '002', 282, 139, 143, 'Madrasah Diniyah Kutajaya', '04', '04', -6.16290, 106.53180, 80, FALSE),
('TPS_TANGSEL_PAMULANG_BARAT_001', 'TANGSEL_PAMULANG_PAMULANG_BARAT', '001', 295, 148, 147, 'Gedung Serbaguna RW 08 Surya Kencana', '04', '08', -6.34210, 106.73520, 65, TRUE)
ON CONFLICT (tps_id) DO NOTHING;

INSERT INTO public.green_saksi_assignments (
    saksi_id, tps_id, saksi_role, full_name, nik_hash, whatsapp_encrypted,
    mandate_letter_number, honor_amount, honor_payment_status, dday_attendance_status
) VALUES
('SAKSI_CPN_001', 'TPS_KOTA_CIPONDOH_KENANGA_001', 'SAKSI_DALAM', 'Muhammad Syahril', 'hash_nik_saksi_001', 'enc_081299001', 'SK-BAPILU-PKB-2029-001', 350000, 'DP_DIBAYAR', 'STANDBY'),
('SAKSI_CPN_002', 'TPS_KOTA_CIPONDOH_KENANGA_002', 'SAKSI_DALAM', 'Abdul Rozak, S.Pd.', 'hash_nik_saksi_002', 'enc_081299002', 'SK-BAPILU-PKB-2029-002', 350000, 'DP_DIBAYAR', 'STANDBY'),
('SAKSI_KTJ_001', 'TPS_KAB_PASAR_KEMIS_KUTAJAYA_001', 'SAKSI_DALAM', 'Ahmad Khoirul Anam', 'hash_nik_saksi_003', 'enc_081299003', 'SK-BAPILU-PKB-2029-003', 350000, 'DP_DIBAYAR', 'STANDBY'),
('SAKSI_KTJ_002', 'TPS_KAB_PASAR_KEMIS_KUTAJAYA_002', 'SAKSI_DALAM', 'Ust. Miftah Faridl', 'hash_nik_saksi_004', 'enc_081299004', 'SK-BAPILU-PKB-2029-004', 350000, 'DP_DIBAYAR', 'STANDBY'),
('SAKSI_PML_001', 'TPS_TANGSEL_PAMULANG_BARAT_001', 'SAKSI_DALAM', 'Fajar Ramadhan', 'hash_nik_saksi_005', 'enc_081299005', 'SK-BAPILU-PKB-2029-005', 350000, 'DP_DIBAYAR', 'STANDBY')
ON CONFLICT (saksi_id) DO NOTHING;

-- 2. SEED MASTER INSIDEN KECURANGAN & GAKKUMDU (GAKKUMDU HOTLINE)
INSERT INTO public.green_election_incidents (
    incident_id, incident_type, suspect_party, suspect_candidate_name,
    kelurahan_id, tps_id, incident_timestamp, description,
    threat_severity, bawaslu_report_status, handling_advocate_id
) VALUES
('INC-20261118-001', 'MONEY_POLITICS_SERANGAN_FAJAR', 'PDI-P', 'Relawan Caleg Marinus Gea', 'KOTA_KARAWACI_BOJONG_JAYA', NULL, '2026-11-18 08:30:00+07', 'Pembagian amplop tunai Rp 100.000 berselubung stiker caleg rival di depan pos ronda RT 03.', 'TINGGI', 'REGISTER_BAWASLU', 'ADV_RANO_01'),
('INC-20261118-002', 'PERUSAKAN_APK_PKB', 'Partai NasDem', 'Simpatisan WH', 'KOTA_PINANG_KUNCIRAN', NULL, '2026-11-17 23:15:00+07', 'Perobekan 15 banner baksos pemuda KNPI & Moh. Rano Alfath di sepanjang jalan utama Pinang.', 'SEDANG', 'DILAPORKAN_PANWASLU', 'ADV_RANO_01'),
('INC-20261118-003', 'NETRALITAS_ASN_KEPALA_DESA', 'Partai Golkar', 'Oknum Kades Pantura', 'KAB_SEPATAN_KAYU_AGUNG', NULL, '2026-11-16 14:00:00+07', 'Penggalangan ketua RT oleh oknum Kades dengan ancaman pencabutan insentif bila tidak memilih caleg tertentu.', 'DARURAT_NASIONAL', 'PROSES_GAKKUMDU', 'ADV_RANO_02')
ON CONFLICT (incident_id) DO NOTHING;

-- 3. SEED MASTER PLENO PPK KECAMATAN RECAPITULATION AUDIT
INSERT INTO public.green_master_ppk_recapitulation (
    recap_id, city_name, kecamatan_name, total_tps_in_kecamatan, total_c1_collected,
    internal_c1_pkb_total, internal_c1_pdip_total, internal_c1_nasdem_total,
    official_ppk_pkb_total, official_ppk_pdip_total, official_ppk_nasdem_total,
    is_discrepancy_alert, dispute_filed_to_bawaslu, saksi_ppk_name
) VALUES
('PPK_KOTA_CIPONDOH', 'Kota Tangerang', 'Cipondoh', 320, 320, 14500, 12800, 8900, 14500, 12800, 8900, FALSE, FALSE, 'H. Ahmad Fauzi (Saksi PPK)'),
('PPK_KOTA_PINANG', 'Kota Tangerang', 'Pinang', 290, 285, 12800, 11500, 14200, 12100, 11500, 14900, TRUE, TRUE, 'Drs. Subhan (Saksi PPK)'),
('PPK_KAB_PASAR_KEMIS', 'Kabupaten Tangerang', 'Pasar Kemis', 410, 410, 22400, 16200, 7800, 22400, 16200, 7800, FALSE, FALSE, 'Ust. Badri (Saksi PPK)'),
('PPK_TANGSEL_PAMULANG', 'Kota Tangerang Selatan', 'Pamulang', 380, 375, 15800, 18900, 9200, 15800, 18900, 9200, FALSE, FALSE, 'Nurlaila Sari, M.Kn. (Saksi PPK)')
ON CONFLICT (recap_id) DO NOTHING;

-- 4. SEED MASTER KOMUNITAS PEMUDA & E-SPORT KNPI
INSERT INTO public.green_master_youth_communities (
    community_id, community_name, community_category, city_name, leader_name,
    leader_phone_encrypted, total_active_members, knpi_partnership_status, last_event_sponsored
) VALUES
('YTH_MLBB_TGR_01', 'Komunitas Mobile Legends Tangerang Juara', 'ESPORT_MOBILE_LEGENDS', 'Kota Tangerang', 'Kevin Sanjaya Pratama', 'enc_0819001', 350, 'ACTIVE_PARTNER', 'Turnamen Piala Pemuda KNPI Rano Alfath Cup 2026'),
('YTH_PUBG_TGR_02', 'Squad PUBG Battleground Pantura', 'ESPORT_PUBG', 'Kabupaten Tangerang', 'Riyan Hidayat', 'enc_0819002', 220, 'ACTIVE_PARTNER', 'Liga e-Sport Pelajar Tangerang Utara'),
('YTH_KARTA_CPN_03', 'Forum Karang Taruna Cipondoh Makmur', 'KARANG_TARUNA_RW', 'Kota Tangerang', 'Bayu Anggoro', 'enc_0819003', 180, 'ACTIVE_PARTNER', 'Bakti Sosial & Pelatihan Barista UMKM'),
('YTH_BEM_UMT_04', 'Aliansi Aktivis Mahasiswa UMT Tangerang', 'BEM_MAHASISWA', 'Kota Tangerang', 'Rifaldi Hakim', 'enc_0819004', 150, 'ACTIVE_PARTNER', 'Seminar Hukum & Masa Depan Demokrasi Banten III')
ON CONFLICT (community_id) DO NOTHING;

-- 5. SEED MASTER ASET FISIK ALAT PERAGA KAMPANYE (APK)
INSERT INTO public.green_master_apk_assets (
    asset_id, asset_type, kelurahan_id, location_description,
    geo_latitude, geo_longitude, target_impressions_daily, cost_production, physical_condition
) VALUES
('APK_BILLBOARD_01', 'BILLBOARD_BESAR', 'KOTA_CIPONDOH_KENANGA', 'Simpang Lampu Merah Jl. KH Hasyim Ashari Poris', -6.18210, 106.67100, 45000, 8500000, 'UTUH_TERLIHAT'),
('APK_BALIHO_02', 'BALIHO_STRATEGIS', 'KAB_PASAR_KEMIS_KUTAJAYA', 'Pintu Gerbang Utama Perumahan Kutajaya Pasar Kemis', -6.16100, 106.53050, 25000, 1200000, 'UTUH_TERLIHAT'),
('APK_BANNER_03', 'BANNER_WARUNG', 'KAB_KELAPA_DUA_BENCONGAN', 'Warung Kelontong Madura Mas Hasan (Mitra 01)', -6.21400, 106.59800, 3500, 75000, 'UTUH_TERLIHAT'),
('APK_SPANDUK_04', 'SPANDUK_GANG', 'TANGSEL_PAMULANG_PAMULANG_BARAT', 'Jalan Masuk RW 08 Surya Kencana Pamulang Barat', -6.34180, 106.73490, 8000, 150000, 'UTUH_TERLIHAT')
ON CONFLICT (asset_id) DO NOTHING;
