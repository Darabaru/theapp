import os

base_finance = r"E:\darabaru\Master_tabel_darabaru\10_finansial_corporate_engine"

# -----------------------------------------------------------------------------
# 9. TAKSONOMI KATEGORI DONASI DAN CSR
# -----------------------------------------------------------------------------
f9_content = """# 📦 TAKSONOMI KATEGORI DONASI & CSR: PUSAT DATA DARABARU
### *Klasifikasi Standar, Valuasi Wajar, & Alur Distribusi 6 Kategori Hibah (Tunai & Natura)*

Di ekosistem DaraBaru, donasi dan CSR tidak hanya berupa beras atau uang tunai. Agar sistem dapat memproses segala bentuk bantuan perusahaan dan dewan secara otomatis, ditetapkan **6 Kategori Resmi Donasi & CSR**:

---

## 1. MATRIKS 6 KATEGORI DONASI & CSR

| Kode Kategori | Nama Kategori | Contoh Barang / Bentuk Hibah | Sumber Potensial | Jalur Penerimaan & Distribusi |
|:---:|---|---|---|---|
| **CAT-01** | **Bahan Pokok & Pangan (Consumables)** | Beras, minyak goreng, telur, gula, biskuit balita, MP-ASI, susu lansia. | Pokir Dewan, Bulog, Indofood, Alfamart/Indomaret CSR. | Masuk ke gudang logistik warung RW ➔ Ditebus dengan kupon DAUN oleh warga. |
| **CAT-02** | **Mobilitas & Kendaraan Listrik (Fleet)** | Sepeda listrik, motor listrik (GESITS/Alva), motor bensin (Yamaha/Honda), gerobak motor sampah. | ATPM Kendaraan (Yamaha, Astra Honda), PLN Peduli (EV CSR), Dinas Lingkungan Hidup. | Diberi hak pakai operasional untuk Kader Posyandu/Kurir sembako lansia difabel. |
| **CAT-03** | **Teknologi & Media Kreatif (Hardware)** | Kamera mirrorless, drone liputan, laptop posyandu, printer thermal Hub, mic podcast. | Telkom, Kominfo, BUMN IT, CSR Perbankan (BCA, Mandiri). | Inventaris tetap DaraBaru Hub untuk liputan warga, podcast politik, & stasiun cetak. |
| **CAT-04** | **Material Konstruksi & RTLH (Infrastructure)** | Semen, pasir, bata ringan (hebel), baja ringan, cat tembok, uditch beton saluran air. | Semen Indonesia, Krakatau Steel, Pokir Perkim/PUPR Kota Tangerang. | Didistribusikan langsung ke 10 titik bedah rumah RTLH & normalisasi got RW 06. |
| **CAT-05** | **Alat Medis & Sanitasi (Healthcare)** | Timbangan bayi digital, tensimeter, stadiometer, jamban komunal, biotank septik. | Kemenkes, BKKBN, Kalbe Farma, Kimia Farma CSR. | Ditempatkan di Posyandu RW 06 & rumah warga yang gagal pilar 1 STBM. |
| **CAT-06** | **Pendidikan & Modal Usaha (Human Capital)** | Bantuan ijazah tertahan, beasiswa SMK, gerobak UMKM, mesin jahit, etalase warung. | Pokir Komisi V DPRD Banten, Baznas, PNM Mekaar, CSR BSI. | Diserahkan seremonial kepada siswa miskin dan pemilik warung kelontong mitra. |

---

## 2. ATURAN INPUT METADATA DI SISTEM PUSAT DARABARU

Setiap kali ada donasi masuk, Admin DaraBaru menginput ke tabel `csr_donation_intake`:
1. `donor_entity_name`: Nama penyumbang (misal: PT Yamaha Indonesia Motor Mfg / Fraksi Golkar DPR RI).
2. `donation_category`: Pilihan `CAT-01` s/d `CAT-06`.
3. `in_kind_spec`: Spesifikasi detail (misal: "Yamaha Gear 125cc Merah No Rangka ...").
4. `fair_market_value_idr`: Nilai taksiran pasar wajar (berdasarkan faktur resmi).
5. `daun_equivalent_pool`: Konversi ke kuota token DAUN ($1\\text{ DAUN} = \\text{Rp } 1.000$).
6. `custody_allocation`: Penunjukan penerima hak pakai (misal: Kader SPM RW 06 / Gudang Warung RW).
"""

