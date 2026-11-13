# 🏛️ PANDUAN OPERASIONAL AI: MODUL CALON DEWAN TINGKAT DPR RI
### *INSTRUMEN PENYERAPAN POKIR PUSAT, CSR BUMN, & KONSOLIDASI ELEKTORAL TINGKAT NASIONAL*

**Level Legislatif:** DPR RI (Tingkat Pusat / Senayan)  
**Wilayah Sasaran Pilot:** Dapil Banten III (Kota Tangerang, Kabupaten Tangerang, Kota Tangerang Selatan)  
**Alokasi Suara:** Target 30.000 – 60.000 Suara Individu per Kecamatan / 1,37 Juta DPT Kota Tangerang  
**Direktori:** `E:\darabaru\Master_tabel_darabaru\02_calon_dewan\01_DPR_RI\`  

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
