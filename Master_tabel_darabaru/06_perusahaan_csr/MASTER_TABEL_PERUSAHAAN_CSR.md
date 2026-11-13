# 🏢 MASTER TABEL: ROLE PERUSAHAAN CSR (FUNDER NON-APBD)
### *Direktori: `E:\darabaru\Master_tabel_darabaru\06_perusahaan_csr\`*

---

## 1. DEFINISI ROLE & HAK AKSES
* **Deskripsi:** Korporasi swasta, pabrik lokal (seperti konveksi Pak Tatang, pabrik mie, dll), atau BUMN yang menyalurkan dana CSR resmi melalui DaraBaru.
* **Kewenangan Utama:**
  * Mengalokasikan dana CSR non-APBD untuk program bantuan sembako, nutrisi, atau bedah lingkungan.
  * Memilih wilayah prioritas binaan di sekitar kawasan pabrik/ruko perusahaan.
  * Mengunduh Laporan Kepatuhan Audit Pajak (**Insentif Pemotongan Penghasilan Bruto sesuai PP No. 93 Tahun 2010**).
  * Menampilkan logo resmi perusahaan sebagai mitra pendukung kesejahteraan warga.

---

## 2. STRUKTUR MASTER TABEL: `corporate_csr_funders`

| Nama Kolom (*Field*) | Tipe Data | Wajib? | Keterangan & Aturan Bisnis |
|---|---|:---:|---|
| `corporate_id` | `UUID` (PK) | YA | Kunci unik korporasi |
| `company_name` | `VARCHAR(200)` | YA | Nama resmi PT / CV (contoh: *PT Tatang Konveksi Nusantara*) |
| `npwp_number` | `VARCHAR(25)` | YA | Nomor Pokok Wajib Pajak untuk faktur pajak CSR |
| `industry_sector` | `VARCHAR(100)` | YA | Sektor industri (Tekstil, Pangan, Otomotif, dll) |
| `company_logo_url` | `TEXT` | YA | Logo resmi perusahaan |
| `office_address` | `TEXT` | YA | Alamat kantor / pabrik fisik |
| `pic_name` | `VARCHAR(150)` | YA | Nama penanggung jawab CSR (Person in Charge) |
| `pic_phone_number` | `VARCHAR(15)` | YA | Kontak WhatsApp PIC CSR |
| `total_csr_funds_allocated`| `NUMERIC(14, 2)`| YA | Total dana CSR yang disetor ke platform |
| `total_csr_funds_disbursed`| `NUMERIC(14, 2)`| YA | Total dana yang sudah terdistribusi ke sembako warga |
| `tax_deduction_cert_url`| `TEXT` | TIDAK | URL sertifikat pelaporan pajak PP 93/2010 |
| `created_at` | `TIMESTAMP` | YA | Waktu registrasi korporasi |

---

## 3. TABEL TERKAIT ROLE CSR
1. `csr_program_sponsorships` (Alokasi dana CSR ke program spesifik di kelurahan/RW target).
2. `csr_audit_compliance_reports` (Dokumen laporan resmi realisasi CSR yang diaudit akuntan publik).
