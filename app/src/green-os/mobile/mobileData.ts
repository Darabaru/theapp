// Structured executive telemetry & territorial dataset for Green OS Luxury Mobile App

export interface MobileKelurahan {
  id: string;
  name: string;
  tps: number;
  dpt: number;
  quota: number;
  opportunity: number; // 0-100
  zone: 'HIJAU' | 'KUNING' | 'MERAH';
  warung: number;
  rival: string;
  korlap: string;
  strategy: string;
}

export interface MobileKecamatan {
  id: string;
  name: string;
  city: 'Kabupaten Tangerang' | 'Kota Tangerang' | 'Kota Tangerang Selatan';
  path: string;
  cx: number;
  cy: number;
  quota: number;
  quotaLabel: string;
  tps: number;
  dpt: number;
  opportunity: number;
  warung: number;
  zone: 'HIJAU' | 'KUNING' | 'MERAH';
  rival: string;
  priorityPulse?: boolean;
  kelurahans: MobileKelurahan[];
}

export const MOBILE_KECAMATANS: MobileKecamatan[] = [
  // --- ROW 1: PANTURA COASTLINE (Shared vertices V0 <-> V1) ---
  {
    id: 'kronjo',
    name: 'Kronjo & Mauk',
    city: 'Kabupaten Tangerang',
    path: 'M 22,62 L 105,52 L 114,118 L 32,126 Z',
    cx: 68,
    cy: 90,
    quota: 8400,
    quotaLabel: '8.4k',
    tps: 110,
    dpt: 35600,
    opportunity: 71,
    warung: 14,
    zone: 'HIJAU',
    rival: 'Golkar',
    kelurahans: [
      { id: 'kr-1', name: 'Mauk Timur', tps: 32, dpt: 10400, quota: 2600, opportunity: 76, zone: 'HIJAU', warung: 5, rival: 'Golkar', korlap: 'H. Syamsudin', strategy: 'Penguatan majelis pesisir & kupon sembako nelayan.' },
      { id: 'kr-2', name: 'Kronjo', tps: 28, dpt: 9100, quota: 2150, opportunity: 72, zone: 'HIJAU', warung: 4, rival: 'Golkar', korlap: 'Ust. Ahmad Fauzi', strategy: 'Kawal basis santri & posyandu desa pesisir.' },
      { id: 'kr-3', name: 'Mauk Barat', tps: 26, dpt: 8500, quota: 1950, opportunity: 68, zone: 'KUNING', warung: 3, rival: 'PDIP', korlap: 'Ibu Siti Rahma', strategy: 'Infiltrasi jaringan kader ibu PKK & warung.' },
      { id: 'kr-4', name: 'Pagedangan Ilir', tps: 24, dpt: 7600, quota: 1700, opportunity: 65, zone: 'KUNING', warung: 2, rival: 'Gerindra', korlap: 'M. Yusuf', strategy: 'Aktivasi pemuda karang taruna & door-to-door.' },
    ],
  },
  {
    id: 'pakuhaji',
    name: 'Pakuhaji',
    city: 'Kabupaten Tangerang',
    path: 'M 105,52 L 188,43 L 196,110 L 114,118 Z',
    cx: 151,
    cy: 81,
    quota: 9100,
    quotaLabel: '9.1k',
    tps: 118,
    dpt: 37400,
    opportunity: 73,
    warung: 16,
    zone: 'HIJAU',
    rival: 'PDIP',
    kelurahans: [
      { id: 'pk-1', name: 'Pakuhaji', tps: 34, dpt: 11200, quota: 2850, opportunity: 78, zone: 'HIJAU', warung: 5, rival: 'PDIP', korlap: "KH. Ma'ruf", strategy: 'Konsolidasi pengajian rutin & 5 titik warung.' },
      { id: 'pk-2', name: 'Kohod', tps: 28, dpt: 9200, quota: 2300, opportunity: 74, zone: 'HIJAU', warung: 4, rival: 'Golkar', korlap: 'H. Junaedi', strategy: 'Program gizi balita & pendataan KK pesisir.' },
      { id: 'pk-3', name: 'Buaran Bambu', tps: 30, dpt: 9400, quota: 2150, opportunity: 70, zone: 'HIJAU', warung: 4, rival: 'PDIP', korlap: 'Ibu Nurhayati', strategy: 'Kaderisasi meja posyandu & kupon beras.' },
      { id: 'pk-4', name: 'Gaga', tps: 26, dpt: 7600, quota: 1800, opportunity: 66, zone: 'KUNING', warung: 3, rival: 'Gerindra', korlap: 'Samsul Hadi', strategy: 'Penetrasi klaster buruh & perumahan baru.' },
    ],
  },
  {
    id: 'teluknaga',
    name: 'Teluknaga',
    city: 'Kabupaten Tangerang',
    path: 'M 188,43 L 274,36 L 272,104 L 196,110 Z',
    cx: 232,
    cy: 73,
    quota: 9600,
    quotaLabel: '9.6k',
    tps: 124,
    dpt: 38200,
    opportunity: 75,
    warung: 18,
    zone: 'HIJAU',
    rival: 'Golkar',
    kelurahans: [
      { id: 'tl-1', name: 'Kp. Melayu Barat', tps: 35, dpt: 11400, quota: 2950, opportunity: 79, zone: 'HIJAU', warung: 6, rival: 'Golkar', korlap: 'H. Ridwan', strategy: 'Dominasi pasar tradisional & warung sembako.' },
      { id: 'tl-2', name: 'Kp. Melayu Timur', tps: 31, dpt: 9800, quota: 2450, opportunity: 75, zone: 'HIJAU', warung: 5, rival: 'PDIP', korlap: 'Ust. Salman', strategy: 'Silaturahmi 14 majelis taklim & pendataan NIK.' },
      { id: 'tl-3', name: 'Teluknaga', tps: 30, dpt: 9100, quota: 2300, opportunity: 74, zone: 'HIJAU', warung: 4, rival: 'Golkar', korlap: 'Ibu Halimah', strategy: 'Posyandu lansia & kunci suara keluarga.' },
      { id: 'tl-4', name: 'Tanjung Pasir', tps: 28, dpt: 7900, quota: 1900, opportunity: 69, zone: 'KUNING', warung: 3, rival: 'Gerindra', korlap: 'Bambang S.', strategy: 'Basis komunitas wisata bahari & UMKM.' },
    ],
  },
  {
    id: 'kosambi',
    name: 'Kosambi',
    city: 'Kabupaten Tangerang',
    path: 'M 274,36 L 360,44 L 350,110 L 272,104 Z',
    cx: 314,
    cy: 74,
    quota: 8500,
    quotaLabel: '8.5k',
    tps: 112,
    dpt: 36800,
    opportunity: 61,
    warung: 12,
    zone: 'KUNING',
    rival: 'PDIP',
    kelurahans: [
      { id: 'ks-1', name: 'Salembaran Jaya', tps: 32, dpt: 10800, quota: 2600, opportunity: 64, zone: 'KUNING', warung: 4, rival: 'PDIP', korlap: 'H. Dedi', strategy: 'Infiltrasi permukiman padat & buruh bandara.' },
      { id: 'ks-2', name: 'Dadap', tps: 30, dpt: 9900, quota: 2250, opportunity: 59, zone: 'KUNING', warung: 3, rival: 'PDIP', korlap: 'Rudi Hartono', strategy: 'Kemitraan UMKM kuliner & sembako murah.' },
      { id: 'ks-3', name: 'Kosambi Barat', tps: 26, dpt: 8500, quota: 1950, opportunity: 63, zone: 'KUNING', warung: 3, rival: 'Golkar', korlap: 'Ibu Maya', strategy: 'Pendampingan kesehatan ibu & balita.' },
      { id: 'ks-4', name: 'Cengklong', tps: 24, dpt: 7600, quota: 1700, opportunity: 58, zone: 'MERAH', warung: 2, rival: 'PDIP', korlap: 'Fajar N.', strategy: 'Pertahanan basis & kunci tokoh RW.' },
    ],
  },
  {
    id: 'benda',
    name: 'Benda',
    city: 'Kota Tangerang',
    path: 'M 360,44 L 448,54 L 438,122 L 350,110 Z',
    cx: 399,
    cy: 83,
    quota: 5400,
    quotaLabel: '5.4k',
    tps: 84,
    dpt: 28400,
    opportunity: 57,
    warung: 9,
    zone: 'KUNING',
    rival: 'Golkar',
    kelurahans: [
      { id: 'bn-1', name: 'Jurumudi', tps: 24, dpt: 8200, quota: 1650, opportunity: 61, zone: 'KUNING', warung: 3, rival: 'Golkar', korlap: 'H. Hasan', strategy: 'Fokus pekerja logistik & kargo CGK.' },
      { id: 'bn-2', name: 'Benda', tps: 22, dpt: 7400, quota: 1450, opportunity: 58, zone: 'KUNING', warung: 2, rival: 'Golkar', korlap: 'Ibu Ratna', strategy: 'Aktifkan 2 warung mitra strategis.' },
      { id: 'bn-3', name: 'Belendung', tps: 20, dpt: 6800, quota: 1250, opportunity: 55, zone: 'KUNING', warung: 2, rival: 'PKS', korlap: 'Ahmad Z.', strategy: 'Pendekatan kultural & majelis bapak.' },
      { id: 'bn-4', name: 'Pajang', tps: 18, dpt: 6000, quota: 1050, opportunity: 54, zone: 'MERAH', warung: 2, rival: 'Golkar', korlap: 'Darmawan', strategy: 'Kawal saksi TPS kunci.' },
    ],
  },

  // --- ROW 2: CENTRAL INDUSTRIAL & URBAN CORE (Shared vertices V1 <-> V2) ---
  {
    id: 'balaraja',
    name: 'Balaraja & Cikupa',
    city: 'Kabupaten Tangerang',
    path: 'M 32,126 L 114,118 L 110,190 L 28,198 Z',
    cx: 71,
    cy: 158,
    quota: 12800,
    quotaLabel: '12.8k',
    tps: 164,
    dpt: 54200,
    opportunity: 79,
    warung: 24,
    zone: 'HIJAU',
    rival: 'Gerindra',
    kelurahans: [
      { id: 'bl-1', name: 'Talagasari', tps: 44, dpt: 15200, quota: 3650, opportunity: 82, zone: 'HIJAU', warung: 7, rival: 'Gerindra', korlap: 'H. Suherman', strategy: 'Serangan masif klaster buruh industri & warung.' },
      { id: 'bl-2', name: 'Cikupa', tps: 42, dpt: 14100, quota: 3400, opportunity: 80, zone: 'HIJAU', warung: 6, rival: 'Golkar', korlap: 'Ust. Khoirul', strategy: 'Kunci suara serikat pekerja & majelis.' },
      { id: 'bl-3', name: 'Balaraja', tps: 40, dpt: 13200, quota: 3050, opportunity: 77, zone: 'HIJAU', warung: 6, rival: 'Gerindra', korlap: 'Ibu Yanti', strategy: 'Program sembako keluarga pekerja pabrik.' },
      { id: 'bl-4', name: 'Sukamulya', tps: 38, dpt: 11700, quota: 2700, opportunity: 75, zone: 'HIJAU', warung: 5, rival: 'PDIP', korlap: 'Endang S.', strategy: 'Kaderisasi RT & posyandu RW.' },
    ],
  },
  {
    id: 'pasarkemis',
    name: 'Pasar Kemis',
    city: 'Kabupaten Tangerang',
    path: 'M 114,118 L 196,110 L 192,182 L 110,190 Z',
    cx: 153,
    cy: 150,
    quota: 15100,
    quotaLabel: '15.1k',
    tps: 192,
    dpt: 68400,
    opportunity: 86,
    warung: 31,
    zone: 'HIJAU',
    rival: 'Golkar',
    priorityPulse: true,
    kelurahans: [
      { id: 'pm-1', name: 'Kuta Baru', tps: 48, dpt: 17400, quota: 4100, opportunity: 89, zone: 'HIJAU', warung: 9, rival: 'Golkar', korlap: 'H. Zainal', strategy: 'Lumbung utama! 9 warung aktif + 380 KK/pekan.' },
      { id: 'pm-2', name: 'Kuta Bumi', tps: 52, dpt: 18600, quota: 4350, opportunity: 88, zone: 'HIJAU', warung: 8, rival: 'PKS', korlap: 'Ibu Fatimah', strategy: 'Posyandu terpadu & majelis taklim blok perumahan.' },
      { id: 'pm-3', name: 'Sindang Sari', tps: 46, dpt: 16200, quota: 3450, opportunity: 84, zone: 'HIJAU', warung: 7, rival: 'Golkar', korlap: 'Ust. Fathur', strategy: 'Kultural NU kuat, perkuat saksi TPS berlapis.' },
      { id: 'pm-4', name: 'Gelam Jaya', tps: 46, dpt: 16200, quota: 3200, opportunity: 82, zone: 'HIJAU', warung: 7, rival: 'Gerindra', korlap: 'Rizky Pratama', strategy: 'Program Gen-Z & komunitas olahraga muda.' },
    ],
  },
  {
    id: 'karawaci',
    name: 'Karawaci & Periuk',
    city: 'Kota Tangerang',
    path: 'M 196,110 L 272,104 L 268,178 L 192,182 Z',
    cx: 232,
    cy: 143,
    quota: 9400,
    quotaLabel: '9.4k',
    tps: 132,
    dpt: 44800,
    opportunity: 74,
    warung: 18,
    zone: 'HIJAU',
    rival: 'Golkar',
    kelurahans: [
      { id: 'kw-1', name: 'Periuk Jaya', tps: 36, dpt: 12400, quota: 2750, opportunity: 78, zone: 'HIJAU', warung: 5, rival: 'Golkar', korlap: 'H. Mulyadi', strategy: 'Kunci pemilih perumahan padat & banjir-care.' },
      { id: 'kw-2', name: 'Cimone', tps: 34, dpt: 11800, quota: 2450, opportunity: 74, zone: 'HIJAU', warung: 5, rival: 'PDIP', korlap: 'Ibu Dewi', strategy: 'Aktivasi warung sembako & posyandu.' },
      { id: 'kw-3', name: 'Nusa Jaya', tps: 32, dpt: 10900, quota: 2250, opportunity: 72, zone: 'HIJAU', warung: 4, rival: 'Golkar', korlap: 'Slamet R.', strategy: 'Konsolidasi tokoh RW & RT.' },
      { id: 'kw-4', name: 'Bojong Jaya', tps: 30, dpt: 9700, quota: 1950, opportunity: 69, zone: 'KUNING', warung: 4, rival: 'PKS', korlap: 'Agus Salim', strategy: 'Infiltrasi majelis & pemuda masjid.' },
    ],
  },
  {
    id: 'tangerang',
    name: 'Tangerang',
    city: 'Kota Tangerang',
    path: 'M 272,104 L 350,110 L 344,182 L 268,178 Z',
    cx: 308,
    cy: 143,
    quota: 4100,
    quotaLabel: '4.1k',
    tps: 96,
    dpt: 34200,
    opportunity: 46,
    warung: 12,
    zone: 'MERAH',
    rival: 'PDIP',
    kelurahans: [
      { id: 'tg-1', name: 'Sukasari', tps: 26, dpt: 9400, quota: 1150, opportunity: 52, zone: 'KUNING', warung: 4, rival: 'PDIP', korlap: 'H. Lukman', strategy: 'Pertahanan kantong suara pusat kota.' },
      { id: 'tg-2', name: 'Babakan', tps: 24, dpt: 8600, quota: 1020, opportunity: 49, zone: 'KUNING', warung: 3, rival: 'Golkar', korlap: 'Ibu Nining', strategy: 'Fokus layanan kesehatan & lansia.' },
      { id: 'tg-3', name: 'Cikokol', tps: 24, dpt: 8400, quota: 1030, opportunity: 44, zone: 'MERAH', warung: 3, rival: 'PDIP', korlap: 'Andi Wijaya', strategy: 'Jaga ceruk milenial & pekerja komersial.' },
      { id: 'tg-4', name: 'Tanah Tinggi', tps: 22, dpt: 7800, quota: 900, opportunity: 41, zone: 'MERAH', warung: 2, rival: 'PDIP', korlap: 'Taufik H.', strategy: 'Pengamanan saksi TPS ketat.' },
    ],
  },
  {
    id: 'cipondoh',
    name: 'Cipondoh',
    city: 'Kota Tangerang',
    path: 'M 350,110 L 438,122 L 430,192 L 344,182 Z',
    cx: 390,
    cy: 151,
    quota: 11500,
    quotaLabel: '11.5k',
    tps: 158,
    dpt: 56400,
    opportunity: 83,
    warung: 26,
    zone: 'HIJAU',
    rival: 'PKS',
    priorityPulse: true,
    kelurahans: [
      { id: 'cp-1', name: 'Cipondoh Makmur', tps: 42, dpt: 15100, quota: 3250, opportunity: 86, zone: 'HIJAU', warung: 8, rival: 'PKS', korlap: 'KH. Abdullah', strategy: 'Basis hijau kuat! Perluas jaringan posyandu.' },
      { id: 'cp-2', name: 'Poris Plawad', tps: 40, dpt: 14400, quota: 2950, opportunity: 84, zone: 'HIJAU', warung: 7, rival: 'Golkar', korlap: 'H. Rojali', strategy: 'Kunci terminal & UMKM sekitar Poris.' },
      { id: 'cp-3', name: 'Gondrong', tps: 38, dpt: 13800, quota: 2750, opportunity: 82, zone: 'HIJAU', warung: 6, rival: 'PKS', korlap: 'Ibu Aminah', strategy: 'Penguatan 18 majelis taklim ibu-ibu.' },
      { id: 'cp-4', name: 'Ketapang', tps: 38, dpt: 13100, quota: 2550, opportunity: 79, zone: 'HIJAU', warung: 5, rival: 'PDIP', korlap: 'Ust. Wahyu', strategy: 'Canvassing terukur RW 01 - RW 09.' },
    ],
  },

  // --- ROW 3: SOUTHERN BELT & TANGSEL (Shared vertices V2 <-> V3) ---
  {
    id: 'legok',
    name: 'Legok & Curug',
    city: 'Kabupaten Tangerang',
    path: 'M 28,198 L 110,190 L 114,258 L 36,266 Z',
    cx: 72,
    cy: 228,
    quota: 8200,
    quotaLabel: '8.2k',
    tps: 116,
    dpt: 39400,
    opportunity: 67,
    warung: 15,
    zone: 'KUNING',
    rival: 'Gerindra',
    kelurahans: [
      { id: 'lg-1', name: 'Curug Kulon', tps: 32, dpt: 11200, quota: 2350, opportunity: 71, zone: 'HIJAU', warung: 5, rival: 'Gerindra', korlap: 'H. Suparman', strategy: 'Infiltrasi permukiman baru & kupon warung.' },
      { id: 'lg-2', name: 'Legok', tps: 30, dpt: 10200, quota: 2100, opportunity: 68, zone: 'KUNING', warung: 4, rival: 'Golkar', korlap: 'Ust. Nurdin', strategy: 'Konsolidasi majelis desa & tokoh adat.' },
      { id: 'lg-3', name: 'Babakan Legok', tps: 28, dpt: 9400, quota: 1950, opportunity: 65, zone: 'KUNING', warung: 3, rival: 'Gerindra', korlap: 'Ibu Rosidah', strategy: 'Posyandu lansia & ibu muda.' },
      { id: 'lg-4', name: 'Binong', tps: 26, dpt: 8600, quota: 1800, opportunity: 63, zone: 'KUNING', warung: 3, rival: 'PDIP', korlap: 'Antonius B.', strategy: 'Kemitraan komunitas pekerja kawasan.' },
    ],
  },
  {
    id: 'kelapadua',
    name: 'Kelapa Dua',
    city: 'Kabupaten Tangerang',
    path: 'M 110,190 L 192,182 L 194,252 L 114,258 Z',
    cx: 152,
    cy: 220,
    quota: 14200,
    quotaLabel: '14.2k',
    tps: 184,
    dpt: 62800,
    opportunity: 85,
    warung: 29,
    zone: 'HIJAU',
    rival: 'Golkar',
    priorityPulse: true,
    kelurahans: [
      { id: 'kd-1', name: 'Bojong Nangka', tps: 54, dpt: 19200, quota: 4650, opportunity: 91, zone: 'HIJAU', warung: 10, rival: 'Golkar', korlap: 'H. Rahmat', strategy: 'Epicenter posyandu & 10 warung mitra super aktif.' },
      { id: 'kd-2', name: 'Bencongan', tps: 48, dpt: 16800, quota: 3850, opportunity: 86, zone: 'HIJAU', warung: 8, rival: 'PDIP', korlap: 'Ibu Sri Wahyuni', strategy: 'Kunci suara ibu rumah tangga & sembako bulanan.' },
      { id: 'kd-3', name: 'Kelapa Dua', tps: 44, dpt: 14600, quota: 3150, opportunity: 82, zone: 'HIJAU', warung: 6, rival: 'Golkar', korlap: 'Drs. Hendra', strategy: 'Aktivasi komunitas kampus & pemilih muda.' },
      { id: 'kd-4', name: 'Curug Sangereng', tps: 38, dpt: 12200, quota: 2550, opportunity: 78, zone: 'HIJAU', warung: 5, rival: 'Gerindra', korlap: 'Ust. Badrudin', strategy: 'Jaringan kultural desa & tokoh masyarakat.' },
    ],
  },
  {
    id: 'serpong',
    name: 'Serpong',
    city: 'Kota Tangerang Selatan',
    path: 'M 192,182 L 268,178 L 264,252 L 194,252 Z',
    cx: 229,
    cy: 216,
    quota: 10500,
    quotaLabel: '10.5k',
    tps: 142,
    dpt: 48600,
    opportunity: 77,
    warung: 20,
    zone: 'HIJAU',
    rival: 'Golkar',
    kelurahans: [
      { id: 'sp-1', name: 'Rawa Buntu', tps: 38, dpt: 13200, quota: 2950, opportunity: 80, zone: 'HIJAU', warung: 6, rival: 'Golkar', korlap: 'H. Sobari', strategy: 'Penetrasi komuter stasiun & kampung dalam.' },
      { id: 'sp-2', name: 'Cilenggang', tps: 34, dpt: 11800, quota: 2650, opportunity: 78, zone: 'HIJAU', warung: 5, rival: 'PKS', korlap: 'Ust. Anwar', strategy: 'Konsolidasi basis Betawi-Tangerang asli.' },
      { id: 'sp-3', name: 'Lengkong Gudang', tps: 36, dpt: 12400, quota: 2550, opportunity: 75, zone: 'HIJAU', warung: 5, rival: 'Golkar', korlap: 'Ibu Rina', strategy: 'Kampanye digital & posyandu modern.' },
      { id: 'sp-4', name: 'Buaran', tps: 34, dpt: 11200, quota: 2350, opportunity: 73, zone: 'HIJAU', warung: 4, rival: 'PDIP', korlap: 'M. Iqbal', strategy: 'Penguatan saksi & warung mitra.' },
    ],
  },
  {
    id: 'pondokaren',
    name: 'Pondok Aren',
    city: 'Kota Tangerang Selatan',
    path: 'M 268,178 L 344,182 L 340,256 L 264,252 Z',
    cx: 304,
    cy: 217,
    quota: 12000,
    quotaLabel: '12.0k',
    tps: 168,
    dpt: 58900,
    opportunity: 81,
    warung: 24,
    zone: 'HIJAU',
    rival: 'Golkar',
    priorityPulse: true,
    kelurahans: [
      { id: 'pa-1', name: 'Jurang Mangu Barat', tps: 44, dpt: 15800, quota: 3400, opportunity: 84, zone: 'HIJAU', warung: 7, rival: 'Golkar', korlap: 'H. Kosasih', strategy: 'Kunci suara posyandu & majelis taklim padat.' },
      { id: 'pa-2', name: 'Pondok Kacang Timur', tps: 42, dpt: 14900, quota: 3150, opportunity: 82, zone: 'HIJAU', warung: 6, rival: 'PKS', korlap: 'Ibu Zulaikha', strategy: 'Kupon sembako terarah 6 warung mitra.' },
      { id: 'pa-3', name: 'Pondok Jaya', tps: 40, dpt: 14100, quota: 2800, opportunity: 79, zone: 'HIJAU', warung: 6, rival: 'Golkar', korlap: 'Dian Kusuma', strategy: 'Aktivasi komunitas profesional & milenial.' },
      { id: 'pa-4', name: 'Parigi Baru', tps: 42, dpt: 14100, quota: 2650, opportunity: 77, zone: 'HIJAU', warung: 5, rival: 'Gerindra', korlap: 'H. Usman', strategy: 'Pengawalan basis lokal & tokoh RT.' },
    ],
  },
  {
    id: 'ciputat',
    name: 'Ciputat & Pamulang',
    city: 'Kota Tangerang Selatan',
    path: 'M 344,182 L 430,192 L 420,264 L 340,256 Z',
    cx: 383,
    cy: 223,
    quota: 10800,
    quotaLabel: '10.8k',
    tps: 154,
    dpt: 54100,
    opportunity: 68,
    warung: 19,
    zone: 'KUNING',
    rival: 'PKS',
    kelurahans: [
      { id: 'ct-1', name: 'Ciputat', tps: 40, dpt: 14400, quota: 3100, opportunity: 74, zone: 'HIJAU', warung: 6, rival: 'PKS', korlap: 'Gus Arifin', strategy: 'Sinergi basis mahasiswa UIN & pesantren kota.' },
      { id: 'ct-2', name: 'Pamulang Barat', tps: 40, dpt: 14200, quota: 2850, opportunity: 68, zone: 'KUNING', warung: 5, rival: 'Golkar', korlap: 'Ibu Kartika', strategy: 'Infiltrasi majelis & layanan gizi anak.' },
      { id: 'ct-3', name: 'Cipayung', tps: 38, dpt: 13200, quota: 2550, opportunity: 66, zone: 'KUNING', warung: 4, rival: 'PKS', korlap: 'H. Mukhlis', strategy: 'Kemitraan pedagang pasar Ciputat.' },
      { id: 'ct-4', name: 'Benda Baru', tps: 36, dpt: 12300, quota: 2300, opportunity: 63, zone: 'KUNING', warung: 4, rival: 'Golkar', korlap: 'Reza Pahlevi', strategy: 'Kawal pemilih pemula & komunitas digital.' },
    ],
  },
];

