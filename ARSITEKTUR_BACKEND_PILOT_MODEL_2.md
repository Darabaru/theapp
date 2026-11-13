# Arsitektur backend pilot DaraBaru — Model 2

**Status 9 November 2026:** peta implementasi dan kriteria uji, bukan deskripsi sistem yang sudah berjalan. Aplikasi saat ini adalah prototipe React dengan data simulasi di `localStorage`. [Kitab Induk](DARABARU_MASTER_SPECIFICATION_BIBLE.md), [spesifikasi Model 2](Master_tabel_darabaru/09_transaksi_terpadu/SPESIFIKASI_ALUR_BANTUAN_PENGANTARAN_MODEL_2.md), [skema SQL pilot](sql/001_pilot_100_schema.sql), dan [audit kelayakan](DARABARU_PILOT_100_AUDIT.md) tetap menjadi acuan keputusan.

**Tahapan:** [pilot pertama tujuh hari](PILOT_7_HARI_PENDAFTARAN_DAN_KADER.md) menguji pendaftaran dan kader tanpa klaim. Dokumen ini menyiapkan backend Model 2 untuk fase manfaat setelah gerbang pilot pertama lulus. Modul stok dapat dirancang dan diuji tanpa membuka klaim bagi warga.

## Prinsip yang tidak boleh dilanggar

- Pilot melayani tiga pihak: warga, pengusul, dan DaraBaru. Kader lapangan serta petugas pengantar adalah fungsi DaraBaru dengan akses hanya pada penugasan wilayah/kasusnya, bukan sumber data warga untuk pihak lain.
- Keputusan klaim dan status penyerahan terpisah. Pilihan ambil sendiri atau diantar tidak mengubah kelayakan. Klaim yang telah disetujui tidak kedaluwarsa otomatis karena antrean, gagal antar, atau lewat 72 jam. Pembatalan memerlukan kebijakan, alasan, petugas berwenang, pemberitahuan, dan jejak audit; pelepasan reservasi terjadi tepat sekali.
- Browser tidak dipercaya sebagai sumber identitas, kuota, kapasitas, atau audit. Seluruh pemeriksaan dan perubahan penting dilakukan di API dan satu transaksi database.
- Fase pendaftaran tujuh hari merancang NIK/KK terenkripsi dan foto geotag privat dengan pengecualian manual; [spesifikasi privasi](DATA_PRIVASI_PILOT_7_HARI.md) adalah gerbang sebelum pengumpulan nyata. Foto KTP mentah, data kesehatan, dan pengenalan biometrik tidak menjadi input bawaan Model 2.
- Dashboard pengusul hanya memakai hasil agregat yang disetujui. Data penerima dan pengantaran tidak dipakai untuk pemetaan dukungan politik.

## Target integrasi Supabase dan Cloudflare

```text
Browser → Cloudflare Pages (React/Vite, berkas statis)
        → Supabase Auth (sesi pengguna)
        → Supabase Edge Functions (API dan pemeriksaan aktor)
        → fungsi PostgreSQL transaksional (keputusan, kuota, stok, kapasitas, audit)
        → tabel PostgreSQL dengan RLS aktif
```

Cloudflare Pages tidak menyimpan data bisnis atau kunci rahasia. Browser hanya mendapat kunci publik dan sesi pengguna; kunci rahasia Supabase berada di server. Semua pembacaan privat dan perubahan bisnis melewati Edge Functions. Server memvalidasi sesi, mengambil peran aktif dari database, memeriksa kepemilikan/tugas, dan mengembalikan field minimum. Pemanggilan dengan kunci rahasia melewati RLS, sehingga pemeriksaan server ini wajib dan diuji. RLS tanpa policy dan grant browser yang dicabut menjadi perlindungan tambahan terhadap akses langsung, bukan pengganti otorisasi server. Jangan menerima `actor_user_id`, peran, atau keputusan kelayakan dari isi permintaan browser sebagai kebenaran.

