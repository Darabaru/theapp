# 09 — Catatan Studi Situs dan Audit Blueprint

**Tanggal observasi:** 1 November 2026 (Asia/Jakarta)  
**Status:** catatan riset; belum menjadi keputusan organisasi atau spesifikasi implementasi yang disahkan.

## 1. Ruang lingkup dan batas pemeriksaan

Catatan ini menggabungkan pembacaan statis blueprint v1 dengan penelusuran halaman publik `https://dpppartaigolkarofficial.com/` dan pemeriksaan pasif respons HTTP/backend publik. Formulir tidak dikirim, area setelah login SIAPP PG tidak diakses, dan migrasi SQL belum dijalankan. Pemeriksaan ini belum mencakup server, kode, database, konfigurasi hosting, atau pengujian penetrasi terotorisasi. Keberadaan tautan atau endpoint tidak membuktikan bahwa proses layanan di belakangnya berfungsi atau rentan.

## 2. Sumber publik yang dipelajari

| Sumber | Informasi yang terlihat | Kegunaan untuk blueprint |
|---|---|---|
| [Beranda](https://dpppartaigolkarofficial.com/) | Profil, organisasi, lembaga, berita, informasi publik, E-PPID, dan tautan SIAPP PG | Istilah dan arsitektur informasi yang sudah dikenal publik |
| [Tugas dan fungsi](https://dpppartaigolkarofficial.com/tugas-fungsi/) dan [ruang lingkup](https://dpppartaigolkarofficial.com/ruang-lingkup/) | Penyerapan dan penyaluran aspirasi serta bidang kegiatan sosial dan pendidikan | Bahan memetakan jenis layanan, tetap perlu validasi kewenangan |
| [Kantor partai](https://dpppartaigolkarofficial.com/kantor-partai/) dan [SK DPD](https://dpppartaigolkarofficial.com/sk-dpd-provinsi-kabupaten-kota/) | Direktori kantor dan halaman dokumen kepengurusan | Calon sumber referensi unit, alamat, dan dokumen; jangan diimpor otomatis |
| [PPID](https://dpppartaigolkarofficial.com/ppid/), [SOP permohonan](https://dpppartaigolkarofficial.com/permohonan-informasi-publik/), dan [E-PPID](https://dpppartaigolkarofficial.com/permintaan-informasi-publik-e-ppid/) | Kategori informasi, tata cara, keberatan, serta formulir permintaan informasi | Pertahankan layanan PPID sebagai alur tersendiri dari bantuan/aspirasi |
| [SIAPP PG](https://siapppg.dpppartaigolkarofficial.com/) | Halaman login menyebut Sistem Informasi Aspirasi, PPID, dan Pengelolaan Sekretariat | Perlu pemeriksaan dengan pemilik sistem sebelum menentukan integrasi atau penggantian |

## 3. Temuan awal backend situs DPP dari permukaan publik

Pemeriksaan dilakukan melalui permintaan baca biasa ke halaman utama, formulir E-PPID, `wp-json`, `robots.txt`, dan sitemap pada 1 November 2026. Ini dapat menjadi bahan permintaan audit internal kepada pengelola situs, bukan kesimpulan keamanan menyeluruh.

1. Halaman utama mengungkap `WordPress 7.1.4` dan `Elementor 4.3.5` pada metadata generator. Jejak aset menunjukkan Astra, Elementor/Elementor Pro, dan EmbedPress. Inventaris versi komponen dan proses pembaruan perlu diverifikasi pada server.
2. `/wp-json/` terbuka sebagaimana lazim pada WordPress. Daftar namespace yang diumumkan mencakup `duplicator/v1`, `elementor-mcp-composer/v1.0.19`, `wp-mail-smtp/setup-wizard/v1`, serta namespace WordPress dan Elementor. Keberadaan namespace saja bukan bukti akses tanpa izin; pengelola perlu meninjau plugin yang dipakai, kebutuhan endpoint, pembatasan izin, dan lognya.
3. Respons halaman utama dan E-PPID yang diperiksa tidak memuat header `Strict-Transport-Security`, `Content-Security-Policy`, `X-Frame-Options`, `Referrer-Policy`, atau `Permissions-Policy`. Perlu pemeriksaan konfigurasi header pada seluruh jenis respons, termasuk halaman login dan endpoint API. HTTP dialihkan ke HTTPS, sertifikat valid saat pemeriksaan, dan koneksi TLS 1.3 berhasil.
4. API publik `/wp-json/wp/v2/users?per_page=1` mengembalikan satu entri pengguna publik. Ini bisa berupa author publik WordPress; perlu dipastikan data yang ditampilkan memang dimaksudkan untuk publik dan tidak memperluas risiko enumerasi akun.
5. Halaman E-PPID memuat dua form Elementor dengan `method=post`, yaitu permintaan informasi dan keberatan. Pengiriman, validasi server, anti-spam, batas unggahan, penyimpanan berkas, pemberitahuan, retensi, serta kontrol akses hasil form **belum diuji**. Jejak `nonce` dan `recaptcha` pada HTML tidak cukup untuk membuktikan kontrol tersebut aktif dan efektif.

**Bukti teknis yang perlu diminta untuk audit backend penuh:** inventaris hosting dan plugin beserta versinya; diagram arsitektur; konfigurasi reverse proxy, WAF, dan header; daftar endpoint serta izin; alur form hingga database/email; kebijakan unggahan; role admin dan MFA; backup/restore; log akses dan insiden; pemindaian dependency; serta akses staging untuk pengujian terotorisasi. Jangan melakukan uji aktif pada situs produksi tanpa persetujuan dan batas uji yang jelas.

## 4. Observasi kanal publik dari sudut pandang warga

1. Beranda dan navigasi berpusat pada informasi organisasi. Jalur untuk warga yang membutuhkan barang, jasa, atau perbaikan fasilitas/lingkungan belum dijelaskan secara langsung pada halaman publik yang diperiksa.
2. E-PPID menyediakan formulir publik untuk permintaan informasi. Tautan SIAPP PG mengarah ke login; dari halaman publik yang diperiksa belum jelas kanal dan langkah untuk permintaan bantuan atau pelaporan kerusakan.
3. Direktori kantor memerlukan verifikasi: pada halaman kantor, alamat DPD Sumatera Utara tampil sama dengan alamat Banda Aceh dan alamat Kepulauan Riau sama dengan Bangka Belitung. Ini adalah ketidaksesuaian pada konten halaman, bukan penetapan alamat yang benar.
4. Beberapa prosedur disajikan terutama sebagai dokumen terlampir. Informasi inti seperti kanal, jam layanan, syarat, tahapan, dan kontak perlu tersedia juga sebagai teks ringkas yang mudah dicari dan dibaca di ponsel.
5. [Halaman donasi](https://dpppartaigolkarofficial.com/donasi/) memuat placeholder rekening dan kontak. Ini isu kelengkapan konten situs yang perlu disampaikan kepada pengelolanya; donasi tetap di luar lingkup blueprint v1.

## 5. Informasi yang dapat diambil setelah diverifikasi

- Nama dan jenis unit, wilayah, alamat kantor, kontak layanan, jam layanan, tanggal pemutakhiran, dan pemilik data.
- Dokumen keputusan serta periode berlakunya untuk struktur dan kewenangan; gunakan dokumen asli dan persetujuan organisasi, bukan hanya label menu.
- Jenis layanan yang benar-benar aktif, wilayah cakupan, penanggung jawab, syarat minimum, kapasitas, alur rujukan, dan alasan penolakan yang dapat dikomunikasikan kepada warga.
- Tata cara PPID, kategori informasi publik, serta jalur permintaan dan keberatan yang berlaku.
- Metadata konten publik yang disetujui: judul, ringkasan, tanggal, pemilik, sumber, status publikasi, dan tanggal tinjau ulang.

Data pribadi pemohon, pelapor, atau anggota tidak boleh ditarik dari situs atau digabungkan lintas layanan tanpa dasar dan tujuan yang disahkan.

## 6. Arah produk untuk mendekatkan layanan kepada warga

Usulan awal untuk **platform Golkar** adalah satu pintu **Bantuan dan Aspirasi Warga** dengan kategori kebutuhan barang, kebutuhan jasa, perbaikan fasilitas/lingkungan, permintaan informasi, dan keluhan. Kategori PPID tetap mengikuti aturan dan penanggung jawab PPID. Sebelum membuat permintaan, warga melihat cakupan wilayah, syarat minimum, pihak yang menangani, tahapan, dan batas kewenangan organisasi. Usulan ini tidak mendefinisikan DaraBaru; identitas awal DaraBaru dicatat terpisah dalam `E:/darabaru/DARABARU_CONCEPT.md`.

Setelah pengiriman, warga menerima referensi tiket acak dan dapat melihat status serta pembaruan yang aman untuk publik. Petugas mencatat triase, pemilik kasus, tindak lanjut, hasil, alasan jika tidak dapat ditangani, dan rujukan ke lembaga yang berwenang. Formulir harus ringkas, dapat dipakai di ponsel, dan menyediakan pilihan bantuan melalui petugas bagi warga yang kesulitan menggunakan layanan digital.

Akses layanan warga tidak mensyaratkan keanggotaan, pernyataan dukungan politik, atau pemberian data yang tidak diperlukan untuk menangani permintaan. Data layanan tidak digunakan untuk profil politik atau penargetan pesan.

## 7. Temuan audit blueprint v1 yang masih terbuka

1. `002_security_helpers_and_rls.sql` memeriksa cakupan unit tetapi kebijakan baca untuk keanggotaan, surat, rapat, kegiatan, dan keuangan belum memeriksa permission per fitur. Assignment unit dapat memberi akses baca yang terlalu luas bila tabel tersedia melalui klien.
2. Cabang scope `organization` pada `current_user_has_unit_access` tidak membandingkan organisasi unit target.
3. Scope `self` tidak ditangani kebijakan baca `memberships`, dan `persons` tidak memiliki kebijakan baca. Alur anggota melihat profil sendiri belum terwujud.
4. Integritas untuk masa jabatan yang tumpang tindih, penomoran surat atomik, larangan persetujuan diri sendiri, transaksi `posted` yang tidak dapat diubah, penutupan periode, serta versi workflow aktif yang tetap belum ditegakkan pada migrasi.
5. `003_workflow_and_audit.sql` melindungi `audit_events` dari perubahan, tetapi belum menjamin peristiwa sensitif dicatat dalam transaksi yang sama dengan perubahan bisnis.
6. Beberapa entitas dan operasi yang disebut dokumen belum tersedia di skema/API, termasuk periode organisasi, consent/permintaan privasi, penutupan periode keuangan, dan pusat pembelajaran.

Temuan teknis ini adalah hasil pembacaan statis, bukan hasil uji eksploitasi atau uji migrasi.

## 8. Validasi sebelum mengubah spesifikasi atau mengimpor data

1. Konfirmasi pemilik dan otoritas situs DPP serta SIAPP PG, termasuk apakah integrasi diizinkan dan apakah ada layanan warga yang sudah berjalan setelah login.
2. Verifikasi direktori kantor, SK, periode jabatan, kewenangan, dan penanggung jawab layanan dengan sumber organisasi yang sah.
3. Wawancarai petugas dan warga untuk memetakan jenis permintaan nyata, jalur luring, waktu respons, kapasitas layanan, dan rujukan.
4. Tetapkan kebijakan privasi, retensi, akses, serta pemisahan data bantuan/aspirasi dari keanggotaan.
5. Baru setelah itu revisi PRD, UX, model data, API, dan backlog; perbaiki fondasi RLS serta integritas database sebelum memakai data nyata.
