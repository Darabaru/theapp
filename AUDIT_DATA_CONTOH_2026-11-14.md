# Audit data contoh portal produksi, 14 November 2026

Entri Vite adalah app/src/live.tsx. Pemeriksaan dependensi lokal menemukan 21 modul TypeScript/JavaScript. Jalankan python scripts/audit_portal_literals.py untuk mendeteksi kembalinya identitas contoh, rekening lama, URL Drive tertanam, atau impor prototipe. Pemeriksaan pola tidak mendeteksi semua kemungkinan nilai rekaan.

Pada database produksi, kedua program dengan UUID seed berstatus paused dan acara dengan UUID seed berstatus cancelled. Sebelum perubahan terdapat nol klaim dan nol formulir terkait. Migrasi membatasi pembaruan pada ID, judul, dan kondisi operasional lama. Feed mendiskualifikasi acara batal dan notifikasi acaranya. Katalog warga menyaring status published.

Centang profil mengikuti status unit dan pemberitahuan pengelolaan mengikuti izin dari backend. Sasaran kosong dan nol eksplisit dibedakan pada penyimpanan dan tampilan. Total sasaran hanya muncul setelah ketiga kelompok terisi. RPC anggota keluarga tidak lagi menetapkan anak, laki-laki, dan tanggal lahir hari ini saat masukan hilang. Uji transaksi keluarga dengan input eksplisit lulus dan dibatalkan kembali.

## Data produksi yang membutuhkan keputusan pengelola

Satu rumah memiliki kode persis sama dengan seed migrasi lama, tanpa akun pemilik, dengan tiga anggota tanpa akun terkait. Keberadaan catatan layanan turunannya serta persetujuan pengarsipan belum dipastikan. Satu unit juga memiliki sasaran 54/12/40 dan satu unit memiliki pasangan rating 4,9 dan 28 ulasan, sama dengan nilai contoh historis. Kecocokan angka saja tidak memastikan data keliru. Nilai tersebut belum divalidasi dan tetap tersimpan.

Pemeriksaan ini tidak memverifikasi kebenaran identitas warga, semua master lapangan, berkas arsip, ataupun setiap kombinasi interaksi di browser.
