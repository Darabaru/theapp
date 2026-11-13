# AFD — App Flow Documentation

**Versi:** 0.3, 8 November 2026  
**Cakupan Alur:** Pendaftaran Peserta & Kebutuhan Warga, FormEngine Kader & Stasiun Cetak Mandiri, Validasi Pimpinan Kelurahan, Penyerapan Aspirasi Pokir Dewan, dan Dispatch Darurat SOS Lansia / LoRa Mesh.

---

## 1. Peta Alur Arsitektur Keseluruhan (Master Operational Flow)

```mermaid
flowchart TD
  subgraph Level_Warga_Dan_Kader["1. Lapangan & Akar Rumput (Blok D Cipondoh Indah)"]
    K[Kader: Posyandu, TPK, SPM, PSM] -->|Kunjungan Door-to-Door| KD[Input Instrumen Survei di Mobile PWA]
    KD -->|Koneksi Internet Lambat / Butuh Kertas| PS[Kader Mampir ke DaraBaru Print Station Hub]
    PS -->|Print Otomatis Watermark 'DARABARU' & Footer Gratis| PF[Formulir Kertas Fisik Terstandar]
  end

  subgraph Level_Kelurahan["2. Pimpinan Kelurahan (Kasie Kemas & Sekkel)"]
    PF -->|Kader Menyerahkan Berkas Fisik| KM[Kasie Kemas & Sekkel Kelurahan]
    KM -->|Review Dashboard Kelurahan DaraBaru| VR{Validasi & Approval}
    VR -->|Disetujui| AGG[Auto-Rekapitulasi Master Excel & Stempel Digital Kelurahan]
    VR -->|Perlu Revisi| KD
  end

  subgraph Level_Aspirasi_Dewan["3. Dewan Hub (DPR RI / DPRD Banten / DPRD Kota)"]
    AGG -->|Data Kemiskinan, SPM & RTLH Terverifikasi| DW[Calon Anggota Dewan / Fraksi]
    DW -->|Injeksi Anggaran Pokir / CSR| EV[Generate Closed-Loop E-Voucher Sembako / RTLH]
    EV -->|Distribusi Kupon Terkunci| W[Warga / Konstituen Terdaftar]
    W -->|Tukarkan Voucher Tanpa Calo| WR[Warung Kelontong Mitra RW]
    WR -->|Konfirmasi Penebusan & Pencairan Saldo| LPJ[LPJ Otomatis Terbit Ber-Watermark DaraBaru]
  end

  subgraph Level_Komunikasi_Darurat["4. Resiliensi Darurat (Community Lifeline)"]
    W -->|Situasi Krisis / Sakit Parah| SOS[Tekan Tombol SOS Lansia 1-Klik]
    SOS -->|Jalur Normal| DISP[Dispatch GPS ke WA RT/RW, Puskesmas, Bhabinkamtibmas]
    SOS -->|Jalur Grid-Down / Listrik Padam| LORA[Pancaran Sinyal LoRa 915 MHz ke Gateway Mandiri Hub]
  end
```

---

## 2. Alur Kerja Kader Lapangan & Stasiun Cetak Mandiri (Kader FormEngine)

1. **Pendataan Lapangan (Door-to-Door):**
   - Kader (Posyandu ILP, TPK Stunting, SPM Pendidikan, PSM Bansos, Jumantik, Dasawisma) mendatangi rumah warga sasaran.
   - Mengisi kuesioner via aplikasi mobile DaraBaru (PWA) atau mencatat draft offline bila kuota internet habis.
2. **Pemanfaatan Stasiun Cetak DaraBaru Hub (Blok D Cipondoh Indah):**
   - Kader mampir ke DaraBaru Hub (disediakan printer dan kertas gratis, menghemat beban operasional pribadi kader).
   - Kader memilih instrumen yang perlu dicetak (12 template resmi Kemensos, Kemenkes, BKKBN, dan Pemkot Tangerang).
   - FormEngine secara otomatis menginjeksi **Watermark diagonal "DARABARU"** (translucent grey `#CBD5E1`) dan **Running Footer** di pojok kiri bawah:  
     `Diolah oleh DaraBaru | Platform Ekosistem Warga & Kader Digital • FormEngine Kelurahan Cipondoh Indah`.
   - Dokumen fisik keluar rapi dengan kop resmi Kelurahan Cipondoh Indah, siap ditandatangani basah oleh RT/RW.

**Status Form Kader:** `DRAFT_SURVEI ➔ MENUNGGU_VERIFIKASI_RT_RW ➔ DICETAK_DI_HUB ➔ DISERAHKAN_KE_KELURAHAN ➔ TERVALIDASI_KASIE_KEMAS`.

---

## 3. Alur Validasi Pimpinan Kelurahan (Kasie Kemas, Sekkel, & Lurah)

