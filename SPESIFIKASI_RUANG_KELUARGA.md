# Ruang Keluarga DaraBaru

**Jenis dokumen:** konsep produk dan spesifikasi kerja bertahap

**Tanggal:** 15 November 2026 (Asia/Jakarta)

**Status:** rancangan pengalaman untuk diskusi; backend dasar sudah terpasang, antarmuka Ruang Keluarga belum dibangun

**Cakupan:** portal `warga.darabaru.online`, menu **Keluarga**

## 1. Inti keputusan

Ruang Keluarga adalah ruang digital privat untuk **satu keluarga dalam satu rumah yang terhubung di DaraBaru**. Tujuannya membuat anggota ingin kembali untuk mengatur kegiatan, meninggalkan pesan, dan berbagi momen. QR warga, data KK, dan informasi layanan tetap tersedia, tetapi tidak menjadi pusat pengalaman sehari-hari.

Keputusan yang sudah diberikan pemilik produk:

1. Isi Ruang Keluarga hanya dapat dilihat oleh akun yang telah diterima sebagai anggota keluarga tersebut. Belum ada berbagi ke kerabat, tetangga, RT, atau publik.
2. Papan sticky notes adalah **satu papan bersama**. Posisi, ukuran, urutan tumpuk, dan isi note yang disimpan sama bagi seluruh anggota keluarga. Setiap anggota yang memiliki akun terhubung boleh mengaturnya.
3. Sticky notes boleh saling menimpa dan boleh menutupi tombol atau elemen **di dalam papan**, seperti kertas yang ditempel di atas permukaan. Jalan untuk menggeser, mengecilkan, atau membuka daftar note harus selalu tersedia.
4. Note kelak dapat berisi judul, teks, satu gambar berasio 1:1, dan tulisan atau gambar tangan menggunakan jari. Elemen dapat ditempatkan bebas di dalam note.
5. Note dapat diatur masa tampilnya dalam hari atau hingga tanggal tertentu. Habis masa tampil berarti masuk arsip, bukan terhapus permanen.
6. **Makan Bareng** tampil sebagai fitur terkunci untuk fase berikutnya. Fitur terkunci lain boleh dipertimbangkan, tetapi tidak boleh tampil seolah sudah berfungsi.

**Asumsi bahasa:** kalimat "tulis pakai jadi" ditafsirkan sebagai **tulis pakai jari pada layar sentuh**. Jika yang dimaksud berbeda, bagian pena digital perlu disesuaikan sebelum implementasi.

## 2. Arah pengalaman dan referensi visual

Metafora utama: **papan kulkas keluarga**. Pengguna melihat kegiatan terdekat, note yang benar-benar diletakkan bersama, dan kabar dari orang serumah. Kesannya hangat, spontan, sedikit bermain, tetapi tetap mudah dibaca.

Referensi dari lima gambar yang diberikan pemilik produk:

| Referensi | Hal yang diambil | Penyesuaian untuk DaraBaru |
|---|---|---|
| Gambar 1 | Kalender ekspresif dengan pilihan suasana | Warna dan ekspresi menjadi inspirasi keceriaan, bukan pelacakan kesehatan mental wajib |
| Gambar 2 | Editor note dengan warna, kolaborator, dan tindakan cepat | Satu note keluarga dengan editor yang ringkas; tidak menyalin tata letak aplikasi lain |
| Gambar 3 | Catatan berwarna yang bertumpuk di bidang bebas | Menjadi acuan utama papan sticky notes |
| Gambar 4 | Koleksi dan arsip note | Menjadi acuan daftar note dan arsip sebagai pelengkap papan bebas |
| Gambar 5 | Deret tanggal dan agenda terdekat | Menjadi acuan kalender ringkas di bagian atas halaman |

**Design Read:** halaman aplikasi untuk anggota keluarga, dengan bahasa visual papan catatan yang hangat dan rapi; ENERGY 3 / RHYTHM 2 / MOTION 2. Fokus visualnya adalah papan, bukan deretan kartu menu yang seragam. Warna note menunjukkan pilihan pemilik note, bukan status administratif. Gerak kecil saat mengangkat, menyeret, dan menempel note membantu memahami interaksi; animasi tidak berputar tanpa akhir dan berhenti saat pengguna memilih pengurangan gerak.

Ini adalah arahan pengalaman, bukan persetujuan membuat logo, avatar, ilustrasi, foto contoh, atau aset visual baru. Saat implementasi, gunakan identitas DaraBaru yang sudah ada dan konten keluarga yang nyata. Keputusan aset baru dibahas tersendiri.

