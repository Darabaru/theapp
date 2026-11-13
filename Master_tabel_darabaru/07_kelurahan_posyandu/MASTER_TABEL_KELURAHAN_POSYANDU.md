# 🏥 MASTER TABEL: ROLE FASILITAS PUBLIK (KELURAHAN, POSYANDU, & PUSKESMAS)
### *Direktori: `E:\darabaru\Master_tabel_darabaru\07_kelurahan_posyandu\`*

---

## 1. DEFINISI ROLE & HAK AKSES
* **Deskripsi:** Lembaga layanan kemasyarakatan di tingkat akar rumput (seperti Posyandu Mayanti, Puskesmas Pembantu, dan jajaran RT/RW).
* **Kewenangan Utama:**
  * Mengajukan program kesehatan dan gizi masyarakat (contoh: *Pemberian Makanan Tambahan / PMT Balita Stunting*).
  * Menetapkan daftar sasaran keluarga penerima nutrisi berdasarkan catatan buku timbang posyandu.
  * Memverifikasi data balita, ibu hamil, dan lansia tanpa campur tangan urusan politik praktis.
  * Mengintegrasikan voucher gizi (telur, susu, vitamin) yang ditebus di warung mitra atau pos penimbangan.

---

## 2. STRUKTUR MASTER TABEL: `public_service_hosts`

| Nama Kolom (*Field*) | Tipe Data | Wajib? | Keterangan & Aturan Bisnis |
|---|---|:---:|---|
| `host_id` | `UUID` (PK) | YA | Kunci unik unit fasilitas publik |
| `host_type` | `VARCHAR(30)` | YA | `POSYANDU`, `PUSKESMAS`, `KANTOR_KELURAHAN`, `FORUM_RW` |
| `unit_name` | `VARCHAR(150)` | YA | Nama unit (contoh: *Posyandu Melati RW 02*, *Puskesmas Cipondoh*) |
| `pic_leader_name` | `VARCHAR(150)` | YA | Nama ketua pengurus (contoh: *Mayanti - Ketua Posyandu*) |
| `phone_number` | `VARCHAR(15)` | YA | Nomor WhatsApp pengurus aktif |
| `address_location` | `TEXT` | YA | Lokasi balai warga / gedung posyandu |
| `kelurahan` | `VARCHAR(100)` | YA | Kelurahan (contoh: *Cipondoh Indah*) |
| `rw` | `VARCHAR(3)` | YA | Nomor RW binaan |
| `total_toddlers_registered`| `INT` | YA | Jumlah balita tercatat di buku posyandu |
| `total_stunting_cases` | `INT` | YA | Jumlah kasus balita rentan stunting dalam pantauan |
| `total_elderly_registered` | `INT` | YA | Jumlah lansia terdata di pos pembinaan terpadu |
| `created_at` | `TIMESTAMP` | YA | Waktu pendaftaran unit |

---

## 3. TABEL TERKAIT ROLE FASILITAS PUBLIK
1. `posyandu_toddler_growth_records` (Catatan pengukuran berat/tinggi badan balita).
2. `public_nutrition_voucher_programs` (Program voucher khusus pemulihan gizi stunting).
