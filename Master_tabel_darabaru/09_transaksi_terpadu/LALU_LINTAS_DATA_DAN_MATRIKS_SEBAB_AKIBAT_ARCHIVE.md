# 🚦 LALU LINTAS DATA & MATRIKS SEBAB-AKIBAT EKOSISTEM DARABARU
### *Direktori: `E:\darabaru\Master_tabel_darabaru\09_transaksi_terpadu\`*
### *Arsitek: Russell ("Sekretarus") - Ground Truth Cipondoh Indah*

---

## 1. DOKTRIN ARSITEKTUR: BUKAN SEKADAR KOLOM, TAPI ARUS MUTASI (DATA LIFECYCLE)

Di sistem enterprise DaraBaru, **tidak ada satu pun kolom master data yang nilainya terisi secara "gaib" atau diedit manual**. Semua data memiliki:
1. **Titik Masuk (*Inlet / Producer*):** Siapa aktor yang bertindak, di layar mana, dan melalui kanal apa.
2. **Pintu Gerbang Validasi (*Gatekeeper / Constraints*):** Syarat administratif dan kriptografi sebelum data diterima.
3. **Pencatatan Buku Mutasi (*The Cause / Transaction Event*):** Tabel ledger tak terhapuskan (*append-only*).
4. **Pembaruan Status (*The Effect / Materialized State*):** Kolom master data yang berubah akibat mutasi.
5. **Efek Berantai (*Ripple Effect / Downstream Trigger*):** Hak akses dan saldo aktor lain yang otomatis ikut berubah.

---

## 2. PETA ARTERI LALU LINTAS DATA

```mermaid
flowchart TD
    subgraph JALUR_1["1. Lalu Lintas Onboarding & Survei RT"]
        W1["Warga Masukkan No HP/WA"] -->|"1. Draf Akun (DRAFT)"| TW1["users_warga"]
        TW1 -->|"2. Muncul di Antrean Survei RT"| K1["Kader Datang Door-to-Door"]
        K1 -->|"3. Cocokkan KTP + Foto Rumah"| FV["field_verifications"]
        FV -->|"4. Update Status (VERIFIED)"| TW1
        FV -->|"5. Kredit Saldo (+5 DAUN)"| DLT["daun_ledger_transactions"]
        DLT -->|"6. Update Dompet Mayanti"| TK1["users_kader.daun_wallet_balance"]
    end

    subgraph JALUR_2["2. Lalu Lintas Program & Kuota Sembako"]
        D1["Pak Haji Rojak Setor Dana/Barang"] -->|"1. Komitmen 100 Paket"| VP["voucher_programs"]
        VP -->|"2. Verifikasi Gudang/Warung"| DB["DaraBaru Core (Russell)"]
        DB -->|"3. Tayang di Aplikasi"| VP
    end

    subgraph JALUR_3["3. Lalu Lintas Klaim Warga & Aspirasi"]
        TW1 -->|"1. Pilih Program Sembako"| CA["civic_aspirations (Toll Gate)"]
        CA -->|"2. Validasi 1 KK 1 Kupon"| CV["claimed_vouchers (Dynamic QR)"]
        CV -->|"3. Kurangi Kuota Program (-1)"| VP
    end

    subgraph JALUR_4["4. Lalu Lintas Tebus Warung & Kas Keluar"]
        CV -->|"1. Tunjukkan QR ke Warung Bu Siti"| WM["users_merchants"]
        WM -->|"2. Scan QR Validasi"| CV
        CV -->|"3. Catat Tebus (REDEEMED)"| CV
        CV -->|"4. Tambah Saldo Piutang Warung"| WM
        WM -->|"5. Transfer Tunai Mingguan"| SET["merchant_settlements"]
    end
```

---

## 3. MATRIKS SEBAB-AKIBAT STRUKTURAL (1-TO-1 TRANSACTIONAL)