## 3. Batas dengan sistem yang sudah ada

Kode saat ini menunjukkan menu Keluarga memiliki rumah/KK, daftar anggota, undangan dan permintaan bergabung, QR tiap anggota, informasi Posyandu, serta ringkasan pertumbuhan anak. Beranda warga telah memuat jadwal dan notifikasi Posyandu bagi akun yang mengikuti unit tersebut. Ini adalah **fondasi data**, belum Ruang Keluarga yang interaktif.

Di halaman **Akun** ada kartu e-KTP dan Kartu Keluarga yang menuju data identitas. Dari antarmuka yang diperiksa, itu **belum berarti sudah ada penyimpanan file surat penting umum**. Karena itu rencana awal hanya membuat pintasan menuju informasi identitas yang sudah ada. Lemari berkas unggahan keluarga menjadi fitur tersendiri setelah model akses, penyimpanan privat, dan aturan penghapusan dibuat.

Spesifikasi pilot aktif masih mengecualikan feed sosial dari alur pilot. Dokumen ini merancang fase lanjutan dan tidak mengubah batas pilot tersebut secara otomatis. Data QR, NIK, nomor KK, data kesehatan, serta status bantuan tidak boleh otomatis menjadi konten papan atau feed.

## 4. Struktur halaman

Urutan pada ponsel:

1. **Kepala halaman:** nama Ruang Keluarga dan akses ke anggota serta pengaturan. Nama rumah dapat berasal dari data keluarga, tanpa menampilkan nomor KK sebagai judul.
2. **Hari ini dan kalender ringkas:** deret hari yang bisa digeser, kegiatan hari terpilih, dan tindakan "Tambah kegiatan".
3. **Papan keluarga:** kanvas sticky notes yang dapat digeser atau diperbesar, dengan tindakan "Buat note" dan akses tetap ke "Daftar note".
4. **Kabar keluarga:** feed privat berurutan waktu, dengan tindakan "Bagikan kabar" ketika sudah tersedia.
5. **Alat keluarga:** QR, anggota, informasi Posyandu, dan pintasan identitas. Fitur terkunci tampil seperlunya dengan penjelasan yang jujur.

Pada layar lebar, kalender dan alat keluarga dapat berada di sisi papan jika ruangnya cukup. Papan tetap menjadi fokus. Tidak ada bilah navigasi baru hanya untuk memenuhi pola desain; navigasi yang ada dipakai selama masih sesuai.

### Keadaan halaman

| Keadaan | Tampilan dan tindakan |
|---|---|
| Belum punya rumah | Penjelasan singkat, tindakan buat rumah atau gabung dengan kode |
| Menunggu persetujuan | Status permintaan, tanpa menampilkan isi keluarga sebelum diterima |
| Rumah ada, papan kosong | Satu ajakan membuat note pertama; kalender dan alat tetap tersedia |
| Ada isi | Tampilkan kegiatan terdekat dan posisi note terakhir yang tersimpan |
| Memuat | Bentuk sementara yang mempertahankan ruang papan dan kalender agar halaman tidak meloncat |
| Gagal memuat atau menyimpan | Pesan jelas, tindakan coba lagi, dan draf lokal tidak dibuang diam-diam |
| Sesi berakhir | Isi privat disembunyikan, pengguna diminta masuk kembali |

## 5. Papan sticky notes

### 5.1 Model papan bersama

- Satu `household_id` memiliki satu papan utama. Semua perangkat melihat sumber data papan yang sama.
- Posisi note disimpan dalam koordinat papan yang stabil, bukan koordinat layar perangkat. Ponsel menampilkan jendela ke papan tersebut. Zoom dan pan pribadi tidak mengubah posisi note bersama.
- Semua anggota akun yang telah diterima dapat membuat, mengedit, memindah, mengubah ukuran, mengatur urutan tumpuk, mengarsipkan, dan memulihkan note. Nama pembuat dan waktu perubahan terakhir tetap tercatat.
- Perubahan tersimpan di server dan muncul di perangkat keluarga lain. Bila koneksi lambat, perubahan lokal diberi status "Menyimpan" lalu "Tersimpan" atau "Gagal menyimpan".
- Papan mempunyai batas kerja yang jelas agar note tidak hilang jauh di luar bidang. Note yang terseret ke tepi tetap dapat dicari lewat Daftar note.

### 5.2 Bentuk dan perilaku note

