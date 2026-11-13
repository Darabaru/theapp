# TRD — Technical Requirements Documentation

**Versi:** 0.3, 8 November 2026  
**Arsitektur & Tech Stack:** Python (FastAPI / ReportLab / python-docx / openpyxl), Next.js / React PWA, PostgreSQL 16 (Multi-tenant schema with RLS), Redis queue, Local Print Station (CUPS/Windows Spooler), ESP32 LoRa 915MHz Mesh Gateway.

---

## 1. Arsitektur Usulan & Topologi Sistem

```mermaid
flowchart TD
  subgraph Lapangan_Komunitas["Lapangan & Komunitas (Blok D Cipondoh Indah)"]
    W[Warga Mobile PWA / WhatsApp]
    K[Kader Lapangan Mobile PWA]
    PS[DaraBaru Print Station Hub (PC + Printer)]
    LORA_NODE[ESP32 LoRa Lifeline Node]
  end

  subgraph Gateway_Dan_Jaringan["Jaringan & API Gateway"]
    INGRESS[Cloudflare / Nginx Reverse Proxy]
    LORA_GW[DaraBaru Solar LoRa Gateway]
  end

  subgraph DaraBaru_Core_Engine["DaraBaru Core Services"]
    API[FastAPI Modular Monolith]
    AUTH[OAuth2 / JWT / RBAC Engine]
    FE[DaraBaru FormEngine (PDF/DOCX/XLSX)]
    VOUCH[Closed-Loop E-Voucher Engine]
    DEWAN[Dewan Pokir & Electoral Analytics]
    EMERGENCY[Emergency Dispatch & Telephony]
  end

  subgraph Persistence_Storage["Persistence & Audit Storage"]
    DB[(PostgreSQL 16 Multi-Tenant)]
    OBJ[MinIO / S3 Private Storage]
    REDIS[(Redis 7 Cache & Task Queue)]
  end

  subgraph Stakeholders_Institusi["Konsol Pimpinan & Stakeholder"]
    KELURAHAN[Dashboard Kasi Kemas & Sekkel]
    DEWAN_PORTAL[Dashboard Calon Dewan (DPR/DPRD)]
  end

  W -->|HTTPS / PWA| INGRESS
  K -->|Input Survei / Unduh Form| INGRESS
  K -->|Cetak Dokumen Fisik| PS
  PS -->|Fetch Watermarked PDF| INGRESS
  LORA_NODE -.->|Radio 915 MHz Mesh| LORA_GW
  LORA_GW -->|2G Fallback / MQTT| API

  INGRESS --> API
  API --> AUTH
  API --> FE
  API --> VOUCH
  API --> DEWAN
  API --> EMERGENCY

  API --> DB
  API --> OBJ
  API --> REDIS

  KELURAHAN -->|Review & Validasi| INGRESS
  DEWAN_PORTAL -->|Injeksi Pokir & Monitoring| INGRESS
```

Satu arsitektur terintegrasi namun terpartisi logis: memisahkan tenant LPM Cipondoh Indah (komunitas/non-partisan) dari tenant Calon Dewan/Golkar (elektoral). Data diikat dengan `tenant_id` dan batasan Dapil yang ketat.

---

## 2. Lingkungan, Data, dan Multi-Tenancy

- **Database:** PostgreSQL 16 sebagai Single Source of Truth transaksi, didukung Row Level Security (RLS) pada tabel warga dan bantuan.
- **Tenant Isolation:** Setiap tabel operasional menyertakan `tenant_id`. Record wilayah mencakup hierarki: `provinsi_id`, `kota_id`, `kecamatan_id`, `kelurahan_id`, `rw_id`, `rt_id`.
- **Atribusi Dewan:** Setiap penyaluran bantuan pokir/aspirasi memiliki relasi immutable ke `dewan_id`, mengunci cohort penerima (*locked cohort*) sehingga histori bantuan tidak bisa diklaim oleh politisi lain di sistem yang sama.
- **Stempel Waktu:** Seluruh audit log menggunakan `timestamptz` UTC dan dikonversi ke `Asia/Jakarta` (WIB) pada saat rendering dokumen.

---

## 3. Identitas dan Hak Akses (RBAC Matrix)

| Peran (Role) | Hak Akses Utama | Validasi Keamanan |
|---|---|---|
| `WARGA_CONSUMER` | Akses voucher, permohonan bantuan, profil keluarga, tombol SOS | Nomor WhatsApp / OTP SMS |
| `KADER_LAPANGAN` | Input 12 instrumen survei, akses print station gratis, lihat daftar warga binaan | NIK terverifikasi + SK Lurah/RW |
| `KASI_KEMAS_KELURAHAN` | Validasi draf survei, tanda tangan rekapitulasi, ekspor master Excel | Akun resmi ASN + MFA TOTP |
| `CALON_DEWAN_DPR_RI` | Alokasi anggaran aspirasi nasional, pantau heatmap Dapil Banten III | Akun tenant legislatif + Audit Log |
| `CALON_DEWAN_DPRD_PROV`| Alokasi Pokir Banten, monitor SPM SMA/SMK dan beasiswa | Akun tenant legislatif |
| `CALON_DEWAN_DPRD_KOTA`| Alokasi Pokir Cipondoh-Pinang (Bedah Rumah, Paving, Drainase) | Akun tenant legislatif |
| `OPERATOR_HUB` | Kelola antrean printer, stok kertas, status baterai LoRa solar | Local network token |

