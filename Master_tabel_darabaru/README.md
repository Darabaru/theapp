# 🏛️ INDEKS UTAMA MASTER TABEL DARABARU (ROLE-BASED ARCHITECTURE)

> **CATATAN STATUS 9 NOVEMBER 2026:** Folder ini menyimpan konsep ekosistem luas dan arsip. Uraian peran, transaksi, dompet, survei, dan SQL terpadu di bawah **bukan spesifikasi pilot aktif**. Pilot tiga pihak merujuk [Bible pilot](../DARABARU_MASTER_SPECIFICATION_BIBLE.md), [audit kelayakan](../DARABARU_PILOT_100_AUDIT.md), [SQL pilot](../sql/001_pilot_100_schema.sql), serta [keputusan jenis tabel](../sql/PILOT_TABLE_DECISIONS.md).
### *Direktori Basis Data Terstruktur & Pemisahan Tanggung Jawab Per Role*

**Lokasi Repositori:** `E:\darabaru\Master_tabel_darabaru\`  
**Inisiator:** Russell ("Sekretarus")  
**Tanggal:** 8 November 2026  
**Status:** DOKUMEN MASTER DATABASE RESMI

---

## 👥 DAFTAR RESMI ROLE DALAM EKOSISTEM DARABARU

Dalam ekosistem DaraBaru yang komprehensif, terdapat **8 Role Pengguna Utama** yang dibagi ke dalam folder masing-masing:

```
E:\darabaru\Master_tabel_darabaru\
├── 01_warga_consumer\           --> Role 1: Warga / Penerima Manfaat
├── 02_calon_dewan\              --> Role 2: Calon Dewan (Kandidat Funder)
├── 03_kader_verifikator\        --> Role 3: Kader Lapangan (Posyandu, Teritorial, Kurir)
├── 04_warung_mitra_umkm\        --> Role 4: Warung Kelontong Mitra UMKM
├── 05_partai_verified\          --> Role 5: Partai Politik (Master Tenant Zonasi)
├── 06_perusahaan_csr\           --> Role 6: Korporasi / Funder CSR Non-APBD
├── 07_kelurahan_posyandu\       --> Role 7: Fasilitas Publik (Posyandu, Puskesmas, RT/RW)
├── 08_superadmin_darabaru\      --> Role 8: Platform Operator (Russell Nexus)
├── 09_transaksi_terpadu\        --> Skema DDL Relasional Terpadu (PostgreSQL)
└── 10_finansial_corporate_engine\ --> Mesin Finansial, Dual-Flywheel (PT & Yayasan), KBLI, & Proteksi Legal Russell
```

---

## 🗺️ PETA PERAN & TANGGUNG JAWAB

| No | Kode Role | Nama Role | Tanggung Jawab Utama | Antarmuka Akses |
|:---:|---|---|---|---|
| **1** | `WARGA` | Warga / Consumer | Mendaftar, telaah profil calon dewan, wajib input aspirasi, klaim voucher, tebus sembako. | Mobile PWA Warga |
| **2** | `CANDIDATE` | Calon Dewan (Kandidat) | Beli kuota voucher, pasang feed 4:3 & story 24j, serap aspirasi konstituen, pantau heatmap suara. | Mobile Dashboard Dewan |
| **3** | `VERIFIER` | Kader Lapangan | Survei fisik rumah, validasi KTP offline, scan QR aktivasi, unggah bukti penolakan data fiktif. | Mobile App Petugas |
| **4** | `MERCHANT` | Warung Mitra UMKM | Sedia stok beras/sembako fisik, scan QR voucher warga, terima pencairan dana digital. | Merchant Partner App |
| **5** | `PARTY` | Partai Verified | Awasi caleg binaan di dapil, atur zonasi teritorial, cegah kanibalisasi suara internal partai. | Web Portal Partai |
| **6** | `CSR_FUNDER` | Perusahaan CSR | Setor dana program sosial non-APBD, terima laporan kepatuhan audit pajak PP 93/2010. | Web Portal CSR |
| **7** | `PUBLIC_HOST` | Kelurahan & Posyandu | Ajukan program kesehatan balita/stunting & lansia berbasis data warga teritorial. | Web/Mobile Admin |
| **8** | `SUPERADMIN` | DaraBaru Core (Russell) | Kliring kuota voucher, audit transaksi, penanganan sengketa data, monitor kas & margin. | Central Web Master Panel |
| **9** | `CORP_FINANCE` | Dual-Flywheel Engine | Tata kelola sirkulasi PT & Yayasan, KBLI multi-sektor, Wonder Cloud Kitchen, & perisai HAKI. | Financial Command Console |
