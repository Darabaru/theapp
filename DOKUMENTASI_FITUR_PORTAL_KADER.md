# PANDUAN LENGKAP & SPESIFIKASI FITUR PORTAL KADER DARABARU
**Portal Kader Lapangan: [kader.darabaru.online](https://kader.darabaru.online)**  
*Sistem Operasi Lapangan Kader Posyandu, Verifikasi Warga Tatap Muka, dan Tata Kelola SPJ Bulanan Terpadu*

---

## DAFTAR ISI
1. [Arsitektur Global 4 Halaman Portal Kader](#1-arsitektur-global-4-halaman-portal-kader)
2. [Halaman 1: Kunjungan Saya (`/kader`)](#2-halaman-1-kunjungan-saya-kader)
3. [Halaman 2: Formulir Kader & Layanan Lapangan (`/kader/formulir`)](#3-halaman-2-formulir-kader--layanan-lapangan-kaderformulir)
4. [Halaman 3: Tata Kelola Posyandu & Laporan SPJ (`/kader/posyandu`)](#4-halaman-3-tata-kelola-posyandu--laporan-spj-kaderposyandu)
5. [Halaman 4: Profil Akun & Keamanan (`/akun`)](#5-halaman-4-profil-akun--keamanan-akun)
6. [Pipeline Data E2E & Integrasi Eksternal](#6-pipeline-data-e2e--integrasi-eksternal)

---

## 1. Arsitektur Global 4 Halaman Portal Kader

Portal Kader didesain khusus secara mobile-first mengikuti standar Apple Human Interface Guidelines (HIG) untuk memudahkan kader lapangan bergerak cepat di permukiman RW/RT tanpa ribet membawa tumpukan map kertas atau berkas fisik.

Navigasi utama berada di bilah bawah (bottom bar) dan bilah samping (desktop sidebar):
* 📋 **Kunjungan** (`/kader`): Kokpit operasional verifikasi tatap muka & penugasan lapangan.
* 📝 **Formulir** (`/kader/formulir`): Pusat input instrumen pelayanan siklus hidup & aduan SPM warga.
* 🏛️ **Posyandu & SPJ** (`/kader/posyandu`): Tata kelola posyandu, rekening operasional BJB, dan pencairan SPJ.
* 🔑 **Akun** (`/akun`): Profil WhatsApp-style kader, nomor koordinasi, dan keamanan sandi/MFA.

---

## 2. Halaman 1: Kunjungan Saya (`/kader`)

### Tujuan Halaman
Sebagai komando harian kader lapangan saat mendampingi warga door-to-door maupun di hari pelaksanaan Posyandu.

### Komponen & Fitur Lengkap:

#### A. Kartu Referral & Bagikan Tautan Warga
* **Kode Unik Kader**: Menampilkan kode referral (misal: `RUSSELL77`).
* **Tombol Salin Kode**: 1-sentuh untuk menyalin kode referral ke clipboard.
* **Tombol Bagikan ke WhatsApp Warga**: Membuka WhatsApp dengan pesan ajakan resmi pendaftaran warga baru binaan.
* **Metrik Ringkas**:
  * Total Warga Referral terdaftar
  * Total Tugas Kunjungan
  * Total Selesai Terverifikasi

#### B. Quick Scanner QR Akun Warga
* **Tombol Buka Kamera Pemindai**: Mengaktifkan kamera ponsel (belakang) untuk memindai barcode QR digital yang tertera di HP warga (`/warga/keluarga`).
* **Input Manual Cadangan**: Mendukung tempel tautan atau UUID jika kamera warga bermasalah.
* **Auto-Resolution Verifikasi Fisik**:
  * Menampilkan nama warga, NIK, alamat domisili, dan nomor HP secara otomatis.
  * Opsi ambil foto bukti lapangan (wajah bersama kader/surat tugas) yang otomatis terkompresi.
  * Tombol **"Konfirmasi Identitas Fisik"** langsung mengubah status akun warga di database menjadi `verified` secara instan.
  * Tombol **"Minta Perbaikan Warga"** jika alamat atau data identitas tidak sesuai.

#### C. Daftar Tugas Kunjungan Lapangan
* Menampilkan daftar warga yang ditugaskan ke kader bersangkutan.
* Tag status: `Ditugaskan` (biru) vs `Selesai` (hijau).
* Tombol **"Isi Formulir untuk Warga Ini"** yang langsung mem-prefill ID tugas dan identitas warga ke formulir terkait.

---

## 3. Halaman 2: Formulir Kader & Layanan Lapangan (`/kader/formulir`)

### Tujuan Halaman
Pusat instrumen pencatatan resmi lintas dinas dan siklus hidup (Integrasi Layanan Primer / ILP) tanpa pencatatan kertas dobel.

### Komponen & Fitur Lengkap:

#### A. Banner Akses Cepat SPJ & Tata Kelola
* Disematkan di bagian teratas layar:
  * Tombol **`[🖨️ Request Print / SPJ]`**: Shortcut langsung ke tab pencairan SPJ bulanan.
  * Tombol **`[🏛️ Kelola Posyandu (Ketua)]`**: Shortcut langsung ke pengaturan posyandu dan pengurus kader.

#### B. Pencarian Cepat & Filter Chip Kategori
* Kolom pencarian dinamis (real-time filter nama form, instansi, atau deskripsi).
* Kategori filter cepat:
  * **Semua Formulir**
  * **Aduan SPM & Warga**: Bantuan kursi roda, rujukan faskes darurat, saluran mampet.
  * **ILP / Posyandu**: Pemeriksaan siklus hidup menyeluruh (balita, usia produktif, lansia).
  * **STBM Sanitasi**: Pemeriksaan 5 pilar sanitasi total berbasis masyarakat (jamban, air bersih).
  * **Stunting TPK**: Pemantauan panjang badan, berat badan, lingkar kepala, dan KMS balita.
  * **Bansos DTKS**: Verifikasi faktual kondisi kelayakan ekonomi warga pra-sejahtera.
  * **Bedah Rumah RTLH**: Evaluasi atap, lantai, dan dinding rumah tidak layak huni.

#### C. Pengisian Formulir & Bukti Lapangan Anti-Bocor
* Setiap formulir dilengkapi:
  * Auto-fill identitas warga dari scan barcode QR.
  * Input parameter medis / teknis lapangan yang tervalidasi.
  * **Unggah Bukti Lapangan**: Auto-compress foto lapangan di bawah 800 KB dan auto-crop.
  * **Geotagging Presisi**: Pengambilan koordinat GPS otomatis (Latitude & Longitude) beserta akurasi radius.
  * **Pengiriman Langsung ke Database & Webhook Cetak**: Otomatis tersinkronisasi ke basis data DaraBaru dan antrean cetak arsip.

#### D. Riwayat Laporan Kader Terkini
* Menampilkan 20 laporan terakhir yang telah dikirimkan kader.
* Dilengkapi thumbnail bukti foto lapangan (klik untuk memperbesar) dan badge koordinat geotag GPS.

---

## 4. Halaman 3: Tata Kelola Posyandu & Laporan SPJ (`/kader/posyandu`)

### Tujuan Halaman
Instrumen bagi Ketua Posyandu dan Pengurus untuk mengelola kelembagaan posyandu, data kader, dan pencairan Surat Pertanggungjawaban (SPJ) operasional.

### Komponen & Fitur Lengkap:

#### A. Tab 1: Laporan SPJ & Cetak (Executive Summary Hero)
* **Tampilan Bersih di Layar**: Pratinjau kertas mentah Times New Roman disembunyikan dari aplikasi mobile agar tidak berantakan, digantikan oleh Kartu Eksekutif Apple HIG:
  * **Status Posyandu**: Badge `● Siap Cetak & Dicairkan`.
  * **Data Rekening Kas**: Bank BJB - `0113705468101` a.n **POSYANDU KASIH IBU RW 07**.
  * **Bento Card 1 (Balita ILP)**: Capaian kehadiran `52 / 54 Balita` (96% hadir & ditimbang).
  * **Bento Card 2 (Bumil & Lansia)**: Capaian kehadiran `50 / 52 Jiwa` (100% bumil, 95% lansia).
  * **Bento Card 3 (Realisasi Anggaran SPJ)**: Total `Rp 1.900.000` (Transport 5 kader, bahan PMT telur/biskuit, ATK & KMS).
* **Tombol `[🖨️ Cetak SPJ Resmi (PDF)]`**:
  * Mengaktifkan stylesheet `@media print` presisi standar kertas A4.
  * Otomatis menghasilkan Kop Resmi Pemerintah Kota Tangerang, Kelurahan Cipondoh Indah, Tabel Rekapitulasi Sasaran ILP, Tabel Penyaluran PMT, Tabel Anggaran Pengeluaran, dan Lembar Tanda Tangan (Ketua RW 07 & Ketua Posyandu).
* **Tombol `[☁️ Kirim ke Arsip Google Drive]`**:
  * Mengirim dokumen PDF SPJ terkompilasi ke Webhook Google Apps Script (`https://script.google.com/macros/s/.../exec`).
  * File otomatis tersimpan di folder Google Drive **`02_ARSIP_POSYANDU_PERMANEN`** dan folder antrean cetak posko **`01_SIAP_CETAK_HARI_INI`**.

#### B. Tab 2: Kelola Posyandu (Pengaturan Ketua Posyandu)
Dibagi menjadi 4 sub-kartu yang rapi dan terisolasi:
1. **Profil & Lokasi Posyandu**: Nama posyandu, jadwal operasional (misal: "Setiap Selasa Minggu Kedua"), nomor RW/RT, dan alamat balai warga.
2. **Rekening Bank BJB Operasional**: Nama bank, nomor rekening, dan nama pemilik kas posyandu untuk pencairan dana insentif & PMT.
3. **Target Sasaran Siklus Hidup**: Jumlah target balita (0-59 bln), target ibu hamil, dan target lansia dalam 1 RW binaan.
4. **Kontak Ketua Posyandu**: Nama ketua posyandu, nomor WhatsApp aktif, dan email resmi.
* Tombol **"Simpan Pengaturan Posyandu"** untuk memperbarui master data di Supabase.

#### C. Tab 3: Anggota Kader (Roster Pengurus)
* Menampilkan daftar seluruh kader binaan di posyandu tersebut.
* Avatar inisial, nama lengkap, nomor WhatsApp, email, dan nomor SK pengangkatan.
* Badge peran terstandarisasi: `Ketua`, `Sekretaris`, `Bendahara`, dan `Kader Posyandu`.
* Tombol **`[💬 Chat WhatsApp]`**: 1-klik membuka percakapan WhatsApp koordinasi ke kader terkait.
* Tombol **`[✏️ Edit]`**: Membuka modal edit peran, nomor SK, dan nomor kontak kader.
* Tombol **`[🗑️ Hapus]`**: Menghapus kader dari roster posyandu (dilindungi konfirmasi).
* Tombol **`[+ Tambah Kader]`**: Mendaftarkan kader baru secara langsung ke unit posyandu.

---

## 5. Halaman 4: Profil Akun & Keamanan (`/akun`)

### Tujuan Halaman
Pengaturan profil personal kader, identitas koordinasi publik, serta keamanan kredensial akun.

### Komponen & Fitur Lengkap:

#### A. Avatar & Foto WhatsApp-Style
* Lingkaran avatar 104px dengan indikator kamera.
* Tombol sumber: **Kamera** (langsung foto diri) atau **Galeri**.
* **Fitur Cerdas Unggahan**:
  * **Auto-Crop 1:1**: Memotong foto persegi simetris dari titik tengah tanpa distorsi rasio.
  * **Progressive Compression < 800 KB**: Otomatis memperkecil resolusi dan kualitas gambar sehingga hemat kuota data kader dan tidak memberatkan server.

#### B. Data Personal & Status Koordinasi
* **Nama Lengkap**: Nama resmi kader yang akan tercantum pada setiap lembar laporan dan SPJ.
* **Nomor Telepon / WhatsApp**: Nomor aktif koordinasi warga dan puskesmas, dilengkapi tombol uji **`[💬 Chat WhatsApp]`**.
* **Status WhatsApp & Presets**: Status ketersediaan kader yang dapat dipilih cepat (misal: "Kader Posyandu Aktif", "Pendamping Balita & Ibu Hamil", "Siap melayani warga di Posyandu").
* **Wilayah Tugas Resmi**: Menampilkan badge terverifikasi dan unit Posyandu tempat kader bertugas (Kelurahan Cipondoh Indah).

#### C. Keamanan Akun & Akses
* **Ubah Kata Sandi**: Pembaruan kata sandi akun kader secara aman.
* **Verifikasi Dua Langkah (MFA TOTP)**: Aktivasi Google Authenticator / Authy untuk mencegah pembajakan akun kader lapangan.

---

## 6. Pipeline Data E2E & Integrasi Eksternal

```mermaid
flowchart TD
    subgraph Warga ["Sisi Warga (warga.darabaru.online)"]
        W1[Daftar Akun & Isi KK/Anggota] --> W2[Buka QR Digital Posyandu]
    end

    subgraph Kader ["Sisi Kader Lapangan (kader.darabaru.online)"]
        K1[Kunjungan: Pindai QR Warga] --> K2[Identitas Terverifikasi Fisik]
        K2 --> K3[Formulir: Catat ILP / Timbang / PMT]
        K3 --> K4[Unggah Bukti Foto & Geotag GPS]
    end

    subgraph Backend ["Database & Logika Master (Supabase)"]
        DB1[(Master: households & members)]
        DB2[(Master: posyandu_units & kader)]
        DB3[(Logs: posyandu_attendance_logs)]
        DB4[(Submissions: kader_form_submissions)]
        
        K2 --> DB1
        K2 --> DB3
        K4 --> DB4
    end

    subgraph Output ["Sisi SPJ & Ekspor Resmi"]
        O1[Ketua: Dashboard Kelola Posyandu & Rekening BJB]
        O2[Rekapitulasi SPJ Bulanan Otomatis]
        O3[Tombol Cetak PDF Kop A4 Resmi Pemkot]
        O4[Webhook Google Apps Script]
        O5[(Google Drive: 02_ARSIP_POSYANDU_PERMANEN)]
        O6[(Google Drive: 01_SIAP_CETAK_HARI_INI)]
        
        DB3 & DB4 --> O2
        O1 --> O2
        O2 --> O3
        O2 --> O4
        O4 --> O5 & O6
    end
```

### Standar Teknis & Batasan:
1. **Standar Foto**: Semua foto diwajibkan melewati kompresi canvas di browser sebelum diunggah (target < 800 KB, rasio 1:1 untuk avatar profil).
2. **Kerahasiaan NIK**: NIK tidak disimpan mentah sebagai gambar KTP, melainkan diverifikasi tatap muka demi mematuhi UU PDP.
3. **Penyimpanan Permanen SPJ**: Dokumen SPJ resmi disimpan terpusat di Google Drive Posko permanen untuk menjamin transparansi pencairan anggaran operasional posyandu.