Konfigurasi API membatasi asal frontend yang diizinkan untuk CORS dan menerapkan pembatasan permintaan di titik API Supabase; perlindungan pada domain Cloudflare Pages saja tidak membatasi endpoint Supabase yang dipanggil langsung. CORS bukan otorisasi. Kode transaksi PostgreSQL harus membiarkan kesalahan menggagalkan seluruh transaksi, bukan menangkap kesalahan lalu mengembalikan `success: false` setelah sebagian perubahan tersimpan. Kode API memetakan kesalahan ke respons aman dengan ID permintaan, tanpa membocorkan data pribadi di log.

**Keputusan penggagas 9 November 2026:** warga **mendaftar sendiri** dengan email dan kata sandi melalui Supabase Auth. Email harus terverifikasi sebelum profil layanan dan peran warga diaktifkan; akses tidak boleh bergantung pada tombol verifikasi di UI saja. `app_users.id` dalam [skema rujukan](sql/001_pilot_100_schema.sql) mengacu ke `auth.users.id`; email dan hash kata sandi dikelola Supabase Auth, bukan disalin ke tabel aplikasi. Aplikasi menyimpan profil layanan minimum dan mencatat persetujuan/notice saat aktivasi. Akun petugas memakai MFA dan peran diberikan melalui proses admin yang tercatat; pendaftaran mandiri tidak pernah memberikan peran petugas. Pemulihan dan penghapusan akun perlu prosedur tertulis sebelum pilot nyata.

**Keputusan sumber daya:** satu klaim yang disetujui mencadangkan **satu paket**. Operator DaraBaru mencatat penerimaan paket fisik dan serah terimanya; pemeriksa tidak boleh menerima klaim hanya berdasarkan komitmen donasi yang belum menjadi stok terverifikasi. Koreksi stok memerlukan alasan dan jejak peristiwa baru.

**Keputusan pembatalan:** klaim disetujui baru **layak ditinjau** setelah **14 hari sejak persetujuan** dan **tiga upaya kontak faktual yang tidak berhasil pada hari yang berbeda** dicatat di `claim_contact_attempts`. Hanya pemeriksa DaraBaru yang dapat membuka `claim_cancellation_reviews` setelah tinjau manual. Jika email gagal terkirim, petugas wajib mencoba layanan langsung atau kanal lain dan mencatat hasilnya. Respons warga atau janji pengambilan menghentikan jalur pembatalan untuk kasus itu dan memerlukan tindak lanjut layanan. Pemberitahuan pembatalan yang **berhasil disampaikan** membuka **tujuh hari masa keberatan**; klaim tetap `approved` dan kuota tetap dicadangkan selama masa itu. Jika warga mengajukan keberatan, pemeriksa meninjaunya sebelum putusan akhir. Jika pemberitahuan tidak dapat disampaikan, kasus dieskalasi dan tidak dibatalkan otomatis. Setelah masa keberatan serta putusan akhir pemeriksa, reservasi boleh dilepas tepat sekali; paket yang sudah keluar dari posko harus terbukti kembali. Ambang 14 hari/tiga kontak tidak membatalkan hak secara otomatis.

### Kontrak API minimum

