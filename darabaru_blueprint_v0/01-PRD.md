# PRD — Product Requirements Documentation

**Produk:** DaraBaru  
**Versi:** 0.3, 8 November 2026  
**Pemilik Keputusan Produk:** Russell (Sekretaris Pimpinan Kelurahan Golkar Cipondoh Indah / IT & Management Consultant) bersama Lembaga Pemberdayaan Masyarakat (LPM) Kelurahan Cipondoh Indah sebagai Community Anchor; official tenants beroperasi dalam partisi multi-tenant independen.

---

## 1. Tujuan Produk

DaraBaru adalah platform ekosistem sosial, kemasyarakatan, dan elektoral berbasis komunitas hiperlokal. Sistem ini dirancang untuk:
1. **Mengorganisir Kader Lapangan (Kader FormEngine & Print Station):** Memberdayakan kader Posyandu ILP, TPK Stunting, SPM Pendidikan, PSM Bansos, Jumantik, Dasawisma PKK, dan Linmas dengan alat kerja digital presisi serta fasilitas cetak fisik gratis di DaraBaru Hub (menghemat biaya operasional kader dan mempercepat laporan berjenjang ke Kasi Kemas & Sekkel Kelurahan).
2. **Menjembatani Aspirasi Dewan ke Tingkat Rukun Warga (Dewan Pokir Hub):** Menyediakan pipa data terverifikasi bagi Calon Anggota Legislatif (DPR RI, DPRD Provinsi Banten, DPRD Kota Tangerang) untuk menyalurkan pokok-pokok pikiran (Pokir) dan CSR ke keluarga prasejahtera melalui mekanisme kupon/voucher tertutup (*closed-loop e-voucher*) yang teratribusi eksklusif.
3. **Mengaktifkan Kedaulatan Warga (Consumer & Lifeline Node):** Memudahkan warga mengakses program pelatihan pemuda, bansos, rujukan kesehatan darurat (SOS Lansia & Tanggap Bencana), dan komunikasi grid-down bertenaga surya via LoRa Mesh.
4. **Perlindungan Aset & Branding Lembaga:** Setiap dokumen formal yang dicetak maupun diekspor wajib menyandang watermark dan footer resmi *"Diolah oleh DaraBaru"* sebagai bukti otoritas dan penetrasi brand.

---

## 2. Pengguna dan Pekerjaan Mereka (User Personas)

| Pengguna | Pekerjaan Utama | Akses Minimum |
|---|---|---|
| **Warga / Consumer** | Mengakses voucher bansos/sembako, pelatihan pemuda, pengaduan lingkungan, dan tombol SOS darurat | Data diri & keluarga |
| **Kader Lapangan (Kader Posyandu, TPK, SPM, PSM, Dasawisma)** | Pendataan door-to-door, verifikasi bansos, ukur stunting, input survei, dan cetak form gratis di Hub | Form unit kerja & warga binaan |
| **Pimpinan Kelurahan (Kasi Kemas, Sekkel, Lurah)** | Menerima rekapitulasi kader, validasi lapangan, persetujuan fisik/digital, ekspor rekap ke Kecamatan/Pemkot | Dashboard agregat kelurahan |
| **Calon Anggota Dewan (DPR RI, DPRD Prov, DPRD Kota)** | Mengalokasikan dana aspirasi/pokir, memantau sebaran heatmap penerima manfaat, evaluasi serapan | Cohort penerima teratribusi |
| **Koordinator LPM & Pengurus RW/RT** | Menyetujui program fisik (drainase/paving/RTLH), mengawal swakelola, penanganan tiket warga | Wilayah rukun warga |
| **Pemuda / Anggota Komunitas** | Mendaftar cohort vokasi/keterampilan digital, magang proyek perbaikan lingkungan, mentoring | Ruang belajar & tugas |
| **Admin Tenant (e.g. Golkar / Mitra)** | Mengelola petugas lapangan, program partai, data saksi, dan agenda konstituen | Tenant sendiri (terisolasi) |
| **Operator Platform DaraBaru** | Menjaga infrastruktur cloud, gateway LoRa, stasiun print, dan integritas watermark | Metadata operasional |

