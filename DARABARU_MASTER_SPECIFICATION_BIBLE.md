# DaraBaru — Kitab Induk Pilot 100 Pengguna

**Versi rancangan:** 1.1, 7 November 2026 (Asia/Jakarta)  
**Status:** spesifikasi kerja terbaru berdasarkan arahan penggagas. Belum merupakan persetujuan lembaga, opini hukum, atau sertifikasi keamanan.  
**Riwayat:** [versi 7 November sebelum penyederhanaan](DARABARU_MASTER_SPECIFICATION_BIBLE_2026-11-07_ARCHIVE.md) dipertahankan sebagai arsip, bukan acuan implementasi pilot.

**Keputusan fase 9 November 2026:** uji operasional pertama berlangsung sekitar **7 hari untuk pendaftaran warga dan kerja kader saja**. Tidak ada klaim, voucher, atau penyaluran manfaat pada fase ini. [Ruang lingkup dan gerbang pilot 7 hari](PILOT_7_HARI_PENDAFTARAN_DAN_KADER.md) berlaku untuk kegiatan lapangan pertama; alur Model 2 pada Bab 10 dan prototipe aplikasi adalah rancangan fase bantuan berikutnya.

## 1. Keputusan yang berlaku untuk pilot

Pilot dibatasi pada sekitar **100 pengguna** dan **tiga pihak**:

1. **Dewan/calon dewan:** pengusul dan/atau pemberi dukungan program, dengan identitas dan kewenangan yang diverifikasi. Status sebagai calon, anggota dewan, atau pemberi dukungan harus ditampilkan sesuai fakta dan tanggal.
2. **Warga/penerima manfaat:** melihat program, mengajukan manfaat, menerima keputusan dan hasil, serta dapat memberi masukan.
3. **DaraBaru:** operator platform, PIC, kader lapangan yang ditugaskan, pemeriksa program/klaim, pengelola penyaluran, pencatat sumber daya, penangan keluhan, dan audit. **LPM berada di dalam DaraBaru sebagai unsur organisasi/jejaring**; penugasan kader fase pendaftaran tetap diaudit tim DaraBaru, sedangkan LPM bukan persetujuan transaksi tambahan yang wajib.

Partai Golkar tetap calon mitra dan calon official tenant sesuai arah penggagas; pilot ini tidak memerlukan tenant politik aktif. Identitas dan data tenant Golkar baru diaktifkan setelah mandat dan perjanjian yang sah. Tidak ada warung, posyandu, CSR, dompet, pembayaran otomatis, referral berhadiah, pengelompokan keluarga otomatis, feed sosial, atau SOS dalam alur transaksi pilot. Ide tersebut tersimpan dalam arsip untuk penilaian fase berikutnya.

## 2. Alur operasional pilot

```mermaid
flowchart LR
  D[Dewan mengajukan program dan sumber daya] --> V[DaraBaru memverifikasi identitas, syarat, dan sumber daya]
  V --> P[Program diterbitkan]
  P --> C[Warga mengajukan klaim]
  C --> E[DaraBaru memeriksa kriteria]
  E -->|Layak dan kuota ada| R[Kuota dicadangkan]
  E -->|Belum layak/perlu data| N[Alasan dan jalur koreksi]
  R --> F[DaraBaru menyerahkan manfaat]
  F --> A[Bukti, rekonsiliasi, laporan agregat]
```

Program harus menyebut manfaat yang benar-benar tersedia, sumber dukungan, wilayah, kriteria, kuota, tanggal, cara penyerahan, pihak yang bertanggung jawab, dan kanal keluhan. Klaim hanya diputuskan berdasarkan kriteria program yang diumumkan dan bukti yang relevan. Satu warga paling banyak memiliki satu klaim per program pada pilot. Kuota dicadangkan secara atomik. Reservasi klaim yang sudah disetujui tidak dilepas otomatis karena antrean atau waktu pengantaran terlewati; pembatalan memerlukan kebijakan, pemeriksaan petugas, alasan, pemberitahuan, dan jejak audit, serta hanya boleh melepas reservasi sekali. Serah terima dilakukan DaraBaru melalui ambil di titik layanan atau antar bila program menyediakannya. Tidak ada saldo uang milik warga atau merchant.

## 3. Masukan warga dan konten dewan