| Operasi | Aktor | Syarat dan hasil |
|---|---|
| `GET /programs`, `GET /programs/:id` | Warga atau publik sesuai keputusan penerbitan | Hanya program terbit dan field publik. Tidak memuat kontak penerima. |
| `POST /claims`, `GET /claims/:id` | Warga terautentikasi | Satu klaim per warga per program; pembacaan hanya miliknya. Pengulangan permintaan memakai idempotency key. |
| `POST /claims/:id/decision` | Pemeriksa DaraBaru | Kriteria, paket fisik terverifikasi, dan kuota diperiksa; keputusan, reservasi, event, dan audit satu transaksi. Penolakan memuat alasan. |
| `POST /programs/:id/stock-receipts` | Operator DaraBaru | Mencatat paket yang benar-benar diterima, sumber dukungan, bukti, dan audit; stok masuk tidak berasal dari angka komitmen saja. |
| `POST /claims/:id/method` | Warga pemilik klaim | Hanya sesudah disetujui; pilihan tidak mengubah hak bantuan. |
| `POST /deliveries/:id/assign` | Petugas berwenang | Kunci baris kapasitas tanggal; penugasan, log, dan audit satu transaksi. |
| `POST /deliveries/:id/dispatch`, `POST /deliveries/:id/handover` | Petugas yang ditugaskan | Transisi berurutan; serah terima menulis pergerakan stok dan kuota tepat sekali. |
| `POST /fulfillments/:id/confirm`, `POST /complaints` | Warga pemilik | Konfirmasi setelah serah terima; keluhan tetap tersedia untuk sengketa. |
| `GET /programs/:id/results` | Pengusul terverifikasi | Hanya hasil agregat programnya; tidak memuat daftar penerima. |
| `POST /claims/:id/cancellation-reviews` | Pemeriksa DaraBaru | Membuka tinjauan hanya setelah 14 hari dan tiga upaya kontak gagal pada hari berbeda; belum membatalkan klaim. |
| `POST /cancellation-reviews/:id/notice` | Petugas DaraBaru berwenang | Mencatat bukti pemberitahuan tersampaikan dan tenggat keberatan tujuh hari; email gagal memerlukan kanal lain. |
| `POST /cancellation-reviews/:id/appeal` | Warga pemilik klaim | Mencatat keberatan dan menghentikan finalisasi sampai diperiksa. |
| `POST /cancellation-reviews/:id/finalize` | Pemeriksa DaraBaru | Setelah masa keberatan dan rekonsiliasi paket; pembatalan, pelepasan satu reservasi, event, dan audit satu transaksi. |

Endpoint pembatalan klaim disetujui terdiri dari pembukaan tinjauan, penyampaian pemberitahuan, penerimaan keberatan, dan finalisasi pemeriksa; belum ada implementasinya. Finalisasi hanya boleh terjadi setelah tujuh hari sejak pemberitahuan diterima, tidak ada keberatan yang belum diputuskan, dan penguasaan fisik paket telah direkonsiliasi. Klaim `submitted` yang ditarik warga perlu keputusan tersendiri dan tidak boleh mengurangi reservasi yang belum pernah dibuat.

Nama endpoint di atas adalah kontrak rancangan, belum API yang berjalan. Respons mutasi mengembalikan status dan ID yang dapat dibaca ulang; jangan menjanjikan waktu respons tertentu sebelum pengukuran. Input divalidasi di server dan kesalahan memakai bentuk yang konsisten serta ID permintaan untuk penelusuran.

### Invarian database

- `claims.status` memuat keputusan saja: `submitted`, `under_review`, `needs_info`, `approved`, `rejected`, `cancelled`. Status serah terima hanya di `fulfillments.status`. `cancelled` tidak boleh dipakai untuk kedaluwarsa otomatis klaim yang telah disetujui. `claim_contact_attempts` dan `claim_cancellation_reviews` mendukung tinjauan, pemberitahuan, dan keberatan; keduanya tidak mengubah status klaim tanpa finalisasi pemeriksa.
- `programs.total_quota` menghitung **paket** (satu paket per klaim), bukan nilai rupiah atau jumlah baris sumber dukungan. `program_resources` mencatat asal dan bukti; `program_stock_movements` mencatat paket fisik yang diterima, disesuaikan, diserahkan, atau dikembalikan oleh operator DaraBaru. Publikasi memerlukan stok terverifikasi yang cukup. Perbedaan stok memerlukan koreksi beralasan dan rekonsiliasi, bukan pengubahan log lama.
- Setiap persetujuan menaikkan `reserved_quota` sekali. Serah terima menurunkan reservasi dan menaikkan `fulfilled_quota` sekali. Kegagalan pengantaran tidak mengubah keduanya. Pembatalan setelah persetujuan hanya melalui kebijakan tinjau manual.
- Baris `delivery_capacity_days` adalah titik kunci per tanggal. Penugasan menaikkan `booked_count` sekali. Slot boleh dilepas jika tugas dibatalkan **sebelum** berangkat; setelah `dispatched`, slot tanggal itu tetap terpakai meski percobaan gagal. Percobaan ulang pada tanggal baru memakai slot baru. `delivery_tasks` menyimpan rincian, sedangkan `fulfillments.status` tetap sumber status tunggal.
- Setiap perintah mutasi memiliki `idempotency_key`. Pengulangan dengan isi yang sama mengembalikan hasil yang sama; isi berbeda dengan kunci sama ditolak. `command_idempotency` ditulis dalam transaksi yang sama dengan efek bisnisnya. Perintah SQL/RPC dan pengujian konkurensi masih harus dibuat.

