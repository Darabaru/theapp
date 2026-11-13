# 🏪 MASTER TABEL: ROLE WARUNG MITRA UMKM (MERCHANT FISIK)
### *Direktori: `E:\darabaru\Master_tabel_darabaru\04_warung_mitra_umkm\`*

---

## 1. DEFINISI ROLE & HAK AKSES
* **Deskripsi:** Warung kelontong lokal yang menjadi titik penukaran fisik (*pick-up fulfillment*) voucher sembako warga.
* **Kewenangan Utama:**
  * Membuka aplikasi Merchant Partner untuk mengoperasikan toko.
  * Mengatur status buka/tutup penukaran sembako.
  * Menggunakan kamera scanner internal untuk memindai Dynamic QR Code voucher warga.
  * Menyerahkan paket sembako fisik ke warga setelah sistem memvalidasi voucher.
  * Menerima penambahan saldo instan per paket yang ditebus.
  * Mengajukan penarikan dana saldo (*payout disbursement*) ke rekening bank pemilik warung.
  * Memantau kuota sisa stok beras fisik di warung.

---

## 2. STRUKTUR MASTER TABEL: `users_merchants`

| Nama Kolom (*Field*) | Tipe Data | Wajib? | Keterangan & Aturan Bisnis |
|---|---|:---:|---|
| `merchant_id` | `UUID` (PK) | YA | Kunci unik warung mitra |
| `phone_number` | `VARCHAR(15)` | YA | Nomor WhatsApp login pemilik warung (Unique) |
| `store_name` | `VARCHAR(150)` | YA | Nama warung (contoh: *Warung Sumber Rezeki*) |
| `owner_name` | `VARCHAR(150)` | YA | Nama lengkap pemilik warung |
| `owner_nik_hash` | `CHAR(64)` | YA | Hash SHA-256 NIK pemilik warung |
| `store_photo_url` | `TEXT` | YA | Foto tampak depan warung & plang nama |
| `address_text` | `TEXT` | YA | Alamat fisik lengkap warung |
| `rt` & `rw` | `VARCHAR(3)` | YA | Nomor RT & RW lokasi warung |
| `kelurahan` | `VARCHAR(100)` | YA | Kelurahan (contoh: *Cipondoh Indah*) |
| `kecamatan` | `VARCHAR(100)` | YA | Kecamatan (contoh: *Cipondoh*) |
| `latitude` | `DECIMAL(10, 8)` | YA | Koordinat GPS warung (pencarian radius warga) |
| `longitude` | `DECIMAL(11, 8)` | YA | Koordinat GPS warung (pencarian radius warga) |
| `physical_stock_quota` | `INT` | YA | Sisa kuota stok beras/sembako fisik di toko |
| `wallet_balance_idr` | `NUMERIC(14, 2)`| YA | Saldo uang hasil penukaran voucher yang siap ditarik |
| `bank_name` | `VARCHAR(50)` | YA | Bank tujuan transfer (BCA, BRI, Mandiri, dll) |
| `bank_account_number` | `VARCHAR(50)` | YA | Nomor rekening bank pemilik |
| `bank_account_holder` | `VARCHAR(150)` | YA | Nama pemilik rekening bank sesuai buku tabungan |
| `total_packages_redeemed`| `INT` | YA | Akumulasi paket yang berhasil ditebus di warung ini |
| `is_store_open` | `BOOLEAN` | YA | Toggle buka/tutup layanan penukaran voucher |
| `is_verified` | `BOOLEAN` | YA | Status verifikasi kemitraan resmi DaraBaru |
| `created_at` | `TIMESTAMP` | YA | Waktu bergabung |

---

## 3. TABEL TERKAIT ROLE WARUNG
1. `merchant_redemption_logs` (Riwayat pemindaian QR voucher dan penyerahan barang).
2. `merchant_payout_disbursements` (Catatan penarikan dana saldo ke rekening bank).
3. `merchant_stock_allocations` (Catatan drop/pasokan stok beras fisik ke warung).
