# 🛡️ PANDUAN ONBOARDING, LEGALITAS HUKUM DATA, & KEEP-THE-HYPE ENGINE
### *Protokol Verifikasi Berjenjang (DaraBaru -> Kader -> Warga), Kepatuhan UU PDP No. 27/2022, & Desain 3 Dashboard Utama*

**Status Dokumen:** PANDUAN IMPLEMENTASI OPERASIONAL RESMI  
**Wilayah Pilot:** Blok D, RW 06, Kelurahan Cipondoh Indah, Kota Tangerang  
**Penanggung Jawab:** Russell (Arsitek Sistem & Sekretaris PL Golkar Cipondoh Indah)

---

## 1. APAKAH MEMINTA NIK, KK, & FOTO RUMAH WARGA MELANGGAR HUKUM?

**Jawaban Hukum Tegas:** **TIDAK MELANGGAR HUKUM, SANGAT SAH DAN DIJAMIN OLEH UNDANG-UNDANG.**

Sesuai **UU No. 27 Tahun 2022 tentang Pelindungan Data Pribadi (UU PDP)**, pemrosesan data pribadi spesifik (NIK, Kartu Keluarga, dan kondisi sosial ekonomi) adalah **100% LEGAL** jika memenuhi salah satu dasar pemrosesan berikut:
1. **Persetujuan yang Sah & Eksplisit (*Explicit Consent* - Pasal 20 ayat 2 huruf a):**
   Warga secara sadar menyetujui data digunakan untuk pemutakhiran data bansos dan penyaluran bantuan sembako.
2. **Pemenuhan Kewajiban Hukum (*Legal Obligation* - Pasal 20 ayat 2 huruf b):**
   Penyaluran bantuan sosial pemerintah (Kemensos, Dinkes, Pemda) wajib berbasis *By Name By Address* (BNBA) dan NIK valid untuk mencegah korupsi dan duplikasi bantuan ganda.

### Syarat Wajib Hukum di Antarmuka DaraBaru (Agar Kebal Gugatan):
Pada formulir pendaftaran, wajib dicantumkan satu checkbox persetujuan:
> `[X] Saya menyatakan bahwa data kependudukan yang saya berikan adalah benar, dan saya memberikan izin kepada DaraBaru serta Kader Resmi Lingkungan untuk memproses data ini secara aman demi keperluan validasi program bantuan sosial, kesehatan posyandu, dan pemberdayaan masyarakat.`

---

## 2. METODE "PROGRESSIVE PROFILING": CARA MEMBUAT HYPE TETAP MENGGILA!

Jika saat pertama kali mengunduh aplikasi warga langsung dipaksa mengisi 25 formulir, foto KTP, dan foto KK, **warga akan curiga, malas, dan hype aplikasi akan langsung mati.**

Gunakan strategi **Dua Tahap (*Two-Stage Onboarding*)**:

```
TAHAP 1: SIGN-UP KILAT 30 DETIK (ZERO FRICTION)
[Nomor WhatsApp] + [Nama Panggilan] + [Kode Referral Kader]
                     │
                     ▼
       🎉 LANGSUNG MUNCUL POP-UP CONFETTI 🎉
   "Selamat! Saldo Anda Bertambah +5 DAUN (Rp 5.000)!"
   (Warga langsung heboh, hype menyebar dari mulut ke mulut)
                     │
                     ▼
TAHAP 2: BUKA KUNCI SEMBAKO (SAAT KADER DATANG / MAU KLAIM)
[Input NIK & Foto KTP] ──► Divalidasi oleh Kader di Rumah ──► Kupon Beras Aktif!
```

- **Di Tahap 1:** Akun warga berstatus `DRAFT_AKTIF`. Warga sudah bisa melihat feed lingkungan, jadwal posyandu, dan mengajak tetangga dengan kode referral-nya.
- **Di Tahap 2:** Ketika warga ingin menukar beras murah di warung RW, sistem meminta verifikasi identitas. Di sinilah **Kader Lingkungan hadir ke rumah sebagai pahlawan yang membantu warga melakukan scan verifikasi!**

---

## 3. RANTAI VERIFIKASI BERJENJANG (VERIFICATION CHAIN)

