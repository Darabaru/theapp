# 📦 TAKSONOMI KATEGORI DONASI & CSR: PUSAT DATA DARABARU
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
5. `daun_equivalent_pool`: Konversi ke kuota token DAUN ($1\text{ DAUN} = \text{Rp } 1.000$).
6. `custody_allocation`: Penunjukan penerima hak pakai (misal: Kader SPM RW 06 / Gudang Warung RW).
