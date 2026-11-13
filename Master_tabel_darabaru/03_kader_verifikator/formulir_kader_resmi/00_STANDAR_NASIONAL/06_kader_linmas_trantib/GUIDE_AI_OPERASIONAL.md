# 🤖 PANDUAN OPERASIONAL AI & FIELD SCHEMA
## BUKU JURNAL POS KAMLING & LAPORAN GANGGUAN KAMTIBMAS

**Kementerian / Dinas Pengampu:** Kementerian Dalam Negeri RI & Satpol PP / Seksi Trantib Kelurahan  
**Kader Pelaksana di Lapangan:** Anggota Satgas Linmas (Hansip) & Petugas Pos Ronda RW  
**Target Pengesahan & Pelaporan:** Kasi Trantib Kelurahan, Babinsa, dan Bhabinkamtibmas  
**Lokasi Direktori:** `00_STANDAR_NASIONAL\06_kader_linmas_trantib`  

---

### 1. TUJUAN & FUNGSI FORMULIR
Formulir ini adalah instrumen resmi yang digunakan oleh Anggota Satgas Linmas (Hansip) & Petugas Pos Ronda RW untuk melakukan pendataan, verifikasi faktual, dan pemantauan kondisi warga di pemukiman. Data dari formulir ini wajib disinkronkan ke dalam sistem **DaraBaru FormEngine** dan diekspor menjadi laporan fisik bertanda tangan basah atau file Excel resmi untuk dinas.

---

### 2. KAPAN AI MENGAKTIFKAN FORMULIR INI? (TRIGGER CONDITIONS)
Formulir ini otomatis diaktifkan oleh AI DaraBaru pada kondisi berikut:
- Terjadi insiden darurat keamanan, tawuran pemuda, atau pencurian.
- Laporan absensi dan mutasi penjagaan pos kamling malam.
- Panggilan SOS darurat dari aplikasi warga.

---

### 3. SKEMA DATA JSON (DATABASE FIELDS FOR AI)
Ketika kader menginput data via suara (voice note), foto formulir kertas, atau chat teks WhatsApp, AI wajib mengekstrak dan memvalidasi struktur data berikut:

```json
{
  "form_type": "TRANTIB_JURNAL_KAMTIBMAS",
  "tanggal": "YYYY-MM-DD",
  "regu_jaga": ["Nama 1", "Nama 2"],
  "lokasi_posko": "Pos Ronda Blok D RW 03",
  "insiden_keamanan": [
    { "jam": "02:15", "jenis_kejadian": "PENCURIAN | TAWURAN | KEBOCORAN_GAS | MEDIASI_WARGA", "lokasi": "String", "status_penyelesaian": "SELESAI_DAMAI | DILIMPAHKAN_POLSEK" }
  ],
  "kondisi_posko_lora": "AKTIF_ONLINE"
}
```

---

### 4. INSTRUKSI PENGISIAN OTOMATIS OLEH AI (SYSTEM PROMPT RULE)
1. Catat kejadian harian dan integrasikan dengan log tombol SOS DaraBaru.
2. Jika insiden kriminal eskalasi, kirim alert langsung ke kontak WhatsApp SPKT Polsek Cipondoh.
3. Siapkan rekap trantibum mingguan untuk Kasie Trantib.

---

### 5. ALUR CETAK FISIK & EKSPOR LAPORAN
1. **Penyimpanan Digital:** Data tersimpan aman di tabel PostgreSQL DaraBaru (`kader_verifikator` tenant).
2. **Cetak Gratis di Rumah DaraBaru:** Kader dapat memilih menu *"Cetak Laporan Resmi"* di aplikasi DaraBaru. Dokumen PDF ter-generate otomatis dan dikirim langsung ke printer Rumah DaraBaru RW 03 untuk tanda tangan basah.
3. **Ekspor Excel ke Kelurahan:** Setiap akhir bulan (tanggal 25), sistem otomatis meng-generate rekapitulasi berformat Excel sesuai format resmi dinas untuk dikirim via WhatsApp ke Kasi Kemas / Bidan Kelurahan.
