# DARABARU PILOT 100 — DOSIR TEKNIS & DOKUMEN SERAH TERIMA MENYELURUH (COMPREHENSIVE MASTER HANDOFF)

> **CATATAN PENYELARASAN 11 NOVEMBER 2026 — ARSIP RIWAYAT, BUKAN INSTRUKSI AKTIF.** Isi handoff ini menggambarkan rancangan/implementasi lama dan sejumlah klaim yang tidak cocok dengan source saat ini. Pilot lapangan pertama adalah **7 hari pendaftaran warga dan kerja kader tanpa klaim atau penyaluran**, sesuai [rencana pilot](PILOT_7_HARI_PENDAFTARAN_DAN_KADER.md). [Kitab Induk](DARABARU_MASTER_SPECIFICATION_BIBLE.md), [privasi pilot](DATA_PRIVASI_PILOT_7_HARI.md), [arsitektur backend](ARSITEKTUR_BACKEND_PILOT_MODEL_2.md), dan [SQL rujukan](sql/001_pilot_100_schema.sql) mengungguli isi lama di bawah ini bila berbeda. Rute `/darabaru/maintenance`, fungsi `flushExpiredVouchers(72)`, jet pump stok, dompet DAUN, Redis, worker offline, dan cron penghapusan klaim **tidak aktif**. Klaim yang disetujui tidak dibatalkan otomatis setelah 72 jam. Jangan menjalankan daftar tugas Bab 10 tanpa memeriksa keputusan terbaru tersebut.
**Arsitektur Sistem, Rekayasa Data, Matriks Kausalitas, Regulasi Hukum, dan Kode Operasional**
*Versi: 2.0 (Edisi Lengkap Tanpa Reduksi) | Tanggal Rilis: 11 November 2026*
*Yurisdiksi & Wilayah Pilot: Kelurahan Cipondoh Indah, Kecamatan Cipondoh, Kota Tangerang (100 Warga Ring-1 RW 03: RT 01, 02, 03, 04)*
*Penanggung Jawab Arsitektur & Kebijakan: Russell ("Sekretarus" — Sekretaris Pimpinan Kelurahan / PL Partai Golkar Cipondoh Indah; IT & Systems Architect)*

---

## DAFTAR ISI DOSIR
1. **Konsep Filosofis & Latar Belakang Strategis (Russell & Ekosistem Tiga Pihak)**
2. **Koreksi Data Wilayah, Strata Kemiskinan & Master Tabel Excel**
3. **Lalu Lintas Data & Matriks Sebab-Akibat (Causality Engine & Cross-Field Impact)**
4. **Bedah 4 Model Bisnis: Status Hukum UU PDP, Koreksi Matematis, & Isolasi Pilot**
5. **Spesifikasi Lengkap Model 2: Alur Bantuan Pengantaran (The Sole Active Flow)**
6. **Arsitektur Hidraulik Lapangan (Keran, Tekanan, Jet Pump, Kuras Pipa, Sekat RT)**
7. **Taksonomi Tabel Data Standar 2026 (Dari Master Data Hingga PII Vault & WORM Ledger)**
8. **Anatomi Utuh Backend DaraBaru ("Sistem sebagai Rumah")**
9. **Kondisi Eksisting Kode & Hasil Pengujian Aplikasi (`E:\darabaru\app`)**
10. **Panduan Eksekusi Lengkap & Direktif Langkah Selanjutnya untuk Agen Penerus**

---

## 1. KONSEP FILOSOFIS & LATAR BELAKANG STRATEGIS

