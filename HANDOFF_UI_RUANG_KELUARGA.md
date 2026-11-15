# Handoff implementasi UI Ruang Keluarga DaraBaru

**Tanggal acuan:** 15 November 2026, Asia/Jakarta

**Untuk:** AI Agent yang akan mengimplementasikan dan menguji UI portal warga

**Lokasi proyek:** `E:\darabaru`

**Status yang harus dipahami sebelum mulai:** backend Ruang Keluarga telah diterapkan di Supabase produksi. UI Ruang Keluarga **belum dibuat atau dideploy dalam pekerjaan ini**. Sumber lokal `/warga/keluarga` masih menampilkan profil rumah, anggota, dan QR dari `CitizenFamily.tsx` lama. Verifikasi ulang domain produksi sebelum mulai karena akses HTTP otomatis dapat menerima respons 403.

## 0. Instruksi tugas untuk agent pelaksana

Bangun pengalaman **Ruang Keluarga** pada menu Keluarga di `warga.darabaru.online`. Ruang ini hanya untuk akun anggota **satu rumah/keluarga yang telah diterima**. Pusat halaman adalah papan sticky notes yang menyenangkan, kalender kegiatan, dan feed kabar keluarga privat. Semua anggota boleh mengubah posisi dan isi note. Posisi note tersimpan **satu kali per keluarga** dan sama di semua akun, meskipun ukuran layar dan posisi kamera papan tiap perangkat boleh berbeda. Pertahankan fungsi lama: membuat atau bergabung ke rumah, persetujuan anggota, daftar anggota, QR, KMS anak, dan perubahan data rumah sesuai izin yang ada. Tampilkan **Makan Bareng** sebagai fitur terkunci, tanpa tombol pesanan aktif.

Baca [spesifikasi produk](SPESIFIKASI_RUANG_KELUARGA.md), `app/AGENTS.md`, dan sumber migrasi yang dirujuk di bagian 3. Implementasi bertahap diperbolehkan, tetapi setiap tahap yang dideploy harus benar-benar bekerja dan tidak menyamarkan fitur yang belum siap. Jangan mengubah pekerjaan donatur atau perubahan lokal lain yang sedang berlangsung di workspace bersama.

## 1. Keputusan pemilik produk yang mengikat

1. **Satu papan bersama per keluarga.** Isi, posisi `x/y`, ukuran, rotasi, dan urutan tumpuk note disimpan di backend. Tidak ada papan pribadi yang berbeda untuk tiap anggota.
2. **Semua akun keluarga yang telah diterima boleh menyusun papan**, membuat dan mengedit note. Status kepala keluarga tidak diperlukan untuk fungsi sosial ini. Izin untuk KK dan undangan tetap mengikuti sistem lama.
3. Note boleh **bertumpuk dan menutupi tombol yang berada di dalam area papan**. Kontrol pemulihan, termasuk Daftar note, Tutup editor, dan cara kembali ke papan, harus berada di luar lapisan kanvas yang dapat tertutup.
4. Note ideal berisi judul, teks, satu gambar 1:1, dan tulisan/gambar tangan dengan jari. Elemen dapat ditempatkan bebas **di dalam note**. Backend untuk elemen ini sudah ada.
5. Note memiliki pilihan masa tampil: terus tampil, 1/3/7/30 hari, atau hingga tanggal pilihan. Note yang habis masa tampil masuk arsip, bukan hilang permanen.
6. Kalender adalah kegiatan keluarga sehari-hari. Feed berisi kabar yang sengaja dibuat anggota, hanya terlihat dalam keluarga. Tidak ada unggahan otomatis dari identitas, QR, kesehatan, atau bantuan.
7. **Makan Bareng terkunci.** Kelak dapat berisi usulan/voting menu; pemesanan makanan adalah fase lebih jauh dan belum ada backendnya. Jangan membuat alur pesanan palsu.
8. Penyimpanan surat umum belum ada. Di Akun saat ini ada kartu identitas e-KTP/KK, bukan lemari unggahan berkas. Jika menampilkan pintasan, beri label yang sesuai fakta.

## 2. Arah visual dari lima gambar referensi pengguna

Kelima file referensi berasal dari lampiran pengguna dalam chat. Bila file sementara masih tersedia, lokasinya:

| Gambar | Nama file sementara | Elemen yang diambil |
|---|---|---|
| 1 | `codex-clipboard-52f2c09f-a8be-4bb8-943a-f7c02d5c9e26.png` | Deret kalender ekspresif dan warna yang terasa hidup |
| 2 | `codex-clipboard-0c957c55-3d2b-40e9-be09-38f86ab4c4f5.png` | Editor note dengan warna, isi, dan tindakan jelas |
| 3 | `codex-clipboard-0d8bb8f0-9825-4c7f-b195-b3016f9f28b8.png` | Papan note bebas, posisi bertumpuk, rasa kertas yang ditempel |
| 4 | `codex-clipboard-ea498a89-ea5a-41cd-b1b1-bfe5c788b750.png` | Daftar/arsip note untuk menemukan kembali isi papan |
| 5 | `codex-clipboard-02dc594a-fabe-4d81-acd8-e451ae64083b.png` | Kalender ringkas dan kegiatan terdekat di halaman utama |

