# DaraBaru — Konteks untuk Agent

> **PEMBARUAN PILOT 7 NOVEMBER 2026:** [Kitab Induk Pilot 100 Pengguna v1.1](DARABARU_MASTER_SPECIFICATION_BIBLE.md) kini menjadi rujukan implementasi untuk tiga pihak: dewan/calon dewan, warga, dan DaraBaru. LPM termasuk unsur DaraBaru tetapi berada di luar langkah transaksi aplikasi. Bagian di bawah mencatat riwayat gagasan yang lebih luas dan dapat bertentangan dengan lingkup pilot. Syarat aspirasi sebelum voucher adalah arah penggagas yang belum aktif untuk manfaat nyata sampai penilaian hukum. Lihat [audit kelayakan](DARABARU_PILOT_100_AUDIT.md).

**Diperbarui:** 7 November 2026  
**Status:** Catatan kerja definitif hasil arahan langsung penggagas (Russell). Dokumen ini mengikat bagi seluruh agent yang bekerja pada ekosistem DaraBaru.

> 🚨 **PERHATIAN UNTUK SEMUA AGENT:**  
> Seluruh master data rinci, struktur PostgreSQL DDL, peta file, dan logika bisnis lengkap telah dikonsolidasi menjadi satu dokumen resmi di:  
> 👉 **`E:\darabaru\DARABARU_MASTER_SPECIFICATION_BIBLE.md`**  
> Wajib jadikan file tersebut sebagai **Kiblat Utama (Single Source of Truth)** sebelum mengeksekusi kode atau membuat modul baru!

## ⚠️ BACA INI TERLEBIH DAHULU: PERGESERAN PARADIGMA INTI (7 NOV 2026)

Arahan terbaru penggagas menegaskan rekonstruksi arsitektur DaraBaru menjadi **Multi-Sided Platform / Marketplace Kedaulatan Warga**:

1. **TIDAK ADA PERAN LPM DALAM ALUR TRANSAKSI INTI APLIKASI:**
   * Aplikasi bergerak murni berbasis relasi antar-**Merchant** dan **Consumer (Warga/Penerima Manfaat)**.
   * LPM dikeluarkan dari dependensi kode/logika bisnis transaksi (tidak ada verifikasi kunjungan rumah birokratis atau kliring manual LPM di dalam core loop software). LPM tetap dapat menjadi mitra teritorial eksternal, tetapi bukan simpul penentu di aplikasi.

2. **EKOSISTEM 5 KATEGORI MERCHANT & 1 KONSUMEN:**
   * **Merchant 1: Calon Dewan (Kandidat):** Pihak yang membeli kuota voucher, memasang profil/media program, dan menyerap aspirasi. *Catatan penting: Yang masuk adalah Calon Dewan (kandidat yang lapar panggung & suara), bukan dewan petahana yang sudah mapan.*
   * **Merchant 2: Partai Verified (Holding/Master Tenant):** Entitas induk politik berlisensi yang membawahi caleg-calegnya di dapil terkait untuk mengoordinasikan wilayah tanpa kanibalisasi internal.
   * **Merchant 3: UMKM / Warung Lokal:** Mitra penukaran fisik sembako/barang yang menerima pembayaran/pencairan dana digital atas barang yang diserahkan.
   * **Merchant 4: Kelurahan & Perangkatnya (Posyandu, Puskesmas, dll):** Fasilitator program layanan publik, advokasi gizi/stunting, dan basis data kesehatan keluarga.
   * **Merchant 5: Korporasi / Perusahaan CSR:** Sumber pendanaan non-APBD melalui alokasi dana CSR resmi (kepatuhan audit PP No. 93/2010 untuk tax deduction).
   * **Consumer / Warga:** Penerima manfaat akhir yang menukarkan hak voucher.

3. **SKEMA MASUKAN WARGA ADALAH "KEWAJIBAN" (BUKAN SUKARELA):**
   * Sebelum voucher terbit, warga **WAJIB** menyelesaikan tahapan evaluasi/masukan aspirasi untuk calon dewan (Proof-of-Attention & Civic Toll Gate).
   * Format kewajiban: Evaluasi program calon dewan + input aspirasi masalah lingkungan warga. Ini menjamin calon dewan mendapatkan ribuan data aspirasi nyata berbasis teritorial TPS/RW.