| No | Kolom Master Data | Aktor Pemicu (*Who*) | Jalur / Layar Pemicu (*Where*) | Peristiwa Sebab (*The Cause*) | Efek Berantai ke Master Data Lain (*The Ripple Effect*) |
|:--:|---|---|---|---|---|
| **1** | `users_warga.verification_status` | Kader Lapangan (Ibu Mayanti) | Menu Konsol Kader: `/kader/verifikasi` | Kader mencocokkan KTP fisik & foto rumah di RT 01-04, lalu klik **"Verifikasi Warga"**. | • `users_warga.verification_status` $\rightarrow$ `VERIFIED_ELIGIBLE`<br>• `users_kader.daun_wallet_balance` bertambah `+5 DAUN`<br>• Warga tersebut kini berhak mengklaim sembako program. |
| **2** | `users_kader.daun_wallet_balance` | 1. Verifikasi Warga (+5)<br>2. Referral Tetangga (+2)<br>3. Antar Lansia (+3)<br>4. Tebus Beras (-35) | • Konsol Lapangan Kader<br>• Scanner Warung Bu Siti | Mutasi buku besar di tabel `daun_ledger_transactions`. | • Jika saldo $\ge 35$, tombol **"Tukar Beras 5kg"** aktif di aplikasi kader.<br>• Warung Bu Siti menerima klaim saat kader menukar.<br>• PT/Yayasan mengeluarkan uang tunai pengganti ke warung. |
| **3** | `users_warga.no_kk_hash` | Warga Pendaftar | PWA Warga: Formulir Data Keluarga | Warga menginput No KK. Sistem mengenkripsi menjadi SHA-256 hash. | • Mencegah suami & istri dalam 1 KK mengklaim ganda.<br>• Jika No KK sudah ada yang mengklaim, pengajuan ditolak otomatis oleh sistem (*Zero Abuse*). |
| **4** | `voucher_programs.remaining_quota` | Warga Terverifikasi | PWA Warga: Halaman Program Sembako | Warga berhasil melewati *Civic Toll Gate* (mengisi aspirasi warga) dan klik **"Klaim Voucher"**. | • Kuota program berkurang `-1`.<br>• Terbit tiket ber-QR di `claimed_vouchers`.<br>• Dewan (Haji Rojak) melihat penyerapan program secara real-time di dasbornya. |
| **5** | `users_merchants.physical_stock_quota` & `wallet_balance_idr` | Pemilik Warung (Bu Siti) | Merchant Partner App: Scan QR Voucher | Warga datang ke warung membawa QR e-voucher. Bu Siti men-scan QR tersebut. | • Status kupon berubah $\rightarrow$ `REDEEMED`.<br>• Stok beras warung berkurang `-1 paket`.<br>• Saldo piutang warung bertambah `+Rp 78.000` (siap ditransfer yayasan setiap Jumat). |
| **6** | `users_kader.prints_used_this_month` | Kader RT | Konsol Kader: `/kader/hub` | Kader memilih formulir (DTKS/SPM/Posyandu) dan klik **"Cetak di DaraBaru Hub"**. | • Counter cetak bertambah `+1` (maks 50 lbr/bln).<br>• Printer Hub Blok D mengeluarkan cetakan PDF fisik ber-watermark QR resmi.<br>• Kader tidak keluar uang fotokopi sepeser pun. |
| **7** | `users_warga.dtks_desil_status` & `stunting_risk_status` | Kader Posyandu ILP / PSM Kemensos | Form Verifikasi Lapangan 12 Instrumen | Kader mengisi hasil penimbangan balita dan asesmen ekonomi rumah tangga. | • Warga dengan `stunting_risk_status = RISIKO_STUNTING` otomatis dialokasikan ke program PMT Gizi Balita (Ibu Ika).<br>• Warga Desil 1–2 prioritas utama sembako H. Rojak. |

---

## 4. JAMINAN KEAMANAN & ANTI-KECURIGAAN PEMBUKUAN (AUDIT TRAIL)

Setiap mutasi di atas tunduk pada 3 pilar perlindungan hukum dan akuntansi:
1. **Prinsip Immutability (Tak Dapat Diubah):** Tabel mutasi (`field_verifications`, `daun_ledger_transactions`, `claimed_vouchers`, `merchant_settlements`) berstatus **APPEND-ONLY**. Tidak ada query `UPDATE` atau `DELETE` pada baris riwayat.
2. **Keterikatan Waktu & GPS:** Setiap transaksi verifikasi mengunci koordinat GPS perangkat kader dan timestamp server milidetik.
3. **Rekonsiliasi Tiga Pihak (Triangulasi):**
   * Laporan Penyaluran Dewan = Jumlah QR Beras yang Di-scan Bu Siti.
   * Laporan Warung Bu Siti = Jumlah Uang Tunai yang Ditransfer Yayasan DaraBaru.
   * Laporan Kader = Jumlah Rumah Warga Fisik yang Telah Diverifikasi.
   $$\mathbf{Data\_Dewan} \equiv \mathbf{Stok\_Warung} \equiv \mathbf{Hasil\_Survei\_Kader}$$
   **Selisih = 0. Tidak ada celah bagi lawan politik atau auditor untuk mencari kesalahan Russell.**

