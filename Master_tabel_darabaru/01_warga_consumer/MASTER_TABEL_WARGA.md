# 👤 MASTER TABEL: ROLE WARGA / PENERIMA MANFAAT
### *Direktori: E:\\darabaru\\Master_tabel_darabaru\\01_warga_consumer\\*

---

## 1. DOKTRIN TERITORIAL: STRATA WILAYAH HINGGA TINGKAT RT
* **Prinsip Dasar:** Seluruh data penerima manfaat **terkunci rapat hingga strata RT (Rukun Tetangga)**. Tidak ada agregasi abstrak tingkat kota atau kecamatan pada operasional lapangan.
* **Hierarki Teritorial:**
  \text{Kelurahan Cipondoh Indah} \longrightarrow \text{RW 06 (Klaster Blok D)} \longrightarrow \mathbf{\text{RT (Unit Operasional Basis)}}
* **Mengapa Strata Harus Berhenti di RT?**
  1. **Penguncian DPT & TPS Presisi:** 1 RT di Cipondoh Indah rata-rata memuat 40–80 KK (150–250 DPT). Ini presisi dengan 1 TPS pemilu.
  2. **Jangkauan Faktual Door-to-Door Kader:** Kader Dasawisma / Posyandu bergerak dalam radius 1 RT (jalan kaki tanpa biaya transportasi).
  3. **Penukaran Warung Lokal:** Warga RT 01–04 menukar kupon sembako DAUN ke Warung Bu Siti yang lokasinya persis berada di radius RT mereka.
  4. **Pencegahan Data Ganda (Anti-Double Dip):** Verifikasi door-to-door per RT memastikan tidak ada KK siluman yang mendaftar di dua tempat.

---

## 2. DEFINISI ROLE & HAK AKSES
* **Deskripsi:** Penerima manfaat program sembako, intervensi stunting posyandu, advokasi SPM pendidikan, dan perbaikan sanitasi.
* **Kewenangan Utama:**
  * Mendaftar mandiri atau didaftarkan oleh Kader RT setempat via Nomor WhatsApp aktif.
  * Menjelajahi katalog program sembako (Haji Rojak), nutrisi balita (Ibu Ika), dan beasiswa SPM (DaraBaru Hub).
  * Mengisi aspirasi dan evaluasi singkat sebelum klaim manfaat.
  * Menerima token DAUN ( \text{ DAUN} = \text{Rp } 1.000$) dan kupon e-voucher digital.
  * Menukar kupon sembako di Warung UMKM mitra yang ditunjuk di lingkungan RT-nya.
  * Mengajukan pengaduan jika beras rusak atau timbangan kurang.

---

## 3. STRUKTUR MASTER TABEL: users_warga