Arahan terbaru penggagas mengusulkan **evaluasi relevansi program dan aspirasi tertulis sebagai syarat sebelum voucher terbit**. Rancangan itu tercatat sebagai keputusan produk yang diinginkan, tetapi **belum diaktifkan pada pilot manfaat nyata**. Mengaitkan barang/manfaat dengan interaksi terhadap calon dan mengumpulkan masukan teritorial untuk dashboard politik memerlukan telaah hukum pemilu dan privasi atas fakta program, periode pemilihan, peran calon, sumber daya, serta penggunaan data. [UU Pemilu Pasal 286](https://peraturan.go.id/files/uu7-2017bt.pdf) melarang pemberian materi untuk memengaruhi pemilih; klasifikasi kegiatan DaraBaru harus diputuskan oleh penasihat hukum yang melihat praktik operasionalnya.

Dalam pilot, formulir masukan dapat diuji dengan **data simulasi**. Untuk warga nyata, masukan tentang kebutuhan layanan dapat ditawarkan terpisah dan tidak menjadi dasar kelayakan atau pembuka klaim sampai penilaian selesai. Konten dewan menjelaskan peran dan program secara faktual. Dashboard dewan menampilkan kinerja dan hasil agregat; masukan individual hanya dibagikan sesuai pilihan warga dan dasar pemrosesan yang disahkan. Tidak ada pemetaan dukungan, preferensi memilih, atau profil pemilih tingkat rumah/RT/TPS.

## 4. Data dan privasi

Untuk **pilot pendaftaran tujuh hari**, penggagas memilih menyimpan NIK dan nomor KK terenkripsi, serta foto geotag kader bersama warga sebagai bukti standar. Anak didaftarkan melalui wali yang diverifikasi; foto standar anak menampilkan **anak, wali, dan kader**. Warga/wali yang tidak dapat atau tidak bersedia difoto memakai bukti alternatif melalui tinjauan manual DaraBaru. Data ini **belum dikumpulkan oleh prototipe** dan tidak boleh dikumpulkan dari warga nyata sebelum kontrol, pemberitahuan, retensi, dan penilaian risiko dalam [spesifikasi privasi pilot](DATA_PRIVASI_PILOT_7_HARI.md) disahkan serta diuji. Foto KTP mentah, informasi kesehatan, dan pemrosesan biometrik tidak menjadi input bawaan.

Hash SHA-256 biasa atas NIK/KK bukan anonimisasi yang memadai karena ruang nilainya terstruktur dan dapat dicocokkan. Rancangan memakai ciphertext terpisah dari profil, pencarian duplikat NIK dengan HMAC berkunci, dan akses pembukaan identitas hanya bagi pemeriksa tertentu dengan alasan serta audit. HMAC pun tetap data pribadi. Memisahkan tabel identitas tidak otomatis menjadikan server aman bila diretas. Tidak ada klaim bahwa rancangan ini “100% legal”, “bebas izin”, atau “aman jika diretas”. [UU PDP No. 27 Tahun 2022](https://peraturan.go.id/files/Salinan%2BUU%2BNomor%2B27%2BTahun%2B2022.pdf) menjadi rujukan untuk penetapan peran pengendali, tujuan, keamanan, hak subjek, data anak, dan penilaian dampak.

## 5. Skema dan batas backend

[Skema PostgreSQL pilot](sql/001_pilot_100_schema.sql) adalah **baseline pengembangan untuk Supabase**, menggantikan sebelas tabel DDL pada arsip. Skema menampung akun/peran, profil warga dan dewan, program, sumber daya, stok fisik, klaim, event, penyaluran, kapasitas harian, idempotensi, masukan, dan audit. Cloudflare Pages menyajikan frontend statis; browser memakai Supabase Auth untuk sesi dan mengakses operasi privat melalui Edge Functions. Tabel bisnis tidak diberi grant langsung kepada browser. Edge Functions memeriksa aktor, peran, kepemilikan, status program, kuota, dan status klaim pada setiap operasi; fungsi PostgreSQL menyatukan keputusan, perubahan kuota/stok/kapasitas, event, dan audit dalam satu transaksi. Detail kontrak ada di [arsitektur backend Model 2](ARSITEKTUR_BACKEND_PILOT_MODEL_2.md).

Skema belum mencakup migrasi produksi, fungsi transisi lengkap, kebijakan retensi, integrasi identitas, atau pengujian keamanan. Label “production-grade” baru pantas setelah implementasi dan uji pada [laporan audit pilot](DARABARU_PILOT_100_AUDIT.md) lulus.

## 6. Hak akses minimum

| Peran | Akses |
|---|---|
| Warga | Program publik, klaim dan status miliknya, serta masukan miliknya. |
| Dewan | Draf program sendiri; hasil program agregat yang disetujui. Tidak melihat daftar penerima, kontak, alamat, atau bukti privat. |
| Operator DaraBaru | Kasus yang ditugaskan, penyaluran, dan keluhan sesuai fungsi. |
| Pemeriksa DaraBaru | Keputusan kelayakan, persetujuan program, koreksi dan audit sesuai mandat. |
| Admin DaraBaru | Akun/peran dan konfigurasi; akses isi data pribadi hanya jika fungsi operasional secara khusus memerlukannya. |

Admin dan pemeriksa menggunakan MFA. Akses darurat dicatat dengan alasan dan durasi. Satu orang tidak menyetujui programnya sendiri atau memverifikasi serah terimanya sendiri bila tersedia petugas lain; pengecualian terdokumentasi.

## 7. Gerbang sebelum 100 pengguna nyata

1. Pilih satu program, lokasi, sumber daya, kriteria penerima, kuota, dan petugas yang benar-benar tersedia.
2. Tetapkan mandat DaraBaru/LPM, penanggung jawab data, alur penerimaan sumber daya, penandatangan pengeluaran, rekonsiliasi, dan keluhan.
3. Selesaikan telaah hukum atas keterlibatan dewan/calon serta syarat masukan; jangan aktifkan gate manfaat sebelum ada keputusan tertulis.
4. Uji migrasi, transaksi serentak, duplikasi klaim, penebusan ulang, pembatalan, kebocoran data lintas peran, backup dan restore.
5. Uji coba dengan data simulasi dan petugas lapangan; perbaiki alur yang gagal sebelum menerima data warga nyata.

## 8. Dokumen pendamping

- [Audit kelayakan pilot 100](DARABARU_PILOT_100_AUDIT.md) — temuan, keputusan perbaikan, dan kriteria lulus.
- [DDL pilot](sql/001_pilot_100_schema.sql) — baseline skema pengembangan.
- [Keputusan jenis tabel pilot](sql/PILOT_TABLE_DECISIONS.md) — pemetaan entitas, transaksi, audit, dan fitur data yang ditunda.
- [Arsitektur backend Model 2](ARSITEKTUR_BACKEND_PILOT_MODEL_2.md) — delapan komponen, keadaan nyata, urutan implementasi, dan bukti uji.
- [Pilot 7 hari pendaftaran dan kader](PILOT_7_HARI_PENDAFTARAN_DAN_KADER.md) — cakupan uji lapangan pertama tanpa klaim/manfaat.
- [Privasi pilot 7 hari](DATA_PRIVASI_PILOT_7_HARI.md) — NIK/KK terenkripsi, foto privat, wali, akses, dan backup.
- [Agent Context](DARABARU_AGENT_CONTEXT.md) — ringkasan untuk agen; bila bertentangan, bagian keputusan pilot dalam dokumen ini berlaku untuk rancangan pilot.
- [Master tabel arsip](Master_tabel_darabaru/README.md) — konsep ekosistem luas yang tidak menjadi spesifikasi pilot.

---

## 9. Batas dokumen aktif

Materi pemetaan tokoh, dinamika politik, transaksi pedagang, dompet insentif, dan skoring kerentanan merupakan arsip kajian; materi tersebut tidak menjadi aturan keputusan atau fitur aktif pilot. Pelaksanaan pilot mengikuti Bab 1–7, [audit kelayakan](DARABARU_PILOT_100_AUDIT.md), dan [SQL pilot](sql/001_pilot_100_schema.sql). SQL terpadu pada direktori master tabel berstatus arsip.

## 10. Model 2: bantuan pengantaran

Model 2 adalah alur operasional yang diperdalam untuk prototipe. Keputusan klaim dan penyerahan adalah dua status terpisah. Setelah petugas menyetujui klaim berdasarkan kriteria terbuka dan kuota, warga dapat memilih pengambilan di titik DaraBaru atau meminta bantuan pengantaran jika program menyediakannya. Permintaan pengantaran tidak memerlukan diagnosis atau penilaian otomatis atas mobilitas warga.

Permintaan pengantaran dapat dijadwalkan dalam kapasitas layanan, masuk antrean untuk ditinjau, atau dijadwalkan ulang setelah kendala. Selama itu klaim yang disetujui tetap tercatat. Warga dapat beralih dari antrean ke pengambilan di titik layanan. Petugas mencatat penugasan, jadwal, kendala, dan penyerahan; warga mengonfirmasi penerimaan atau mengajukan keluhan. Detail status dan pemetaan data ada dalam [spesifikasi Model 2](Master_tabel_darabaru/09_transaksi_terpadu/SPESIFIKASI_ALUR_BANTUAN_PENGANTARAN_MODEL_2.md).

Untuk integrasi yang direncanakan, warga mendaftar sendiri dengan email, kata sandi, dan verifikasi email melalui Supabase Auth. Satu klaim disetujui mencadangkan satu paket fisik yang penerimaan serta penyerahannya dicatat operator DaraBaru. Klaim disetujui hanya dapat masuk tinjauan pembatalan manual setelah 14 hari sejak persetujuan dan tiga upaya kontak gagal pada hari berbeda. Email gagal memerlukan upaya kanal lain. Pemberitahuan yang tersampaikan membuka tujuh hari masa keberatan; hanya pemeriksa DaraBaru yang dapat menyelesaikan pembatalan setelah keberatan dan stok diperiksa. Tidak ada pembatalan otomatis. Detail kontrol ada dalam [arsitektur backend](ARSITEKTUR_BACKEND_PILOT_MODEL_2.md).

Model 1 (skor otomatis kelayakan), Model 3 (penargetan politik berbasis kerentanan), dan Model 4 (merchant, take-rate, monetisasi data) tidak aktif dalam pilot. Prototipe lokal belum merupakan implementasi siap pakai untuk 100 pengguna nyata.
