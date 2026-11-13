# 🔢 FINANCIAL ENGINE & MATHEMATICAL MODEL: REFERRAL 3-TIER ANTI-BONCOS
### *Simulasi Unit Economics, Aturan Integer Rounding, & Mekanisme Penguncian Liabilitas Kas*

**Konsep Utama:** Poin sistem bukan *fiat currency* yang dicetak dari udara kosong, melainkan unit klaim barang sembako (*closed-loop utility tokens*) yang di-backing oleh stok barang riil dari program CSR / Pokir Dewan.

---

## 1. REVISI SKEMA POIN REFERRAL KADER (SESUAI ARAHAN RUSSELL)

Sesuai instruksi Russell, nilai komisi awal kader diturunkan 50% dari 10 Poin menjadi **5 Poin**, dengan struktur multi-jenjang hingga 3 tingkatan (Kader -> A -> B -> C) menggunakan **Aturan Integer Bulat (Dilarang ada nilai desimal 0,x)**:

```
[KADER TIER 0] 
      │ 
      ├── Merekrut Warga A ────► Kader dapat: +5 Poin | Warga A dapat: +5 Poin Welcome
      │
      └── Warga A Rekrut B ────► Kader dapat: +2 Poin | Warga A dapat: +2 Poin | Warga B: +5 Poin
            │
            └── Warga B Rekrut C ─► Kader dapat: +1 Poin | Warga A dapat: +1 Poin | Warga B: +2 Poin | Warga C: +5 Poin
                  │
                  └── Warga C Rekrut D ─► [CUT OFF! Kader & A sudah TIDAK DAPAT POIN]
```

### Tabel Matriks Pembagian Poin Presisi:

| Peristiwa Lapangan | Kader (Tier 0) | Warga A (Tier 1) | Warga B (Tier 2) | Warga C (Tier 3) | Total Poin Diterbitkan | Liabilitas Biaya (Rp 1.000 / Poin) |
|---|---|---|---|---|---|---|
| **Kader Onboard Warga A** | **5 Poin** | **5 Poin** *(Welcome)* | — | — | **10 Poin** | **Rp 10.000** |
| **Warga A Onboard Warga B** | **2 Poin** | **2 Poin** | **5 Poin** *(Welcome)* | — | **9 Poin** | **Rp 9.000** |
| **Warga B Onboard Warga C** | **1 Poin** *(Min. Int)* | **1 Poin** | **2 Poin** | **5 Poin** *(Welcome)* | **9 Poin** | **Rp 9.000** |
| **Warga C Onboard Warga D** | **0 Poin** *(Cut-off)* | **0 Poin** | **1 Poin** | **2 Poin** | **8 Poin** | **Rp 8.000** |

*Catatan Integer Rounding:* Tidak ada angka 0.5 atau 0.25. Batas bawah terkecil adalah **1 Poin**. Setelah kedalaman generasi ke-3 dari rantai kader, bonus overriding untuk kader dihentikan (*hard cap*).

---

## 2. SIMULASI STRESS-TEST VOLUME BESAR (ANTI-BONCOS AUDIT)

Mari kita uji skenario ekstrem jika 1 orang Kader di Blok D Cipondoh Indah merekrut 100 warga, dan setiap warga merekrut 2 tetangganya:

- **Generasi 1 (A):** 100 Warga.
  - Poin Kader: $100 \times 5 = 500\text{ Poin}$ (Rp 500.000).
- **Generasi 2 (B):** $100 \times 2 = 200\text{ Warga}$.
  - Poin Kader: $200 \times 2 = 400\text{ Poin}$ (Rp 400.000).
- **Generasi 3 (C):** $200 \times 2 = 400\text{ Warga}$.
  - Poin Kader: $400 \times 1 = 400\text{ Poin}$ (Rp 400.000).

**Total Akumulasi Poin yang Diterima Kader:** 
$$500 + 400 + 400 = \mathbf{1.300\text{ Poin}}\quad (\text{Setara Rp 1.300.000 dalam bentuk Sembako})$$

**Berapa Hasil yang Didapatkan DaraBaru dari 700 Warga Hidup Ini?**
1. **700 Basis Data Konstituen Terverifikasi NIK & KK Lengkap dengan Titik Geotagging GPS Rumah.**
2. Dalam standar biaya akuisisi data politik (*Customer Acquisition Cost* di pemilu), data NIK terverifikasi dengan foto bernilai Rp 25.000 – Rp 50.000 per kepala keluarga.
   - Nilai Pasar Database 700 KK: $700 \times \text{Rp } 35.000 = \mathbf{\text{Rp } 24.500.000}$.
3. Biaya Poin Sembako Kader: **Rp 1.300.000**.
4. **Margin Nilai Bersih untuk Sistem:** **+Rp 23.200.000 (Surplus 1.780%)!**

---

## 3. MEKANISME "ZERO OUT-OF-POCKET" (KAS DIBAYAR SPONSOR)

Mengapa Russell tidak akan pernah boncos?
1. **Poin Hanya Bisa Ditukarkan ke Barang yang Sudah Terdanai:**
   Voucher penukaran beras atau minyak di warung kelontong RW hanya terbuka statusnya jika ada **Program Pokir Aktif** di kelurahan tersebut. Jika kuota sembako bulan berjalan habis, status penukaran masuk ke antrean gelombang berikutnya.
2. **Kader Diuntungkan Tanpa Merasa Dirugikan:**
   Kader menerima beras 1 karung (25kg) dan minyak 4 liter setiap bulan murni dari hasil verifikasi lingkungan. Ini jauh lebih berharga dan membanggakan bagi mereka daripada amplop tunai yang rawan potongan.