Gunakan referensi sebagai **arah rasa**, bukan menyalin UI aplikasi lain. Produk ini harus tetap terasa DaraBaru. Metaforanya adalah **papan kulkas keluarga**: bidang utama untuk note, kegiatan di dekatnya, lalu kabar keluarga. Satu titik fokus visual adalah papan. Kartu putih seragam dan ikon dekoratif tidak boleh mengambil alih.

Design Read: aplikasi keluarga privat untuk warga, visual kertas berwarna dalam kerangka DaraBaru yang rapi; **ENERGY 3 / RHYTHM 2 / MOTION 2**. Warna merek biru yang telah ada tetap menjadi penunjuk navigasi dan tindakan utama. Warna note hanya untuk ekspresi isi. Saran awal warna note sesuai enum backend: kuning, mint, merah muda, biru muda, lavender, dan jingga muda. Gunakan teks gelap dengan kontras cukup pada semua kertas. Font yang sudah dipakai aplikasi adalah Plus Jakarta Sans. Jangan membuat logo, avatar fiktif, foto contoh yang tampak nyata, statistik, atau testimoni baru.

### Komposisi halaman yang diinginkan

```text
PONSEL
┌─────────────────────────────────┐
│ Ruang Keluarga         Anggota  │
│ Nama keluarga / sapaan ringan   │
├─────────────────────────────────┤
│ Hari ini  [deret 7 tanggal]     │
│ Kegiatan terdekat  + Kegiatan   │
├─────────────────────────────────┤
│ Papan keluarga                  │
│ + Buat note       Daftar note   │  <- toolbar ini di luar kanvas
│ ┌─────────────────────────────┐ │
│ │    note     note            │ │
│ │       note menimpa note     │ │  <- hanya bidang ini yang bisa tertutup
│ │  note                       │ │
│ └─────────────────────────────┘ │
├─────────────────────────────────┤
│ Kabar keluarga     + Bagikan    │
│ [unggahan nyata dari keluarga]  │
├─────────────────────────────────┤
│ Makan Bareng  Terkunci          │
│ QR / data keluarga / KMS        │
└─────────────────────────────────┘
 Navigasi bawah aplikasi yang ada
```

Pada tablet/desktop, papan boleh lebih lebar dan kalender/feed dapat menjadi kolom pendamping jika konten cukup. Jangan mengecilkan layout desktop ke ponsel. Papan harus memiliki batas yang jelas, tidak menyebabkan scroll horizontal seluruh halaman, dan tidak tertutup navigasi bawah `Shell`.

## 3. Status teknis dan peta berkas

| Berkas | Peran saat ini | Perubahan yang diminta |
|---|---|---|
| `app/src/CitizenFamily.tsx` | Halaman keluarga lama, pemanggilan `get_my_household`, permintaan anggota, QR, KMS, modal data rumah | Ubah menjadi halaman Ruang Keluarga dengan komponen terpisah yang masuk akal; pertahankan alur lama |
| `app/src/CitizenFamily.css` | Gaya halaman lama | Sesuaikan layout, jangan memutus modal dan kontrol lama |
| `app/src/live.tsx` | Route `/warga/keluarga` dan navigasi bawah Keluarga | Route sudah ada. Ubah hanya bila perlu; jangan membuat route ganda |
| `app/src/CitizenHome.tsx` | Beranda warga menaut ke Keluarga, berisi feed Posyandu terpisah | Perbarui label/banner bila sesuai, tanpa memindah data pribadi ke feed |
| `app/src/AccountProfile.tsx` | Kartu e-KTP, KK, dan QR di Akun | Gunakan pintasan saja bila perlu; jangan klaim ada unggah surat umum |
| `app/src/citizen-home.css`, `app/src/citizen-responsive.css` | Shell warga, navigasi bawah, safe area | Pastikan halaman baru tidak tertimpa navigasi tetap |
| `app/public/sw.js`, `app/vite.config.ts` | Cache dan versi build PWA | Periksa hasil deploy/refresh; jangan cache data privat keluarga sebagai aset shell |

Sumber backend yang sudah diterapkan:

- `supabase/migrations/20261115210000_family_space_core.sql`: note, kalender, katalog fitur, RPC utama.
- `supabase/migrations/20261115210001_family_creative_and_feed.sql`: elemen bebas, feed, bucket media.
- `supabase/migrations/20261115210002_family_creator_retention.sql`: konten tidak hilang saat akun pembuat dihapus.
- `supabase/migrations/20261115210003_family_media_authenticated_only.sql`: media hanya lewat unduhan terautentikasi.
- `scripts/qa_family_space.sql`, `scripts/qa_family_creative_and_feed.sql`, `scripts/qa_family_creator_retention.sql`: uji transaksi backend.

Keempat migrasi sudah tercatat di Supabase produksi. Pemeriksaan terakhir menunjukkan tabel note, kegiatan, dan post masih kosong; `makan_bareng` berstatus `locked`; bucket `family-media` privat. **Jangan jalankan ulang migrasi produksi** atau mengubah file migrasi yang telah diterapkan. Perubahan backend lanjutan harus memakai migrasi baru.

Workspace saat dokumen ini dibuat berisi perubahan lokal lain yang belum di-commit, termasuk pekerjaan donatur. Periksa `git status` sebelum mengedit, dan jangan melakukan reset, checkout, format massal, atau deploy dari build yang tercampur dengan perubahan lain tanpa meninjau diff.

## 4. Kontrak data yang benar-benar tersedia

