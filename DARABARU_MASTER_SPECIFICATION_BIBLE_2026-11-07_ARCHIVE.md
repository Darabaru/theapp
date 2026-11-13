# 📖 KITAB INDUK ARSITEKTUR & SISTEM TERPADU DARABARU (MASTER SPECIFICATION BIBLE)
### *Dokumentasi Paling Lengkap untuk Seluruh Agen AI, Developer, & Arsitek Sistem*

**Inisiator & Pemilik Sistem:** Russell ("Sekretarus") — Sekretaris PL Partai Golkar Cipondoh Indah, Kota Tangerang  
**Versi Sistem:** v1.0 Production Architecture  
**Tanggal Rilis:** 7 November 2026  
**Status:** DOKUMEN RESMI & MENGIKAT (Single Source of Truth)

---

## 🗂️ BAB 1: PETA LOKASI SEMUA BERKAS & SOURCE CODE (DIRECTORY INDEX)

Setiap agen AI yang masuk ke workspace wajib merujuk ke tabel lokasi fisik berkas berikut:

| Kategori | Path Lokasi Fisik File | Deskripsi Isi & Kegunaan |
|---|---|---|
| **Kitab Induk (Bible)** | `E:\darabaru\DARABARU_MASTER_SPECIFICATION_BIBLE.md` | Dokumen induk paling lengkap mencakup seluruh master data, alur bisnis, regulasi, dan kode. |
| **Konteks Agen AI** | `E:\darabaru\DARABARU_AGENT_CONTEXT.md` | Ringkasan instruksi kerja dan aturan batas kewenangan untuk agen AI. |
| **Spesifikasi Aplikasi** | `C:\Users\User\.gemini\antigravity\brain\cb2430af-de7c-4f49-a2a6-cfd29b2a2ff9\DARABARU_APP_SPECIFICATION.md` | Spesifikasi detail alur aplikasi, database DDL, dan sistem multi-merchant. |
| **Alur Pilot Lapangan** | `E:\darabaru\DARABARU_PILOT_FLOW_V0.md` | Alur kerja pengujian operasional skala 50–100 keluarga pertama. |
| **Aturan Penilaian Warga** | `E:\darabaru\DARABARU_PENILAIAN_V0.md` | Doktrin evaluasi, input aspirasi wajib, dan kepatuhan hukum pemilu. |
| **Intelijen Politik & Aktor** | `E:\Sekretarus\modular_sessions\MASTER_PROMPT_POLITICAL_PERSONNEL_PROFILING.md` | Profiling 13 aktor politik Kota Tangerang (Sachrudin, Rojak, Tatang, Omen, dll). |
| **Dossier Eksekutif** | `E:\Sekretarus\dossiers\EXECUTIVE_BRIEFING_DARABARU_EXTERNAL.md` | Naskah presentasi tingkat tinggi untuk investor dan pembuat kebijakan. |
| **Arsitektur Darurat (SOS)** | `E:\darabaru\DARABARU_EMERGENCY_LIFELINE_ARCHITECTURE.md` | Spesifikasi tombol darurat 110/112, SOS Lansia, dan hybrid mesh LoRaWAN. |
| **Proposal Pitch Dewan** | `E:\darabaru\PROPOSAL_INVESTASI_PITCH_DEWAN_RI.md` | Dokumen proposal penggalangan dukungan logistik untuk Caleg DPR RI. |
| **Indeks Blueprint Teknis** | `E:\darabaru\darabaru_blueprint_v0\README.md` | Folder berisi 6 dokumen arsitektur v0.2 (PRD, TRD, AFD, DBD, BSD, IPD). |
| **Source Code: Generator Deck** | `E:\darabaru\generate_executive_investor_deck.py` | Python script otomatis pembuat slide presentasi investor. |
| **Source Code: Visual Deck v2** | `E:\darabaru\generate_v2_executive_deck.py` | Python script pembuat deck grafis visual resolusi tinggi. |
| **Source Code: Briefing PDF** | `E:\Sekretarus\scripts\generate_darabaru_executive_briefing_pdf.py` | Python script pembuat berkas PDF resmi Executive Briefing. |
| **Source Code: Grafik & Chart**| `E:\darabaru\generate_clean_charts.py` & `make_pitch_graphics.py` | Script kalkulasi data metrik dan grafik pertumbuhan konstituen. |
| **Aset Visual & Gambar** | `E:\darabaru\pitch_assets\` | Direktori penyimpanan gambar mock-up UI aplikasi, icon, dan logo. |

---

## 🏛️ BAB 2: PARADIGMA PLATFORM & MULTI-MERCHANT ECOSYSTEM

DaraBaru beroperasi sebagai **Multi-Sided Platform / Marketplace Kedaulatan Warga**:

```mermaid
graph TD
    subgraph PUSAT ["PUSAT KENDALI (THE RUSSELL NEXUS)"]
        ADMIN["Web Admin Panel Terpusat\n(Monitoring Arus Dana, Kuota, & Fraud)"]
    end

    subgraph PENYEDIA ["5 KATEGORI MERCHANT (SISI SUPPLY)"]
        M1["1. Calon Dewan (Kandidat)\n[Beli Kuota, Pasang Feed & Serap Aspirasi]"]
        M2["2. Partai Verified\n[Master Holding Zonasi Dapil & Audit Caleg]"]
        M3["3. Warung Mitra UMKM\n[Titik Tebus Fisik Sembako & Cairkan Saldo]"]
        M4["4. Kelurahan & Perangkat (Posyandu)\n[Host Program Gizi Balita Stunting]"]
        M5["5. Perusahaan / Korporasi CSR\n[Funder Dana Non-APBD Berinsentif Pajak PP 93]"]
    end

    subgraph KONSUMEN ["SISI DEMAND (CONSUMER)"]
        WARGA["Warga / Penerima Manfaat\n(1 NIK = 1 ID, Verifikasi Rumah Tangga)"]
    end

    subgraph VERIFIKATOR ["SISI INTEGRITAS LAPANGAN"]
        KADER["Kader Verifikator (Posyandu, Teritorial, Donasi)\n[Survei Fisik Rumah, Scan QR, Beban Pembuktian]"]
    end

    M1 & M2 & M4 & M5 ==>|Alokasi Program & Voucher| ADMIN
    ADMIN ==>|Distribusi Voucher Berbasis Wilayah| WARGA
    WARGA ==>|Wajib: Review Feed & Input Aspirasi| M1
    WARGA ==>|Tukar QR Voucher| M3
    M3 ==>|Klaim Pencairan Dana| ADMIN
    KADER -.->|Survei Fisik & Validasi Rumah| WARGA
