# DBD — Design Brief Documentation

**Versi:** 0.3, 8 November 2026  
**Cakupan Desain:** Desain Sistem UI/UX Mobile Kader, Terminal Eksekutif Kelurahan, Portal Legislatif Dewan, Desain Cetak Fisik Form Terstandar (Watermark & Branding Rules), dan Antarmuka Tombol SOS Lansia.

---

## 1. Janji Pengalaman & Prinsip Desain

1. **Akar Rumput yang Membumi (*Zero Friction for Cadres*):** Ibu-ibu kader posyandu dan warga lansia dapat menggunakan antarmuka mobile tanpa pelatihan rumit. Huruf besar, kontras tinggi, dan tombol sentuh lega.
2. **Otoritas Birokrasi yang Kredibel (*Official Government Grade*):** Seluruh formulir yang dihasilkan sistem tampak seperti format resmi kementerian dan pemkot, rapi, terukur, dan berwibawa di hadapan Lurah dan Camat.
3. **Branding Protektif & Elegan (*Diolah oleh DaraBaru*):** Setiap dokumen fisik maupun digital menyandang watermark transparan dan running footer khusus, mengamankan hak kekayaan intelektual platform di ranah publik.
4. **Resiliensi Visual & Mode Gelap Darurat:** Antarmuka darurat SOS Lansia dan komunikasi LoRa memiliki visibilitas maksimal dalam kondisi mati lampu total.

---

## 2. Palet Warna & Tipografi Resmi

### 2.1. Color Palette (DaraBaru Design System)
- **Primary Brand Teal:** `#0D9488` (Teal 600) — Melambangkan harapan, kesehatan masyarakat, dan identitas DaraBaru.
- **Government Authority Navy:** `#1E3A8A` (Blue 900) — Digunakan untuk kop instansi, header tabel, dan dashboard kelurahan.
- **Electoral Gold / Yellow Accent:** `#EAB308` (Yellow 500) — Aksen program kemitraan dewan / Fraksi Golkar.
- **Emergency Crimson:** `#DC2626` (Red 600) — Tombol SOS Lansia dan penanda bahaya.
- **Document Text Slate:** `#0F172A` (Slate 900) dan `#334155` (Slate 700) — Kontras teks maksimal.
- **Watermark Subtle Grey:** `#CBD5E1` (Slate 300, Alpha 0.18) — Watermark transparan anti-silau saat fotokopi.

### 2.2. Tipografi
- **Digital Display:** *Inter* / *Plus Jakarta Sans* (Sistem UI, Dashboard, PWA).
- **Official Print / PDF:** *Helvetica-Bold* (Kop & Judul), *Helvetica* (Isi Tabel), *Helvetica-Oblique* (Catatan Kaki).

---

## 3. Spesifikasi Desain Formulir Fisik (DaraBaru FormEngine Print Template)

Setiap lembar formulir fisik yang dicetak di DaraBaru Hub atau kantor kelurahan wajib mengikuti spesifikasi visual berikut:

```
+-------------------------------------------------------------------------+
|                  PEMERINTAH KOTA TANGERANG                              |
|                    KECAMATAN CIPONDOH                                   |
|                KELURAHAN CIPONDOH INDAH                                 |
|      Sekretariat: Jl. KH. Hasyim Ashari No. 1, Cipondoh Indah           |
|-------------------------------------------------------------------------|
|                                                                         |
|                       FORMULIR RESMI KADER                              |
|                                                                         |
|   +-----------------------------------------------------------------+   |
|   | No | NIK Kepala Keluarga | Nama KRT | Alamat RW | Skor Status   |   |
|   |----+---------------------+----------+-----------+---------------|   |
|   | 01 | 3671041205800001    | Ahmad    | RW 06     | Prioritas 1   |   |
|   |    |                     |          |           |               |   |
|   |                 / / / / / / / / / / / / / /                     |   |
|   |               / /   DARABARU   / / /                            |   |
|   |             / / (Watermark 68pt) / /                            |   |
|   |           / / / / / / / / / / / / / /                           |   |
|   |                                                                 |   |
|   +-----------------------------------------------------------------+   |
|                                                                         |
|   Mengetahui,                           Tangerang, 8 November 2026      |
|   Ketua RW 06                           Kader Verifikator Lapangan      |
|                                                                         |
|   ( ........................... )       ( ........................... ) |
|-------------------------------------------------------------------------|
| [DARABARU] Diolah oleh DaraBaru | FormEngine Cipondoh Indah     Hal 1/2 |
+-------------------------------------------------------------------------+
```

