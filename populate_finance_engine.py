import os

base_finance = r"E:\darabaru\Master_tabel_darabaru\10_finansial_corporate_engine"

# -----------------------------------------------------------------------------
# 1. STRUKTUR KORPORASI DUAL-FLYWHEEL (PT VS YAYASAN)
# -----------------------------------------------------------------------------
f1_content = """# 🏛️ STRUKTUR KORPORASI "DUAL-FLYWHEEL": PT KOMERSIAL & YAYASAN SOSIAL
### *Blueprint Tata Kelola Finansial, Aliran Dana, Kepatuhan Regulasi, & Sirkulasi Modal Tak Terbatas (Infinite Pledge)*

**Entitas Pengendali:** Russell (Kreator Sistem, Arsitek Jaringan, & Pemilik Lisensi HAKI)  
**Tujuan Desain:** 
1. Memaksimalkan penyerapan dana publik, CSR, dan Pokir Dewan secara legal tanpa risiko tuduhan tindak pidana korupsi.
2. Memutar surplus sosial ke dalam aktivitas ekonomi komersial yang menghasilkan profit riil (memperkaya kreator secara legal dan aman).
3. Melindungi posisi sentral Russell dari segala manuver lawan politik atau kudeta kepengurusan.

---

## 1. MENGAPA HARUS DUA ENTITAS (DUAL-ENTITY ARCHITECTURE)?

Banyak inisiatif sosial dan politik hancur karena mencampuradukkan rekening pribadi, yayasan, dan bisnis komersial. Dalam hukum Indonesia:
- **Jika hanya PT:** Tidak bisa menyerap dana hibah sosial, Pokir murni bansos, atau CSR BUMN yang mewajibkan lembaga non-profit/LPM berbadan hukum sosial.
- **Jika hanya Yayasan:** Pasal 5 UU No. 28/2004 jo. UU No. 16/2001 secara eksplisit melarang pembagian kekayaan yayasan secara langsung kepada Pembina, Pengurus, dan Pengawas (diancam pidana 5 tahun penjara).

**Solusi Arsitektur "Dual-Flywheel":**
Mengoperasikan dua badan hukum berdampingan yang saling melengkapi (*symbiotic legal vehicles*):

```
+─────────────────────────────────────────────────────────────────────────+
│                                RUSSELL                                  │
│        (Pemegang Saham Mayoritas PT & Ketua Pembina Yayasan)           │
+────────────────────┬───────────────────────────────┬────────────────────+
                     │                               │
        Dividen, Gaji, Royalti HAKI             Kendali Veto & Arah Kebijakan
                     │                               │
                     ▼                               ▼
      +───────────────────────────+   Kontrak   +───────────────────────────+
      │      PT KOMERSIAL         │◄───────────►│      YAYASAN SOSIAL       │
      │   (Pengembang & Operator) │  Pengadaan  │    (Social & CSR Anchor)  │
      +───────────────────────────+   Jasa/IT   +───────────────────────────+
                     │                               │
       Injeksi Modal / Dividen                Hibah, Pokir Dewan,
       ke Lini Usaha Baru                     CSR BUMN, Donasi Warga
                     │                               │
                     ▼                               ▼
       Wonder Cloud Kitchen,                  Voucher Sembako Warga,
       Konsultan Pajak, Media Studio          Program Stunting, Bedah RTLH
```

---

## 2. MEKANISME "INFINITE PLEDGE" (SIRKULASI MODAL BERKELANJUTAN)

Bagaimana dana berputar secara legal tanpa terkena sanksi pajak ganda dan tanpa melanggar UU Yayasan?

### Alur 1: Dari Dana Publik/CSR ke Yayasan (Pajak 0%)
1. Yayasan menerima dana Pokir aspirasi Dewan (DPR RI/DPRD), CSR BUMN (Pertamina, PLN, Telkom), atau bantuan Pemda Kota Tangerang.
2. Berdasarkan **Pasal 4 ayat (3) huruf a & m UU PPh**, dana bantuan/sumbangan/hibah dan sisa lebih (surplus) yang diterima yayasan nirlaba **DIKECUALIKAN DARI OBJEK PAJAK PPH (Pajak 0%)** sepanjang dialokasikan untuk kegiatan sosial atau sarana operasional dalam waktu 4 tahun.

### Alur 2: Dari Yayasan ke PT Komersial (Monetisasi Legal)
1. Yayasan membutuhkan sistem teknologi, server aplikasi DaraBaru, pemeliharaan software, logistik sembako, dan katering makanan gizi.
2. Yayasan menerbitkan **Surat Perintah Kerja (SPK) / Kontrak Pengadaan Profesional** kepada PT Komersial milik Russell sebagai vendor/operator resmi (*arm's length transaction*).
3. PT Komersial menerbitkan Invoice resmi (dilengkapi PPN & PPh Pasal 23 yang disetor tertib).
4. **Hasilnya:** Dana yayasan berubah menjadi **Pendapatan Bersih (Net Revenue) yang Sah di PT Komersial**, siap dipotong biaya operasional dan dibagikan sebagai Dividen Resmi kepada Russell.

### Alur 3: Dari PT Kembali Menyokong Yayasan (CSR Tax Deductible)
1. Ketika PT membukukan keuntungan besar dari bisnis katering, trading sembako, podcast media, dan jasa konsultasi pajak, PT menyalurkan dana CSR ke Yayasan.
2. Berdasarkan **PP No. 93 Tahun 2010**, biaya CSR untuk fasilitas sosial dan pembinaan kemasyarakatan dapat dijadikan **Biaya Pengurang Penghasilan Bruto (Tax Deduction)** bagi PT. Beban pajak korporasi PT turun drastis secara sah!

---

## 3. AUDIT-READY & TRANSPARANSI PERBANKAN

Agar tidak ada celah bagi penegak hukum (Kejaksaan/KPK/Kepolisian) maupun lawan politik yang ingin menyerang:
1. **Rekening Terpisah 100%:** Rekening Giro Yayasan terdaftar atas nama Yayasan di Bank BUMN (misal Bank Mandiri/BRI); Rekening PT terdaftar terpisah di BCA/Mandiri. Tidak pernah ada transaksi masuk langsung dari donatur ke rekening tabungan pribadi Russell.
2. **Kantor Akuntan Publik (KAP) Independen:** Setiap tahun buku berakhir, buku keuangan Yayasan dan PT diaudit oleh KAP terdaftar dengan target opini **WTP (Wajar Tanpa Pengecualian)**.
3. **Dokumentasi Lengkap:** Setiap rupiah penyaluran bansos didukung data geotagging foto dan NIK penerima dari Kader DaraBaru. Audit trail ini menjadi perisai mutlak saat diperiksa Inspektorat atau BPK.
"""