```

### Aturan Pokok Ekosistem:
1. **LPM Dikeluarkan dari Core Loop Software:** Tidak ada verifikasi birokrasi manual LPM di level kode/transaksi. Transaksi berjalan langsung antara Calon Dewan $\rightarrow$ Warga $\rightarrow$ Warung Mitra.
2. **Kandidat Sentris:** Fokus utama sponsor politik adalah **Calon Dewan (Kandidat Caleg)** yang sedang berjuang mencari suara dan butuh data konstituen terverifikasi (bukan petahana mapan).
3. **Form Factor Mobile-First:** Calon Dewan, Kader, Warung, dan Warga mengoperasikan aplikasi melalui smartphone. Russell mengendalikan sistem melalui Web Admin Panel Pusat.

---

## 📱 BAB 3: CIVIC INSTAGRAM FEED & SOCIAL COMMERCE

Antarmuka aplikasi warga dirancang mengadopsi kemudahan dan visual ala Instagram:

### 1. Komponen Profil Calon Dewan
* **Header Profil:** Foto profil formal, nama lengkap beserta gelar, logo partai, nomor urut, bio aspirasi (250 karakter), dan tautan eksternal resmi.
* **Stories 24 Jam:** Video pendek vertikal (rasio 9:16, maks. 30 detik) berisi sapaan atau info stok sembako hari ini.
* **Highlights (Sorotan):** Pengelompokan arsip kegiatan: `[Beras Gratis]`, `[Posyandu Sehat]`, `[Bina UMKM]`, `[Infrastruktur]`.
* **Dinding Testimoni & Rating Publik:** Menampilkan skor kepuasan (skala 1-5) dan galeri foto warga yang tersenyum memegang sembako (*proof-of-work* nyata caleg).

### 2. Postingan Feed dengan Tombol Voucher Dinamis
Setiap postingan foto/video kegiatan dewan dapat disematkan tombol voucher:
* **Jika Warga Memenuhi Syarat & Kuota Ada:**  
  Muncul tombol biru menyala: **`[KLAIM VOUCHER SEMBAKO]`**.
* **Jika Warga/Keluarga Sudah Pernah Klaim / Kuota Habis:**  
  Tombol otomatis berubah menjadi teks abu-abu pasif: **`[Voucher Telah Diklaim Keluarga Anda]`** dan postingan berfungsi sebagai tampilan biasa (*view-only*).

### 3. Civic Toll Gate (Kewajiban Input Masukan Warga)
Saat tombol klaim diklik, warga **WAJIB** menyelesaikan 2 langkah sebelum voucher terbit:
1. *Evaluasi Relevansi Program:* Memilih 1 dari 3 opsi (`Sangat Relevan` / `Cukup Membantu` / `Kurang Sesuai`).
2. *Input Aspirasi Teritorial:* Wajib menuliskan minimal 15 karakter permasalahan lingkungannya (misal: *"Lampu jalan di RT 03 mati sudah sebulan"*).  
*Data ini direkam dan disajikan ke dashboard dewan sebagai basis data isu lapangan per-RT/RW.*

---

## 🗣️ BAB 4: CIVIC PLAIN-LANGUAGE ENGINE (MODUL KAMUS RAKYAT)

Modul ini menerjemahkan istilah politik birokrasi yang rumit menjadi bahasa sederhana yang dipahami emak-emak dan bapak-bapak di akar rumput:

### 1. Kamus Tingkat Parlemen
* **DPRD Kota:** Diterjemahkan menjadi **"Dewan Urusan Kota Kita"** *(Urusan jalanan kampung, puskesmas, bansos kelurahan, sampah, got/saluran air)*.
* **DPRD Provinsi:** Diterjemahkan menjadi **"Dewan Urusan Provinsi"** *(Urusan jalan raya besar, SMA/SMK Negeri, RSUD Provinsi Banten)*.
* **DPR RI:** Diterjemahkan menjadi **"Dewan Urusan Nasional (Pusat)"** *(Urusan bantuan pangan nasional, sertifikat tanah, program KIP/BPJS Pusat)*.

### 2. Kamus Bidang Komisi
* **Komisi I:** *"Bidang Pelayanan RT/RW & Ketertiban"*
* **Komisi II:** *"Bidang Bantuan Modal Warung & UMKM"*
* **Komisi III:** *"Bidang Perbaikan Jalan, Got, Banjir & Bedah Rumah"*
* **Komisi IV:** *"Bidang Beras Murah, Kesehatan Posyandu & Sekolah"*

### 3. Smart Match Badge (Deteksi Otomatis Dapil Warga)
Warga tidak mengerti arti "Dapil 3". Sistem otomatis mencocokkan kelurahan tempat tinggal warga dengan cakupan wilayah caleg:
* Jika warga tinggal di Cipondoh Indah dan membuka profil Caleg Dapil 3:  
  Muncul lencana hijau terang: **`[✓ CALON DEWAN WILAYAH ANDA]`**  
  *Menjangkau wilayah tempat tinggal Anda di Kelurahan Cipondoh Indah.*
* Jika bukan dapilnya:  
  Muncul label netral: *`[Bukan Wilayah Pemilihan Anda - Hanya Informasi]`*.

---

## 🔒 BAB 5: KEAMANAN DUAL-VAULT & KEPATUHAN HUKUM (UU PDP & UU ITE)

DaraBaru menerapkan arsitektur isolasi data bertingkat untuk melindungi inisiator dari sanksi hukum pemilu maupun kebocoran siber:

```
+-----------------------------------------------------------------------------------+
|                        GUDANG 1: OPERATIONAL APP DATABASE                         |
|                 (Server Hot Publik - Aman Jika Diretas Sekalipun)                 |
+-----------------------------------------------------------------------------------+
| - UUID Warga, Nama Panggilan, No HP (OTP WhatsApp)                                |
| - RT, RW, Kelurahan, Koordinat GPS, Foto Rumah                                    |
| - NIK Hash (SHA-256 Kriptografi Satu Arah)                                        |
| - Status Verifikasi & Log Voucher                                                 |
| >>> CATATAN: TIDAK MENYIMPAN SEBUTIR PUN DATA ANGKA NIK ATAU FOTO FISIK KTP <<<    |
+-----------------------------------------------------------------------------------+
                                          |
                                          | Terpisah Jaringan & Enkripsi
                                          v
