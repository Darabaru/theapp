# 🚩 MASTER TABEL: ROLE PARTAI POLITIK VERIFIED (MASTER TENANT)
### *Direktori: `E:\darabaru\Master_tabel_darabaru\05_partai_verified\`*

---

## 1. DEFINISI ROLE & HAK AKSES
* **Deskripsi:** Entitas resmi partai politik di tingkat Kota/Kabupaten (DPD/DPC) yang menaungi calon-calon dewan binaannya.
* **Kewenangan Utama:**
  * Memverifikasi keabsahan kartu anggota caleg yang mendaftar sebagai sponsor di DaraBaru.
  * Mengatur **Zonasi Teritorial Dapil**: membagi kuota sebaran program antar-caleg separtai agar tidak saling kanibal di kelurahan atau RW yang sama.
  * Melihat agregat perolehan suara potensial dan penetrasi konstituen partai di 104 kelurahan se-Kota Tangerang.
  * Mengelola branding resmi lambang partai dan pesan politik bersama.

---

## 2. STRUKTUR MASTER TABEL: `parties_verified`

| Nama Kolom (*Field*) | Tipe Data | Wajib? | Keterangan & Aturan Bisnis |
|---|---|:---:|---|
| `party_id` | `UUID` (PK) | YA | Kunci unik partai politik |
| `party_official_name` | `VARCHAR(150)` | YA | Nama resmi partai (contoh: *Partai Golongan Karya*) |
| `party_short_name` | `VARCHAR(50)` | YA | Singkatan partai (contoh: *GOLKAR*) |
| `party_ballot_number` | `INT` | YA | Nomor urut resmi pemilu partai |
| `logo_icon_url` | `TEXT` | YA | URL lambang/logo resmi partai resolusi tinggi |
| `primary_color_hex` | `VARCHAR(7)` | YA | Kode warna identitas (misal: `#FFCC00` Kuning) |
| `dpd_city_name` | `VARCHAR(100)` | YA | Tingkat kepengurusan (contoh: *DPD II Kota Tangerang*) |
| `secretariat_address` | `TEXT` | YA | Alamat kantor fisik DPD partai |
| `lead_admin_phone` | `VARCHAR(15)` | YA | Nomor telepon admin resmi partai |
| `is_master_tenant` | `BOOLEAN` | YA | True jika memiliki akses multi-caleg dashboard |
| `created_at` | `TIMESTAMP` | YA | Waktu aktivasi |

---

## 3. TABEL TERKAIT ROLE PARTAI
1. `party_dapil_allocations` (Pengaturan batas kuota voucher per-caleg di dapil agar tidak bentrok).
2. `party_voter_heatmaps` (Peta agregat serapan suara konstituen se-kota).
