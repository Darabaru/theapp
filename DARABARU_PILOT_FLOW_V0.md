# DaraBaru — Flow pilot v0

> **Arsip rancangan multi-merchant.** Untuk pilot terbaru tiga pihak dan 100 pengguna, gunakan [Kitab Induk v1.1](DARABARU_MASTER_SPECIFICATION_BIBLE.md) dan [audit kelayakan](DARABARU_PILOT_100_AUDIT.md). Alur warung/merchant dan syarat aspirasi dalam berkas ini belum menjadi alur pilot nyata.

**Diperbarui:** 7 November 2026  
**Status:** Rancangan kerja definitif sistem Multi-Merchant DaraBaru hasil arahan penggagas (Russell).

## 1. Tujuan versi pertama

Buktikan satu siklus transaksi manfaat multi-merchant secara tertutup dari hulu ke hilir:
Katalog voucher diterbitkan oleh Merchant (Calon Dewan/CSR/Posyandu) → Warga melihat detail program → Warga menyelesaikan kewajiban telaah profil dan input masukan aspirasi → E-Voucher aktif terbit → Manfaat diambil di Warung UMKM mitra atau diantar kurir relawan → Transaksi tervalidasi real-time → Laporan dan analitik konstituen langsung masuk ke dashboard merchant.

Penggagas menetapkan skala uji awal sekitar **50–100 keluarga** dengan fokus pada dua aplikasi utama: **Aplikasi Publik (Warga)** dan **Aplikasi Merchant Partner (Warung)**.

## 2. Aktor Ekosistem (Model Multi-Merchant & Consumer)

| Kategori Aktor | Tipe | Tanggung Jawab Operasional |
|---|---|---|
| **Warga** | Consumer | Mendaftar NIK terverifikasi, melihat profil program, **wajib mengisi evaluasi & aspirasi**, mengklaim voucher, dan menukarkan di warung atau menerima delivery. |
| **Calon Dewan (Kandidat)** | Merchant Program | Menyediakan pagu anggaran voucher, mengunggah karosel/video media aspirasi, menerima data analitik konstituen dan rekaman aspirasi warga per wilayah. |
| **Partai Verified** | Master Tenant | Mengawasi akun caleg-caleg binaannya, memetakan distribusi zonasi dapil agar tidak terjadi kanibalisasi suara internal partai. |
| **Warung Mitra (UMKM)** | Merchant Fisik | Menjaga stok fisik sembako, memindai dynamic QR voucher warga dengan Merchant App, menyerahkan barang, dan menerima pencairan dana digital. |
| **Kelurahan & Perangkat (Posyandu/Puskesmas)** | Merchant Layanan | Mengajukan program kesehatan/gizi masyarakat (misal: PMT Balita Stunting) berbasis data sasaran keluarga. |
| **Perusahaan / Korporasi** | Merchant CSR | Mengucurkan dana CSR non-APBD yang dikonversi menjadi voucher sembako/gizi (mendapatkan laporan audit kepatuhan PP No. 93/2010). |
| **DaraBaru Core Team** | Platform Operator | Menjaga stabilitas sistem, kliring transaksi, verifikasi merchant, dan penyelesaian keluhan layanan. *(Tidak bergantung pada alur birokrasi LPM).* |

## 2A. Katalog voucher dan dashboard pengelola

Warga melihat **daftar voucher produk dan layanan**, bukan satu paket yang ditanam permanen di aplikasi. DaraBaru menetapkan standar konten, kelayakan, dan penayangan. Admin DaraBaru atau akun dewan/pemilik program yang telah diverifikasi dapat mengisi draf penawaran. Pemilik program menyetujui isi dan komitmen sumber dayanya; admin LPM/DaraBaru memeriksa data, ketersediaan, serta kesesuaian aturan sebelum menayangkan. Hak membuat draf tidak sama dengan hak menerbitkan.

### Kartu di daftar voucher