### 3.1. Rincian Elemen Watermark & Footer
1. **Watermark Diagonal:**
   - Teks: `"DARABARU"`
   - Posisi: Titik tengah tepat halaman A4 `(X: 297, Y: 420 pt)`.
   - Rotasi: 45 derajat berlawanan jarum jam.
   - Ukuran: 68 pt Bold, warna `#CBD5E1` dengan tingkat transparansi 18% (tidak menghalangi keterbacaan teks saat discan/difotokopi).
2. **Garis Pemisah Bawah (Separator Line):**
   - Garis horizontal tipis (0.5 pt) membentang dari margin kiri (40 pt) ke margin kanan (555 pt) pada elevasi Y = 32 pt.
3. **Running Footer Kiri:**
   - Badge Bold: `Diolah oleh DaraBaru` warna Teal `#0D9488` ukuran 7.5 pt.
   - Keterangan Sistem: `| Platform Ekosistem Warga & Kader Digital • FormEngine Kelurahan Cipondoh Indah` warna abu-abu `#64748B` ukuran 7 pt Oblique.
4. **Running Footer Kanan:**
   - Nomor Halaman Dinamis: `Hal X dari Y` warna abu-abu `#64748B` ukuran 7 pt rata kanan.

---

## 4. Antarmuka Pengguna (User Interface Screens)

### 4.1. Konsol Mobile Kader Lapangan (PWA)
- **Tampilan Utama:** Kartu nama kader dengan badge penugasan (contoh: *Ibu Siti — Kader SPM RW 06*).
- **Tombol Cepat:** 4 tombol instrumen utama (Bansos DTKS, SPM Pendidikan, STBM Sanitasi, Posyandu ILP).
- **Indikator Mode Offline:** Bar hijau/oranye di atas layar (*"Mode Offline Aktif — 5 Draf Tersimpan di Memori"*).
- **Tombol Kirim ke Print Hub:** Satu ketukan untuk mengirim draf ke antrean printer di DaraBaru Hub.

### 4.2. Terminal Eksekutif Kelurahan (Kasie Kemas & Sekkel)
- **Rangkuman Wilayah:** Baris KPI real-time (Keluarga DTKS, Balita Risiko Stunting, Ijazah Tertahan, Titik Got Banjir).
- **Tabel Verifikasi:** Daftar berkas yang masuk dari kader, filter per-RW, status tanda tangan basah.
- **Tombol Ekspor:**
  - `[Unduh Master Excel Rekapitulasi (.xlsx)]`
  - `[Unduh Bundel PDF Siap Tanda Tangan Lurah (.pdf)]`

### 4.3. Portal Legislatif Dewan (DPR RI & DPRD)
- **Heatmap Elektoral:** Peta interaktif Kelurahan Cipondoh Indah dengan gradasi warna kepadatan penerima bantuan pokir.
- **Manajemen Pagu Aspirasi:** Form input kuota sembako, kuota beasiswa, dan kuota RTLH.
- **Konstituen Terkunci (*Locked Cohort*):** Daftar keluarga yang menerima voucher atas nama dewan bersangkutan, lengkap dengan foto penyerahan dan histori penebusan.

### 4.4. Tombol Darurat "SOS Lansia"
- Tombol bulat besar merah menyala berdiameter 120px di tengah layar dengan tulisan *"TAHAN 2 DETIK UNTUK BANTUAN"*.
- Animasi pulsasi melingkar saat disentuh untuk mencegah pemicuan tidak sengaja.
- Layar konfirmasi otomatis menampilkan hitungan mundur 3 detik sebelum sinyal GPS dan riwayat penyakit disiarkan ke WhatsApp RT/RW dan ambulans.
