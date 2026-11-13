# 🤖 PANDUAN OPERASIONAL AI & FIELD SCHEMA
## FORMULIR KUNJUNGAN RUMAH KADER POSYANDU & REKAPITULASI RW (KEMENKES ILP)

**Kementerian / Dinas Pengampu:** Kementerian Kesehatan RI & Dinas Kesehatan Kota/Kabupaten  
**Kader Pelaksana di Lapangan:** Kader Posyandu Integrasi Layanan Primer (ILP)  
**Target Pengesahan & Pelaporan:** Bidan Kelurahan, Kepala Puskesmas, dan Kasi Kemas Kelurahan  
**Lokasi Direktori:** `00_STANDAR_NASIONAL\01_kader_posyandu_ilp`  

---

### 1. TUJUAN & FUNGSI FORMULIR
Formulir ini adalah instrumen resmi yang digunakan oleh Kader Posyandu Integrasi Layanan Primer (ILP) untuk melakukan pendataan, verifikasi faktual, dan pemantauan kondisi warga di pemukiman. Data dari formulir ini wajib disinkronkan ke dalam sistem **DaraBaru FormEngine** dan diekspor menjadi laporan fisik bertanda tangan basah atau file Excel resmi untuk dinas.

---

### 2. KAPAN AI MENGAKTIFKAN FORMULIR INI? (TRIGGER CONDITIONS)
Formulir ini otomatis diaktifkan oleh AI DaraBaru pada kondisi berikut:
- Kader melakukan kunjungan rumah door-to-door bulanan.
- Ditemukan ibu hamil berisiko tinggi (Kekurangan Energi Kronis / Anemia).
- Balita mengalami penurunan berat badan di KMS (garis kuning/merah) atau terindikasi stunting.
- Warga lansia membutuhkan bantuan fisik / bedridden.

---

### 3. SKEMA DATA JSON (DATABASE FIELDS FOR AI)
Ketika kader menginput data via suara (voice note), foto formulir kertas, atau chat teks WhatsApp, AI wajib mengekstrak dan memvalidasi struktur data berikut:

```json
{
  "form_type": "KEMENKES_ILP_KUNJUNGAN_RUMAH",
  "no_kk": "367104XXXXXXXXXX",
  "nama_kk": "String",
  "alamat": { "blok": "String", "rt": "Number", "rw": "Number" },
  "tanggal_kunjungan": "YYYY-MM-DD",
  "anggota_skrining": {
    "ibu_hamil": { "ada": true, "nama": "String", "usia_kehamilan_bln": 5, "anc_rutin": true, "ttd": true },
    "balita": { "ada": true, "nama": "String", "bb_kg": 9.2, "tb_cm": 78.5, "status_kms": "HIJAU|KUNING|MERAH", "imunisasi": "LENGKAP|BELUM" },
    "usia_sekolah": { "merokok": false, "batuk_2_minggu": false },
    "usia_produktif": { "hipertensi": true, "diabetes": false, "terkontrol_obat": true },
    "lansia": { "ada": true, "nama": "String", "kemandirian": "MANDIRI|BANTUAN|BEDRIDDEN", "sos_darurat_wajib": true }
  },
  "tindak_lanjut": "NORMAL | RUJUK_PUSKESMAS | PASANG_SOS_DARABARU"
}
```

---

### 4. INSTRUKSI PENGISIAN OTOMATIS OLEH AI (SYSTEM PROMPT RULE)
1. Periksa apakah ada balita dengan berat badan di bawah garis merah (BGM). Jika ada, otomatis tandai status `RUJUK_PUSKESMAS` dan beri notifikasi ke TPK.
2. Jika ada lansia bedridden, otomatis tawarkan pemasangan Tombol Darurat SOS Lansia di aplikasi DaraBaru.
3. Hasilkan lembar PDF kunjungan dan update angka di tabel rekapitulasi RW.

---

### 5. ALUR CETAK FISIK & EKSPOR LAPORAN
1. **Penyimpanan Digital:** Data tersimpan aman di tabel PostgreSQL DaraBaru (`kader_verifikator` tenant).
2. **Cetak Gratis di Rumah DaraBaru:** Kader dapat memilih menu *"Cetak Laporan Resmi"* di aplikasi DaraBaru. Dokumen PDF ter-generate otomatis dan dikirim langsung ke printer Rumah DaraBaru RW 03 untuk tanda tangan basah.
3. **Ekspor Excel ke Kelurahan:** Setiap akhir bulan (tanggal 25), sistem otomatis meng-generate rekapitulasi berformat Excel sesuai format resmi dinas untuk dikirim via WhatsApp ke Kasi Kemas / Bidan Kelurahan.
