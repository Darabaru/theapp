# DaraBaru — pilot 7 hari pendaftaran warga dan kerja kader

**Keputusan kerja 9 November 2026.** Fase ini menguji pendaftaran, bantuan posko, penugasan kader, verifikasi, keluhan, dan audit DaraBaru. **Tidak ada klaim, voucher, persetujuan manfaat, atau pengantaran paket kepada warga selama tujuh hari ini.** Prototipe React yang sekarang menampilkan alur Model 2 adalah simulasi untuk fase berikutnya, bukan antarmuka yang siap dibuka kepada warga pilot.

## Cakupan dan aktor

| Aktor | Boleh melakukan | Tidak boleh melakukan |
|---|---|---|
| Warga | Mendaftar sendiri dengan email terverifikasi atau dibantu di posko; melihat status pendaftarannya; mengajukan koreksi/keluhan. | Mengajukan klaim manfaat pada fase ini. |
| Kader yang ditugaskan | Membantu pendaftaran di posko/lapangan, melihat hanya kasus yang ditugaskan, mencatat upaya kunjungan dan temuan faktual, menjawab pertanyaan awal. | Menyetujui identitasnya sendiri, membuka data RT lain, memutuskan kelayakan bantuan, atau menghapus catatan audit. |
| PIC DaraBaru | Menugaskan kader dan memantau tenggat, mutu, serta keluhan. | Menganggap catatan kader sebagai verifikasi final tanpa pemeriksaan sesuai mandat. |
| Tim pemeriksa DaraBaru | Memutuskan status verifikasi pendaftaran, alasan koreksi, dan sengketa; mengaudit tindakan kader. | Menjadikan aspirasi politik atau foto warga sebagai syarat otomatis untuk menerima bantuan masa depan. |
| Pengusul/pemimpin | Menampilkan profil publik, visi, misi, dan penjelasan program yang faktual dan disetujui untuk tayang. | Melihat daftar pendaftar, alamat, identitas, hasil kunjungan, atau preferensi politik warga. |

Peran kader adalah subperan operasional DaraBaru dengan penugasan terbatas wilayah dan waktu. Keluhan tentang seorang kader harus dapat langsung masuk ke tim DaraBaru lain, tanpa harus diselesaikan oleh kader yang dikeluhkan.

## Alur dan waktu layanan

1. Warga mendapat pemberitahuan tujuan pendataan, jenis data, akses, masa simpan, dan kanal koreksi sebelum mendaftar. Akun email diverifikasi; warga tanpa perangkat atau email pribadi mendapat bantuan posko tanpa menyerahkan kata sandi kepada kader.
2. PIC DaraBaru menugaskan kasus verifikasi kepada kader tertentu. Target kunjungan/cek alamat **1–3 hari kerja** pada jam **08.00–17.00 WIB**; tanggal dan hasil upaya dicatat. Kunjungan tetap memperhatikan keselamatan, privasi, dan kesempatan warga untuk menjadwalkan ulang.
3. Kader mencatat temuan dan hambatan faktual. Tim DaraBaru meninjau serta memberi status `menunggu`, `perlu_perbaikan`, `terverifikasi`, atau `ditolak_dengan_alasan`. Status verifikasi pendaftaran **bukan** keputusan kelayakan bantuan.
4. Kader menjawab pertanyaan umum; keluhan atau sengketa meningkat ke PIC/tim DaraBaru dengan nomor kasus dan batas tindak lanjut. Warga dapat memeriksa status tanpa bergantung pada kader yang sama.
5. Pada akhir tujuh hari, tim merekonsiliasi jumlah akun, kasus ganda, kunjungan, koreksi, keluhan, insiden, dan akses petugas. Laporan untuk pengusul hanya agregat yang aman dipublikasikan.

**Kehadiran di rumah** adalah kebutuhan verifikasi alamat yang perlu alternatif: jadwal ulang, posko, atau perwakilan sesuai aturan tertulis. Menjadikannya syarat mutlak bantuan akan merugikan warga yang bekerja atau sedang tidak berada di rumah. Aturan manfaat baru diputuskan pada fase klaim berikutnya.

## Data identitas dan bukti verifikasi