export interface PartySeatData {
  id: string;
  party: string;
  candidate: string;
  votes: number;
  color: string;
  seatNo: number;
  divisor: number;
  isOurs?: boolean;
}

export const BANTEN_III_BASE_PARTIES = [
  { id: 'golkar', party: 'Golkar', candidate: 'Airin Rachmi Diany', votes: 136400, color: '#EAB308' },
  { id: 'pdip', party: 'PDIP', candidate: 'Rano Karno / Marinus Gea', votes: 124900, color: '#EF4444' },
  { id: 'gerindra', party: 'Gerindra', candidate: 'Sufmi Dasco Ahmad', votes: 118500, color: '#F97316' },
  { id: 'pks', party: 'PKS', candidate: 'Habib Idrus Salim', votes: 109200, color: '#F59E0B' },
  { id: 'demokrat', party: 'Demokrat', candidate: 'Zulfikar Hamonangan', votes: 88400, color: '#3B82F6' },
  { id: 'pan', party: 'PAN', candidate: 'Okta Kumala Dewi', votes: 79600, color: '#0EA5E9' },
  { id: 'nasdem', party: 'NasDem', candidate: 'Wahidin Halim', votes: 74200, color: '#1E40AF' },
];

export function computeSainteLagueSeats(pkbVotes: number): PartySeatData[] {
  const parties = [
    { id: 'pkb', party: 'PKB', candidate: 'H. Rano Alfath, S.H., M.H.', votes: pkbVotes, color: '#10B981', isOurs: true },
    ...BANTEN_III_BASE_PARTIES.map((p) => ({ ...p, isOurs: false })),
  ];

  const pool: Array<{ partyId: string; party: string; candidate: string; rawVotes: number; quotient: number; color: string; divisor: number; isOurs: boolean }> = [];
  for (const p of parties) {
    for (const div of [1, 3, 5, 7]) {
      pool.push({
        partyId: p.id,
        party: div === 1 ? p.party : `${p.party} (÷${div})`,
        candidate: div === 1 ? p.candidate : `Kursi Tambahan ${p.party}`,
        rawVotes: p.votes,
        quotient: Math.round(p.votes / div),
        color: p.isOurs ? (div === 1 ? '#10B981' : '#34D399') : p.color,
        divisor: div,
        isOurs: p.isOurs,
      });
    }
  }

  pool.sort((a, b) => b.quotient - a.quotient);
  return pool.slice(0, 10).map((item, idx) => ({
    id: `${item.partyId}-${item.divisor}`,
    party: item.party,
    candidate: item.candidate,
    votes: item.quotient,
    color: item.color,
    seatNo: idx + 1,
    divisor: item.divisor,
    isOurs: item.isOurs,
  }));
}