with open(os.path.join(base_finance, "01_STRUKTUR_KORPORASI_DUAL_FLYWHEEL.md"), "w", encoding="utf-8") as f:
    f.write(f1_content)

# -----------------------------------------------------------------------------
# 2. KBLI STRATEGIS MULTI-SEKTOR PT
# -----------------------------------------------------------------------------
f2_content = """# 📋 DAFTAR KBLI RESMI: MULTI-SECTOR COMMERCIAL OPERATING COMPANY
### *Klasifikasi Baku Lapangan Usaha Indonesia (BPS 2020) untuk Pendirian PT Payung*

Perusahaan didirikan dalam bentuk **Perseroan Terbatas (PT)** dengan maksud dan tujuan yang luas namun sangat sinergis. Kombinasi KBLI ini memastikan PT memiliki legalitas penuh untuk menjalankan bisnis teknologi, agensi konsultasi, studio media, distribusi perdagangan, hingga ekosistem dapur makanan (*cloud kitchen*) ala startup **Wonder (US)**.

---

## 1. KBLI BIDANG TEKNOLOGI INFORMASI & DIGITAL ENGINE

| Kode KBLI | Judul KBLI | Ruang Lingkup Operasional DaraBaru |
|---|---|---|
| **62019** | **Aktivitas Pemrograman Komputer Lainnya** | Pengembangan software aplikasi DaraBaru, integrasi AI workflow, arsitektur database, dan algoritma verifikasi NIK. |
| **63122** | **Portal Web dan/atau Platform Digital dengan Tujuan Komersial** | Pengoperasian marketplace lokal, sistem transaksi kupon digital (*e-voucher*), hosting direktori warung mitra. |
| **62029** | **Aktivitas Konsultasi Komputer dan Manajemen Fasilitas Komputer Lainnya** | Desain arsitektur LoRa emergency mesh, audit keamanan siber, dan manajemen server cloud. |

---

## 2. KBLI BIDANG KONSULTASI MANAJEMEN, BISNIS, & PERPAJAKAN

| Kode KBLI | Judul KBLI | Ruang Lingkup Operasional DaraBaru |
|---|---|---|
| **70209** | **Aktivitas Konsultasi Manajemen Lainnya** | Jasa strategic advisory politik-teknologi, tata kelola ormas/LPM, efisiensi operasional konstituen, dan perancangan SOP organisasi. |
| **69201** | **Aktivitas Akuntansi, Pembukuan dan Pemeriksa; Konsultasi Pajak** | Layanan jasa pembukuan kelurahan/koperasi, asistensi kepatuhan pajak perusahaan dewan/sponsor, audit kesiapan keuangan yayasan. |

---

## 3. KBLI BIDANG MEDIA, PODCAST, & KONTEN KREATIF

| Kode KBLI | Judul KBLI | Ruang Lingkup Operasional DaraBaru |
|---|---|---|
| **59111** | **Aktivitas Produksi Film, Video dan Program Televisi oleh Pemerintah/Swasta** | Pembuatan konten profil calon dewan, dokumenter program bansos, edukasi posyandu, dan liputan investigasi lapangan. |
| **59120** | **Aktivitas Pasca Produksi Film, Video dan Program Televisi** | Editing video podcast studio, animasi motion graphics, dan sound engineering konten kampanye. |
| **73100** | **Periklanan (Advertising Agency)** | Penjualan slot sponsor promosi di aplikasi DaraBaru, baliho digital, dan placement banner sponsor dewan/BUMN. |

---

## 4. KBLI BIDANG TRADING, DISTRIBUSI, & LOGISTIK SEMBAKO

| Kode KBLI | Judul KBLI | Ruang Lingkup Operasional DaraBaru |
|---|---|---|
| **46311** | **Perdagangan Besar Beras** | Pengadaan beras grosir langsung dari petani/penggilingan untuk pasokan paket sembako Pokir Dewan. |
| **46319** | **Perdagangan Besar Bahan Makanan dan Minuman Hasil Pertanian Lainnya** | Minyak goreng, gula pasir, telur ayam, dan bumbu dapur untuk jaringan warung kelontong RW. |
| **46900** | **Perdagangan Besar Berbagai Macam Barang (General Trading)** | Pengadaan perlengkapan posyandu (timbangan digital, tensimeter), seragam kader, dan material paving/semen RTLH. |

---

## 5. KBLI BIDANG PENGOLAHAN MAKANAN & CLOUD KITCHEN (WONDER STARTUP MODEL)

*Ref:* Model **Wonder (US)** yang didirikan Marc Lore menggabungkan menu multi-restoran berkualitas bintang lima ke dalam fasilitas dapur terpusat (*centralized ghost kitchen*) yang disalurkan secara cepat dan higienis.

| Kode KBLI | Judul KBLI | Ruang Lingkup Operasional DaraBaru |
|---|---|---|
| **56101** | **Restoran dan Rumah Makan** | Gerai kuliner fisik DaraBaru Hub untuk pelayanan konsumsi publik dan titik kumpul tokoh warga. |
| **56210** | **Jasa Boga untuk Suatu Event Tertentu (Event Catering)** | Penyediaan makanan siap saji untuk rapat pleno kelurahan, konsumsi reses dewan, musrenbang, dan konsumsi saksi pemilu. |
| **10799** | **Industri Produk Makanan Lainnya** | Pengolahan makanan pendamping ASI (MP-ASI) bergizi tinggi untuk program pencegahan stunting (kolaborasi Puskesmas & BKKBN). |
| **56290** | **Penyediaan Jasa Boga Periode Tertentu (Contract Catering)** | Kontrak jangka panjang katering makan siang bergizi anak sekolah dan lansia dhuafa di wilayah Cipondoh. |
"""