| Nama Kolom (*Field*) | Tipe Data | Wajib? | Keterangan & Aturan Bisnis |
|---|---|:---:|---|
| warga_id | UUID (PK) | YA | Kunci unik akun warga (auto-generated) |
| phone_number | VARCHAR(15) | YA | Nomor WhatsApp (Unique, kredensial login via OTP) |
| ull_name | VARCHAR(150) | YA | Nama lengkap warga sesuai KTP fisik |
| vatar_url | TEXT | TIDAK | Foto profil tampilan akun |
| selfie_verification_url | TEXT | YA | Foto selfie wajah saat pendaftaran awal |
| house_photo_url | TEXT | YA | Foto tampak depan rumah tinggal |
| household_cluster_id | UUID (FK) | YA | ID kelompok satu atap (berdasarkan irisan GPS + Alamat) |
| 
ik_hash | CHAR(64) | YA | SHA-256 hash NIK KTP (Unique, data mentah di Cold Vault) |
| 
o_kk_hash | CHAR(64) | YA | SHA-256 hash No KK (Pengunci aturan 1 KK 1 Paket Sembako) |
| irth_date | DATE | YA | Tanggal lahir (kalkulasi umur otomatis) |
| gender | CHAR(1) | YA | 'L' (Laki-laki) atau 'P' (Perempuan) |
| marital_status | VARCHAR(20) | YA | BELUM_MENIKAH, MENIKAH, CERAI_HIDUP, CERAI_MATI |
| employment_status | VARCHAR(30) | YA | BEKERJA, PENGANGGURAN, WIRAUSAHA, IBU_RUMAH_TANGGA |
| workplace_sector | VARCHAR(100) | TIDAK | Sektor usaha/pekerjaan informal |
| ddress_street | TEXT | YA | Nama jalan, nomor rumah (contoh: Blok D No. 24) |
| 
t | VARCHAR(3) | YA | **KUNCI BASIS TERITORIAL** (contoh: '001', '002', '003', '004') |
| 
w | VARCHAR(3) | YA | Default: '006' (Klaster Blok D) |
| kelurahan | VARCHAR(100) | YA | Default: 'Cipondoh Indah' |
| kecamatan | VARCHAR(100) | YA | Default: 'Cipondoh' |
| city | VARCHAR(100) | YA | Default: 'Kota Tangerang' |
| latitude | DECIMAL(10, 8) | YA | Koordinat GPS titik rumah tinggal |
| longitude | DECIMAL(11, 8) | YA | Koordinat GPS titik rumah tinggal |
| amily_dependents_count | INT | YA | Jumlah jiwa dalam satu keluarga |
| has_toddler_or_pregnant | BOOLEAN | YA | True jika ada balita/ibu hamil (hook Posyandu ILP) |
| has_elderly | BOOLEAN | YA | True jika ada lansia $\\ge 60$ tahun di rumah |
| is_mobility_impaired | BOOLEAN | YA | True jika difabel/sakit fisik (otomatis opsi delivery kader) |
| dtks_desil_status | VARCHAR(20) | YA | DESIL_1, DESIL_2, DESIL_3, DESIL_4, NON_DTKS |
| stunting_risk_status | VARCHAR(30) | YA | NORMAL, RISIKO_STUNTING, STUNTING, BUMIL_KEK |
| spm_pendidikan_flag | VARCHAR(30) | YA | NONE, IJAZAH_TERTAHAN, RAWAN_DO, PUTUS_SEKOLAH |
| stbm_sanitation_flag | BOOLEAN | YA | Kelayakan jamban & air bersih (5 Pilar STBM) |
| personal_qr_secret | VARCHAR(64) | YA | Token unik untuk discan kader saat verifikasi door-to-door |
| 
eferral_code | VARCHAR(12) | YA | Kode rujukan unik warga (contoh: SITI-RT02) |
| 
eferred_by_kader_code | VARCHAR(20)| TIDAK | Kode rujukan kader pendaftar (contoh: MAYANTI-RW06) |
| daun_balance | INT | YA | Saldo token DAUN warga (1 DAUN = Rp 1.000) |
| erification_status | VARCHAR(20) | YA | DRAFT, VERIFIED_ELIGIBLE, DITOLAK |
| erified_by_kader_id | UUID (FK) | TIDAK | ID kader RT yang memvalidasi fisik di lapangan |
| erification_timestamp | TIMESTAMP | TIDAK | Waktu penyelesaian verifikasi door-to-door |
| is_active | BOOLEAN | YA | Status akun aktif (Default: True) |
| created_at | TIMESTAMP | YA | Waktu registrasi awal |

---

## 4. TABEL RELASIONAL TERKAIT
1. identity_vault_ktp (Penyimpanan terenkripsi AES-256 untuk foto KTP & NIK mentah).
2. claimed_vouchers (Kupon sembako ber-QR dinamis yang ditukarkan di Warung Bu Siti).
3. civic_aspirations (Aspirasi warga per RT untuk modal kampanye Pak Haji Rojak / Mbak Ika).
4. warga_complaints (Tiket aduan kualitas sembako atau kendala verifikasi RT).