+-----------------------------------------------------------------------------------+
|                        GUDANG 2: ENCRYPTED COLD STORAGE                           |
|                        (Air-Gapped Identity Vault)                                |
+-----------------------------------------------------------------------------------+
| - Angka NIK Asli: Terenkripsi AES-256-GCM                                         |
| - File Foto KTP Asli: Terenkripsi dengan Dynamic Watermark Audit                  |
| - Hanya diakses saat sengketa hukum resmi atau audit berkala                      |
+-----------------------------------------------------------------------------------+
```

### Doktrin Praduga Valid & Beban Pembuktian di Tangan Kader:
* Data pendaftaran warga secara hukum sistem berstatus **Asumsi Sah & Valid**.
* Kader yang melakukan survei fisik ke rumah warga bertindak sebagai verifikator.
* **Jika kader menolak kelayakan warga:** Beban pembuktian wajib dipenuhi oleh kader. Kader wajib mengunggah: (1) Foto bukti fisik rumah/lokasi fiktif, (2) Alasan tertulis spesifik, dan (3) Konfirmasi tertulis dari Ketua RT setempat. Tanpa ketiga bukti ini, sistem menolak pembatalan hak warga.

---

## 👨‍👩‍👧‍👦 BAB 6: HOUSEHOLD CLUSTERING & REFERRAL ENGINE

### 1. Korelasi Rumah Tangga (Household Clustering)
* Sistem mengikat akun-akun yang tinggal di satu atap ke dalam satu `household_cluster_id` melalui irisan: **Alamat RT/RW yang sama + Titik GPS radius < 10 meter + Hash Nomor Kartu Keluarga (KK)**.
* **Program Berskala Keluarga (Contoh: Beras 5 Kg):** Berlaku batasan **1 voucher per rumah tangga**. Jika suami sudah klaim, aplikasi istri/anak otomatis terkunci agar pembagian merata se-kelurahan.
* **Program Berskala Individu (Contoh: Posyandu Balita/Lansia):** Berlaku kuota per jiwa.
* **Flag Hambatan Mobilitas:** Lansia, orang sakit kronis, atau difabel diberi tanda `is_mobility_impaired = TRUE`, yang otomatis mengunci metode penyerahan ke **Delivery (Diantar ke Rumah)**.

### 2. Referral Engine (Non-PJP Compliant)
* Setiap warga memiliki tautan dan kode rujukan unik: `darabaru.id/r/[KODE_WARGA]`.
* Warga yang berhasil mengajak tetangganya mendaftar dan lolos verifikasi kader memperoleh poin reward setara nilai Rupiah (misal: Rp 10.000).
* **Kepatuhan Regulasi Bank Indonesia:** Poin referral **TIDAK DAPAT ditarik tunai**, melainkan wajib dikonversi menjadi **E-Voucher Belanja Sembako Tambahan** di Warung Mitra UMKM. Ini memutar perputaran uang di warung lokal dan 100% legal.

---

## 🗄️ BAB 7: KAMUS MASTER DATA LENGKAP & POSTGRESQL DDL

Berikut skema struktur database relasional siap pakai (*production-grade*):

```sql
-- EKSTENSI SISTEM
CREATE EXTENSION IF NOT EXISTS "uuid-ossp";