export interface MobileVoterRecord {
  id: string;
  name: string;
  nikMasked: string;
  kelurahan: string;
  kecamatan: string;
  kkVoters: number;
  channel: 'Posyandu' | 'Warung Mitra' | 'Kultural NU' | 'Canvassing';
  status: 'Terkunci' | 'Terverifikasi' | 'Follow-Up';
  time: string;
  korlap: string;
}

export const MOBILE_VOTERS: MobileVoterRecord[] = [
  { id: 'V-01', name: 'H. Ridwan Kamiluddin', nikMasked: '367403******0004', kelurahan: 'Bojong Nangka', kecamatan: 'Kelapa Dua', kkVoters: 4, channel: 'Posyandu', status: 'Terkunci', time: '14 mnt lalu', korlap: 'Ibu Sri Wahyuni' },
  { id: 'V-02', name: 'Hj. Siti Aminah', nikMasked: '367105******0012', kelurahan: 'Cipondoh Makmur', kecamatan: 'Cipondoh', kkVoters: 5, channel: 'Kultural NU', status: 'Terkunci', time: '28 mnt lalu', korlap: 'KH. Abdullah' },
  { id: 'V-03', name: 'Ahmad Fauzan', nikMasked: '360312******0008', kelurahan: 'Kuta Baru', kecamatan: 'Pasar Kemis', kkVoters: 3, channel: 'Warung Mitra', status: 'Terverifikasi', time: '42 mnt lalu', korlap: 'H. Zainal' },
  { id: 'V-04', name: 'Dewi Lestari Putri', nikMasked: '367401******0019', kelurahan: 'Rawa Buntu', kecamatan: 'Serpong', kkVoters: 3, channel: 'Posyandu', status: 'Terkunci', time: '1 jam lalu', korlap: 'H. Sobari' },
  { id: 'V-05', name: 'M. Hendra Saputra', nikMasked: '367403******0027', kelurahan: 'Jurang Mangu Barat', kecamatan: 'Pondok Aren', kkVoters: 4, channel: 'Canvassing', status: 'Follow-Up', time: '2 jam lalu', korlap: 'H. Kosasih' },
  { id: 'V-06', name: 'Nurul Hidayah', nikMasked: '360318******0003', kelurahan: 'Talagasari', kecamatan: 'Balaraja & Cikupa', kkVoters: 5, channel: 'Warung Mitra', status: 'Terkunci', time: '3 jam lalu', korlap: 'H. Suherman' },
  { id: 'V-07', name: 'Ust. Ahmad Bahrudin', nikMasked: '360309******0041', kelurahan: 'Pakuhaji', kecamatan: 'Pakuhaji', kkVoters: 6, channel: 'Kultural NU', status: 'Terkunci', time: '4 jam lalu', korlap: "KH. Ma'ruf" },
  { id: 'V-08', name: 'Rini Kusumawati', nikMasked: '367108******0055', kelurahan: 'Periuk Jaya', kecamatan: 'Karawaci & Periuk', kkVoters: 3, channel: 'Posyandu', status: 'Terverifikasi', time: '5 jam lalu', korlap: 'H. Mulyadi' },
];

