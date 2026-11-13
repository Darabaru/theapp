# Peta source code DaraBaru

**Status 11 November 2026:** entry aktif adalah prototipe pendaftaran/kader tanpa backend. Semua data dalam UI bersifat fiktif dan hidup di memori tab.

| Berkas | Fungsi |
|---|---|
| `index.html` | Memuat `src/pilot.tsx`. |
| `src/pilot.tsx` | Router warga, kader, DaraBaru; data simulasi, pendaftaran, tugas, formulir, keputusan contoh. |
| `src/pilot.css` | Tata letak mobile, komponen, responsivitas, dan gerak ringan. |
| `src/pilot-poster.css` | Token dan penyesuaian visual dari poster komponen DaraBaru yang diberikan pengguna. |
| `src/main.tsx`, `src/data.ts`, `src/style.css` | Prototipe Model 2 lama; tidak dimuat oleh entry aktif. |
| `public/manifest.webmanifest` | Metadata aplikasi saat dipasang sebagai web app. |
| `../sql/001_pilot_100_schema.sql` | Rancangan PostgreSQL; belum diterapkan atau dipakai frontend. |

## Rute aktif

- Warga: `/warga`, `/warga/daftar`, `/warga/status`, `/warga/program`.
- Kader: `/kader`, `/kader/tugas`, `/kader/tugas/:id`, `/kader/formulir`, `/kader/formulir/:id`.
- Tim DaraBaru: `/darabaru`, `/darabaru/verifikasi`, `/darabaru/kader`.

Pemilih ruang adalah kontrol demo, bukan autentikasi. Data warga contoh terlihat di semua ruang, sehingga aplikasi ini hanya boleh digunakan dengan alias fiktif. Pendaftaran baru dapat ditugaskan oleh tim; kader mengirim catatan; tim dapat menandai verifikasi setelah catatan dikirim. Tidak ada keputusan kelayakan bantuan atau klaim.

Formulir adalah contoh struktur dan pilihan nonmedis. Form resmi yang akan dibuat pengguna perlu ditinjau sebelum dihubungkan ke backend dan dipakai di lapangan. `public/sw.js` ada dari prototipe lama tetapi tidak didaftarkan oleh entry aktif.

## Acuan visual

Poster `C:\Users\User\Downloads\Poster Sistem Desain DaraBaru.png` adalah acuan desain aktif. Komponen yang diterapkan pada pilot: palet biru tua/biru terang, kartu putih berbayang lembut, tombol utama dan sekunder, badge status, bidang input, menu samping desktop, dan navigasi bawah mobile. Gambar Monas lokal dipakai sebagai latar kartu pembuka. Area merchant dan dashboard calon dewan pada poster adalah referensi komponen fase lain, bukan fitur pilot yang aktif.
