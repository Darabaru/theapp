# 🤖 PANDUAN OPERASIONAL AI & FIELD SCHEMA
## VERIFIKASI FAKTUALL KELAYAKAN KJP PLUS & KJMU DKI JAKARTA

**Kementerian / Dinas Pengampu:** Dinas Pendidikan Provinsi DKI Jakarta & UPT P4OP  
**Kader Pelaksana di Lapangan:** Kader PKK / Tim Pendamping Sosial Sekolah  
**Target Pengesahan & Pelaporan:** Dinas Pendidikan DKI Jakarta & Bank DKI  
**Lokasi Direktori:** `02_DKI_JAKARTA\PROVINSI_DKI\02_kader_kjp_plus_pendidikan`  

---

### 1. TUJUAN & FUNGSI FORMULIR
Formulir ini adalah instrumen resmi yang digunakan oleh Kader PKK / Tim Pendamping Sosial Sekolah untuk melakukan pendataan, verifikasi faktual, dan pemantauan kondisi warga di pemukiman. Data dari formulir ini wajib disinkronkan ke dalam sistem **DaraBaru FormEngine** dan diekspor menjadi laporan fisik bertanda tangan basah atau file Excel resmi untuk dinas.

---

### 2. KAPAN AI MENGAKTIFKAN FORMULIR INI? (TRIGGER CONDITIONS)
Formulir ini otomatis diaktifkan oleh AI DaraBaru pada kondisi berikut:
- Pendaftaran dan verifikasi ulang penerima Kartu Jakarta Pintar (KJP Plus) dan Kartu Jakarta Mahasiswa Unggul (KJMU).

---

### 3. SKEMA DATA JSON (DATABASE FIELDS FOR AI)
Ketika kader menginput data via suara (voice note), foto formulir kertas, atau chat teks WhatsApp, AI wajib mengekstrak dan memvalidasi struktur data berikut:

```json
{
  "form_type": "DKI_VERVAL_KJP_PLUS",
  "nik_siswa": "317XXXXXXXXXXXXX",
  "nama_siswa": "String",
  "nama_sekolah": "String",
  "rekomendasi_kelayakan": "LAYAK_TERIMA | TIDAK_LAYAK_MAMPU"
}
```

---

### 4. INSTRUKSI PENGISIAN OTOMATIS OLEH AI (SYSTEM PROMPT RULE)
1. Lakukan verifikasi faktual lapangan apakah siswa benar-benar dari keluarga tidak mampu.
2. Hasilkan surat keterangan verifikasi kelurahan untuk Bank DKI.

---

### 5. ALUR CETAK FISIK & EKSPOR LAPORAN
1. **Penyimpanan Digital:** Data tersimpan aman di tabel PostgreSQL DaraBaru (`kader_verifikator` tenant).
2. **Cetak Gratis di Rumah DaraBaru:** Kader dapat memilih menu *"Cetak Laporan Resmi"* di aplikasi DaraBaru. Dokumen PDF ter-generate otomatis dan dikirim langsung ke printer Rumah DaraBaru RW 03 untuk tanda tangan basah.
3. **Ekspor Excel ke Kelurahan:** Setiap akhir bulan (tanggal 25), sistem otomatis meng-generate rekapitulasi berformat Excel sesuai format resmi dinas untuk dikirim via WhatsApp ke Kasi Kemas / Bidan Kelurahan.
