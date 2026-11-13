# Uji pilot DaraBaru · 13 November 2026

Pengujian menggunakan domain warga, kader, dan staf di produksi. Browser memakai satu akun operasional lintas portal untuk navigasi. Transaksi Supabase memakai identitas warga, kader, dan pemeriksa yang berbeda dengan peran database authenticated. Seluruh data transaksi uji dibatalkan dengan ROLLBACK.

| Alur | Hasil dan batas bukti |
|---|---|
| Buat akun | Formulir terbuka dan menolak isian wajib kosong. Pengguna mengonfirmasi sendiri email OTP sampai. Otomasi tidak memasukkan OTP dari kotak masuk. |
| Login dan navigasi | Login tiga portal berhasil. Delapan rute warga, empat rute utama kader, dan halaman admin berhasil dimuat. Lebar uji 390 px untuk warga/kader dan 1440 px untuk staf. |
| Pendaftaran | Pendaftaran dewasa, permintaan koreksi, koreksi, dan penugasan lulus lewat fungsi database. Diperbaiki perbedaan argumen referral pada panggilan koreksi dari UI. |
| Verifikasi QR | Terbitkan, ganti, cek kode lama, baca sebagai kader yang ditugaskan, konfirmasi, lalu periksa sebagai staf. Warga menerima status verified dari backend. Kamera tidak tersedia dan perpindahan mode diuji di browser. Belum ada pemindaian optik dari satu HP ke HP lain. |
| Pemeriksaan akhir | Konfirmasi kader sebelumnya langsung menyetel verified sehingga staf mendapat galat. Sesudah perbaikan kasus tetap assigned dengan waktu konfirmasi sampai diperiksa staf. Uji ini mencakup jalur enam argumen yang dipakai portal. Penanganan kasus historis belum diperiksa per warga. |
| Keluarga | Buat rumah dan tambah anggota lulus pada backend. Gabung dengan kode mengembalikan sukses tetapi get_my_household pada akun kedua tetap kosong. Perlu alur pengaitan anggota dengan bukti identitas atau persetujuan pengelola rumah, karena akses anggota mencakup data keluarga. |
| Tujuh formulir kader | Setiap editor dibuka dan menerima ketikan. Simpan dan baca ulang baris untuk setiap template menggunakan akun kader sintetis dalam transaksi. Data jawaban sintetis menguji penyimpanan, bukan aturan setiap pertanyaan klinis. Penyimpanan satu template setelah dinonaktifkan ditolak. |
| Katalog dan status | Halaman program dan status bisa dibuka. Implementasi katalog masih memuat aksi klaim. Pilot tujuh hari mensyaratkan katalog saja. Tidak mengirim klaim produksi. |
| Akun dan data pribadi | Inspeksi kode menemukan nilai KTP contoh serta tampilan verifikasi staf pada profil. NIK/KK ditulis ke metadata akun. Belum ada bukti mekanisme terenkripsi dengan pembukaan terbatas yang diminta pilot. |
| Kunjungan fisik dan bukti | Izin kamera yang ditolak tercakup. Pengambilan foto/geotag di perangkat fisik, lampiran setiap formulir, pendaftaran anak melalui wali, klaim promo, serta pengujian simultan belum dicakup. |

Untuk mengulang navigasi jalankan `python scripts/qa_portal_workflow.py` dari akar proyek. Jalankan `scripts/qa_pilot_transaction.sql` utuh sebagai satu transaksi pada proyek dengan skema pilot dan tujuh template aktif. Skrip tidak mencetak kredensial atau data pribadi.
