# Spesifikasi alur bantuan pengantaran — Model 2

**Status:** rancangan aktif untuk prototipe pilot tiga pihak. Belum siap untuk penyaluran nyata. Acuan data tunggal: [skema pilot](../../sql/001_pilot_100_schema.sql). Aplikasi di `../../app` hanya simulasi lokal.

## Aturan pokok

1. Petugas DaraBaru memutuskan klaim menurut kriteria program yang diumumkan dan kuota yang tersedia. Pengantaran dipilih setelah klaim disetujui. Pilihan cara serah terima tidak mengubah kelayakan.
2. Klaim yang disetujui tetap tercatat ketika pengantaran mengantre, gagal pada percobaan pertama, atau dijadwalkan ulang. Batas waktu tinjau antrean adalah target operasional 24 jam; petugas perlu eskalasi jika terlewat.
3. Warga dapat meminta pengantaran apabila program menyediakannya. Tidak perlu mengisi kategori diagnosis, disabilitas, atau informasi kesehatan untuk membuka pilihan ini.
4. Kapasitas rancangan adalah paling banyak 10 tugas berstatus ditugaskan atau dalam perjalanan per tanggal. Pada backend, pemeriksaan kapasitas dan penugasan harus terjadi dalam satu transaksi terkunci.
5. Saat antre, warga dapat menunggu atau memilih pengambilan di titik DaraBaru oleh dirinya atau perwakilan yang ditunjuk. Perubahan pilihan dicatat.
6. Setiap perubahan oleh petugas mencatat aktor, waktu, tindakan, dan alasan faktual. Foto penyerahan tidak diwajibkan secara bawaan. Bukti yang diperlukan dan masa simpannya ditetapkan sebelum pilot nyata.
7. Satu klaim disetujui mencadangkan satu paket fisik. Operator DaraBaru mencatat penerimaan paket dan serah terima; stok harus dapat direkonsiliasi dengan sumber dukungan dan klaim.
8. Pembatalan klaim disetujui adalah pengecualian manual: setelah 14 hari sejak persetujuan dan tiga upaya kontak gagal pada hari berbeda, pemeriksa dapat membuka tinjauan. Email gagal memerlukan upaya layanan langsung atau kanal lain. Pemberitahuan yang berhasil disampaikan membuka tujuh hari masa keberatan; klaim dan reservasi tetap aktif sampai putusan akhir. Paket yang keluar dari posko harus kembali sebelum reservasi dilepas. Tidak ada pembatalan otomatis.

## Status

Keputusan klaim: `submitted → approved | rejected`. Status penyerahan disimpan terpisah pada `fulfillments.status`.

```text
approved → pickup_scheduled → handed_over → confirmed
         → delivery_requested → delivery_assigned → dispatched → handed_over → confirmed
                              ↘ delivery_queued → delivery_assigned
                              ↘ delivery_queued → pickup_scheduled (pilihan warga)
                                                   dispatched → delivery_failed_reattempt → delivery_assigned | delivery_queued
```

Penolakan klaim memerlukan alasan. Konfirmasi penerimaan dilakukan warga. Keluhan dapat diajukan pada tahap mana pun dan ditinjau petugas.

## Pemetaan data

| Data | Fungsi |
|---|---|
| `claims` | Keputusan dan alasan kelayakan; satu klaim per warga per program. |
| `fulfillments` | Satu pilihan penyerahan dan status sumber tunggal per klaim disetujui. |
| `delivery_tasks` | Penugasan, tanggal, jumlah percobaan, dan batas tinjau untuk pengantaran saja. Satu tugas per penyerahan. |
| `delivery_capacity_days` | Batas dan hitungan tugas terjadwal per tanggal; baris ini dikunci saat penugasan. |
| `program_stock_movements` | Penerimaan, koreksi, dan penyerahan satuan manfaat fisik untuk rekonsiliasi. |
| `command_idempotency` | Mencegah perintah berulang mencatat penyerahan atau pelepasan kuota dua kali. |
| `claim_contact_attempts`, `claim_cancellation_reviews` | Jejak kontak, tinjauan manual, pemberitahuan, keberatan, dan finalisasi pembatalan. |
| `officer_action_logs` | Riwayat tindakan petugas yang append-only. |
| `claim_events`, `audit_events` | Perubahan klaim dan audit umum. |

`delivery_tasks` mengacu ke `fulfillments(id)`; tabel `claimed_vouchers`, `users_merchants`, `users_kader`, serta DAUN pada SQL arsip tidak digunakan. Tidak ada kolom `is_benefit_guaranteed`: hak yang dicadangkan direpresentasikan oleh klaim disetujui, kuota program, dan jejak transaksi. Implementasi backend wajib menjaga kesesuaian tiga hal tersebut secara atomik.

## Batas verifikasi

Prototipe menyimpan contoh di `localStorage`, sehingga simulasi kapasitas dan jejak tindakan tidak tahan terhadap akses serentak atau manipulasi. Sebelum penggunaan nyata: API dengan autentikasi dan otorisasi per peran, reservasi kuota atomik, batas kapasitas transaksional, akses terbatas ke alamat/kontak, retensi bukti, pengujian pemulihan, dan uji sengketa penyerahan. Lihat [audit pilot](../../DARABARU_PILOT_100_AUDIT.md).
