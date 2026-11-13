# 🤖 PANDUAN OPERASIONAL AI & FIELD SCHEMA
## MONITORING 5 PILAR STBM RUMAH SEHAT KOTA TANGERANG

**Kementerian / Dinas Pengampu:** Dinas Kesehatan Kota Tangerang & Puskesmas Cipondoh  
**Kader Pelaksana di Lapangan:** Kader Kesling (Kesehatan Lingkungan) Posyandu RW  
**Target Pengesahan & Pelaporan:** Sanitarian Puskesmas Cipondoh & Kasie Kemas  
**Lokasi Direktori:** `01_BANTEN\KOTA_TANGERANG\02_kader_stbm_rumah_sehat`  

---

### 1. TUJUAN & FUNGSI FORMULIR
Formulir ini adalah instrumen resmi yang digunakan oleh Kader Kesling (Kesehatan Lingkungan) Posyandu RW untuk melakukan pendataan, verifikasi faktual, dan pemantauan kondisi warga di pemukiman. Data dari formulir ini wajib disinkronkan ke dalam sistem **DaraBaru FormEngine** dan diekspor menjadi laporan fisik bertanda tangan basah atau file Excel resmi untuk dinas.

---

### 2. KAPAN AI MENGAKTIFKAN FORMULIR INI? (TRIGGER CONDITIONS)
Formulir ini otomatis diaktifkan oleh AI DaraBaru pada kondisi berikut:
- Survei sanitasi lingkungan berkala kelurahan sehat.
- Usulan intervensi bantuan tangki septik komunal atau bedah drainase.

---

### 3. SKEMA DATA JSON (DATABASE FIELDS FOR AI)
Ketika kader menginput data via suara (voice note), foto formulir kertas, atau chat teks WhatsApp, AI wajib mengekstrak dan memvalidasi struktur data berikut:

```json
{
  "form_type": "STBM_TANGERANG_5_PILAR",
  "nama_kk": "String",
  "alamat": "Blok D RT 02/03",
  "pilar_1_stop_babs": "LOLOS | GAGAL",
  "pilar_2_ctps": "LOLOS | GAGAL",
  "pilar_3_pamm_rt": "LOLOS | GAGAL",
  "pilar_4_psrt_sampah": "LOLOS | GAGAL",
  "pilar_5_spal_limbah": "LOLOS | GAGAL",
  "status_akhir": "RUMAH_SEHAT | BELUM_SEHAT",
  "rekomendasi_pokir": "PEMBANGUNAN_SEPTIC_TANK | PERBAIKAN_GOT"
}
```

---

### 4. INSTRUKSI PENGISIAN OTOMATIS OLEH AI (SYSTEM PROMPT RULE)
1. Catat status 5 pilar per rumah.
2. Buat peta sebaran rumah belum ber-septic-tank di Blok D Cipondoh Indah.
3. Hasilkan file ekspor Excel resmi format Dinkes Kota Tangerang.

---

### 5. ALUR CETAK FISIK & EKSPOR LAPORAN
1. **Penyimpanan Digital:** Data tersimpan aman di tabel PostgreSQL DaraBaru (`kader_verifikator` tenant).
2. **Cetak Gratis di Rumah DaraBaru:** Kader dapat memilih menu *"Cetak Laporan Resmi"* di aplikasi DaraBaru. Dokumen PDF ter-generate otomatis dan dikirim langsung ke printer Rumah DaraBaru RW 03 untuk tanda tangan basah.
3. **Ekspor Excel ke Kelurahan:** Setiap akhir bulan (tanggal 25), sistem otomatis meng-generate rekapitulasi berformat Excel sesuai format resmi dinas untuk dikirim via WhatsApp ke Kasi Kemas / Bidan Kelurahan.