### 1.1 Siapa Russell dan Apa Peran DaraBaru?
- **Russell** berperan ganda sebagai perancang sistem teknologi tinggi (*IT Systems Architect*) dan pejabat operasional teritorial (*Sekretaris Pimpinan Kelurahan / PL Golkar Cipondoh Indah*, dengan persona publik *"Sekretarus"*).
- DaraBaru bukan sekadar aplikasi e-commerce bansos biasa, melainkan **infrastruktur kepercayaan publik (*civic trust engine*)** yang menghubungkan tiga pihak:
  1. **Warga Penerima Manfaat:** Membutuhkan kepastian hak, transparansi bantuan, kemudahan akses (diantar atau ambil sendiri), dan pelindungan privasi identitas.
  2. **Pengusul Program (Dewan / Caleg / Donatur LPM):** Mengalokasikan anggaran/sembako, membutuhkan laporan serapan kuota yang akuntabel dan agregat, **tetapi secara hukum dilarang mengeksploitasi data kerentanan individu warga untuk kepentingan kampanye atau elektoral pribadi**.
  3. **Operator Kelurahan & Posko (DaraBaru):** Menjadi benteng verifikasi manusia (*human-in-the-loop*), pengatur logistik fisik, pemegang kunci hidraulik aliran bantuan, dan penanggung jawab kepatuhan hukum negara.