- Note berupa bidang berwarna dengan ukuran yang bisa diubah dalam batas minimum untuk keterbacaan dan maksimum yang masih dapat dikelola di ponsel.
- Note dapat sedikit miring sebagai ekspresi visual. Kemiringan tidak boleh membuat teks sulit dibaca; kontrol "Luruskan" tersedia.
- Note baru muncul di area yang terlihat dan tidak persis menutupi note lain. Pembuat boleh memindahkannya ke mana pun di papan.
- Sentuh note membawa note ke depan. Seret pada pegangan note memindahkannya. Tahan atau buka menu note untuk tindakan tambahan.
- Note boleh menutupi note lain, label, atau tombol yang merupakan bagian dari papan. **Kontrol penyelamat** seperti "Daftar note", "Atur papan", dan keluar dari mode edit berada di lapisan navigasi tetap di luar kanvas sehingga selalu dapat dijangkau.
- Daftar note menampilkan semua note aktif secara urut, menyediakan pencarian judul, serta tindakan "Temukan di papan". Ini menjadi jalan keluar jika note tertutup atau sulit disentuh.
- Ada "Rapikan papan" sebagai tindakan sadar pengguna, dengan pratinjau dan pembatalan. Sistem tidak merapikan posisi secara otomatis karena posisi merupakan kesepakatan bersama keluarga.

### 5.3 Isi note

Satu note dapat memiliki:

| Unsur | Aturan yang diinginkan |
|---|---|
| Judul | Opsional; teks singkat; satu unsur judul per note |
| Teks | Opsional; beberapa blok bila editor bebas sudah tersedia |
| Gambar | Maksimal satu gambar utama per note; pratinjau dan hasil potong 1:1; gambar sumber tidak dipaksa terlihat penuh tanpa persetujuan pengguna |
| Coretan jari | Garis bebas dengan pilihan warna, ketebalan, penghapus, undo, dan redo |
| Warna note | Pilihan terbatas agar tetap terbaca; warna bukan satu-satunya penanda makna |
| Tanggal | Waktu dibuat, diperbarui, masa tampil, dan waktu arsip |

Dalam versi editor bebas, judul, blok teks, gambar 1:1, dan coretan bisa diletakkan di mana pun **di dalam batas note**, diubah ukuran dan urutannya. Unsur tidak boleh hilang di luar bidang tanpa cara memulihkannya. Pada versi awal, judul dan teks boleh memakai susunan tetap; dokumen ini tidak menyebut editor bebas sebagai sesuatu yang sudah ada.

**Pena jari:** pengguna masuk mode menggambar secara sengaja. Saat mode pena aktif, gerakan jari menggambar dan gerakan dua jari menggeser atau memperbesar kanvas. Saat mode pena mati, gerakan pada pegangan memindah note. Pemisahan mode mencegah coretan tak sengaja ketika ingin menggeser. Dukungan mouse dan stylus mengikuti interaksi yang sama.

### 5.4 Umur note dan arsip

Pilihan saat membuat atau mengedit note:

- Tampil terus sampai diarsipkan manual.
- Tampil selama 1, 3, 7, atau 30 hari setelah diterbitkan.
- Tampil sampai tanggal dan jam yang dipilih.
- Terbit pada tanggal dan jam mendatang, lalu mengikuti pilihan masa tampilnya. Penjadwalan terbit dapat menyusul setelah versi dasar.

Waktu ditampilkan kepada keluarga dalam zona **Asia/Jakarta**; penyimpanan memakai waktu absolut agar konsisten antarperangkat. Ketika masa tampil berakhir, note pindah ke arsip dan hilang dari papan aktif tanpa menghapus isi. Semua anggota bisa melihat arsip dan memulihkan note. Pemulihan meminta masa tampil baru jika masa sebelumnya telah lewat. Penghapusan permanen adalah tindakan terpisah dengan konfirmasi; aturan retensi dan cadangan ditetapkan sebelum rilis.

### 5.5 Pengeditan bersama dan konflik

- Pindah atau ubah ukuran note disimpan setelah gerakan selesai, bukan setiap pergerakan piksel. Pembaruan posisi perangkat lain terlihat setelah server menerimanya.
- Jika dua anggota memindah note yang sama hampir bersamaan, perubahan terakhir yang diterima server menentukan posisi akhir. Aplikasi memberi pesan ringan bila posisi berubah karena suntingan anggota lain.
- Isi teks dan coretan memakai versi note. Jika seseorang mencoba menyimpan dari versi lama, sistem tidak menimpa suntingan baru diam-diam: tampilkan pilihan melihat versi terbaru atau menyimpan tulisannya sebagai salinan note.
- Pengurutan tumpuk juga disimpan. Perubahan serentak harus menghasilkan urutan stabil bagi semua perangkat.
- Putus koneksi saat mengedit menyimpan draf di perangkat secara sementara. Draf privat dibersihkan saat akun berganti atau keluar, dan tidak otomatis diunggah ke rumah lain.
- Kehadiran langsung seperti "Ibu sedang mengedit" adalah peningkatan, bukan syarat tahap pertama.