Semua tabel keluarga baru menolak akses tabel langsung untuk `anon` dan `authenticated`. Gunakan **Supabase RPC** dengan sesi warga. Server menentukan `household_id` dari akun yang aktif; jangan kirim `household_id` pilihan klien untuk menulis. RPC menolak akun tanpa keluarga atau yang undangannya masih menunggu dengan kode `42501`.

### 4.1 Snapshot dan tipe data

Panggil `get_my_household` lebih dulu untuk menentukan apakah pengguna sudah punya rumah. Panggil `get_family_space` hanya jika `has_household` benar. Bentuk respons penting:

```ts
type FamilySpace = {
  household_id: string;
  board: {width: 4000; height: 4000};
  notes: FamilyNote[];
  events: FamilyEvent[]; // kegiatan mulai sekitar 1 hari lalu sampai 90 hari ke depan
  features: Array<{code: string; title: string; description: string; status: 'locked' | 'enabled'}>;
};

type FamilyNote = {
  id: string; household_id: string; created_by: string | null;
  title: string; body: string;
  color: 'yellow' | 'mint' | 'pink' | 'blue' | 'lavender' | 'orange';
  x: number; y: number; width: number; height: number;
  rotation: number; layer: number;
  content_revision: number;
  expires_at: string | null; archived_at: string | null;
  created_at: string; updated_at: string;
};

type FamilyEvent = {
  id: string; household_id: string; created_by: string | null;
  title: string; details: string; location: string;
  starts_at: string; ends_at: string;
  reminder_minutes: 0 | 10 | 30 | 60 | 1440 | null;
  revision: number; cancelled_at: string | null;
  created_at: string; updated_at: string;
};
```

`get_family_space()` hanya berisi note **aktif**. Note yang `archived_at` terisi atau `expires_at <= sekarang` tidak muncul di papan. Untuk arsip gunakan `list_family_notes`. Tidak ada job yang harus mengubah status note tepat saat kedaluwarsa; aturan aktif dihitung oleh query backend.

### 4.2 RPC note dasar

| RPC | Parameter | Hasil dan aturan |
|---|---|---|
| `get_family_space()` | Tidak ada | Snapshot papan, kalender ringkas, katalog fitur |
| `list_family_notes` | `p_archived` boolean, `p_limit` 1..100, `p_before` waktu atau `null` | Daftar aktif/arsip, urut `updated_at` menurun |
| `save_family_note` | `p_id`, `p_expected_revision`, `p_title`, `p_body`, `p_color`, `p_x`, `p_y`, `p_width`, `p_height`, `p_rotation`, `p_days`, `p_until` | Buat jika `p_id=null`; edit jika ID dan revisi cocok; mengembalikan note |
| `move_family_note` | `p_id`, `p_x`, `p_y`, `p_width`, `p_height`, `p_rotation`, `p_layer` | Simpan layout setelah drag/resize, perubahan terakhir yang diterima server berlaku |
| `set_family_note_archived` | `p_id`, `p_archived`, `p_days?`, `p_until?` | Arsip atau pulihkan; note kedaluwarsa perlu masa tampil baru |

Contoh membuat note, dengan konten **contoh teknis** dan bukan seed produksi:

```ts
const {data, error} = await client.rpc('save_family_note', {
  p_id: null,
  p_expected_revision: null,
  p_title: title.trim(),
  p_body: body,
  p_color: color,
  p_x: x,
  p_y: y,
  p_width: 240,
  p_height: 240,
  p_rotation: 0,
  p_days: selectedDays,  // null untuk terus tampil atau tanggal khusus
  p_until: selectedUntil, // null untuk terus tampil atau pilihan hari
});
if (error) throw error;
```

Batas backend: judul maksimal 120 karakter; teks maksimal 2.000; minimal salah satu terisi; warna hanya enam enum; papan 4.000 × 4.000; lebar note 160..600; tinggi 160..800; note tidak boleh melewati tepi; rotasi -8..8 derajat; lapisan 0..1.000.000. Maksimal 200 note aktif dan 500 note total per keluarga. `p_days` hanya `1`, `3`, `7`, atau `30`; `p_until` harus tanggal masa depan dalam lima tahun. `p_days` dan `p_until` tidak boleh sama-sama terisi. Keduanya `null` berarti terus tampil.

**Penting saat edit:** `save_family_note` mengubah isi, warna, dan masa tampil, tetapi **tidak mengubah posisi** note lama, meski parameter `p_x` dan lainnya tetap harus dikirim. Gunakan `move_family_note` untuk layout. Jika pengguna tidak mengubah masa tampil, kirim `p_until` berupa `expires_at` lama dan `p_days=null` agar batas waktunya tidak dimulai ulang. Untuk note permanen, keduanya `null`. Jika pengguna memang memilih ulang “7 hari dari sekarang”, kirim `p_days=7`.

Konflik `content_revision` menghasilkan SQLSTATE `40001`. Jangan menimpa draf secara diam-diam. Tawarkan “Muat perubahan terbaru” dan “Salin tulisan saya” atau cara yang setara. Layout menggunakan aturan perubahan terakhir di server, sehingga UI harus menampilkan posisi terbaru setelah penyimpanan/refresh.

### 4.3 Kalender

| RPC | Parameter | Catatan |
|---|---|---|
| `list_family_events` | `p_from`, `p_to` berupa ISO timestamp | Rentang maksimal 366 hari, mengembalikan acara yang beririsan |
| `save_family_event` | `p_id`, `p_expected_revision`, `p_title`, `p_details`, `p_location`, `p_starts_at`, `p_ends_at`, `p_reminder_minutes` | ID dan revisi `null` untuk buat; revisi wajib untuk edit |
| `cancel_family_event` | `p_id` | Membatalkan, bukan menghapus baris |

