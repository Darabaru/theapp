# 📂 DIREKTORI MASTER FORMULIR RESMI KADER LAPANGAN
### PUSAT ARSIP FORMULIR RESMI, PANDUAN PENGISIAN AI, & SKEMA EKSPOR LAPORAN
**Lokasi Direktori:** `E:\darabaru\Master_tabel_darabaru\03_kader_verifikator\formulir_kader_resmi\`  
**Sistem:** DaraBaru FormEngine & Master Data Dictionary  
**Pengelola:** Lembaga Pemberdayaan Masyarakat (LPM) Cipondoh Indah & Pilar Kader Verifikator  

---

## 🗂️ STRUKTUR HIRARKI DIREKTORI SUBFOLDER

Hierarki folder di bawah ini dipecah berdasarkan **Standar Nasional (Kementerian Pusat)** dan **Spesifik Wilayah (Provinsi & Kota)**. Di setiap subfolder kader, telah tersedia berkas **DOCX (Word dapat diedit)**, **PDF (Siap Cetak)**, serta berkas **`GUIDE_AI_OPERASIONAL.md`** yang memandu AI bagaimana cara mengisi, memvalidasi data, dan mengekspor laporan tersebut.

```
📁 formulir_kader_resmi/
│
├── 📊 Buku_Rekapitulasi_Master_Kader_Cipondoh_Indah.xlsx  (Master Excel 4 Sheet + Formula Auto-SUM)
│
├── 📁 00_STANDAR_NASIONAL/                                (Format Baku Kementerian Se-Indonesia)
│   ├── 📁 01_kader_posyandu_ilp/                         (Kemenkes: Kunjungan Rumah Siklus Hidup & Rekap RW)
│   ├── 📁 02_kader_psm_pkh_bansos/                       (Kemensos: Pendataan DTKS & Indikator Kemiskinan)
│   ├── 📁 03_kader_tpk_bkkbn_stunting/                   (BKKBN: Pendampingan Catin, Bumil, & Baduta Stunting)
│   ├── 📁 04_kader_dasawisma_pkk/                        (Kemendagri: Buku Catatan Keluarga Dawis 10-20 Rumah)
│   ├── 📁 05_kader_jumantik/                             (Kemenkes: Kartu Pemeriksaan Jentik Nyamuk PJB & ABJ)
│   └── 📁 06_kader_linmas_trantib/                       (Kemendagri: Jurnal Ronda Kamtibmas & Integrasi SOS)
│
├── 📁 01_BANTEN/
│   └── 📁 KOTA_TANGERANG/                                (Instrumen Spesifik Pemkot Tangerang & Cipondoh Indah)
│       ├── 📁 01_kader_6_spm_tangerang/                  (Instrumen 6 Standar Pelayanan Minimal Pemkot)
│       ├── 📁 02_kader_stbm_rumah_sehat/                 (Dinkes: Monitoring 5 Pilar Sanitasi Total Menuju Sehat)
│       ├── 📁 03_kader_posyandu_spm_pendidikan/          (Disdik/PKK: Form Anak Putus Sekolah + Kotak Foto Bukti)
│       └── 📁 04_kader_rtlh_bedah_rumah/                 (Perkim: Verifikasi Rumah Tidak Layak Huni / POKIR)
│
└── 📁 02_DKI_JAKARTA/                                    (Spesifik Wilayah Ekspansi Jabodetabek)
    └── 📁 PROVINSI_DKI/
        ├── 📁 01_kader_carik_jakarta_dasawisma/          (PPAPP DKI: Pendataan Terpadu Satu Pintu Carik Jakarta)
        └── 📁 02_kader_kjp_plus_pendidikan/              (Disdik DKI: Verval Kelayakan Siswa KJP Plus & KJMU)
```

---

## 🤖 PANDUAN PENGGUNAAN OLEH AI (AI ENGINE INSTRUCTIONS)

Ketika sistem atau pengguna meminta AI mengaktifkan atau memproses suatu formulir:
1. **Navigasi ke Subfolder yang Sesuai:**  
   Buka file `GUIDE_AI_OPERASIONAL.md` di dalam subfolder kader yang bersangkutan untuk membaca *Trigger Conditions*, *JSON Schema*, dan *System Prompt Rules*.
2. **Ekstraksi Data Multi-Modal:**  
   AI dapat menerima input data berupa pesan suara (voice note) kader, chat teks WhatsApp, maupun scan/foto kertas fisik, lalu memetakannya secara otomatis ke kolom-kolom formulir.
3. **Pencetakan Fisik di Rumah DaraBaru:**  
   Jika kader memilih tombol *"Cetak Laporan"* di aplikasi DaraBaru, sistem akan mengalirkan data ke template DOCX/PDF dan mengirimkannya ke printer Rumah DaraBaru RW 03.
4. **Ekspor Excel ke Kelurahan:**  
   Setiap tanggal 25, sistem mengompilasi seluruh entri menjadi workbook Excel rekapitulasi resmi (`Buku_Rekapitulasi_Master_Kader_Cipondoh_Indah.xlsx`) dengan formula `=SUM()` otomatis untuk disetor ke Kasie Kemas Kelurahan.
