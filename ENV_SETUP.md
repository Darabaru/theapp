# Konfigurasi lingkungan DaraBaru (jalur free tier)

**11 November 2026.** Git lokal memakai cabang main. GitHub Actions memeriksa tipe dan build. Cloudflare Pages memakai app/wrangler.json. Konfigurasi Supabase lokal mengaktifkan konfirmasi email. UI aktif memakai memori tab dan semua akun hosted masih perlu dihubungkan.

## Berkas yang sudah dibuat

| Berkas | Tujuan | Masuk Git? |
|---|---|---|
| [`.env.example`](.env.example) | Contoh variabel CLI Supabase dan opsi Direct Upload Cloudflare. | Ya |
| `.env` | Nilai lokal untuk CLI; boleh dibiarkan kosong jika memakai dashboard/Git integration. | Tidak |
| [`app/.env.example`](app/.env.example) | Contoh nilai publik untuk build Vite. | Ya |
| `app/.env.local` | Nilai lokal frontend. | Tidak |
| [`supabase/functions/.env.example`](supabase/functions/.env.example) | Contoh konfigurasi khusus Edge Functions. | Ya |
| `supabase/functions/.env` | Konfigurasi Edge Functions lokal. | Tidak |

`.gitignore` mengabaikan seluruh `.env` berisi nilai nyata dan mempertahankan berkas `.env.example`. Jangan menaruh `sb_secret_...`, token Cloudflare, token akses Supabase, password database, atau kata sandi pengguna di `VITE_*`, source code, atau Git.

## 1. Supabase

1. Buat proyek pada paket gratis di dashboard Supabase. Catat **Project URL** dan **publishable key** (`sb_publishable_...`) dari halaman Connect/API Keys.
2. Isi `app/.env.local`:

   ```dotenv
   VITE_SUPABASE_URL=https://PROJECT_REF.supabase.co
   VITE_SUPABASE_PUBLISHABLE_KEY=sb_publishable_ISI_DARI_DASHBOARD
   ```

3. Aktifkan verifikasi email untuk pendaftaran mandiri warga. Atur URL situs dan redirect autentikasi untuk localhost serta domain Pages yang nanti dipilih. Peran petugas tetap diberikan melalui proses admin, bukan dari formulir pendaftaran.
4. Untuk pendaftaran warga nyata, atur **Resend SMTP** pada Supabase Auth setelah domain baru dan alamat pengirim diverifikasi. Penyedia email bawaan Supabase hanya untuk eksplorasi: pengiriman hosted dibatasi ke alamat yang sudah diizinkan dalam tim proyek. Template memakai `smtp.resend.com`, port `465`, username `resend`; `SMTP_PASS` berisi **Resend API key**. `SMTP_SENDER_EMAIL` harus memakai domain pengirim yang telah disahkan. Nilai pada `.env` root adalah daftar yang dimasukkan ke pengaturan SMTP Supabase; berkas itu **tidak** menyetel dashboard otomatis. Untuk pengujian lokal, Supabase CLI memakai Mailpit.
5. Jika kelak memakai Supabase CLI, isi `SUPABASE_PROJECT_REF` dan `SUPABASE_ACCESS_TOKEN` pada `.env` lokal sebagai catatan, lalu ekspor nilai yang dibutuhkan ke sesi shell/CI saat menjalankan perintah. CLI tidak memuat `.env` root secara otomatis. Token akses CLI bukan kunci untuk browser. Jangan jalankan skema referensi `sql/001_pilot_100_schema.sql` langsung pada proyek berisi data nyata; fungsi dan migrasi belum dibuat.
6. Edge Functions mendapat `SUPABASE_URL` dan kunci platform dari Supabase. `APP_ALLOWED_ORIGIN` adalah konfigurasi khusus rancangan API nanti; set ke domain frontend yang benar saat fungsi dibuat. CORS tidak menggantikan autentikasi atau otorisasi.

Untuk pilot pendaftaran yang direncanakan, `PII_ENCRYPTION_KEY_B64` dan `PII_LOOKUP_HMAC_KEY_B64` adalah **dua secret server berbeda** untuk enkripsi NIK/KK/lokasi dan pencarian duplikat NIK. Nama variabel telah disiapkan pada `supabase/functions/.env.example`; nilainya masih kosong. Buat dengan sumber acak kriptografis, simpan sebagai Edge Function secrets, catat versi/rotasinya, dan uji pemulihan kunci sebelum data nyata diproses. Tidak ada implementasi enkripsi yang memakai variabel ini saat ini. Lihat [spesifikasi privasi pilot](DATA_PRIVASI_PILOT_7_HARI.md).

Supabase memakai publishable key untuk klien browser dan secret key untuk server. Kunci secret melewati RLS dan harus tetap di server. Untuk rencana DaraBaru, pembacaan privat dan semua mutasi akan melewati Edge Functions, sesuai [arsitektur backend](ARSITEKTUR_BACKEND_PILOT_MODEL_2.md).

Rujukan resmi: [jenis kunci Supabase](https://supabase.com/docs/guides/getting-started/api-keys), [variabel Edge Functions](https://supabase.com/docs/guides/functions/secrets), dan [batas layanan email serta custom SMTP](https://supabase.com/docs/guides/auth/auth-smtp).

Pengaturan Resend: [SMTP Resend](https://resend.com/changelog/smtp-service) dan [integrasi Supabase](https://resend.com/blog/how-to-configure-supabase-to-send-emails-from-your-domain). Batas paket dan syarat domain dapat berubah; cek dashboard saat membuat akun.

## 2. Cloudflare Pages dari GitHub (disarankan)

1. Buat repositori GitHub dan hubungkan ke Cloudflare Pages melalui integrasi GitHub.
2. Set **Root directory** ke `app`, **Build command** ke `npm run build`, dan **Build output directory** ke `dist`.
3. Di variabel build proyek Cloudflare Pages, isi `VITE_SUPABASE_URL` dan `VITE_SUPABASE_PUBLISHABLE_KEY` dengan nilai publik yang sama. Pisahkan nilai preview dan production jika kelak memakai dua proyek Supabase.
4. Tidak perlu `CLOUDFLARE_API_TOKEN` atau Personal Access Token GitHub untuk jalur Git integration ini. Jangan menaruh secret backend di variabel build Vite.

Jika kelak memilih **Direct Upload dari GitHub Actions**, gunakan `CLOUDFLARE_ACCOUNT_ID` dan `CLOUDFLARE_API_TOKEN` sebagai **GitHub Actions secrets**, bukan variabel `VITE_*`. Batasi token Cloudflare pada izin Pages yang diperlukan. `GITHUB_TOKEN` tersedia otomatis di GitHub Actions; jangan membuat PAT hanya untuk alur ini.

Rujukan resmi: [Cloudflare Pages Git integration](https://developers.cloudflare.com/pages/configuration/git-integration/) dan [Direct Upload dengan CI](https://developers.cloudflare.com/pages/how-to/use-direct-upload-with-continuous-integration/).

## 3. Yang belum perlu diisi pada free tier pilot

Tidak ada Redis, broker pesan, WhatsApp gateway, layanan email transaksional tambahan, vault NIK, atau kunci peta dalam alur saat ini. Tambahkan variabelnya hanya setelah fitur tersebut benar-benar dibangun dan disetujui. Jangan memakai `.env` kosong sebagai bukti bahwa aplikasi sudah terhubung atau siap menerima data warga nyata.

