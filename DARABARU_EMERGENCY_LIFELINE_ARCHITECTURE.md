# 🚨 ARSITEKTUR KOMUNIKASI DARURAT & JARINGAN MESH OFFLINE DARABARU
### SISTEM TANGGAP DARURAT HIPERLOKAL, DISPATCH MULTI-TIER, & HYBRID LORAWAN-TO-INTERNET LIFELINE BRIDGE

**Sistem:** Platform DaraBaru (Pilar Ketahanan Komunitas / Community Resilience Engine)  
**Kelurahan Sasaran:** Cipondoh Indah (Pilot Proving Ground) -> Skalabilitas 104 Kelurahan Kota Tangerang  
**Prinsipal Arsitektur:** Russell (Sekretarus / Konsultan IT & Manajemen Kedaulatan)  
**Klasifikasi Berkas:** Dokumen Arsitektur Teknis & Operasional Resmi DaraBaru  
**Lokasi File:** `E:\darabaru\DARABARU_EMERGENCY_LIFELINE_ARCHITECTURE.md`  

---

## 1. LATAR BELAKANG & TUJUAN STRATEGIS

Aplikasi komunitas yang hanya bekerja saat koneksi internet 4G/5G menyala adalah sistem yang rapuh. Pada skenario bencana nyata (banjir besar di Cipondoh, gardu listrik PLN padam massal, menara BTS seluler kehilangan pasokan listrik/down, atau gangguan jaringan kritis), kebutuhan warga terhadap bantuan darurat justru melonjak ke titik tertinggi.

Dokumen ini mendefinisikan arsitektur sistem tanggap darurat DaraBaru yang bekerja pada **dua lapis kondisi**:
1. **Kondisi Normal / Ada Internet:** Panggilan darurat hierarkis kepolisian, medis/ambulans kota, dan dispatch otomatis tombol SOS Lansia via WhatsApp Business API & Telephony Gateway.
2. **Kondisi Bencana / Grid-Down Blackout (Internet Mati Total):** Komunikasi darurat berbasis radio paket nirkabel otonom (Bluetooth Low Energy Mesh + Long Range Radio / LoRaWAN 915 MHz), dijembatani oleh simpul mandiri bertenaga surya (*Rumah DaraBaru Gateway*) ke jaringan luar yang tidak terdampak.

---

## 2. HIERARKI OPERASIONAL DISPATCH KEPOLISIAN & MEDIS

Agar tombol darurat tidak memicu kebingungan operasional di lapangan, sistem DaraBaru memetakan eskalasi ke 3 tingkat otoritas:

```
                  ┌─────────────────────────────────────────────────────────┐
                  │          HIERARKI TANGGAP DARURAT KOTA TANGERANG        │
                  └─────────────────────────────────────────────────────────┘
                                               │
      ┌────────────────────────────────────────┴────────────────────────────────────────┐
      ▼                                                                                 ▼
[ JALUR KEPOLISIAN & KEAMANAN ]                                             [ JALUR MEDIS, AMBULANS & BENCANA ]
---------------------------------                                           -----------------------------------
Tingkat 1: Bhabinkamtibmas Cipondoh Indah                                   Tingkat 1: Siaga Medis RW & Puskesmas Cipondoh
(Respon cepat 5-10 menit, Babinsa & Satgas Ketertiban)                      (Kader Posyandu, Nakes Kelurahan, Ambulans Puskesmas)

Tingkat 2: SPKT Polsek Cipondoh                                             Tingkat 2: Call Center 112 (Tangerang Siaga)
(Telp: 021-55752110 / Jl. KH. Hasyim Ashari No. 85)                         (Layanan Bebas Pulsa Pemkot Tangerang 24 Jam)
• Unit Patroli Sabhara & Reskrim sektor Poris-Cipondoh                      • Armada Ambulans Gratis Dinas Kesehatan & BPBD

Tingkat 3: Call Center 110 (Polres Metro Tangerang Kota)                    Tingkat 3: IGD RSU Kabupaten Tangerang & RSUD Kota Tangerang
(Sentra Komando Kepolisian Resor Kota Tangerang)                            (Rujukan Trauma Center & Bencana Skala Besar)
```

---

## 3. SPESIFIKASI FITUR: TOMBOL DARURAT "SOS LANSIA" (1-CLICK RED BUTTON)

Tombol darurat dirancang khusus untuk warga rentan (khususnya lansia usia >60 tahun atau warga dengan riwayat sakit darurat):