with open(os.path.join(base_finance, "09_TAKSONOMI_KATEGORI_DONASI_DAN_CSR.md"), "w", encoding="utf-8") as f:
    f.write(f9_content)

# -----------------------------------------------------------------------------
# 10. PERSEPSI NILAI DAUN & PSIKOLOGI PRICING
# -----------------------------------------------------------------------------
f10_content = """# 🧠 PERSEPSI NILAI DAUN & PSIKOLOGI PRICING: TRIK RP 78.000 MENJADI RP 100.000+
### *Rekayasa Nilai Persepsi (Perceived Value), Anchoring Retail, & Kepuasan Warga Mutlak*

**Pertanyaan Kritis Russell:**
*"Kalau belanja riilnya itu Rp 78.000, bagaimana barang Rp 78.000 itu terlihat dan dirasakan seperti Rp 100.000 (atau 100 DAUN) bahkan lebih di mata warga penerima manfaat?"*

---

## 1. PSIKOLOGI HARGA "RETAIL ANCHORING" (HARGA PASAR VS HARGA MODAL)

Rahasia utama dari persepsi nilai adalah **Perbedaan Harga Kulakan Grosir Pabrik vs Harga Eceran Toko Modern (Indomaret/Alfamart)**.

Ketika DaraBaru berbelanja borongan (bulk purchasing) senilai **Rp 78.000**, kita mendapatkan harga distributor tangan pertama. Tetapi jika warga membeli barang yang sama satu per satu di minimarket, harganya jauh lebih mahal!

### Perbandingan Komparasi Riil di Lapangan:

| Item Komoditas | Spesifikasi | Harga Kulakan Distributor DaraBaru | Harga Eceran Minimarket / Pasar |
|---|---|:---:|:---:|
| Beras Premium Setra Ramos | 5 Kilogram | Rp 52.000 | Rp 74.500 |
| Minyak Goreng Kemasan Pouch | 2 Liter | Rp 26.000 | Rp 36.500 |
| **TOTAL HARGA** | — | **Rp 78.000** | **Rp 111.000** |

---

## 2. DESAIN TAMPILAN APLIKASI (THE VALUE ILLUSION ENGINE)

Di aplikasi smartphone warga, kita tidak pernah menampilkan angka Rp 78.000! Antarmuka menampilkan teknik **Strike-Through Price (Harga Coret Retail)**:

```
+───────────────────────────────────────────────────────────+
| [FOTO PAKET BERAS 5KG + MINYAK 2L BERLABEL LPM DARABARU]  |
|                                                           |
| PAKET SEMBAKO KETAHANAN PANGAN WARGA RW 06               |
| Program Kemitraan Aspirasi Dewan / Fraksi Golkar          |
|                                                           |
| Nilai Paket Retail :  Rp 115.000  (DICORET MERAH)         |
| Harga Kuota Daun   :  100 DAUN 🍃 (Setara Rp 100.000)     |
| Subsidi Aspirasi   : -100 DAUN 🍃 (DITANGGUNG SPONSOR)    |
| ───────────────────────────────────────────────────────── |
| ANDA BAYAR         :  0 DAUN (GRATIS PENUH)               |
|                                                           |
| [ TOMBOL: KLAIM VOUCHER DI WARUNG RW 06 SEKARANG ]        |
+───────────────────────────────────────────────────────────+
```

### Mengapa Semua Pihak Sangat Puas?
1. **Warga Merasa Mendapat Rp 115.000:** Warga menghitung barang di dalam karung: beras 5kg dan minyak 2L. Di warung biasa harganya Rp 115.000. Warga merasa mendapatkan rezeki berlimpah secara gratis.
2. **Dewan Merasa Pagu Rp 100.000 Terserap Sempurna:** Dewan melihat LPJ resmi: *"1 Paket Sembako Standar HET = Rp 100.000 (termasuk verifikasi NIK dan manajemen penyaluran)."* Dewan bangga karena laporannya rapi dan warganya senang.
3. **Kas Sistem Menyimpan Spread Rp 22.000:** Uang Rp 100.000 dari dewan dibelanjakan fisik Rp 78.000, sisanya otomatis dibagi rapi oleh algoritma: **Rp 10.000 DaraBaru Pusat, Rp 7.000 Kas LPM, dan Rp 5.000 Honor Kader.**
"""

with open(os.path.join(base_finance, "10_PERSEPSI_NILAI_DAUN_DAN_PSIKOLOGI_PRICING.md"), "w", encoding="utf-8") as f:
    f.write(f10_content)

