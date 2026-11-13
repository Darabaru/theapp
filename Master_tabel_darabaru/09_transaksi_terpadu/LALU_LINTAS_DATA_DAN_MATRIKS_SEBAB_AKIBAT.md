# Lalu lintas data pilot DaraBaru

Dokumen ini menjelaskan alur **aktif dalam rancangan pilot tiga pihak**. Versi dengan merchant, kader, DAUN, survei kesehatan, dan penargetan politik disimpan sebagai [arsip](LALU_LINTAS_DATA_DAN_MATRIKS_SEBAB_AKIBAT_ARCHIVE.md) dan tidak menjadi dasar implementasi.

Acuan: [Master Specification Bible](../../../DARABARU_MASTER_SPECIFICATION_BIBLE.md), [audit pilot](../../../DARABARU_PILOT_100_AUDIT.md), [spesifikasi Model 2](SPESIFIKASI_ALUR_BANTUAN_PENGANTARAN_MODEL_2.md), dan [SQL pilot](../../../sql/001_pilot_100_schema.sql).

## Alur aktif

```mermaid
flowchart LR
  D[Dewan/pengusul] -->|Usulan program| P[Program dalam pemeriksaan]
  P -->|Kriteria, kuota, sumber diverifikasi DaraBaru| PUB[Program tayang]
  PUB -->|Warga mengajukan| C[Klaim]
  C -->|Keputusan petugas| A[Klaim disetujui]
  A -->|Pilihan warga| F[Penyerahan]
  F -->|Kapasitas tersedia| T[Tugas pengantaran]
  F -->|Ambil mandiri| H[Serah terima]
  T -->|Antre / jadwal / coba ulang| H
  H -->|Konfirmasi warga| R[Hasil agregat]
```

| Pemicu | Keputusan/efek | Catatan |
|---|---|---|
| Pengusul mengirim program | DaraBaru memeriksa syarat, kuota, dan sumber; hanya program disetujui yang tayang. | `programs`, `program_resources`, `audit_events` |
| Warga mengajukan | Satu klaim per warga per program. | `claims`, `claim_events` |
| DaraBaru menyetujui klaim | Kuota dicadangkan dalam transaksi backend; kelayakan berdasarkan kriteria terbuka. | `claims`, `programs` |
| Warga meminta pengantaran | Penyerahan dibuat; hak klaim tetap dicadangkan. | `fulfillments`, `delivery_tasks` |
| Petugas menjadwalkan | Maksimal 10 tugas aktif per tanggal; jika penuh, antrean dan tinjau petugas. | `officer_action_logs` |
| Petugas menyerahkan, warga mengonfirmasi | Kuota berpindah dari dicadangkan ke terpenuhi tepat sekali. | `fulfillments`, `claim_events`, `audit_events` |
| Pengusul melihat hasil | Hanya hitungan agregat tanpa identitas atau keluhan individual. | API agregasi |

Tidak ada skoring otomatis yang menentukan hak bantuan, penggabungan data kerentanan dengan kampanye, transaksi merchant, insentif DAUN, atau monetisasi data dalam pilot. Prototipe web hanya mensimulasikan alur ini; transaksi atomik dan kontrol akses harus diimplementasikan pada backend sebelum pilot nyata.