---

## 4. Spesifikasi DaraBaru FormEngine & Stasiun Cetak

FormEngine bertanggung jawab merender formulir resmi secara dinamis dalam format **PDF**, **DOCX**, dan **Excel**:

### 4.1. Mesin Rendering PDF (ReportLab Custom FormCanvas)
- **Engine:** Python `reportlab.platypus` dengan `canvas.Canvas` dua langkah (*two-pass page state calculation*).
- **Watermark Sentral Wajib:**
  - Font: `Helvetica-Bold`, ukuran 68 pt.
  - Warna: Hex `#CBD5E1`, Opacity (Alpha): `0.18`.
  - Transformasi: Ditranslasikan ke titik tengah halaman `(width/2, height/2)` dan dirotasi 45 derajat berlawanan jarum jam (`rotate(45)`).
  - Teks: `"DARABARU"`.
- **Running Footer Wajib:**
  - Garis pemisah: Y = 32 pt, tebal 0.5 pt, warna `#CBD5E1`.
  - Badge Kiri: `Diolah oleh DaraBaru` (Font `Helvetica-Bold` 7.5 pt, warna Teal `#0D9488`).
  - Subteks: `| Platform Ekosistem Warga & Kader Digital • FormEngine Kelurahan Cipondoh Indah` (Font `Helvetica-Oblique` 7 pt, warna `#64748B`).
  - Penomoran Kanan: `Hal X dari Y` (Font `Helvetica` 7 pt, rata kanan).

### 4.2. Mesin DOCX (python-docx)
- Template resmi menggunakan header kop instansi Kelurahan Cipondoh Indah, tabel dengan garis tipis `#CBD5E1`, dan injeksi teks footer permanen di setiap section dokumen.

### 4.3. Mesin Master Excel (openpyxl)
- Menghasilkan buku rekapitulasi multi-sheet (`DTKS_Bansos`, `SPM_Pendidikan`, `STBM_Sanitasi`, `ILP_Kunjungan`) dilengkapi styling kop biru tua `#1E3A8A`, auto-fit kolom, dan formula otomatis `=SUM(E5:E50)` untuk rekapitulasi langsung Kasie Kemas.

### 4.4. Stasiun Cetak Lokal DaraBaru Hub
- PC mini bertenaga hemat / Raspberry Pi yang terhubung ke printer laserjet/inkjet dan router WiFi Hub.
- Kader cukup menempelkan kartu NFC / memasukkan 4-digit kode cetak dari aplikasi mobile untuk memicu print job tanpa membebankan biaya kertas dan tinta kepada kader.

---

## 5. Mesin Kupon Digital Tertutup (Closed-Loop E-Voucher)

- **Mekanisme Penebusan:**
  1. Dana Pokir Dewan dikonversi menjadi pool voucher digital terenkripsi dengan limit nominal tertentu (e.g. Rp 100.000).
  2. Warga menerima QR Code dinamis berbasis waktu (TOTP QR) di aplikasi smartphone atau kupon fisik bertanda tangan digital yang dicetak di Hub bagi lansia.
  3. Pemilik Warung Kelontong RW memindai QR code via aplikasi warung DaraBaru.
  4. Saldo kas langsung bertambah ke buku kas warung, dan notifikasi konfirmasi terkirim ke Dewan: *"Paket Sembako Diterima oleh Ibu Siti (RT 02/06 Cipondoh Indah)"*.

---

## 6. Modul Ketahanan Sipil & Komunikasi Darurat (LoRa Mesh)

- **Frekuensi:** 915 MHz (standar ISM Indonesia).
- **Modulasi LoRa:** Spreading Factor SF10, Bandwidth 125 kHz, Coding Rate 4/5.
- **Node Darurat:** ESP32 + SX1262 ditempatkan di DaraBaru Hub dengan baterai backup LiFePO4 dan panel surya 20W.
- **Enkripsi:** AES-128 untuk payload data darurat warga.
- **Fungsi Utama:** Meneruskan sinyal bahaya dan pesan medis ke gateway aktif saat koneksi seluler 4G/Indihome terputus.

---

## 7. Keamanan, Integritas Data, dan Kepatuhan

- **Data Protection:** Enkripsi at-rest menggunakan AES-256 pada database, enkripsi in-transit TLS 1.3.
- **Sanitasi NIK:** NIK 16-digit disimpan dalam kolom terenkripsi; tampilan pada dashboard publik dan relawan disamarkan (misal `367104******0002`).
- **Audit Trail:** Segala aktivitas cetak formulir, modifikasi status kemiskinan, dan penebusan voucher dicatat dalam tabel `audit_logs` yang append-only.
- **Interoperabilitas Pemerintah:** Menyediakan endpoint ekspor JSON/CSV dengan skema kolom yang persis mencerminkan format impor SIPD Kemendagri, SIKS-NG Kemensos, dan ASIK Kemenkes.
