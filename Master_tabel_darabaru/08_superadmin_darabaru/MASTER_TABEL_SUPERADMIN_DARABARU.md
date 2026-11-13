# 👑 MASTER TABEL: ROLE SUPERADMIN (THE RUSSELL NEXUS)
### *Direktori: `E:\darabaru\Master_tabel_darabaru\08_superadmin_darabaru\`*

---

## 1. DEFINISI ROLE & HAK AKSES
* **Deskripsi:** Puncak komando sistem DaraBaru (Russell / Sekretarus) yang memegang kendali atas arus data, kliring voucher, saldo warung, dan arbitrase sengketa.
* **Kewenangan Mutlak:**
  * Akses penuh ke **Web Master Admin Panel**.
  * Memverifikasi dan menyetujui akun Calon Dewan, Partai Verified, Warung Mitra, dan Perusahaan CSR.
  * Kliring transaksi kuota voucher (menerbitkan kuota setelah dana sponsor/caleg diterima).
  * Menetapkan *platform service fee* (margin per paket beras).
  * Memantau deteksi anomali kecurangan (*fraud detection*): dobel NIK, pemalsuan titik GPS, atau kolusi warung.
  * Memutuskan sengketa data warga jika ada penolakan dari kader yang disanggah warga (*dispute resolution*).
  * Mengakses log audit keamanan dan kepatuhan enkripsi Cold Vault.

---

## 2. STRUKTUR MASTER TABEL: `superadmin_users`

| Nama Kolom (*Field*) | Tipe Data | Wajib? | Keterangan & Aturan Bisnis |
|---|---|:---:|---|
| `admin_id` | `UUID` (PK) | YA | Kunci unik Super Admin |
| `username` | `VARCHAR(50)` | YA | Username login Web Admin Panel (Unique) |
| `password_hash` | `TEXT` | YA | Password terenkripsi Argon2id / Bcrypt |
| `full_name` | `VARCHAR(150)` | YA | Nama pemegang kendali (contoh: *Russell*) |
| `email` | `VARCHAR(100)` | YA | Email resmi sistem |
| `phone_number` | `VARCHAR(15)` | YA | Nomor HP untuk otentikasi MFA 2-Faktor |
| `mfa_secret` | `VARCHAR(64)` | YA | Kunci rahasia Google Authenticator / TOTP |
| `access_tier` | `VARCHAR(20)` | YA | `SOVEREIGN_APEX`, `FINANCE_CONTROLLER`, `SYSTEM_AUDITOR` |
| `is_super_admin` | `BOOLEAN` | YA | True = Hak akses mutlak tak terbatas |
| `created_at` | `TIMESTAMP` | YA | Waktu inisialisasi akun master |

---

## 3. TABEL TERKAIT PUSAT KENDALI SUPERADMIN
1. `platform_financial_ledgers` (Buku kas besar transaksi masuk dari dewan/CSR dan keluar ke warung).
2. `security_audit_logs` (Rekaman setiap login, perubahan status warga, dan klaim kuota).
3. `fraud_detection_alerts` (Peringatan otomatis anomali klaim mencurigakan).
4. `system_dispute_cases` (Kasus penolakan kader yang naik banding ke meja Russell).