# -----------------------------------------------------------------------------
# 11. ALUR PEMBUKUAN AKUNTANSI END-TO-END
# -----------------------------------------------------------------------------
f11_content = """# 📊 ALUR PEMBUKUAN AKUNTANSI END-TO-END: DANA CSR & PEMBAYARAN ANTAR-ENTITAS
### *Standar Jurnal Akuntansi ISAK 35, Mekanisme SPK Pengadaan, & Pembayaran Jasa Legal ke PT*

Agar pengelolaan uang antara LPM/Yayasan dengan PT Komersial kebal audit dan tidak memicu kecurigaan pihak luar, seluruh aliran transaksi mengikuti prosedur akuntansi resmi berikut:

---

## 1. ALUR PENGOLAHAN CSR BAHAN POKOK (KONSUMSI WARGA)

```
[DEWAN / CSR BUMN] ──► Transfer Rp 100 Juta ke Rekening Resmi LPM/Yayasan
                             │
                             ▼ (Yayasan Terbitkan BAST Penerimaan Hibah)
             [KAS YAYASAN: +Rp 100.000.000] (Pajak 0%)
                             │
       ┌─────────────────────┴─────────────────────┐
       ▼                                           ▼
[SPK PENGADAAN SEMBAKO]                  [SPK LAYANAN IT & AUDIT]
(Ke PT Pangan Mandiri: Rp 78 Juta)       (Ke PT Dara Digital: Rp 10 Juta)
       │                                           │
       ▼                                           ▼
[Warung RW Tebus Beras Rp 78 Juta]       [Server & Margin Pusat Rp 10 Juta]
       │                                           │
       └─────────────────────┬─────────────────────┘
                             ▼
              [SISA KAS YAYASAN: Rp 12 Juta]
              • Rp 7 Juta  ➔ Kas Operasional LPM Kenanga/Cipondoh
              • Rp 5 Juta  ➔ Kas Insentif Kader (Pencairan Token DAUN)
```

### Jurnal Akuntansi Yayasan (ISAK 35):
1. **Saat Menerima Dana Aspirasi Dewan:**  
   `Debit: Kas Bank Mandiri Yayasan (Rp 100.000.000)`  
   `Kredit: Pendapatan Sumbangan Terikat Program Sembako (Rp 100.000.000)`
2. **Saat Menerbitkan SPK Belanja ke Vendor PT:**  
   `Debit: Beban Program Bantuan Sembako (Rp 78.000.000)`  
   `Debit: Beban Layanan Sistem Verifikasi TI (Rp 10.000.000)`  
   `Debit: Beban Operasional Manajemen Wilayah LPM (Rp 7.000.000)`  
   `Debit: Beban Honor Verifikator Lapangan (Rp 5.000.000)`  
   `Kredit: Kas Bank Mandiri Yayasan (Rp 100.000.000)`

---

## 2. ALUR CSR BERUPA ALAT (SEPEDA LISTRIK, KAMERA, MATERIAL SEMEN)

Jika bantuan berupa barang modal, **Yayasan tidak boleh menjual barang tersebut**, melainkan mengelolanya sebagai aset produktif:

### A. Donasi Sepeda Listrik & Motor (Yamaha / PLN):
- Dicatat sebagai **Aset Hibah Terikat**.
- Yayasan menerbitkan **Surat Keputusan (SK) Pinjam Pakai Operasional**:
  *"1 Unit Sepeda Listrik dipinjam-pakaikan kepada Koordinator Kader Posyandu RW 06 untuk mobilisasi jemput lansia sakit dan distribusi sampel darah."*
- Biaya servis rutin dan pengisian daya dibayarkan oleh Yayasan ke PT Teknologi sebagai biaya perawatan armada (*fleet maintenance contract*).

### B. Donasi Kamera & Perlengkapan Media Podcast (BUMN / Telkom):
- Ditempatkan di Studio DaraBaru Hub.
- Digunakan untuk memproduksi konten edukasi warga, podcast caleg, dan peliputan kegiatan kemasyarakatan.
- PT Media mengoperasikan studio ini dengan skema bagi hasil konten (*content monetization share*) yang sah.

### C. Donasi Semen & Bahan Bangunan RTLH (Semen Indonesia / Banten):
- Tidak disimpan di kantor, langsung dikirim ke lokasi 10 rumah penerima di RW 06 Blok D.
- BAST Serah Terima ditandatangani oleh Ketua RW, Tokoh Warga, dan Mandor Swakelola LPM.
"""

