# Keputusan jenis tabel untuk backend pilot DaraBaru

**Status 9 November 2026:** keputusan rancangan, belum migrasi atau backend yang berjalan. Skema rujukan aktif adalah [001_pilot_100_schema.sql](001_pilot_100_schema.sql). Lingkup produk mengikuti [Bible pilot](../DARABARU_MASTER_SPECIFICATION_BIBLE.md) dan [audit kelayakan](../DARABARU_PILOT_100_AUDIT.md).

Taksonomi seperti master, transaksi, ledger, vault, temporal, outbox, projection, quarantine, dan vector menjelaskan **peran data**. Tidak semuanya wajib dibuat sebagai tabel tersendiri pada pilot 100 pengguna. Penambahan tabel mengikuti proses bisnis yang benar-benar aktif, kebutuhan akses, masa simpan, dan uji operasional.

| Jenis | Keputusan pilot | Rujukan atau pemicu |
|---|---|---|
| Entitas dan referensi operasional | Aktif dalam rancangan | `app_users` mengacu ke Supabase Auth; `role_assignments`, `citizen_profiles`, `dewan_profiles`, `programs`, `program_resources`, `delivery_capacity_days`. |
| Transaksi layanan | Aktif dalam rancangan | `claims`, `fulfillments`, `delivery_tasks`, `claim_cancellation_reviews`, `civic_feedback`, `command_idempotency`. |
| Riwayat append-only | Aktif dalam rancangan | `claim_events`, `claim_contact_attempts`, `officer_action_logs`, `audit_events`, `program_stock_movements`; koreksi dicatat sebagai peristiwa baru. Kontrol API dan backup tetap diperlukan. |
| Data pribadi terbatas | Rancangan fase pendaftaran | NIK/KK terenkripsi di `private.citizen_identity_vault`, foto verifikasi di bucket private, lokasi terenkripsi, serta akses pembukaan identitas hanya untuk pemeriksa tertentu dengan alasan dan audit. Anak didaftarkan lewat wali. Belum ada implementasi atau data nyata. |
| Outbox/inbox integrasi | Ditunda | Tambahkan `notification_outbox` dan idempotency key saat SMS/WhatsApp atau integrasi resmi benar-benar dibangun. Saat ini tidak ada pengiriman eksternal. |
| Projection/materialized read model | Ditunda | Jumlah agregat kecil dihitung dari transaksi. Ukur beban kueri sebelum membuat tabel turunan. |
| Temporal/bitemporal | Ditunda | `claim_events` dan `audit_events` merekam perubahan keputusan. Pilot tidak menyimpan riwayat desil kemiskinan. |
| ODS gabungan dan staging impor | Di luar pilot | Tidak ada penggabungan data DTKS, posyandu, survei RT, atau impor massal warga. |
| Quarantine/dead letter | Ditunda | Validasi input dan antrean tinjau manusia cukup untuk alur pilot. Jangan menimbun foto/NIK gagal validasi. |
| Vector/embedding dan pencocokan wajah | Di luar pilot | Tidak diperlukan untuk klaim atau pengantaran; tidak ada pemrosesan biometrik. |
| Wallet/ledger keuangan merchant | Di luar pilot | Tidak ada DAUN, saldo warga, take-rate, atau transaksi pedagang. |

**Aturan implementasi backend:** keputusan klaim dan reservasi kuota harus atomik; penugasan pengantaran dan batas kapasitas perlu transaksi terkunci; perubahan status serta log harus disimpan bersama. Akses data warga diperiksa di server menurut aktor, peran, dan tugas. Prototipe React saat ini hanya memakai `localStorage`, sehingga seluruh jaminan itu belum berlaku pada aplikasi.

**Pola Supabase yang dipilih untuk rancangan:** Cloudflare Pages menyajikan frontend statis; Supabase Auth menangani sesi; Supabase Edge Functions melayani semua operasi privat dan mutasi; fungsi PostgreSQL menyatukan perubahan yang harus atomik. Browser tidak mendapat grant tabel. RLS aktif tanpa policy browser; kunci rahasia hanya di server dan setiap operasi server wajib memeriksa aktor. Skema masih referensi, belum migrasi atau fungsi transaksi. Lihat [kontrak integrasi](../ARSITEKTUR_BACKEND_PILOT_MODEL_2.md#target-integrasi-supabase-dan-cloudflare).

Keputusan operasional awal: warga mendaftar sendiri dengan email/kata sandi dan verifikasi email; satu paket per klaim; operator DaraBaru mencatat paket masuk dan serah terima. Klaim disetujui baru layak ditinjau untuk pembatalan setelah 14 hari dari persetujuan serta tiga upaya kontak gagal pada hari berbeda. Pemeriksa DaraBaru membuka tinjauan manual. Email gagal memerlukan upaya kanal lain. Pemberitahuan yang berhasil disampaikan membuka tujuh hari masa keberatan; kuota tetap dicadangkan. Finalisasi pemeriksa setelah keberatan ditangani melepas reservasi tepat sekali, dengan paket kembali ke posko bila sempat keluar. Tidak ada pembatalan otomatis.

**Perubahan fase 9 November:** pilot pertama tujuh hari hanya mendaftar/verifikasi warga bersama kader, tanpa klaim. Rancangan fase ini menambahkan `registration_cases`, `kader_assignments`, `registration_evidence`, `registration_evidence_reviews`, `field_action_events`, `registration_complaints`, dan vault identitas terpisah. Satu `citizen_profile` kini dapat mewakili anak melalui profil wali, termasuk wali yang dibantu posko tanpa akun. Foto standar anak menampilkan anak, wali, dan kader; alternatif manual tetap tersedia. [Spesifikasi privasi](../DATA_PRIVASI_PILOT_7_HARI.md) menjadi gerbang sebelum data NIK/KK/foto dikumpulkan.

Urutan pembangunan dan kriteria uji delapan komponen layanan dijelaskan dalam [arsitektur backend pilot Model 2](../ARSITEKTUR_BACKEND_PILOT_MODEL_2.md). Tidak ada job 72 jam yang boleh mencabut klaim disetujui atau melepaskan reservasinya karena pengantaran tertunda.

[UU PDP No. 27 Tahun 2022](https://peraturan.go.id/files/Salinan%2BUU%2BNomor%2B27%2BTahun%2B2022.pdf) mengatur pemrosesan dan pelindungan data pribadi, termasuk penilaian dampak untuk pemrosesan berisiko tinggi. UU tersebut tidak menetapkan daftar tujuh jenis tabel yang wajib dimiliki setiap sistem. Pilihan skema tetap harus diuji terhadap tujuan dan data yang diproses.
