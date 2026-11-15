# Reverse engineering dasbor donatur

## Sumber dan tingkat kepastian

Referensi pengguna adalah PNG 852 × 1846 piksel, RGB, tanpa metadata aplikasi, font, atau layer sumber. Karena itu nama tool pembuat dan aset foto asli tidak dapat dibuktikan dari file. Susunan visual dapat diukur, tetapi angka, nama, notifikasi, peta, dan aktivitas pada gambar adalah isi mockup, bukan bukti transaksi produksi.

## Mengapa tampilannya terasa lengkap

Gambar menyatukan identitas sponsor, empat metrik, tiga deret informasi berpasangan, dan navigasi tetap dalam satu komposisi. Hero biru menambatkan identitas; kartu putih dan bayangan tipis mengelompokkan tiap keputusan. Grafik garis, donut, dan peta menggunakan tiga bentuk yang berbeda agar target, uang, dan wilayah mudah dibedakan. Rasio lebar panel dalam tiga deret utama mendekati 2:1. Pembacaan bergerak dari identitas → hasil → program/wilayah → aktivitas/aksi.

Pada lebar 852 piksel referensi, perkiraan bloknya:

| Blok | Posisi vertikal | Implementasi |
| --- | --- | --- |
| Header + hero | 0–467 px | Logo asli, profil sponsor nyata, latar biru dengan potongan arsitektur |
| Empat metrik | 488–690 px | Klaim, tebus, titik aktif, survei positif |
| Grafik + anggaran | 713–1039 px | SVG garis kumulatif dan donut dari ledger |
| Program + peta | 1060–1343 px | Creative kampanye dan poligon kecamatan |
| Aktivitas + aksi | 1361–1626 px | Baris laporan aman dan tombol yang bekerja |
| Navigasi | 1672–1846 px | Tujuan halaman yang tersedia |

## Bahan yang digunakan

- Logo `/assets/symbol.png`, font Plus Jakarta Sans, dan beberapa foto arsitektur sudah tersedia di repositori. Foto profil contoh di referensi tidak digunakan sebagai identitas donatur nyata.
- Kontur peta diperoleh dari **Badan Informasi Geospasial**, layanan `Peta Wilayah Administrasi Kecamatan`, layer 3 pada `https://kspservices.big.go.id/satupeta/rest/services/PUBLIK/BATAS_WILAYAH/MapServer/3`. Hanya 13 poligon Kota Tangerang disimpan secara lokal dalam `app/public/assets/kota-tangerang-kecamatan.geojson`, disederhanakan untuk tampilan kecil. Atribusi BIG ditampilkan pada kartu peta.
- Grafik, donut, ikon, kartu, navigasi, dan pola latar dibuat dengan React, SVG, Lucide, dan CSS. Tidak perlu menyalin raster mockup sebagai satu gambar halaman karena elemen harus tetap interaktif dan responsif.

## Logika data

| Elemen | Sumber | Perhitungan |
| --- | --- | --- |
| Konstituen terjangkau | `v_donor_redemption_reports` | Jumlah voucher yang diklaim untuk kampanye terpilih. Ini proksi jangkauan, bukan impresi iklan. |
| Voucher tersalurkan | View yang sama | Status `redeemed`. |
| Pos layanan aktif | View yang sama | Banyaknya nama pos berbeda dengan voucher ditebus. |
| Kepuasan warga | View yang sama | Persentase rating positif dari survei yang sudah masuk; kosong jika belum ada respons. |
| Tren bulanan | Kampanye + view | Target kumulatif dibagi rata sepanjang bulan kampanye; realisasi kumulatif berdasarkan `redeemed_at`. |
| Serapan anggaran | `donor_financial_ledger` | Pengeluaran barang dan biaya supervisi dibagi `total_budget`. |
| Peta | Poligon BIG + titik terdaftar + view | Poligon kecamatan diberi warna lebih kuat jika terdapat klaim di titik pada kecamatan tersebut. |
| Program unggulan | `donor_campaigns` + `donor_ad_creatives` | Kampanye terpilih dan foto kreatifnya jika ada. |
| Aktivitas dan bukti | `v_donor_redemption_reports` | Nama warga tetap disamarkan, petugas hanya `duty_code`, foto memakai URL bertanda tangan. |

Referensi menunjukkan angka pertumbuhan, 92% cakupan, notifikasi, dan warung mitra. Elemen itu tidak disalin sebagai fakta karena tidak ada deret pembanding, cakupan target yang disepakati, sumber notifikasi, atau data warung yang mendukungnya. Portal menampilkan keadaan kosong saat kampanye belum memiliki transaksi.

## Perilaku

Pemilih kampanye memperbarui seluruh panel. Tombol program membuka studio kampanye. Tautan laporan, bukti, profil, dan navigasi bawah menggulir ke bagian yang tersedia. Pengaturan privasi menulis ke `donors_profiles`. Peta menggunakan data wilayah lokal agar tidak bergantung pada server tile pihak ketiga saat membuka dasbor.