### 1.2 Dokumen Fondasi yang Harus Dibaca Agen:
- [`E:\darabaru\DARABARU_MASTER_SPECIFICATION_BIBLE.md`](file:///E:/darabaru/DARABARU_MASTER_SPECIFICATION_BIBLE.md) — Kitab spesifikasi induk 10 bab.
- [`E:\darabaru\DARABARU_PILOT_100_AUDIT.md`](file:///E:/darabaru/DARABARU_PILOT_100_AUDIT.md) — Laporan audit pilot 100 warga terkait batas-batas hukum UU PDP dan UU Pemilu.
- [`E:\darabaru\Master_tabel_darabaru\09_transaksi_terpadu\LALU_LINTAS_DATA_DAN_MATRIKS_SEBAB_AKIBAT.md`](file:///E:/darabaru/Master_tabel_darabaru/09_transaksi_terpadu/LALU_LINTAS_DATA_DAN_MATRIKS_SEBAB_AKIBAT.md) — Matriks relasi kausalitas antar field data.
- [`E:\darabaru\Master_tabel_darabaru\09_transaksi_terpadu\SPESIFIKASI_ALUR_BANTUAN_PENGANTARAN_MODEL_2.md`](file:///E:/darabaru/Master_tabel_darabaru/09_transaksi_terpadu/SPESIFIKASI_ALUR_BANTUAN_PENGANTARAN_MODEL_2.md) — Spesifikasi detail alur Model 2.
- [`E:\darabaru\Master_tabel_darabaru\09_transaksi_terpadu\SISTEM_KATUP_POMPA_DAN_RUANG_MAINTENANCE.md`](file:///E:/darabaru/Master_tabel_darabaru/09_transaksi_terpadu/SISTEM_KATUP_POMPA_DAN_RUANG_MAINTENANCE.md) — Cetak biru hidraulik dan kontrol darurat.
- [`E:\darabaru\Master_tabel_darabaru\MASTER_DATA_DICTIONARY_DARABARU_V2.xlsx`](file:///E:/darabaru/Master_tabel_darabaru/MASTER_DATA_DICTIONARY_DARABARU_V2.xlsx) — Kamus data terpadu (Excel).

---

## 2. KOREKSI STRATA WILAYAH & PEMBENAHAN MASTER DATA EXCEL

### 2.1 Resolusi Wilayah Hingga Tingkat RT
Sesuai arahan Russell, strata wilayah tidak berhenti di tingkat Kelurahan atau RW, melainkan diturunkan hingga **tingkat Rukun Tetangga (RT)**:
- **Lokasi Pilot:** Kelurahan Cipondoh Indah, RW 03.
- **Rukun Tetangga Sasaran:**
  - `RT 01/RW 03`: Wilayah padat gang, terdapat kantong lansia prasejahtera.
  - `RT 02/RW 03`: Wilayah rawan genangan air/banjir lokal saat curah hujan tinggi (perlu katup isolasi).
  - `RT 03/RW 03`: Sentra balita dan anak stunting (sasaran program PMT gizi).
  - `RT 04/RW 03`: Area perbatasan dengan dinamika verifikasi alamat yang dinamis.
- **Mengapa Strata Sampai RT Wajib?**
  1. Penugasan kader pengantar berbasis kedekatan fisik (kader jalan kaki maksimal menempuh radius RT-nya sendiri).
  2. Throttle cap (keran tekanan harian) dihitung **per-RT**, bukan dipukul rata per-kelurahan, agar beban kader adil dan terukur.
  3. Isolasi wilayah darurat (*Zone Isolation Valve*) dapat dilakukan presisi di tingkat RT tanpa mematikan layanan di RT tetangga.

### 2.2 Status Kamus Data Excel (`MASTER_DATA_DICTIONARY_DARABARU_V2.xlsx`)
File Excel telah diperbarui dan diamankan ke versi `_V2.xlsx` (untuk menghindari konflik penguncian file jika Russell sedang membuka file aslinya di aplikasi Excel):
- **Sheet `01_Demografi_Kependudukan`:** Memuat NIK terenkripsi, Nama, KK, Alamat RT/RW, Tanggal Lahir, Jenis Kelamin.
- **Sheet `02_Sosial_Ekonomi_DTKS`:** Memuat Desil Kemiskinan (Desil 1 - Desil 4), Status DTKS, Pekerjaan, Estimasi Penghasilan.
- **Sheet `03_Kesehatan_Gizi_Posyandu`:** Memuat Status Gizi Balita (Tinggi/Berat Badan, Kategori Stunting), Catatan Ibu Hamil KEK, Lansia Risti.
- **Sheet `04_Sanitasi_STBM_Rumah`:** Memuat 5 Pilar STBM (Jamban Sehat, Air Bersih, Pengelolaan Sampah, SPAL, Cuci Tangan Pakai Sabun).
- **Sheet `05_Pendidikan_SPM`:** Memuat Status Anak Usia Sekolah, Keberlanjutan Sekolah, Kebutuhan Bantuan Seragam/Buku.
- **Sheet `06_Dinamika_Klaster_Logic`:** Status diperbarui:
  * Model 2 = `ACTIVE PILOT 100`
  * Model 1 = `DEACTIVATED / PENDING DPIA UU PDP`
  * Model 3 = `OUT OF PILOT / BANNED ELECTORAL TARGETING`
  * Model 4 = `OUT OF PILOT / EXCLUDED COMMERCIAL MONETIZATION`
- **Sheet `07_Pipa_Hidraulik_Valves`:** Parameter Keran Utama, Throttle Cap (5 pkt/hari/RT), Buffer Stock (15 paket), dan Ambang Kuras (72 jam).

---

## 3. LALU LINTAS DATA & MATRIKS SEBAB-AKIBAT (CAUSALITY ENGINE)

Salah satu penemuan penting dalam perancangan ini adalah bahwa **tidak ada field yang berdiri sendiri**. Setiap kolom data memiliki "sebab" bagaimana ia terisi, dan menghasilkan "akibat" terhadap kolom atau kelompok data lainnya.

### 3.1 Misteri `daun_wallet_balance` & Lalu Lintas Data Saldo
Russell mempertanyakan: *"Bagaimana kolom daun_wallet_balance bisa terisi? Pasti ada lalu lintas datanya dong!"*
Jawabannya: **Saldo dompet (`daun_wallet_balance`) BUKAN kolom statis yang diedit manual di form, melainkan hasil agregasi murni dari tabel mutasi transaksi (*Immutable Ledger*)!**

```
[Sumber Dana / Hibah Program] 
           │ (Alokasi Plafon)
           ▼
[Tabel: program_allocations] ──(Klaim Disetujui)──► [Tabel: wallet_mutations]
                                                           │
                                                           ├─ (+ Kredit: Hak Bantuan Masuk)
                                                           ├─ (- Debit: Barang Diterima Warga)
                                                           └─ (Rollback: Hangus >72 Jam)
                                                           ▼
                                                Agregasi SUM(mutasi) = daun_wallet_balance
```

* **Sebab Terbentuk:**
  1. Operator menyetujui klaim bantuan program tertentu senilai $X$ poin/paket.
  2. Sistem melakukan `INSERT` ke tabel `wallet_mutations` dengan jenis `CREDIT_PROGRAM_ALLOCATION`.
* **Lalu Lintas:**
  Setiap mutasi memiliki referensi `claim_id`, `program_id`, tanda tangan digital petugas (`officer_id`), dan stempel waktu.
* **Akibat Terhadap Field Lain:**
  - Jika `daun_wallet_balance >= harga_paket`, status voucher menjadi `USABLE`.
  - Saat barang diserahkan dan konfirmasi diterima warga, sistem menerbitkan mutasi `DEBIT_BENEFIT_DISBURSED`. Saldo berkurang kembali menjadi nol.
  - Jika voucher tidak diambil dalam 72 jam, mutasi `EXPIRED_REVERSAL` diterbitkan dan saldo dikembalikan ke kuota program donor.

### 3.2 Matriks Hubungan Kausalitas Antar-Kelompok Data

| Kolompok Data Asal | Field Pemicu (Sebab) | Kelompok Data Sasaran | Field Terdampak (Akibat) | Logika Kausalitas Lapangan |
|:---|:---|:---|:---|:---|
| **Kesehatan Posyandu** | `status_stunting = 'STUNTED'` | **Sosial / Bansos** | `program_eligibility_pmt` | Balita stunting otomatis membuka kelayakan menerima program Makanan Tambahan Balita. |
| **Demografi Warga** | `is_bedridden = TRUE` | **Logistik Pengantaran** | `delivery_priority_tier` | Lansia stroke/lumpuh otomatis mendapatkan prioritas pengantaran ke rumah Ring-1 tanpa harus antre. |
| **Program Dewan** | `quota_claimed == quota_total` | **Antarmuka Warga** | `program_status = 'HABIS'` | Kuota sumur dewan terkunci otomatis, tombol pengajuan tertutup untuk mencegah klaim kosong. |
| **Kapasitas RT** | `daily_delivery_count >= cap (5)` | **Penjadwalan Petugas**| `task_status = 'QUEUED'` | Jika kader RT sudah mengantar 5 paket di hari itu, antaran ke-6 otomatis dijadwal-ulangkan ke esok hari. |
| **Audit Bengkel** | `circuit_breaker_paused = TRUE`| **Seluruh Sistem** | `all_claims_blocked` | Pipa ditutup darurat. Seluruh formulir klaim dan pengiriman barang dihentikan sementara. |

---

## 4. BEDAH 4 MODEL BISNIS: HUKUM, MATEMATIKA, & ISOLASI

### 4.1 Model 1: Skoring Otomatis Akses Bantuan (NONAKTIF)
* **Koreksi Matematis:**
  Dokumen rancangan awal mengklaim terdapat 7 variabel dengan total bobot 95. Setelah diaudit oleh Russell:
  - Variabel yang sebenarnya terdaftar **hanya 6 variabel**.
  - Total bobot sebenarnya berjumlah **100**, bukan 95:
    1. Status DTKS Kemensos (Bobot 25)
    2. Desil Pendapatan Warga (Bobot 20)
    3. Lansia / Disabilitas Berat (Bobot 20)
    4. Balita Stunting / Gizi Buruk (Bobot 15)
    5. Kondisi Jamban & Rumah STBM (Bobot 10)
    6. Pemenuhan SPM Pendidikan (Bobot 10)
    *Total: 25 + 20 + 20 + 15 + 10 + 10 = 100.*
* **Mengapa Dinonaktifkan di Pilot 100?**
  - **Pelanggaran UU PDP No. 27/2022 (Pasal 16 & Pasal 20):** Pengambilan keputusan otomatis (*Automated Decision Making / ADM*) yang menentukan hak dasar warga tanpa keterlibatan manusia (*human-in-the-loop*) dilarang keras, terutama bila melibatkan data anak dan data rekam medis kesehatan.
  - Sistem wajib menempatkan operator kelurahan sebagai verifikator akhir faktual, bukan algoritma skoring otomatis.

### 4.2 Model 2: Alur Bantuan Pengantaran (SATU-SATUNYA MODEL AKTIF)
* Model ini adalah fokus utama yang telah disetujui untuk pilot 100 warga. Detail diuraikan lengkap pada Bab 5.

### 4.3 Model 3: Penargetan Kampanye Politik (DIKELUARKAN / OUT OF PILOT)
* **Mengapa Dikeluarkan?**
  - Menghubungkan data kemiskinan dan kerentanan warga kelurahan dengan penargetan kampanye politik elektoral caleg/partai melanggar etika tata kelola dan berisiko tinggi melanggar **UU Pemilu No. 7/2017** serta **UU PDP**.
  - Ruang Dewan/Pengusul diisolasi hanya untuk melihat **data agregat** (misal: "Program Sembako RW 03 terserap 18 dari 20 paket"), tanpa boleh menarik profil nama atau nomor kontak pemilih.

### 4.4 Model 4: Transaksi Pedagang & Monetisasi Data (DIKELUARKAN / OUT OF PILOT)
* **Mengapa Dikeluarkan?**
  - Menarik komisi (*take-rate*) dari warung kelontong atau memperjualbelikan data kebiasaan belanja bansos warga melanggar mandat pilot pengabdian sosial. Alur transaksi pedagang dibekukan dari pilot 100 warga.

---

## 5. SPESIFIKASI LENGKAP MODEL 2: ALUR BANTUAN PENGANTARAN

### 5.1 Siklus Hidup Status (Finite State Machine)
```
[WARGA] Mengajukan Klaim ──► SUBMITTED
                                │
[OPERATOR] Verifikasi Manual    │
                                ▼
                             APPROVED (Hak Bantuan Terkunci)
                                │
[WARGA] Memilih Metode          │
      ├─────────────────────────┴─────────────────────────┐
      ▼                                                   ▼
PICKUP_SCHEDULED (Ambil di Posko)             DELIVERY_REQUESTED (Minta Diantar)
      │                                                   │
      │                                     [OPERATOR] Cek Throttle Cap (5/hari)
      │                                                   ├─ Melebihi Cap ──► DELIVERY_QUEUED
      │                                                   └─ Kuota Aman  ──► DELIVERY_ASSIGNED
      │                                                                             │
      │                                                                  [KADER] Berangkat
      │                                                                             │
      │                                                                             ▼
      │                                                                        DISPATCHED
      │                                                                             │
      │                                                                 [KADER] Tiba di Rumah
      │                                                                             │
      │                                                                             ▼
      └─────────────────────────────────┬──────────────────────────────────► HANDED_OVER
                                        │                                           │
                                        │ Kendala Lapangan (Alamat kosong / sakit)  ▼
                                        └──────────────────────────────► DELIVERY_FAILED_REATTEMPT
                                                                                    │
                                                                           [WARGA] Konfirmasi
                                                                                    │
                                                                                    ▼
                                                                                CONFIRMED
```

### 5.2 Aturan Non-Negosiasi Model 2
1. **Hak Bantuan Terjamin (`is_benefit_guaranteed = TRUE`):**
   Pilihan penyerahan (`pickup` atau `delivery`) tidak boleh membatalkan atau menurunkan status persetujuan klaim. Jika pengantaran antre (*queued*) atau gagal diantar karena warga sedang berobat (*delivery_failed_reattempt*), barang bantuan tetap milik warga tersebut dan dilarang dialihkan ke orang lain.
2. **Kapasitas Pengantaran Kader:**
   - Dibatasi maksimal **5 paket per hari per RT** (mengacu pada kemampuan kader ibu-ibu PKK berjalan kaki membawa beban sembako 5-10 kg).
   - Jika ada 8 permintaan pengantaran di RT 01 pada tanggal yang sama, sistem secara otomatis menerima 5 paket untuk hari tersebut dan menggeser 3 paket sisanya ke antrean hari berikutnya (`DELIVERY_QUEUED`).
3. **Pencatatan Tindakan Petugas (`officer_action_logs`):**
   Setiap perubahan status dari `SUBMITTED` hingga `CONFIRMED` mencatat: ID Petugas/Kader, Waktu Riil, Titik Koordinat Posko, dan Catatan Faktual.

---

## 6. ARSITEKTUR HIDRAULIK PIPA & RUANG MAINTENANCE

Sistem hidraulik analogi Russell telah diterjemahkan menjadi arsitektur perangkat lunak operasional:

### 6.1 Rincian 5 Komponen Hidraulik di Kode
1. **Keran Utama (Circuit Breaker):**
   - **Variabel:** `valves.isPaused: boolean`, `valves.pauseReason: string`.
   - **Fungsi:** Mengunci seketika pendaftaran klaim baru dan penugasan pengantaran. Digunakan saat posko mendeteksi anomali fisik (misal: truk pengangkut beras terlambat datang atau terjadi kegaduhan warga di balai RW).
   - **Metode Repositori:** `repository.toggleCircuitBreaker(paused, reason)`.
2. **Keran Tekanan (Throttle Cap):**
   - **Variabel:** `valves.dailyDeliveryCapPerRt: number` (Default: 5).
   - **Fungsi:** Membatasi debit antaran harian per-RT agar kader tidak kelelahan.
   - **Metode Repositori:** `repository.setDailyDeliveryCap(cap)`.
3. **Motor Jet Pump (Emergency Buffer Booster):**
   - **Variabel:** `valves.emergencyBufferStock: number` (Seed: 15 paket).
   - **Fungsi:** Menyedot cadangan logistik darurat LPM yang tersimpan di posko kelurahan untuk disuntikkan langsung ke kuota program aktif ketika kuota sumur dewan kering.
   - **Metode Repositori:** `repository.activateJetPump(amount, programId, reason)`.
4. **Kuras Pipa (Pipeline Purge & Flush):**
   - **Ambang Batas Waktu:** 24 jam, 48 jam, atau 72 jam (Standar: 72 jam).
   - **Fungsi:** Membatalkan secara otomatis voucher/klaim yang disetujui tetapi tidak kunjung diambil atau dikonfirmasi oleh warga dalam 3 hari, sehingga kuota kembali mengalir ke warga miskin lainnya yang membutuhkan.
   - **Metode Repositori:** `repository.flushExpiredVouchers(hoursThreshold)`.
5. **Katup Sekat RT (Zone Isolation Valve):**
   - **Variabel:** `valves.isolatedRts: string[]`.
   - **Fungsi:** Mengarantina RT tertentu (misal: RT 02 terendam banjir atau sedang ada perselisihan kepengurusan) sehingga distribusi ke RT 02 ditahan sementara tanpa mematikan penyaluran di RT 01, RT 03, dan RT 04.
   - **Metode Repositori:** `repository.toggleIsolateRt(rtId, isolate, reason)`.

### 6.2 Ruang Maintenance Cockpit (`/darabaru/maintenance`)
- Terpasang di [`E:\darabaru\app\src\main.tsx`](file:///E:/darabaru/app/src/main.tsx).
- Dilengkapi dengan kartu kontrol interaktif, indikator status hidup (*MENGALIR NORMAL* vs *TERKUNCI*), notifikasi visual, dan **Log Tindakan Bengkel (Audit Trail)** yang menampilkan riwayat setiap pemutaran keran dan penyalaan pompa.

---

## 7. TAKSONOMI TABEL DATA STANDAR 2026

Untuk memastikan rancang bangun database jangka panjang berstandar enterprise 2026 dan patuh regulasi:

```
┌────────────────────────────────────────────────────────────────────────┐
│                        TAKSONOMI DATABASE 2026                         │
├──────────────────────────┬─────────────────────────────────────────────┤
│ 1. Master Tables         │ Reference data stabil (RT/RW, Kriteria)     │
│ 2. Transactional Tables  │ Mutasi dinamis (Claims, Deliveries)         │
│ 3. Immutable Ledger      │ WORM (Append-Only) mutasi saldo & log pipa  │
│ 4. PII Vault Tables      │ Tabel enkripsi terisolasi NIK & Rekam Medis │
│ 5. Temporal Tables       │ Time-travel history desil ekonomi warga     │
│ 6. Projection (CQRS)     │ Materialized views siap saji untuk dashboard│
│ 7. Outbox / Inbox        │ Antrean pesan WA asinkron & offline sync    │
│ 8. Quarantine / DLQ      │ Penampung data klaim rusak/anomali          │
└──────────────────────────┴─────────────────────────────────────────────┘
```

---

## 8. ANATOMI BACKEND UTUH ("SISTEM SEBAGAI RUMAH")

1. **Pagar & Pos Satpam (API Gateway & Security):** Rate limiting dinamis (maksimal 10 request/menit untuk form klaim), proteksi bot joki bansos, isolasi peran RBAC.
2. **Ruang Tamu & Resepsionis (Controllers & Input DTO):** Validasi format NIK 16 digit Kemendagri, kompresi otomatis foto survei kader (<500 KB WebP), pembersihan script jahat (anti-XSS).
3. **Dapur & Ruang Mesin (Business Services & State Machine):** Mengunci alur sekuensial Model 2, penjaminan hak warga (`is_benefit_guaranteed`).
4. **Kulkas Cepat Saji (In-Memory Cache / Redis):** Menampung data sisa kuota dan referensi wilayah agar database tidak macet saat ribuan warga membuka HP serentak.
5. **Kurir Belakang Rumah (Message Broker & Outbox Worker):** Pengiriman notifikasi WhatsApp gateway di latar belakang, serta mekanisme *offline-first sync* jika kader berada di titik *blank spot* sinyal.
6. **Sekring MCB & CCTV Rumah (Observability & Circuit Breaker):** Pemantauan kesehatan server, logging terstruktur JSON, sekring trip otomatis bila API eksternal gagal >50%.
7. **Brankas Tahan Api (KMS Secrets Vault & PII Encryption):** Kunci enkripsi NIK terpisah dari kode, pemisahan tabel identitas asli dengan token acak (*tokenization*).
8. **Tukang Bersih-Bersih Otomatis (Cron Jobs):** Rutinitas subuh: pengurasan voucher hangus >72 jam, pembersihan tabel sementara, dan kalkulasi awal rekapitulasi tugas kader harian.

---

## 9. KONDISI EKSISTING KODE & PENGUJIAN (`E:\darabaru\app`)

### 9.1 Berkas Sumber Utama:
* **[`E:\darabaru\app\src\data.ts`](file:///E:/darabaru/app/src/data.ts):**
  * Tipe: `ValveState`, `MaintenanceLog`, `Claim`, `Program`, `Fulfillment`.
  * Inisialisasi: `valves` terpasang di `seed`.
  * Repositori: 5 metode hidraulik aktif, validasi throttle dan pause terintegrasi pada `createClaim` dan `planDelivery`.
  * Backward Compatibility: `repository.read()` otomatis menambal state `valves` jika membaca data simulasi lama di browser tanpa menghapus data klaim yang sudah dibuat.
* **[`E:\darabaru\app\src\main.tsx`](file:///E:/darabaru/app/src/main.tsx):**
  * Rute: `/darabaru/maintenance` terdaftar di bawah `Operator()`.
  * Komponen: `MaintenanceCockpit` dengan 5 kartu hidraulik + log bengkel.
  * Navigasi: Ikon `Wrench` terpasang di sidebar `darabaru` dan kartu pintas di `OperatorHome`.
* **[`E:\darabaru\Master_tabel_darabaru\09_transaksi_terpadu\SKEMA_DATABASE_TERPADU.sql`](file:///E:/darabaru/Master_tabel_darabaru/09_transaksi_terpadu/SKEMA_DATABASE_TERPADU.sql):**
  * Skema PostgreSQL berisi 8 tabel terpadu, termasuk tabel `delivery_tasks` dan `officer_action_logs`.

### 9.2 Status Pengujian:
- **Build Status:** Perintah `npm run build` di direktori `E:\darabaru\app` berjalan **sukses tanpa peringatan (Clean Build in 3.68s)**.
- **Server Dev:** Berjalan aktif di port 5173 (`http://localhost:5173`).
- **Verifikasi Endpoint:** Kueri HTTP ke `http://localhost:5173/darabaru/maintenance` mengembalikan status **HTTP 200 OK**.

---

## 10. PANDUAN EKSEKUSI & INSTRUKSI UNTUK AGEN PENERUS

Bagi agen cerdas yang melanjutkan pekerjaan ini di sesi baru:

### A. Direktif Doktrin Proyek (Wajib Dipatuhi)
1. **Patuhi Batasan Pilot 100:** Jangan pernah mengaktifkan kembali Model 1 (skoring otomatis), Model 3 (kampanye politik), atau Model 4 (monetisasi pedagang). Tetap fokus pada **Model 2 (Alur Pengantaran)** dan **Ruang Kendali Pipa Hidraulik**.
2. **Kepatuhan UU PDP No. 27/2022:** Data warga tidak boleh dibuka sembarangan ke antarmuka Dewan/Pengusul. Semua data dewan wajib bersifat agregat.
3. **Integritas Hidraulik:** Jangan mengubah saldo atau kuota secara langsung tanpa melalui fungsi repositori yang mencatat log mutasi/log bengkel.

### B. Daftar Tugas Prioritas Lanjutan (Next Tasks):
1. **Prioritas 1 — Implementasi PII Vault & Masking NIK:**
   - Pisahkan tabel identitas warga di skema SQL menjadi `citizen_identities` (berisi NIK asli terenkripsi) dan `citizen_profiles` (hanya `citizen_token`).
   - Pastikan pada tampilan kader pengantar di `main.tsx`, NIK warga selalu dimasking menjadi `3671**********0001`.
2. **Prioritas 2 — Simulasi Offline-First Sync untuk Kader:**
   - Tambahkan mekanisme penampungan status pengantaran di `localStorage`/`IndexedDB` saat status koneksi browser offline (`navigator.onLine === false`).
   - Saat online kembali, sistem otomatis melakukan flushing data antaran yang tertunda.
3. **Prioritas 3 — Automasi Cron Pukul 00.00 untuk Kuras Pipa:**
   - Saat ini `flushExpiredVouchers(72)` dipicu secara manual via tombol di Ruang Maintenance. Rakit timer/cron simulasi di `data.ts` agar voucher menggantung >72 jam otomatis dikuras saat pergantian tanggal sistem.

---
*Dokumen ini dirancang sebagai rujukan definitif yang lengkap dan mandiri. Agen penerus dapat langsung membaca dokumen ini untuk memahami seluruh riwayat, logika, dan arah pengembangan tanpa kehilangan konteks apa pun.*