Judul wajib dan maksimal 120 karakter; detail maksimal 2.000; lokasi maksimal 240; akhir harus setelah awal dan durasi maksimal 30 hari. Maksimal 500 kegiatan yang belum dibatalkan per rumah. `revision` mencegah edit basi. Semua anggota keluarga yang diterima dapat membuat, mengedit, dan membatalkan kegiatan.

**Batas yang harus jujur di UI:** `reminder_minutes` hanya disimpan. Belum ada scheduler atau push notification pengingat. Jangan menampilkan kontrol “Ingatkan saya” sebagai fitur aktif sebelum pengirimannya dibangun dan diuji. Belum ada kolom peserta, pengulangan, atau acara seharian. Bila UI memerlukan itu, buat migrasi baru dan uji. Format tanggal/jam untuk warga dengan zona `Asia/Jakarta`; kirim timestamp ISO dengan offset yang benar.

### 4.4 Elemen kreatif dalam note

`get_family_note_elements({p_note_id})` mengembalikan array elemen, urut `layer`. `save_family_note_elements({p_note_id,p_expected_revision,p_elements})` **mengganti seluruh susunan elemen** secara atomik dan menaikkan `content_revision` note. Klien harus mengirim semua elemen yang ingin dipertahankan. Maksimal 25 elemen, satu `title`, satu `image`. Posisi elemen dinyatakan dalam **koordinat relatif 0..1000 di dalam note**; setiap elemen harus tetap berada seluruhnya di dalam batas. Rotasi elemen -45..45. Elemen gambar harus persegi (`width=height`).

```ts
type NoteElementInput = {
  kind: 'title' | 'text' | 'image' | 'ink';
  x: number; y: number; width: number; height: number; rotation: number;
  text?: string;          // hanya untuk title/text
  media_path?: string;    // hanya untuk image
  ink_data?: Array<{
    color: string;        // bentuk #RRGGBB
    width: number;        // 1..20
    points: Array<[number, number]>; // masing-masing 0..1000
  }>;
};
```

Backend membatasi satu elemen coretan maksimal 100 garis dan 100 KB; seluruh request elemen maksimal 150 KB; total titik coretan maksimal 2.500. Gunakan `PointerEvent` dan `canvas`/SVG untuk menulis dengan jari, mouse, atau stylus. Simpan titik dalam koordinat normalisasi, bukan piksel layar. Mode **Pena** harus jelas: saat aktif satu jari menggambar, saat tidak aktif satu jari menggeser note/papan sesuai pegangan; dua jari atau kontrol zoom tidak membuat coretan tidak sengaja. Berikan warna pena, tebal garis, penghapus, undo, redo, dan pratinjau sebelum simpan.

`family_notes.title/body` adalah ringkasan dan tampilan cadangan. Bila `family_note_elements` sudah dipakai, elemen menjadi tampilan utama agar judul/teks tidak tergambar dua kali. Backend saat ini menyimpan metadata note dan elemen melalui **dua RPC terpisah**. Untuk editor penuh yang mengubah judul/teks ringkasan dan elemen dalam satu tindakan, agent perlu menambahkan RPC/migrasi atomik baru, atau memberi penanganan simpan parsial dan pemulihan yang jelas. Jangan mengklaim tombol “Tersimpan” bila hanya satu dari dua operasi berhasil.

### 4.5 Gambar dan Storage

Bucket `family-media` privat, maksimal 5 MB per berkas, MIME `image/jpeg`, `image/png`, atau `image/webp`. Jalur yang diizinkan:

```text
<household_id>/notes/<note_id>/<uuid>.webp
<household_id>/posts/<post_id>/<uuid>.webp
```

Ekstensi `jpg`, `jpeg`, dan `png` juga diterima sesuai MIME. `household_id` didapat dari `get_family_space`, ID note/post harus sudah ada, dan nama berkas gunakan UUID baru. Alur unggah note: buat note dasar, potong gambar di browser menjadi 1:1, kompres sampai di bawah 5 MB, unggah melalui `client.storage.from('family-media').upload(path, blob, {contentType})`, lalu panggil `save_family_note_elements` dengan `media_path`. Jangan menyimpan data URI/base64 dalam database atau teks note. Tampilkan kemajuan dan gagalnya unggahan; bila simpan elemen gagal, berkas yang belum dipakai dapat dihapus melalui Storage API. Dimensi **piksel** persegi harus diverifikasi di browser; database hanya memeriksa kotak elemen persegi.

Untuk menampilkan gambar, gunakan `client.storage.from('family-media').download(path)` dengan sesi pengguna. Ubah Blob menjadi object URL sementara dan `URL.revokeObjectURL` saat note ditutup, akun berubah, atau komponen dilepas. **Jangan gunakan `getPublicUrl` atau `createSignedUrl`** untuk bucket ini; kebijakan produksi hanya mengizinkan operasi baca terautentikasi. Beri `cacheControl` pendek saat upload. Salinan yang sudah pernah dilihat dapat bertahan di cache perangkat/CDN untuk sementara, sehingga tidak boleh dijanjikan pencabutan gambar yang benar-benar seketika tanpa rute media dan cache tambahan.

### 4.6 Feed kabar keluarga