## 6. Kalender keluarga

Kalender adalah agenda bersama, bukan sekadar tampilan tanggal. Setiap anggota akun terhubung dapat membuat, mengedit, dan membatalkan kegiatan keluarga. Minimum data: judul, tanggal, jam opsional, lokasi opsional, catatan opsional, pengingat, serta anggota yang ditandai atau diundang. Acara seharian dan acara berulang menyusul bila kebutuhan nyata muncul.

Tampilan awal menunjukkan tujuh hari dan kegiatan terdekat. Tampilan bulanan dapat dibuka untuk melihat rencana lebih jauh. Setiap kegiatan punya detail, pencipta, waktu perubahan, dan status batal bila sudah dibagikan. Pengingat adalah pilihan pengguna, tidak boleh dikirim ke seluruh anggota hanya karena mereka ada di rumah.

Jadwal Posyandu yang sudah ada boleh ditampilkan sebagai **saran agenda berlabel "Dari Posyandu"** bagi akun yang memang mengikuti unit terkait. Jangan otomatis memasukkan informasi pribadi anak atau hasil pemeriksaan ke kalender bersama. Menambahkan acara layanan ke kalender bersama memerlukan tindakan sadar anggota.

Contoh konten pada desain atau pengujian harus diberi label **contoh**, bukan diperlakukan sebagai kegiatan nyata keluarga.

## 7. Kabar keluarga

Feed privat berisi unggahan yang sengaja dibuat anggota, misalnya teks pendek, foto kegiatan, atau kabar kecil. Urutannya berdasarkan waktu terbaru, terpisah dari tata letak bebas papan note. Tujuannya menyimpan cerita, bukan menyalin otomatis setiap aktivitas sistem.

Aturan awal:

- Hanya akun keluarga yang telah diterima dapat membaca dan mengunggah.
- Unggahan dapat berupa teks dan, pada tahap media, foto. Reaksi sederhana serta komentar menyusul setelah unggahan dasar terbukti berguna.
- Pembuat dapat mengedit atau menghapus unggahannya. Pengaturan hak pengelolaan oleh anggota lain perlu diputuskan sebelum rilis feed.
- Tidak ada tautan publik, indeks mesin pencari, atau tombol bagikan ke luar rumah pada fase ini.
- QR, NIK, nomor KK, lokasi rumah lengkap, hasil kesehatan, dan status bantuan tidak menjadi unggahan otomatis. Foto anak memerlukan persetujuan wali sesuai kebijakan produk.
- Feed kosong menampilkan ajakan yang jelas untuk membagikan kabar pertama, bukan unggahan fiktif.

## 8. Alat keluarga dan berkas

Bagian alat mempertahankan akses cepat ke anggota keluarga, QR Posyandu, dan informasi rumah yang sudah ada. Nomor identitas tetap berada di alur identitas yang sesuai; beranda keluarga tidak menampilkan nomor lengkap.

**Berkas keluarga** memiliki dua langkah berbeda:

1. **Pintasan awal:** tautan ke kartu identitas dan KK di Akun. Labelnya harus menjelaskan bahwa ini data identitas, bukan penyimpanan surat atau hasil unggah.
2. **Lemari berkas mendatang:** unggah surat penting yang dipilih keluarga, dengan kategori, pemilik dokumen, izin akses, enkripsi/penyimpanan privat, masa simpan, ekspor, dan penghapusan. Ini memerlukan rancangan serta pengujian tersendiri. Tidak masuk fase awal hanya karena kartu KK sudah ada di Akun.

## 9. Fitur terkunci dan aturan penampilannya

### 9.1 Makan Bareng

**Status awal: terkunci.** Kartu kecil dapat menunjukkan nama dan penjelasan "Rencanakan menu bersama keluarga. Hadir di tahap berikutnya." Kartu tidak memakai tombol aktif yang berakhir di halaman kosong. Jika disentuh, hanya membuka pratinjau penjelasan dan tindakan tutup.

