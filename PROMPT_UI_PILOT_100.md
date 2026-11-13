# Prompt final untuk chat eksekusi UI DaraBaru

**Keputusan pengguna diterima:** 7 November 2026. Salin isi di bawah ke chat baru.

---

Saya ingin Anda membangun UI DaraBaru di workspace `E:\darabaru` dengan kualitas visual setara atau lebih baik dari mockup lokal. Kerjakan sampai ada aplikasi yang bisa dijalankan, diperiksa di browser, dan dibandingkan dengan referensi. Jangan berhenti pada konsep, wireframe, atau potongan kode.

## Keputusan yang sudah ditetapkan

- Bangun **Progressive Web App (PWA) responsif** dahulu; jangan membuat aplikasi native. Sertakan manifest, ikon, tampilan pemasangan, dan cache aman untuk kerangka aplikasi. Status/klaim yang berubah tetap memakai data demo lokal, bukan sinkronisasi server.
- Buat **prototipe interaktif** tanpa backend, database, login sungguhan, pembayaran, atau data pribadi nyata. Siapkan antarmuka repository/data adapter agar backend dapat disambungkan nanti tanpa menulis ulang seluruh UI.
- **Jangan hardcode data bisnis di komponen UI:** program, dewan, warga contoh, kuota, status, angka dashboard, teks kampanye/program, pilihan wilayah, serta aturan demo berada pada fixture/config/repository terpisah. Komponen membaca data melalui adapter; warna, spacing, dan tipografi lewat design tokens. Data dummy lama yang tidak sesuai spesifikasi terbaru boleh dihapus. Data contoh baru boleh dipakai khusus untuk demo, jelas berlabel, dan mudah dibersihkan/reset.
- Buat **semua halaman yang tampak atau tersirat dari mockup** beserta layar detail dan alur terkait, untuk tiga pihak pilot: warga, dewan/calon dewan, dan DaraBaru. Jangan berhenti setelah satu beranda.
- Gunakan foto, logo, ikon, dan aset lokal yang tersedia sebagai bahan prototipe. Beri label `Contoh data` untuk angka, nama tokoh, status resmi, dan klaim hasil yang belum diverifikasi. Jangan mengartikan penggunaan aset contoh sebagai izin publikasi atau afiliasi resmi.
- Pertahankan identitas dan komposisi mockup, lalu perbaiki bagian yang kurang jelas, kurang responsif, atau kurang aksesibel. Hasil akhir boleh lebih baik dari referensi.
- Jika ada fitur/elemen mockup lama yang tidak termasuk spesifikasi pilot terbaru, hapus dari alur aktif atau ganti dengan padanan tiga pihak. Catat perubahan pada README. Hapus fixture/data dummy lama yang menyesatkan atau tidak terpakai.

Jangan mengulang lima pertanyaan dasar di atas. Ajukan hanya pertanyaan yang benar-benar menghalangi pembangunan, lalu lanjutkan sampai prototipe dapat ditinjau.

## Referensi yang wajib dibaca