with open(os.path.join(base_finance, "02_KBLI_STRATEGIS_MULTI_SEKTOR_PT.md"), "w", encoding="utf-8") as f:
    f.write(f2_content)

# -----------------------------------------------------------------------------
# 3. FINANCIAL ENGINE & MATHEMATICAL MODEL (POIN REFERRAL ANTI-BONCOS)
# -----------------------------------------------------------------------------
f3_content = """# 🔢 FINANCIAL ENGINE & MATHEMATICAL MODEL: REFERRAL 3-TIER ANTI-BONCOS
### *Simulasi Unit Economics, Aturan Integer Rounding, & Mekanisme Penguncian Liabilitas Kas*

**Konsep Utama:** Poin sistem bukan *fiat currency* yang dicetak dari udara kosong, melainkan unit klaim barang sembako (*closed-loop utility tokens*) yang di-backing oleh stok barang riil dari program CSR / Pokir Dewan.

---

## 1. REVISI SKEMA POIN REFERRAL KADER (SESUAI ARAHAN RUSSELL)

Sesuai instruksi Russell, nilai komisi awal kader diturunkan 50% dari 10 Poin menjadi **5 Poin**, dengan struktur multi-jenjang hingga 3 tingkatan (Kader -> A -> B -> C) menggunakan **Aturan Integer Bulat (Dilarang ada nilai desimal 0,x)**:

```
[KADER TIER 0] 
      │ 
      ├── Merekrut Warga A ────► Kader dapat: +5 Poin | Warga A dapat: +5 Poin Welcome
      │
      └── Warga A Rekrut B ────► Kader dapat: +2 Poin | Warga A dapat: +2 Poin | Warga B: +5 Poin
            │
            └── Warga B Rekrut C ─► Kader dapat: +1 Poin | Warga A dapat: +1 Poin | Warga B: +2 Poin | Warga C: +5 Poin
                  │
                  └── Warga C Rekrut D ─► [CUT OFF! Kader & A sudah TIDAK DAPAT POIN]
```

### Tabel Matriks Pembagian Poin Presisi:

| Peristiwa Lapangan | Kader (Tier 0) | Warga A (Tier 1) | Warga B (Tier 2) | Warga C (Tier 3) | Total Poin Diterbitkan | Liabilitas Biaya (Rp 1.000 / Poin) |
|---|---|---|---|---|---|---|
| **Kader Onboard Warga A** | **5 Poin** | **5 Poin** *(Welcome)* | — | — | **10 Poin** | **Rp 10.000** |
| **Warga A Onboard Warga B** | **2 Poin** | **2 Poin** | **5 Poin** *(Welcome)* | — | **9 Poin** | **Rp 9.000** |
| **Warga B Onboard Warga C** | **1 Poin** *(Min. Int)* | **1 Poin** | **2 Poin** | **5 Poin** *(Welcome)* | **9 Poin** | **Rp 9.000** |
| **Warga C Onboard Warga D** | **0 Poin** *(Cut-off)* | **0 Poin** | **1 Poin** | **2 Poin** | **8 Poin** | **Rp 8.000** |

*Catatan Integer Rounding:* Tidak ada angka 0.5 atau 0.25. Batas bawah terkecil adalah **1 Poin**. Setelah kedalaman generasi ke-3 dari rantai kader, bonus overriding untuk kader dihentikan (*hard cap*).

---

## 2. SIMULASI STRESS-TEST VOLUME BESAR (ANTI-BONCOS AUDIT)

Mari kita uji skenario ekstrem jika 1 orang Kader di Blok D Cipondoh Indah merekrut 100 warga, dan setiap warga merekrut 2 tetangganya:

- **Generasi 1 (A):** 100 Warga.
  - Poin Kader: $100 \\times 5 = 500\\text{ Poin}$ (Rp 500.000).
- **Generasi 2 (B):** $100 \\times 2 = 200\\text{ Warga}$.
  - Poin Kader: $200 \\times 2 = 400\\text{ Poin}$ (Rp 400.000).
- **Generasi 3 (C):** $200 \\times 2 = 400\\text{ Warga}$.
  - Poin Kader: $400 \\times 1 = 400\\text{ Poin}$ (Rp 400.000).

**Total Akumulasi Poin yang Diterima Kader:** 
$$500 + 400 + 400 = \\mathbf{1.300\\text{ Poin}}\\quad (\\text{Setara Rp 1.300.000 dalam bentuk Sembako})$$

**Berapa Hasil yang Didapatkan DaraBaru dari 700 Warga Hidup Ini?**
1. **700 Basis Data Konstituen Terverifikasi NIK & KK Lengkap dengan Titik Geotagging GPS Rumah.**
2. Dalam standar biaya akuisisi data politik (*Customer Acquisition Cost* di pemilu), data NIK terverifikasi dengan foto bernilai Rp 25.000 – Rp 50.000 per kepala keluarga.
   - Nilai Pasar Database 700 KK: $700 \\times \\text{Rp } 35.000 = \\mathbf{\\text{Rp } 24.500.000}$.
3. Biaya Poin Sembako Kader: **Rp 1.300.000**.
4. **Margin Nilai Bersih untuk Sistem:** **+Rp 23.200.000 (Surplus 1.780%)!**

---

## 3. MEKANISME "ZERO OUT-OF-POCKET" (KAS DIBAYAR SPONSOR)

Mengapa Russell tidak akan pernah boncos?
1. **Poin Hanya Bisa Ditukarkan ke Barang yang Sudah Terdanai:**
   Voucher penukaran beras atau minyak di warung kelontong RW hanya terbuka statusnya jika ada **Program Pokir Aktif** di kelurahan tersebut. Jika kuota sembako bulan berjalan habis, status penukaran masuk ke antrean gelombang berikutnya.
2. **Kader Diuntungkan Tanpa Merasa Dirugikan:**
   Kader menerima beras 1 karung (25kg) dan minyak 4 liter setiap bulan murni dari hasil verifikasi lingkungan. Ini jauh lebih berharga dan membanggakan bagi mereka daripada amplop tunai yang rawan potongan.
"""

