# DaraBaru — Blueprint aplikasi v0.2

> **Riwayat rancangan.** Pilot terbaru dibatasi pada 100 pengguna dan tiga pihak. Gunakan [Kitab Induk v1.1](../DARABARU_MASTER_SPECIFICATION_BIBLE.md) dan [audit kelayakan](../DARABARU_PILOT_100_AUDIT.md) sebagai acuan diskusi/implementasi pilot. Enam dokumen v0.2 di bawah belum diselaraskan dengan batas pilot terbaru.

**Diperbarui:** 2 November 2026  
**Status:** draf kerja untuk validasi penggagas, LPM, calon peserta, warga, dan mitra. Belum merupakan keputusan organisasi atau persetujuan kerja sama.

Paket ini menjawab enam dokumen pada gambar yang diberikan pengguna. Definisi DaraBaru berasal dari [catatan konsep awal](../DARABARU_CONCEPT.md): gerakan LPM untuk pemberdayaan pemuda dan pemudi di sektor teknologi dan ekonomi, bekerja melalui akses LPM dan kolaborasi institusi yang relevan dari kelurahan sampai kota. Gambar adalah daftar jenis dokumen, bukan sumber aturan produk.

| Kode | Dokumen | Pertanyaan yang dijawab |
|---|---|---|
| PRD | [01-PRD.md](01-PRD.md) | Untuk siapa, masalah apa, manfaat apa, dan batas produk? |
| TRD | [02-TRD.md](02-TRD.md) | Persyaratan teknis dan mutu apa yang harus dipenuhi? |
| AFD | [03-AFD.md](03-AFD.md) | Bagaimana pengguna dan kasus bergerak dari awal sampai akhir? |
| DBD | [04-DBD.md](04-DBD.md) | Bagaimana pengalaman dan antarmuka dirancang? |
| BSD | [05-BSD.md](05-BSD.md) | Data apa yang disimpan dan bagaimana integritasnya dijaga? |
| IPD | [06-IPD.md](06-IPD.md) | Bagaimana implementasi, verifikasi, dan pilot dilakukan? |
| ELE | [DARABARU_EMERGENCY_LIFELINE_ARCHITECTURE.md](../DARABARU_EMERGENCY_LIFELINE_ARCHITECTURE.md) | Bagaimana arsitektur darurat 110/112, SOS Lansia, dan offline LoRa mesh bekerja? |

## Keputusan kerja sementara

- Rumah operasional awal: **LPM Cipondoh Indah**. Wilayah pilot spesifik dan mandat pengelola data masih perlu dikonfirmasi.
- DaraBaru memakai model **multi-tenant**: ruang kerja LPM dan ruang kerja organisasi mitra dipisahkan. **Golkar dituju sebagai mitra dan official tenant pertama yang disebut penggagas**; status resmi untuk dipublikasikan menunggu perjanjian dan otorisasi.
- Pengguna peserta pilot berusia **18 tahun ke atas** sampai aturan perlindungan peserta di bawah umur disahkan.
- Aplikasi web responsif yang dapat dipasang sebagai PWA; satu backend modular dan PostgreSQL. Pilihan vendor dan framework final ada pada fase keputusan arsitektur.
- Kegiatan inti: program keterampilan teknologi/ekonomi, pendaftaran peserta, pendampingan, kebutuhan warga, proyek terverifikasi, rujukan, dan pelaporan hasil.
- Tidak ada penyaluran uang, marketplace, donasi, pengelolaan perkara yudisial, atau integrasi ke sistem pemerintah pada MVP.
- DaraBaru bukan unit milik Golkar. Tenant Golkar mengelola data/programnya sendiri dalam batas perjanjian; akses antar-tenant tidak otomatis.

## Keputusan yang masih dibutuhkan

1. Mandat LPM Cipondoh Indah, penanggung jawab data, wilayah pilot, dan otorisasi penggunaan nama serta logo.
2. Program nyata yang sudah tersedia, kapasitas mentor, dana/barang/jasa yang dapat dijanjikan, dan mekanisme rujukan.
3. Perjanjian tenant Golkar dan bentuk hubungan dengan pemerintah pusat, unsur legislatif, serta yudikatif: kerja sama yang sudah berlaku atau rencana.
4. Kebijakan penerimaan peserta, privasi, retensi, keberatan, pengaduan, dan keselamatan kerja lapangan.
5. Target pilot dan kapasitas petugas agar ukuran keberhasilan realistis.

## Aturan membaca paket

Kata **wajib** berarti persyaratan rancangan yang harus dipenuhi sebelum peluncuran sesuai lingkupnya. Kata **usulan** berarti perlu diputuskan. Dokumen ini belum memberikan kewenangan kelembagaan dan tidak menggantikan persetujuan mitra atau penilaian hukum.

Referensi teknis yang dipakai: [OWASP ASVS](https://asvs.owasp.org/), [WCAG 2.2](https://www.w3.org/TR/WCAG22/), dan [PostgreSQL Row Security](https://www.postgresql.org/docs/current/ddl-rowsecurity.html).
