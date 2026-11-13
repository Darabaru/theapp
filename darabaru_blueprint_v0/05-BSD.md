# BSD — Backend Schema Documentation

**Versi:** 0.3, 8 November 2026  
**Basis Data:** PostgreSQL 16 dengan Row Level Security (RLS) dan Extension `uuid-ossp`, `pgcrypto`, `postgis`.

---

## 1. Aturan Pemodelan Data & Isolasi Multi-Tenant

1. **UUIDv4 Primary Keys:** Seluruh entitas menggunakan `id uuid DEFAULT gen_random_uuid() PRIMARY KEY`.
2. **Tenant Boundary:** Kolom `tenant_id uuid NOT NULL` wajib berada di setiap tabel operasional, kecuali tabel lookup global.
3. **Pemisahan Ruang Kerja:**
   - `tenant_id` untuk LPM Cipondoh Indah (Komunitas Non-Partisan).
   - `tenant_id` untuk Fraksi Golkar / Tim Calon Dewan (Elektoral & Pokir).
4. **Locked Cohort & Anti-Double Claim:** Konstituen penerima bantuan Pokir diikat secara unik ke anggota dewan bersangkutan melalui tabel `beneficiary_locked_cohorts`.
5. **Integritas Watermark & Print:** Setiap dokumen resmi yang digenerate FormEngine mencatat audit hash di `watermark_audit_logs`.

---

## 2. Entitas Baru: Modul Kader Lapangan & FormEngine

### 2.1. `kader_profiles`
Profil resmi kader terdaftar di Kelurahan Cipondoh Indah.
```sql
CREATE TABLE kader_profiles (
    id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
    tenant_id UUID NOT NULL REFERENCES tenants(id),
    user_id UUID NOT NULL REFERENCES users(id),
    jenis_kader VARCHAR(50) NOT NULL, -- 'POSYANDU_ILP', 'TPK_STUNTING', 'SPM_PENDIDIKAN', 'PSM_BANSOS', 'JUMANTIK', 'DASAWISMA', 'LINMAS'
    rw_number VARCHAR(10) NOT NULL,   -- e.g. '06'
    rt_number VARCHAR(10) NOT NULL,   -- e.g. '02'
    kelurahan_code VARCHAR(20) NOT NULL DEFAULT '36.71.04.1003', -- Cipondoh Indah
    no_sk_lurah VARCHAR(100),
    status VARCHAR(20) NOT NULL DEFAULT 'AKTIF', -- 'AKTIF', 'CUTI', 'NONAKTIF'
    created_at TIMESTAMPTZ NOT NULL DEFAULT CURRENT_TIMESTAMP,
    CONSTRAINT uq_kader_user_jenis UNIQUE (tenant_id, user_id, jenis_kader)
);
```

### 2.2. `kader_form_submissions`
Penyimpanan hasil survei 12 instrumen resmi yang diinput oleh kader.
```sql
CREATE TABLE kader_form_submissions (
    id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
    tenant_id UUID NOT NULL REFERENCES tenants(id),
    kader_id UUID NOT NULL REFERENCES kader_profiles(id),
    form_type VARCHAR(60) NOT NULL, -- 'BANSOS_DTKS', 'SPM_PENDIDIKAN', 'STBM_5_PILAR', 'POSYANDU_ILP', 'TPK_STUNTING', 'RTLH_BEDAH_RUMAH'
    no_kk VARCHAR(16) NOT NULL,
    nik_kepala_keluarga VARCHAR(16) NOT NULL,
    nama_kepala_keluarga VARCHAR(150) NOT NULL,
    alamat_lengkap TEXT NOT NULL,
    rt_number VARCHAR(5) NOT NULL,
    rw_number VARCHAR(5) NOT NULL,
    skor_prioritas INT DEFAULT 1,     -- 1: Desil 1 (Sangat Miskin), 2: Desil 2, dst
    payload_json JSONB NOT NULL,       -- Data spesifik instrumen (SPAL, Jamban, Ijazah, dll)
    status VARCHAR(30) NOT NULL DEFAULT 'DRAFT_LAPANGAN', -- 'DRAFT_LAPANGAN', 'VERIFIED_RT_RW', 'DISERAHKAN_KE_KELURAHAN', 'VALIDATED_KASIE_KEMAS'
    verified_by_kasi_kemas_user_id UUID REFERENCES users(id),
    verified_at TIMESTAMPTZ,
    created_at TIMESTAMPTZ NOT NULL DEFAULT CURRENT_TIMESTAMP
);
CREATE INDEX idx_form_submissions_search ON kader_form_submissions(tenant_id, form_type, rw_number, status);
```

