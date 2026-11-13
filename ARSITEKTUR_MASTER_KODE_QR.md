# Arsitektur kode QR DaraBaru

## Alur pilot
Tombol tengah membuka kamera. Pindai mengenali format di perangkat tanpa membuka URL asing. Membaca kode tidak membuktikan keaslian atau memberikan hak. Tab QR saya memakai layanan verifikasi yang ada untuk pendaftaran milik warga dengan kader yang ditugaskan. Kader menyelesaikan verifikasi melalui layanan petugas. QR anggota keluarga untuk kehadiran Posyandu tetap merupakan alur terpisah.

## Model data yang diusulkan
Gunakan skema privat PostgreSQL di database operasional agar pencatatan pemakaian dan keputusan layanan dapat berlangsung dalam satu transaksi. Gambar QR dirender dari kode saat dibutuhkan. Registri berikut adalah rancangan, belum migrasi produksi.

| Tabel | Kunci dan isi | Kegunaan |
|---|---|---|
| qr_purposes | purpose_id, kode unik, versi format, masa berlaku, aturan penggunaan | IDENTITY_VERIFY, PROMO_REDEEM, POSYANDU_ATTENDANCE |
| promo_categories | category_id, kode unik, nama | Bansos, jasa gratis, makanan, pakaian dan kategori baru |
| promo_campaigns | campaign_id, category_id, penerbit, wilayah, periode, kuota | Beberapa kampanye dalam kategori yang sama |
| qr_issues | issue_id UUID, purpose_id, digest unik, issued_at, expires_at, wilayah saat terbit, status, replaces_issue_id | Satu baris untuk setiap kode yang berhasil diterbitkan |
| verification_issues | issue_id PK/FK, registration_id FK | Pengaitan khusus pendaftaran |
| promo_issues | issue_id PK/FK, campaign_id FK, penerima bila personal | Pengaitan khusus promo |
| qr_events | event_id, issue_id, event_type, waktu server, actor_id, request_id unik per operasi | Audit penerbitan, penggantian, pemakaian dan pencabutan |

## Algoritma dan transaksi
Untuk promo gunakan awalan DB1-P- diikuti 20 karakter acak alfabet Crockford Base32. Generator kriptografis server mengambil 100 bit acak seragam. Awalan dan kategori tidak memakan 20 karakter tersebut. Simpan HMAC-SHA-256 atas versi, tujuan dan kode dengan kunci server berversi. Indeks unik mendeteksi benturan lalu generator mengulang. Jangan menyandikan NIK, alamat, email, kode wilayah atau nomor urut dalam QR. Untuk kode verifikasi lama, pertahankan UUID dan tautan kader sampai pembaca versi baru tersedia.

Terbitkan melalui fungsi server terautentikasi. Kunci baris pendaftaran saat refresh, tandai kode lama diganti, terbitkan kode baru, lalu catat dua kejadian secara atomik. Terapkan satu kode aktif per pendaftaran. Kode QR tidak lagi dapat dipakai setelah verifikasi. Simpan baris terbitan dan waktu pemakaian untuk audit. Riwayat yang dipertahankan adalah identitas terbitan dan digest, bukan kredensial yang bisa dipakai ulang.

Pisahkan pratinjau dan penukaran. Server memeriksa tujuan, status, kedaluwarsa, peran, penugasan atau kampanye, serta kuota. Untuk promo personal periksa penerima. Penukaran sekali pakai harus mengubah status aktif menjadi terpakai dan mengurangi kuota dalam transaksi yang sama. Dua pemindaian bersamaan hanya boleh menghasilkan satu penukaran. Pengulangan permintaan dengan request_id yang sama mengembalikan hasil sebelumnya. Batasi percobaan per akun/penerbit. Label hasil pemindai warga saat ini hanya pengenalan format.

## Rekap Indonesia dan arsip
Hitung jumlah diterbitkan dari qr_issues, bukan jumlah scan. Kelompokkan menurut tanggal, tujuan, kategori/kampanye, serta kota/kecamatan/kelurahan saat terbit. Laporkan terpakai, diganti, dicabut dan kedaluwarsa terpisah. Satu refresh menambah satu penerbitan, bukan satu penerima. Hitung penerima unik secara terpisah. Catat waktu UTC, tentukan zona waktu laporan. Laporan agregat nasional hanya untuk peran yang diberi kewenangan.

Skema lama case_qr_tokens mempunyai consumed_at, tetapi fungsi issue_case_qr pada migrasi awal menghapus kode sebelumnya saat refresh. Sebelum mengaktifkan statistik nasional, periksa definisi produksi, pasang pencatatan transaksi, uji refresh serentak serta penukaran ganda, dan tetapkan tanggal mulai cakupan. Impor hanya baris lama yang benar-benar tersedia. Riwayat yang sudah terhapus tidak dapat dihitung kembali.

