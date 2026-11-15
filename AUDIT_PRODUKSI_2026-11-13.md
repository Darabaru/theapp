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

## Perbaikan 14 November 2026

- Akses anonim dicabut dari fungsi timbang dan simpan anggota. Timbang memerlukan hak pada Posyandu dan kecocokan anggota. Simpan anggota memerlukan kepala keluarga pemilik rumah.
- Rujukan memakai anggota terpilih dan server memeriksa cakupan Posyandu.
- Pengukuran baru berstatus PENDING_REVIEW dengan skor kosong. UI warga menyajikan hasil pengukuran dan kebutuhan konfirmasi petugas kesehatan. Catatan historis tetap memerlukan pemeriksaan untuk menentukan mana yang dibuat oleh rumus pendekatan.
- Form timbang memilih anggota terdaftar. Isian pengukuran dan catatan dimulai kosong. ID anak tetap, angka lingkar kepala tetap, dan statistik dashboard palsu dihapus.
- Rekap cetak menampilkan berkas pada daftar yang dimuat. Realisasi biaya, kehadiran dan nama penandatangan contoh dihapus. Jumlah pada rekap belum merupakan agregasi lengkap seluruh histori bila daftar sumber dibatasi.
- Data profil identitas dipindahkan dari metadata Auth ke private.identity_profiles, terenkripsi AES-256 melalui pgcrypto. Pemilik memakai fungsi baca/simpan sendiri. Pemeriksa menggunakan daftar private.identity_readers, AAL2 dan alasan yang dicatat di log. Daftar pemeriksa khusus masih kosong sampai penunjukan petugas resmi.
- Kredensial enkripsi disimpan di tabel private yang tidak dapat dibaca anon/authenticated. Ini melindungi batas aplikasi dan sesi, bukan akses administrator database.
- Metadata identitas lama dipindahkan saat migrasi. Browser lama yang mencoba menulis kembali identitas melalui Auth ditolak. Sesi yang sudah terbit sebelum migrasi dapat memuat salinan metadata lama sampai sesi diperbarui.
- Sinkronisasi profil sekarang memeriksa error RPC. Pengguna mendapat kegagalan jika tahap sinkronisasi belum selesai.

### Bukti uji

Transaksi sintetis setelah penerapan membuktikan penyimpanan anggota oleh pemilik, penolakan akun lain, timbang oleh kader unit, penolakan akun lain, pencabutan execute anon dan status PENDING_REVIEW. Seluruh data transaksi dibatalkan dengan rollback. Uji keluarga setuju/tolak dari dua arah tetap lulus.

Uji API akun sintetis membuktikan simpan/baca ulang identitas, metadata sesi bebas kolom NIK baru, dan penolakan penulisan NIK lewat Auth. Akun sintetis dihapus sesudah uji. Uji browser akun baru membuktikan sepuluh isian kosong, master dropdown tersedia, dan keluarga kosong.

### Pekerjaan yang masih terbuka

Duplikasi versi migrasi lokal dan perbedaan histori produksi masih perlu rekonsiliasi baseline. Sebagian fungsi produksi dibuat di luar histori migrasi. Jangan menjalankan db push atau reset dari direktori migrasi lama sebelum baseline diuji pada database terisolasi. Build frontend tidak membuktikan replay migrasi bersih.

Penyimpanan NIK pada tabel keluarga yang sudah ada memerlukan proyek migrasi tersendiri jika seluruh salinan identitas juga harus memakai enkripsi tingkat kolom. Perubahan ini melindungi profil identitas Auth; tidak menyatakan seluruh database identitas sudah terenkripsi tingkat kolom.

### Pemulihan

Simpan deployment ID sebelumnya dan verifikasi halaman login, profil dan keluarga pada deployment pengganti sebelum memindahkan domain. Untuk masalah frontend, pilih deployment Cloudflare terakhir yang memakai get_my_identity/save_my_identity; UI lama yang menulis identitas ke Auth akan ditolak.

Untuk database, gunakan forward fix yang mempertahankan pencabutan grant, pembatasan owner/unit dan ciphertext. Pemulihan data memerlukan backup teruji termasuk private.identity_key. Restore backup belum diuji pada audit ini. Jangan menurunkan perubahan backend secara terpisah dari UI atau mengaktifkan kembali fungsi timbang lama tanpa pembatasan.

## Pemeriksaan lanjutan 14 November 2026

Migrasi 20261114000300 dan 20261114000301 sudah diterapkan. NIK anggota, NIK kepala keluarga dan nomor KK disimpan dengan AES-256. Kolom operasional hanya berisi nilai tersamar. Pencarian NIK memakai HMAC. Pengujian sesudah penerapan menemukan nol ketidaksesuaian antara nilai tersamar, ciphertext, dan indeks. Uji akun sintetis membuktikan pemilik bisa membaca nomor asli dan hasil pemindaian kader menampilkan empat digit terakhir.

Semua 39 versi dan isi SQL lokal cocok dengan ledger produksi setelah normalisasi akhir baris. Snapshot `supabase/baseline` diuji di PostgreSQL 17 kosong dengan fungsi identitas Supabase simulasi. Tiga uji SQL lulus untuk persetujuan keluarga, perlindungan akses kader, dan enkripsi. Pekerjaan retensi aktif di produksi. Pemulihan backup berisi data warga dan kunci asli belum diuji. Pada master Posyandu masih terdapat default lokasi, jadwal, sasaran dan rating serta pengecualian berbasis email di fungsi lama. Hasil ini tidak menyatakan aplikasi bebas nilai hardcoded.