---

## 3. Hasil yang Diharapkan (Product Outcomes)

1. **Efisiensi Kader 100% Bebas Biaya Kertas:** Kader dapat mengisi instrumen di HP atau datang ke DaraBaru Hub untuk mencetak formulir resmi secara gratis dengan template standar yang sudah diparafrase dan divalidasi.
2. **Kasi Kemas Kelurahan Memiliki Dashboard Real-Time:** Kelurahan tidak lagi menerima tumpukan kertas tercecer, melainkan rekapitulasi digital yang langsung terakumulasi ke buku induk master Excel dan PDF siap tanda tangan.
3. **Penyaluran Pokir Dewan Tepat Sasaran & Anti-Bocor:** Anggota DPR RI dan DPRD menyalurkan miliaran dana aspirasi dengan data akurat berbasis NIK dan koordinat GPS, mengunci loyalitas konstituen (*locked cohort*).
4. **Branding Permanen:** Setiap lembar kertas yang beredar di meja RT, RW, Kelurahan, hingga Kecamatan memiliki watermark "DARABARU" dan footer "Diolah oleh DaraBaru", menegaskan posisi DaraBaru sebagai tulang punggung tata kelola warga.

---

## 4. Lingkup MVP & Modul Utama

### P0 — Modul Inti & Fondasi Operasional

1. **Kader FormEngine Terpadu (12 Instrumen Resmi):**
   - **Standar Nasional:** Posyandu Siklus Hidup ILP (Kemenkes), Verifikasi Bansos DTKS (Kemensos), Pendampingan TPK Stunting (BKKBN), Catatan Keluarga Dasawisma (TP-PKK), Kartu PJB Jumantik, Jurnal Poskamling Linmas (Kemendagri).
   - **Kota Tangerang:** 6 SPM Pendidikan, Monitoring 5 Pilar STBM (Sanitasi Total Berbasis Masyarakat), Verifikasi Bedah Rumah RTLH (Dinas Perkim).
   - **DKI Jakarta:** Instrumen Carik Jakarta Dasawisma, Verval KJP Plus & KJMU.
2. **DaraBaru Print Station & Watermark Engine:**
   - Server antrean cetak lokal di DaraBaru Hub (Blok D Cipondoh Indah) dilengkapi suplai kertas dan printer tanpa biaya bagi kader.
   - Injector Watermark Otomatis: Watermark teks diagonal 68pt `"DARABARU"` (opacity 18%) di tengah halaman dan running footer:  
     `Diolah oleh DaraBaru | Platform Ekosistem Warga & Kader Digital • FormEngine Kelurahan Cipondoh Indah`.
3. **Modul Calon Dewan (3 Tingkat Legislatif):**
   - **DPR RI (Senayan - Dapil Banten III):** Pipa Pokir pusat, sembako pangan nasional, dan CSR BUMN; penguncian target 30.000–60.000 NIK per kecamatan.
   - **DPRD Provinsi Banten (Dapil Banten IV Kota Tangerang):** Pipa Pokir APBD Provinsi untuk beasiswa SMA/SMK swasta, penebusan ijazah tertahan, dan rujukan kesehatan lintas batas.
   - **DPRD Kota Tangerang (Dapil 3 Cipondoh-Pinang):** Pipa Pokir APBD Kota untuk Bedah Rumah RTLH (Rp 25 Juta/unit), pavingisasi drainase jalan gang, dan jamban komunal.
4. **Master Database & Multi-Tenant Partition:**
   - Isolasi data penuh antara tenant LPM Cipondoh Indah (non-partisan/komunitas) dan tenant Golkar/Calon Dewan (elektoral).
   - Skema atribusi `sponsor_dewan_id` untuk setiap transaksi bantuan warga.