Saat dibuka kelak, alur dasarnya: anggota mengusulkan makanan, anggota lain memilih atau menambahkan ide, keluarga menetapkan hasil, lalu boleh membuat agenda makan. Permintaan makanan dari usaha atau mitra lokal adalah fase terpisah, karena memerlukan katalog, ketersediaan, harga, pengantaran, pembayaran, dan penanganan pesanan. Jangan menyamakan voting menu keluarga dengan pemesanan nyata.

### 9.2 Kandidat fitur terkunci lain

Kandidat yang masih perlu dipilih, **bukan komitmen membangun semuanya**:

| Kandidat | Pengalaman keluarga | Prasyarat sebelum dibuka |
|---|---|---|
| Daftar Belanja | Titip barang dan centang bersama | Model daftar, pengingat, batas hak edit |
| Album Bersama | Kumpulan foto berdasarkan momen | Penyimpanan privat, kapasitas, persetujuan foto anak |
| Lemari Berkas | Simpan surat penting bersama | Kontrol akses dokumen sensitif dan kebijakan retensi |

Pada rilis awal, tampilkan maksimal satu atau dua kartu terkunci agar halaman tetap terasa hidup. Tidak ada hitung mundur atau janji tanggal tanpa jadwal pengembangan yang disetujui.

## 10. Keanggotaan, izin, dan privasi

Keanggotaan sosial mengikuti akun yang telah terhubung ke rumah melalui alur persetujuan keluarga yang ada. Seseorang yang hanya tercatat sebagai `household_member` tanpa akun tertaut tidak otomatis dapat masuk atau mengedit papan. Permintaan bergabung yang masih menunggu tidak memberi akses baca.

Matriks awal:

| Aksi | Akun keluarga diterima | Kepala keluarga | Bukan anggota / permintaan tertunda |
|---|---:|---:|---:|
| Lihat papan, kalender, dan feed | Ya | Ya | Tidak |
| Buat dan atur note | Ya | Ya | Tidak |
| Buat kegiatan dan unggahan | Ya | Ya | Tidak |
| Atur undangan atau data KK | Mengikuti izin sistem yang ada | Mengikuti izin sistem yang ada | Tidak |
| Kelola aturan rumah, bila dibuat | Perlu keputusan produk | Perlu keputusan produk | Tidak |

Keputusan "semua anggota dapat mengatur posisi note" tidak mengubah izin administratif untuk mengedit KK atau menerima anggota baru. Bila akun keluar dari rumah, permintaan baca baru ditolak oleh server. Salinan yang sudah tersimpan di cache perangkat atau CDN mungkin bertahan sementara; bila pencabutan media harus seketika, rute media tanpa cache perlu dibuat dan diuji. Perlu alur dan keputusan produk terpisah tentang siapa yang boleh mengeluarkan anggota dan nasib konten yang pernah mereka buat.

Data sosial keluarga tidak dipakai untuk kelayakan bantuan, penilaian kader, pemetaan politik, atau penargetan tanpa tujuan dan izin baru yang jelas. Penyimpanan media harus privat; URL publik permanen tidak cocok untuk foto keluarga. Permintaan data lintas rumah harus ditolak di server, bukan hanya disembunyikan di tampilan.

## 11. Rancangan data dan sinkronisasi

Ini sketsa kontrak, bukan migrasi siap jalankan:

| Entitas | Isi utama | Aturan penting |
|---|---|---|
| `family_boards` | `household_id`, ukuran logis papan, revisi | Satu papan utama per rumah |
| `family_notes` | `id`, `household_id`, pembuat, warna, `x/y`, ukuran, rotasi, urutan, status, waktu terbit/arsip, revisi | Semua perubahan harus memeriksa keanggotaan aktif |
| `family_note_elements` | `note_id`, jenis judul/teks/gambar/coretan, isi atau rujukan media, posisi dan ukuran dalam note | Koordinat relatif; batasi ukuran dan jenis konten |
| `family_events` | rumah, pembuat, judul, waktu, lokasi, pengingat, status | Zona waktu tampilan Asia/Jakarta |
| `family_posts` | rumah, pembuat, teks, media, waktu, status | Hanya unggahan yang dibuat secara sadar |
| `family_activity_log` | aktor, tindakan, objek, waktu | Untuk pemulihan dan audit perubahan penting, bukan feed publik otomatis |

Catatan teknis untuk implementasi:

- Operasi baca/tulis harus memperoleh `household_id` dari sesi dan keanggotaan yang diverifikasi server. Klien tidak boleh memilih rumah tujuan lalu menulis tanpa pemeriksaan.
- Gunakan pembatas ukuran teks, jumlah note aktif, jumlah coretan, dan ukuran file untuk menjaga papan tetap cepat pada ponsel. Angka batas diputuskan setelah prototipe dan uji perangkat nyata.
- Simpan media dalam bucket privat dengan jalur terikat rumah dan note, unduhan terautentikasi, pemeriksaan tipe berkas, serta pembersihan file yatim.
- Untuk pembaruan langsung, siarkan perubahan hanya ke anggota rumah yang berhak. Setelah tersambung kembali, ambil snapshot terbaru untuk memperbaiki peristiwa yang terlewat.
- Perubahan posisi disimpan saat drag berakhir; simpan berkala hanya bila drag panjang dan hasilnya dapat dipulihkan. Konten note memakai revisi agar suntingan bersamaan tidak hilang.
- Jejak aktivitas menyimpan siapa yang mengubah note dan kapan, tetapi tidak menyalin isi sensitif ke log umum.

## 12. Tahapan pengiriman

| Tahap | Hasil yang dapat dipakai | Yang belum dijanjikan |
|---|---|---|
| **A. Fondasi Ruang Keluarga** | Susunan halaman baru; kalender keluarga dasar; papan bersama; note warna dengan judul, teks, posisi, tumpukan, arsip, dan umur note; QR dan anggota tetap mudah dicari; Makan Bareng terkunci | Gambar, pena, feed, pemesanan |
| **B. Note kreatif** | Satu gambar 1:1, elemen bebas dalam note, tulisan jari, undo/redo, pengeditan serentak yang aman | Feed atau pesanan makanan |
| **C. Cerita keluarga** | Unggahan feed privat, lalu foto, reaksi, dan komentar sesuai kesiapan privasi | Berbagi di luar keluarga |
| **D. Aktivitas tambahan** | Pilih satu fitur terkunci berdasarkan penggunaan dan kebutuhan keluarga; Makan Bareng dapat dimulai dari usulan dan voting menu | Pemesanan nyata sebelum ekosistem mitra siap |

Urutan B dan C dapat berubah setelah uji penggunaan. Tahap A harus tetap terasa menyenangkan tanpa fitur yang terkunci: note dapat dibuat, digeser, ditumpuk, dan dilihat bersama.

## 13. Alur contoh untuk tahap A

1. Anggota masuk ke Keluarga dan melihat agenda hari ini serta papan bersama.
2. Ia memilih "Buat note", mengisi judul atau teks, memilih warna dan masa tampil, lalu menyimpan.
3. Note muncul di area yang sedang terlihat. Ia menyeret note ke posisi pilihan; label menyatakan perubahan sedang disimpan, lalu tersimpan.
4. Anggota lain membuka halaman pada perangkat berbeda dan melihat note pada posisi yang sama. Ia boleh menggeser note atau menaruh note baru di atasnya.
5. Ketika note menutup tombol pada papan, anggota membuka "Daftar note" dari kontrol tetap di luar papan, memilih note, lalu memindah atau mengecilkannya.
6. Setelah masa tampil berakhir, note hilang dari papan aktif dan muncul di arsip. Anggota dapat memulihkannya dengan memilih masa tampil baru.

## 14. Kriteria penerimaan

### Papan dan note tahap A

- Dua akun yang telah diterima dalam rumah yang sama melihat note, posisi, ukuran, dan urutan tumpuk yang sama setelah perubahan tersimpan dan halaman dimuat ulang.
- Akun dari rumah lain, akun tanpa rumah, dan permintaan bergabung yang belum disetujui tidak dapat membaca atau mengubah note, termasuk melalui permintaan API langsung.
- Semua akun keluarga yang berhak dapat membuat, memindah, mengedit, mengarsipkan, dan memulihkan note; hak ini tidak bergantung pada status kepala keluarga.
- Note boleh menutup kontrol di kanvas, tetapi pengguna selalu dapat membuka daftar note dan tindakan pemulihan tanpa harus menemukan tombol yang tertutup.
- Masa tampil 1, 3, 7, 30 hari, dan tanggal pilihan menghasilkan waktu arsip yang benar di Asia/Jakarta. Note kedaluwarsa dapat dipulihkan; note tidak terhapus otomatis.
- Kegagalan simpan terlihat jelas. Teks yang belum tersimpan tidak hilang tanpa pemberitahuan.
- Papan dapat digunakan pada ponsel kecil, tablet, desktop, dengan sentuhan, mouse, papan ketik, dan pembaca layar. Untuk papan ketik, note dapat dipilih dan dipindah melalui kontrol alternatif, bukan drag saja.