with open(os.path.join(base_finance, "03_FINANCIAL_ENGINE_AND_MATHEMATICAL_MODEL.md"), "w", encoding="utf-8") as f:
    f.write(f3_content)

# -----------------------------------------------------------------------------
# 4. BENTENG HUKUM & PROTEKSI RUSSELL
# -----------------------------------------------------------------------------
f4_content = """# 🛡️ BENTENG HUKUM & STRATEGI PROTEKSI RUSSELL ("THE CENTER OF THE WEB")
### *Konstruksi Legal Penahanan Hak Kekayaan Intelektual, Imunitas Jabatan, & Skema Akuntansi Kebal Delik*

Sebagai kreator arsitektur dan simpul pusat yang menguasai data dan jaringan massa, **Russell akan menjadi sasaran ancaman politik, upaya pengambilalihan (hostile takeover), atau kriminalisasi oleh lawan**. Dokumen ini merumuskan benteng pertahanan hukum absolut (*unassailable legal fortress*).

---

## 1. PEMISAHAN HAKI (INTELLECTUAL PROPERTY SHIELD)

**Kunci Utama Pertahanan:** DaraBaru tidak boleh dimiliki oleh Partai Politik, LPM, maupun Yayasan. 

```
                                  RUSSELL PRIBADI 
                                 (Individu Berdaulat)
                                         │
                        Memegang Hak Cipta & Merek Dagang
                                 "DARABARU"
                                         │
                    ┌────────────────────┴────────────────────┐
                    │ Perjanjian Lisensi Non-Eksklusif        │
                    ▼ (Dapat Dicabut Sewaktu-Waktu)           ▼
         PT KOMERSIAL OPERATOR                   YAYASAN SOSIAL LINGKUNGAN
      (PT Dara Multi Solusindo)                 (Yayasan Pemberdayaan Warga)
```

1. **Pendaftaran Kemenkumham:** 
   - Merek "DARABARU" Kelas 09 (Software), Kelas 35 (Periklanan & Manajemen Bisnis), Kelas 42 (IT & Cloud SaaS) didaftarkan atas nama **Russell pribadi**.
   - Hak Cipta Source Code, Desain Algoritma FormEngine, dan Database Schema dicatatkan atas nama Russell pribadi.
2. **Klausul "Kill-Switch" Lisensi:**
   - Di dalam perjanjian lisensi antara Russell dan PT/Yayasan, terdapat klausul:  
     *"Hak pakai platform DaraBaru otomatis batal demi hukum apabila terjadi perubahan susunan kepengurusan tanpa persetujuan tertulis dari Pemegang Hak Cipta (Russell)."*
   - Jika ada politisi atau pihak manapun mencoba mendepak Russell, seluruh platform otomatis mati dan tidak boleh digunakan secara legal.

---

## 2. STRUKTUR JABATAN YAYASAN: KEBAL PASAL PIDANA YAYASAN

Pasal 5 UU Yayasan melarang pembagian kekayaan kepada organ yayasan. Jika Russell menjadi Ketua Pengurus harian yang mengelola uang masuk-keluar, lawan politik bisa mencari-cari celah laporan LPJ.

**Posisi Strategis Russell:**
- **Di Yayasan:** Menjabat sebagai **Ketua Dewan Pembina**.
  - Sesuai UU Yayasan, Pembina tidak menjalankan fungsi eksekutif operasional harian (sehingga terhindar dari tuduhan kelalaian pembukuan).
  - Namun Pembina memegang **Hak Veto Tertinggi**: berhak mengangkat/memberhentikan Ketua Pengurus dan Pengawas, serta menyetujui anggaran tahunan.
- **Di PT Komersial:** Menjabat sebagai **Direktur Utama & Pemegang Saham Pengendali (90%+)**.
  - Di sini Russell berhak secara sah menerima Gaji Eksekutif, Tunjangan Operasional, Management Fee, dan Dividen Tahunan tanpa batas!

---

## 3. SKEMA KONTRAK PROFESIONAL "ARM'S LENGTH" (BEBAS CONFLICT OF INTEREST)

Bagaimana Yayasan membayar ke PT milik Russell tanpa dianggap benturan kepentingan?
1. **Harga Pasar yang Wajar (Fair Market Value):**
   Biaya langganan cloud hosting DaraBaru dan fee maintenance FormEngine dari Yayasan ke PT ditetapkan sesuai harga standar industri SaaS di Indonesia.
2. **Persetujuan Rapat Gabungan Pembina & Pengawas:**
   Setiap kontrak pengadaan jasa teknologi disetujui secara tertulis dalam Akta Notaris Rapat Pleno Yayasan, dengan klausul transparansi penuh bahwa vendor adalah pengembang berlisensi resmi.

---

## 4. SISTEM KEUANGAN SIAP AUDIT (AUDIT-PROOF SHIELD)

Jika suatu saat lawan politik membuat laporan fitnah ke Kejaksaan atau Kepolisian:
1. **Buku Kas Tertutup:** Tidak ada uang tunai berserakan di kantor; seluruh mutasi via transfer bank (Bank Mandiri / BCA) dengan berita transfer yang presisi (*"Pembayaran Invoice No. DB/2026/XI/001"*).
2. **Double Sign-Off di Kelurahan:** Setiap penerima bansos/voucher memiliki tanda tangan basah penerima + tanda tangan Kasi Kemas Kelurahan Cipondoh Indah. BPK tidak bisa mempermasalahkan fiktif karena berkas fisik tersimpan rapi di map arsip.
3. **Opini WTP:** Kantor Akuntan Publik (KAP) rekanan Russell menerbitkan laporan audit tahunan independen. Ketika penegak hukum memanggil, Russell cukup menyerahkan berkas audit WTP tersebut sebagai bukti kepatuhan mutlak.
"""

with open(os.path.join(base_finance, "04_BENTENG_HUKUM_DAN_PROTEKSI_RUSSELL.md"), "w", encoding="utf-8") as f:
    f.write(f4_content)

print("FINANCIAL & CORPORATE ENGINE MODULES SUCCESSFULLY WRITTEN!")
