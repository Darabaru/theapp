# Memulai basis data DaraBaru yang baru

Snapshot PostgreSQL 17 ini memuat skema public/private, dua trigger aplikasi di auth.users, hak akses, serta enam master referensi. Pada proyek Supabase kosong, jalankan `psql -X -v ON_ERROR_STOP=1 -f supabase/baseline/restore.sql` lalu `psql -X -v ON_ERROR_STOP=1 -f supabase/baseline/schedule.sql` dengan koneksi tujuan. Restore membuat kunci identitas baru dan mencatat versi sampai 20261114000301. Terapkan migrasi setelah versi tersebut untuk pembaruan selanjutnya. Akun, unit Posyandu, penugasan, serta data transaksi dimulai kosong.

Folder migrations mengikuti 39 versi yang tercatat di produksi. Lima skrip lama yang tidak memiliki entri tersendiri disimpan di migration_sources_legacy untuk penelusuran. Perubahan historis di luar buku migrasi sudah terwakili oleh snapshot. Untuk pemulihan data warga yang ada, gunakan backup database beserta kunci asli. Kunci baru hanya untuk instalasi baru.