4. **DUAL FULFILLMENT SYSTEM (DELIVERY & PICK-UP):**
   * **Pick-up:** Warga datang menukarkan dynamic QR voucher di Warung UMKM mitra terdekat.
   * **Delivery:** Pengantaran langsung paket sembako ke pintu rumah warga.

5. **ARSITEKTUR DATA & KEAMANAN TERKUNCI (7 NOV 2026):**
   * **Dual-Vault Architecture (Kepatuhan UU PDP & UU ITE):** Database operasional publik sama sekali tidak menyimpan angka NIK asli atau berkas foto KTP mentah. NIK mentah di-hash satu arah (SHA-256) untuk validasi unik. Kredensial sensitif diisolasi di Encrypted Cold Storage terpisah.
   * **Doktrin Praduga Valid & Beban Pembuktian di Kader:** Warga yang mendaftar diasumsikan valid. Jika kader lapangan menolak/mencoret warga saat survei rumah, kader WAJIB menyertakan bukti otentik (foto lokasi/rumah fiktif) dan konfirmasi RT setempat. Tanpa bukti, pembatalan ditolak sistem.
   * **Atribut Teritorial & Kerentanan Baru:** Wajib mencakup RT/RW, Jumlah Tanggungan Keluarga, Flag Hambatan Mobilitas (otomatis dikunci ke opsi Delivery), dan Kontak Alternatif Kerabat.

6. **KORELASI ANTAR-USER & JARINGAN (UPDATE 7 NOV 2026):**
   * **Korelasi Rumah Tangga (Household Clustering):** Sistem memetakan hubungan anggota keluarga yang tinggal di satu atap (berdasarkan koordinat titik rumah, alamat RT/RW, dan hash Kartu Keluarga). Untuk program berskala keluarga (seperti Beras Sembako), berlaku limitasi kuota 1 paket per rumah tangga agar pembagian merata dan anti-dobel klaim. Untuk program individu (layanan Posyandu/pelatihan pemuda), kuota dihitung per individu.
   * **Posisi Kader: Murni Verifikator Lapangan:** Tidak ada relasi hierarki patronase antara kader dengan warga binaan. Kader bertindak murni sebagai petugas verifikator independen untuk pendataan fisik rumah dan validasi penyerahan barang.
   * **Sistem Referral Warga (Kode & Tautan Rujukan):** Setiap warga memiliki kode/tautan referral unik (`share link`). Warga yang berhasil mengajak tetangganya mendaftar dan terverifikasi akan mendapatkan reward bernilai Rupiah, namun pencairan reward **wajib diklaim dalam bentuk Voucher Manfaat/Sembako** (tidak ditarik tunai, menjaga ekosistem tetap legal dan non-PJP).

7. **DESAIN ANTARMUKA SOSIAL "CIVIC INSTAGRAM", SUB-ROLE KADER, & ADMIN PANEL (UPDATE 7 NOV 2026):**
   * **Civic Instagram Feed Calon Dewan:** Antarmuka profil dewan mengadopsi elemen Instagram (Bio, Tautan, Stories 24 jam, Highlights, dan Feed Postingan). Postingan kampanye dapat menyematkan tombol dinamis `[Klaim Voucher]`. Jika kuota habis atau warga sudah mengklaim, tombol otomatis hilang dan postingan menjadi tampilan biasa (*view-only*). Terdapat tab Dinding Testimoni & Rating Publik dari warga yang telah menerima manfaat.
   * **Tiga Sub-Role Kader Verifikator:** Kader terbagi secara fungsional menjadi: (1) *Kader Posyandu* (kesehatan & stunting), (2) *Kader Teritorial* (survei rumah, lansia, RT/RW), dan (3) *Kader Donasi/Logistik* (kurir & serah terima).
   * **Form Factor Mobile-First:** Calon Dewan, Kader, dan Warga mengakses aplikasi melalui layar smartphone. Russell mengendalikan ekosistem melalui Web Admin Panel Pusat (*The DaraBaru Nexus*).

---

## Keputusan dan Arahan Kerja Terpadu

