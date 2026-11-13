# 🤖 PANDUAN OPERASIONAL AI & FIELD SCHEMA
## FORMULIR VERIFIKASI BEDAH RUMAH / RTLH KOTA TANGERANG

**Kementerian / Dinas Pengampu:** Dinas Perumahan dan Permukiman (Perkim) Kota Tangerang  
**Kader Pelaksana di Lapangan:** Kader Pokja IV PKK & Tim Bedah Rumah Kelurahan  
**Target Pengesahan & Pelaporan:** Dinas Perkim Kota Tangerang & Fraksi DPRD/DPR RI (Pokir)  
**Lokasi Direktori:** `01_BANTEN\KOTA_TANGERANG\04_kader_rtlh_bedah_rumah`  

---

### 1. TUJUAN & FUNGSI FORMULIR
Formulir ini adalah instrumen resmi yang digunakan oleh Kader Pokja IV PKK & Tim Bedah Rumah Kelurahan untuk melakukan pendataan, verifikasi faktual, dan pemantauan kondisi warga di pemukiman. Data dari formulir ini wajib disinkronkan ke dalam sistem **DaraBaru FormEngine** dan diekspor menjadi laporan fisik bertanda tangan basah atau file Excel resmi untuk dinas.

---

### 2. KAPAN AI MENGAKTIFKAN FORMULIR INI? (TRIGGER CONDITIONS)
Formulir ini otomatis diaktifkan oleh AI DaraBaru pada kondisi berikut:
- Pengusulan rumah warga tidak layak huni untuk program Bedah Rumah APBD / Pokir Dewan.
- Verifikasi fisik kondisi atap, lantai, dan dinding rumah reyot.

---

### 3. SKEMA DATA JSON (DATABASE FIELDS FOR AI)
Ketika kader menginput data via suara (voice note), foto formulir kertas, atau chat teks WhatsApp, AI wajib mengekstrak dan memvalidasi struktur data berikut:

```json
{
  "form_type": "PERKIM_RTLH_BEDAH_RUMAH",
  "nik_pemilik": "367104XXXXXXXXXX",
  "nama_pemilik": "String",
  "alamat": "Blok D RT 04/RW 03",
  "legalitas_tanah": "SERTIFIKAT_HAK_MILIK | AKTA_JUAL_BELI | GIRIK_TIDAK_SENGKETA",
  "kondisi_kerusakan": {
    "atap": "BOCOR_PARAH_KAYU_LAPUK",
    "dinding": "BILIK_BAMBU_REOT_SENG_BEKAS",
    "lantai": "TANAH_SEMEN_HANCUR"
  },
  "estimasi_bantuan_diperlukan": 25000000,
  "sumber_usulan": "POKIR_DEWAN_RI | APBD_KOTA_TANGERANG"
}
```

---

### 4. INSTRUKSI PENGISIAN OTOMATIS OLEH AI (SYSTEM PROMPT RULE)
1. Pastikan tanah tidak sengketa (syarat mutlak bedah rumah).
2. Susun proposal bedah rumah lengkap dengan foto fisik dan estimasi anggaran Rp 25 Juta per unit.
3. Masukkan ke portofolio Pokir Dewan RI sponsor.

---

### 5. ALUR CETAK FISIK & EKSPOR LAPORAN
1. **Penyimpanan Digital:** Data tersimpan aman di tabel PostgreSQL DaraBaru (`kader_verifikator` tenant).
2. **Cetak Gratis di Rumah DaraBaru:** Kader dapat memilih menu *"Cetak Laporan Resmi"* di aplikasi DaraBaru. Dokumen PDF ter-generate otomatis dan dikirim langsung ke printer Rumah DaraBaru RW 03 untuk tanda tangan basah.
3. **Ekspor Excel ke Kelurahan:** Setiap akhir bulan (tanggal 25), sistem otomatis meng-generate rekapitulasi berformat Excel sesuai format resmi dinas untuk dikirim via WhatsApp ke Kasi Kemas / Bidan Kelurahan.