### 2.3. `form_print_jobs`
Antrean dan audit stasiun cetak fisik gratis di DaraBaru Hub.
```sql
CREATE TABLE form_print_jobs (
    id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
    tenant_id UUID NOT NULL REFERENCES tenants(id),
    kader_id UUID NOT NULL REFERENCES kader_profiles(id),
    submission_id UUID REFERENCES kader_form_submissions(id),
    form_code VARCHAR(50) NOT NULL,
    total_pages INT NOT NULL DEFAULT 1,
    watermark_applied VARCHAR(50) NOT NULL DEFAULT 'DARABARU',
    footer_text VARCHAR(255) NOT NULL DEFAULT 'Diolah oleh DaraBaru | FormEngine Kelurahan Cipondoh Indah',
    status VARCHAR(20) NOT NULL DEFAULT 'PRINTED', -- 'QUEUED', 'PRINTED', 'FAILED'
    printer_node_id VARCHAR(50) DEFAULT 'HUB_BLOK_D_PRINTER_01',
    printed_at TIMESTAMPTZ NOT NULL DEFAULT CURRENT_TIMESTAMP
);
```

---

## 3. Entitas Baru: Modul Calon Dewan & Penyerapan Pokir

### 3.1. `dewan_profiles`
Profil dan otorisasi anggaran aspirasi legislatif (DPR RI, DPRD Provinsi, DPRD Kota).
```sql
CREATE TABLE dewan_profiles (
    id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
    tenant_id UUID NOT NULL REFERENCES tenants(id),
    user_id UUID NOT NULL REFERENCES users(id),
    tingkat_legislatif VARCHAR(30) NOT NULL, -- 'DPR_RI', 'DPRD_PROVINSI_BANTEN', 'DPRD_KOTA_TANGERANG'
    dapil_code VARCHAR(50) NOT NULL,         -- 'BANTEN_III', 'BANTEN_IV_TANGERANG', 'TANGERANG_3_CIPONDOH_PINANG'
    fraksi_partai VARCHAR(50) NOT NULL DEFAULT 'GOLKAR',
    komisi_bidang VARCHAR(50),
    pagu_aspirasi_tahunan NUMERIC(15, 2) NOT NULL DEFAULT 0,
    pagu_teralokasi NUMERIC(15, 2) NOT NULL DEFAULT 0,
    created_at TIMESTAMPTZ NOT NULL DEFAULT CURRENT_TIMESTAMP
);
```

### 3.2. `dewan_pokir_allocations`
Alokasi paket program aspirasi berbasis data kader kelurahan.
```sql
CREATE TABLE dewan_pokir_allocations (
    id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
    tenant_id UUID NOT NULL REFERENCES tenants(id),
    dewan_id UUID NOT NULL REFERENCES dewan_profiles(id),
    nama_program VARCHAR(200) NOT NULL, -- e.g. 'Program Sembako Ketahanan Pangan RW 06 Cipondoh Indah'
    jenis_bantuan VARCHAR(50) NOT NULL,  -- 'SEMBAKO_PANGAN', 'BEASISWA_IJAZAH_SMK', 'BEDAH_RUMAH_RTLH', 'DRAINASE_GANG'
    target_kelurahan VARCHAR(50) NOT NULL DEFAULT 'Cipondoh Indah',
    total_anggaran NUMERIC(15, 2) NOT NULL,
    kuota_penerima_keluarga INT NOT NULL,
    nominal_per_penerima NUMERIC(15, 2) NOT NULL,
    status VARCHAR(20) NOT NULL DEFAULT 'TERPUBLIKASI', -- 'DRAFT', 'TERPUBLIKASI', 'PENYALURAN', 'SELESAI_LPJ'
    created_at TIMESTAMPTZ NOT NULL DEFAULT CURRENT_TIMESTAMP
);
```