1. **Pengelola awal:** LPM Cipondoh Indah. Untuk dana yang dikelola LPM, **bendahara mengolah keuangan; ketua dan sekretaris ikut bertanggung jawab**. Rincian kewenangan tanda tangan, persetujuan pengeluaran, rekening, dan pemeriksaan belum ditetapkan.
2. **Sumber voucher/manfaat:** sumber daya **nonpemerintah**. DaraBaru dapat meminta dukungan dari dewan dan menerima dukungan dari organisasi. Dana atau sumber daya tersebut dikelola oleh LPM/DaraBaru dan disalurkan kepada warga dalam bentuk manfaat yang berbeda, misalnya kebutuhan pokok atau layanan pemeriksaan kesehatan. Jangan menyebut anggaran pemerintah sebagai sumber voucher dalam model yang sedang dibahas.
3. **Program pemerintah:** informasinya dapat tampil di aplikasi jika sumber dan kewenangannya jelas. Menampilkan informasi program pemerintah berbeda dari menerima atau mengelola dana pemerintah.
4. **Pemilik program:** organisasi atau pihak pemilik program berwenang menyetujui isi dan pelaksanaan programnya. DaraBaru memverifikasi identitas serta kredensial pihak tersebut sebelum memberi akses publikasi.
5. **Voucher:** setiap voucher menunjukkan program, bentuk manfaat, syarat, kuota/ketersediaan, sumber dukungan, pihak yang bertanggung jawab, dan hasil penyaluran. Jika dewan terkait dengan program, foto dan video penjelasannya dapat ditampilkan pada kartu/detail voucher. Warga dapat mengajukan klaim; kelayakan dan penyaluran perlu diverifikasi agar tidak salah sasaran.
6. **Profil publik:** dewan, pejabat, atau calon yang ingin hadir dengan profil terverifikasi di DaraBaru diminta membuat video di platform. Profil memuat identitas dan status, kemampuan, tujuan/rencana, aktivitas bertanggal, bukti, hasil, serta ruang bagi warga untuk memeriksa dan menanggapi klaim. Verifikasi identitas tidak otomatis memverifikasi setiap pernyataan atau hasil kerja.
7. **Konten warga:** warga dapat mengunggah laporan kebutuhan pembangunan seperti jalan rusak serta jenis konten lain. Linimasa yang terbuka bagi warga lain menjadi bagian dari konsep. Moderasi atau persetujuan oleh bot adalah gagasan untuk tahap berikutnya; aturan moderasi dan peninjauan manusia belum dirancang.
8. **Politik dan manfaat:** penggagas menyatakan manfaat **tidak terkait aktivitas politik**. Profil/video dapat mengedukasi warga, tetapi pilihan politik, dukungan, atau keanggotaan partai tidak boleh menjadi syarat layanan. Ada gagasan pertanyaan singkat saat klaim; isi dan kewajibannya masih perlu diputuskan. Usulan kerja saat ini ialah pertanyaan wajib hanya mengenai syarat dan penggunaan manfaat, sementara mempelajari profil calon bersifat sukarela.
9. **Tenant:** Golkar diinginkan penggagas sebagai mitra dan *official tenant*. Identitas DaraBaru dan ruang kerja LPM tetap terpisah. Status resmi, hak admin, penggunaan nama/logo, data, dan aktivasi publik tenant Golkar masih memerlukan mandat/perjanjian yang sah. Jangan menyatakan kerja sama tersebut sudah disahkan.

## Alur produk yang sedang dibentuk

### Dukungan sampai manfaat

1. Pemilik program mengajukan program dan kebutuhan sumber daya; DaraBaru memeriksa identitas, kewenangan, kriteria, kapasitas, dan sumber dukungan.
2. Pemberi dukungan nonpemerintah menyatakan komitmen. LPM mencatat penerimaan dana/barang per program melalui bendahara dan mekanisme persetujuan yang akan ditetapkan ketua serta sekretaris.
3. Voucher diterbitkan hanya sesuai sumber daya yang benar-benar tersedia. Voucher adalah bukti hak atas **manfaat tertentu**, bukan saldo uang yang bebas dipindahkan atau diuangkan.
4. Warga membaca syarat, mengajukan klaim, lalu diperiksa menurut kriteria program. Data identitas diminta sesuai kebutuhan verifikasi; KTP dan informasi kesehatan tidak muncul di linimasa publik.
5. Manfaat disalurkan; penerima dapat mengonfirmasi penerimaan. Sistem menyimpan bukti, status, pengeluaran, sisa sumber daya, dan jalur koreksi/keluhan.
6. Laporan publik menampilkan jumlah dan hasil agregat tanpa membuka data pribadi penerima. Klaim kinerja dewan/organisasi dapat ditautkan ke bukti program yang relevan.

### Laporan dan konten warga

Warga mengunggah kebutuhan atau aspirasi → konten diperiksa sebelum tampil publik → warga lain dapat melihat dan berdiskusi → petugas/pemilik program memberi status, menangani, atau merujuk sesuai kewenangan → hasil dan bukti diperbarui. Bot moderasi adalah rencana, bukan otoritas final yang sudah ditetapkan.