`list_family_posts({p_limit,p_before})` mengembalikan post privat terbaru, maksimal 50 per panggilan. `save_family_post({p_id,p_expected_revision,p_body,p_image_path})` membuat post teks bila ID/revisi `null`, atau mengedit post milik pembuat dengan revisi yang cocok. Isi teks wajib 1..2.000 karakter. Untuk foto: buat post teks terlebih dulu, unggah foto ke jalur `posts/<post_id>/...`, lalu panggil `save_family_post` lagi untuk memasang `p_image_path`. Pada edit, `p_image_path:null` mempertahankan gambar lama; string kosong `''` melepas gambar; jalur baru mengganti gambar. `delete_family_post({p_id})` menyembunyikan post pembuat. Jika pembuat akunnya telah dihapus, anggota rumah boleh menyembunyikan post tanpa pembuat. Anggota lain tidak boleh mengedit post pembuat yang masih aktif.

Feed **tidak** memiliki komentar, reaksi, pembagian luar rumah, atau post gambar tanpa teks. Jangan membuat tombol aktif untuk hal itu. Jika ingin menambah, gunakan migrasi baru dan uji isolasi akun. Feed harus memuat hanya unggahan sadar anggota; jangan otomatis membuat post dari QR, KMS, KK, bantuan, atau Posyandu. Foto anak memerlukan aturan wali sebelum alur unggah itu diluncurkan ke warga nyata.

### 4.7 Katalog fitur terkunci

`get_family_space().features` saat ini berisi `makan_bareng` dengan `status:'locked'`. Tampilkan satu kartu/entri yang jujur, misalnya “Makan Bareng” dan “Usulkan menu dan pilih bersama keluarga. Hadir di tahap berikutnya.” Bila disentuh, tampilkan penjelasan singkat yang dapat ditutup; jangan arahkan ke halaman pesanan kosong. Jangan menambah fitur terkunci lain hanya untuk mengisi layar.

## 5. Alur halaman yang harus dibangun

### 5.1 Tanpa rumah atau undangan tertunda

Gunakan hasil `get_my_household` dan `family_requests` yang sudah dipakai `CitizenFamily.tsx`. Bila belum punya rumah, pertahankan “Buat Rumah & Kartu Keluarga” dan “Gabung dengan Kode Rumah”. Bila permintaan menunggu, jelaskan bahwa konten keluarga baru terlihat setelah diterima. Jangan memanggil `get_family_space` lalu menampilkan error izin sebagai halaman kosong. Bila tidak ada akun, route lama mengarahkan ke `/masuk`.

### 5.2 Rumah dengan papan kosong

Judul “Ruang Keluarga”, deret kalender tujuh hari, lalu papan kosong dengan satu ajakan “Tempel note pertama”. Jangan menanam note fiktif. Tampilkan “Makan Bareng” terkunci secara kecil dan alat keluarga lama di bawah/halaman pendamping. Empty feed: “Belum ada kabar keluarga. Bagikan kabar pertama” jika feed telah dibuka.

### 5.3 Membuat note

Tombol “Buat note” berada di toolbar **di luar** papan. Editor dapat berbentuk bottom sheet pada ponsel dan dialog pada desktop, dengan fokus awal pada judul/isi. Form dasar: judul, teks, warna, masa tampil. Tindakan lanjutan: tambah gambar 1:1, tambah blok teks, pena jari, atur posisi elemen. Note baru muncul di area papan yang sedang terlihat, bukan di titik jauh. Simpan dulu note dasar; bila editor kreatif aktif, lanjutkan simpan elemen dan beri status yang akurat. Setelah berhasil, fokus/viewport menuju note baru.

### 5.4 Menggeser, menumpuk, dan menyelamatkan note

Render papan logis 4.000 × 4.000 dalam viewport yang bisa pan/zoom. Koordinat note berasal dari backend; camera pan/zoom boleh lokal per perangkat. Gunakan `PointerEvent`/pointer capture untuk drag pada pegangan note, bukan pada seluruh isi note. Saat drag, tampilkan posisi lokal langsung, panggil `move_family_note` **saat pointer dilepas**, lalu perbarui dari respons server. Ketuk note membawa ke lapisan depan melalui `move_family_note` dengan `p_layer` baru bila diperlukan. Resize lewat pegangan nyata dan kontrol alternatif pada menu note. Note boleh menimpa note dan tombol di **dalam bidang papan**. Toolbar “Daftar note”, “Buat note”, zoom/atur tampilan, serta tombol keluar editor berada di luar bidang yang dapat tertutup. Daftar note harus bisa menemukan note tertutup dan punya “Temukan di papan”. Tidak ada auto-rapikan tanpa tindakan pengguna.

Untuk papan ketik dan pembaca layar, sediakan daftar note dan aksi “Geser kiri/kanan/atas/bawah”, “Perbesar/perkecil”, “Bawa ke depan”, “Edit”, “Arsipkan”. Drag bukan satu-satunya cara memindah. Jangan mengumumkan perubahan posisi pada setiap piksel; beri status saat tersimpan.

### 5.5 Masa tampil dan arsip

Pilihan yang benar: terus tampil, 1/3/7/30 hari, atau hingga tanggal tertentu. Tampilkan waktu akhir dalam WIB. Arsipkan manual melalui `set_family_note_archived(p_archived:true)`. Note kedaluwarsa akan hilang dari snapshot aktif dan muncul pada `list_family_notes(p_archived:true)`. “Pulihkan” memakai `p_archived:false`; bila masa sebelumnya lewat, minta pilihan masa baru. Penghapusan permanen belum memiliki RPC dan jangan ditampilkan sebagai tombol aktif.