---

## 5. SPESIFIKASI OPERASIONAL PILOT: ALUR BANTUAN PENGANTARAN (MODEL 2)

Sesuai arahan pembatasan pilot dan [[DARABARU_PILOT_100_AUDIT.md](file:///E:/darabaru/DARABARU_PILOT_100_AUDIT.md)], sistem DaraBaru memprioritaskan dan mengaktifkan **Model 2: Alur Bantuan Pengantaran** sebagai model operasional tunggal yang hidup pada pilot 100 pengguna.

```mermaid
stateDiagram-v2
    [*] --> KLAIM_DISETUJUI : Petugas Memeriksa Syarat & Kuota
    KLAIM_DISETUJUI --> PILIH_PENGANTARAN : Warga Mengajukan Bantuan Antar
    
    state "Pemeriksaan Kapasitas Layanan" as CapacityCheck {
        PILIH_PENGANTARAN --> TUGAS_DIBUAT : Petugas/Relawan Siap (Kapasitas Ada)
        PILIH_PENGANTARAN --> KASUS_DITERUSKAN : Kapasitas Penuh / Kendala Akses
    }

    KASUS_DITERUSKAN --> TUGAS_DIBUAT : Gelombang Antar Baru Ditetapkan
    KASUS_DITERUSKAN --> OPSI_LAIN : Warga Beralih Ambil Terjadwal / Diwakilkan

    TUGAS_DIBUAT --> SERAH_TERIMA : Pengantaran Dilaksanakan & Bukti Dicatat
    OPSI_LAIN --> SERAH_TERIMA : Pengambilan di Titik Layanan
    SERAH_TERIMA --> SELESAI : Warga Mengonfirmasi Penerimaan
    SELESAI --> [*]
```

### A. Aturan Keputusan Status Pengantaran (Model 2)
1. **Hak Bantuan Mutlak:** Pilihan metode penyerahan oleh warga **tidak pernah menggugurkan atau mengubah kelayakan bantuan**.
2. **Pemeriksaan Kapasitas:** Pengantaran diproses jika kapasitas kuota harian petugas wilayah tersedia ($< 10$ paket/hari).
3. **Penerusan Kasus (*Graceful Fallback*):** Jika kapasitas pengantaran belum tersedia, sistem menampilkan pilihan alternatif (ambil mandiri berjadwal oleh perwakilan keluarga) atau otomatis meneruskan kasus ke antrean tindak lanjut petugas (`DELIVERY_QUEUED`).
4. **Pencatatan Tindakan Petugas:** Seluruh penetapan petugas, perubahan jadwal, dan konfirmasi serah terima dicatat di tabel `officer_action_logs`.

---

## 6. STATUS TATA KELOLA MODEL LAIN (DI LUAR RUANG LINGKUP PILOT)

1. **Model 1 (Skoring Otomatis Kelayakan - DINONAKTIFKAN):**
   * *Koreksi Hitung:* Dicatat ralat bahwa formula sebelumnya menyebut 7 variabel padahal hanya 6 variabel, dengan total bobot 100.
   * *Kepatuhan UU PDP No. 27/2022:* Keputusan hak atas bantuan yang didasarkan pada skor otomatis (terutama melibatkan data kesehatan balita dan data anak) memerlukan Penilaian Dampak Pelindungan Data Pribadi (DPIA). Untuk pilot, penentuan kelayakan dilakukan secara transparan melalui verifikasi petugas manusia (*human verification*).
2. **Model 3 (Penargetan Kampanye Politik - DILARANG DALAM PILOT):**
   * Data kerentanan dan aspirasi warga **dilarang keras dihubungkan dengan penargetan kampanye politik dewan/caleg**. Menjaga netralitas penyaluran bantuan sosial warga sesuai UU Pemilu No. 7/2017 dan batas etika privasi.
3. **Model 4 (Monetisasi Data & Transaksi Komersial Pedagang - DITANGGUHKAN):**
   * Seluruh skema take-rate pedagang dan monetisasi data dikeluarkan dari alur pilot aktif. Pilot beroperasi murni sebagai platform penyaluran bantuan non-komersial.