- Penggagas memilih NIK dan nomor KK terenkripsi, foto geotag kader bersama warga sebagai bukti standar, serta pendaftaran anak melalui wali. Penyimpanan dan akses diuraikan di [spesifikasi privasi pilot](DATA_PRIVASI_PILOT_7_HARI.md). Tidak ada angka NIK/KK mentah di profil aplikasi, log, laporan, atau Drive.
- Jika warga tidak dapat atau tidak bersedia difoto, kasus masuk tinjauan manual DaraBaru dengan bukti alternatif; bukan penolakan otomatis. Lokasi foto adalah data privat dan bukan bukti tunggal kebenaran alamat.
- Untuk anak, jalur foto standar menampilkan anak, wali, dan kader sesuai keputusan penggagas. Pemeriksa DaraBaru memeriksa ketiganya; jika foto tidak tersedia, bukti alternatif ditinjau manual. Foto anak tetap privat dan tidak dipublikasikan.
- Sebelum data nyata diambil, tetapkan tujuan spesifik, dasar pemrosesan, akses, retensi, prosedur hak warga, dan penilaian risiko. Pemisahan tabel dan enkripsi saja tidak memenuhi seluruh kewajiban tersebut. Foto dan data warga tidak tampil kepada pengusul atau publik.
- Konten profil pemimpin tersedia sebagai informasi publik terpisah dari keputusan verifikasi dan bantuan. Tidak ada profil dukungan/pilihan politik per warga atau pengaitan data pendaftaran dengan kampanye. Materi dan hubungan pengusul dengan bantuan nyata memerlukan telaah hukum berdasarkan praktik sebenarnya.

## Sistem stok untuk fase bantuan berikutnya

Stok disiapkan sebagai modul yang bisa diaudit meski **tidak dipakai untuk klaim pada pilot tujuh hari**. Rancangan minimum: katalog jenis paket/SKU, lokasi penyimpanan, asal dan bukti penerimaan, jumlah masuk, pemindahan antar lokasi, alokasi untuk program, serah ke petugas, kembali ke posko, serah ke warga, penyesuaian dengan persetujuan, dan hitung fisik berkala. Setiap gerakan menyimpan aktor, waktu, jumlah, lokasi asal/tujuan, referensi, dan alasan. Saldo dihitung dari pergerakan; koreksi dibuat sebagai entri baru, bukan mengubah catatan lama. Stok yang dijanjikan berbeda dari stok fisik yang telah diterima. **Asentra adalah ERP milik penggagas; rincian kesamaan alur dan integrasinya ditunda atas arahan penggagas.**

## Backup dan pemulihan

Untuk free tier, ekspor database secara **harian selama pilot** dan simpan salinan terenkripsi di lokasi terbatas di luar Supabase, misalnya Google Drive milik organisasi dengan akses minimal dan MFA. Uji restore sebelum pilot. Arsip bulanan boleh ditambahkan untuk retensi, tetapi **backup akhir bulan saja dapat menghilangkan hampir seluruh data pilot tujuh hari** bila terjadi kegagalan. Metadata database dan berkas Storage harus dicadangkan terpisah; mengunggah ke Drive bukan alasan untuk menghapus bukti aktif dari aplikasi tanpa kebijakan retensi dan uji pemulihan. Jangan menaruh ekspor NIK/KK atau foto mentah di folder Drive bersama.

## Gerbang sebelum warga nyata masuk

1. PIC, kader, pemeriksa, wilayah, jadwal, serta jalur keluhan ditetapkan dan dilatih.
2. Pemberitahuan privasi, alur wali, pengecualian foto, retensi, enkripsi NIK/KK, bucket foto private, dan audit pembukaan identitas disahkan serta diuji.
3. Auth email, SMTP, batas akses kader, audit server, dan pengujian kebocoran lintas wilayah lulus.
4. Backup harian, akses Drive terbatas, dan restore dari salinan diuji.
5. Materi pemimpin/program dan keterkaitannya dengan bantuan ditelaah sesuai fakta hukum dan operasional.
6. Antarmuka pilot hanya membuka pendaftaran/verifikasi/keluhan; tombol klaim Model 2 tidak tersedia untuk warga nyata pada fase ini.

**Ukuran hasil hari ke-7:** jumlah pendaftaran berhasil, kegagalan email, waktu verifikasi, kasus duplikat yang ditangani manusia, kunjungan gagal/jadwal ulang, keluhan terbuka/selesai, selisih akses lintas wilayah, serta hasil uji restore. Lanjut ke fase klaim hanya setelah temuan kritis ditutup dan satu program beserta stok fisiknya disahkan.
