# DaraBaru — prototipe pilot pendaftaran dan kader

Antarmuka mobile untuk simulasi pilot 7 hari: warga mendaftar dan melihat status, kader Posyandu menjalankan tugas serta tiga contoh formulir, dan tim DaraBaru menugaskan kader serta meninjau pendaftaran. Katalog program tersedia sebagai informasi; **klaim bantuan belum dibuka**.

## Menjalankan

```powershell
cd E:\darabaru\app
npm install
npm run dev
```

Buka `http://localhost:5173/warga`. Pilih ruang Warga, Kader, atau DaraBaru dari pemilih di bagian atas. Alur demo:

1. Buat pendaftaran warga atau anak melalui wali dengan **alias fiktif**.
2. Di ruang DaraBaru, pilih jenis tugas dan tugaskan kader contoh.
3. Di ruang Kader, buka tugas dan isi contoh formulir kunjungan, pertumbuhan balita, atau ibu hamil.
4. Kembali ke ruang DaraBaru, isi alasan pemeriksaan, lalu tandai pendaftaran terverifikasi atau perlu perbaikan.
5. Lihat status di ruang Warga dan buka katalog program tanpa tombol klaim.

Perubahan hanya berada dalam memori tab. Muat ulang halaman untuk kembali ke data awal. Tidak ada login, backend, penyimpanan persisten, atau pengendalian akses nyata. **Jangan masukkan NIK, KK, foto, data kesehatan, atau data pribadi sebenarnya.**

## Pemeriksaan

```powershell
npx tsc --noEmit --skipLibCheck
npm run build
```

`--skipLibCheck` diperlukan saat ini karena deklarasi tipe dari versi `lucide-react` yang terpasang merujuk `ReactSVG` yang tidak diekspor versi React terpasang. Ini tidak melewati pemeriksaan tipe source aplikasi.

## Batas menuju pilot lapangan

Sebelum dipakai warga nyata, perlu Supabase Auth, izin peran server/RLS, API dan audit, vault terenkripsi NIK/KK, bukti foto privat dengan persetujuan dan jalur alternatif manual, alur wali untuk anak, serta kebijakan retensi. Rancangannya dicatat pada [privasi pilot](../DATA_PRIVASI_PILOT_7_HARI.md), [arsitektur backend](../ARSITEKTUR_BACKEND_PILOT_MODEL_2.md), dan [skema SQL rujukan](../sql/001_pilot_100_schema.sql). Skema tersebut belum tersambung ke aplikasi.

Alur klaim dan pengantaran Model 2 lama masih ada dalam `src/main.tsx`, `src/data.ts`, dan `src/style.css` sebagai referensi fase berikutnya, tetapi bukan entry aplikasi saat ini.

[Peta source](SOURCE_OVERVIEW.md) · [Status lokal](LOCAL_STATUS.md) · [Keputusan pilot 7 hari](../PILOT_7_HARI_PENDAFTARAN_DAN_KADER.md)
