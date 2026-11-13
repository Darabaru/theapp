# 🤖 PANDUAN OPERASIONAL AI & FIELD SCHEMA
## FORMULIR PENDATAAN PENERIMA BANSOS & VERVAL DTKS (KEMENSOS)

**Kementerian / Dinas Pengampu:** Kementerian Sosial RI & Dinas Sosial Kota Tangerang  
**Kader Pelaksana di Lapangan:** Kader PSM (Pekerja Sosial Masyarakat) & Pendamping PKH  
**Target Pengesahan & Pelaporan:** TKSK Kecamatan, Kasi Kemas Kelurahan, dan Dinas Sosial  
**Lokasi Direktori:** `00_STANDAR_NASIONAL\02_kader_psm_pkh_bansos`  

---

### 1. TUJUAN & FUNGSI FORMULIR
Formulir ini adalah instrumen resmi yang digunakan oleh Kader PSM (Pekerja Sosial Masyarakat) & Pendamping PKH untuk melakukan pendataan, verifikasi faktual, dan pemantauan kondisi warga di pemukiman. Data dari formulir ini wajib disinkronkan ke dalam sistem **DaraBaru FormEngine** dan diekspor menjadi laporan fisik bertanda tangan basah atau file Excel resmi untuk dinas.

---

### 2. KAPAN AI MENGAKTIFKAN FORMULIR INI? (TRIGGER CONDITIONS)
Formulir ini otomatis diaktifkan oleh AI DaraBaru pada kondisi berikut:
- Warga mengajukan permohonan bantuan sosial atau voucher sembako di aplikasi DaraBaru.
- Kader PSM melakukan verifikasi faktual lapangan (ground check) kondisi kemiskinan.
- Pemutakhiran berkala DTKS semesteran kelurahan.

---

### 3. SKEMA DATA JSON (DATABASE FIELDS FOR AI)
Ketika kader menginput data via suara (voice note), foto formulir kertas, atau chat teks WhatsApp, AI wajib mengekstrak dan memvalidasi struktur data berikut:

```json
{
  "form_type": "KEMENSOS_VERVAL_DTKS",
  "no_kk": "367104XXXXXXXXXX",
  "nik_kepala": "367104XXXXXXXXXX",
  "nama_kepala": "String",
  "whatsapp": "String",
  "domisili": { "blok": "String", "rt": "Number", "rw": "Number" },
  "indikator_rumah": {
    "status_penguasaan": "MILIK_SENDIRI | SEWA_KONTRAK | MENUMPANG | LIAR",
    "luas_lantai_per_orang": "SEMPIT_KURANG_8M2 | CUKUP",
    "jenis_lantai": "TANAH | SEMEN | KERAMIK_RUSAK | KERAMIK_BAIK",
    "jenis_dinding": "BAMBU_SENG | TRIPLEK_KAYU | TEMBOK_UNPLASTERED | TEMBOK_BAIK",
    "daya_listrik": "NON_PLN | 450VA | 900VA | DIATAS_900VA",
    "jamban_bab": "BABS_KALI | BERSAMA | SENDIRI_SEPTIC_TANK",
    "bahan_bakar": "KAYU_MINYAK | GAS_3KG | GAS_12KG"
  },
  "ekonomi": {
    "pekerjaan": "String",
    "penghasilan_bln": "KURANG_1JT | 1JT_SD_2JT | DIATAS_2.5JT",
    "jumlah_tanggungan": "Number"
  },
  "bansos_sebelumnya": ["PKH", "BPNT", "PBI_BPJS", "TIDAK_ADA"],
  "skor_kelayakan_darabaru": "LAYAK_PRIORITAS_1 | LAYAK_PRIORITAS_2 | MAMPU"
}
```

---

### 4. INSTRUKSI PENGISIAN OTOMATIS OLEH AI (SYSTEM PROMPT RULE)
1. Hitung skor kemiskinan: jika daya listrik <= 450 VA, penghasilan < Rp 1 Juta, dan jamban BABS, otomatis tetapkan `LAYAK_PRIORITAS_1`.
2. Terbitkan voucher sembako digital DaraBaru yang terkunci ke NIK kepala keluarga.
3. Masukkan data ke antrean ekspor file DTKS Excel resmi kelurahan.

---

### 5. ALUR CETAK FISIK & EKSPOR LAPORAN
1. **Penyimpanan Digital:** Data tersimpan aman di tabel PostgreSQL DaraBaru (`kader_verifikator` tenant).
2. **Cetak Gratis di Rumah DaraBaru:** Kader dapat memilih menu *"Cetak Laporan Resmi"* di aplikasi DaraBaru. Dokumen PDF ter-generate otomatis dan dikirim langsung ke printer Rumah DaraBaru RW 03 untuk tanda tangan basah.
3. **Ekspor Excel ke Kelurahan:** Setiap akhir bulan (tanggal 25), sistem otomatis meng-generate rekapitulasi berformat Excel sesuai format resmi dinas untuk dikirim via WhatsApp ke Kasi Kemas / Bidan Kelurahan.
