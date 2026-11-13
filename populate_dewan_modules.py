import os

base_dewan = r"E:\darabaru\Master_tabel_darabaru\02_calon_dewan"

# 1. DPR RI
dpr_ri_guide = """# 🏛️ PANDUAN OPERASIONAL AI: MODUL CALON DEWAN TINGKAT DPR RI
### *INSTRUMEN PENYERAPAN POKIR PUSAT, CSR BUMN, & KONSOLIDASI ELEKTORAL TINGKAT NASIONAL*

**Level Legislatif:** DPR RI (Tingkat Pusat / Senayan)  
**Wilayah Sasaran Pilot:** Dapil Banten III (Kota Tangerang, Kabupaten Tangerang, Kota Tangerang Selatan)  
**Alokasi Suara:** Target 30.000 – 60.000 Suara Individu per Kecamatan / 1,37 Juta DPT Kota Tangerang  
**Direktori:** `E:\\darabaru\\Master_tabel_darabaru\\02_calon_dewan\\01_DPR_RI\\`  

---

## 1. PERAN STRATEGIS DEWAN RI DI EKOSISTEM DARABARU
Anggota atau Calon Anggota DPR RI adalah **Strategic Capital Injector Utama**. Mereka menyalurkan program aspirasi skala besar (bantuan pangan nasional, renovasi fasilitas publik, beasiswa pendidikan pusat, dan program vokasi ketenagakerjaan) yang dialirkan ke tingkat kelurahan melalui voucher digital tertutup (*closed-loop e-voucher*).

---

## 2. ATURAN PENGUNCIAN & ATRIBUSI DATA
1. **Hak Eksklusivitas Dapil:** Setiap NIK keluarga yang menerima voucher dari kuota program DPR RI otomatis tersemat atribut `sponsor_dewan_id`.
2. **Notifikasi Harian Terarah:** Setiap kali warga menebus sembako di warung RW atau memeriksa status posyandu, notifikasi bertuliskan:  
   *"Program Bantuan Disalurkan oleh [Nama Dewan RI] — Komisi [X] DPR RI"*
3. **Dashboard Real-Time:** Dewan RI dapat memantau serapan dana per-kelurahan, heatmap per-RW, dan persentase kepuasan warga tanpa perantara broker partai.

---

## 3. INSTRUKSI OPERASIONAL AI (AI ENGINE INSTRUCTIONS)
- Ketika Dewan RI menyetujui program (misal Rp 100 Juta untuk sembako murah 2.000 KK):
  1. AI otomatis membagi kuota voucher ke keluarga berstatus `LAYAK_PRIORITAS_1` di master tabel kader verifikator (berdasarkan data bansos DTKS dan stunting TPK).
  2. AI mengunci verifikasi pencairan hanya di warung-warung kelontong mitra yang terdaftar di kelurahan binaan.
  3. AI menyusun laporan pertanggungjawaban (LPJ) formal dalam format PDF resmi dengan watermark & footer:  
     `Diolah oleh DaraBaru | Laporan Pertanggungjawaban Program Aspirasi DPR RI`.
"""

dpr_ri_prop = """# 📄 DRAF PROPOSAL PROGRAM ASPIRASI POKIR / CSR DPR RI
## KEMITRAAN KEDAULATAN WARGA & KETAHANAN PANGAN HIPERLOKAL

**Sponsor Pengusul:** [Nama Anggota DPR RI / Fraksi]  
**Komisi Terkait:** Komisi IV (Pertanian & Pangan) / Komisi VIII (Sosial) / Komisi IX (Kesehatan)  
**Pelaksana Lapangan:** Lembaga Pemberdayaan Masyarakat (LPM) Cipondoh Indah & DaraBaru Hub  
**Penerima Manfaat:** 2.000 Kepala Keluarga Prasejahtera (Terverifikasi NIK)  

### 1. Latar Belakang
Program ini menyalurkan bantuan ketahanan pangan secara langsung ke dapur masyarakat tanpa risiko kebocoran dana, menggunakan kupon sembako digital yang hanya dapat dicairkan di warung-warung kelontong RT/RW setempat.

### 2. Rincian Pagu Anggaran
* Pengadaan 2.000 Paket Sembako (Beras 5kg, Minyak 2L, Telur 1kg): @Rp 100.000 = Rp 200.000.000
* Margin Operasional & Validasi Warung Mitra RW: @Rp 5.000 = Rp 10.000.000
* Insentif Pendataan Verifikasi Kader Lapangan: @Rp 2.000 = Rp 4.000.000
* **Total Pagu Aspirasi:** **Rp 214.000.000**

### 3. Output yang Diterima Dewan RI
1. Kepemilikan 2.000 database keluarga hidup (Nama, NIK, No. HP, Geotagging GPS).
2. Bukti foto serah terima fisik langsung di warung RW secara real-time.
3. Hak atribusi branding di aplikasi smartphone warga selama 12 bulan penuh.
"""

