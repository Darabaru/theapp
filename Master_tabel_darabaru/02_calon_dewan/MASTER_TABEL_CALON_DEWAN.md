# 🏛️ MASTER TABEL: ROLE CALON DEWAN (SPONSOR KAMPANYE)
### *Direktori: `E:\darabaru\Master_tabel_darabaru\02_calon_dewan\`*

---

## 1. DEFINISI ROLE & HAK AKSES
* **Deskripsi:** Kandidat legislatif yang menyediakan dana alokasi program voucher sembako/bantuan untuk konstituen di dapilnya.
* **Kewenangan Utama:**
  * Mengisi profil politik ala Instagram: avatar, bio, visi, foto kegiatan, stories 24 jam, dan highlights.
  * Membuat draf program voucher: menentukan kuota paket, jenis bantuan, pagu anggaran, dan wilayah sasaran.
  * Mengunggah materi feed foto 4:3 / video pendek dengan tombol voucher tertanam.
  * Mengakses dashboard analitik mobile: memantau sebaran NIK warga terjangkau, peta heatmap serapan per-RW/TPS, dan realisasi anggaran.
  * Membaca rekap masukan dan aspirasi riil konstituen per-kelurahan.
  * Melihat dinding testimoni foto dan skor rating kepuasan warga.

---

## 2. STRUKTUR MASTER TABEL: `users_calon_dewan`

| Nama Kolom (*Field*) | Tipe Data | Wajib? | Keterangan & Aturan Bisnis |
|---|---|:---:|---|
| `dewan_id` | `UUID` (PK) | YA | Kunci unik calon dewan |
| `phone_number` | `VARCHAR(15)` | YA | Nomor WhatsApp login dashboard dewan (Unique) |
| `full_name_with_title` | `VARCHAR(150)` | YA | Nama lengkap beserta gelar (contoh: *Andi Pratama, S.E.*) |
| `popular_name` | `VARCHAR(100)` | YA | Nama sapaan kampanye di spanduk |
| `political_party_id` | `UUID` (FK) | YA | Relasi ke Master Partai Verified |
| `electoral_level` | `VARCHAR(20)` | YA | `DPRD_KOTA`, `DPRD_PROVINSI`, `DPR_RI` |
| `plain_level_title` | `VARCHAR(100)` | YA | Bahasa rakyat: *"Dewan Urusan Kota Kita"* |
| `dapil_name` | `VARCHAR(150)` | YA | Nama Dapil (contoh: *Dapil 3 Kota Tangerang*) |
| `dapil_covered_districts`| `TEXT` | YA | Daftar kecamatan: *"Kec. Cipondoh & Kec. Pinang"* |
| `dapil_covered_villages` | `JSONB` | YA | Array seluruh nama kelurahan yang dicakup dapil |
| `ballot_number` | `INT` | YA | Nomor urut calon di kertas suara |
| `commission_focus` | `VARCHAR(100)` | YA | Bahasa rakyat: *"Komisi IV: Beras & Posyandu"* |
| `what_can_help_desc` | `TEXT` | YA | Penjelasan 1 kalimat apa yang bisa dibantu untuk warga |
| `avatar_url` | `TEXT` | YA | Foto profil close-up resmi |
| `cover_banner_url` | `TEXT` | TIDAK | Foto banner sampul profil |
| `bio_summary` | `VARCHAR(255)` | YA | Bio singkat profil (maks. 250 karakter) |
| `external_link_url` | `TEXT` | TIDAK | Tautan ke website / WhatsApp aspirasi resmi |
| `office_address_public` | `TEXT` | TIDAK | Alamat kantor aspirasi fisik / posko pemenangan |
| `total_quota_purchased` | `INT` | YA | Akumulasi kuota voucher yang dibeli (Default: 0) |
| `total_quota_redeemed` | `INT` | YA | Akumulasi paket yang sudah diterima warga |
| `total_unique_voters` | `INT` | YA | Jumlah kepala keluarga unik yang terjangkau |
| `service_rating_score` | `DECIMAL(3, 2)`| YA | Rata-rata kepuasan testimoni warga (Default: 5.00) |
| `is_verified_candidate` | `BOOLEAN` | YA | Verifikasi kredensial partai/KPU (Default: False) |
| `is_active` | `BOOLEAN` | YA | Status akun aktif (Default: True) |
| `created_at` | `TIMESTAMP` | YA | Waktu registrasi |

---

## 3. TABEL TERKAIT ROLE CALON DEWAN
1. `voucher_programs` (Program kampanye bantuan yang didanai).
2. `civic_posts` (Postingan feed kegiatan yang menyematkan tombol klaim voucher).
3. `civic_stories` (Video pendek 9:16 berdurasi 24 jam).
4. `civic_highlights` (Koleksi sorotan arsip program di profil dewan).
5. `civic_aspirations` (Rekap aspirasi dan evaluasi warga dari Civic Toll Gate).
6. `fulfillment_testimonials` (Galeri foto serah terima dari penerima manfaat).