### 5.6 Kalender keluarga

Deret tujuh hari dengan tanggal terpilih, jumlah/penanda kegiatan yang benar-benar ada, dan panel agenda terdekat. Tekan tanggal untuk menyaring kegiatan hari itu; tombol “Lihat bulan” membuka tampilan bulan dan memanggil `list_family_events` untuk rentangnya. Form kegiatan: judul, tanggal, mulai, selesai, lokasi opsional, catatan opsional. Edit dan batal bekerja untuk semua anggota. Backend tidak menyimpan peserta atau acara berulang; jangan menyajikan kontrol aktifnya. Jangan menyalin otomatis jadwal Posyandu ke kalender bersama, kecuali pengguna memilih tindakan sadar dan data yang ditambahkan aman untuk dilihat keluarga.

### 5.7 Feed privat

Tampilkan post nyata terbaru dengan nama anggota bila bisa dipetakan tanpa mengungkap identitas sensitif; untuk pembuat yang akunnya telah hilang gunakan label netral seperti “Anggota keluarga”. Form tulis kabar, unggah satu foto opsional jika aturan foto sudah disiapkan, edit/hapus milik sendiri, dan status pemuatan. Bila belum ada post, tampilkan ajakan membuat post. Jika feed foto belum siap, rilis feed teks terlebih dahulu dengan label yang jujur.

### 5.8 Alat keluarga lama

Pertahankan undangan/permintaan, kode rumah, daftar anggota, tombol QR tiap anggota, KMS anak, informasi Posyandu, dan ubah data rumah untuk pemilik. Pindahkan ke bagian “Anggota & kartu” atau “Alat keluarga” yang jelas, tidak perlu semua mendominasi halaman utama. Kode rumah adalah cara bergabung, bukan dekorasi. Jangan tampilkan nomor KK/NIK lengkap pada kartu pembuka atau feed. Pastikan modal lama tetap tertutup dengan Escape dan fokus kembali ke pemicu.

## 6. State, kesalahan, dan sinkronisasi

| Kondisi | Perilaku UI yang diharapkan |
|---|---|
| Memuat halaman | Pertahankan area kalender/papan dengan skeleton sederhana, tidak meloncat setelah data datang |
| Tidak ada rumah | Tampilkan tindakan buat/gabung, tidak ada permintaan RPC sosial |
| Menunggu persetujuan | Hanya status permintaan, tanpa isi rumah |
| Papan kosong | Ajakan membuat note pertama, bukan data palsu |
| Menyimpan note/drag | Status “Menyimpan”; hindari permintaan drag per piksel |
| Simpan gagal | Kembalikan layout dari server atau beri tombol “Coba lagi”; pertahankan draf teks lokal selama sesi |
| Konflik revisi `40001` | Tampilkan perubahan terbaru dan cara menyelamatkan draf; tidak menimpa diam-diam |
| Kehilangan akses `42501` | Hapus state privat di memori, hentikan polling dan unduhan, tampilkan pesan akun tidak lagi terhubung |
| Note/event tidak ditemukan `P0002` | Refresh snapshot, beri pesan objek mungkin telah diarsipkan/dibatalkan |
| Input tidak valid `22023` | Kaitkan pesan dengan isian yang salah; jangan hanya toast umum |
| Batas konten `54000` | Jelaskan batas dan tawarkan arsip/penyederhanaan, jangan retry otomatis |
| Offline / koneksi putus | Tampilkan status, simpan draf lokal sementara; jangan mengaku tersimpan di keluarga sebelum server merespons |
| Akun berganti / logout | Bersihkan snapshot, draf, object URL, polling, dan semua konten keluarga sebelumnya |

Backend belum menyiarkan perubahan ke browser secara langsung. Untuk tahap UI pertama, gunakan snapshot RPC ketika masuk halaman, setelah setiap mutasi, saat tab kembali aktif, dan polling ringan sekitar 5 sampai 10 detik **hanya ketika tab terlihat dan pengguna tidak sedang mengedit atau menyeret note**. Jangan membuka akses tabel langsung atau membuat kebijakan RLS longgar demi Realtime. Bila perlu sinkronisasi seketika, rancang kanal privat dengan pemeriksaan keanggotaan dan migrasi/endpoint baru. Konflik layout saat dua anggota menyeret note yang sama mengikuti server terakhir; jelaskan bila tampilan lokal berubah setelah refresh.

Permintaan async harus terikat `session.user.id` dan `household_id`. Respons lama dari akun A tidak boleh menimpa state akun B setelah pergantian login. Batalkan/abaikan respons usang pada unmount, pergantian akun, dan perubahan rumah. Rujuk `AUDIT_ISOLASI_AKUN_2026-11-14.md` untuk pola isolasi akun yang sudah pernah diperbaiki.

## 7. Interaksi sentuh, aksesibilitas, dan performa