export interface MobileWarungItem {
  id: string;
  name: string;
  owner: string;
  kelurahan: string;
  kecamatan: string;
  couponsRedeemed: number;
  couponsQuota: number;
  stockPct: number;
  settlementRp: string;
  status: 'Aktif' | 'Perlu Isi Stok';
  image: string;
}

export const MOBILE_WARUNGS: MobileWarungItem[] = [
  { id: 'W-01', name: 'Warung Berkah Ibu Siti', owner: 'Siti Maemunah', kelurahan: 'Bojong Nangka', kecamatan: 'Kelapa Dua', couponsRedeemed: 46, couponsQuota: 50, stockPct: 88, settlementRp: 'Rp 2.300.000', status: 'Aktif', image: '/assets/program-groceries.png' },
  { id: 'W-02', name: 'Toko Sembako H. Ahmad', owner: 'H. Ahmad Yani', kelurahan: 'Kuta Baru', kecamatan: 'Pasar Kemis', couponsRedeemed: 49, couponsQuota: 50, stockPct: 24, settlementRp: 'Rp 2.450.000', status: 'Perlu Isi Stok', image: '/assets/delivery-clean.png' },
  { id: 'W-03', name: 'Kios Amanah Cipondoh', owner: 'Hj. Fatmawati', kelurahan: 'Cipondoh Makmur', kecamatan: 'Cipondoh', couponsRedeemed: 41, couponsQuota: 50, stockPct: 76, settlementRp: 'Rp 2.050.000', status: 'Aktif', image: '/assets/delivery-clean.png' },
  { id: 'W-04', name: 'Warung Sejahtera Tangsel', owner: 'Budi Santoso', kelurahan: 'Jurang Mangu', kecamatan: 'Pondok Aren', couponsRedeemed: 38, couponsQuota: 50, stockPct: 82, settlementRp: 'Rp 1.900.000', status: 'Aktif', image: '/assets/community-clean.png' },
];