| Elemen | Isi yang tampil |
|---|---|
| Thumbnail | Foto produk/layanan atau gambar program; foto tokoh dapat ikut tampil bila ada izin dan perannya dijelaskan. |
| Judul | Nama produk atau layanan yang jelas, misalnya “Paket Beras 5 kg” atau “Pemeriksaan Kesehatan Dasar”. |
| Jenis | Barang, layanan, atau kegiatan; menentukan cara pemenuhan dan bukti yang diperlukan. |
| Nilai dan biaya warga | “Biaya warga: Rp0” untuk gratis, atau jumlah yang benar-benar harus dibayar bila bersubsidi. Nilai acuan hanya tampil jika sumber dan dasar perhitungannya dapat dibuktikan; jangan membuat harga coret semu. |
| Ringkasan | Satu atau dua kalimat tentang manfaat, wilayah, syarat utama, dan ketersediaan. |
| Pihak terkait | Nama pemilik program, pemberi dukungan nonpemerintah, dan pengelola penyaluran; jangan otomatis menyebut semuanya sebagai sponsor. |
| Aksi | “Lihat detail” lalu “Ajukan manfaat” jika program terbuka dan pengguna memenuhi syarat awal. |

### Halaman detail voucher

1. Foto/karosel produk dan kegiatan, judul, nilai manfaat, biaya warga, kuota/status, serta batas pengajuan.
2. Deskripsi lengkap yang dapat digulir: apa yang diterima, spesifikasi, siapa yang memenuhi syarat, wilayah, cara verifikasi, metode ambil/antar yang tersedia, biaya tambahan bila ada, dan kontak bantuan.
3. Bagian “Tentang pemilik/pemberi dukungan”: identitas terverifikasi, peran faktual, profil singkat, video penjelasan, dan tautan aktivitas serta hasil. Bagian ini dapat dibaca sukarela.
4. Setelah menelaah karosel/video profil, warga **WAJIB mengisi formulir evaluasi & aspirasi teritorial** untuk calon dewan/pihak program (Civic Toll Gate):
   - Memberikan rating kejelasan/relevansi program calon dewan.
   - Mengisi input teks aspirasi permasalahan lingkungan warga (minimal 15 karakter bermakna).
   - Pengisian formulir ini merupakan syarat pembuka tombol `Klaim Voucher`. Masukan ini direkam secara agregat per-RT/RW sebagai dasar data aspirasi bagi calon dewan.
5. Pengguna melihat ringkasan metode pemenuhan (Ambil di Warung Mitra atau Diantar Relawan) lalu voucher ber-QR Code dinamis langsung diterbitkan.

### Field draf pada dashboard DaraBaru/dewan

`jenis_manfaat`, `judul`, `thumbnail`, `media_karosel`, `deskripsi_pendek`, `deskripsi_lengkap`, `spesifikasi`, `nilai_acuan`, `dasar_nilai_acuan`, `biaya_warga`, `kuota`, `stok_tersedia`, `wilayah`, `syarat_penerima`, `periode`, `metode_pemenuhan`, `pemilik_program`, `sumber_dukungan`, `peran_tokoh`, `profil_dan_video`, `form_masukan_opsional`, `status_persetujuan`, `versi_konten`. Perubahan syarat atau biaya sesudah tayang harus berjejak versi.

Status konten: `draft → diajukan → diperiksa → disetujui pemilik program → diterbitkan → ditutup/diarsipkan`. Konten yang belum lolos pemeriksaan atau belum memiliki sumber daya tersedia tidak dapat diklaim.

## 3. Flow utama

```mermaid
flowchart LR
  A[Program dan dukungan diajukan] --> B[Identitas dan sumber diverifikasi]
  B --> C[Pemilik program menyetujui isi]
  C --> D[Dana atau barang tercatat tersedia]
  D --> E[Program diterbitkan]
  E --> F[Warga melihat syarat dan mengajukan]
  F --> G[Kunjungan rumah dan verifikasi petugas]
  G -->|Disetujui| H[Voucher manfaat diterbitkan]
  G -->|Ditunda atau ditolak| I[Alasan dan jalur koreksi]
  H --> P{Cara pemenuhan tersedia untuk produk ini?}
  P -->|Ambil di warung| J[Warung validasi daring dan menyerahkan barang]
  P -->|Diantar| Q[Petugas mengantar dan mencatat serah terima]
  P -->|Ambil di posko DaraBaru| R[Petugas posko validasi dan menyerahkan barang]
  J --> K[Bukti penerimaan dan konfirmasi warga]
  Q --> K
  R --> K
  K --> L[Bendahara rekonsiliasi dan pembayaran]
  L --> M[Laporan agregat dan hasil program]
```

