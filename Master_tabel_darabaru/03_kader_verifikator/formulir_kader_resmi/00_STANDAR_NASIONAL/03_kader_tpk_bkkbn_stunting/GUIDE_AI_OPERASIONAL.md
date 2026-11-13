# 🤖 PANDUAN OPERASIONAL AI & FIELD SCHEMA
## FORMULIR PENDAMPINGAN TIM PENDAMPING KELUARGA (TPK BKKBN STUNTING)

**Kementerian / Dinas Pengampu:** Badan Kependudukan dan Keluarga Berencana Nasional (BKKBN) & DP3AP2KB  
**Kader Pelaksana di Lapangan:** Tim Pendamping Keluarga (Bidan Kelurahan + Kader PKK + Kader KB)  
**Target Pengesahan & Pelaporan:** Penyuluh KB (PKB) Kecamatan & Satgas Stunting Kota Tangerang  
**Lokasi Direktori:** `00_STANDAR_NASIONAL\03_kader_tpk_bkkbn_stunting`  

---

### 1. TUJUAN & FUNGSI FORMULIR
Formulir ini adalah instrumen resmi yang digunakan oleh Tim Pendamping Keluarga (Bidan Kelurahan + Kader PKK + Kader KB) untuk melakukan pendataan, verifikasi faktual, dan pemantauan kondisi warga di pemukiman. Data dari formulir ini wajib disinkronkan ke dalam sistem **DaraBaru FormEngine** dan diekspor menjadi laporan fisik bertanda tangan basah atau file Excel resmi untuk dinas.

---

### 2. KAPAN AI MENGAKTIFKAN FORMULIR INI? (TRIGGER CONDITIONS)
Formulir ini otomatis diaktifkan oleh AI DaraBaru pada kondisi berikut:
- Calon Pengantin (Catin) mendaftar pernikahan di KUA/Kelurahan.
- Ditemukan Ibu Hamil dengan LILA (Lingkar Lengan Atas) < 23.5 cm (risiko KEK).
- Bayi Usia 0–23 Bulan (Baduta) dengan tinggi badan di bawah standar WHO.

---

### 3. SKEMA DATA JSON (DATABASE FIELDS FOR AI)
Ketika kader menginput data via suara (voice note), foto formulir kertas, atau chat teks WhatsApp, AI wajib mengekstrak dan memvalidasi struktur data berikut:

```json
{
  "form_type": "BKKBN_TPK_STUNTING",
  "kategori_sasaran": "CATIN | BUMIL | BIFAS | BADUTA_0_23_BLN",
  "nik_sasaran": "367104XXXXXXXXXX",
  "nama_sasaran": "String",
  "nik_pasangan": "367104XXXXXXXXXX",
  "antropometri": {
    "hb_catin": 11.5,
    "lila_bumil_cm": 22.0,
    "bb_baduta_kg": 7.1,
    "tb_baduta_cm": 68.0,
    "z_score": -2.4
  },
  "risiko_stunting": true,
  "intervensi": ["TABLET_TAMBAH_DARAH", "PMT_PANGAN_GIZI_DARABARU", "RUJUKAN_FASKES"]
}
```

---

### 4. INSTRUKSI PENGISIAN OTOMATIS OLEH AI (SYSTEM PROMPT RULE)
1. Deteksi Z-Score tinggi badan baduta: jika Z-Score < -2 SD, otomatis tandai `RISIKO_STUNTING_TINGGI`.
2. Alokasikan paket bantuan pangan gizi telur/susu ke akun DaraBaru ibu balita.
3. Rekap ke format laporan bulanan Elsimil BKKBN.

---

### 5. ALUR CETAK FISIK & EKSPOR LAPORAN
1. **Penyimpanan Digital:** Data tersimpan aman di tabel PostgreSQL DaraBaru (`kader_verifikator` tenant).
2. **Cetak Gratis di Rumah DaraBaru:** Kader dapat memilih menu *"Cetak Laporan Resmi"* di aplikasi DaraBaru. Dokumen PDF ter-generate otomatis dan dikirim langsung ke printer Rumah DaraBaru RW 03 untuk tanda tangan basah.
3. **Ekspor Excel ke Kelurahan:** Setiap akhir bulan (tanggal 25), sistem otomatis meng-generate rekapitulasi berformat Excel sesuai format resmi dinas untuk dikirim via WhatsApp ke Kasi Kemas / Bidan Kelurahan.
