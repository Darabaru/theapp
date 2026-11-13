# 🚰 SISTEM KATUP, POMPA JET, DAN RUANG KENDALI BENGKEL (MAINTENANCE)

> **ARSIP KONSEP — TIDAK AKTIF DALAM PILOT MODEL 2.** Tombol jeda klaim, isolasi RT, injeksi stok, dan pembatalan otomatis yang dijelaskan di bawah telah dikeluarkan dari aplikasi aktif. Rancangan ini belum memiliki persediaan fisik terverifikasi, kontrol akses backend, atau transaksi atomik. Untuk alur yang berlaku, baca [spesifikasi Model 2](SPESIFIKASI_ALUR_BANTUAN_PENGANTARAN_MODEL_2.md) dan [SQL pilot](../../../sql/001_pilot_100_schema.sql).
### *Arsitektur Pengendali Tekanan Aliran Logistik DaraBaru Pilot 100*
### *Direktori: `E:\darabaru\Master_tabel_darabaru\09_transaksi_terpadu\`*
### *Perancang: Russell ("Sekretarus") - Pilot Ground Control*

---

## 1. FILOSOFI HIDROLIKA SISTEM (*SYSTEM PLUMBING METAPHOR*)

Aliran bantuan tidak boleh dibiarkan mengalir liar tanpa kendali. Terlalu banyak permintaan tanpa pembatasan akan **memecahkan pipa** (kader kelelahan, stok posko jebol, sengketa antar-warga). Sebaliknya, ketiadaan pasokan saat warga darurat lapar akan **membuat pipa kering**.

Untuk mengontrol dinamika ini, sistem DaraBaru dilengkapi 3 instrumen mekanis:
1. **Sistem Keran (*Valves & Flow Regulators*):** Mengatur debit harian dan pemutus arus darurat (*circuit breaker*).
2. **Motor Jet Pump (*Emergency Booster & Reserve Injection*):** Pompa injeksi cadangan saat pasokan reguler seret.
3. **Ruang Maintenance (*Operational Cockpit & Isolation Chamber*):** Tempat operator mengisolasi kebocoran dan menguras endapan data.

---

## 2. DIAGRAM ALIRAN & KATUP PENGENDALI

```mermaid
flowchart TD
    subgraph SUMBER["1. Tangki Pasokan (Sumber Daya Funder / Dewan)"]
        S1["Komitmen Bantuan Reguler (100 Paket)"]
        S2["Tangki Penyangga Darurat LPM (15 Paket Buffer)"]
    end

    subgraph KERAN_UTAMA["2. Keran Pemutus Arus (Circuit Breaker)"]
        CB{"Status Keran:<br>isPaused?"}
        S1 --> CB
    end

    CB -->|TUTUP / PAUSED| STOP["ALIRAN DIBEKUKAN SEMENTARA<br>(Tampilkan Pesan Perawatan ke Warga)"]
    CB -->|BUKA / NORMAL| THROTTLE["KERAN TEKANAN (Flow Regulator)"]

    subgraph THROTTLE["3. Pengatur Tekanan Harian (Admission Control)"]
        CAP{"Cek Beban Hari Ini:<br>Permintaan < dailyDeliveryCapPerRt (5/hari)?"}
        CAP -->|Ya (Tekanan Aman)| OK_DELIVERY["Alirkan ke DELIVERY_ASSIGNED"]
        CAP -->|Penuh (Kelebihan Beban)| OVERFLOW["KATUP PELEPAS BEBAN:<br>Alihkan ke DELIVERY_QUEUED<br>atau Ambil Mandiri Berjadwal"]
    end

    subgraph JET_PUMP["4. Motor Jet Pump (Pompa Pendorong Air Kering)"]
        DRY{"Pasokan Dewan Habis &<br>Ada Warga Kritis?"}
        DRY -->|Nyalakan Jet Pump| PUMP["Pompa Injeksi 5 Paket dari Tangki Penyangga (S2)"]
        PUMP --> OK_DELIVERY
    end

    subgraph KURAS["5. Katup Kuras Pipa (Drain & Flush Valve)"]
        EXP["Klaim Tak Diambil > 48 Jam (Endapan Pipa)"] --> FLUSH["FLUSH VALVE:<br>Klaim Dibatalkan Otomatis,<br>Stok Kembali ke Tangki Reguler"]
    end
```