-- 1. TABEL PENGGUNA (WARGA / CONSUMER)
CREATE TABLE users_warga (
    warga_id UUID PRIMARY KEY DEFAULT uuid_generate_v4(),
    phone_number VARCHAR(15) UNIQUE NOT NULL,
    full_name VARCHAR(150) NOT NULL,
    avatar_url TEXT,
    selfie_verification_url TEXT,
    house_photo_url TEXT,
    household_cluster_id UUID,
    nik_hash CHAR(64) UNIQUE NOT NULL, -- SHA-256 satu arah
    birth_date DATE NOT NULL,
    gender CHAR(1) CHECK (gender IN ('L', 'P')),
    marital_status VARCHAR(20) DEFAULT 'BELUM_MENIKAH',
    employment_status VARCHAR(30) DEFAULT 'PENGANGGURAN',
    workplace_sector VARCHAR(100),
    address_text TEXT NOT NULL,
    rt VARCHAR(3) NOT NULL,
    rw VARCHAR(3) NOT NULL,
    kelurahan VARCHAR(100) NOT NULL,
    kecamatan VARCHAR(100) NOT NULL,
    latitude DECIMAL(10, 8),
    longitude DECIMAL(11, 8),
    family_dependents_count INT DEFAULT 1,
    has_toddler_or_pregnant BOOLEAN DEFAULT FALSE,
    has_elderly BOOLEAN DEFAULT FALSE,
    is_mobility_impaired BOOLEAN DEFAULT FALSE,
    emergency_contact_phone VARCHAR(15),
    personal_qr_secret VARCHAR(64) NOT NULL,
    verification_status VARCHAR(20) DEFAULT 'DRAFT', -- DRAFT, TERJADWAL, VERIFIED_ELIGIBLE, DITOLAK
    created_at TIMESTAMP WITH TIME ZONE DEFAULT CURRENT_TIMESTAMP
);

