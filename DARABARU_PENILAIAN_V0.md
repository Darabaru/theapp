# DaraBaru — Rancangan Penilaian v0

> **Arsip rancangan penilaian.** Untuk pilot terbaru tiga pihak dan 100 pengguna, gunakan [Kitab Induk v1.1](DARABARU_MASTER_SPECIFICATION_BIBLE.md). Kewajiban masukan sebelum voucher adalah arahan produk yang belum aktif untuk manfaat nyata sampai penilaian hukum selesai.

**Tanggal:** 7 November 2026 (Update: Penegasan Arahan Penggagas)  
**Status:** Spesifikasi resmi alur penilaian dan interaksi warga-kandidat dewan.

## Prinsip & Keputusan Mengikat Penggagas

1. **Masukan Warga adalah Syarat Wajib (Civic Toll Gate):**  
   Menjawab dan memberikan masukan aspirasi kepada **Calon Dewan** adalah **KEWAJIBAN** (bukan sukarela / tidak dapat dilewati begitu saja). Warga yang ingin mengklaim voucher program wajib menyelesaikan tahapan evaluasi program dan menuliskan aspirasi/kebutuhan lingkungannya. Ini menjadi nilai tukar langsung (*civic currency*) agar calon dewan memperoleh basis data sentimen dan kebutuhan riil warga di tingkat TPS/RW.

2. **Segmentasi Aktor Politik: Calon Dewan (Kandidat):**  
   Aktor yang masuk ke ekosistem DaraBaru adalah **Calon Dewan (Kandidat Caleg)** yang sedang berjuang mengumpulkan dukungan dan membutuhkan verifikasi konstituen yang terukur. Struktur data harus membedakan secara tegas tingkatan kandidat (`DPRD_KOTA`, `DPRD_PROV`, `DPR_RI`) dan status pencalonannya.

3. **Multi-Merchant Governance (Tanpa Ketergantungan LPM):**  
   Penilaian kelayakan dan validasi penukaran terjadi murni di dalam sistem platform antara Merchant Calon Dewan, Merchant UMKM (Warung), Merchant Kelurahan/Posyandu, dan Merchant CSR, tanpa adanya intervensi birokrasi manual dari pengurus LPM.

## Apa yang dinilai

| Pihak | Indikator yang masuk akal | Penggunaan hasil |
|---|---|---|
| Warga | Kelayakan **per program**: domisili, usia/kondisi yang disyaratkan, kebutuhan yang diverifikasi melalui kunjungan rumah, apakah manfaat serupa sudah diterima, dan perubahan keadaan yang dilaporkan. | Keputusan klaim oleh petugas dengan alasan dan jalur koreksi. Tidak ada satu rating warga lintas program yang menentukan akses bantuan. |
| Merchant | Ketepatan stok dan serah terima, waktu pelayanan, selisih tagihan, keluhan yang terbukti, penyelesaian masalah. | Pembinaan, audit, atau keputusan kemitraan. |
| Dewan/pemberi dukungan | Komitmen sumber daya yang benar-benar dipenuhi, ketepatan informasi program, keterlacakan dana/barang, respons terhadap pertanyaan, bukti hasil. | Laporan akuntabilitas publik sesuai sumber yang dapat diverifikasi. |
| Organisasi pemilik program | Kejelasan syarat, realisasi kuota, kualitas layanan, penyelesaian keluhan, ketepatan laporan. | Perbaikan program dan keputusan kerja sama. |
| DaraBaru/LPM | Waktu proses, ketepatan penyaluran, selisih stok dan uang, keluhan selesai, koreksi keputusan, kepuasan warga. | Pengawasan internal dan laporan publik agregat. |

## Pemilihan penerima saat kuota terbatas

1. Periksa syarat program dan ketersediaan sumber daya.
2. Petugas LPM melakukan kunjungan rumah untuk memverifikasi kebutuhan. Catat data seperlunya dan alasan keputusan; jangan tampilkan kondisi rumah atau status ekonomi di linimasa.
3. Prioritaskan berdasarkan kriteria kebutuhan yang diumumkan sebelum pendaftaran, misalnya lansia yang kesulitan memperoleh kebutuhan pokok, kondisi ekonomi, dan hambatan mobilitas. Bobot serta bukti tiap kriteria harus diputuskan pemilik program/LPM sebelum pilot.
4. Jika kebutuhan setara dan kuota kurang, gunakan aturan urutan atau undian yang diumumkan sejak awal. Sediakan daftar tunggu dan proses keberatan.
5. Hasil kuis, waktu menonton video, dukungan politik, afiliasi, dan perilaku membuka profil tidak masuk perhitungan.

## Dua ukuran yang jangan dicampur

- **Kepuasan penerima:** warga menilai apakah barang/layanan sesuai, cara penyerahan baik, dan masalah ditangani. Warga dapat memberi tanggapan tanpa mempublikasikan identitasnya.
- **Masukan tentang tokoh/program:** penilaian sukarela atas kejelasan rencana dan hasil, saran tertulis, serta hal yang perlu diperbaiki. Angka ini menjelaskan persepsi responden, bukan pilihan politik seluruh warga. Jangan simpulkan “malas” dari tombol lewati.

### Usulan formulir singkat

1. “Seberapa jelas penjelasan program dari [nama pihak]?” — skala sederhana, dengan opsi “Belum cukup tahu untuk menilai”.
2. “Apa saran Anda untuk [nama pihak]?” — teks bebas opsional.
3. Setelah manfaat diterima, pertanyaan terpisah: “Apakah manfaat yang Anda terima sesuai dengan yang dijanjikan?” — Ya / Tidak / Belum diterima, dengan ruang penjelasan.

Pertanyaan pertama dan kedua dapat muncul dari halaman profil/program. Pertanyaan ketiga muncul setelah penyaluran; jawaban “Tidak” atau “Belum diterima” masuk ke alur pemeriksaan layanan, bukan langsung dianggap bukti kesalahan pihak tertentu. Moderasi diperlukan sebelum saran ditampilkan publik.

## Catatan untuk implementasi

Pisahkan tabel/layanan `eligibility_decisions`, `fulfillment_feedback`, dan `program_feedback`. API keputusan klaim tidak membaca `program_feedback`. Dashboard pihak pemberi dukungan hanya memperoleh ringkasan agregat atau masukan yang telah disetujui untuk dibagikan; identitas penerima tetap tertutup. Setiap keputusan kelayakan menyimpan aturan versi berapa, bukti minimum, petugas, waktu, alasan, dan hasil banding.

## Risiko yang perlu ditinjau sebelum pilot nyata

Mengurangi peluang voucher karena warga melewati pertanyaan tentang tokoh membuat pertanyaan itu menjadi syarat bantuan secara tidak langsung. [UU Pemilu Pasal 286](https://peraturan.bpk.go.id/Download/26739/UU_Nomor_7_Tahun_2017_-_Batang_Tubuh_-_Hal._151-317.pdf) melarang pemberian materi untuk memengaruhi pemilih. [UU Pelindungan Data Pribadi Pasal 34](https://peraturan.bpk.go.id/Home/Download/224884/UU%20Nomor%2027%20Tahun%202022.pdf) menempatkan evaluasi/penskoran sistematis dan keputusan otomatis berdampak signifikan sebagai pemrosesan berisiko tinggi yang perlu penilaian dampak. Penilaian hukum akhirnya bergantung pada fakta penyelenggaraan dan harus dilakukan sebelum program nyata.