### Aturan penting

1. Warga dapat mengajukan tanpa menonton video tokoh, menjawab kuis politik, menyatakan dukungan, atau menjadi anggota organisasi. Profil dan video pemberi dukungan tersedia untuk edukasi dan akuntabilitas secara sukarela.
2. Halaman program menyebut **pemilik program**, **asal dana/barang**, **peran dewan bila ada**, **pengelola penyaluran**, syarat, kuota, dan status. Dana pemerintah tidak termasuk sumber voucher pada model yang disepakati.
3. Voucher hanya diterbitkan terhadap stok/alokasi yang tercatat tersedia. Nominal voucher adalah nilai manfaat untuk pembukuan, bukan saldo uang milik warga.
4. Satu klaim aktif per warga per program sebagai aturan awal; petugas dapat menangani pengecualian dengan alasan dan jejak audit. Tidak menganggap nomor NIK saja sebagai bukti identitas sah atau verifikasi Dukcapil.
5. Penukaran pada pilot dilakukan **daring** dan atomik: satu voucher hanya dapat ditebus sekali. Jangan mengaktifkan PIN offline, dompet warung, atau pencairan otomatis pada v0.
6. Warung dibayar berdasarkan barang yang benar-benar diserahkan dan bukti yang lolos rekonsiliasi. Tidak menampilkan saldo yang dapat ditarik seperti dompet elektronik.
7. Data KTP, alamat lengkap, kesehatan, dan identitas penerima hanya terlihat bagi peran yang membutuhkannya. Laporan publik memakai agregat; linimasa warga tidak menampilkan data tersebut.
8. Jika stok habis atau voucher kedaluwarsa, kuota dikembalikan hanya setelah transaksi dan stok diperiksa. Setiap perubahan dicatat agar tidak terjadi dua penerima untuk satu paket.
9. Kriteria lansia dan keluarga miskin perlu dibuat terukur sebelum pendaftaran: batas usia, unit penerima (orang atau keluarga), indikator kondisi ekonomi, dokumen pendukung yang benar-benar diperlukan, dan cara menangani keberatan. Kunjungan rumah menghasilkan rekomendasi; keputusan petugas harus tercatat dan dapat ditinjau ulang. Jangan mempublikasikan status kemiskinan atau foto rumah penerima.
10. Pemenuhan dapat berupa **diantar**, **diambil di merchant**, atau **diambil di posko DaraBaru**. Hanya cara yang tersedia untuk voucher tersebut yang ditampilkan. Pengantaran dapat menjadi pilihan utama bagi penerima yang sulit bepergian; syarat rinci dan siapa penanggung biaya antar masih perlu ditetapkan.

## 4. Layar minimum untuk dicoba

| Pengalaman | Layar |
|---|---|
| Warga | Beranda, daftar voucher, detail dan karosel, masukan opsional tentang pihak/program, formulir klaim, status verifikasi rumah, pilihan diantar/ambil di merchant/ambil di posko yang tersedia, kode penukaran atau jadwal pengantaran, riwayat manfaat, kirim laporan kebutuhan wilayah, linimasa laporan publik. |
| Pemilik program | Profil terverifikasi dan video, formulir program, status persetujuan, ringkasan capaian agregat. |
| LPM | Antrean verifikasi program dan warga, penugasan kunjungan rumah, formulir hasil kunjungan, keputusan dan alasan, stok/alokasi, log voucher/pengantaran/pengambilan di posko, keluhan/koreksi, rekonsiliasi dan laporan. |
| Warung | Masuk, stok, pindai/masukkan kode voucher daring, konfirmasi barang diserahkan, riwayat penyerahan dan tagihan. |

Mockup branding dari `C:\Users\User\Downloads\A` menjadi referensi visual. Nama tokoh, angka, klaim verifikasi, dan urutan kuis pada gambar adalah contoh yang harus disesuaikan dengan aturan flow ini.

