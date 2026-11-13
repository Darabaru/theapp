# 📋 MASTER TABEL: ROLE KADER VERIFIKATOR (PETUGAS LAPANGAN)
### *Direktori: `E:\darabaru\Master_tabel_darabaru\03_kader_verifikator\`*

---

## 1. DOKTRIN TERITORIAL: PENUGASAN BERBASIS STRATA RT
* **Prinsip Operasional:** Penugasan kader **wajib terkunci di tingkat RT (Rukun Tetangga)**.
* **Format Penugasan:**
  1. **Kader Wilayah / Pelaksana:** 1 Kader bertanggung jawab mendampingi 1 RT binaan (40–80 KK).
  2. **Koordinator Kader RW:** Membawahi klaster 4–6 RT (seperti **Ibu Mayanti**, Koordinator RW 06 mencakup RT 01, RT 02, RT 03, RT 04).
* **Keunggulan Skema Strata RT:**
  * **Kedekatan Kultural:** Kader adalah tetangga satu gang, sehingga mustahil ada warga fiktif/siluman yang lolos verifikasi.
  * **Efisiensi Logistik:** Kunjungan verifikasi door-to-door dilakukan dengan jalan kaki santai.
  * **Insentif Instan:** Setiap menyelesaikan 1 verifikasi rumah di RT-nya, dompet kader langsung terisi **+5 DAUN**.

---

## 2. KLASIFIKASI 6 INSTRUMEN KADER LAPANGAN

Setiap kader difasilitasi oleh **FormEngine DaraBaru** yang mengintegrasikan instrumen resmi pemerintah:
1. `POSYANDU_ILP`: Kemenkes — Siklus hidup (bayi, balita, ibu hamil, remaja, lansia).
2. `TPK_STUNTING`: BKKBN — Pendampingan keluarga risiko stunting & calon pengantin.
3. `SPM_PENDIDIKAN_TGR`: Disdik Kota Tangerang — Advokasi 6 SPM, ijazah tertahan, rawan DO.
4. `PSM_BANSOS_DTKS`: Kemensos — Verifikasi 9 kriteria kemiskinan dan kelayakan PKH/BPNT.
5. `STBM_RUMAH_SEHAT`: Dinkes — Monitoring 5 pilar sanitasi total berbasis masyarakat.
6. `DASAWISMA_PKK`: TP PKK — Buku catatan keluarga per 10–20 rumah tangga.

---

## 3. STRUKTUR MASTER TABEL: `users_kader`

| Nama Kolom (*Field*) | Tipe Data | Wajib? | Keterangan & Aturan Bisnis |
|---|---|:---:|---|
| `kader_id` | `UUID` (PK) | YA | Kunci unik akun kader |
| `phone_number` | `VARCHAR(15)` | YA | Nomor WhatsApp login aplikasi kader (Unique) |
| `full_name` | `VARCHAR(150)` | YA | Nama lengkap kader sesuai KTP fisik |
| `avatar_url` | `TEXT` | TIDAK | Foto profil identitas resmi |
| `assigned_kelurahan` | `VARCHAR(100)` | YA | Default: `'Cipondoh Indah'` |
| `assigned_rw` | `VARCHAR(3)` | YA | Default: `'006'` (Klaster Blok D) |
| `assigned_rt_list` | `JSON` | YA | Array RT binaan: `["001", "002", "003", "004"]` |
| `instrument_type` | `VARCHAR(30)` | YA | `POSYANDU_ILP`, `TPK_STUNTING`, `SPM_PENDIDIKAN_TGR`, `PSM_BANSOS_DTKS`, `STBM_RUMAH_SEHAT`, `DASAWISMA` |
| `is_rw_coordinator` | `BOOLEAN` | YA | True jika memegang peran koordinator RW (misal: Ibu Mayanti) |
| `badge_id_number` | `VARCHAR(50)` | YA | Nomor register lencana kader (contoh: `KDR-CPIN-06-01`) |
| `referral_code` | `VARCHAR(20)` | YA | Kode rujukan unik kader (contoh: `MAYANTI-RW06`) |
| `daun_wallet_balance` | `INT` | YA | Saldo reward DAUN aktif (1 DAUN = Rp 1.000) |
| `total_daun_earned` | `INT` | YA | Akumulasi reward historis dari verifikasi door-to-door |
| `free_print_quota_monthly` | `INT` | YA | Jatah cetak formulir gratis di Hub Blok D (Default: 50 lbr/bln) |
| `prints_used_this_month` | `INT` | YA | Jumlah cetak formulir fisik yang sudah digunakan di Hub |
| `total_surveys_approved` | `INT` | YA | Jumlah rumah warga RT binaan yang sukses diverifikasi |
| `total_surveys_rejected` | `INT` | YA | Jumlah sanggahan/penolakan data fiktif |
| `supervisor_contact` | `VARCHAR(100)` | YA | Kasie Kemas Kelurahan Cipondoh Indah |
| `is_active` | `BOOLEAN` | YA | Status keaktifan kader (Default: True) |
| `created_at` | `TIMESTAMP` | YA | Waktu aktivasi akun kader |

---

## 4. TABEL RELASIONAL TERKAIT
1. `field_verifications`: Log survei door-to-door per nomor RT, foto kondisi rumah, dan koordinat GPS.
2. `daun_ledger_kader`: Mutasi kredit debet poin DAUN (+5 DAUN per survei valid, -35 DAUN tebus beras 5kg).
3. `print_station_logs`: Rekam jejak pencetakan formulir ber-watermark QR di DaraBaru Hub Blok D.