- Semua tindakan penting dapat dilakukan dengan sentuhan, mouse, dan papan ketik. Sediakan alternatif tombol untuk drag sesuai WCAG 2.2.
- Ukuran target sentuh utama minimal sekitar 44 × 44 CSS px dengan jarak yang cukup. Fokus terlihat jelas dan urutan fokus masuk akal.
- Gunakan `<button>` untuk tindakan, `<a>` untuk navigasi, label nyata untuk input, `role="status"`/`aria-live` untuk hasil simpan, dan teks alternatif yang sesuai untuk gambar keluarga.
- Dialog/bottom sheet menahan fokus, bisa ditutup dengan Escape/tombol jelas, dan mengembalikan fokus ke tombol pemicu.
- Note bertumpuk secara visual tetapi daftar note tetap menyajikan urutan baca yang dapat dipahami pembaca layar. Rotasi dekoratif tidak mengurangi keterbacaan.
- Warna note bukan satu-satunya penanda status. Teks biasa tetap memenuhi kontras yang memadai. Hormati `prefers-reduced-motion`.
- Ponsel 320 px hingga layar lebar harus reflow tanpa overflow halaman. Uji 320, 375, 640, 768, dan sekitar 1024 px serta perbesar teks/zoom browser. Navigasi bawah sudah fixed dan memakai safe area, jadi sisakan ruang di akhir halaman.
- Gunakan gambar kecil yang dipotong/kompres sebelum upload. Jangan melakukan render ulang seluruh papan pada setiap titik gerak pena; simpan pointer bergerak pada ref/canvas, commit state saat gestur selesai. Muat editor pena/gambar secara dinamis jika bobot bundle meningkat.
- Tidak perlu library drag baru sebelum membuktikan `PointerEvent` bawaan tidak cukup. Jangan menambahkan ketergantungan hanya untuk dekorasi.

## 8. Urutan pekerjaan yang disarankan

1. **Inventaris dan isolasi pekerjaan.** Baca `app/AGENTS.md`, spesifikasi, migrasi, dan `git status`. Pastikan perubahan donor yang sedang berjalan tidak ikut tersunting. Ambil tangkapan layar menu Keluarga lama pada ponsel dan desktop untuk pembanding.
2. **Rangka halaman.** Pertahankan route lama, ubah hierarki menjadi Ruang Keluarga, buat state tanpa rumah/menunggu/berisi, dan pindahkan fungsi administrasi lama ke bagian yang tetap dapat ditemukan.
3. **Lapisan data bertipe.** Definisikan tipe note/event/element/post dan fungsi pemanggil RPC di modul kecil yang terikat sesi. Muat keluarga dan ruang secara aman saat akun berubah.
4. **Kalender bekerja.** Bangun deret tanggal, tampilan bulan, buat/edit/batal kegiatan, waktu WIB, empty/loading/error.
5. **Papan note bekerja.** Buat/edit note dasar, drag/resize/tumpuk dengan koordinat server, daftar note, arsip/pulih, dan umur note. Verifikasi dua akun melihat posisi sama.
6. **Editor kreatif.** Tambah elemen bebas, crop gambar 1:1, unggah privat, coretan jari, undo/redo, konflik revisi. Tambah RPC atomik bila diperlukan sebelum mengklaim penyimpanan komposisi aman.
7. **Feed privat.** Buat/edit/hapus post teks, kemudian satu foto sesuai aturan privasi; jangan menambahkan komentar/reaksi palsu.
8. **Kartu terkunci.** Tampilkan `makan_bareng` dari katalog backend dengan keterangan singkat dan tidak ada alur pesanan.
9. **QA dan deploy.** Build, uji klik nyata, uji dua akun/dua rumah, uji ponsel/desktop, pemeriksaan privasi, kemudian deploy hanya artefak frontend yang telah diverifikasi.

Tahap 4 dan 5 adalah pengalaman minimum yang layak dipublikasikan. Jika editor kreatif/feed belum siap, label dan tombolnya harus disesuaikan secara jujur. Pengguna sudah mengizinkan pembangunan bertahap, tetapi fase yang dirilis harus lengkap pada fungsi yang terlihat.

## 9. Matriks uji penerimaan UI

### Satu keluarga, dua akun

- Akun A membuat note, akun B melihatnya setelah penyegaran terjadwal, menggeser note, lalu akun A melihat posisi baru. Posisi, ukuran, kemiringan, dan lapisan tetap sama setelah reload pada kedua akun.
- Akun B mengedit teks ketika akun A memindah note. Edit teks tidak mengembalikan posisi lama.
- Dua akun mengedit isi yang sama. Revisi basi mendapat dialog yang menyelamatkan draf.
- Note menutup tombol di dalam papan. Keduanya masih bisa membuka Daftar note dan memindahkannya.
- Note kedaluwarsa hilang dari papan aktif, muncul di arsip, dapat dipulihkan dengan masa tampil baru.
- Akun B dapat membuat dan membatalkan kegiatan walau bukan kepala keluarga.
- Feed hanya berisi post yang dibuat sengaja, dapat diedit/hapus oleh pembuat, dan tidak mengambil konten identitas.

### Isolasi dan privasi

- Akun tanpa rumah dan undangan tertunda tidak melihat isi keluarga.
- Akun rumah B tidak dapat membaca note, event, feed, elemen, atau berkas media rumah A, bahkan bila mengetahui ID/path.
- Sesudah akun keluar dari rumah atau logout, state UI, draf, object URL, dan polling keluarga sebelumnya dibersihkan. Uji pergantian akun cepat ketika RPC lama belum selesai.
- QR/NIK/KK/KMS tidak bocor ke feed, catatan otomatis, URL gambar, log frontend, atau tampilan pembuka.
- Foto diunduh melalui sesi terautentikasi; `getPublicUrl` dan `createSignedUrl` tidak digunakan untuk bucket keluarga.