-- 2. TABEL CALON DEWAN (MERCHANT KAMPANYE)
CREATE TABLE users_calon_dewan (
    dewan_id UUID PRIMARY KEY DEFAULT uuid_generate_v4(),
    phone_number VARCHAR(15) UNIQUE NOT NULL,
    full_name_with_title VARCHAR(150) NOT NULL,
    popular_name VARCHAR(100),
    party_name VARCHAR(100) NOT NULL,
    electoral_level VARCHAR(20) NOT NULL, -- DPRD_KOTA, DPRD_PROV, DPR_RI
    plain_level_title VARCHAR(100),       -- 'Dewan Urusan Kota Kita'
    dapil_name VARCHAR(150) NOT NULL,     -- 'Dapil 3 Kota Tangerang'
    dapil_covered_districts TEXT,         -- 'Kec. Cipondoh & Kec. Pinang'
    dapil_covered_villages JSONB,         -- Array seluruh nama kelurahan cakupan
    ballot_number INT,
    commission_focus VARCHAR(100),       -- 'Komisi IV: Beras & Posyandu'
    what_can_help_desc TEXT,              -- Bahasa rakyat apa yang bisa dibantu
    avatar_url TEXT NOT NULL,
    cover_banner_url TEXT,
    bio_summary VARCHAR(255),
    external_link_url TEXT,
    service_rating_score DECIMAL(3, 2) DEFAULT 5.00,
    created_at TIMESTAMP WITH TIME ZONE DEFAULT CURRENT_TIMESTAMP
);

-- 3. TABEL KADER VERIFIKATOR (PETUGAS LAPANGAN)
CREATE TABLE users_kader (
    kader_id UUID PRIMARY KEY DEFAULT uuid_generate_v4(),
    phone_number VARCHAR(15) UNIQUE NOT NULL,
    full_name VARCHAR(150) NOT NULL,
    avatar_url TEXT,
    sub_role VARCHAR(30) NOT NULL, -- KADER_POSYANDU, KADER_TERITORIAL, KADER_DONASI
    assigned_kelurahan VARCHAR(100) NOT NULL,
    assigned_rw VARCHAR(3),
    total_surveys_completed INT DEFAULT 0,
    is_active BOOLEAN DEFAULT TRUE,
    created_at TIMESTAMP WITH TIME ZONE DEFAULT CURRENT_TIMESTAMP
);

-- 4. TABEL WARUNG MITRA UMKM (MERCHANT FISIK)
CREATE TABLE users_merchants (
    merchant_id UUID PRIMARY KEY DEFAULT uuid_generate_v4(),
    phone_number VARCHAR(15) UNIQUE NOT NULL,
    store_name VARCHAR(150) NOT NULL,
    owner_name VARCHAR(150) NOT NULL,
    address_text TEXT NOT NULL,
    rt VARCHAR(3) NOT NULL,
    rw VARCHAR(3) NOT NULL,
    kelurahan VARCHAR(100) NOT NULL,
    latitude DECIMAL(10, 8),
    longitude DECIMAL(11, 8),
    physical_stock_quota INT DEFAULT 0,
    wallet_balance_idr NUMERIC(14, 2) DEFAULT 0.00,
    bank_name VARCHAR(50),
    bank_account_number VARCHAR(50),
    is_store_open BOOLEAN DEFAULT TRUE,
    created_at TIMESTAMP WITH TIME ZONE DEFAULT CURRENT_TIMESTAMP
);