1. **Penerimaan Laporan Berjenjang:**
   - Kasie Kemas menerima berkas fisik bertanda *"Diolah oleh DaraBaru"* dari kader lingkungan.
2. **Review Terminal Eksekutif DaraBaru:**
   - Kasie Kemas membuka terminal dashboard kelurahan DaraBaru di PC kelurahan.
   - Sistem menampilkan rangkuman analitik instan:
     - Total keluarga layak bansos (DTKS).
     - Jumlah balita kurus/berisiko stunting (TPK BKKBN).
     - Daftar anak putus sekolah / SPM Pendidikan (6 SPM Tangerang).
     - Peta sanitasi & drainase rusak (5 Pilar STBM).
3. **Persetujuan & Ekspor Berkas Instan:**
   - Kasie Kemas mencocokkan data fisik dan digital dengan satu klik centang validasi.
   - Sistem mengekspor:
     - **Buku Rekapitulasi Master Kader (Excel):** Berisi 4 sheet terformat rapi dengan rumus total `=SUM()` otomatis.
     - **Paket Berkas Laporan Bulanan (PDF):** Siap dicetak untuk ditandatangani Lurah dan dikirim ke Kantor Kecamatan Cipondoh / Dinas Sosial.

---

## 4. Alur Penyerapan Pokir & Aspirasi Calon Anggota Dewan (DPR RI, DPRD Prov, DPRD Kota)

1. **Akses Dashboard Dewan Berbasis Dapil:**
   - Calon Anggota DPR RI (Dapil Banten III), DPRD Banten (Dapil Kota Tangerang), dan DPRD Kota Tangerang (Dapil Cipondoh-Pinang) login ke portal legislatif DaraBaru.
   - Dewan hanya melihat data warga dalam batas dapilnya yang telah tervalidasi oleh Kasie Kemas.
2. **Injeksi Program Aspirasi:**
   - Dewan menginput kuota program:
     - **DPR RI:** Sembako Pangan Beras & Minyak (2.000 KK prasejahtera).
     - **DPRD Provinsi Banten:** Penebusan ijazah tertahan SMA/SMK swasta (150 siswa).
     - **DPRD Kota Tangerang:** Bedah Rumah RTLH (10 unit @ Rp 25 Juta) dan perbaikan uditch drainase.
3. **Penerbitan Kupon Tertutup (Closed-Loop E-Voucher):**
   - Sistem menerbitkan e-voucher ber-QR Code ke smartphone warga penerima (atau voucher cetak bertanda air DaraBaru untuk lansia).
   - Warga mencairkan voucher di warung-warung kelontong RW yang ditunjuk sebagai mitra resmi.
4. **Penguncian Atribusi Konstituen (*Locked Cohort*):**
   - Setiap transaksi mengunci relasi NIK warga dengan nama dewan pengusul.
   - Notifikasi SMS/WhatsApp otomatis berbunyi: *"Terima kasih, paket sembako ini disalurkan melalui Program Aspirasi [Nama Dewan], Fraksi Golkar"*.
   - Laporan Pertanggungjawaban (LPJ) PDF resmi ter-generate otomatis lengkap dengan foto bukti serah terima untuk audit BPK/Inspektorat.

---

## 5. Alur Kebutuhan Warga & Aspirasi Komunitas

1. **Pengiriman Permohonan:**
   - Warga mengirim permohonan via web/WhatsApp (kategori: `barang`, `jasa`, `perbaikan_lingkungan`, `aspirasi`).
   - Sistem menerbitkan `ticket_ref` acak (contoh `TKT-7821`) dan kode pelacakan pribadi.
2. **Triase & Tindak Lanjut LPM:**
   - Pengurus LPM mengevaluasi urgensi: jika dapat diselesaikan swadaya warga, dijadwalkan kerja bakti pemuda; jika butuh anggaran besar, dinaikkan ke daftar tunggu Pokir Dewan Kota.
   - Warga dapat memantau status penyelesaian tanpa data pribadinya terpapar ke publik.

---

## 6. Alur Komunikasi Darurat SOS Lansia & Jaringan Mesh LoRa

1. **Pemicu Darurat:**
   - Lansia atau keluarga menekan tombol merah *"SOS Lansia"* (tahan 2 detik) di aplikasi ponsel warga.
2. **Penanganan Multi-Kanal:**
   - **Kondisi Normal (Internet 4G Aktif):** Sistem mengirim broadcast darurat koordinat GPS, NIK, dan riwayat komorbid ke WhatsApp Ketua RT, Babinsa, Bhabinkamtibmas, dan ambulans Tangerang Siaga 112.
   - **Kondisi Bencana / Blackout (Listrik & BTS Mati):** Modul BLE pada smartphone meneruskan paket darurat ke simpul radio LoRa 915 MHz di DaraBaru Hub yang ditenagai panel surya mandiri, lalu direlay ke posko induk di luar zona padam.