---

## 3. SPESIFIKASI RINCI 3 INSTRUMEN MEKANIS

### A. SISTEM KERAN (*VALVES & FLOW REGULATORS*)
1. **Keran Pemutus Arus (*Emergency Circuit Breaker*):**
   * **Parameter:** `valves.isPaused` (`BOOLEAN`), `valves.pauseReason` (`TEXT`).
   * **Fungsi:** Membekukan seluruh pengajuan klaim baru seketika jika terjadi anomali (cuaca ekstrem, stok posko basah, atau sengketa).
   * **Respon Warga:** PWA menampilkan pesan ramah: *"Layanan klaim sedang dijeda sejenak untuk pemeliharaan posko. Hak bantuan warga terdaftar tetap aman."*
2. **Keran Pengatur Tekanan Debit (*Daily Delivery Cap*):**
   * **Parameter:** `valves.dailyDeliveryCapPerRt` (Default: `5` pengantaran/RT/hari).
   * **Fungsi:** Mencegah satu kader dibebani lebih dari 5 pengantaran door-to-door per hari.
   * **Respon Sistem:** Jika kuota harian tercapai, keran pengantaran hari ini otomatis menutup dan mengalirkan warga ke opsi besok hari atau penugasan bertahap.
3. **Katup Isolasi Teritorial (*Zone Isolation Valve*):**
   * **Parameter:** `valves.isolatedRts` (Array RT yang dibekukan, misal: `["RT 03"]`).
   * **Fungsi:** Mengisolasi 1 RT yang sedang bermasalah tanpa mengganggu pelayanan warga di RT 01, 02, dan 04.

---

### B. MOTOR JET PUMP (*EMERGENCY BUFFER BOOSTER*)
1. **Tangki Penyangga LPM (*Emergency Buffer Stock Pool*):**
   * **Parameter:** `valves.emergencyBufferStock` (Default: `15` paket sembako cadangan).
   * **Fungsi:** Cadangan fisik mandiri yang dikuasai operator/LPM (tidak terikat janji caleg).
2. **Penyalaan Pompa (*Jet Pump Activation*):**
   * **Trigger:** Ketika kuota program reguler telah habis (`remaining_quota = 0`), sementara ada warga lansia kritis atau balita stunting darurat yang belum terlayani.
   * **Aksi Operator:** Operator menekan tombol *"Nyalakan Jet Pump (+5 Paket Darurat)"*. Sistem mentransfer 5 paket dari tangki penyangga ke kuota program aktif dan mencatat log audit: *"Jet pump diaktifkan untuk intervensi lansia darurat RT 01"*.

---

### C. RUANG KENDALI BENGKEL (*MAINTENANCE COCKPIT*)
Disediakan rute khusus operator: **`/darabaru/maintenance`**:
1. **Pembersih Endapan (*Pipeline Drain & Flush*):**
   * Mendeteksi voucher yang mengendap $> 48$ jam tanpa konfirmasi penjemputan.
   * Tombol *"Kuras Pipa (Flush)"* melepaskan kuota tersebut kembali ke kolam stok aktif agar bisa dimanfaatkan warga lain yang membutuhkan.
2. **Rekam Jejak Bengkel (*Maintenance Audit Log*):**
   * Setiap kali keran diputar, jet pump dinyalakan, atau pipa diisolasi, sistem mencatat: `id`, `action`, `actor`, `timestamp`, dan `notes`.
   * Memastikan transparansi mutlak saat audit operasional.