-- 5. TABEL PROGRAM VOUCHER
CREATE TABLE voucher_programs (
    program_id UUID PRIMARY KEY DEFAULT uuid_generate_v4(),
    dewan_id UUID REFERENCES users_calon_dewan(dewan_id) ON DELETE CASCADE,
    program_title VARCHAR(200) NOT NULL,
    item_description VARCHAR(150) NOT NULL, -- 'Beras Premium 5 Kg'
    unit_cost_idr NUMERIC(12, 2) NOT NULL,
    total_quota INT NOT NULL,
    remaining_quota INT NOT NULL,
    target_kelurahan VARCHAR(100) NOT NULL,
    is_family_restricted BOOLEAN DEFAULT TRUE,
    start_date DATE NOT NULL,
    end_date DATE NOT NULL,
    status VARCHAR(20) DEFAULT 'ACTIVE'
);

-- 6. TABEL FEED & POSTINGAN CIVIC INSTAGRAM
CREATE TABLE civic_posts (
    post_id UUID PRIMARY KEY DEFAULT uuid_generate_v4(),
    dewan_id UUID REFERENCES users_calon_dewan(dewan_id) ON DELETE CASCADE,
    media_type VARCHAR(10) CHECK (media_type IN ('IMAGE', 'VIDEO')),
    media_urls JSONB NOT NULL,
    caption_text TEXT,
    is_voucher_enabled BOOLEAN DEFAULT FALSE,
    linked_program_id UUID REFERENCES voucher_programs(program_id),
    likes_count INT DEFAULT 0,
    created_at TIMESTAMP WITH TIME ZONE DEFAULT CURRENT_TIMESTAMP
);

-- 7. TABEL CIVIC TOLL GATE (MASUKAN ASPIRASI WAJIB)
CREATE TABLE civic_aspirations (
    aspiration_id UUID PRIMARY KEY DEFAULT uuid_generate_v4(),
    warga_id UUID REFERENCES users_warga(warga_id),
    dewan_id UUID REFERENCES users_calon_dewan(dewan_id),
    program_id UUID REFERENCES voucher_programs(program_id),
    relevance_rating VARCHAR(30) NOT NULL,
    aspiration_text TEXT NOT NULL, -- Wajib min. 15 karakter
    submitted_at TIMESTAMP WITH TIME ZONE DEFAULT CURRENT_TIMESTAMP
);

-- 8. TABEL KLAIM E-VOUCHER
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

-- 9. TABEL VERIFIKASI LAPANGAN KADER (BEBAN PEMBUKTIAN)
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

-- 10. TABEL TESTIMONI & DINDING BUKTI DEWAN
CREATE TABLE fulfillment_testimonials (
    testimonial_id UUID PRIMARY KEY DEFAULT uuid_generate_v4(),
    voucher_id UUID REFERENCES claimed_vouchers(voucher_id),
    dewan_id UUID REFERENCES users_calon_dewan(dewan_id),
    warga_id UUID REFERENCES users_warga(warga_id),
    proof_photo_url TEXT NOT NULL,
    service_satisfaction VARCHAR(20) DEFAULT 'SANGAT_PUAS',
    short_message TEXT,
    is_featured_on_wall BOOLEAN DEFAULT TRUE,
    created_at TIMESTAMP WITH TIME ZONE DEFAULT CURRENT_TIMESTAMP
);

-- 11. TABEL COLD STORAGE KREDENSIAL (AIR-GAPPED IDENTITY VAULT)
CREATE TABLE identity_vault_ktp (
    vault_id UUID PRIMARY KEY DEFAULT uuid_generate_v4(),
    warga_id UUID UNIQUE NOT NULL,
    raw_nik_encrypted BYTEA NOT NULL,
    ktp_photo_encrypted BYTEA NOT NULL,
    encryption_algorithm VARCHAR(20) DEFAULT 'AES-256-GCM',
    last_audited_at TIMESTAMP WITH TIME ZONE DEFAULT CURRENT_TIMESTAMP
);
```

---

## 🎯 INSTRUKSI UNTUK AGEN AI LAIN YANG MEMBACA BERKAS INI:
1. **Dilarang mengubah atau mengembalikan peran LPM ke alur inti transaksi.** LPM murni mitra luar, bukan penentu transaksi software.
2. **Dilarang membatalkan kewajiban input aspirasi warga.** Masukan warga adalah nilai tukar sah terbitnya voucher.
3. **Dilarang menyimpan angka NIK asli atau KTP mentah di database aplikasi publik.** Wajib patuhi arsitektur Dual-Vault.
4. **Gunakan dokumen ini sebagai panduan mutlak** dalam membangun modul frontend, backend API, maupun skrip deployment.
