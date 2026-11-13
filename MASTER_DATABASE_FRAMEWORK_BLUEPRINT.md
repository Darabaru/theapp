# 🏛️ BLUEPRINT ARSITEKTUR MASTER DATABASE FRAMEWORK
## Civic & Social Operating System Indonesia (DaraBaru)
### *Skala Rollout: Tangerang Raya (Kota Tangerang, Tangerang Selatan, Kab. Tangerang) -> DKI Jakarta -> Skala Nasional*

---

## 📑 DAFTAR ISI
1. [Prinsip Arsitektur, Zero-Trust, & Kepatuhan Regulasi](#1-prinsip-arsitektur-zero-trust--kepatuhan-regulasi)
2. [Skema Pengkodean Angka Hierarki Nasional (Numerical Taxonomy Engine)](#2-skema-pengkodean-angka-hierarki-nasional-numerical-taxonomy-engine)
   - 2.1 Wilayah Administratif Berjenjang (16-Digit Kemendagri-BPS-RT-RW)
   - 2.2 Taksonomi Demografi & Vital Status
   - 2.3 Taksonomi Kelembagaan Universal (Universal Institutional Taxonomy)
   - 2.4 Taksonomi Bahan Pangan & Komposisi Gizi (Food & Nutrition Taxonomy)
3. [Spesifikasi 10 Master Domain Tables & DDL Architecture](#3-spesifikasi-10-master-domain-tables--ddl-architecture)
   - Domain 01: Geo & Administrative Territorial
   - Domain 02: Citizen Identity Vault & Demographic Intelligence
   - Domain 03: Family, Lineage & Household Relationship Graph
   - Domain 04: Digital Accounts, Roles, RBAC & Privacy Scopes (Proxy vs Claimed)
   - Domain 05: Universal Institutions & Multi-Level Hierarchy
   - Domain 06: Healthcare Infrastructure & Lifecourse Telemetry (SatuSehat Ready)
   - Domain 07: Food Supply, Merchant POS & Ingredient-Level Recipe Engineering
   - Domain 08: Consumption Behavior & Transaction Activity Ledger
   - Domain 09: Accountable Philanthropy, Subsidy & Proof-of-Absorption (Anti-Sybil Engine)
   - Domain 10: Interoperability, Gov Gateways & Immutable Audit Trail
4. [Alur Hubungan Lintas Domain (Cross-Domain Graph Integration) & Zero Data-Bleed](#4-alur-hubungan-lintas-domain-cross-domain-graph-integration--zero-data-bleed)
5. [Skalabilitas, Partisi Data, & Strategi Rollout Nasional](#5-skalabilitas-partisi-data--strategi-rollout-nasional)

---

## 1. PRINSIP ARSITEKTUR, ZERO-TRUST, & KEPATUHAN REGULASI

### 1.1 Paradigma "Zero Raw-NIK" & Privacy-by-Design
Sesuai amanat **UU No. 27 Tahun 2022 tentang Pelindungan Data Pribadi (UU PDP)**, kebocoran NIK (Nomor Induk Kependudukan) adalah pelanggaran pidana fatal bagi pengelola sistem informasi. Arsitektur DaraBaru menetapkan:
1. **Pemisahan Skema Fisik (Schema Isolation)**:
   - Skema `vault`: Menyimpan data sensitif (PII: NIK mentah, Nomor KK, Nama Lengkap Resmi, Foto KTP) dengan enkripsi tingkat kolom (AES-256-GCM / Envelope Encryption via Hardware Security Module / AWS KMS / GCP KMS). Hanya microservice `Identity Vault Gateway` dengan mTLS yang memiliki akses baca terbatas.
   - Skema `public` / `core`: Seluruh tabel operasional (transaksi, faskes, posyandu, order, bantuan sosial) **HARAM** menyimpan NIK mentah. Entitas individu diidentifikasi menggunakan `citizen_id` berformat **UUIDv7** (time-sortable, cryptographically unique).
2. **Deterministic Hashing untuk Pencegahan Duplikasi (Anti-Sybil / Anti-Bot)**:
   - NIK dan Nomor KK di-hash menggunakan algoritma `HMAC-SHA-256` dengan *server-side secret pepper* yang dirotasi secara berkala. Kolom `nik_hash` berstatus `UNIQUE` di tabel vault untuk memastikan satu NIK hanya dapat didaftarkan satu kali, tanpa mengekspos NIK plaintext.
3. **Pseudonymized Public Profile**:
   - Di ruang interaksi sosial, ruang aspirasi dewan, dan ruang donasi, warga hanya berinteraksi menggunakan `pseudonym_username` (misal `@WargaCipondoh08`) atau kode publik masking.
4. **Proxy vs. Claimed Account Lifecycle**:
   - Mayoritas balita, anak di bawah umur, dan lansia rentan di wilayah Tangerang Raya belum memiliki gawai pribadi (*unbanked / unsmartphone*). Kader Posyandu dan Ketua RT dapat melakukan *Proxy Registration*. Data masuk sebagai entitas warga yang berstatus `is_proxy_registered = TRUE`. Ketika individu tersebut atau walinya memasang aplikasi, mereka melakukan alur *Claim Identity Challenge* terverifikasi biometrik/kader.

```
+--------------------------------------------------------------------------------------------------+
|                                    SECURITY BOUNDARY (ZERO-TRUST)                               |
|                                                                                                  |
|   [ dukcapil_gateway ] <--(mTLS)--> [ VAULT SCHEMA ] (Isolated DB / Strict KMS Key)              |
|                                            |                                                     |
|                                     Deterministic HMAC-SHA256 Tokenization                       |
|                                            |                                                     |
|                                            v                                                     |
|   [ CORE OPERATIONAL SCHEMA ] <============+ (citizen_id UUIDv7 ONLY - NO RAW PII)              |
|   +-----------------------+   +------------------------+   +---------------------------------+   |
|   | Domain 01: Territorial|   | Domain 03: Household   |   | Domain 06: Posyandu/Healthcare  |   |
|   +-----------------------+   +------------------------+   +---------------------------------+   |
|   | Domain 04: RBAC/Proxy |   | Domain 07: Food Recipe |   | Domain 08: Consumption Ledger   |   |
|   +-----------------------+   +------------------------+   +---------------------------------+   |
|   | Domain 05: Universal  |   | Domain 09: Philanthropy|   | Domain 10: Interop & Event Bus  |   |
|   +-----------------------+   +------------------------+   +---------------------------------+   |
+--------------------------------------------------------------------------------------------------+
```

---

## 2. SKEMA PENGKODEAN ANGKA HIERARKI NASIONAL (NUMERICAL TAXONOMY ENGINE)

Sistem menggunakan format angka terstruktur (*Hierarchical Numeric Encoding*) untuk menjamin efisiensi pengindeksan b-tree, kompresi penyimpanan, isolasi privasi, dan kompatibilitas agregasi analitik berbasis bitmasking/prefix match.

### 2.1 Wilayah Administratif Berjenjang (16-Digit Administrative Code)
Format: `PP.KK.CC.VVVV.RRR.TTT` (Direpresentasikan di database sebagai `BIGINT` atau `VARCHAR(16)` dengan indeks B-Tree prefix).

| Segmen | Panjang | Deskripsi | Standar Rujukan | Contoh Tangerang Raya | Contoh DKI Jakarta |
|---|---|---|---|---|---|
| `PP` | 2 digit | Kode Provinsi | Kemendagri / BPS | `36` (Banten) | `31` (DKI Jakarta) |
| `KK` | 2 digit | Kode Kota / Kabupaten | Kemendagri / BPS | `71` (Kota Tangerang)<br>`74` (Tangerang Selatan)<br>`03` (Kab. Tangerang) | `71` (Jakarta Pusat)<br>`74` (Jakarta Selatan) |
| `CC` | 2 digit | Kode Kecamatan | Kemendagri / BPS | `01` (Kec. Tangerang)<br>`03` (Kec. Ciputat) | `01` (Kec. Gambir) |
| `VVVV` | 4 digit | Kode Kelurahan / Desa | Kemendagri / BPS | `1001` (Kel. Sukasari)<br>`1004` (Kel. Cipayung) | `1001` (Kel. Gambir) |
| `RRR` | 3 digit | Nomor Rukun Warga (RW) | Regulasi Pemda RT/RW | `001` - `999` (misal `005`) | `001` - `999` (misal `008`) |
| `TTT` | 3 digit | Nomor Rukun Tetangga (RT) | Regulasi Pemda RT/RW | `001` - `999` (misal `002`) | `001` - `999` (misal `003`) |

*Contoh Lengkap*:
- `3671011001005002` -> Banten (36), Kota Tangerang (71), Kec. Tangerang (01), Kel. Sukasari (1001), RW 05 (005), RT 02 (002).
- `3674031004008012` -> Banten (36), Tangsel (74), Kec. Ciputat (03), Kel. Cipayung (1004), RW 08 (008), RT 12 (012).

---

### 2.2 Taksonomi Demografi & Vital Status

#### A. Kode Gender (`gender_code` - 1 Digit)
- `1` : Laki-laki
- `2` : Perempuan
- `9` : Belum Teridentifikasi / Bayi Baru Lahir Dalam Konfirmasi

#### B. Kode Kelompok Usia Siklus Hidup (`age_bracket_code` - 3 Digit)
Standar klasifikasi lifecourse epidemiologi kesehatan masyarakat:
- `101` : Neonatal (0 - 28 hari)
- `102` : Bayi / Infant (29 hari - < 12 bulan)
- `103` : Baduta / Balita Bawah Dua Tahun (12 - 23 bulan) - *Window of Opportunity 1000 HPK*
- `104` : Balita Prasekolah (24 - 59 bulan)
- `105` : Usia Sekolah Rendah (5 - 9 tahun)
- `106` : Remaja Awal (10 - 14 tahun)
- `107` : Remaja Akhir (15 - 18 tahun)
- `108` : Dewasa Muda / Produktif Awal (19 - 29 tahun)
- `109` : Dewasa Madya (30 - 49 tahun)
- `110` : Pra-Lansia (50 - 59 tahun)
- `111` : Lansia Muda (60 - 69 tahun)
- `112` : Lansia Madya (70 - 79 tahun)
- `113` : Lansia Renta / Geriatri Khusus (80+ tahun)

#### C. Kode Status Perkawinan (`marital_status_code` - 1 Digit)
- `1` : Belum Kawin
- `2` : Kawin Tercatat Resmi (KUA / Catatan Sipil)
- `3` : Kawin Belum Tercatat (Nikah Agama / Siri / Adat)
- `4` : Cerai Hidup
- `5` : Cerai Mati

#### D. Kode Peran Silsilah Keluarga (`family_role_code` - 2 Digit)
- `01` : Kepala Keluarga (KK)
- `02` : Suami
- `03` : Istri
- `04` : Anak Kandung
- `05` : Anak Angkat / Anak Asuh
- `06` : Menantu
- `07` : Cucu
- `08` : Orang Tua (Ayah / Ibu Kandung)
- `09` : Mertua
- `10` : Famili Lain (Paman, Bibi, Keponakan)
- `11` : Pembantu / Asisten Rumah Tangga Tinggal Serumah
- `99` : Lain-lain

#### E. Kode Desil Kesejahteraan Sosial-Ekonomi (`socioeconomic_decile` - 2 Digit)
Standar DTKS (Data Terpadu Kesejahteraan Sosial) & Regsosek/P3KE:
- `01` : Desil 1 (Sangat Miskin / Ekstrem - Prioritas Bansos & Intervensi Stunting Utama)
- `02` : Desil 2 (Miskin)
- `03` : Desil 3 (Hampir Miskin)
- `04` : Desil 4 (Rentan Miskin)
- `05` - `10`: Desil 5 hingga 10 (Menengah Bawah, Menengah, Menengah Atas, Affluent)

---

### 2.3 Taksonomi Kelembagaan Universal (Universal Institutional Taxonomy)
Format 6-Digit: `TT.SS.NN` (Kategori Utama 2-digit, Sub-Kategori 2-digit, Varian/Tipe Khusus 2-digit).

```
+--------------------------------------------------------------------------------------------------+
| Kategori Utama (TT) | Sub-Kategori (SS)        | Varian Spesifik (NN) - Contoh                 |
+---------------------+--------------------------+-------------------------------------------------+
| 10 (Pemerintahan)   | 01 (Eksekutif Daerah)    | 01: Pemkot/Pemkab, 02: Kecamatan, 03: Kelurahan |
|                     | 02 (Kewilayahan Warga)   | 01: RW (Rukun Warga), 02: RT (Rukun Tetangga)   |
|                     | 03 (Dinas Teknis)        | 01: Dinkes, 02: Dinsos, 03: Disdukcapil         |
+---------------------+--------------------------+-------------------------------------------------+
| 20 (Fasilitas       | 01 (UKBM Akar Rumput)    | 01: Posyandu Balita, 02: Posyandu Lansia,       |
|     Kesehatan -     |                          | 03: Posyandu ILP / Prima (Integrasi Layanan)    |
|     Faskes)         | 02 (Faskes Primer)       | 01: Pustu / Poskesdes, 02: Puskesmas Induk      |
|                     | 03 (Klinik Pratama)      | 01: Klinik Pratama BPJS, 02: Klinik Mandiri     |
|                     | 04 (Faskes Rujukan RS)   | 01: RS Tipe D, 02: RS Tipe C,                   |
|                     |                          | 03: RS Tipe B (RSUD), 04: RS Tipe A (RSUP)      |
+---------------------+--------------------------+-------------------------------------------------+
| 30 (Komersial &     | 01 (Warung & UMKM Mikro) | 01: Warung Kelontong/Sembako, 02: Warteg/F&B    |
|     Pangan)         | 02 (Kuliner Menengah)    | 01: Restoran/Kafe Berizin, 02: Cloud Kitchen    |
|                     | 03 (Ritel Modern)        | 01: Minimarket, 02: Supermarket                 |
|                     | 04 (Distribusi Pangan)   | 01: Agen Beras, 02: Pasar Induk Tradisional     |
+---------------------+--------------------------+-------------------------------------------------+
| 40 (Sosial & Rumah  | 01 (Islam)               | 01: Masjid Jami' / DKM, 02: Musholla            |
|     Ibadah)         | 02 (Kristen / Katolik)   | 01: Gereja Protestan, 02: Paroki Katolik        |
|                     | 03 (Agama Lainnya)       | 01: Pura, 02: Vihara, 03: Kelenteng             |
|                     | 04 (Lembaga Filantropi)  | 01: BAZNAS Daerah, 02: LAZ Resmi, 03: Yayasan   |
+---------------------+--------------------------+-------------------------------------------------+
| 50 (Politik &       | 01 (Struktur Parpol)     | 01: DPP Nasional, 02: DPD Provinsi,             |
|     Aspirasi)       |                          | 03: DPC Kota/Kab, 04: PAC Kecamatan, 05: Ranting|
|                     | 02 (Badan Pemenangan)    | 01: Posko Pemenangan Caleg, 02: Tim Relawan Res |
+---------------------+--------------------------+-------------------------------------------------+
| 60 (Ormas & Civil   | 01 (Organisasi Massa)    | 01: Pengurus Wilayah NU, 02: Muhammadiyah       |
|     Society)        | 02 (Pemberdayaan Warga)  | 01: TP PKK Tingkat Kel/RW, 02: Karang Taruna    |
+---------------------+--------------------------+-------------------------------------------------+
```

---

### 2.4 Taksonomi Bahan Pangan & Komposisi Gizi (Food & Nutrition Taxonomy)
Mengadopsi standar DKBM (Daftar Komposisi Bahan Makanan Indonesia) Kemenkes RI & FAO INFOODS. Format 6-Digit: `GG.SS.NN` (Grup Makro 2-digit, Sub-Kategori Spesifik 2-digit, Varian Pangan 2-digit).

- `01.xx.xx` : **Serealia & Biji-bijian (Sumber Karbohidrat Pokok)**
  - `01.01.01`: Beras Putih Giling (IR64 / Ciherang)
  - `01.01.02`: Beras Merah Pecah Kulit
  - `01.02.01`: Jagung Manis Pipil
  - `01.03.01`: Mie Kering / Tepung Terigu Fortifikasi
- `02.xx.xx` : **Umbi-umbian Berpati**
  - `02.01.01`: Singkong Segar
  - `02.01.02`: Ubi Jalar Ungu / Kuning
  - `02.02.01`: Kentang Segar
- `03.xx.xx` : **Daging Unggas (Protein Hewani Unggas)**
  - `03.01.01`: Daging Ayam Broiler Tanpa Kulit
  - `03.01.02`: Hati Ayam Broiler (Kaya Zat Besi / Fe & Vitamin A - Anti-Stunting)
  - `03.02.01`: Daging Bebek
- `04.xx.xx` : **Daging Hewan Ruminansia & Ternak (Protein Hewani Merah)**
  - `04.01.01`: Daging Sapi Paha Dalam (Lean Beef)
  - `04.01.02`: Hati Sapi
  - `04.02.01`: Daging Kambing
- `05.xx.xx` : **Ikan, Seafood & Hasil Perairan (Protein Hewani Laut & Tawar)**
  - `05.01.01`: Ikan Kembung Segar (Tinggi Omega-3 DHA/EPA setara Salmon)
  - `05.01.02`: Ikan Lele Segar
  - `05.01.03`: Ikan Teri Kering Tawar (Sangat Tinggi Kalsium & Seng/Zinc)
  - `05.02.01`: Udang Segar
- `06.xx.xx` : **Telur (Protein Hewani Esensial)**
  - `06.01.01`: Telur Ayam Ras Utuh Segar (Standar Emas Protein Asam Amino Esensial)
  - `06.01.02`: Telur Ayam Kampung
  - `06.02.01`: Telur Puyuh
- `07.xx.xx` : **Kacang-kacangan & Olahannya (Protein Nabati)**
  - `07.01.01`: Tempe Kedelai Murni (Tinggi Isoflavon & Protein Terfermentasi)
  - `07.01.02`: Tahu Putih Kedelai
  - `07.02.01`: Kacang Hijau (Asam Folat Tinggi untuk Ibu Hamil)
- `08.xx.xx` : **Sayuran Hijau Daun (Serat, Vitamin, Asam Folat)**
  - `08.01.01`: Daun Kelor Segar (Moringa Oleifera - Superfood Mikronutrien)
  - `08.01.02`: Bayam Segar
  - `08.01.03`: Kangkung Segar
- `09.xx.xx` : **Sayuran Buah, Batang, & Bunga**
  - `09.01.01`: Wortel Segar (Beta Karoten)
  - `09.01.02`: Tomat Masak
  - `09.02.01`: Labu Siam
- `10.xx.xx` : **Buah-buahan Segar**
  - `10.01.01`: Pisang Ambon / Cavendish (Kalium Tinggi)
  - `10.01.02`: Pepaya Masak Segar
  - `10.02.01`: Jeruk Manis Segar
- `11.xx.xx` : **Susu & Produk Turunan Susu**
  - `11.01.01`: Susu Sapi Pasteurisasi Segar
  - `11.02.01`: Keju Cheddar
  - `11.03.01`: Yogurt Plain
- `12.xx.xx` : **Minyak, Lemak, & Santan**
  - `12.01.01`: Minyak Goreng Sawit Fortifikasi Vitamin A
  - `12.02.01`: Santan Kelapa Murni Segar
- `13.xx.xx` : **Gula, Pemanis, Garam & Rempah**
  - `13.01.01`: Gula Aren Asli
  - `13.02.01`: Garam Dapur Beriodium
- `14.xx.xx` : **Pangan Khusus Medis & Intervensi Gizi Khusus (PKMK)**
  - `14.01.01`: Formula Makanan Tambahan Balita Berbasis Pangan Lokal (PMT Lokal Kemenkes)
  - `14.02.01`: Formula Terapi Gizi Buruk (F-75 / F-100)
  - `14.03.01`: Taburia / Multi Micronutrient Powder (MNP)

---

## 3. SPESIFIKASI 10 MASTER DOMAIN TABLES & DDL ARCHITECTURE

Berikut adalah blueprint lengkap 10 Master Domain, dirancang untuk PostgreSQL 15+ dengan ekstensi `pgcrypto` dan `postgis`.

```sql
-- EKSTENSI WAJIB
CREATE EXTENSION IF NOT EXISTS "pgcrypto";
CREATE EXTENSION IF NOT EXISTS "postgis";
CREATE EXTENSION IF NOT EXISTS "citext";

-- SKEMA ISOLASI VAULT KHUSUS DATA PRIVASI
CREATE SCHEMA IF NOT EXISTS vault;
CREATE SCHEMA IF NOT EXISTS core;
CREATE SCHEMA IF NOT EXISTS analytics;
```

---

### DOMAIN 01: Geo & Administrative Territorial (BPS & Kemendagri Standard)

Mengelola hierarki wilayah berjenjang secara deterministik dari tingkat Republik Indonesia, Provinsi, Kabupaten/Kota, Kecamatan, Kelurahan/Desa, hingga tingkat Rukun Warga (RW) dan Rukun Tetangga (RT).

#### 1. Tabel `core.dim_provinces`
- **Fungsi**: Master data provinsi se-Indonesia.
- **PK**: `province_id` UUID PRIMARY KEY DEFAULT gen_random_uuid()
- **Columns**:
  - `province_code` VARCHAR(2) NOT NULL UNIQUE (e.g. '36' Banten, '31' DKI)
  - `province_name` TEXT NOT NULL
  - `iso_code` VARCHAR(10) NOT NULL UNIQUE (e.g. 'ID-BT', 'ID-JK')
  - `geometry_boundary` GEOMETRY(MultiPolygon, 4326) NULL
  - `created_at` TIMESTAMPTZ NOT NULL DEFAULT clock_timestamp()

#### 2. Tabel `core.dim_regencies`
- **Fungsi**: Master data Kota dan Kabupaten (Fokus Pilot: Kota Tangerang, Tangerang Selatan, Kab. Tangerang).
- **PK**: `regency_id` UUID PRIMARY KEY DEFAULT gen_random_uuid()
- **FK**: `province_id` UUID NOT NULL REFERENCES core.dim_provinces(province_id) ON DELETE RESTRICT
- **Columns**:
  - `regency_code` VARCHAR(4) NOT NULL UNIQUE (e.g. '3671', '3674', '3603')
  - `regency_type` VARCHAR(10) NOT NULL CHECK (regency_type IN ('KOTA', 'KABUPATEN'))
  - `regency_name` TEXT NOT NULL
  - `administrative_center` TEXT NULL
  - `geometry_boundary` GEOMETRY(MultiPolygon, 4326) NULL
  - `created_at` TIMESTAMPTZ NOT NULL DEFAULT clock_timestamp()
- **Index**: `CREATE INDEX idx_regencies_province ON core.dim_regencies(province_id);`

#### 3. Tabel `core.dim_districts`
- **Fungsi**: Master data Kecamatan.
- **PK**: `district_id` UUID PRIMARY KEY DEFAULT gen_random_uuid()
- **FK**: `regency_id` UUID NOT NULL REFERENCES core.dim_regencies(regency_id) ON DELETE RESTRICT
- **Columns**:
  - `district_code` VARCHAR(6) NOT NULL UNIQUE (e.g. '367101')
  - `district_name` TEXT NOT NULL
  - `geometry_boundary` GEOMETRY(MultiPolygon, 4326) NULL
  - `created_at` TIMESTAMPTZ NOT NULL DEFAULT clock_timestamp()
- **Index**: `CREATE INDEX idx_districts_regency ON core.dim_districts(regency_id);`

#### 4. Tabel `core.dim_villages`
- **Fungsi**: Master data Kelurahan / Desa.
- **PK**: `village_id` UUID PRIMARY KEY DEFAULT gen_random_uuid()
- **FK**: `district_id` UUID NOT NULL REFERENCES core.dim_districts(district_id) ON DELETE RESTRICT
- **Columns**:
  - `village_code` VARCHAR(10) NOT NULL UNIQUE (e.g. '3671011001')
  - `village_name` TEXT NOT NULL
  - `village_type` VARCHAR(15) NOT NULL CHECK (village_type IN ('KELURAHAN', 'DESA'))
  - `postal_code` VARCHAR(5) NOT NULL
  - `geometry_boundary` GEOMETRY(MultiPolygon, 4326) NULL
  - `created_at` TIMESTAMPTZ NOT NULL DEFAULT clock_timestamp()
- **Index**: `CREATE INDEX idx_villages_district ON core.dim_villages(district_id);`

#### 5. Tabel `core.dim_neighborhood_wards` (Rukun Warga / RW)
- **Fungsi**: Master wilayah RW sebagai basis koordinasi kader dan komunitas.
- **PK**: `rw_id` UUID PRIMARY KEY DEFAULT gen_random_uuid()
- **FK**: `village_id` UUID NOT NULL REFERENCES core.dim_villages(village_id) ON DELETE RESTRICT
- **Columns**:
  - `rw_code` VARCHAR(13) NOT NULL UNIQUE (e.g. '3671011001005' -> Kelurahan + 3 digit RW)
  - `rw_number` VARCHAR(3) NOT NULL CHECK (rw_number ~ '^[0-9]{3}$')
  - `leader_contact_phone_enc` BYTEA NULL (Terenkripsi KMS)
  - `geometry_boundary` GEOMETRY(MultiPolygon, 4326) NULL
  - `created_at` TIMESTAMPTZ NOT NULL DEFAULT clock_timestamp()
- **Index**: `CREATE INDEX idx_rw_village ON core.dim_neighborhood_wards(village_id);`

#### 6. Tabel `core.dim_neighborhood_units` (Rukun Tetangga / RT)
- **Fungsi**: Unit wilayah terkecil basis sensus fisik, posyandu, dan distribusi bantuan.
- **PK**: `rt_id` UUID PRIMARY KEY DEFAULT gen_random_uuid()
- **FK**: `rw_id` UUID NOT NULL REFERENCES core.dim_neighborhood_wards(rw_id) ON DELETE RESTRICT
- **Columns**:
  - `rt_code` VARCHAR(16) NOT NULL UNIQUE (Hierarki 16-Digit Lengkap: '3671011001005002')
  - `rt_number` VARCHAR(3) NOT NULL CHECK (rt_number ~ '^[0-9]{3}$')
  - `centroid_location` GEOMETRY(Point, 4326) NOT NULL
  - `geometry_boundary` GEOMETRY(Polygon, 4326) NULL
  - `is_active` BOOLEAN NOT NULL DEFAULT TRUE
  - `created_at` TIMESTAMPTZ NOT NULL DEFAULT clock_timestamp()
- **Index**:
  - `CREATE INDEX idx_rt_rw ON core.dim_neighborhood_units(rw_id);`
  - `CREATE INDEX idx_rt_spatial_centroid ON core.dim_neighborhood_units USING GIST(centroid_location);`

---

### DOMAIN 02: Citizen Identity Vault & Demographic Intelligence

Memisahkan data identitas hukum sensitif (PII) ke dalam enkripsi tertutup, sembari menyediakan tabel operasional warga (*pseudonymized*) yang aman dan kaya parameter demografi analitik.

#### 1. Tabel `vault.citizen_identities` (ISOLATED SECURE VAULT)
- **Fungsi**: Menyimpan identitas legal KTP/KK secara terenkripsi rapat. Tidak ada query langsung dari aplikasi web/mobile.
- **PK**: `citizen_id` UUID PRIMARY KEY DEFAULT gen_random_uuid()
- **Columns**:
  - `nik_hmac_sha256` BYTEA NOT NULL UNIQUE (Deterministic hash untuk pencegahan duplikasi/bot)
  - `nik_encrypted` BYTEA NOT NULL (AES-256-GCM Envelope Encryption)
  - `family_card_number_hmac` BYTEA NOT NULL
  - `family_card_number_encrypted` BYTEA NOT NULL
  - `full_legal_name_encrypted` BYTEA NOT NULL
  - `birth_date_encrypted` BYTEA NOT NULL
  - `birth_place_encrypted` BYTEA NOT NULL
  - `ktp_photo_vault_uri` TEXT NULL
  - `biometric_face_template_hash` BYTEA NULL
  - `dukcapil_verification_status` VARCHAR(20) NOT NULL DEFAULT 'UNVERIFIED' CHECK (dukcapil_verification_status IN ('UNVERIFIED', 'MATCH_EXACT', 'REJECTED', 'DISCREPANCY')),
  - `dukcapil_verified_at` TIMESTAMPTZ NULL
  - `encryption_key_version` INTEGER NOT NULL DEFAULT 1
  - `created_at` TIMESTAMPTZ NOT NULL DEFAULT clock_timestamp()
  - `updated_at` TIMESTAMPTZ NOT NULL DEFAULT clock_timestamp()
- **Index**: `CREATE UNIQUE INDEX idx_vault_nik_hmac ON vault.citizen_identities(nik_hmac_sha256);`

#### 2. Tabel `core.citizens` (OPERATIONAL CITIZEN PROFILE - ZERO RAW NIK)
- **Fungsi**: Entitas operasional warga di seluruh alur sistem.
- **PK**: `citizen_id` UUID PRIMARY KEY REFERENCES vault.citizen_identities(citizen_id) ON DELETE RESTRICT
- **FK**: `domicile_rt_id` UUID NOT NULL REFERENCES core.dim_neighborhood_units(rt_id) ON DELETE RESTRICT
- **Columns**:
  - `citizen_display_code` VARCHAR(24) NOT NULL UNIQUE (Format: `CIT-3671-XXXX-XXXX` untuk referensi publik/kader)
  - `gender_code` SMALLINT NOT NULL CHECK (gender_code IN (1, 2, 9))
  - `birth_year_month` VARCHAR(7) NOT NULL CHECK (birth_year_month ~ '^[12][0-9]{3}-(0[1-9]|1[0-2])$') -- Masking tanggal lahir demi privasi
  - `age_bracket_code` SMALLINT NOT NULL CHECK (age_bracket_code BETWEEN 101 AND 113)
  - `marital_status_code` SMALLINT NOT NULL CHECK (marital_status_code BETWEEN 1 AND 5)
  - `socioeconomic_decile` SMALLINT NOT NULL DEFAULT 5 CHECK (socioeconomic_decile BETWEEN 1 AND 10)
  - `blood_type_code` VARCHAR(3) NOT NULL DEFAULT 'U' CHECK (blood_type_code IN ('A+', 'A-', 'B+', 'B-', 'AB+', 'AB-', 'O+', 'O-', 'U'))
  - `has_special_needs` BOOLEAN NOT NULL DEFAULT FALSE
  - `disability_type_code` SMALLINT NULL
  - `is_proxy_registered` BOOLEAN NOT NULL DEFAULT FALSE (TRUE jika didata kader tanpa akun gawai)
  - `proxy_registered_by_actor_id` UUID NULL
  - `identity_claim_status` VARCHAR(20) NOT NULL DEFAULT 'UNCLAIMED' CHECK (identity_claim_status IN ('UNCLAIMED', 'PENDING_VALIDATION', 'CLAIMED', 'REVOKED'))
  - `vital_status` VARCHAR(15) NOT NULL DEFAULT 'ALIVE' CHECK (vital_status IN ('ALIVE', 'DECEASED', 'MOVED_OUT', 'UNKNOWN'))
  - `created_at` TIMESTAMPTZ NOT NULL DEFAULT clock_timestamp()
  - `updated_at` TIMESTAMPTZ NOT NULL DEFAULT clock_timestamp()
- **Indexes**:
  - `CREATE INDEX idx_citizens_domicile_rt ON core.citizens(domicile_rt_id);`
  - `CREATE INDEX idx_citizens_age_bracket ON core.citizens(age_bracket_code);`
  - `CREATE INDEX idx_citizens_decile ON core.citizens(socioeconomic_decile);`

#### 3. Tabel `core.citizen_demographic_snapshots`
- **Fungsi**: Audit log berkala (SCD Type 2) untuk mencatat perpindahan domisili RT/RW, perubahan status desil DTKS, atau perubahan status perkawinan warga.
- **PK**: `snapshot_id` UUID PRIMARY KEY DEFAULT gen_random_uuid()
- **FK**:
  - `citizen_id` UUID NOT NULL REFERENCES core.citizens(citizen_id) ON DELETE CASCADE
  - `rt_id` UUID NOT NULL REFERENCES core.dim_neighborhood_units(rt_id) ON DELETE RESTRICT
- **Columns**:
  - `valid_from` TIMESTAMPTZ NOT NULL
  - `valid_until` TIMESTAMPTZ NULL
  - `socioeconomic_decile` SMALLINT NOT NULL
  - `change_reason` TEXT NOT NULL
  - `recorded_by_account_id` UUID NOT NULL
- **Index**: `CREATE INDEX idx_snap_citizen_temporal ON core.citizen_demographic_snapshots(citizen_id, valid_from);`

---

### DOMAIN 03: Family, Lineage & Household Relationship Graph

Mengelola silsilah keluarga multi-generasi, hubungan Kartu Keluarga (KK), dan kondisi sanitasi rumah tangga warga untuk korelasi stunting & kelayakan bantuan.

#### 1. Tabel `core.core_households` (Keluarga / Rumah Tangga)
- **Fungsi**: Entitas satu unit rumah tangga/KK fisik.
- **PK**: `household_id` UUID PRIMARY KEY DEFAULT gen_random_uuid()
- **FK**: `rt_id` UUID NOT NULL REFERENCES core.dim_neighborhood_units(rt_id) ON DELETE RESTRICT
- **Columns**:
  - `household_token` VARCHAR(32) NOT NULL UNIQUE (Pseudonym Token nomor KK)
  - `residence_ownership_status` VARCHAR(20) NOT NULL CHECK (residence_ownership_status IN ('MILIK_SENDIRI', 'SEWA_KONTRAK', 'MENUMPANG', 'DINAS', 'BANTARAN_LIAR'))
  - `drinking_water_source_code` SMALLINT NOT NULL -- 1: PDAM, 2: Sumur Bor Higienis, 3: Sumur Dangkal/Tercemar, 4: Air Kemasan Isi Ulang
  - `latrine_sanitation_code` SMALLINT NOT NULL -- 1: Jamban Leher Angsa Septic Tank Standar, 2: Cemplung/Plengsengan, 3: Dibuang ke Sungai/Empang
  - `floor_material_code` SMALLINT NOT NULL -- 1: Keramik/Ubin, 2: Semen/Plester, 3: Tanah Terbuka
  - `electricity_wattage_va` INTEGER NOT NULL DEFAULT 900
  - `calculated_poverty_score` NUMERIC(5,2) NULL
  - `created_at` TIMESTAMPTZ NOT NULL DEFAULT clock_timestamp()
  - `updated_at` TIMESTAMPTZ NOT NULL DEFAULT clock_timestamp()
- **Index**: `CREATE INDEX idx_households_rt ON core.core_households(rt_id);`

#### 2. Tabel `core.household_members`
- **Fungsi**: Junction pemetaan individu warga ke dalam rumah tangga fisik.
- **PK**: `household_member_id` UUID PRIMARY KEY DEFAULT gen_random_uuid()
- **FK**:
  - `household_id` UUID NOT NULL REFERENCES core.core_households(household_id) ON DELETE CASCADE
  - `citizen_id` UUID NOT NULL REFERENCES core.citizens(citizen_id) ON DELETE RESTRICT
- **Columns**:
  - `family_role_code` SMALLINT NOT NULL CHECK (family_role_code BETWEEN 1 AND 99)
  - `is_primary_breadwinner` BOOLEAN NOT NULL DEFAULT FALSE
  - `is_pregnant_mother` BOOLEAN NOT NULL DEFAULT FALSE
  - `joined_at` DATE NOT NULL DEFAULT CURRENT_DATE
  - `left_at` DATE NULL
  - `is_currently_active` BOOLEAN NOT NULL DEFAULT TRUE
- **Constraints**:
  - `CONSTRAINT unique_active_member UNIQUE NULLS NOT DISTINCT (citizen_id, is_currently_active)`
- **Index**: `CREATE INDEX idx_household_members_hh ON core.household_members(household_id);`

#### 3. Tabel `core.citizen_lineage_graph` (Directed Acyclic Graph Silsilah)
- **Fungsi**: Memetakan hubungan keturunan biologis & legal (Ibu Kandung -> Anak, Ayah Kandung -> Anak). Sangat krusial untuk melacak riwayat gizi ibu hamil terhadap stunting anak, dan riwayat genetik penyakit metabolik lansia.
- **PK**: `lineage_edge_id` UUID PRIMARY KEY DEFAULT gen_random_uuid()
- **FK**:
  - `parent_citizen_id` UUID NOT NULL REFERENCES core.citizens(citizen_id) ON DELETE RESTRICT
  - `child_citizen_id` UUID NOT NULL REFERENCES core.citizens(citizen_id) ON DELETE RESTRICT
- **Columns**:
  - `relationship_type` VARCHAR(25) NOT NULL CHECK (relationship_type IN ('BIOLOGICAL_MOTHER', 'BIOLOGICAL_FATHER', 'LEGAL_ADOPTIVE_PARENT', 'LEGAL_GUARDIAN'))
  - `confidence_score` NUMERIC(3,2) NOT NULL DEFAULT 1.00
  - `verified_by_authority` VARCHAR(20) NOT NULL DEFAULT 'KK_VERIFIED' CHECK (verified_by_authority IN ('KK_VERIFIED', 'KADER_WITNESS', 'DNA_CERTIFIED', 'SELF_DECLARED'))
  - `created_at` TIMESTAMPTZ NOT NULL DEFAULT clock_timestamp()
- **Constraints**:
  - `CHECK (parent_citizen_id <> child_citizen_id)`
  - `CONSTRAINT unique_parent_child_type UNIQUE (parent_citizen_id, child_citizen_id, relationship_type)`
- **Indexes**:
  - `CREATE INDEX idx_lineage_parent ON core.citizen_lineage_graph(parent_citizen_id);`
  - `CREATE INDEX idx_lineage_child ON core.citizen_lineage_graph(child_citizen_id);`

---

### DOMAIN 04: Digital Accounts, Roles, RBAC & Privacy Scopes (Proxy vs Claimed)

Mengatur sistem otentikasi zero-trust, delegasi wewenang berbasis wilayah (geofenced RBAC), dan siklus hidup akun warga tanpa gawai (*proxy record*) menuju akun digital mandiri (*claimed*).

#### 1. Tabel `core.auth_accounts`
- **Fungsi**: Akun digital login pengguna (Web/Mobile App).
- **PK**: `account_id` UUID PRIMARY KEY DEFAULT gen_random_uuid()
- **FK**: `citizen_id` UUID NULL UNIQUE REFERENCES core.citizens(citizen_id) ON DELETE SET NULL
- **Columns**:
  - `pseudonym_username` CITEXT NOT NULL UNIQUE CHECK (pseudonym_username ~ '^[a-zA-Z0-9_\.]{4,30}$')
  - `phone_number_hmac` BYTEA NULL UNIQUE
  - `email_hmac` BYTEA NULL UNIQUE
  - `password_hash` TEXT NULL (Argon2id / bcrypt)
  - `passkey_credential_id` TEXT NULL
  - `passkey_public_key` BYTEA NULL
  - `two_factor_secret_enc` BYTEA NULL
  - `account_state` VARCHAR(20) NOT NULL DEFAULT 'PENDING_ACTIVATION' CHECK (account_state IN ('PENDING_ACTIVATION', 'ACTIVE', 'LOCKED', 'DEACTIVATED'))
  - `last_login_at` TIMESTAMPTZ NULL
  - `failed_login_attempts` SMALLINT NOT NULL DEFAULT 0
  - `created_at` TIMESTAMPTZ NOT NULL DEFAULT clock_timestamp()
  - `updated_at` TIMESTAMPTZ NOT NULL DEFAULT clock_timestamp()

#### 2. Tabel `core.auth_roles`
- **Fungsi**: Daftar peran formal dalam sistem DaraBaru.
- **PK**: `role_id` UUID PRIMARY KEY DEFAULT gen_random_uuid()
- **Columns**:
  - `role_code` VARCHAR(30) NOT NULL UNIQUE (e.g. 'CITIZEN', 'KADER_POSYANDU', 'KETUA_RT', 'DOKTER_PUSKESMAS', 'MERCHANT_OWNER', 'DKM_TAKMIREL', 'CALON_DEWAN', 'CORP_CSR_ADMIN', 'SUPERADMIN')
  - `role_name` TEXT NOT NULL
  - `description` TEXT NOT NULL
  - `created_at` TIMESTAMPTZ NOT NULL DEFAULT clock_timestamp()

#### 3. Tabel `core.account_role_assignments`
- **Fungsi**: Penugasan peran dengan pembatasan skop institusi dan wilayah (Geofenced RBAC).
- **PK**: `assignment_id` UUID PRIMARY KEY DEFAULT gen_random_uuid()
- **FK**:
  - `account_id` UUID NOT NULL REFERENCES core.auth_accounts(account_id) ON DELETE CASCADE
  - `role_id` UUID NOT NULL REFERENCES core.auth_roles(role_id) ON DELETE RESTRICT
  - `institution_id` UUID NULL -- FK to org_institutions (Domain 05)
  - `scope_rt_id` UUID NULL REFERENCES core.dim_neighborhood_units(rt_id) ON DELETE RESTRICT
  - `scope_rw_id` UUID NULL REFERENCES core.dim_neighborhood_wards(rw_id) ON DELETE RESTRICT
  - `scope_village_id` UUID NULL REFERENCES core.dim_villages(village_id) ON DELETE RESTRICT
- **Columns**:
  - `is_primary` BOOLEAN NOT NULL DEFAULT TRUE
  - `valid_from` TIMESTAMPTZ NOT NULL DEFAULT clock_timestamp()
  - `valid_until` TIMESTAMPTZ NULL
  - `assigned_by_account_id` UUID NOT NULL
- **Index**: `CREATE INDEX idx_role_assignment_account ON core.account_role_assignments(account_id);`

#### 4. Tabel `core.citizen_proxy_claims`
- **Fungsi**: State-machine pengklaiman data proxy warga (balita/lansia yang didata kader) oleh pemilik asli atau wali sah saat mendaftar aplikasi mandiri.
- **PK**: `claim_id` UUID PRIMARY KEY DEFAULT gen_random_uuid()
- **FK**:
  - `proxy_citizen_id` UUID NOT NULL REFERENCES core.citizens(citizen_id) ON DELETE RESTRICT
  - `claimant_account_id` UUID NOT NULL REFERENCES core.auth_accounts(account_id) ON DELETE RESTRICT
  - `verifying_kader_account_id` UUID NULL REFERENCES core.auth_accounts(account_id) ON DELETE RESTRICT
- **Columns**:
  - `claim_status` VARCHAR(25) NOT NULL DEFAULT 'INITIATED' CHECK (claim_status IN ('INITIATED', 'CHALLENGE_ISSUED', 'OTP_VERIFIED', 'KADER_APPROVED', 'CLAIMED_SUCCESS', 'REJECTED_FRAUD'))
  - `challenge_type` VARCHAR(20) NOT NULL CHECK (challenge_type IN ('FAMILY_OTP', 'KADER_IN_PERSON_SCAN', 'BIOMETRIC_LIVENESS'))
  - `challenge_secret_hash` TEXT NULL
  - `proof_photo_storage_uri` TEXT NULL
  - `dispute_reason` TEXT NULL
  - `resolved_at` TIMESTAMPTZ NULL
  - `created_at` TIMESTAMPTZ NOT NULL DEFAULT clock_timestamp()
- **Index**: `CREATE INDEX idx_proxy_claims_citizen ON core.citizen_proxy_claims(proxy_citizen_id);`

---

### DOMAIN 05: Universal Institutions & Multi-Level Hierarchy

Menyatukan representasi seluruh institusi mitra masyarakat (Pemerintah, Posyandu/Puskesmas/RS, Toko/Merchant F&B, DKM/Gereja, Parpol, dan Ormas) dalam satu metamodel relasional hierarkis.

#### 1. Tabel `core.org_institutions`
- **Fungsi**: Master data seluruh entitas institusional.
- **PK**: `institution_id` UUID PRIMARY KEY DEFAULT gen_random_uuid()
- **FK**:
  - `parent_institution_id` UUID NULL REFERENCES core.org_institutions(institution_id) ON DELETE RESTRICT
  - `village_id` UUID NOT NULL REFERENCES core.dim_villages(village_id) ON DELETE RESTRICT
  - `rt_id` UUID NULL REFERENCES core.dim_neighborhood_units(rt_id) ON DELETE RESTRICT
- **Columns**:
  - `institution_code` VARCHAR(8) NOT NULL UNIQUE (Format Taksonomi: `TT.SS.NN`)
  - `legal_tax_identity_enc` BYTEA NULL (NPWP / Nomor Izin Terenkripsi)
  - `legal_name` TEXT NOT NULL
  - `brand_name` TEXT NOT NULL
  - `institution_type_code` VARCHAR(8) NOT NULL -- Memetakan ke tabel referensi taksonomi
  - `physical_address` TEXT NOT NULL
  - `coordinate_location` GEOMETRY(Point, 4326) NOT NULL
  - `operational_status` VARCHAR(20) NOT NULL DEFAULT 'ACTIVE' CHECK (operational_status IN ('PROVISIONAL', 'ACTIVE', 'SUSPENDED', 'REVOKED'))
  - `verified_at` TIMESTAMPTZ NULL
  - `created_at` TIMESTAMPTZ NOT NULL DEFAULT clock_timestamp()
- **Indexes**:
  - `CREATE INDEX idx_institutions_parent ON core.org_institutions(parent_institution_id);`
  - `CREATE INDEX idx_institutions_type ON core.org_institutions(institution_type_code);`
  - `CREATE INDEX idx_institutions_geo ON core.org_institutions USING GIST(coordinate_location);`

#### 2. Tabel `core.org_institution_closures` (Transitive Hierarchy Table)
- **Fungsi**: Closure table untuk penelusuran struktur hierarki N-level secara instan (misal: mencari seluruh Posyandu di bawah satu Puskesmas, atau seluruh DPC di bawah satu DPP).
- **PK**: `ancestor_id, descendant_id` PRIMARY KEY
- **Columns**:
  - `ancestor_id` UUID NOT NULL REFERENCES core.org_institutions(institution_id) ON DELETE CASCADE
  - `descendant_id` UUID NOT NULL REFERENCES core.org_institutions(institution_id) ON DELETE CASCADE
  - `depth_level` SMALLINT NOT NULL CHECK (depth_level >= 0)
- **Index**: `CREATE INDEX idx_closure_descendant ON core.org_institution_closures(descendant_id);`

#### 3. Tabel `core.org_memberships`
- **Fungsi**: Keanggotaan individu warga dalam kepengurusan institusi (Pengurus RT/RW, Kader Posyandu, Pengurus DKM, Caleg Parpol, Karyawan Merchant).
- **PK**: `membership_id` UUID PRIMARY KEY DEFAULT gen_random_uuid()
- **FK**:
  - `institution_id` UUID NOT NULL REFERENCES core.org_institutions(institution_id) ON DELETE CASCADE
  - `citizen_id` UUID NOT NULL REFERENCES core.citizens(citizen_id) ON DELETE RESTRICT
- **Columns**:
  - `member_structural_role` VARCHAR(50) NOT NULL (e.g. 'KETUA_DKM', 'KADER_UTAMA_POSYANDU', 'BENDAHARA_RT', 'CALEG_DAPIL_1')
  - `appointment_decree_number` TEXT NULL
  - `is_signatory_authority` BOOLEAN NOT NULL DEFAULT FALSE
  - `joined_date` DATE NOT NULL DEFAULT CURRENT_DATE
  - `resigned_date` DATE NULL
  - `is_active` BOOLEAN NOT NULL DEFAULT TRUE
- **Constraints**:
  - `CONSTRAINT unique_active_org_membership UNIQUE (institution_id, citizen_id, member_structural_role)`
- **Index**: `CREATE INDEX idx_memberships_citizen ON core.org_memberships(citizen_id);`

---

### DOMAIN 06: Healthcare Infrastructure & Lifecourse Telemetry (SatuSehat Ready)

Menangani telemetri antropometri balita (stunting), posyandu lansia (penyakit degeneratif), dan rujukan berjenjang terverifikasi ke Puskesmas dan RS Tipe A-D, siap interoperabilitas dengan Kemenkes SatuSehat (HL7 FHIR).

#### 1. Tabel `core.health_posyandu_sessions`
- **Fungsi**: Sesi kegiatan posyandu bulanan di tingkat RT/RW.
- **PK**: `session_id` UUID PRIMARY KEY DEFAULT gen_random_uuid()
- **FK**:
  - `posyandu_institution_id` UUID NOT NULL REFERENCES core.org_institutions(institution_id) ON DELETE RESTRICT
  - `location_rt_id` UUID NOT NULL REFERENCES core.dim_neighborhood_units(rt_id) ON DELETE RESTRICT
  - `lead_kader_account_id` UUID NOT NULL REFERENCES core.auth_accounts(account_id) ON DELETE RESTRICT
- **Columns**:
  - `session_date` DATE NOT NULL
  - `session_type` VARCHAR(20) NOT NULL CHECK (session_type IN ('POSYANDU_BALITA', 'POSYANDU_LANSIA', 'POSYANDU_REMAJA', 'POSYANDU_PRIMA_ILP'))
  - `total_attendees_count` INTEGER NOT NULL DEFAULT 0
  - `notes` TEXT NULL
  - `created_at` TIMESTAMPTZ NOT NULL DEFAULT clock_timestamp()
- **Index**: `CREATE INDEX idx_posyandu_sessions_date ON core.health_posyandu_sessions(session_date, posyandu_institution_id);`

#### 2. Tabel `core.health_anthropometry_records`
- **Fungsi**: Telemetri pertumbuhan balita & anak (Skor Z WHO: Indikator Stunting, Wasting, Underweight).
- **PK**: `anthropometry_id` UUID PRIMARY KEY DEFAULT gen_random_uuid()
- **FK**:
  - `citizen_id` UUID NOT NULL REFERENCES core.citizens(citizen_id) ON DELETE RESTRICT
  - `session_id` UUID NOT NULL REFERENCES core.health_posyandu_sessions(session_id) ON DELETE RESTRICT
  - `recorded_by_account_id` UUID NOT NULL REFERENCES core.auth_accounts(account_id) ON DELETE RESTRICT
- **Columns**:
  - `measurement_date` DATE NOT NULL
  - `age_in_months` SMALLINT NOT NULL CHECK (age_in_months BETWEEN 0 AND 120)
  - `weight_kg` NUMERIC(5,2) NOT NULL CHECK (weight_kg BETWEEN 1.00 AND 60.00)
  - `height_cm` NUMERIC(5,2) NOT NULL CHECK (height_cm BETWEEN 30.00 AND 160.00)
  - `measurement_posture` VARCHAR(10) NOT NULL CHECK (measurement_posture IN ('RECUMBENT', 'STANDING'))
  - `head_circumference_cm` NUMERIC(4,1) NULL
  - `arm_circumference_cm` NUMERIC(4,1) NULL -- LILA (Lingkar Lengan Atas)
  - `weight_for_age_zscore` NUMERIC(4,2) NOT NULL -- WAZ
  - `height_for_age_zscore` NUMERIC(4,2) NOT NULL -- HAZ (Kritis: < -2.00 SD = Stunting, < -3.00 SD = Severely Stunted)
  - `weight_for_height_zscore` NUMERIC(4,2) NOT NULL -- WHZ (Wasting)
  - `stunting_status_code` SMALLINT NOT NULL -- 1: Normal, 2: Severely Stunted, 3: Stunted, 4: Tinggi
  - `is_flagged_for_pmt` BOOLEAN NOT NULL DEFAULT FALSE -- Penanda intervensi voucher gizi otomatis
  - `satusehat_observation_id` VARCHAR(64) NULL
  - `created_at` TIMESTAMPTZ NOT NULL DEFAULT clock_timestamp()
- **Indexes**:
  - `CREATE INDEX idx_anthropometry_citizen ON core.health_anthropometry_records(citizen_id, measurement_date);`
  - `CREATE INDEX idx_anthropometry_stunting_flag ON core.health_anthropometry_records(stunting_status_code) WHERE is_flagged_for_pmt = TRUE;`

#### 3. Tabel `core.health_elderly_chronic_telemetry`
- **Fungsi**: Telemetri penyakit tidak menular (PTM) posyandu lansia.
- **PK**: `telemetry_id` UUID PRIMARY KEY DEFAULT gen_random_uuid()
- **FK**:
  - `citizen_id` UUID NOT NULL REFERENCES core.citizens(citizen_id) ON DELETE RESTRICT
  - `session_id` UUID NOT NULL REFERENCES core.health_posyandu_sessions(session_id) ON DELETE RESTRICT
- **Columns**:
  - `systolic_bp_mmhg` SMALLINT NOT NULL CHECK (systolic_bp_mmhg BETWEEN 50 AND 300)
  - `diastolic_bp_mmhg` SMALLINT NOT NULL CHECK (diastolic_bp_mmhg BETWEEN 30 AND 200)
  - `fasting_blood_glucose_mgdl` SMALLINT NULL
  - `blood_uric_acid_mgdl` NUMERIC(4,1) NULL
  - `total_cholesterol_mgdl` SMALLINT NULL
  - `frailty_score_barthel` SMALLINT NULL -- Indeks Barthel kemandirian lansia (0-20)
  - `cardiovascular_risk_level` VARCHAR(15) NOT NULL CHECK (cardiovascular_risk_level IN ('LOW', 'MODERATE', 'HIGH', 'CRITICAL'))
  - `created_at` TIMESTAMPTZ NOT NULL DEFAULT clock_timestamp()
- **Index**: `CREATE INDEX idx_elderly_telemetry_citizen ON core.health_elderly_chronic_telemetry(citizen_id);`

#### 4. Tabel `core.health_referral_encounters`
- **Fungsi**: Rujukan klinis berjenjang (Posyandu -> Puskesmas Induk -> RSUD Tipe C/B/A).
- **PK**: `referral_id` UUID PRIMARY KEY DEFAULT gen_random_uuid()
- **FK**:
  - `citizen_id` UUID NOT NULL REFERENCES core.citizens(citizen_id) ON DELETE RESTRICT
  - `origin_institution_id` UUID NOT NULL REFERENCES core.org_institutions(institution_id) ON DELETE RESTRICT
  - `destination_institution_id` UUID NOT NULL REFERENCES core.org_institutions(institution_id) ON DELETE RESTRICT
  - `referring_practitioner_account_id` UUID NOT NULL REFERENCES core.auth_accounts(account_id) ON DELETE RESTRICT
- **Columns**:
  - `icd10_diagnosis_code` VARCHAR(8) NOT NULL (e.g. 'E44.0' Malnutrisi, 'I10' Hipertensi)
  - `clinical_notes_encrypted` BYTEA NOT NULL
  - `triage_urgency` VARCHAR(15) NOT NULL CHECK (triage_urgency IN ('ROUTINE', 'URGENT', 'EMERGENCY'))
  - `referral_status` VARCHAR(20) NOT NULL DEFAULT 'ISSUED' CHECK (referral_status IN ('ISSUED', 'ACCEPTED', 'IN_TREATMENT', 'RESOLVED', 'REFERRED_HIGHER'))
  - `satusehat_encounter_id` VARCHAR(64) NULL
  - `created_at` TIMESTAMPTZ NOT NULL DEFAULT clock_timestamp()
  - `closed_at` TIMESTAMPTZ NULL
- **Index**: `CREATE INDEX idx_referral_citizen ON core.health_referral_encounters(citizen_id);`

---

### DOMAIN 07: Food Supply, Merchant POS & Ingredient-Level Recipe Engineering

Memecah setiap item menu makanan yang dijual warung/merchant UMKM menjadi resep terukur berbasis bahan baku (*bill-of-materials*) untuk analisis asupan gizi otomatis tanpa membuka rahasia dagang.

#### 1. Tabel `core.fnb_merchants`
- **Fungsi**: Profil merchant kuliner / warung kelontong sembako mitra DaraBaru.
- **PK**: `merchant_id` UUID PRIMARY KEY DEFAULT gen_random_uuid()
- **FK**: `institution_id` UUID NOT NULL UNIQUE REFERENCES core.org_institutions(institution_id) ON DELETE RESTRICT
- **Columns**:
  - `owner_citizen_id` UUID NOT NULL REFERENCES core.citizens(citizen_id) ON DELETE RESTRICT
  - `halal_certification_number` TEXT NULL
  - `hygiene_sanitation_grade` VARCHAR(2) NOT NULL DEFAULT 'B' CHECK (hygiene_sanitation_grade IN ('A', 'B', 'C', 'U'))
  - `is_bansos_pmt_accredited` BOOLEAN NOT NULL DEFAULT FALSE -- Izin melayani voucher gizi/bansos
  - `bank_settlement_account_enc` BYTEA NOT NULL
  - `created_at` TIMESTAMPTZ NOT NULL DEFAULT clock_timestamp()

#### 2. Tabel `core.fnb_master_ingredients`
- **Fungsi**: Kamus baku bahan makanan dengan profil nutrisi makro & mikro per 100 gram (DKBM Standard).
- **PK**: `ingredient_id` UUID PRIMARY KEY DEFAULT gen_random_uuid()
- **Columns**:
  - `ingredient_tax_code` VARCHAR(8) NOT NULL UNIQUE (Format Taksonomi: `GG.SS.NN`)
  - `ingredient_name_id` TEXT NOT NULL
  - `edible_portion_percentage` NUMERIC(5,2) NOT NULL DEFAULT 100.00 -- BDD (Bagian Dapat Dimakan)
  - `energy_kcal_per_100g` NUMERIC(6,2) NOT NULL
  - `protein_g_per_100g` NUMERIC(5,2) NOT NULL
  - `carbohydrates_g_per_100g` NUMERIC(5,2) NOT NULL
  - `total_fat_g_per_100g` NUMERIC(5,2) NOT NULL
  - `dietary_fiber_g_per_100g` NUMERIC(5,2) NOT NULL DEFAULT 0.00
  - `calcium_mg_per_100g` NUMERIC(6,2) NOT NULL DEFAULT 0.00
  - `iron_mg_per_100g` NUMERIC(5,2) NOT NULL DEFAULT 0.00 -- Fe (Zat Besi)
  - `zinc_mg_per_100g` NUMERIC(5,2) NOT NULL DEFAULT 0.00 -- Zn (Seng - Sangat krusial untuk stunting)
  - `sodium_mg_per_100g` NUMERIC(6,2) NOT NULL DEFAULT 0.00
  - `created_at` TIMESTAMPTZ NOT NULL DEFAULT clock_timestamp()
- **Index**: `CREATE INDEX idx_ingredients_tax ON core.fnb_master_ingredients(ingredient_tax_code);`

#### 3. Tabel `core.fnb_menu_items`
- **Fungsi**: Item produk yang dijual di warung / merchant.
- **PK**: `menu_item_id` UUID PRIMARY KEY DEFAULT gen_random_uuid()
- **FK**: `merchant_id` UUID NOT NULL REFERENCES core.fnb_merchants(merchant_id) ON DELETE CASCADE
- **Columns**:
  - `item_sku` VARCHAR(32) NOT NULL
  - `item_title` TEXT NOT NULL
  - `item_category` VARCHAR(25) NOT NULL CHECK (item_category IN ('MAKANAN_BERAT', 'LAUK_PAUK', 'SAYUR', 'SNACK_SEHAT', 'SEMBAKO_BAHAN_MENTAH', 'MINUMAN'))
  - `base_price_idr` NUMERIC(12,2) NOT NULL CHECK (base_price_idr >= 0)
  - `is_pmt_subsidy_eligible` BOOLEAN NOT NULL DEFAULT FALSE -- Apakah menu ini memenuhi syarat gizi bansos
  - `is_active_selling` BOOLEAN NOT NULL DEFAULT TRUE
  - `created_at` TIMESTAMPTZ NOT NULL DEFAULT clock_timestamp()
- **Constraints**:
  - `CONSTRAINT unique_merchant_sku UNIQUE (merchant_id, item_sku)`
- **Index**: `CREATE INDEX idx_menu_items_merchant ON core.fnb_menu_items(merchant_id);`

#### 4. Tabel `core.fnb_menu_recipes` (Bill of Materials Komposisi Gizi)
- **Fungsi**: Rincian bahan baku penyusun per satu porsi menu makanan.
- **PK**: `recipe_item_id` UUID PRIMARY KEY DEFAULT gen_random_uuid()
- **FK**:
  - `menu_item_id` UUID NOT NULL REFERENCES core.fnb_menu_items(menu_item_id) ON DELETE CASCADE
  - `ingredient_id` UUID NOT NULL REFERENCES core.fnb_master_ingredients(ingredient_id) ON DELETE RESTRICT
- **Columns**:
  - `net_weight_grams` NUMERIC(6,2) NOT NULL CHECK (net_weight_grams > 0)
  - `preparation_method` VARCHAR(20) NOT NULL DEFAULT 'BOILED' CHECK (preparation_method IN ('RAW', 'BOILED', 'STEAMED', 'DEEP_FRIED', 'STIR_FRIED', 'GRILLED'))
  - `nutrient_retention_factor` NUMERIC(3,2) NOT NULL DEFAULT 0.90
- **Constraints**:
  - `CONSTRAINT unique_menu_ingredient UNIQUE (menu_item_id, ingredient_id)`
- **Index**: `CREATE INDEX idx_recipes_menu ON core.fnb_menu_recipes(menu_item_id);`

#### 5. Tabel `core.fnb_menu_nutritional_facts` (Materialized Computed Nutrients)
- **Fungsi**: Hasil komputasi gizi otomatis per porsi menu untuk lookup instan di transaksi.
- **PK**: `menu_item_id` UUID PRIMARY KEY REFERENCES core.fnb_menu_items(menu_item_id) ON DELETE CASCADE
- **Columns**:
  - `serving_size_grams` NUMERIC(6,2) NOT NULL
  - `total_calories_kcal` NUMERIC(6,2) NOT NULL
  - `total_protein_g` NUMERIC(5,2) NOT NULL
  - `total_carbs_g` NUMERIC(5,2) NOT NULL
  - `total_fat_g` NUMERIC(5,2) NOT NULL
  - `total_iron_mg` NUMERIC(5,2) NOT NULL
  - `total_zinc_mg` NUMERIC(5,2) NOT NULL
  - `high_protein_flag` BOOLEAN NOT NULL DEFAULT FALSE -- True jika protein >= 10g/porsi
  - `last_calculated_at` TIMESTAMPTZ NOT NULL DEFAULT clock_timestamp()

---

### DOMAIN 08: Consumption Behavior & Transaction Activity Ledger

Mencatat transaksi belanja warga secara anonim, menjejak aliran voucher bantuan, dan menghasilkan buku besar asupan nutrisi (*differential privacy*) tanpa membocorkan privasi individu ke merchant maupun data belanja komersial ke faskes.

#### 1. Tabel `core.commerce_orders`
- **Fungsi**: Transaksi pembelian / penukaran voucher di warung/merchant.
- **PK**: `order_id` UUID PRIMARY KEY DEFAULT gen_random_uuid()
- **FK**:
  - `buyer_citizen_id` UUID NOT NULL REFERENCES core.citizens(citizen_id) ON DELETE RESTRICT
  - `merchant_id` UUID NOT NULL REFERENCES core.fnb_merchants(merchant_id) ON DELETE RESTRICT
- **Columns**:
  - `order_reference_number` VARCHAR(32) NOT NULL UNIQUE
  - `order_channel` VARCHAR(20) NOT NULL CHECK (order_channel IN ('IN_STORE_QR', 'KADER_FACILITATED', 'PREORDER_DELIVERY'))
  - `gross_amount_idr` NUMERIC(12,2) NOT NULL CHECK (gross_amount_idr >= 0)
  - `subsidy_voucher_deduction_idr` NUMERIC(12,2) NOT NULL DEFAULT 0.00
  - `net_citizen_payable_idr` NUMERIC(12,2) NOT NULL CHECK (net_citizen_payable_idr >= 0)
  - `payment_settlement_channel` VARCHAR(20) NOT NULL CHECK (payment_settlement_channel IN ('CIVIC_VOUCHER_100', 'QRIS_NATIONAL', 'CASH_VERIFIED', 'SPLIT_VOUCHER_CASH'))
  - `order_status` VARCHAR(20) NOT NULL DEFAULT 'COMPLETED' CHECK (order_status IN ('PENDING', 'COMPLETED', 'DISPUTED', 'CANCELLED'))
  - `transacted_at` TIMESTAMPTZ NOT NULL DEFAULT clock_timestamp()
- **Indexes**:
  - `CREATE INDEX idx_orders_merchant ON core.commerce_orders(merchant_id, transacted_at);`
  - `CREATE INDEX idx_orders_buyer ON core.commerce_orders(buyer_citizen_id, transacted_at);`

#### 2. Tabel `core.commerce_order_items`
- **Fungsi**: Rincian item menu dalam transaksi belanja.
- **PK**: `order_item_id` UUID PRIMARY KEY DEFAULT gen_random_uuid()
- **FK**:
  - `order_id` UUID NOT NULL REFERENCES core.commerce_orders(order_id) ON DELETE CASCADE
  - `menu_item_id` UUID NOT NULL REFERENCES core.fnb_menu_items(menu_item_id) ON DELETE RESTRICT
- **Columns**:
  - `quantity` SMALLINT NOT NULL CHECK (quantity > 0)
  - `unit_price_idr` NUMERIC(12,2) NOT NULL
  - `total_price_idr` NUMERIC(12,2) NOT NULL
  - `is_voucher_covered` BOOLEAN NOT NULL DEFAULT FALSE
- **Index**: `CREATE INDEX idx_order_items_order ON core.commerce_order_items(order_id);`

#### 3. Tabel `analytics.nutrition_intake_ledger`
- **Fungsi**: Agregasi asupan gizi harian per warga dari seluruh transaksi makanan yang ditebus (baik mandiri maupun bansos gizi). Data ini dianalisis oleh dinas kesehatan & kader tanpa memperlihatkan siapa merchant tempat belanja.
- **PK**: `intake_ledger_id` UUID PRIMARY KEY DEFAULT gen_random_uuid()
- **FK**: `citizen_id` UUID NOT NULL REFERENCES core.citizens(citizen_id) ON DELETE CASCADE
- **Columns**:
  - `intake_date` DATE NOT NULL
  - `meal_slot` VARCHAR(15) NOT NULL CHECK (meal_slot IN ('BREAKFAST', 'LUNCH', 'DINNER', 'INTERVENTION_PMT', 'SNACK'))
  - `total_calories_ingested` NUMERIC(6,2) NOT NULL
  - `total_protein_ingested_g` NUMERIC(5,2) NOT NULL
  - `animal_protein_ratio` NUMERIC(3,2) NOT NULL -- Rasio protein hewani vs total
  - `iron_ingested_mg` NUMERIC(5,2) NOT NULL
  - `zinc_ingested_mg` NUMERIC(5,2) NOT NULL
  - `is_stunting_intervention_meal` BOOLEAN NOT NULL DEFAULT FALSE
  - `recorded_at` TIMESTAMPTZ NOT NULL DEFAULT clock_timestamp()
- **Index**: `CREATE INDEX idx_intake_citizen_date ON analytics.nutrition_intake_ledger(citizen_id, intake_date);`

---

### DOMAIN 09: Accountable Philanthropy, Subsidy & Proof-of-Absorption (Anti-Sybil Engine)

Tata kelola donasi akuntabel, voucher gizi balita stunting, bantuan beras, program pangan DKM, dana CSR korporasi, serta pembuktian serapan fisik (*Proof-of-Absorption*) dengan verifikasi biometrik & anti-pemalsuan GPS.

#### 1. Tabel `core.philanthropy_campaigns`
- **Fungsi**: Program bantuan atau kampanye donasi yang diselenggarakan oleh DKM, Pemda, Korporasi CSR, atau Caleg.
- **PK**: `campaign_id` UUID PRIMARY KEY DEFAULT gen_random_uuid()
- **FK**: `funder_institution_id` UUID NOT NULL REFERENCES core.org_institutions(institution_id) ON DELETE RESTRICT
- **Columns**:
  - `campaign_code` VARCHAR(32) NOT NULL UNIQUE
  - `campaign_title` TEXT NOT NULL
  - `campaign_category` VARCHAR(30) NOT NULL CHECK (campaign_category IN ('STUNTING_PMT_RECOVERY', 'ELDERLY_WELLNESS_NUTRITION', 'JUMAT_BERKAH_DKM', 'BANSOS_SEMBAKO_BENCANA', 'CSR_COMMUNITY_EMPOWERMENT', 'POLITICAL_CONSTITUENT_RELIEF'))
  - `allocated_budget_idr` NUMERIC(14,2) NOT NULL CHECK (allocated_budget_idr > 0)
  - `disbursed_budget_idr` NUMERIC(14,2) NOT NULL DEFAULT 0.00
  - `voucher_unit_value_idr` NUMERIC(10,2) NOT NULL CHECK (voucher_unit_value_idr > 0)
  - `target_rt_geofence_id` UUID NULL REFERENCES core.dim_neighborhood_units(rt_id) ON DELETE RESTRICT
  - `target_min_decile` SMALLINT NOT NULL DEFAULT 1
  - `target_max_decile` SMALLINT NOT NULL DEFAULT 3
  - `requires_stunting_flag` BOOLEAN NOT NULL DEFAULT FALSE
  - `start_date` DATE NOT NULL
  - `end_date` DATE NOT NULL
  - `is_active` BOOLEAN NOT NULL DEFAULT TRUE
  - `created_at` TIMESTAMPTZ NOT NULL DEFAULT clock_timestamp()
- **Index**: `CREATE INDEX idx_campaigns_funder ON core.philanthropy_campaigns(funder_institution_id);`

#### 2. Tabel `core.philanthropy_vouchers`
- **Fungsi**: Penerbitan voucher digital kriptografis (menggunakan kode Crockford Base32 bebas huruf ambigu seperti I, O, L, 0) yang dapat ditukarkan di warung terafiliasi.
- **PK**: `voucher_id` UUID PRIMARY KEY DEFAULT gen_random_uuid()
- **FK**:
  - `campaign_id` UUID NOT NULL REFERENCES core.philanthropy_campaigns(campaign_id) ON DELETE RESTRICT
  - `beneficiary_citizen_id` UUID NOT NULL REFERENCES core.citizens(citizen_id) ON DELETE RESTRICT
- **Columns**:
  - `voucher_code_hash` BYTEA NOT NULL UNIQUE (HMAC token kriptografis)
  - `voucher_masked_display` VARCHAR(16) NOT NULL (e.g. `DB1-PMT-7K9W-2X8M`)
  - `face_value_idr` NUMERIC(10,2) NOT NULL
  - `voucher_status` VARCHAR(20) NOT NULL DEFAULT 'ISSUED' CHECK (voucher_status IN ('ISSUED', 'LOCKED_FOR_REDEEM', 'ABSORBED_VERIFIED', 'EXPIRED', 'REVOKED'))
  - `valid_from` TIMESTAMPTZ NOT NULL
  - `expires_at` TIMESTAMPTZ NOT NULL
  - `issued_at` TIMESTAMPTZ NOT NULL DEFAULT clock_timestamp()
- **Constraints**:
  - `CHECK (expires_at > valid_from)`
- **Index**:
  - `CREATE INDEX idx_vouchers_beneficiary ON core.philanthropy_vouchers(beneficiary_citizen_id);`
  - `CREATE INDEX idx_vouchers_campaign ON core.philanthropy_vouchers(campaign_id);`

#### 3. Tabel `core.philanthropy_absorptions` (PROOF OF ABSORPTION)
- **Fungsi**: Bukti fisik penyerapan bantuan tanpa cela (Anti-Fraud / Anti-Sybil) yang mencatat foto barang, koordinat GPS, dan verifikasi kehadiran fisik warga penerima.
- **PK**: `absorption_id` UUID PRIMARY KEY DEFAULT gen_random_uuid()
- **FK**:
  - `voucher_id` UUID NOT NULL UNIQUE REFERENCES core.philanthropy_vouchers(voucher_id) ON DELETE RESTRICT
  - `redeemed_at_merchant_id` UUID NOT NULL REFERENCES core.fnb_merchants(merchant_id) ON DELETE RESTRICT
  - `facilitator_actor_id` UUID NOT NULL REFERENCES core.auth_accounts(account_id) ON DELETE RESTRICT
- **Columns**:
  - `absorbed_timestamp` TIMESTAMPTZ NOT NULL DEFAULT clock_timestamp()
  - `redemption_gps_coordinate` GEOMETRY(Point, 4326) NOT NULL
  - `gps_accuracy_meters` NUMERIC(5,2) NOT NULL CHECK (gps_accuracy_meters <= 50.00) -- Menolak mock location / spoofing kasar
  - `proof_photo_content_hash` VARCHAR(64) NOT NULL (SHA-256 / IPFS CID foto serah terima)
  - `biometric_liveness_score` NUMERIC(3,2) NOT NULL DEFAULT 1.00 CHECK (biometric_liveness_score BETWEEN 0.00 AND 1.00)
  - `anti_fraud_audit_result` VARCHAR(20) NOT NULL DEFAULT 'CLEARED' CHECK (anti_fraud_audit_result IN ('CLEARED', 'GPS_MISMATCH', 'DUPLICATE_PHOTO_HASH', 'UNDER_INVESTIGATION'))
  - `settlement_batch_id` UUID NULL
  - `is_settled_to_merchant` BOOLEAN NOT NULL DEFAULT FALSE
  - `created_at` TIMESTAMPTZ NOT NULL DEFAULT clock_timestamp()
- **Index**: `CREATE INDEX idx_absorptions_merchant ON core.philanthropy_absorptions(redeemed_at_merchant_id);`

---

### DOMAIN 10: Interoperability, Gov Gateways & Immutable Audit Trail

Gerbang integrasi standar SatuSehat (HL7 FHIR), gateway verifikasi Dukcapil Kemendagri, Transactional Outbox Pattern untuk Event-Driven Streaming, dan Cryptographic Hash-Chained Audit Ledger.

#### 1. Tabel `core.int_gateway_dukcapil_logs`
- **Fungsi**: Audit pemanggilan API Dukcapil Kemendagri untuk verifikasi NIK dan status kependudukan.
- **PK**: `log_id` UUID PRIMARY KEY DEFAULT gen_random_uuid()
- **FK**: `citizen_id` UUID NOT NULL REFERENCES core.citizens(citizen_id) ON DELETE CASCADE
- **Columns**:
  - `transaction_reference` VARCHAR(64) NOT NULL UNIQUE
  - `endpoint_called` VARCHAR(100) NOT NULL
  - `response_http_code` SMALLINT NOT NULL
  - `dukcapil_match_flags` JSONB NOT NULL -- e.g. {"nik_match": true, "name_similarity": 0.98, "face_match": true}
  - `latency_ms` INTEGER NOT NULL
  - `created_at` TIMESTAMPTZ NOT NULL DEFAULT clock_timestamp()

#### 2. Tabel `core.int_gateway_satusehat_mappings`
- **Fungsi**: Pemetaan dua arah antara UUID internal DaraBaru dengan Resource FHIR SatuSehat Kemenkes RI.
- **PK**: `mapping_id` UUID PRIMARY KEY DEFAULT gen_random_uuid()
- **Columns**:
  - `local_aggregate_type` VARCHAR(30) NOT NULL CHECK (local_aggregate_type IN ('CITIZEN_PATIENT', 'ORG_FASKES', 'HEALTH_OBSERVATION', 'HEALTH_ENCOUNTER', 'IMMUNIZATION'))
  - `local_uuid` UUID NOT NULL
  - `satusehat_resource_type` VARCHAR(30) NOT NULL (e.g. 'Patient', 'Organization', 'Observation', 'Encounter')
  - `satusehat_resource_id` VARCHAR(64) NOT NULL
  - `last_synced_at` TIMESTAMPTZ NOT NULL DEFAULT clock_timestamp()
- **Constraints**:
  - `CONSTRAINT unique_fhir_mapping UNIQUE (local_aggregate_type, local_uuid)`
- **Index**: `CREATE INDEX idx_satusehat_resource_lookup ON core.int_gateway_satusehat_mappings(satusehat_resource_id);`

#### 3. Tabel `core.sys_outbox_events` (Transactional Outbox Pattern)
- **Fungsi**: Menjamin transaksi database dan publikasi event streaming (Kafka / Debezium CDC / RabbitMQ) konsisten tanpa *dual-write distributed transaction failure*.
- **PK**: `event_id` UUID PRIMARY KEY DEFAULT gen_random_uuid()
- **Columns**:
  - `aggregate_type` VARCHAR(50) NOT NULL (e.g. 'AnthropometryRecorded', 'VoucherAbsorbed', 'CitizenProxyClaimed')
  - `aggregate_id` UUID NOT NULL
  - `event_type` VARCHAR(50) NOT NULL
  - `payload_jsonb` JSONB NOT NULL
  - `occurred_at` TIMESTAMPTZ NOT NULL DEFAULT clock_timestamp()
  - `published_at` TIMESTAMPTZ NULL
  - `delivery_attempts` SMALLINT NOT NULL DEFAULT 0
- **Index**: `CREATE INDEX idx_outbox_unpublished ON core.sys_outbox_events(occurred_at) WHERE published_at IS NULL;`

#### 4. Tabel `core.sys_audit_immutable_ledger` (Cryptographic Hash-Chain Ledger)
- **Fungsi**: Log aktivitas sensitif yang di-hash berantai seperti blockchain (*tamper-evident immutable ledger*). Bila satu baris diubah secara ilegal oleh superadmin/DBA, seluruh hash rantai berikutnya akan pecah dan memicu alarm.
- **PK**: `ledger_index` BIGINT GENERATED ALWAYS AS IDENTITY PRIMARY KEY
- **Columns**:
  - `event_id` UUID NOT NULL UNIQUE DEFAULT gen_random_uuid()
  - `actor_account_id` UUID NOT NULL
  - `action_type` VARCHAR(50) NOT NULL (e.g. 'DECRYPT_VAULT_PII', 'DISBURSE_VOUCHER_BATCH', 'OVERRIDE_PROXY_CLAIM')
  - `target_resource` VARCHAR(100) NOT NULL
  - `request_client_ip` INET NOT NULL
  - `action_payload_digest` BYTEA NOT NULL -- SHA-256 dari payload data
  - `previous_block_hash` BYTEA NOT NULL -- Hash baris sebelumnya
  - `current_block_hash` BYTEA NOT NULL -- SHA-256(previous_block_hash || action_payload_digest || timestamp)
  - `recorded_at` TIMESTAMPTZ NOT NULL DEFAULT clock_timestamp()

---

## 4. ALUR HUBUNGAN LINTAS DOMAIN (CROSS-DOMAIN GRAPH INTEGRATION) & ZERO DATA-BLEED

Salah satu tantangan terpenting dalam arsitektur DaraBaru adalah menghubungkan data dari berbagai sektor tanpa melanggar batasan hukum dan privasi (Zero Data-Bleed).

```
[ Domain 06: Posyandu ]
       | (Deteksi Balita Stunting: HAZ < -2.00 SD)
       v
[ Domain 09: Philanthropy Engine ] <--- (Didanai DKM / Parpol / CSR Perusahaan)
       | (Terbitkan Voucher PMT Telur & Hati Ayam: DB1-PMT-XXXX)
       v
[ Domain 04: Warga / Akun Ibu ]
       | (Menerima Voucher di Aplikasi / Dipegang Kader)
       v
[ Domain 07 & 08: Warung UMKM / POS ]
       | (Tukar Voucher -> Ambil Pangan Bergizi Nyata)
       v
[ Domain 09: Proof of Absorption ] ---> (Settlement Dana ke Rekening Merchant)
       |
       v
[ Domain 08: Nutrition Intake Ledger ]
       | (Kalkulasi Otomatis: Asupan Protein Hewani + Fe + Zn)
       v
[ Domain 06: Posyandu Re-evaluation ] (Bulan Berikutnya: Pantau Kenaikan HAZ/WAZ)
```

### 4.1 Mekanisme "The Stunting Intervention Flywheel"
1. **Fase Deteksi (Domain 06 & Domain 02)**:
   - Kader Posyandu di RW 05 Kelurahan Sukasari (Kota Tangerang) menimbang balita (Proxy ID: `CIT-3671-0012-9981`).
   - Sistem mencatat tinggi badan 74 cm pada usia 18 bulan (`height_for_age_zscore = -2.85`, kategori **Stunted**).
   - Flag `is_flagged_for_pmt = TRUE` diaktifkan secara otomatis.
2. **Fase Matching Bantuan (Domain 09 & Domain 05)**:
   - Kampanye Intervensi Stunting dari DKM Masjid Jami' setempat (`campaign_category = 'STUNTING_PMT_RECOVERY'`) memiliki kuota voucher yang terikat pada geofence RT balita tersebut.
   - Voucher diterbitkan secara atomik: `voucher_code_hash` dikirimkan ke dompet digital ibu balita (atau dicetak barcode fisik oleh kader bila keluarga belum memiliki smartphone).
3. **Fase Penebusan di Warung (Domain 07 & Domain 08)**:
   - Ibu balita mendatangi Warung Kelontong Ibu Aminah (Merchant UMKM terakreditasi).
   - Menu yang ditebus: "Paket PMT Tinggi Protein Hewani 7 Hari" (14 butir telur ayam segar + 500 gram hati ayam broiler + 500 gram tempe).
   - Merchant memindai voucher via aplikasi DaraBaru Merchant Partner.
4. **Fase Pembuktian & Settlement (Domain 09)**:
   - Kader atau Merchant memfoto penyerahan paket telur & hati ayam. GPS diverifikasi berada dalam radius 30 meter dari lokasi warung terdaftar (`redemption_gps_coordinate`).
   - Sistem mengeksekusi settlement dana voucher ke rekening merchant secara digital.
5. **Fase Asupan Gizi & Umpan Balik Klinis (Domain 07, 08, & 06)**:
   - Resep paket tersebut secara otomatis diurai oleh *Ingredient Engineering Engine*:
     - Telur (Taksonomi `06.01.01`): Protein Hewani 12.6g/100g, Kolin, Asam Amino Esensial Lengkap.
     - Hati Ayam (Taksonomi `03.01.02`): Zat Besi Heme 15.8mg/100g, Seng (Zinc) 3.2mg/100g.
   - Angka gizi ini tercatat di `analytics.nutrition_intake_ledger` untuk akun anak tersebut.
   - **Privacy Boundary**: Petugas medis/Posyandu di bulan berikutnya dapat melihat bahwa balita telah menerima asupan protein hewani rata-rata 18g/hari **TANPA** pernah mengetahui nama warung tempat belanja atau identitas partai/donatur yang mendanai. Merchant juga **TIDAK PERNAH** dapat melihat riwayat rekam medis si balita.

---

### 4.2 Matriks Isolasi Hak Akses Data Antar Peran (Privacy Isolation Matrix)

| Domain Data | Warga / Ibu Balita | Kader Posyandu / RT | Faskes (Puskesmas / RS) | Warung / Merchant UMKM | Funder (DKM / CSR / Parpol) |
|---|---|---|---|---|---|
| **NIK Mentah / PII Asli** | Hak Pribadi (KMS Decrypt) | Masked (`367101******0002`) | Masked via SATUSEHAT UUID | **DILARANG TOTAL (TIDAK ADA AKSES)** | **DILARANG TOTAL (TIDAK ADA AKSES)** |
| **Antropometri & Z-Score Balita** | Milik Sendiri | Hanya Balita di RT/RW Binaannya | Pasien Rujukan Saja | **TIDAK BISA DILIHAT** | Hanya Agregat Jumlah Kasus (% Stunting Wilayah) |
| **Resep & Margin Merchant** | Hanya Harga Menu | Tidak Bisa Dilihat | Tidak Bisa Dilihat | Hak Penuh Pemilik Warung | Tidak Bisa Dilihat |
| **Voucher Belanja & QR Token** | Token Milik Sendiri | Token Binaan (Bila Proxy) | Tidak Relevan | Hanya Validasi Status Penebusan | Hanya Status Serapan & Bukti Foto Serah Terima |
| **Riwayat Medis Lengkap** | Pasien Sendiri | Hanya Ringkasan Tumbuh Kembang | Dokter Penanggung Jawab | **TIDAK ADA AKSES** | **TIDAK ADA AKSES** |

---

## 5. SKALABILITAS, PARTISI DATA, & STRATEGI ROLLOUT NASIONAL

### 5.1 Volume & Strategi Partisi Tabel Berdasarkan Skala Populasi

| Wilayah Rollout | Populasi Warga | Estimasi Row `core.citizens` | Estimasi Transaksi/Bulan | Strategi Partisi Database PostgreSQL |
|---|---|---|---|---|
| **Fase 1: Tangerang Raya**<br>(Kota Tangerang, Tangsel, Kab. Tangerang) | ~6.5 Juta Jiwa | 6.500.000 Baris | ~15 Juta Transaksi / Bulan | **Partisi List** berdasarkan `regency_code` (3671, 3674, 3603) + **Partisi Range** bulanan pada `commerce_orders` & `health_anthropometry_records`. |
| **Fase 2: Jabodetabek**<br>(DKI Jakarta + Bodetabek) | ~32 Juta Jiwa | 32.000.000 Baris | ~80 Juta Transaksi / Bulan | **Read-Replica Cluster** + Partisi Deklaratif Multi-Level (Provinsi -> Tahun -> Bulan). |
| **Fase 3: Nasional Indonesia** | ~280 Juta Jiwa | 280.000.000 Baris | ~700 Juta Transaksi / Bulan | **Horizontal Database Sharding** via Citus Data / Distributed SQL (Citus distributed table key: `province_code` / `regency_code`). |

### 5.2 Skema Partisi Deklaratif pada Tabel Transaksi Masif
Contoh implementasi partisi pada tabel `core.commerce_orders` dan `analytics.nutrition_intake_ledger`:

```sql
-- PARTITIONING STRATEGY PADA COMMERCE_ORDERS
CREATE TABLE core.commerce_orders_partitioned (
  order_id UUID NOT NULL DEFAULT gen_random_uuid(),
  buyer_citizen_id UUID NOT NULL,
  merchant_id UUID NOT NULL,
  order_channel VARCHAR(20) NOT NULL,
  gross_amount_idr NUMERIC(12,2) NOT NULL,
  subsidy_voucher_deduction_idr NUMERIC(12,2) NOT NULL DEFAULT 0.00,
  net_citizen_payable_idr NUMERIC(12,2) NOT NULL,
  payment_settlement_channel VARCHAR(20) NOT NULL,
  order_status VARCHAR(20) NOT NULL,
  transacted_at TIMESTAMPTZ NOT NULL,
  PRIMARY KEY (order_id, transacted_at)
) PARTITION BY RANGE (transacted_at);

-- Partisi Bulanan untuk Pilot Tangerang Raya 2026/2027
CREATE TABLE core.commerce_orders_2026_11 PARTITION OF core.commerce_orders_partitioned
    FOR VALUES FROM ('2026-11-01 00:00:00+07') TO ('2026-12-01 00:00:00+07');

CREATE TABLE core.commerce_orders_2026_12 PARTITION OF core.commerce_orders_partitioned
    FOR VALUES FROM ('2026-12-01 00:00:00+07') TO ('2027-01-01 00:00:00+07');
```

---

## 6. KESIMPULAN ARSITEKTURAL & READINESS CHECKLIST

Master Database Framework ini memberikan jaminan:
1. **Impenetrable Zero-Trust Security**: Kebocoran database operasional tidak akan pernah mengekspos NIK warga secara plaintext (karena berada di `vault` terpisah berenkripsi KMS dan deterministik HMAC).
2. **Presisi Intervensi Sosial-Kesehatan**: Untuk pertama kalinya, data tumbuh kembang anak (stunting) terhubung secara deterministik dengan rantai pasok pangan riil di warung kelontong tingkat RT, menghapus inefisiensi dan korupsi bantuan sosial.
3. **Skalabilitas Tak Terbatas**: Desain tabel yang mematuhi Third Normal Form (3NF), pengindeksan parsial dan spasial PostGIS, penggunaan tipe data hemat memori (`UUID`, `SMALLINT`, `NUMERIC`, `GEOMETRY`), serta skema taksonomi numerik berjenjang memungkinkan sistem ini di-deploy mulus mulai dari skala pilot 3 wilayah di Tangerang Raya hingga ke 514 kabupaten/kota di seluruh Indonesia.
