# 🤖 PANDUAN OPERASIONAL AI & FIELD SCHEMA
## INSTRUMEN PENDATAAN KELUARGA SATU PINTU CARIK JAKARTA

**Kementerian / Dinas Pengampu:** Dinas PPAPP Provinsi DKI Jakarta & Bappeda DKI  
**Kader Pelaksana di Lapangan:** Kader Dasa Wisma PKK Provinsi DKI Jakarta  
**Target Pengesahan & Pelaporan:** Lurah, Camat se-DKI Jakarta, dan Gubernur DKI  
**Lokasi Direktori:** `02_DKI_JAKARTA\PROVINSI_DKI\01_kader_carik_jakarta_dasawisma`  

---

### 1. TUJUAN & FUNGSI FORMULIR
Formulir ini adalah instrumen resmi yang digunakan oleh Kader Dasa Wisma PKK Provinsi DKI Jakarta untuk melakukan pendataan, verifikasi faktual, dan pemantauan kondisi warga di pemukiman. Data dari formulir ini wajib disinkronkan ke dalam sistem **DaraBaru FormEngine** dan diekspor menjadi laporan fisik bertanda tangan basah atau file Excel resmi untuk dinas.

---

### 2. KAPAN AI MENGAKTIFKAN FORMULIR INI? (TRIGGER CONDITIONS)
Formulir ini otomatis diaktifkan oleh AI DaraBaru pada kondisi berikut:
- Pendataan terpadu tahunan seluruh warga DKI Jakarta.
- Skrining multi-sektor (kependudukan, kesehatan, pendidikan, bansos KLJ/KPDJ).

---

### 3. SKEMA DATA JSON (DATABASE FIELDS FOR AI)
Ketika kader menginput data via suara (voice note), foto formulir kertas, atau chat teks WhatsApp, AI wajib mengekstrak dan memvalidasi struktur data berikut:

```json
{
  "form_type": "DKI_CARIK_JAKARTA_DASAWISMA",
  "nomor_bangunan": "String",
  "nik_kepala": "317XXXXXXXXXXXXX",
  "status_kesejahteraan": "DESIL_1 | DESIL_2 | DESIL_3 | DESIL_4",
  "bansos_dki": ["KJP_PLUS", "KLJ_LANSIA", "KPDJ_DISABILITAS", "KARTU_ANAK_JAKARTA"]
}
```

---

### 4. INSTRUKSI PENGISIAN OTOMATIS OLEH AI (SYSTEM PROMPT RULE)
1. Kompatibel penuh dengan skema Dasawisma DKI Jakarta untuk ekspansi DaraBaru ke Jakarta Barat/Selatan.
2. Hasilkan laporan siap ekspor ke sistem Carik Jakarta.

---

### 5. ALUR CETAK FISIK & EKSPOR LAPORAN
1. **Penyimpanan Digital:** Data tersimpan aman di tabel PostgreSQL DaraBaru (`kader_verifikator` tenant).
2. **Cetak Gratis di Rumah DaraBaru:** Kader dapat memilih menu *"Cetak Laporan Resmi"* di aplikasi DaraBaru. Dokumen PDF ter-generate otomatis dan dikirim langsung ke printer Rumah DaraBaru RW 03 untuk tanda tangan basah.
3. **Ekspor Excel ke Kelurahan:** Setiap akhir bulan (tanggal 25), sistem otomatis meng-generate rekapitulasi berformat Excel sesuai format resmi dinas untuk dikirim via WhatsApp ke Kasi Kemas / Bidan Kelurahan.
