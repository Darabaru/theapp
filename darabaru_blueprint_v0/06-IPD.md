# IPD — Implementation Plan Documentation

**Versi:** 0.3, 8 November 2026  
**Penanggung Jawab Implementasi:** Russell (Sekretaris Pimpinan Kelurahan Golkar Cipondoh Indah / IT & Management Consultant) bersama Pengurus LPM Kelurahan Cipondoh Indah.  
**Wilayah Sasaran Pilot:** Blok D, RW 06, Kelurahan Cipondoh Indah, Kota Tangerang.

---

## 1. Prinsip Pelaksanaan & Strategi Bertahap

1. **Akar Rumput Dulu (*Cadre-First Strategy*):** Mulai dari meringankan beban kerja nyata para kader lingkungan di Blok D Cipondoh Indah (gratis biaya kertas dan cetak di DaraBaru Hub).
2. **Kertas Sebagai Jembatan (*Paper-to-Digital Bridge*):** Menghormati kebiasaan birokrasi kelurahan yang membutuhkan laporan fisik tertulis, sambil secara paralel menyuntikkan efisiensi digital berupa rekapitulasi Excel otomatis bagi Kasi Kemas.
3. **Branding Protektif Permanen:** Memastikan setiap lembar formulir fisik yang keluar dari sistem membawa watermark `"DARABARU"` dan footer `"Diolah oleh DaraBaru"` agar brand platform melekat secara permanen di mata pimpinan wilayah.
4. **Kapitalisasi Aspirasi Dewan (*Value Capture*):** Menjual data terverifikasi dan pipa penyaluran bantuan langsung ke Calon Dewan (DPR RI, DPRD Provinsi, DPRD Kota) sebagai instrumen Pokir presisi tinggi.

---

## 2. Rencana Tahapan Rilis (Phased Roadmap)

| Tahap / Sprint | Fokus & Modul | Deliverables yang Diuji | Indikator Keberhasilan (Milestone) |
|---|---|---|---|
| **Sprint 1 (Minggu 1–2)** | **Kader FormEngine & Print Station Hub** | - 12 Instrumen form PDF & DOCX ter-generate.<br>- Watermark 68pt & Footer *"Diolah oleh DaraBaru"* aktif.<br>- Printer & suplai kertas di DaraBaru Hub Blok D siap pakai. | 100% kader Blok D (1 Posyandu, 1 TPK, 6 SPM, 1 PSM) mencetak laporan bulanan secara gratis di Hub. |
| **Sprint 2 (Minggu 3–4)** | **Terminal Eksekutif Kelurahan Cipondoh Indah** | - Dashboard Kasie Kemas & Sekkel.<br>- Generator Master Excel (`.xlsx`) multi-sheet otomatis dengan formula `=SUM()`.<br>- SOP penyerahan laporan kader ke kelurahan. | Waktu rekapitulasi data SPM dan Bansos kelurahan terpangkas dari 7 hari menjadi < 2 jam. |
| **Sprint 3 (Minggu 5–6)** | **Modul Calon Dewan & Closed-Loop Voucher** | - Modul 3 Tingkat Dewan: DPR RI, DPRD Provinsi Banten, DPRD Kota Tangerang.<br>- Proposal Pokir & CSR otomatis.<br>- Skema E-Voucher sembako & kemitraan warung RW. | Uji coba penyaluran 100 paket sembako Pokir di warung mitra RW 06 dengan notifikasi atribusi dewan ke warga. |
| **Sprint 4 (Minggu 7–8)** | **Ketahanan Sipil: SOS Lansia & LoRa Mesh** | - Pemasangan Gateway LoRa 915 MHz bertenaga panel surya 20W di DaraBaru Hub.<br>- Tombol Darurat SOS Lansia di PWA warga.<br>- Dispatch darurat ke WhatsApp RT/RW & Ambulans 112. | Simulasi skenario grid-down (listrik/internet padam): sinyal SOS lansia berhasil diterima gateway LoRa Hub. |