- Spesifikasi pilot terbaru: `E:\darabaru\DARABARU_MASTER_SPECIFICATION_BIBLE.md`
- Audit dan batas kesiapan: `E:\darabaru\DARABARU_PILOT_100_AUDIT.md`
- Skema backend sebagai konteks, bukan kewajiban untuk prototipe UI: `E:\darabaru\sql\001_pilot_100_schema.sql`
- Semua mockup dan aset: inventaris `C:\Users\User\Downloads\A\` serta subfolder `contoh ui` sebelum mulai.
- Mockup utama tiga pengalaman: `C:\Users\User\Downloads\A\contoh ui\DaraBaru Civic App Showcase.png`
- Detail beranda warga: `C:\Users\User\Downloads\A\phone1_citizen_home.png`
- Dashboard dewan: `C:\Users\User\Downloads\A\contoh ui\Dasbor Kampanye DaraBaru Modern.png`
- Contoh gaya kartu program/voucher: `C:\Users\User\Downloads\A\DaraBaru Voucher Program for Warga.png`
- Aset logo: periksa `C:\Users\User\Downloads\A\darabaru_logo_clean.png`, `darabaru_symbol_transparent.png`, dan varian logo lain di folder yang sama; pilih versi dengan kualitas dan transparansi terbaik setelah melihatnya.

Mockup merchant `C:\Users\User\Downloads\A\contoh ui\DaraBaru Merchant Dashboard.png` tetap referensi komponen visual (kartu ringkasan, aksi cepat, daftar transaksi), tetapi **bukan portal keempat**. Adaptasikan komponen yang berguna menjadi dashboard penyaluran DaraBaru. Hilangkan saldo merchant, tarik dana, scan warung, dan pembayaran otomatis dari alur pilot.

## Produk yang harus diwujudkan

Pilot 100 pengguna melibatkan **dewan/calon dewan**, **warga penerima manfaat**, dan **DaraBaru**. LPM adalah unsur DaraBaru, tetapi tidak menjadi langkah transaksi wajib. Golkar adalah calon mitra/tenant resmi yang diinginkan; jangan tampilkan klaim kerja sama resmi atau logo partai sebagai fakta tanpa aset dan persetujuan yang diberikan pengguna.

Alur warga: lihat program yang tersedia → baca manfaat, syarat, wilayah, kuota, sumber dukungan, dan penanggung jawab → ajukan klaim → lihat status dan alasan/aksi berikutnya → pilih cara serah terima yang tersedia → konfirmasi penerimaan atau ajukan keluhan. Alur dewan: buat draf program dan lihat status pemeriksaan serta hasil agregat. Alur DaraBaru: periksa program dan sumber daya, tangani klaim, catat penyaluran, dan lihat audit/rekonsiliasi.

### Inventaris layar minimum

| Pengalaman | Halaman yang harus ada dalam prototipe |
|---|---|
| Warga | Beranda, daftar program, detail program/voucher, penjelasan sumber dukungan, formulir pengajuan bertahap, konfirmasi pengajuan, status dan riwayat klaim, pilihan ambil di titik DaraBaru/diantar bila tersedia, bukti/konfirmasi penerimaan, keluhan, notifikasi contoh, profil dan bantuan. |
| Dewan/calon dewan | Beranda dashboard, profil publik contoh, draf program, detail dan status pemeriksaan program, ringkasan kuota/sumber daya, hasil agregat, aktivitas, notifikasi, pengaturan akun contoh. |
| DaraBaru | Dashboard operasional, daftar program masuk, pemeriksaan program, antrian klaim, detail/keputusan klaim, jadwal penyerahan, serah terima, rekonsiliasi kuota dan sumber daya, keluhan, laporan agregat, audit ringkas, pengaturan contoh. |

Sediakan navigasi dari setiap kartu/aksi mockup ke halaman yang tepat. Untuk fitur di luar pilot seperti warung, dana merchant, SOS, atau layanan administrasi pemerintah, jangan buat halaman palsu yang seolah operasional; bila terlihat pada mockup, ganti dengan pintasan pilot yang relevan. Pakai route nyata dan state simulasi yang konsisten agar pengajuan yang dibuat warga tampak di antrian DaraBaru, keputusan DaraBaru mengubah status warga, dan program dewan yang disetujui tampil di katalog. Simpan state demo secara lokal melalui adapter terpisah dan sediakan tombol reset; jangan cache data pribadi atau token di service worker.

Arahan penggagas tentang evaluasi dan aspirasi wajib sebelum voucher tercatat di Bible, tetapi belum boleh menjadi pengunci manfaat pada pilot nyata sampai telaah hukum selesai. Dalam prototipe, tampilkan masukan warga sebagai formulir terpisah/opsional dengan data simulasi. Jangan membuat peta dukungan politik, profiling pemilih, atau akses dewan ke identitas penerima.

## Arah visual dari mockup

- Pertahankan identitas DaraBaru: header biru navy/royal blue dengan bentuk geometris halus, logo putih, teks sans yang tegas, permukaan biru muda pucat, kartu putih dengan radius besar dan bayangan lembut.
- Prioritaskan komposisi mobile: hero sambutan, kartu program utama, pintasan layanan, daftar program, status pengajuan, dan navigasi bawah yang jelas. Buat tablet/desktop yang terasa dirancang khusus, bukan ponsel yang diperlebar.
- Gunakan sistem token untuk warna, tipografi, spacing, radius, bayangan, dan ikon. Ikon harus satu keluarga visual. Hindari gradien, animasi, dan efek dekoratif berlebihan.
- Isi harus masuk akal untuk pilot: jangan salin angka `48.200 konstituen`, `12.500 voucher`, `892 warung`, `Rp 680 juta`, atau persentase lain dari mockup seolah data nyata. Tampilkan `Contoh data` bila simulasi.
- Pakai aset foto dan logo lokal yang diberikan pengguna untuk prototipe. Bila wajah/nama tokoh pada gambar hanya contoh, tampilkan sebagai data demo dan hindari klaim bahwa ia tokoh/mitra resmi.
- Teks UI dalam Bahasa Indonesia yang singkat dan mudah dipahami. Jangan menjanjikan bantuan sebelum klaim disetujui.
- Pastikan kontras, fokus keyboard, label formulir, pesan kesalahan, target sentuh, dan status yang tidak bergantung pada warna saja.

## Cara kerja yang saya harapkan

1. Inventaris kode dan aset di workspace. Bila belum ada aplikasi, buat proyek baru dalam folder yang jelas tanpa merusak dokumen yang ada.
2. Lihat mockup dan catat komponen, hierarki, warna, ukuran, serta bagian yang bertentangan dengan lingkup pilot. Buat satu halaman keputusan desain singkat.
3. Implementasikan komponen bersama dan **seluruh inventaris layar minimum**. Semua tombol yang tampak sebagai aksi harus bekerja dalam alur prototipe; gunakan data demo dari fixture/repository terpisah, state lokal yang konsisten, dan hindari tombol kosong serta data hardcoded di komponen.
4. Jalankan aplikasi, ambil screenshot pada lebar ponsel sekitar 390 dan 430 px serta desktop sekitar 1280 px, bandingkan dengan referensi, lalu perbaiki perbedaan visual yang paling besar. Uji navigasi, formulir, status kosong/gagal, dan aksesibilitas dasar.
5. Verifikasi PWA dapat dipasang dan kerangka halaman tetap tampil saat offline; aksi bisnis saat offline harus jelas sebagai demo lokal. Berikan lokasi proyek, cara menjalankan, screenshot hasil, daftar layar yang selesai, keputusan asumsi, letak fixture/data adapter, dan bagian yang belum tersambung backend. Jangan klaim fitur produksi siap bila masih simulasi.

**Target penerimaan:** pengguna dapat menyelesaikan alur contoh warga dari memilih program sampai melihat status klaim dan penyerahan; dewan dapat membuat draf dan melihat hasil agregat simulasi; DaraBaru dapat memeriksa program, memutuskan klaim, dan mencatat serah terima. Ketiga pengalaman saling sinkron dalam data simulasi. Tampilan konsisten dengan mockup pada layar ponsel dan tetap rapi pada desktop.