### 3.3. `beneficiary_locked_cohorts`
Tabel penguncian data konstituen (*Locked Cohort*) agar relasi politik tidak ganda.
```sql
CREATE TABLE beneficiary_locked_cohorts (
    id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
    tenant_id UUID NOT NULL REFERENCES tenants(id),
    nik_kepala_keluarga VARCHAR(16) NOT NULL,
    dewan_id UUID NOT NULL REFERENCES dewan_profiles(id),
    pokir_allocation_id UUID NOT NULL REFERENCES dewan_pokir_allocations(id),
    locked_at TIMESTAMPTZ NOT NULL DEFAULT CURRENT_TIMESTAMP,
    expires_at TIMESTAMPTZ NOT NULL DEFAULT (CURRENT_TIMESTAMP + INTERVAL '1 year'),
    CONSTRAINT uq_beneficiary_allocation UNIQUE (nik_kepala_keluarga, pokir_allocation_id)
);
CREATE INDEX idx_locked_cohort_dewan ON beneficiary_locked_cohorts(dewan_id, nik_kepala_keluarga);
```

### 3.4. `closed_loop_vouchers` & `warung_merchants`
Mesin kupon sembako digital tertutup ke warung kelontong RW.
```sql
CREATE TABLE warung_merchants (
    id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
    tenant_id UUID NOT NULL REFERENCES tenants(id),
    owner_nik VARCHAR(16) NOT NULL,
    nama_warung VARCHAR(100) NOT NULL,
    rt_number VARCHAR(5) NOT NULL,
    rw_number VARCHAR(5) NOT NULL,
    nomor_rekening_bank VARCHAR(50),
    nama_bank VARCHAR(50),
    status VARCHAR(20) NOT NULL DEFAULT 'TERVERIFIKASI'
);

CREATE TABLE closed_loop_vouchers (
    id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
    tenant_id UUID NOT NULL REFERENCES tenants(id),
    allocation_id UUID NOT NULL REFERENCES dewan_pokir_allocations(id),
    beneficiary_nik VARCHAR(16) NOT NULL,
    voucher_code_hash VARCHAR(64) NOT NULL UNIQUE,
    nominal NUMERIC(12, 2) NOT NULL,
    status VARCHAR(20) NOT NULL DEFAULT 'AKTIF', -- 'AKTIF', 'TERPAKAI', 'KEDALUWARSA'
    redeemed_warung_id UUID REFERENCES warung_merchants(id),
    redeemed_at TIMESTAMPTZ,
    created_at TIMESTAMPTZ NOT NULL DEFAULT CURRENT_TIMESTAMP
);
```

---

## 4. Entitas Komunikasi Darurat & Resiliensi LoRa Mesh

### 4.1. `emergency_sos_signals`
```sql
CREATE TABLE emergency_sos_signals (
    id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
    tenant_id UUID NOT NULL REFERENCES tenants(id),
    reporter_nik VARCHAR(16),
    reporter_name VARCHAR(150),
    phone_number VARCHAR(20),
    gps_lat NUMERIC(10, 7) NOT NULL,
    gps_lng NUMERIC(10, 7) NOT NULL,
    rw_number VARCHAR(5) NOT NULL,
    channel_used VARCHAR(20) NOT NULL, -- 'INTERNET_4G', 'LORA_RADIO_915', 'SMS_GATEWAY'
    lora_mesh_hops INT DEFAULT 0,
    status VARCHAR(20) NOT NULL DEFAULT 'DISPATCHED', -- 'RECEIVED', 'DISPATCHED', 'HELP_ARRIVED', 'FALSE_ALARM'
    dispatched_to JSONB,              -- List recipient phones (RT, Babinsa, Puskesmas)
    created_at TIMESTAMPTZ NOT NULL DEFAULT CURRENT_TIMESTAMP
);
```

---

## 5. ERD Relasi Lengkap Ekosistem DaraBaru

```mermaid
erDiagram
  TENANTS ||--o{ KADER_PROFILES : registers
  KADER_PROFILES ||--o{ KADER_FORM_SUBMISSIONS : submits
  KADER_FORM_SUBMISSIONS ||--o{ FORM_PRINT_JOBS : prints
  TENANTS ||--o{ DEWAN_PROFILES : registers
  DEWAN_PROFILES ||--o{ DEWAN_POKIR_ALLOCATIONS : allocates
  DEWAN_POKIR_ALLOCATIONS ||--o{ BENEFICIARY_LOCKED_COHORTS : locks
  DEWAN_POKIR_ALLOCATIONS ||--o{ CLOSED_LOOP_VOUCHERS : issues
  WARUNG_MERCHANTS ||--o{ CLOSED_LOOP_VOUCHERS : redeems
  KADER_FORM_SUBMISSIONS ||--o{ BENEFICIARY_LOCKED_COHORTS : feeds_beneficiaries
  TENANTS ||--o{ EMERGENCY_SOS_SIGNALS : logs
```