with open(os.path.join(base_dewan, r"01_DPR_RI\GUIDE_AI_OPERASIONAL.md"), "w", encoding="utf-8") as f:
    f.write(dpr_ri_guide)
with open(os.path.join(base_dewan, r"01_DPR_RI\PROPOSAL_POKIR_CSR_DPR_RI.md"), "w", encoding="utf-8") as f:
    f.write(dpr_ri_prop)

# 2. DPRD PROVINSI BANTEN
dprd_prov_guide = """# 🏛️ PANDUAN OPERASIONAL AI: MODUL CALON DEWAN DPRD PROVINSI BANTEN
### *INSTRUMEN POKIR APBD BANTEN: PENDIDIKAN TINGGI, INFRASTRUKTUR PROVINSI, & KESEHATAN*

**Level Legislatif:** DPRD Provinsi Banten  
**Dapil Terkait:** Banten Kota Tangerang (Dapil Banten IV / Tangerang A & B)  
**Pagu Pokir Rata-rata:** Rp 2 Miliar – Rp 5 Miliar / Tahun Anggaran  
**Direktori:** `E:\\darabaru\\Master_tabel_darabaru\\02_calon_dewan\\02_DPRD_PROVINSI_BANTEN\\`  

---

## 1. FOKUS PROGRAM POKIR TINGKAT PROVINSI
Anggota DPRD Provinsi Banten memiliki kewenangan pada urusan tingkat provinsi:
1. **Pendidikan Menengah (SMA/SMK/SLB):** Bantuan ijazah tertahan di SMK/SMA swasta, beasiswa siswa miskin provinsi.
2. **Kesehatan Rujukan Lintas Wilayah:** Bantuan JKN PBI Provinsi Banten, ambulans darurat.
3. **Pemberdayaan Ekonomi UMKM Provinsi:** Bantuan modal peralatan usaha warung & kelompok tani/pemuda.

---

## 2. INTEGRASI DENGAN FORM KADER DARABARU
- **Form SPM Pendidikan:** Data anak putus sekolah di tingkat SMA/SMK langsung ditarik menjadi target bantuan beasiswa / advokasi ijazah tertahan Pokir DPRD Provinsi.
- **Form Kunjungan Rumah ILP:** Pasien penyakit menahun yang butuh rujukan RSUD Banten dialokasikan melalui jalur pendampingan dewan provinsi.
"""

with open(os.path.join(base_dewan, r"02_DPRD_PROVINSI_BANTEN\GUIDE_AI_OPERASIONAL.md"), "w", encoding="utf-8") as f:
    f.write(dprd_prov_guide)

# 3. DPRD KOTA TANGERANG
dprd_kota_guide = """# 🏛️ PANDUAN OPERASIONAL AI: MODUL CALON DEWAN DPRD KOTA TANGERANG
### *INSTRUMEN POKIR APBD KOTA: BEDAH RUMAH, PAVING DRAINASE, & PENANGANAN BANJIR HIPERLOKAL*

**Level Legislatif:** DPRD Kota Tangerang (Tingkat Kota)  
**Dapil Terkait:** Dapil 3 Kota Tangerang (Kecamatan Cipondoh & Kecamatan Pinang)  
**Pagu Pokir Rata-rata:** Rp 1 Miliar – Rp 2,5 Miliar / Anggota per Tahun  
**Direktori:** `E:\\darabaru\\Master_tabel_darabaru\\02_calon_dewan\\03_DPRD_KOTA_TANGERANG\\`  

---

## 1. FOKUS PROGRAM POKIR TINGKAT KOTA (SANGAT PRESISI KE RW)
1. **Bedah Rumah / RTLH (Dinas Perkim Kota Tangerang):**  
   Alokasi Rp 25 Juta per rumah. Data calon penerima diambil langsung dari form verifikasi kader RTLH di Blok D Cipondoh Indah.
2. **Perbaikan Drainase & Paving Jalan Gang (Dinas PUPR Kota Tangerang):**  
   Data titik banjir dan got mampet diambil dari hasil pemeriksaan form 5 Pilar STBM (Pilar 5 SPAL).
3. **Sanitasi Tangki Septik Komunal (Dinas Kesehatan):**  
   Pembangunan jamban sehat bagi rumah yang gagal di Pilar 1 STBM.

---

## 2. KEUNTUNGAN DEWAN KOTA MENGGUNAKAN DARABARU
Dewan Kota tidak perlu pusing mencari kontraktor atau mengumpulkan KTP manual yang rawan dipalsukan timses. Seluruh usulan fisik di-generate oleh sistem DaraBaru lengkap dengan titik koordinat GPS dan foto kondisi fisik rumah, menjamin proyek pokirnya lolos audit Inspektorat Kota Tangerang.
"""

with open(os.path.join(base_dewan, r"03_DPRD_KOTA_TANGERANG\GUIDE_AI_OPERASIONAL.md"), "w", encoding="utf-8") as f:
    f.write(dprd_kota_guide)

print("DEWAN FOLDERS AND GUIDES CREATED SUCCESSFULLY!")