### Editor kreatif tahap B

- Gambar dipotong ke 1:1 dengan pratinjau sebelum disimpan. Hanya anggota berhak yang dapat membukanya.
- Judul, teks, gambar, dan coretan dapat diposisikan dalam note tanpa menjadi tidak dapat ditemukan.
- Mode pena tidak memindah note secara tak sengaja. Undo/redo bekerja untuk coretan yang belum atau sudah disimpan sesuai rancangan editor.
- Suntingan teks dari versi lama tidak menimpa perubahan anggota lain diam-diam.

### Feed tahap C

- Hanya unggahan yang secara sadar dibuat anggota muncul di feed.
- Tidak ada unggahan otomatis dari data identitas, QR, kesehatan, atau bantuan.
- Anggota yang kehilangan akses rumah ditolak saat meminta ulang feed dan foto. Cache perangkat/CDN diuji terpisah sebelum menjanjikan pencabutan seketika.

## 15. Hal yang masih perlu diputuskan sebelum kode dibuat

1. Apakah semua anggota juga boleh menghapus note permanen, atau hanya mengarsipkan dan pembuat/kepala keluarga yang menghapus permanen?
2. Berapa batas awal note aktif dan kapasitas media per rumah setelah diuji pada perangkat sasaran?
3. Apakah ulang tahun anggota boleh ditawarkan sebagai acara kalender, dan siapa yang memberi izin untuk menampilkannya ke seluruh keluarga?
4. Apakah unggahan feed dapat diedit atau dihapus oleh anggota lain, dan bagaimana penanganan unggahan yang tidak diinginkan di rumah bersama?
5. Kapan fase sosial keluarga boleh mulai diuji terhadap keputusan lingkup pilot yang berlaku?

Keputusan tersebut tidak menghalangi pembahasan konsep, tetapi harus dijawab sebelum fungsi terkait diaktifkan untuk warga nyata.

## 16. Pemeriksaan konsep sebelum diserahkan

| Pemeriksaan | Hasil dan bukti |
|---|---|
| Arah desain | **PASS:** metafora papan kulkas, lima referensi pengguna, dan tiga dial pengalaman dicatat pada bagian 2 |
| Kejujuran fitur | **PASS:** fitur yang ada dibedakan dari rancangan; Makan Bareng diberi status terkunci pada bagian 3 dan 9 |
| Kontrol yang tertutup note | **PASS:** tumpang tindih diizinkan, dengan Daftar note dan kontrol pemulihan di luar kanvas pada bagian 5.2 |
| Keanggotaan privat | **PASS:** akun diterima dan pemeriksaan server dijelaskan pada bagian 10 dan 11 |
| Keadaan kosong, memuat, gagal | **PASS:** masing-masing memiliki tindakan atau pesan pada bagian 4 |
| Perangkat dan aksesibilitas | **PASS sebagai kriteria rancangan:** jalur sentuh, mouse, papan ketik, pembaca layar, dan pengurangan gerak ditentukan; belum diuji karena belum ada UI yang dibangun |
| Build dan klik kontrol | **Belum berlaku:** dokumen ini tidak mengubah aplikasi; pemeriksaan wajib dilakukan saat implementasi |

## 17. Backend yang telah diterapkan

Pada 15 November 2026, empat migrasi diterapkan pada basis data produksi dan dicatat pada ledger migrasi:

| Migrasi | Tabel dan kemampuan |
|---|---|
| `20261115210000_family_space_core.sql` | `family_notes`, `family_events`, `family_feature_catalog`; papan logis bersama, note dengan umur dan arsip, kalender, Makan Bareng terkunci |
| `20261115210001_family_creative_and_feed.sql` | `family_note_elements`, `family_posts`, bucket privat `family-media`; elemen judul/teks/gambar/coretan, feed keluarga privat |
| `20261115210002_family_creator_retention.sql` | Konten bersama tetap ada ketika akun pembuat dihapus; pembuat yang hilang menjadi kosong dan kabarnya dapat disembunyikan anggota keluarga |
| `20261115210003_family_media_authenticated_only.sql` | Pembacaan media keluarga hanya melalui unduhan terautentikasi; pembuatan URL bertanda tangan tidak diberi izin melalui kebijakan baca |

Papan tidak memakai tabel `family_boards` terpisah. Satu baris `households` menentukan satu ruang dan ukuran papan logis 4000 × 4000 dikembalikan oleh `get_family_space`. Ini menghindari sinkronisasi dua sumber keanggotaan rumah. Jika kelak perlu pengaturan papan per rumah, tabel pengaturan dapat ditambahkan melalui migrasi baru.

