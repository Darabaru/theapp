# Audit isolasi akun DaraBaru — 14 November 2026

## Temuan dan tindakan

- Perpindahan portal warga/kader/staff sebelumnya membawa access token dan refresh token di fragmen URL, lalu memasang sesi tersebut di portal tujuan. Alur itu dapat mengganti akun yang sedang terbuka di subdomain tujuan. Perpindahan sekarang membuka halaman masuk dan mengakhiri sesi lokal portal tujuan; fragmen lama dibuang.
- Saat aplikasi dimulai, sesi lokal dibandingkan dengan identitas yang dikembalikan server Auth. Sesi tidak cocok atau tidak valid dihapus. Seluruh halaman di-remount saat ID akun berubah.
- Cache profil keluarga dan pengaturan formulir Posyandu yang tidak terikat ID akun dihapus. Hasil permintaan lama tidak boleh menimpa data akun yang baru masuk.
- RLS dan izin langsung ditutup untuk peran akun, laporan kader, klaim, data tumbuh kembang, rujukan medis, keanggotaan Posyandu, data operasional dan rekening unit, statistik global, dan objek avatar. Fungsi sensitif lama diberi pemeriksaan kepemilikan/keanggotaan atau dinonaktifkan.
- Direktori rumah sakit tetap bisa dibaca publik, tetapi hanya entri aktif melalui RLS.

## Verifikasi

- Simulasi dua akun berbeda: masing-masing mendapat nol baris milik akun lain pada peran, laporan kader, dan klaim.
- Fungsi ringkasan pertumbuhan menolak akun yang tidak berhak; token QR anak tidak ada dalam hasil. Fungsi rujukan menolak akun di luar unit.
- API objek avatar hanya memperlihatkan folder milik pengguna yang sedang masuk.
- Izin SELECT anonim/akun biasa atas data rekening unit dan statistik global tidak ada; fungsi lama penghapusan kader tidak dapat dieksekusi akun biasa.
- Pemeriksaan tipe TypeScript dan build Vite berhasil. `git diff --check` bersih.
- Situs aktif `warga.darabaru.online`, `kader.darabaru.online`, dan `staff.darabaru.online` sama-sama mengembalikan HTTP 200 dan bundle `index-blZH4Ec4.js` setelah deploy.
- Bundle aktif tidak lagi memuat penanda pemindahan refresh token dalam URL dan sudah mengarahkan pergantian portal ke halaman masuk.

## Batas pengujian

Belum ada uji interaktif dengan kata sandi kedua akun pengguna. Verifikasi antarakun dilakukan pada kebijakan database menggunakan identitas kedua akun dan pada kode alur sesi. Browser yang sudah terbuka sebelum deploy perlu dimuat ulang agar menjalankan bundle terbaru.