export interface RivalProfile {
  id: string;
  party: string;
  name: string;
  baseZone: string;
  threatScore: number; // 0-100
  color: string;
  weakness: string;
  counterMove: string;
  radar: [number, number, number, number, number, number]; // Logistik, Kultural, Posyandu, Milenial, Saksi, Elektabilitas
}

export const MOBILE_RIVALS: RivalProfile[] = [
  {
    id: 'r-golkar',
    party: 'Golkar',
    name: 'Airin Rachmi Diany',
    baseZone: 'Tangsel & Serpong',
    threatScore: 84,
    color: '#EAB308',
    weakness: 'Penetrasi basis pesisir Pantura & buruh Cikupa-Pasar Kemis relatif tipis.',
    counterMove: 'Kunci 100% kuota sembako Pasar Kemis & Kelapa Dua; infiltrasi posyandu Pondok Aren.',
    radar: [90, 68, 72, 82, 85, 86],
  },
  {
    id: 'r-pdip',
    party: 'PDIP',
    name: 'Marinus Gea / Rano Karno',
    baseZone: 'Kota Tangerang & Kosambi',
    threatScore: 76,
    color: '#EF4444',
    weakness: 'Keterikatan jaringan majelis taklim & pesantren kultural rendah di barat kabupaten.',
    counterMove: 'Aktivasi 124 majelis taklim & silaturahmi Kyai NU di Cipondoh, Karawaci, Pakuhaji.',
    radar: [78, 55, 65, 74, 80, 79],
  },
  {
    id: 'r-gerindra',
    party: 'Gerindra',
    name: 'Sufmi Dasco Ahmad',
    baseZone: 'Balaraja & Tigaraksa',
    threatScore: 72,
    color: '#F97316',
    weakness: 'Belum memiliki jaringan warung rakyat permanen berbasis QR transparan.',
    counterMove: 'Ekspansi 24 Warung Mitra di klaster buruh Cikupa-Balaraja dengan kupon rutin.',
    radar: [82, 62, 58, 79, 76, 74],
  },
  {
    id: 'r-pks',
    party: 'PKS',
    name: 'Habib Idrus Salim',
    baseZone: 'Ciputat & Pamulang',
    threatScore: 68,
    color: '#F59E0B',
    weakness: 'Terbatas di perumahan menengah urban, lemah di desa pesisir utara.',
    counterMove: 'Sinergi mahasiswa UIN Ciputat & pertahankan lumbung hijau di Cipondoh & Pantura.',
    radar: [66, 75, 70, 72, 84, 69],
  },
];

