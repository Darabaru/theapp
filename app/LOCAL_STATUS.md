# Status lokal DaraBaru

**Diperiksa 11 November 2026 (Asia/Jakarta).** Entry aktif `index.html` memuat prototipe pilot pendaftaran dan kader di `src/pilot.tsx`.

- Build Vite: lulus.
- Pemeriksaan tipe source: lulus dengan `--skipLibCheck` karena konflik deklarasi `lucide-react` dan React terpasang.
- Tampilan diperiksa pada lebar 390 px dan 1280 px melalui tangkapan layar Edge; ruang kader juga diperiksa pada 390 px.
- Poster komponen DaraBaru diterapkan ke UI aktif; tangkapan layar terbaru tersedia sebagai `screenshots/pilot-poster-*.png`.
- Belum ada backend, autentikasi, atau data persisten. Semua interaksi adalah simulasi dalam satu tab.
- Server lokal merespons pada `http://localhost:5173/warga` saat pemeriksaan ini. Ini bukan situs publik.

Untuk menyalakan server:

```powershell
cd E:\darabaru\app
npm run dev
```

Jangan gunakan data warga nyata pada UI ini. [README](README.md) menjelaskan alur dan gerbang menuju pilot lapangan.