### Fungsional dan visual

- Semua kontrol yang terlihat punya perilaku nyata atau label terkunci. Escape, Enter, Tab, sentuh, drag, dan tombol alternatif bekerja.
- Papan tidak meluber halaman pada 320 px; toolbar pemulihan tidak tertutup note atau navigasi bawah.
- Mode pena tidak memicu drag; mode drag tidak menggambar. Undo/redo dan penghapus bekerja pada coretan.
- Crop menghasilkan berkas 1:1 yang dapat dibaca ulang setelah reload dan tidak melebihi 5 MB.
- Tidak ada aset visual, angka, atau post fiktif yang tampak seperti data keluarga nyata.
- `npm run build` berhasil; lakukan klik nyata pada semua tindakan baru dengan akun uji dan catat hasilnya. Jangan jalankan `scripts/test_live_flow.mjs` di produksi tanpa meninjau peringatan penghapusan pada `PRODUCTION_RUNBOOK.md`.

## 10. Deploy frontend dan bukti hasil

**Jangan menganggap backend yang sudah terpasang berarti UI sudah terbit.** Entry produksi Vite adalah `app/index.html` ke `app/src/live.tsx`; route Keluarga ada di sana. Jalankan build dari `E:\darabaru\app` dengan `npm run build`. Periksa diff agar tidak membawa perubahan donor/unrelated dari workspace bersama ke rilis tanpa sengaja. Runbook menyebut proyek Cloudflare Pages produksi bernama `darabaru`, tetapi `app/wrangler.json` saat ini bernama `darabaru-pilot`. **Verifikasi proyek Pages dan domain tujuan yang aktif sebelum perintah deploy**, jangan mengandalkan satu nama dari file lama. Pastikan variabel build publik Supabase sesuai proyek produksi, tanpa memasukkan secret ke bundle.

Setelah deploy, periksa `https://warga.darabaru.online/warga/keluarga` dengan akun keluarga uji, termasuk refresh PWA/service worker. Catat deployment ID, waktu, hash build/version, URL produksi, screenshot ponsel dan desktop, serta hasil matriks uji. Jika tidak bisa menguji dengan akun terhubung, nyatakan batas uji itu secara terbuka dan jangan klaim fitur sudah siap dipakai keluarga.

## 11. Pekerjaan backend tambahan yang mungkin diperlukan

Ini adalah **celah nyata**, bukan instruksi menambah fitur tanpa kebutuhan:

| Kebutuhan UI | Kondisi backend sekarang | Tindakan bila fitur ditampilkan |
|---|---|---|
| Simpan metadata + seluruh elemen note dalam satu klik | Dua RPC terpisah | Tambahkan RPC atomik dengan revisi, atau UI pemulihan simpan parsial yang teruji |
| Pengingat kegiatan otomatis | `reminder_minutes` tersimpan, tidak ada pengiriman | Tambahkan scheduler/notifikasi dan preferensi penerima, baru tampilkan sebagai aktif |
| Anggota yang ikut kegiatan, acara berulang, seharian | Belum ada kolom/relasi | Buat migrasi baru jika UI memerlukannya |
| Feed reaksi dan komentar | Belum ada tabel/RPC | Bangun dan uji akses sebelum tombol aktif |
| Feed foto tanpa teks | `body` wajib | Ubah kontrak lewat migrasi baru atau minta caption |
| Penyiaran langsung antarperangkat | Snapshot RPC saja | Polling aman cukup untuk awal; fitur realtime butuh otorisasi kanal |
| Penghapusan permanen note | Arsip/pulih ada, delete RPC tidak ada | Jangan tampilkan hapus permanen sebelum aturan dan RPC tersedia |
| Arsip/feed dengan banyak halaman dan timestamp sama | Cursor hanya timestamp | Untuk daftar besar, perbaiki cursor komposit waktu + ID lewat migrasi baru |
| Foto anak, pencabutan akses media seketika | Bucket privat, tetapi cache pernah diunduh dapat bertahan | Aturan wali, cache, dan rute media ditinjau sebelum klaim privasi yang lebih kuat |
| Makan Bareng/pemesanan | Hanya katalog berstatus `locked` | Tidak ada transaksi makanan pada rilis ini |

## 12. Definisi selesai

Serahkan hasil hanya ketika:

1. Halaman Keluarga baru benar-benar terlihat di domain warga, atau bila belum dideploy dinyatakan sebagai implementasi lokal dengan alasan jelas.
2. Papan bersama dan kalender dapat dipakai oleh dua anggota keluarga, bukan hanya mockup statis.
3. Setiap fitur yang ditampilkan sebagai aktif mempunyai alur simpan, muat ulang, gagal, dan pemulihan.
4. Fungsi QR, anggota, persetujuan, KMS, dan data rumah lama tetap bekerja sesuai izin.
5. Uji isolasi dua keluarga, ponsel, papan ketik, dan build telah dicatat.
6. Fitur Makan Bareng tetap terkunci dan tidak menyerupai pesanan yang dapat dijalankan.
7. Agent melaporkan file yang diubah, migrasi baru bila ada, status deploy yang benar, deployment ID, bukti uji, dan batas yang masih ada.

Dokumen ini adalah handoff implementasi. Untuk alasan dan visi produk yang lebih lengkap, baca `SPESIFIKASI_RUANG_KELUARGA.md`.