---

## 3. Backlog Fitur Prioritas (Sprint Backlog)

| ID | Prioritas | Modul | Kriteria Penerimaan (Acceptance Criteria) |
|---|---|---|---|
| **FRM-01** | **P0** | **FormEngine** | Seluruh dokumen PDF dan DOCX yang di-export WAJIB memiliki watermark diagonal *"DARABARU"* (alpha 0.18) dan footer kiri *"Diolah oleh DaraBaru"*. |
| **PRT-01** | **P0** | **Print Station** | Kader dapat memicu print job langsung dari HP di DaraBaru Hub tanpa login rumit dan tanpa biaya kertas. |
| **XLS-01** | **P0** | **Master Excel** | File `Buku_Rekapitulasi_Master_Kader_Cipondoh_Indah.xlsx` memuat 4 sheet resmi dengan formula `=SUM()` yang otomatis mengkalkulasi total keluarga prasejahtera dan risiko stunting. |
| **DEW-01** | **P0** | **Dewan Hub** | Tersedia folder dan proposal Pokir terpisah untuk DPR RI (Pusat/CSR), DPRD Provinsi Banten (Beasiswa SMA/SMK), dan DPRD Kota Tangerang (Bedah Rumah RTLH & Drainase). |
| **LCK-01** | **P1** | **Locked Cohort** | NIK keluarga penerima bantuan sembako/pokir terkunci eksklusif ke dewan sponsor selama 12 bulan di database DaraBaru. |
| **VOU-01** | **P1** | **E-Voucher** | Kupon sembako hanya bisa dicairkan di warung kelontong mitra yang terdaftar di RW 06 Cipondoh Indah. |
| **SOS-01** | **P1** | **Emergency** | Tombol SOS Lansia memicu hold 2 detik, lalu mengirim koordinat GPS dan kontak keluarga ke pengurus RT dan Bhabinkamtibmas. |
| **LOR-01** | **P2** | **LoRa Mesh** | Node LoRa 915 MHz mampu memancarkan paket teks darurat sejauh minimal 1,5 km tanpa koneksi seluler/internet. |

---

## 4. Tim Pelaksana & Matriks Tanggung Jawab

- **Russell (Sekretaris Pimpinan Kelurahan Golkar / Lead Consultant):** Pemilik strategi politik-teknologi, negosiasi dengan Lurah/Sekkel/Kasie Kemas, dan koordinasi dengan Calon Anggota Dewan Fraksi Golkar.
- **Pengurus LPM Cipondoh Indah:** Penanggung jawab operasional stasiun cetak DaraBaru Hub, verifikasi kader lapangan, dan pengawalan kerja bakti fisik.
- **Koordinator Kader RW 06 (Kader Posyandu & SPM):** Supervisi pengisian data door-to-door dan penjadwalan cetak fisik di Hub.
- **Tim Engineering DaraBaru:** Pemeliharaan server FormEngine, gateway LoRa surya, dan database multi-tenant PostgreSQL.

---

## 5. Rencana Mitigasi Risiko

| Potensi Risiko | Mitigasi Proaktif |
|---|---|
| **Kader enggan mengisi aplikasi karena gagap teknologi** | Sediakan stasiun cetak fisik gratis; kader cukup membawa catatan kertas manual ke Hub, di mana operator pemuda LPM membantu input data digital. |
| **Pihak Kelurahan menolak sistem digital karena takut audit BPK** | Sistem menyediakan ekspor kertas fisik bertanda tangan basah yang 100% mematuhi format regulasi Kemenkes dan Kemensos. |
| **Klaim ganda bansos oleh tim sukses politisi lain** | Terapkan *Locked Cohort* berbasis NIK dan geotagging rumah warga di database DaraBaru. |
| **Listrik padam atau jaringan seluler down saat darurat** | Gateway LoRa mandiri di DaraBaru Hub bertenaga baterai dan panel surya tetap aktif menyiarkan sinyal SOS. |