## Batas data dan tata kelola

- Identitas penerima, KTP, kontak, dan informasi kesehatan adalah data privat. Kumpulkan seperlunya untuk tujuan yang jelas; pisahkan dari profil politik dan konten linimasa.
- Akun dapat berhubungan dengan beberapa tenant, tetapi profil, kasus, berkas, peran, dan laporan tenant tetap terpisah. Berbagi data hanya melalui proses yang disetujui dan tercatat.
- Catat asal dana/barang, program yang dibiayai, keputusan kelayakan, persetujuan pengeluaran, penyaluran, bukti penerimaan, dan koreksi. Hindari menganggap foto/video pemberi dukungan sebagai bukti bahwa seluruh manfaat telah tersalurkan.
- Sebelum menerima dana nyata atau meluncurkan voucher, periksa bentuk lembaga dan rekening LPM, kewenangan bendahara/ketua/sekretaris, serta kewajiban hukum yang berlaku untuk pengumpulan uang/barang dan penyaluran manfaat. Jika aplikasi kelak menyimpan saldo uang pengguna atau memproses pembayaran, model itu memerlukan penilaian tersendiri.
- Jangan menghubungkan klaim bantuan dengan tindakan memilih, mendukung calon, menonton materi politik secara wajib, atau menjawab kuis tentang calon tanpa keputusan produk dan penilaian hukum yang jelas.

## Keputusan yang masih terbuka

1. Rekening atas nama lembaga apa yang akan menerima dana, dan apa dasar mandat LPM Cipondoh Indah sebagai pengelola?
2. Siapa yang menyetujui penerimaan, pengeluaran, pembatalan, pengembalian, dan laporan dana; bagaimana pemisahan tugas bendahara, ketua, sekretaris, serta pemeriksa?
3. Apakah dukungan datang sebagai uang, barang, jasa, atau gabungannya; siapa pemilik hukum dana/barang pada tiap tahap?
4. Wilayah pilot, program dan sumber daya pertama yang benar-benar tersedia, kapasitas petugas, serta kriteria penerima manfaat.
5. Kapan KTP diperlukan, bagaimana verifikasinya, dan berapa lama data disimpan; bagaimana data kesehatan ditangani?
6. Aturan unggahan warga, privasi linimasa, moderasi bot, banding, dan penanganan konten keliru.
7. Standar verifikasi profil, video, aktivitas, dan bukti hasil; cara menampilkan konten dari calon secara adil.
8. Perjanjian dan waktu aktivasi tenant Golkar; hubungan DaraBaru dengan sistem Golkar yang sudah ada.

## Instruksi kerja bagi agent

- Gunakan nama **DaraBaru**. Jelaskan setiap kali suatu poin merupakan keputusan penggagas, usulan desain, atau hal yang belum diputuskan.
- Dahulukan alur operasional nyata dan pertanggungjawaban sebelum memilih teknologi atau menulis spesifikasi rinci.
- Saat merevisi PRD, TRD, AFD, DBD, BSD, atau IPD, perbarui keenamnya secara konsisten dan pertahankan batas data antar-tenant.
- Jangan mengklaim program pemerintah, kerja sama Golkar, izin pengumpulan dana, atau kewenangan LPM telah resmi tanpa dokumen pendukung.
- Untuk pertanyaan hukum, pemilu, keuangan, dan data pribadi, periksa sumber resmi terbaru dan nyatakan batas kepastian. Jangan mengubah risiko hukum menjadi kepastian tanpa dasar.

## Dokumen terkait

- [`DARABARU_EMERGENCY_LIFELINE_ARCHITECTURE.md`](DARABARU_EMERGENCY_LIFELINE_ARCHITECTURE.md): spesifikasi teknis komunikasi darurat, dispatch kepolisian/medis (110/112), SOS Lansia 1-klik, dan hybrid LoRaWAN-to-Internet offline mesh bridge.
- [`DARABARU_DISKUSI.md`](DARABARU_DISKUSI.md): ringkasan sesi sebelumnya.
- [`DARABARU_CONCEPT.md`](DARABARU_CONCEPT.md): konsep awal gerakan.
- [`darabaru_blueprint_v0/README.md`](darabaru_blueprint_v0/README.md): indeks enam rancangan v0.2 (PRD, TRD, AFD, DBD, BSD, IPD).