## 5. Urutan pengerjaan sampai aplikasi bisa dicoba

| Tahap | Keluaran yang bisa diperiksa | Kriteria selesai |
|---|---|---|
| A. Keputusan pilot | Satu program contoh, wilayah, peran, kriteria penerima, aturan dana dan stok, serta penanggung jawab. | Semua aktor dapat menjelaskan alur yang sama tanpa janji bantuan yang belum tersedia. |
| B. Prototipe klik | Layar warga, LPM, pemilik program, dan warung dengan identitas visual DaraBaru. | Pengguna contoh dapat menyelesaikan klaim dan penukaran dalam simulasi; kesalahpahaman dicatat. |
| C. Aplikasi uji | Aplikasi web responsif, data uji, otentikasi per peran, program, klaim, voucher satu kali pakai, penukaran, laporan, audit. | Skenario berhasil dan gagal teruji: kuota habis, duplikasi, salah warung, penukaran ulang, pembatalan, koreksi. |
| D. Uji operasional tertutup | Simulasi bersama LPM, satu pemberi dukungan, satu sampai dua warung, dan beberapa warga uji. | Stok, voucher, bukti penyerahan, dan pembukuan cocok; petugas mampu menangani keluhan. |
| E. Pilot nyata | Penyaluran terbatas dengan data dan dana nyata. | Mandat, perjanjian, rekening, kebijakan privasi, izin yang relevan, dan pemeriksaan keamanan telah diselesaikan. |

## 6. Di luar versi pertama

Dompet warung, pembayaran otomatis H+0, validasi offline, integrasi Dukcapil, algoritma penilaian kebutuhan yang mengambil keputusan sendiri, moderasi bot sebagai keputusan final, peta pemilih/suara, integrasi pemerintah, serta aktivasi tenant Golkar tanpa perjanjian. Fitur ini memerlukan keputusan dan penilaian terpisah.

## 7. Keputusan yang dibutuhkan sebelum tahap B

1. **Program pilot pertama:** bentuk manfaat dan wilayah tepatnya. Skala sasaran sementara sekitar 50–100 keluarga; jumlah nyata mengikuti sumber daya yang tersedia.
2. **Pemegang rekening:** nama badan/lembaga dan mandat yang memberi LPM kewenangan menerima serta menyalurkan dana.
3. **Persetujuan pengeluaran:** siapa mengajukan, menyetujui, membayar, dan memeriksa antara bendahara, ketua, sekretaris, dan petugas lain.
4. **Warung mitra:** cara stok disediakan dan apakah warung menagih setelah penyerahan atau menerima barang di muka.
5. **Kriteria penerima:** usia lansia yang dipakai, indikator keluarga miskin, cara memastikan satu klaim per keluarga, dan petugas yang berwenang memutuskan setelah kunjungan rumah.
6. **Pengantaran:** produk apa yang boleh diantar, siapa petugasnya, biaya, jadwal, dan bukti penerimaan.

## 8. Sumber aturan yang perlu ditinjau untuk pilot nyata

- [UU Pemilu No. 7 Tahun 2017, Pasal 286](https://peraturan.bpk.go.id/Download/26739/UU_Nomor_7_Tahun_2017_-_Batang_Tubuh_-_Hal._151-317.pdf): larangan pemberian materi untuk memengaruhi pemilih.
- [UU Pelindungan Data Pribadi No. 27 Tahun 2022](https://peraturan.bpk.go.id/Home/Download/224884/UU%20Nomor%2027%20Tahun%202022.pdf): pemrosesan data pribadi, termasuk informasi kesehatan.
- [Permensos No. 8 Tahun 2021 sebagaimana diubah Permensos No. 8 Tahun 2024](https://peraturan.bpk.go.id/Details/311984/permensos-no-8-tahun-2024): pengumpulan uang atau barang; penerapan pada bentuk penggalangan DaraBaru perlu dinilai.
- [Bank Indonesia, perizinan sistem pembayaran](https://www.bi.go.id/id/fungsi-utama/sistem-pembayaran/perizinan/default.aspx): ditinjau bila model berkembang menjadi saldo pengguna/warung atau layanan pembayaran.
