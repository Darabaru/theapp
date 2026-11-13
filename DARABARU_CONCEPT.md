# DaraBaru — Catatan Konsep Awal

> **Pembaruan 7 November 2026:** konsep awal ini adalah riwayat. Rancangan pilot terbaru terdapat dalam [Kitab Induk v1.1](DARABARU_MASTER_SPECIFICATION_BIBLE.md); LPM termasuk unsur DaraBaru, berada di luar transaksi aplikasi.

**Sumber:** penjelasan pendiri/penggagas dalam percakapan, 1 November 2026.  
**Status:** definisi awal; diperbarui 2 November 2026 berdasarkan arahan penggagas. Belum menjadi perjanjian kerja sama yang disahkan.

## Identitas dan tujuan

DaraBaru adalah **pergerakan dari Lembaga Pemberdayaan Masyarakat (LPM)**. Rumah operasional awal yang disebut penggagas adalah **LPM Cipondoh Indah**. Fokusnya adalah pemberdayaan pemuda dan pemudi di sektor **teknologi dan ekonomi**. DaraBaru menggunakan akses dan jejaring LPM untuk bekerja sama dengan pemerintah pusat serta unsur legislatif dan yudikatif yang relevan, dengan jangkauan kerja dari kelurahan sampai kota.

DaraBaru harus dijelaskan sebagai gerakan pemberdayaan masyarakat. Arahan penggagas: **Partai Golkar adalah mitra dan official tenant DaraBaru**, bukan pemilik gerakan atau seluruh platform. Status resmi ini adalah sasaran model kerja sama; penetapan organisasi, hak merek, hak akses, pengelolaan data, dan persetujuan publikasinya masih perlu didokumentasikan dan disahkan. Kehadiran Golkar sebagai tenant tidak memberi akses otomatis ke data milik LPM atau tenant lain.

## Arah awal aplikasi

Aplikasi DaraBaru, bila dibangun, sebaiknya membantu kerja gerakan: menampilkan peluang belajar dan kegiatan, menerima kebutuhan serta gagasan pemuda, menghubungkan peserta dengan pelatihan/pendampingan dan peluang ekonomi, mengelola kolaborasi lembaga, serta mencatat hasil yang dapat diverifikasi. Ini adalah hipotesis produk untuk diuji bersama penggagas dan calon pengguna, bukan daftar fitur final.

Layanan harus menjelaskan pihak yang bertanggung jawab dan batas kewenangannya. Kerja sama dengan lembaga negara memerlukan peran, jalur komunikasi, otorisasi, dan ruang lingkup tertulis; aplikasi tidak boleh mengesankan dapat menjanjikan keputusan atau layanan di luar kewenangan para mitra.

## Hal yang perlu diputuskan sebelum PRD

1. Mandat dan penanggung jawab LPM Cipondoh Indah, wilayah pilot spesifik, serta siapa pemilik operasional dan data aplikasi.
2. Sasaran pemuda/pemudi, kebutuhan utama di sektor teknologi dan ekonomi, serta program yang sudah benar-benar tersedia.
3. Bentuk kerja sama yang telah ada dengan pemerintah, legislatif, yudikatif, dan pihak lain; bedakan kerja sama formal dari rencana.
4. Perjanjian tenant Golkar: modul yang digunakan, admin tenant, ruang lingkup program, identitas visual, data, audit, biaya, masa berlaku, serta hubungan dengan situs/SIAPP PG bila ada.
5. Indikator manfaat yang dapat diuji, misalnya penyelesaian pelatihan, akses pendampingan, usaha yang berjalan, atau kebutuhan warga yang ditindaklanjuti.

## Pemisahan dokumen

`golkar_digital_platform_blueprint_v1/` adalah blueprint platform administrasi dan layanan Golkar yang sedang diaudit. Dokumen ini adalah identitas awal DaraBaru. Golkar dapat memiliki ruang kerja tenant di DaraBaru, tetapi fitur administratif pada blueprint Golkar tidak otomatis masuk ke MVP DaraBaru; pemetaan modul dan integrasi perlu keputusan terpisah.

Enam dokumen rancangan aplikasi DaraBaru tersedia di [`darabaru_blueprint_v0/README.md`](darabaru_blueprint_v0/README.md). Dokumen tersebut adalah draf v0.2 dan mengikuti keputusan terbuka di atas.