5. **Kanal Pengaduan & Bantuan Warga:**
   - Tiket acak transparan (`TKT-XXXX`), pembaruan status real-time via WhatsApp bot dan dashboard web.

### P1 — Pasca Pilot Blok D Stabil

1. **Modul Ketahanan Sipil & Komunikasi Darurat (Community Lifeline):**
   - Tombol Darurat "SOS Lansia" 1-Klik dengan dispatch GPS ke RT/RW, Babinsa, dan Bhabinkamtibmas.
   - Integrasi nomor tunggal darurat Tangerang Siaga 112 dan Polsek Cipondoh.
   - Arsitektur Jaringan Grid-Down LoRa Mesh 915 MHz bertenaga solar cell di DaraBaru Hub untuk chat darurat saat pemadaman listrik/BTS padam.
2. **Pipa Sinkronisasi Ekspor Otomatis:**
   - Modul ekspor satu klik format SIPD Kemendagri, SIKS-NG Kemensos, dan ASIK Kemenkes.

---

## 5. Aturan Produk (Product Rules)

| ID | Aturan yang Harus Teruji |
|---|---|
| **PR-01** | Setiap form yang dicetak dari sistem DaraBaru WAJIB menyertakan watermark "DARABARU" di tengah dan footer "Diolah oleh DaraBaru" di pojok kiri bawah. Tidak ada opsi cetak polos tanpa branding bagi tenant gratis. |
| **PR-02** | Stasiun cetak DaraBaru Hub beroperasi dengan kuota gratis untuk kader yang terdaftar dan terverifikasi oleh Kelurahan / LPM Cipondoh Indah. |
| **PR-03** | Data kemiskinan dan usulan bansos yang diinput kader berstatus `DRAF_LAPANGAN` sebelum ditandatangani/divalidasi oleh Kasi Kemas Kelurahan Cipondoh Indah. |
| **PR-04** | Calon Anggota Dewan hanya dapat melihat data NIK dan keluarga yang berada dalam batas Dapil legislatifnya dan telah terikat program Pokir/CSR miliknya (*locked cohort*). |
| **PR-05** | Bantuan Pokir Dewan tidak diserahkan dalam bentuk uang tunai langsung ke tangan timses, melainkan dikunci dalam bentuk voucher sembako digital yang hanya dapat ditukar di warung mitra RW setempat. |
| **PR-06** | Pemisahan tenant ketat: Warga tidak diwajibkan memiliki kartu anggota partai untuk menerima layanan dasar lingkungan; tenant dewan hanya menerima data warga yang menyetujui program bantuan aspirasi. |
| **PR-07** | Nomor tiket permohonan warga bersifat pseudonim di kanal publik untuk melindungi privasi keluarga prasejahtera. |
| **PR-08** | Semua perubahan data penerima bansos, status stunting, dan pengeluaran anggaran Pokir memiliki jejak audit (*immutable audit log*). |

---

## 6. Indikator Keberhasilan Pilot (KPI Blok D Cipondoh Indah)

1. **Adopsi Kader:** 100% kader aktif Blok D (1 Kader Posyandu, 1 TPK, 6 SPM, 1 PSM) memanfaatkan DaraBaru FormEngine dan Print Station untuk laporan bulanan.
2. **Efisiensi Waktu Pelaporan:** Penurunan waktu rekapitulasi data kelurahan dari 7 hari kerja menjadi < 2 jam menggunakan ekspor master Excel otomatis.
3. **Penyerapan Pokir Aspirasi:** Minimal 1 program Pokir Dewan (misal Bedah Rumah RTLH atau Beasiswa SPM) berhasil dieksekusi berbasis 100% data terverifikasi DaraBaru.
4. **Kepuasan Warga:** > 80% penerima manfaat bansos sembako merasa proses penebusan di warung kelontong RW transparan dan tanpa potongan calo.