with open(os.path.join(base_finance, "11_ALUR_PEMBUKUAN_AKUNTANSI_END_TO_END.md"), "w", encoding="utf-8") as f:
    f.write(f11_content)

# -----------------------------------------------------------------------------
# 12. EKOSISTEM UMKM DARAFOOD & SUBSIDI SILANG
# -----------------------------------------------------------------------------
f12_content = """# 🛵 EKOSISTEM UMKM "DARAFOOD" & SUBSIDI SILANG MARKETPLACE
### *Model Bisnis GrabFood / Shopee Hiperlokal: Komisi Rendah 10%, Split 5% Sistem + 5% Subsidi Warga*

**Konsep Utama:** GrabFood dan GoFood membebankan potongan komisi **20% hingga 25%** yang sangat memberatkan warung kelontong dan pedagang kuliner kecil di RW. DaraBaru hadir sebagai **Platform Ekosistem Warga Mandiri** dengan skema komisi super-ringan dan subsidi silang otomatis.

---

## 1. RUMUS KOMISI UMKM & SUBSIDI VOUCHER

Kita mengumumkan secara terbuka kepada pemilik warung makan/kelontong:  
*"DaraBaru hanya mengenakan biaya komisi 10% (Separuh lebih murah dari GrabFood/GoFood!)."*

Namun di dalam sistem komputer DaraBaru, komisi 10% ini dipecah secara cerdas:
$$\mathbf{Komisi\ Total\ 10\%} = \mathbf{5\%\ (Fee\ Operasional\ PT)} + \mathbf{5\%\ (Pool\ Subsidi\ Voucher\ Warga)}$$

```
          [WARGA BELANJA MAKANAN DI WARUNG RW: Rp 50.000]
                                │
                                ▼
          [DITAHAN SISTEM KOMISI 10%: Rp 5.000]
                                │
              ┌─────────────────┴─────────────────┐
              ▼                                   ▼
    [5% OPERASIONAL PT]                 [5% POOL SUBSIDI WARGA]
        (Rp 2.500)                            (Rp 2.500)
              │                                   │
      Server, Maintenance,                 Dikonversi Menjadi
     Margin Keuntungan PT                  Voucher Diskon DAUN
                                           Untuk Belanja Berikutnya
```

### Keuntungan Ganda:
1. **Bagi Pemilik Warung UMKM:**
   - Senang luar biasa karena potongan hanya 10% (bersih mereka terima 90%).
   - Mereka tahu bahwa 5% dari potongan itu dikembalikan ke tetangga mereka sendiri dalam bentuk voucher diskon belanja, sehingga pelanggan akan terus kembali (*repeat order* tinggi).
2. **Bagi Warga Konsumen:**
   - Selalu ada voucher diskon "Potongan 5 DAUN" atau "Gratis Ongkir Relawan" di aplikasi.
   - Warga tidak mau lagi pesan di aplikasi ojol besar yang mengenakan biaya layanan mahal.

---

## 2. INJEKSI SUBSIDI SILANG DARI PROFIT PT LAIN (THE CROSS-SUBSIDY ENGINE)

Agar hype penggunaan DaraBaru semakin viral dan menggila di Cipondoh Indah:
- PT komersial Russell (yang mendapatkan laba besar dari jasa konsultasi pajak, konsultan manajemen, dan media podcast dewan) menyisihkan **15% dari keuntungan bersihnya** untuk disuntikkan ke **Pool Voucher Subsidi DaraFood**.
- **Hasil di Lapangan:**
  - Hari Jumat Berkah: Muncul notifikasi push ke 5.000 HP warga Cipondoh: *"Jumat Berkah DaraBaru! Dapatkan Voucher Makan Siang 10 DAUN di seluruh Warung Soto & Nasi Uduk RW 06!"*
  - Warga berbondong-bondong mendownload DaraBaru, warung UMKM kehabisan dagangan dalam hitungan jam, dan loyalitas warga terhadap ekosistem DaraBaru terkunci mati!
"""

with open(os.path.join(base_finance, "12_EKOSISTEM_UMKM_DARAFOOD_DAN_SUBSIDI_SILANG.md"), "w", encoding="utf-8") as f:
    f.write(f12_content)

print("MODULES 09, 10, 11, AND 12 SUCCESSFULLY WRITTEN!")