Untuk Supabase, simpan perubahan skema sebagai migrasi berurutan di `supabase/migrations/` setelah keputusan operasional di bawah disahkan. Jangan menjalankan file referensi `sql/001_pilot_100_schema.sql` langsung pada proyek berisi data nyata. Fungsi dengan hak lebih tinggi harus memeriksa aktor di dalamnya atau hanya dapat dipanggil server yang telah memverifikasi sesi; batasi `EXECUTE` dan tetapkan `search_path` secara eksplisit.

## Delapan komponen dan keputusan implementasi

| Komponen | Keadaan sekarang | Rancangan yang dipakai saat backend dibangun | Bukti lulus |
|---|---|---|---|
| 1. Gerbang: identitas, izin, pembatasan permintaan | Tiga tampilan demo dapat dipilih tanpa login; tidak ada RBAC server atau rate limit. | API mengautentikasi setiap aktor dan memeriksa peran, kepemilikan, penugasan, serta wilayah layanan pada setiap operasi. Admin tidak otomatis boleh membaca seluruh isi data warga. MFA untuk petugas berwenang. Batasi permintaan menurut endpoint, akun, dan sinyal penyalahgunaan; jangan menetapkan `10/IP/menit` sebagai angka universal karena jaringan bersama dapat memblokir warga sah. | Warga tidak dapat membaca klaim orang lain; pengusul hanya menerima agregat; petugas hanya menerima tugasnya; uji akses lintas peran dan penyalahgunaan menghasilkan penolakan yang benar. |
| 2. Penerimaan input: validasi dan unggahan | Form demo membatasi panjang beberapa teks; belum ada DTO, validasi server, atau unggahan. | Validasi struktur, panjang, rentang, dan hubungan data di API; gunakan kueri berparameter dan encoding sesuai konteks keluaran. Jangan menghapus tanda baca keluhan semata karena menyerupai SQL. NIK/KK terenkripsi dan foto verifikasi fase pendaftaran memerlukan pembatasan ukuran/jenis berkas, bucket private, akses kasus, retensi, serta alur bukti alternatif. | Input rusak ditolak tanpa mengubah transaksi; teks warga ditampilkan aman; berkas yang tidak diizinkan tidak tersimpan. |
| 3. Layanan inti dan state machine | Model 2 disimulasikan dalam `app/src/data.ts`; SQL baru berupa baseline. | Implementasikan transisi klaim dan penyerahan sebagai operasi API yang memeriksa aktor dan status lama. Reservasi kuota, perubahan status, serta event/audit ditulis dalam satu transaksi. Penugasan mengunci kapasitas tanggal layanan; idempotency mencegah pengulangan serah terima. | Uji dua klaim/penugasan serentak, duplikasi, transisi ilegal, gagal antar, jadwal ulang, konfirmasi, sengketa, dan pemulihan transaksi. |
| 4. Cache | Tidak ada Redis; state browser hanya data demo. | Mulai dengan kueri PostgreSQL yang diindeks dan diukur. Bila pembacaan agregat menjadi mahal, tambahkan cache berumur pendek untuk data yang boleh terlambat. PostgreSQL tetap sumber kebenaran kuota dan hak bantuan; invalidasi cache tidak boleh menentukan persetujuan klaim. | Pengukuran beban menunjukkan kebutuhan; hasil keputusan tetap benar saat cache kosong, terlambat, atau gagal. |
| 5. Pekerjaan latar dan offline | Tidak ada broker, outbox, atau sinkronisasi transaksi offline. Service worker hanya membantu memuat berkas aplikasi. | Simpan keputusan inti sebelum memberi respons berhasil. Tambahkan outbox transaksional hanya saat notifikasi eksternal benar-benar diaktifkan. Pengiriman ulang harus idempoten. Alur petugas tanpa sinyal memerlukan rancangan konflik, bukti waktu, dan identitas perangkat; sampai itu ada, tampilkan status belum tersimpan dan sediakan prosedur pencatatan manual. | Kegagalan penyedia pesan tidak menggagalkan transaksi; pengiriman ulang tidak menggandakan serah terima; uji putus jaringan dan konflik lulus sebelum fitur offline dinyatakan tersedia. |
| 6. Pemantauan dan pemutus gangguan | Aktivitas demo dapat diubah di browser; tidak ada monitoring server atau `/darabaru/maintenance` aktif. | Catat metrik kesehatan API, antrean tertunda, kegagalan, dan kapasitas; log terstruktur memakai ID permintaan dan aktor tanpa menyalin PII ke log. Sediakan alarm dan prosedur penanganan manual. Pemutus gangguan hanya untuk dependensi tertentu; gangguan notifikasi tidak boleh otomatis membatalkan hak atau mematikan semua pendaftaran. | Alarm teruji, sebab insiden dapat ditelusuri, dan layanan inti pulih tanpa kehilangan atau menggandakan transaksi. |
| 7. Keamanan dan privasi data | Prototipe tidak mengumpulkan NIK/KK/foto; skema rujukan fase pendaftaran kini memuat vault dan metadata bukti, belum diimplementasikan. | Batasi akses alamat/kontak menurut tugas; NIK/KK dan lokasi dienkripsi dengan kunci server di luar database; foto di bucket private; hanya pemeriksa tertentu dapat membuka identitas dengan alasan dan audit. Tetapkan retensi, hak warga, dan pemulihan kunci. Masking tampilan saja tidak cukup. | Uji izin baca, rotasi kunci, backup/restore, retensi, dan respons insiden sesuai data yang benar-benar diproses. |
| 8. Pekerjaan terjadwal | Tidak ada cron atau `flushExpiredVouchers(72)` aktif. | Jadwalkan pengingat tinjau antrean, rekonsiliasi stok, backup, dan penghapusan data sementara sesuai retensi. Job hanya menandai klaim yang perlu ditinjau manusia; jangan mencabut klaim disetujui atau mengembalikan kuota otomatis pada usia 72 jam. Proyeksi dashboard dibuat hanya setelah pengukuran. | Job dapat dijalankan ulang tanpa efek ganda; antrean terlambat dieskalasi; hak yang disetujui dan audit tetap utuh. |