### Kontrak RPC untuk antarmuka mendatang

Semua RPC di bawah memerlukan akun terautentikasi yang terhubung ke rumah aktif. `household_id` selalu ditentukan di server. Tabel baru tidak memberi akses langsung kepada `anon` atau `authenticated`.

| RPC | Kegunaan dan aturan utama |
|---|---|
| `get_family_space()` | Snapshot note aktif, kegiatan 90 hari, ukuran papan, dan katalog fitur |
| `list_family_notes(archived, limit, before)` | Daftar note aktif atau arsip; maksimum 100 per permintaan |
| `save_family_note(...)` | Buat atau edit judul, teks, warna, umur note; revisi konten wajib cocok saat edit |
| `move_family_note(...)` | Simpan posisi, ukuran, kemiringan, dan lapisan note bersama setelah gerakan selesai |
| `set_family_note_archived(...)` | Arsipkan atau pulihkan; masa tampil baru diperlukan bila sudah kedaluwarsa |
| `list_family_events(from, to)` | Kegiatan dalam rentang paling panjang 366 hari |
| `save_family_event(...)`, `cancel_family_event(id)` | Buat, edit, atau batalkan kegiatan dengan revisi untuk mencegah suntingan basi |
| `get_family_note_elements(id)` | Ambil susunan elemen bebas dalam satu note |
| `save_family_note_elements(id, revision, elements)` | Ganti susunan elemen secara atomik; satu gambar, satu judul, maksimal 25 elemen, dan coretan dibatasi ukurannya |
| `list_family_posts(limit, before)` | Baca feed privat, maksimum 50 unggahan per permintaan |
| `save_family_post(...)`, `delete_family_post(id)` | Buat, edit, atau sembunyikan unggahan; hanya pembuat yang dapat mengedit atau menghapus |

Untuk gambar: buat note atau unggahan dahulu, unggah gambar melalui Storage API ke bucket `family-media`, lalu simpan jalur berkas pada elemen atau unggahan. Format jalurnya `<household_id>/notes/<note_id>/<uuid>.webp` atau `<household_id>/posts/<post_id>/<uuid>.webp`; `jpg`, `jpeg`, dan `png` juga diterima. Bucket privat membatasi ukuran per berkas hingga 5 MB. Antarmuka harus mengambil gambar melalui endpoint unduhan **terautentikasi**, bukan membuat URL bertanda tangan. Gambar yang tidak lagi dipakai dapat dihapus melalui Storage API; berkas yatim perlu pembersihan terjadwal sebelum penggunaan media berskala besar.

Editor gambar tetap harus memotong dan memeriksa hasil 1:1 sebelum mengunggah. Basis data memeriksa posisi elemen gambar berbentuk persegi, tetapi tidak memeriksa dimensi piksel berkas. Pengingat kalender saat ini **hanya disimpan sebagai pilihan menit**; pengiriman notifikasi belum diimplementasikan. Pembaruan antarperangkat saat ini memakai snapshot RPC, belum siaran langsung. Ketiga hal tersebut adalah pekerjaan antarmuka/infrastruktur berikutnya, bukan kemampuan yang sudah berjalan di portal warga.

Uji `scripts/qa_family_space.sql`, `scripts/qa_family_creative_and_feed.sql`, dan `scripts/qa_family_creator_retention.sql` dijalankan dalam transaksi yang dibatalkan setelah migrasi terpasang. Uji mencakup akun keluarga yang diterima, undangan tertunda, keluarga lain, revisi basi, posisi bersama, arsip, kegiatan, elemen pena, media privat, feed, serta penghapusan akun pembuat. Tidak ada akun atau isi uji yang disimpan.

## 18. Rujukan proyek

- `app/src/CitizenFamily.tsx`: keluarga, anggota, undangan, QR, ringkasan pertumbuhan.
- `app/src/CitizenHome.tsx`: agenda dan notifikasi Posyandu yang telah dipakai beranda warga.
- `app/src/AccountProfile.tsx`: kartu identitas e-KTP/KK dan QR pada Akun.
- `supabase/migrations/20261113112831_household_consent.sql`: alur persetujuan dan akun terhubung ke rumah.
- `supabase/migrations/20261114000300_family_identity_storage.sql`: pengambilan keluarga dan perlindungan identitas.
- `DARABARU_MASTER_SPECIFICATION_BIBLE.md`: batas pilot dan prinsip data/privasi.