```mermaid
flowchart TD
  subgraph LEVEL_1["1. DaraBaru Memverifikasi Kader"]
    D[Admin DaraBaru / Russell] -->|Cek KTP, KK, SK Lurah & Wawancara| KV[Kader Resmi Terverifikasi]
    KV -->|Diberi ID Digital & Hak Akses Scanner| APP_K[Aplikasi Konsol Kader]
  end

  subgraph LEVEL_2["2. Kader Memverifikasi Warga"]
    W[Warga Mendaftar Akun Publik] -->|Status: DRAFT| WP[Warga Membuka QR Code di HP]
    APP_K -->|Kader Datang & Scan QR Warga + Cek Fisik KTP/Rumah| VOK{Data Cocok?}
    VOK -->|Ya| WV[Akun Warga: VERIFIED_ELIGIBLE]
    VOK -->|Fiktif| REJ[Tolak & Laporkan Akun Palsu]
  end

  subgraph LEVEL_3["3. Penyaluran Manfaat & Poin DAUN"]
    WV -->|Bisa Tukar Voucher Beras di Warung RW| WRG[Warung Kelontong Mitra]
    WV -->|Kader Dapat Komisi 5 DAUN Masuk Dompet| KD[Dompet Kader]
  end
```

---

## 4. EKSTENSIBILITAS ROLE (JIKA ADA CALON DEWAN ATAU CSR BARU)

Arsitektur database kita sudah dirancang **Multi-Tenant Modular**:
- Tabel warga (`users_warga`) dan kader (`kader_profiles`) bersifat **universal dan permanen**.
- Ketika minggu depan ada **Calon Dewan Baru (Partai Golkar / Lainnya)** atau **Perusahaan CSR Baru (Yamaha / BUMN)** bergabung:
  1. Admin DaraBaru cukup membuat entitas baru di tabel `tenants` dan `dewan_profiles` (tanpa mengubah tabel warga).
  2. Dewan/CSR tersebut menyuntikkan pagu anggaran sembako (misal Rp 50 Juta untuk RW 06).
  3. Di aplikasi warga, otomatis muncul banner program baru: *"Program Sembako Berkah [Nama Sponsor/Dewan]"*.
  4. Data NIK warga yang menebus voucher otomatis tersemat atribut sponsor tersebut (*Locked Cohort*).

---

## 5. SPESIFIKASI 3 DASHBOARD UTAMA UNTUK OPERASIONAL HARI INI / BESOK

### A. Dashboard Superadmin DaraBaru (Russell Nexus)
*Akses:* PC / Tablet Khusus Admin.
- **Kartu Ringkasan Utama:**
  - Total Kader Aktif di Cipondoh Indah (Posyandu, TPK, SPM, PSM).
  - Total Warga Terdaftar vs Warga Terverifikasi Fisik.
  - Total Peredaran Token **DAUN** di Lingkungan.
  - Sisa Stok Kuota Beras di Warung Mitra RW 06.
- **Peta Heatmap:** Sebaran warga penerima bansos vs balita risiko stunting.
- **Audit Anti-Fraud:** Notifikasi instan jika ditemukan NIK ganda atau kecurigaan pendaftaran fiktif.

### B. Konsol Mobile Kader (Senjata Lapangan Ibu-Ibu)
*Akses:* Smartphone (PWA Ringan / Hemat Kuota).
- **Tombol Utama 1: `[🔍 SCAN QR / VERIFIKASI WARGA]`**
  - Kamera aktif otomatis ➔ Scan QR di layar HP warga ➔ Muncul biodata ➔ Klik *"Verifikasi Lolos"*.
- **Tombol Utama 2: `[📋 INPUT FORM SURVEI CEPAT]`**
  - Pilihan 4 Form Inti: Bansos DTKS, SPM Pendidikan, STBM Sanitasi, Posyandu ILP.
  - Dilengkapi fitur kamera langsung foto kondisi rumah / balita (tersimpan otomatis dengan timestamp & GPS).
- **Dompet Kader:** Saldo DAUN hasil komisi referral (siap ditukar sembako di warung RW).

### C. Aplikasi Mobile Warga / Penerima Manfaat (Publik)
*Akses:* Smartphone Warga.
- **Header:** Saldo DAUN (misal: `15 DAUN 🍃`).
- **Banner Promo Hype:** *"Ajak 1 Tetangga = Dapat 2 DAUN Gratis! Sembako Murah Tersedia di Warung RW 06."*
- **Katalog Voucher Sembako:**
  - Beras Premium 5kg (Tukar 35 DAUN).
  - Minyak Goreng 1L (Tukar 12 DAUN).
- **Tombol Darurat Merah:** *"SOS Lansia & Warga"* (Tekan 2 detik untuk ambulans & lapor RT).
- **Timeline Informasi Lingkungan:** Jadwal penimbangan balita posyandu, jadwal kerja bakti, dan beasiswa sekolah.
