# 🤖 PANDUAN OPERASIONAL AI & FIELD SCHEMA
## BUKU CATATAN DATA WARGA DASA WISMA (TP-PKK KEMENDAGRI)

**Kementerian / Dinas Pengampu:** Kementerian Dalam Negeri RI & Tim Penggerak PKK  
**Kader Pelaksana di Lapangan:** Kader Dasa Wisma (Dawis) RT  
**Target Pengesahan & Pelaporan:** Ketua Pokja PKK RW & Ketua TP-PKK Kelurahan  
**Lokasi Direktori:** `00_STANDAR_NASIONAL\04_kader_dasawisma_pkk`  

---

### 1. TUJUAN & FUNGSI FORMULIR
Formulir ini adalah instrumen resmi yang digunakan oleh Kader Dasa Wisma (Dawis) RT untuk melakukan pendataan, verifikasi faktual, dan pemantauan kondisi warga di pemukiman. Data dari formulir ini wajib disinkronkan ke dalam sistem **DaraBaru FormEngine** dan diekspor menjadi laporan fisik bertanda tangan basah atau file Excel resmi untuk dinas.

---

### 2. KAPAN AI MENGAKTIFKAN FORMULIR INI? (TRIGGER CONDITIONS)
Formulir ini otomatis diaktifkan oleh AI DaraBaru pada kondisi berikut:
- Pemutakhiran buku catatan keluarga Dasa Wisma per 10–20 rumah tahunan.
- Adanya perpindahan warga, kelahiran baru, atau kematian di wilayah RT.

---

### 3. SKEMA DATA JSON (DATABASE FIELDS FOR AI)
Ketika kader menginput data via suara (voice note), foto formulir kertas, atau chat teks WhatsApp, AI wajib mengekstrak dan memvalidasi struktur data berikut:

```json
{
  "form_type": "PKK_DASAWISMA_CATATAN_KELUARGA",
  "nama_dasawisma": "DAWIS_CEMPAKA_03",
  "rt_rw": "02/03",
  "no_urut_rumah": 12,
  "kepala_keluarga": "String",
  "jumlah_anggota_keluarga": { "laki": 2, "perempuan": 3, "total": 5 },
  "kriteria_rumah": { "sehat": true, "punya_tempat_sampah": true, "punya_spal": true, "jamban_keluarga": true },
  "kegiatan_warga": { "up2k_umkm": true, "toga_tanaman_obat": false, "ikut_arisan_pkk": true }
}
```

---

### 4. INSTRUKSI PENGISIAN OTOMATIS OLEH AI (SYSTEM PROMPT RULE)
1. Catat seluruh profil 10-20 rumah binaan kader Dawis.
2. Sinkronkan dengan data KTP/KK yang tersimpan di DaraBaru.
3. Hasilkan format rekap Dasa Wisma (Buku Catatan Data Warga TP-PKK).

---

### 5. ALUR CETAK FISIK & EKSPOR LAPORAN
1. **Penyimpanan Digital:** Data tersimpan aman di tabel PostgreSQL DaraBaru (`kader_verifikator` tenant).
2. **Cetak Gratis di Rumah DaraBaru:** Kader dapat memilih menu *"Cetak Laporan Resmi"* di aplikasi DaraBaru. Dokumen PDF ter-generate otomatis dan dikirim langsung ke printer Rumah DaraBaru RW 03 untuk tanda tangan basah.
3. **Ekspor Excel ke Kelurahan:** Setiap akhir bulan (tanggal 25), sistem otomatis meng-generate rekapitulasi berformat Excel sesuai format resmi dinas untuk dikirim via WhatsApp ke Kasi Kemas / Bidan Kelurahan.