export const PKB_RADAR_SCORES: [number, number, number, number, number, number] = [88, 94, 92, 85, 91, 90];

export interface TokohNode {
  id: string;
  label: string;
  count: number;
  votesEstimate: string;
  influencePct: number;
  x: number;
  y: number;
  radius: number;
  color: string;
  leader: string;
  region: string;
  status: string;
  image: string;
}

export const TOKOH_CONSTELLATION: TokohNode[] = [
  { id: 'kyai', label: 'Kyai & Ponpes', count: 42, votesEstimate: '34.200 Suara', influencePct: 94, x: 102, y: 66, radius: 22, color: '#10B981', leader: "KH. Ma'ruf & Forum Pesantren", region: 'Pantura & Pasar Kemis', status: 'Terkonsolidasi 94%', image: '/assets/community-clean.png' },
  { id: 'majelis', label: 'Majelis Taklim', count: 124, votesEstimate: '29.800 Suara', influencePct: 91, x: 258, y: 66, radius: 24, color: '#34D399', leader: 'Hj. Fatimah Az-Zahra', region: 'Cipondoh & Kelapa Dua', status: 'Aktif Mingguan', image: '/assets/kader-portrait.png' },
  { id: 'rw', label: 'Ketua RT / RW', count: 318, votesEstimate: '26.400 Suara', influencePct: 88, x: 64, y: 175, radius: 20, color: '#059669', leader: 'Paguyuban RW Banten III', region: 'Tangerang Raya', status: '286 Komitmen Sah', image: '/assets/kader-hero-banner-bg.png' },
  { id: 'warung', label: 'Mitra Warung', count: 342, votesEstimate: '22.900 Suara', influencePct: 86, x: 296, y: 175, radius: 22, color: '#F2C96B', leader: 'Koperasi Warung Hijau', region: '34 Kecamatan', status: 'Transaksi QR Live', image: '/assets/program-groceries.png' },
  { id: 'pemuda', label: 'Gen-Z & Kampus', count: 86, votesEstimate: '18.500 Suara', influencePct: 79, x: 180, y: 238, radius: 19, color: '#0EA5E9', leader: 'Relawan Muda DaraBaru', region: 'Serpong & Ciputat', status: 'Pertumbuhan +24%', image: '/assets/kader-hero-banner-bg.png' },
];

