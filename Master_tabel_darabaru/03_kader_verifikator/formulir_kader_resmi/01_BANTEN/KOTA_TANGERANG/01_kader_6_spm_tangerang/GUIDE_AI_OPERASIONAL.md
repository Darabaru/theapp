# 🤖 PANDUAN OPERASIONAL AI & FIELD SCHEMA
## INSTRUMEN 6 STANDAR PELAYANAN MINIMAL (SPM) KOTA TANGERANG

**Kementerian / Dinas Pengampu:** Pemerintah Kota Tangerang (Sekretariat Bersama SPM Bappeda Kota Tangerang)  
**Kader Pelaksana di Lapangan:** Kader 6 SPM Kelurahan Cipondoh Indah  
**Target Pengesahan & Pelaporan:** Camat Cipondoh, Bappeda Kota Tangerang, dan Walikota  
**Lokasi Direktori:** `01_BANTEN\KOTA_TANGERANG\01_kader_6_spm_tangerang`  

---

### 1. TUJUAN & FUNGSI FORMULIR
Formulir ini adalah instrumen resmi yang digunakan oleh Kader 6 SPM Kelurahan Cipondoh Indah untuk melakukan pendataan, verifikasi faktual, dan pemantauan kondisi warga di pemukiman. Data dari formulir ini wajib disinkronkan ke dalam sistem **DaraBaru FormEngine** dan diekspor menjadi laporan fisik bertanda tangan basah atau file Excel resmi untuk dinas.

---

### 2. KAPAN AI MENGAKTIFKAN FORMULIR INI? (TRIGGER CONDITIONS)
Formulir ini otomatis diaktifkan oleh AI DaraBaru pada kondisi berikut:
- Pendataan warga yang belum terpenuhi hak 6 layanan dasar wajib Pemkot Tangerang (Pendidikan, Kesehatan, Pekerjaan Umum, Perumahan, Trantibum, Sosial).
- Pemutakhiran target capaian SPM Kota Tangerang tahunan.

---

### 3. SKEMA DATA JSON (DATABASE FIELDS FOR AI)
Ketika kader menginput data via suara (voice note), foto formulir kertas, atau chat teks WhatsApp, AI wajib mengekstrak dan memvalidasi struktur data berikut:

```json
{
  "form_type": "PEMKOT_TANGERANG_6_SPM",
  "wilayah": "KELURAHAN_CIPONDOH_INDAH",
  "blok_rw": "BLOK_D_RW_03",
  "indikator_6_spm": {
    "1_pendidikan": { "anak_usia_7_15_putus_sekolah": 2, "anak_usia_5_6_belum_paud": 1 },
    "2_kesehatan": { "bumil_kurang_anc": 1, "penderita_hipertensi_belum_obat": 7, "odgj_terlantar": 0 },
    "3_pekerjaan_umum": { "rumah_belum_akses_air_minum_layak": 3, "akses_sanitasi_tidak_layak": 4 },
    "4_perumahan_rakyat": { "rumah_tidak_layak_huni_rtlh": 2 },
    "5_trantibum": { "rawan_banjir_genangan": true, "rawan_kebakaran": false },
    "6_sosial": { "lansia_terlantar_butuh_bantuan": 1, "penyandang_disabilitas_berat": 1 }
  },
  "usulan_anggaran_pokir": ["BEDAH_RUMAH_RTLH", "PERBAIKAN_DRAINASE_PU", "BEASISWA_TANGERANG_CERDAS"]
}
```

---

### 4. INSTRUKSI PENGISIAN OTOMATIS OLEH AI (SYSTEM PROMPT RULE)
1. Petakan 6 pilar SPM ke wilayah RT/RW.
2. Tampilkan dashboard merah/kuning/hijau capaian SPM untuk Kasi Kemas dan Lurah.
3. Jadikan bahan proposal Pokir Dewan RI/DPRD Kota Tangerang.

---

### 5. ALUR CETAK FISIK & EKSPOR LAPORAN
1. **Penyimpanan Digital:** Data tersimpan aman di tabel PostgreSQL DaraBaru (`kader_verifikator` tenant).
2. **Cetak Gratis di Rumah DaraBaru:** Kader dapat memilih menu *"Cetak Laporan Resmi"* di aplikasi DaraBaru. Dokumen PDF ter-generate otomatis dan dikirim langsung ke printer Rumah DaraBaru RW 03 untuk tanda tangan basah.
3. **Ekspor Excel ke Kelurahan:** Setiap akhir bulan (tanggal 25), sistem otomatis meng-generate rekapitulasi berformat Excel sesuai format resmi dinas untuk dikirim via WhatsApp ke Kasi Kemas / Bidan Kelurahan.