### 3.1 UX/UI Interaction
- **Ukuran Display:** Memakan 40% area layar bawah ponsel dengan warna Merah Kontras (#DC2626) dan font besar terbaca jelas.
- **Mekanisme Pemicu (*Safety Hold*):** Mencegah ketidaksengajaan (*pocket dial*) dengan menahan tombol selama **2 detik** (disertai haptic feedback getaran kontinyu & visual countdown melingkar).
- **Silent Distress Mode:** Menekan tombol power ponsel 4x berturut-turut memicu pengiriman sinyal SOS darurat tanpa menyalakan layar ponsel.

### 3.2 Automated Telemetry Dispatch Payload
Saat tombol aktif, aplikasi otomatis membungkus data berikut dalam satu paket kompresi JSON (hanya berukuran ~120 byte):
```json
{
  "sos_id": "SOS-CPD-20261105-0012",
  "timestamp": 1793836800,
  "nik": "367104XXXXXXXXXX",
  "patient_name": "Ibu Maimunah (Lansia RW 03)",
  "gps_lat": -6.182412,
  "gps_lng": 106.674910,
  "emergency_profile": {
    "blood_type": "B+",
    "chronic_illness": ["Hipertensi", "Diabetes"],
    "home_address": "Jl. Poris Indah Blok C No. 14, RT 02/03"
  },
  "emergency_contacts": ["+6281234567890", "+6281987654321"]
}
```

### 3.3 Rute Distribusi Sinyal:
1. **WhatsApp Broadcast Otomatis:** Mengirim link Google Maps dan profil lansia ke grup WhatsApp RT/RW dan nomor pribadi Bhabinkamtibmas.
2. **Push Notification High-Priority:** Membunyikan sirine darurat pada ponsel Satgas Ketertiban / Pengurus LPM Cipondoh Indah yang terdekat dari radius GPS korban.
3. **Panggilan Otomatis PSTN/VoIP:** Menghubungkan langsung ke Call Center 112 Tangerang Siaga jika tidak ada konfirmasi pengurus dalam 60 detik.

---

## 4. TEKNOLOGI GRID-DOWN OFFLINE MESH & HYBRID GATEWAY BRIDGE

Pertanyaan arsitektural inti:  
> *"Dapatkah warga di Cipondoh Indah yang mengalami pemadaman listrik total (tanpa sinyal internet GSM/Wi-Fi) saling berkirim pesan secara seamless dengan keluarga di luar Cipondoh Indah yang memiliki internet normal, melalui ruang obrolan (chat) aplikasi DaraBaru yang sama?"*

**Jawaban:** **BISA SECARA PENUH.** Solusinya adalah arsitektur **Hybrid LoRaWAN-to-Internet Gateway Lifeline Bridge**.

### 4.1 Diagram Alur Komunikasi Hybrid (Blackout vs Online)

```
===================================================================================================
[ ZONA 1: WILAYAH BLACKOUT TOTAL (CIPONDOH INDAH) ]              [ CLOUD & ZONA INTERNET NORMAL ]
===================================================================================================

[ HP Warga A (Cipondoh Indah) ]                                  [ HP Warga B (Jakarta/Tangerang Lain) ]
  • Mode: OFFLINE                                                  • Mode: ONLINE
  • UI: Aplikasi DaraBaru (Chat Room)                              • UI: Aplikasi DaraBaru (Chat Room)
  • Transmisi: Bluetooth Low Energy (BLE)                          • Transmisi: 4G / 5G / Fiber Optic Wi-Fi
               │                                                                 │
               ▼                                                                 │
[ Node Radio LoRa Portabel / Rumah Warga ]                                       │
  • Frekuensi: 915 MHz (Chirp Spread Spectrum)                                   │
  • Jangkauan: 3 - 5 KM radius perkotaan                                         │
               │                                                                 │
               ▼ (Transmisi Paket Radio Udara)                                   │
┌──────────────────────────────────────────────────────────┐                     │
│    GATEWAY "RUMAH DARABARU" (POS KOMANDO RW 03 / RW 08)  │                     │
│    • Catu Daya: Panel Surya 20W + Aki Kering 12V 7Ah     │                     │
│    • Hardware: ESP32 LoRa SX1262 Gateway Hub             │                     │
│    • Backhaul: 2G/4G Cellular Standby / Long-Range WiFi  │                     │
└─────────────────────────────┬────────────────────────────┘                     │
                              │ (Bridge MQTT over TCP/IP)                        │
                              ▼                                                  │
                ┌───────────────────────────┐                                    │
                │   DARABARU CLOUD SERVER   │ ◄──────────────────────────────────┘
                │   (Broker MQTT & Database)│ (Pesan diterima & dialirkan normal)
                └───────────────────────────┘
```

### 4.2 Spesifikasi Perangkat Keras Simpul Mandiri (Rumah DaraBaru Gateway)
Setiap simpul gerbang darurat (*Emergency Gateway Node*) dipasang pada atap Rumah DaraBaru / Pos RW dengan Bill of Materials (BOM) sangat terjangkau:
1. **Mikrokontroler & Transceiver:** ESP32 TTGO T-Beam / Heltec WiFi LoRa 32 (Chip SX1262 915 MHz) — *Biaya: ±Rp 180.000*.
2. **Antena Radio Eksternal:** Antena Fiberglass Omni-directional 915 MHz 5.8 dBi (tinggi tiang 6 meter) — *Biaya: ±Rp 150.000*.
3. **Catu Daya Otonom (Anti Mati Lampu):** Panel Surya Polikristalin 20 Watt Peak (WP) + Solar Charge Controller PWM 10A + Aki Kering Sepeda Motor 12V 7Ah (Mampu menyalakan node non-stop 7 hari tanpa matahari) — *Biaya: ±Rp 320.000*.
4. **Modul Cadangan Seluler (Dual Backhaul):** SIMCom SIM800L / A7670C (Fallback 2G/4G jika kabel fiber optic putus) — *Biaya: ±Rp 110.000*.
5. **Total Biaya per Gateway Titik:** **±Rp 760.000** per simpul (sangat efisien dibiayai dana operasional kas kelurahan atau CSR).

---

## 5. USER EXPERIENCE (UX) & STATE MANAGEMENT APLIKASI DARABARU

Pengguna tidak perlu memahami frekuensi radio atau protokol TCP/IP. Aplikasi DaraBaru menangani transmisi secara cerdas (*Seamless Protocol Switching*):

```
┌─────────────────────────────────────────────────────────┐
│                      DARABARU CHAT                      │
│ ◄ Kembali    Ruang Darurat: Keluarga Ibu Maimunah       │
│ Status: [📡 TERSAMBUNG VIA RADIO LORA RUMAH DARABARU]  │
├─────────────────────────────────────────────────────────┤
│                                                         │
│ [Warga B - Jakarta] (14:02) [Jaringan 4G]               │
│ "Halo Ibu, di Cipondoh listrik mati ya? Ibu aman?"     │
│                                                         │
│ [Warga A - Cipondoh] (14:04) [Radio LoRa Darurat]       │
│ "Aman nak, listrik padam tapi lampu darurat nyala.      │
│  Ibu sudah minum obat. Bhabinkamtibmas baru patroli."   │
│                                                         │
├─────────────────────────────────────────────────────────┤
│ [Ketik pesan darurat...]                          [KIRIM]│
└─────────────────────────────────────────────────────────┘
```

### Logika Aplikasi:
1. **Deteksi Koneksi Otomatis:**
   - Aplikasi memeriksa *heartbeat* ke server DaraBaru tiap 5 detik.
   - Jika internet aktif -> Pesan dikirim lewat WebSocket / HTTPS biasa (Status: `Online`).
   - Jika internet mati -> Aplikasi otomatis mencari beacon Bluetooth dari dongle LoRa saku atau radio warga terdekat (Status berubah: `[Radio LoRa Darurat]`).
2. **Karakter Pesan:**
   - Karena keterbatasan bandwidth LoRa (hanya 500 bps - 5 kbps), protokol membatasi pesan dalam mode radio darurat berupa **Teks Murni (Maksimal 180 karakter)** dan koordinat angka. Foto dan video otomatis di-*queue* hingga internet normal kembali.

---

## 6. JADWAL IMPLEMENTASI KE DALAM SPRINT DARABARU

| Tahap | Aktivitas Utama | Output |
|---|---|---|
| **Fase 1 (Software Native)** | Integrasi Tombol SOS Lansia, Call Center 110/112, & Telephony API WhatsApp | Modul Darurat v1 di App DaraBaru |
| **Fase 2 (Hardware Lab)** | Uji coba 2 unit ESP32 SX1262 LoRa via Bluetooth Mobile App (Meshtastic Open Protocol) | Prototipe P2P Chat 3 KM Poris |
| **Fase 3 (Pilot Gateway)** | Pemasangan 1 Gateway Bertenaga Surya di Rumah DaraBaru RW 03 Cipondoh Indah | Bridging LoRa-to-MQTT Server |
| **Fase 4 (Standardisasi Kota)** | Replikasi 1 Gateway di tiap 104 Kelurahan Kota Tangerang | Jaringan Komunikasi Darurat Sipil Mandiri |

---
*Dokumen ini merupakan bagian integral dari spesifikasi teknis dan produk Platform DaraBaru.*
