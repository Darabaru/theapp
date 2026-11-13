# Data pribadi dan bukti verifikasi — pilot tujuh hari

**Status 9 November 2026:** keputusan rancangan, belum implementasi atau dasar untuk mulai mengumpulkan data nyata. Penggagas memilih menyimpan NIK dan nomor KK terenkripsi serta foto geotag kader bersama warga sebagai bukti pendaftaran. Warga yang tidak dapat atau tidak bersedia difoto masuk **tinjauan manual DaraBaru dengan bukti alternatif**; akun tidak ditolak otomatis. Anak dapat didaftarkan melalui wali yang diverifikasi. Sebelum pengambilan data, DaraBaru perlu menetapkan pengendali/penanggung jawab, tujuan, pemberitahuan, hak warga, retensi, dan penilaian risiko berdasarkan praktik pilot.

## Model data dan batas akses

| Data | Penyimpanan rancangan | Akses yang diizinkan |
|---|---|---|
| Akun email dan kata sandi | Supabase Auth; kata sandi tidak disalin ke tabel DaraBaru. | Pemilik akun dan mekanisme Auth; petugas tidak meminta kata sandi warga. |
| Profil warga dan hubungan wali | `citizen_profiles` terpisah dari akun. Anak tidak memerlukan akun sendiri; satu profil wali terverifikasi dapat mewakili lebih dari satu anak, termasuk bila pendaftaran dibantu posko tanpa akun email. | Kader hanya kasus yang ditugaskan; pemeriksa sesuai mandat. |
| NIK dan nomor KK | Ciphertext di `private.citizen_identity_vault`, di luar skema API publik. Enkripsi autentik seperti AES-256-GCM dengan nonce acak per nilai dan versi kunci. | Hanya pemeriksa tertentu melalui operasi server yang meminta alasan, mencatat aktor/waktu, dan tidak mengembalikan nilai ke log atau laporan. |
| Pencarian duplikat NIK | HMAC berkunci terpisah dari kunci enkripsi; bukan hash SHA-256 biasa. HMAC tetap diperlakukan sebagai data pribadi. | Operasi verifikasi server; tidak dapat dibaca kader atau pengusul. Nomor KK tidak dijadikan identitas unik karena anggota keluarga berbagi nomor yang sama. |
| Foto kader dan warga/wali/anak | Berkas di bucket Supabase Storage **private** dengan nama acak; database menyimpan referensi, hash integritas, aktor, dan waktu. Pemeriksa mencatat hasil pengecekan orang yang terlihat di `registration_evidence_reviews`. | Kader pembuat bukti dan pemeriksa kasus yang diberi tugas; tidak ada URL publik atau galeri publik. |
| Lokasi foto | Koordinat dan akurasi disimpan terenkripsi terpisah dari berkas; waktu server dan petugas dicatat. | Pemeriksa kasus sesuai tugas. EXIF/GPS perangkat bukan bukti tunggal karena dapat keliru atau dimanipulasi. |
| Bukti alternatif | Alasan, jenis bukti minimum, serta keputusan manual pemeriksa; tidak otomatis lebih lemah daripada foto. | Petugas yang menangani kasus; akses dan retensi sama ketatnya. |

Kunci enkripsi dan HMAC disimpan dalam **Supabase Edge Function secrets**, bukan `VITE_*`, kode, database yang sama, atau Google Drive. Rotasi kunci memakai `key_version`; backup kunci disimpan terpisah dengan akses sangat terbatas. Pada free tier ini masih ada risiko jika akun administrator atau runtime server dibobol; tabel terpisah dan enkripsi bukan janji bahwa data aman secara mutlak. [Dokumentasi secret Edge Functions](https://supabase.com/docs/guides/functions/secrets) dan [bucket private](https://supabase.com/docs/guides/storage/buckets/fundamentals).

## Alur khusus anak dan bantuan posko

1. Wali menunjukkan hubungan/otoritasnya kepada tim DaraBaru; pemeriksa mencatat hasil, siapa yang memeriksa, dan kapan. KK terenkripsi dapat menjadi salah satu bukti, tetapi status wali tidak disimpulkan otomatis hanya dari nomor KK. Hubungan anak mengacu pada profil wali, bukan mensyaratkan akun login wali.
2. Pemberitahuan pemrosesan data anak disampaikan kepada orang tua/wali dan persetujuan yang relevan dicatat secara terpisah dari data orang dewasa. Tidak ada akun login atau profil publik untuk anak.
3. Orang dewasa tanpa email/perangkat dapat dibantu posko. Kader tidak membuat kata sandi atas nama warga atau memakai akun pribadi warga. Petugas mencatat bukti bahwa warga menerima pemberitahuan dan menyatakan pilihan pemrosesan data; nama petugas pencatat bukan pengganti persetujuan warga. Kasus tercatat sebagai bantuan petugas dan warga mendapat cara memeriksa status di posko.
4. Foto bersama adalah jalur bukti standar. **Keputusan penggagas:** untuk pendaftaran anak, foto standar harus menampilkan **anak, wali, dan kader**; pemeriksa DaraBaru memastikan ketiganya terlihat sebelum menerima bukti. Orang tua/wali mendapat penjelasan khusus tentang tujuan, siapa yang dapat melihat foto anak, dan masa simpannya; persetujuan wali dicatat. Bila foto tidak dapat diambil atau wali menolak, kasus masuk tinjauan manual dengan bukti alternatif dan tidak ditolak otomatis. Foto anak tidak dipakai untuk konten publik, profil pemimpin, atau pengenalan wajah.

[UU PDP No. 27 Tahun 2022 Pasal 25](https://peraturan.go.id/files/Salinan%2BUU%2BNomor%2B27%2BTahun%2B2022.pdf) mengatur pemrosesan data anak secara khusus dan persetujuan orang tua/wali. Pasal 27–28 menuntut pemrosesan yang terbatas, spesifik, sah, transparan, dan sesuai tujuan. Rancangan ini memerlukan telaah hukum dan penilaian dampak sesuai pemrosesan sebenarnya sebelum formulir produksi dibuka.

## Retensi, ekspor, dan insiden

- Tetapkan tanggal tinjau retensi sebelum pilot. Pada hari ke-7, pilih secara terdokumentasi apakah data diteruskan ke fase berikutnya dengan tujuan dan pemberitahuan yang sesuai, atau dihapus setelah masa koreksi/keluhan. Tidak ada penyimpanan tanpa batas.
- Backup database harian dan berkas foto dilakukan sebagai dua proses berbeda. Arsip yang dikirim ke Google Drive harus terenkripsi **sebelum** upload, berada di folder organisasi yang aksesnya dibatasi, dan diuji restore. Backup bulanan saja tidak cukup untuk pilot tujuh hari. Google Drive bukan lokasi foto kerja aktif atau pengganti kebijakan retensi.
- Bila ada salah akses, kehilangan perangkat kader, kebocoran kunci, atau foto tersebar, petugas menghentikan akses terkait, menjaga bukti, mencatat insiden, dan menjalankan prosedur pemberitahuan serta pemulihan yang ditetapkan penanggung jawab data.

**Batas implementasi:** tabel rujukan di [SQL pilot](sql/001_pilot_100_schema.sql) belum migrasi; fungsi enkripsi/dekripsi, kebijakan Storage, prosedur backup, dan uji keamanan belum dibuat. Pengumpulan NIK/KK/foto nyata menunggu seluruh kontrol ini berfungsi dan diuji.
