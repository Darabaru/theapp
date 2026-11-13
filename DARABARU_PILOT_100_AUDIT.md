# Audit Kelayakan DaraBaru untuk Pilot 100 Pengguna

**Tanggal:** 7 November 2026 (Asia/Jakarta)  
**Cakupan:** tiga pihak — dewan/calon dewan, warga penerima manfaat, dan DaraBaru. LPM termasuk unsur DaraBaru di luar transaksi aplikasi.  
**Metode:** pembacaan statis dokumen dan DDL. Belum ada aplikasi, database hidup, uji penetrasi, atau simulasi lapangan yang diperiksa.

**Pembaruan 9 November 2026:** pernyataan metode di atas menggambarkan audit awal tanggal 7 November. Prototipe React lokal kini tersedia, tetapi masih menggunakan data simulasi di `localStorage`; belum ada backend, database hidup, autentikasi, atau uji lapangan. Putusan **belum pantas untuk pilot nyata** tetap berlaku. Status tiap komponen dan urutan implementasi ada di [arsitektur backend Model 2](ARSITEKTUR_BACKEND_PILOT_MODEL_2.md).

**Perubahan tahapan pilot:** penggagas memilih [uji awal 7 hari untuk pendaftaran warga dan kerja kader](PILOT_7_HARI_PENDAFTARAN_DAN_KADER.md), tanpa klaim atau penyaluran. Putusan audit ini tetap menjadi gerbang bagi fase manfaat berikutnya. Uji awal pun belum boleh menerima data warga nyata sebelum identitas petugas, batas data, privasi, akses, keluhan, dan pemulihan diuji.

**Perubahan risiko data:** penggagas kemudian memilih NIK/KK terenkripsi, foto geotag verifikasi, dan pendaftaran anak melalui wali. Ini membalik mitigasi data minimum pada temuan P0 versi awal, sehingga perlu [spesifikasi privasi baru](DATA_PRIVASI_PILOT_7_HARI.md), penilaian dampak, pengujian pembatasan akses, perlindungan foto, retensi, dan prosedur insiden sebelum pilot nyata. Foto standar memiliki pengecualian melalui tinjauan manual. Keputusan ini belum diimplementasikan di aplikasi.

## Putusan singkat

**Belum pantas untuk pilot nyata 100 pengguna.** Pantas dilanjutkan sebagai **prototipe dengan data simulasi** dan satu program contoh. Jumlah 100 tidak mengurangi kewajiban menjaga data warga dan mempertanggungjawabkan barang/dana. Versi Bible lama memakai ruang lingkup lima merchant dan beberapa klaim keamanan/hukum yang tidak didukung rancangan. Versi 1.1 menyederhanakan ruang lingkup dan menyediakan DDL awal, tetapi implementasi serta uji lapangan masih harus dilakukan.

## Temuan prioritas