export interface TpsC1Record {
  id: string;
  tpsName: string;
  kelurahan: string;
  kecamatan: string;
  pkbVotes: number;
  rivalTopVotes: number;
  rivalParty: string;
  saksi: string;
  status: 'Tervalidasi' | 'Perlu Review' | 'Anomali';
  hash: string;
  time: string;
}

export const MOBILE_TPS_C1: TpsC1Record[] = [
  { id: 'C1-01', tpsName: 'TPS 014', kelurahan: 'Bojong Nangka', kecamatan: 'Kelapa Dua', pkbVotes: 148, rivalTopVotes: 62, rivalParty: 'Golkar', saksi: 'Budi Pratama', status: 'Tervalidasi', hash: 'sha256:9f4a...82e1', time: 'Baru saja' },
  { id: 'C1-02', tpsName: 'TPS 008', kelurahan: 'Kuta Baru', kecamatan: 'Pasar Kemis', pkbVotes: 164, rivalTopVotes: 51, rivalParty: 'PKS', saksi: 'Siti Aminah', status: 'Tervalidasi', hash: 'sha256:3c7b...19a4', time: '5 mnt lalu' },
  { id: 'C1-03', tpsName: 'TPS 021', kelurahan: 'Cikokol', kecamatan: 'Tangerang', pkbVotes: 44, rivalTopVotes: 112, rivalParty: 'PDIP', saksi: 'Andi Wijaya', status: 'Anomali', hash: 'sha256:8e1d...04f9', time: '12 mnt lalu' },
  { id: 'C1-04', tpsName: 'TPS 033', kelurahan: 'Cipondoh Makmur', kecamatan: 'Cipondoh', pkbVotes: 139, rivalTopVotes: 74, rivalParty: 'PKS', saksi: 'Ahmad Zaki', status: 'Tervalidasi', hash: 'sha256:7a2c...55b0', time: '18 mnt lalu' },
  { id: 'C1-05', tpsName: 'TPS 005', kelurahan: 'Jurang Mangu Barat', kecamatan: 'Pondok Aren', pkbVotes: 121, rivalTopVotes: 95, rivalParty: 'Golkar', saksi: 'Rina Kusuma', status: 'Perlu Review', hash: 'sha256:1b9f...44d2', time: '25 mnt lalu' },
];