## Urutan pembangunan

1. **Dasar operasional:** tetapkan satu program nyata, mandat penanggung jawab, bukti stok/sumber daya, kriteria, petugas, alur keluhan, dan batas data. Selesaikan telaah hukum atas peran pengusul sebelum menerima warga nyata.
2. **Backend minimum:** migrasi Supabase, autentikasi, izin per tindakan, Edge Functions untuk API program/klaim/penyerahan/keluhan, fungsi PostgreSQL transaksional untuk kuota/stok/kapasitas, audit server, backup serta pemulihan.
3. **Uji kesiapan:** jalankan uji konkurensi, akses lintas peran, duplikasi, jaringan gagal, sengketa penyerahan, rekonsiliasi stok, dan simulasi petugas lapangan. Gunakan [kriteria audit pilot](DARABARU_PILOT_100_AUDIT.md#kriteria-lulus-sebelum-100-pengguna-nyata) sebagai gerbang.
4. **Tambahan bersyarat:** outbox saat notifikasi eksternal aktif; cache/proyeksi setelah ada pengukuran; offline sync setelah aturan konflik dan bukti disetujui; vault khusus hanya bila data identitas tambahan diperlukan.

## Arti label kesiapan

- **Simulasi:** perilaku ada di browser lokal dan tidak menjamin keamanan atau konsistensi antarpengguna.
- **Baseline:** DDL atau aturan tertulis tersedia, tetapi belum dimigrasikan dan belum dihubungkan ke aplikasi.
- **Terimplementasi:** API, database, identitas, dan operasi berjalan pada lingkungan uji.
- **Siap pilot nyata:** gerbang audit, hukum, operasi, dan uji lapangan telah dipenuhi serta dicatat. Label ini belum berlaku saat dokumen dibuat.

Istilah metafora seperti “keran”, “sekring”, dan “kurir” boleh dipakai untuk menjelaskan sistem, tetapi tidak menjadi nama status bisnis, jaminan hak, atau bukti bahwa fitur telah terpasang.