| Prioritas | Temuan pada versi lama | Dampak | Perbaikan pada rancangan pilot | Sisa pekerjaan |
|---|---|---|---|---|
| P0 | Manfaat dikunci oleh evaluasi/aspirasi kepada calon dewan; data per RT/TPS untuk dashboard politik. | Risiko bahwa pemberian materi dikaitkan dengan upaya memengaruhi pemilih; risiko privasi warga yang membutuhkan. | Syarat ini tercatat sebagai arah penggagas, tetapi dinonaktifkan untuk warga nyata sampai telaah hukum tertulis. Form dapat diuji dengan data simulasi. | Penilaian hukum kasus nyata dan keputusan desain final. |
| P0 | DDL lama tidak memisahkan izin per peran, tidak mengaudit transaksi, dan tidak menegakkan kuota/penebusan sekali secara atomik. | Klaim ganda, salah akses, serta laporan yang tidak dapat direkonsiliasi. | DDL baru memuat constraint dasar, event dan audit append-only, serta aturan transaksi API. | Implementasi fungsi layanan transaksional dan uji konkurensi. |
| P0 | NIK/KK di-hash SHA-256 biasa; foto rumah, GPS presisi, dan atribut kerentanan berada di database aktif, disertai klaim “aman jika diretas”. | Data tetap dapat mengidentifikasi warga; hash terstruktur dapat dicocokkan. | Data tersebut tidak diminta secara bawaan pada pilot. | Inventaris data, notice, masa simpan, prosedur hak warga, dan penilaian dampak jika data tambahan diperlukan. |
| P0 | Asal dana/barang, otoritas pengelola, dan persetujuan pengeluaran belum ditetapkan. | Program dapat menerbitkan voucher tanpa stok atau mandat jelas. | Program hanya terbit setelah sumber daya diterima dan diverifikasi; DaraBaru bertanggung jawab pada penyaluran. | Mandat, rekening/penyimpanan, bukti penerimaan, rekonsiliasi, pemeriksa independen. |
| P1 | Lima merchant, warung, posyandu, CSR, referral, dompet, dan SOS bercampur dalam MVP. | Biaya, hak akses, dan kegagalan operasional melonjak untuk 100 pengguna. | Pilot tiga pihak; penyerahan dilakukan DaraBaru. | Simpan ide lain untuk fase yang diputuskan terpisah. |
| P1 | “Official tenant” Golkar diklaim sebagai status, sementara mandat belum tersedia. | Publik dapat menganggap afiliasi dan pengelolaan data sudah disahkan. | Tenant politik belum aktif pada pilot. | Perjanjian, admin, hak merek, data, dan hubungan sistem yang sah. |
| P1 | Pengelompokan keluarga otomatis memakai GPS radius 10 m dan hash KK. | Salah gabung/salah pisah rumah tangga; pengumpulan data berlebih. | Satu klaim per akun per program; duplikasi mencurigakan ditinjau petugas dengan alasan. | Jika batas satu keluarga perlu, rancang proses verifikasi manual yang dapat dikoreksi. |
| P1 | Dinding testimoni dengan foto warga dan rating bawaan positif. | Persetujuan publikasi dan bias hasil tidak jelas. | Dihilangkan dari pilot. | Rancang publikasi sukarela dan verifikasi terpisah bila dibutuhkan. |

## Kriteria lulus sebelum 100 pengguna nyata

1. **Program dan sumber daya:** satu program nyata, kuota terbukti, penanggung jawab dan persetujuan tertulis, metode penyaluran, kriteria dan keberatan diumumkan.
2. **Hukum dan tata kelola:** keterlibatan dewan/calon, sumber barang/dana, pengumpulan data, serta rancangan syarat aspirasi ditelaah sesuai fakta program. Jangan menyimpulkan izin atau pengecualian otomatis dari nama “voucher”.
3. **Keamanan:** autentikasi, MFA petugas, izin per sumber daya, penyimpanan privat, unggahan aman bila ada, rate limit, audit, dan penghapusan akses diuji.
4. **Integritas:** dua warga yang klaim bersamaan tidak melampaui kuota; klaim ulang ditolak; penyerahan ulang ditolak; pembatalan mengembalikan kuota tepat sekali; audit dan perubahan bisnis terjadi dalam satu transaksi.
5. **Operasi:** bukti penerimaan sumber daya, stok awal/akhir, daftar serah terima, selisih, pengembalian, keluhan, backup dan restore dapat diperiksa oleh orang lain.
6. **Pengalaman warga:** syarat jelas, tidak ada janji manfaat sebelum disetujui, alasan penolakan dan jalur koreksi tersedia, warga tanpa ponsel memadai dapat dibantu petugas.

## Rujukan untuk penilaian lanjutan

- [UU Pemilu No. 7 Tahun 2017, Pasal 286](https://peraturan.go.id/files/uu7-2017bt.pdf) — larangan pemberian uang atau materi untuk memengaruhi pemilih. Penerapan pada suatu program bergantung pada fakta operasional.
- [UU Pelindungan Data Pribadi No. 27 Tahun 2022](https://peraturan.go.id/files/Salinan%2BUU%2BNomor%2B27%2BTahun%2B2022.pdf) — kewajiban pengendali dalam memproses dan melindungi data pribadi.
- [Bank Indonesia: perizinan sistem pembayaran](https://www.bi.go.id/id/fungsi-utama/sistem-pembayaran/perizinan/default.aspx) — diperlukan penilaian tersendiri jika kelak ada saldo, uang elektronik, atau jasa pembayaran. Skema pilot tidak memuatnya.
- [OWASP ASVS](https://asvs.owasp.org/) — acuan pengujian kontrol keamanan aplikasi.

**Batas kesimpulan:** audit ini tidak mengesahkan legalitas, keamanan produksi, atau kerja sama pihak mana pun.
