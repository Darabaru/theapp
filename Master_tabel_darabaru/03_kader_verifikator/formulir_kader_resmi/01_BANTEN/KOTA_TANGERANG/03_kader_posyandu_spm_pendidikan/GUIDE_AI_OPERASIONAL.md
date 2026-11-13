# 🤖 PANDUAN OPERASIONAL AI & FIELD SCHEMA
## DAFTAR ISIAN PESERTA POSYANDU SPM PENDIDIKAN (+ FOTO BUKTI)

**Kementerian / Dinas Pengampu:** Dinas Pendidikan Kota Tangerang & Tim Penggerak PKK  
**Kader Pelaksana di Lapangan:** Kader SPM Pendidikan & Kader Posyandu Remaja  
**Target Pengesahan & Pelaporan:** Dinas Pendidikan Kota Tangerang & Koordinator SPM Kelurahan  
**Lokasi Direktori:** `01_BANTEN\KOTA_TANGERANG\03_kader_posyandu_spm_pendidikan`  

---

### 1. TUJUAN & FUNGSI FORMULIR
Formulir ini adalah instrumen resmi yang digunakan oleh Kader SPM Pendidikan & Kader Posyandu Remaja untuk melakukan pendataan, verifikasi faktual, dan pemantauan kondisi warga di pemukiman. Data dari formulir ini wajib disinkronkan ke dalam sistem **DaraBaru FormEngine** dan diekspor menjadi laporan fisik bertanda tangan basah atau file Excel resmi untuk dinas.

---

### 2. KAPAN AI MENGAKTIFKAN FORMULIR INI? (TRIGGER CONDITIONS)
Formulir ini otomatis diaktifkan oleh AI DaraBaru pada kondisi berikut:
- Ditemukan anak usia 7-18 tahun yang putus sekolah (DO), rawan DO, atau ijazah tertahan di swasta.
- Pengajuan beasiswa Tangerang Cerdas atau program kejar paket PKBM.

---

### 3. SKEMA DATA JSON (DATABASE FIELDS FOR AI)
Ketika kader menginput data via suara (voice note), foto formulir kertas, atau chat teks WhatsApp, AI wajib mengekstrak dan memvalidasi struktur data berikut:

```json
{
  "form_type": "SPM_PENDIDIKAN_INDIVIDU",
  "nik_anak": "367104XXXXXXXXXX",
  "nama_anak": "String",
  "usia": 14,
  "status_sekolah": "BELUM_PERNAH | AKTIF | RAWAN_DO | PUTUS_SEKOLAH | LULUS_TIDAK_LANJUT",
  "sekolah_asal": "String",
  "alasan_do": "BIAYA | IJAZAH_TERTAHAN | BEKERJA | ZONASI | NIKAH_DINI | ABK",
  "lampiran_foto": {
    "foto_kk_akta": "URL_IMAGE_1",
    "foto_anak_ortu": "URL_IMAGE_2",
    "foto_rumah": "URL_IMAGE_3",
    "foto_raport_ijazah": "URL_IMAGE_4"
  },
  "rekomendasi": "BEASISWA_TANGERANG_CERDAS | ADVOKASI_IJAZAH | PAKET_B"
}
```

---

### 4. INSTRUKSI PENGISIAN OTOMATIS OLEH AI (SYSTEM PROMPT RULE)
1. Validasi foto lampiran: pastikan 4 foto bukti lapangan terunggah sempurna.
2. Susun berkas individu 2 halaman (Halaman 1 data isian, Halaman 2 foto bukti).
3. Kirimkan laporan ke antrean print Rumah DaraBaru.

---

### 5. ALUR CETAK FISIK & EKSPOR LAPORAN
1. **Penyimpanan Digital:** Data tersimpan aman di tabel PostgreSQL DaraBaru (`kader_verifikator` tenant).
2. **Cetak Gratis di Rumah DaraBaru:** Kader dapat memilih menu *"Cetak Laporan Resmi"* di aplikasi DaraBaru. Dokumen PDF ter-generate otomatis dan dikirim langsung ke printer Rumah DaraBaru RW 03 untuk tanda tangan basah.
3. **Ekspor Excel ke Kelurahan:** Setiap akhir bulan (tanggal 25), sistem otomatis meng-generate rekapitulasi berformat Excel sesuai format resmi dinas untuk dikirim via WhatsApp ke Kasi Kemas / Bidan Kelurahan.