export interface AiPresetPrompt {
  id: string;
  label: string;
  headline: string;
  metric: string;
  summary: string;
  actions: string[];
}

export const GREEN_AI_PRESETS: AiPresetPrompt[] = [
  {
    id: 'serang',
    label: 'Prioritas Serang',
    headline: 'Top 3 Lumbung Konversi Tercepat',
    metric: '+4.850 Potensi Suara Baru',
    summary: 'Fokuskan 65% kupon sembako dan tim meja posyandu ke Kuta Baru (Pasar Kemis), Bojong Nangka (Kelapa Dua), dan Cipondoh Makmur. Rasio konversi KK saat ini 78.4%.',
    actions: ['Tambah 120 paket sembako di Kuta Baru', 'Jadwalkan kunjungan tokoh di Cipondoh Makmur', 'Aktifkan 4 korlap tambahan di Bojong Nangka'],
  },
  {
    id: 'tangsel',
    label: 'Celah Tangsel',
    headline: 'Strategi Penetrasi Pondok Aren & Serpong',
    metric: 'Surplus +11.200 Margin Aman',
    summary: 'Golkar dominan di perumahan klaster besar, namun kampung dalam & majelis ibu-ibu di Jurang Mangu Barat dan Rawa Buntu terbuka lebar bagi PKB.',
    actions: ['Buka 6 Warung Mitra baru di Jurang Mangu', 'Gelar Posyandu Gizi di Rawa Buntu', 'Kunci komitmen 24 Ketua RT di Serpong'],
  },
  {
    id: 'kursi2',
    label: 'Kunci Kursi ke-2',
    headline: 'Simulasi Sainte-Laguë Pembagi ÷3',
    metric: 'Butuh 198.400 Total Suara',
    summary: 'Dengan tambahan +55.600 suara terverifikasi dari klaster industri Cikupa-Balaraja dan Pantura, PKB dapat mengamankan Kursi ke-9/ke-10 DPR RI.',
    actions: ['Ekspansi 30 Warung Mitra di zona buruh', 'Kawal 100% saksi di 192 TPS Pasar Kemis', 'Kampanye digital Gen-Z kampus Ciputat'],
  },
  {
    id: 'anomali',
    label: 'Audit Saksi TPS',
    headline: 'Mitigasi Anomali C1 Kota Tangerang',
    metric: '1 TPS Butuh Verifikasi Ulang',
    summary: 'Terdeteksi deviasi 22% antara DPT terdata dan entri awal di TPS 021 Cikokol. Segera verifikasi foto plano C1 bersama Korlap.',
    actions: ['Hubungi saksi TPS 021 Andi Wijaya', 'Cocokkan hash foto C1 Plano', 'Siapkan saksi cadangan di Kec. Tangerang'],
  },
];

export interface VelocityDay {
  day: string;
  date: string;
  nik: number;
  posyandu: number;
  warung: number;
  nu: number;
  canvassing: number;
}

export const VELOCITY_DAYS: VelocityDay[] = [
  { day: 'Sen', date: '15 Nov', nik: 98, posyandu: 36, warung: 28, nu: 20, canvassing: 14 },
  { day: 'Sel', date: '16 Nov', nik: 112, posyandu: 42, warung: 31, nu: 22, canvassing: 17 },
  { day: 'Rab', date: '17 Nov', nik: 105, posyandu: 39, warung: 29, nu: 21, canvassing: 16 },
  { day: 'Kam', date: '18 Nov', nik: 126, posyandu: 48, warung: 35, nu: 25, canvassing: 18 },
  { day: 'Jum', date: '19 Nov', nik: 119, posyandu: 43, warung: 32, nu: 27, canvassing: 17 },
  { day: 'Sab', date: '20 Nov', nik: 134, posyandu: 51, warung: 38, nu: 26, canvassing: 19 },
  { day: 'Min', date: '21 Nov', nik: 142, posyandu: 54, warung: 41, nu: 28, canvassing: 19 },
];

export const FIELD_GALLERY_SLOTS = [
  {
    id: 'g-1',
    title: 'Konsolidasi Kader Tangerang Raya',
    subtitle: '34 Kecamatan · 18.420 KK Terkunci',
    tag: 'Lapangan Aktif',
    image: '/assets/rano-alfath-tangerang-hero.jpg',
    targetModule: 'tokoh' as const,
  },
  {
    id: 'g-2',
    title: 'Operasional Warung Mitra & Kupon',
    subtitle: '342 Warung · QRIS Settlement Real-Time',
    tag: 'Logistik Sembako',
    image: '/assets/program-groceries.png',
    targetModule: 'warung' as const,
  },
  {
    id: 'g-3',
    title: 'Meja Posyandu Gizi & Balita',
    subtitle: 'Konversi Basis Ibu Rumah Tangga 82%',
    tag: 'Posyandu Pintar',
    image: '/assets/kader-portrait.png',
    targetModule: 'pemilih' as const,
  },
  {
    id: 'g-4',
    title: 'Silaturahmi Majelis & Kultural NU',
    subtitle: '42 Pondok Pesantren & 124 Majelis',
    tag: 'Basis Kultural',
    image: '/assets/community-clean.png',
    targetModule: 'tokoh' as const,
  },
  {
    id: 'g-5',
    title: 'Kawal Saksi TPS & Plano C1',
    subtitle: '4.280 Saksi Tervalidasi SHA-256',
    tag: 'Real-Count',
    image: '/assets/delivery-clean.png',
    targetModule: 'kawal' as const,
  },
];