Ekspor bulanan Google Drive di fase berikutnya: gunakan folder khusus pemilik dengan akses terbatas, terpisah dari hasil cetak SPJ. Ekspor rekap agregat dengan periode, jumlah baris dan checksum. Jangan ekspor token, gambar QR aktif, foto atau identitas warga. Catat keberhasilan unggah dan verifikasi checksum sebelum menyatakan periode terarsip. Basis data tetap sumber keputusan saat pindai. Penukaran promo, registri nasional dan ekspor Drive belum aktif di pilot.
## Audit backend QR — 13 November 2026

Pemeriksaan baca-saja atas definisi fungsi, hak akses dan metadata tabel produksi. Cakupan: penerbitan QR pendaftaran, pratinjau, konfirmasi, pemindai warga dan kesiapan registri nasional. Pemeriksaan ini tidak menjalankan transaksi verifikasi atau penukaran.

| Prioritas | Bukti dan dampak | Perbaikan yang perlu dilakukan |
|---|---|---|
| Tinggi | issue_case_qr memeriksa pemilik, tetapi belum memeriksa kelayakan status dan identity_confirmed_at. confirm_case_identity memeriksa peran dan token, tetapi perubahan status belum mensyaratkan kasus masih terbuka atau tugas aktif yang ditetapkan. | Samakan aturan server pada penerbitan, pratinjau, dan konfirmasi. Tegaskan apakah penugasan harus mendahului verifikasi. Validasi cakupan wilayah, bukti, dan konflik kepentingan di server. |
| Tinggi | Konfirmasi membaca token aktif, mengubah pendaftaran, kemudian mengisi consumed_at. Tidak ada penguncian token pada pembacaan awal. Penerbitan juga tidak mengambil kunci per pendaftaran. Hasil pemakaian sekali dan refresh serentak belum terjamin oleh alur tersebut. | Kunci pendaftaran dan token dengan urutan konsisten. Konsumsi melalui perubahan bersyarat dalam transaksi yang sama. Uji dua konfirmasi dan refresh bersamaan dengan data pengujian terisolasi. |
| Tinggi untuk pelaporan | Penerbitan memakai DELETE pada token lama. public.qr_issues belum ada. Jumlah token tersisa tidak dapat dipakai untuk menghitung jumlah kode yang pernah terbit. | Terapkan registri dan peristiwa immutable sebelum melaporkan total nasional. Tetapkan tanggal mulai statistik yang dapat diaudit. |
| Sedang | preview_case_qr dapat membuat tugas dan mengembalikan data pendaftaran. Fungsi pratinjau dan konfirmasi memeriksa peran aktif. Pengecualian konflik kepentingan admin menggunakan nama tampilan dari metadata pengguna. | Pisahkan baca dan penerimaan tugas. Dasarkan pengecualian pada identitas dan mandat resmi, bukan perbandingan nama. |
| Sedang | Peran anon memiliki EXECUTE pada tiga fungsi walaupun isi fungsi menolak sesi tanpa identitas. Tabel token memiliki RLS dan kedua peran anon serta authenticated tidak memiliki SELECT langsung. | Pertahankan isolasi tabel, persempit EXECUTE, dan periksa semua signature setelah migrasi. |
| Sedang | Kode UI menghitung jam kedaluwarsa dari jam perangkat. Dua pasang migrasi lokal memakai versi awalan identik (202611130001 dan 202611130002). | Kembalikan expires_at dari server. Rekonsiliasi histori migrasi sebelum rilis backend selanjutnya. |

Pemindai warga hanya mengenali format di perangkat. Rekomendasi audit belum diterapkan sebagai perubahan produksi; registri promo, agregasi nasional dan arsip Drive tetap tahap rancangan. Ulangi pengujian integrasi sesudah migrasi di lingkungan uji.

## Pembaruan produksi 13 November 2026

Registri metadata qr_issues, rotasi token, pembatasan pada penugasan, waktu kedaluwarsa server, dan pemisahan konfirmasi lapangan dari keputusan staf telah diterapkan untuk jalur yang dipakai portal. Uji transaksi membuktikan kode lama hilang dari pratinjau setelah rotasi dan kode yang dipakai hilang setelah konfirmasi. Lihat [uji pilot](AUDIT_WORKFLOW_PILOT_2026-11-13.md) untuk cakupan dan keterbatasannya. Registri promo, pelaporan nasional, dan arsip Drive masih rancangan.
