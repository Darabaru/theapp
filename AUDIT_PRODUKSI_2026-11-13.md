# Audit produksi DaraBaru — 13 November 2026

Penilaian 42/100, blocked untuk penggunaan data warga sungguhan. Skor adalah prioritas rekayasa berdasarkan bukti yang diperiksa.

## Penghambat rilis

1. **P0 — Otorisasi fungsi timbang.** Fungsi produksi public.rpc_posyandu_fast_record_balita memakai SECURITY DEFINER, memiliki EXECUTE bagi anon dan authenticated, dan badan fungsi tidak memeriksa login, peran kader, atau hak atas Posyandu/member yang diberikan. Fungsi menulis household, member, dan child_growth_records. Constraint atau trigger tambahan mungkin menggagalkan sebagian input, sehingga audit ini tidak mengklaim semua panggilan anonim pasti berhasil. Tutup grant publik dan enforce identitas, keanggotaan unit, serta keterkaitan member di dalam transaksi. Bukti salinan definisi produksi di output/audit_rpc_posyandu_fast_record_balita.sql, migrasi 202611130005 baris 74.

2. **P0 — Rumah tujuan tidak divalidasi saat menyimpan anggota.** public.save_household_member memeriksa auth.uid tidak null, tetapi menerima p_household_id langsung tanpa memastikan pemanggil kepala keluarga rumah tersebut. Fungsi SECURITY DEFINER lalu memasukkan/mengubah anggota pada rumah tujuan. Grant authenticated ada pada produksi. Bukti output/audit_save_household_member.sql baris 4–43. Pemeriksaan izin pada tombol UI belum cukup. Perlu pembatasan owner dan uji negatif dua akun sintetis.

3. **P1 — ID anak tetap pada jalur timbang.** app/src/PosyanduManager.tsx baris 380 mengirim p_member_id UUID literal. Berat, tinggi, lingkar lengan, tanggal lahir dan catatan memiliki nilai contoh sejak inisialisasi. Kepala lingkar dikirim 47.0 tanpa input. Hasilnya dapat masuk ke profil anak yang salah atau gagal bila ID tidak ada. Gunakan hasil pencarian/pemindaian, wajibkan identitas yang dipilih, mulai pengukuran kosong.

4. **P1 — Status pertumbuhan memakai rumus pendekatan.** Fungsi timbang produksi menghitung HAZ/WAZ/WHZ dari rumus linear tetap dan menulis NORMAL, RISK_STUNTING, SEVERELY_STUNTED, dll. Belum ada bukti tabel referensi usia/jenis kelamin dan validasi klinis untuk rumus ini. Sebelum menampilkan klasifikasi kesehatan sebagai hasil layanan, perlukan implementasi referensi tervalidasi dan pemeriksaan tenaga kompeten. Temuan ini pemeriksaan implementasi, bukan penilaian klinis warga.

5. **P1 — Data identitas tersimpan pada metadata akun.** AccountProfile.tsx baris 212–229 menulis NIK, KK, agama, tanggal lahir dan alamat ke auth user_metadata. Data tersebut ikut tersedia pada sesi klien. Persyaratan sebelumnya meminta pembukaan NIK/KK oleh pemeriksa tertentu dengan alasan/audit. Belum ada implementasi batas tersebut pada jalur ini. Hilangnya teks klaim AES-256 dari UI tidak menyelesaikan penyimpanan.

6. **P1 — Rilis tidak dapat direproduksi dari checkout bersih.** main lokal ahead 6, banyak perubahan belum commit dan file penting masih untracked, termasuk identity-options.ts, UnitForms.tsx, CitizenQr.tsx, serta migrasi baru. Prefix migrasi 202611130001 dan 202611130002 masing-masing ganda, 202611130003 berjumlah tiga. CI frontend hanya npm ci, tsc dan build. Perlu rekonsiliasi versi migrasi dengan histori produksi, commit artefak lengkap, lalu uji checkout dan migrasi bersih. Jalur pemulihan database belum dibuktikan pada audit ini.

## Perbaikan bernilai tinggi

7. **P1 — Statistik dashboard palsu.** KaderDashboard.tsx baris 89–90 memakai 12 ketika daftar tugas kosong dan menambahkan 248 pada hitungan verifikasi. Baris 172 menampilkan 98% tetap. Wilayah, jadwal dan label Posyandu masih ditulis tetap. Tampilkan agregasi data aktual atau keadaan kosong.

8. **P2 — Rekap dan ekspor salah wilayah.** PosyanduManager.tsx memiliki fallback nama unit, rekening/pemilik, RW/RT, alamat dan label penandatanganan. live.tsx baris sekitar 2216–2225 memakai nama kelurahan dan folder Drive tetap. Perlu seluruh identitas dokumen berasal dari unit terpilih. Label placeholder contoh pada formulir tidak dianggap bug apabila tidak tersimpan otomatis.

9. **P2 — Profil dapat mengumumkan sukses saat sinkronisasi gagal.** AccountProfile.tsx menunggu update_my_profile namun tidak memeriksa error hasil RPC. Update Auth dan tabel operasional berjalan terpisah. Periksa hasil, laporkan kegagalan parsial dan sediakan retry yang aman.

## Bukti diperiksa

- Git status, lima commit terakhir, package scripts, workflow .github/workflows/frontend.yml.
- KaderDashboard, PosyanduManager, AccountProfile, CitizenFamily, CitizenHome, live.tsx, fungsi undangan Cloudflare.
- Daftar migrasi lokal dan definisi serta grant dua fungsi database produksi melalui query read-only.
- Bukti uji pada pekerjaan sebelumnya menunjukkan akun baru memiliki sepuluh input identitas kosong, dropdown backend, rumah kosong, serta tidak ada banner kader atau rekomendasi Posyandu otomatis.
- Build frontend terakhir pada tugas sebelumnya berhasil. Tidak menjalankan ulang build untuk audit read-only ini.

## Batas bukti

Audit ini belum menguji eksploitasi terhadap data produksi, tidak memeriksa seluruh trigger/policy seluruh tabel, dan belum memverifikasi setiap data contoh yang pernah tersimpan pada akun lama. Status run CI remote, restore backup, kamera/geotag antarperangkat, pengiriman undangan email ke penerima, serta beban/concurrency belum diuji di audit ini. Belum ada pembuktian seluruh repositori bebas secret atau hardcoded.

## Langkah berikutnya

Prioritaskan penutupan akses fungsi timbang dan pemeriksaan owner pada save_household_member, lalu uji dua akun sintetis dalam transaksi rollback. Setelah itu hapus ID anak serta nilai pengukuran contoh dari jalur timbang dan validasi klasifikasi pertumbuhan.
