# 🤖 PANDUAN OPERASIONAL AI & FIELD SCHEMA
## KARTU PEMERIKSAAN JENTIK NYAMUK (PJB) & REKAPITULASI ABJ

**Kementerian / Dinas Pengampu:** Kementerian Kesehatan RI & Seksi P2P Dinas Kesehatan  
**Kader Pelaksana di Lapangan:** Kader Jumantik (Juru Pemantau Jentik) RW  
**Target Pengesahan & Pelaporan:** Sanitarian Puskesmas Cipondoh & Kasie Kemas Kelurahan  
**Lokasi Direktori:** `00_STANDAR_NASIONAL\05_kader_jumantik`  

---

### 1. TUJUAN & FUNGSI FORMULIR
Formulir ini adalah instrumen resmi yang digunakan oleh Kader Jumantik (Juru Pemantau Jentik) RW untuk melakukan pendataan, verifikasi faktual, dan pemantauan kondisi warga di pemukiman. Data dari formulir ini wajib disinkronkan ke dalam sistem **DaraBaru FormEngine** dan diekspor menjadi laporan fisik bertanda tangan basah atau file Excel resmi untuk dinas.

---

### 2. KAPAN AI MENGAKTIFKAN FORMULIR INI? (TRIGGER CONDITIONS)
Formulir ini otomatis diaktifkan oleh AI DaraBaru pada kondisi berikut:
- Kegiatan rutin PSN (Pemberantasan Sarang Nyamuk) setiap Jumat pagi.
- Laporan kasus Demam Berdarah Dengue (DBD) di salah satu blok pemukiman.

---

### 3. SKEMA DATA JSON (DATABASE FIELDS FOR AI)
Ketika kader menginput data via suara (voice note), foto formulir kertas, atau chat teks WhatsApp, AI wajib mengekstrak dan memvalidasi struktur data berikut:

```json
{
  "form_type": "KEMENKES_JUMANTIK_PJB",
  "tanggal_pemeriksaan": "YYYY-MM-DD",
  "rt_rw": "01/03",
  "total_rumah_diperiksa": 25,
  "rumah_positif_jentik": [
    { "no_rumah": "Blok D No 14", "pemilik": "String", "lokasi_jentik": "BAK_MANDI | POT_BUNGA | DISPENSER | PENAMPUNGAN_AIR" }
  ],
  "angka_bebas_jentik_abj": 96.0
}
```

---

### 4. INSTRUKSI PENGISIAN OTOMATIS OLEH AI (SYSTEM PROMPT RULE)
1. Hitung Angka Bebas Jentik (ABJ) otomatis: `(Rumah Negatif / Total Diperiksa) * 100%`.
2. Jika ABJ < 95%, beri sinyal peringatan waspada DBD ke grup WhatsApp RW dan Puskesmas.
3. Kirim notifikasi rekomendasi abate/fogging ke Kasie Trantib Kelurahan.

---

### 5. ALUR CETAK FISIK & EKSPOR LAPORAN
1. **Penyimpanan Digital:** Data tersimpan aman di tabel PostgreSQL DaraBaru (`kader_verifikator` tenant).
2. **Cetak Gratis di Rumah DaraBaru:** Kader dapat memilih menu *"Cetak Laporan Resmi"* di aplikasi DaraBaru. Dokumen PDF ter-generate otomatis dan dikirim langsung ke printer Rumah DaraBaru RW 03 untuk tanda tangan basah.
3. **Ekspor Excel ke Kelurahan:** Setiap akhir bulan (tanggal 25), sistem otomatis meng-generate rekapitulasi berformat Excel sesuai format resmi dinas untuk dikirim via WhatsApp ke Kasi Kemas / Bidan Kelurahan.
