import React, { useState } from 'react';
import { Pagination } from './Pagination';
import {
  MapPin,
  Filter,
  Search,
  ChevronDown,
  ArrowUpDown,
  Target,
  ExternalLink,
  ShieldAlert,
  Building,
  CheckCircle2,
  Layers,
  Sparkles,
  Info,
  Maximize2
} from 'lucide-react';

export interface KecamatanMapNode {
  id: string;
  name: string;
  cityName: 'Kabupaten Tangerang' | 'Kota Tangerang' | 'Kota Tangerang Selatan';
  x: number;
  y: number;
  w: number;
  h: number;
  quotaTarget: number;
  tpsCount: number;
  opportunityScore: number; // 0 - 1
  zone: 'HIJAU_SERANG' | 'KUNING_INFILTRASI' | 'MERAH_BERTAHAN';
  keyKelurahan: string;
  rivalDominant: string;
  warungCount: number;
  dpt: number;
  isPriorityBeacon?: boolean;
}

export interface KelurahanData {
  id: string;
  cityName: string;
  kecamatanName: string;
  kelurahanName: string;
  dpt: number;
  tpsCount: number;
  opportunityScore: number; // 0 - 1
  zone: 'HIJAU_SERANG' | 'KUNING_INFILTRASI' | 'MERAH_BERTAHAN';
  quotaTarget: number;
  suaraPkb2024: number;
  rivalDominant: string;
  warungCount: number;
}

// Data Kecamatan Se-Dapil Banten III (Tangerang Raya)
const KECAMATAN_NODES: KecamatanMapNode[] = [
  // --- KABUPATEN TANGERANG (29 Kecamatan, Key Clusters) ---
  {
    id: 'KEC-KAB-TLK',
    name: 'Teluknaga',
    cityName: 'Kabupaten Tangerang',
    x: 325,
    y: 40,
    w: 110,
    h: 62,
    quotaTarget: 9600,
    tpsCount: 118,
    opportunityScore: 0.72,
    zone: 'HIJAU_SERANG',
    keyKelurahan: 'Kp. Melayu Barat',
    rivalDominant: 'Golkar (Airin)',
    warungCount: 14,
    dpt: 38200,
  },
  {
    id: 'KEC-KAB-KSB',
    name: 'Kosambi',
    cityName: 'Kabupaten Tangerang',
    x: 445,
    y: 40,
    w: 110,
    h: 62,
    quotaTarget: 8500,
    tpsCount: 105,
    opportunityScore: 0.67,
    zone: 'KUNING_INFILTRASI',
    keyKelurahan: 'Salembaran Jaya',
    rivalDominant: 'PDIP (Rano Karno)',
    warungCount: 10,
    dpt: 34100,
  },
  {
    id: 'KEC-KAB-RJG',
    name: 'Rajeg',
    cityName: 'Kabupaten Tangerang',
    x: 205,
    y: 80,
    w: 110,
    h: 62,
    quotaTarget: 11000,
    tpsCount: 138,
    opportunityScore: 0.69,
    zone: 'KUNING_INFILTRASI',
    keyKelurahan: 'Sukatani',
    rivalDominant: 'PKS (Habib Idrus)',
    warungCount: 12,
    dpt: 44500,
  },
  {
    id: 'KEC-KAB-SPT',
    name: 'Sepatan',
    cityName: 'Kabupaten Tangerang',
    x: 325,
    y: 112,
    w: 110,
    h: 62,
    quotaTarget: 8900,
    tpsCount: 112,
    opportunityScore: 0.71,
    zone: 'HIJAU_SERANG',
    keyKelurahan: 'Kayu Agung',
    rivalDominant: 'Golkar (Airin)',
    warungCount: 11,
    dpt: 36800,
  },
  {
    id: 'KEC-KAB-PKM',
    name: 'Pasar Kemis',
    cityName: 'Kabupaten Tangerang',
    x: 205,
    y: 152,
    w: 110,
    h: 66,
    quotaTarget: 15100,
    tpsCount: 184,
    opportunityScore: 0.76,
    zone: 'HIJAU_SERANG',
    keyKelurahan: 'Kuta Bumi',
    rivalDominant: 'PKS (Habib Idrus)',
    warungCount: 22,
    dpt: 52300,
    isPriorityBeacon: true,
  },
  {
    id: 'KEC-KAB-BLR',
    name: 'Balaraja',
    cityName: 'Kabupaten Tangerang',
    x: 85,
    y: 180,
    w: 110,
    h: 62,
    quotaTarget: 10400,
    tpsCount: 130,
    opportunityScore: 0.65,
    zone: 'KUNING_INFILTRASI',
    keyKelurahan: 'Saga & Balaraja',
    rivalDominant: 'PDIP (Marinus Gea)',
    warungCount: 13,
    dpt: 41800,
  },
  {
    id: 'KEC-KAB-TGR',
    name: 'Tigaraksa',
    cityName: 'Kabupaten Tangerang',
    x: 85,
    y: 252,
    w: 110,
    h: 66,
    quotaTarget: 11200,
    tpsCount: 142,
    opportunityScore: 0.70,
    zone: 'KUNING_INFILTRASI',
    keyKelurahan: 'Kadu Agung',
    rivalDominant: 'Golkar (Airin)',
    warungCount: 16,
    dpt: 45200,
  },
  {
    id: 'KEC-KAB-CKP',
    name: 'Cikupa',
    cityName: 'Kabupaten Tangerang',
    x: 205,
    y: 228,
    w: 110,
    h: 64,
    quotaTarget: 12800,
    tpsCount: 156,
    opportunityScore: 0.74,
    zone: 'HIJAU_SERANG',
    keyKelurahan: 'Bojong & Cikupa',
    rivalDominant: 'PDIP (Marinus Gea)',
    warungCount: 17,
    dpt: 49500,
  },
  {
    id: 'KEC-KAB-PNG',
    name: 'Panongan',
    cityName: 'Kabupaten Tangerang',
    x: 205,
    y: 302,
    w: 110,
    h: 62,
    quotaTarget: 8600,
    tpsCount: 106,
    opportunityScore: 0.68,
    zone: 'KUNING_INFILTRASI',
    keyKelurahan: 'Ciakar',
    rivalDominant: 'Golkar (Airin)',
    warungCount: 10,
    dpt: 35100,
  },
  {
    id: 'KEC-KAB-CRG',
    name: 'Curug',
    cityName: 'Kabupaten Tangerang',
    x: 325,
    y: 260,
    w: 110,
    h: 64,
    quotaTarget: 7200,
    tpsCount: 98,
    opportunityScore: 0.61,
    zone: 'KUNING_INFILTRASI',
    keyKelurahan: 'Curug Kulon',
    rivalDominant: 'Golkar (Airin)',
    warungCount: 8,
    dpt: 29400,
  },
  {
    id: 'KEC-KAB-KLD',
    name: 'Kelapa Dua',
    cityName: 'Kabupaten Tangerang',
    x: 325,
    y: 334,
    w: 114,
    h: 68,
    quotaTarget: 14200,
    tpsCount: 162,
    opportunityScore: 0.88,
    zone: 'HIJAU_SERANG',
    keyKelurahan: 'Bojong Nangka',
    rivalDominant: 'PDIP (Marinus Gea)',
    warungCount: 18,
    dpt: 48920,
    isPriorityBeacon: true,
  },
  {
    id: 'KEC-KAB-LGK',
    name: 'Legok',
    cityName: 'Kabupaten Tangerang',
    x: 205,
    y: 374,
    w: 110,
    h: 62,
    quotaTarget: 8200,
    tpsCount: 102,
    opportunityScore: 0.66,
    zone: 'KUNING_INFILTRASI',
    keyKelurahan: 'Babakan Barat',
    rivalDominant: 'Golkar (Airin)',
    warungCount: 9,
    dpt: 33200,
  },
  {
    id: 'KEC-KAB-CSK',
    name: 'Cisauk',
    cityName: 'Kabupaten Tangerang',
    x: 325,
    y: 412,
    w: 110,
    h: 60,
    quotaTarget: 7800,
    tpsCount: 94,
    opportunityScore: 0.63,
    zone: 'KUNING_INFILTRASI',
    keyKelurahan: 'Sampora & Cibogo',
    rivalDominant: 'PKS (Habib Idrus)',
    warungCount: 8,
    dpt: 31200,
  },

  // --- KOTA TANGERANG (13 Kecamatan, Key Clusters) ---
  {
    id: 'KEC-TNG-BND',
    name: 'Benda',
    cityName: 'Kota Tangerang',
    x: 565,
    y: 40,
    w: 105,
    h: 62,
    quotaTarget: 5400,
    tpsCount: 76,
    opportunityScore: 0.58,
    zone: 'KUNING_INFILTRASI',
    keyKelurahan: 'Jurumudi',
    rivalDominant: 'NasDem (Wahidin Halim)',
    warungCount: 7,
    dpt: 23800,
  },
  {
    id: 'KEC-TNG-NGL',
    name: 'Neglasari',
    cityName: 'Kota Tangerang',
    x: 460,
    y: 112,
    w: 105,
    h: 60,
    quotaTarget: 6200,
    tpsCount: 82,
    opportunityScore: 0.62,
    zone: 'KUNING_INFILTRASI',
    keyKelurahan: 'Mekar Sari',
    rivalDominant: 'NasDem (Wahidin Halim)',
    warungCount: 8,
    dpt: 25400,
  },
  {
    id: 'KEC-TNG-BTC',
    name: 'Batuceper',
    cityName: 'Kota Tangerang',
    x: 575,
    y: 112,
    w: 105,
    h: 60,
    quotaTarget: 6800,
    tpsCount: 88,
    opportunityScore: 0.65,
    zone: 'KUNING_INFILTRASI',
    keyKelurahan: 'Poris Gaga',
    rivalDominant: 'NasDem (Wahidin Halim)',
    warungCount: 9,
    dpt: 27900,
  },
  {
    id: 'KEC-TNG-PRK',
    name: 'Periuk',
    cityName: 'Kota Tangerang',
    x: 445,
    y: 182,
    w: 105,
    h: 62,
    quotaTarget: 7900,
    tpsCount: 96,
    opportunityScore: 0.73,
    zone: 'HIJAU_SERANG',
    keyKelurahan: 'Gebang Raya',
    rivalDominant: 'PDIP (Rano Karno)',
    warungCount: 11,
    dpt: 32600,
  },
  {
    id: 'KEC-TNG-KRW',
    name: 'Karawaci',
    cityName: 'Kota Tangerang',
    x: 560,
    y: 182,
    w: 110,
    h: 64,
    quotaTarget: 9400,
    tpsCount: 116,
    opportunityScore: 0.75,
    zone: 'HIJAU_SERANG',
    keyKelurahan: 'Nusa Jaya',
    rivalDominant: 'NasDem (Wahidin Halim)',
    warungCount: 13,
    dpt: 38700,
  },
  {
    id: 'KEC-TNG-CPD',
    name: 'Cipondoh',
    cityName: 'Kota Tangerang',
    x: 680,
    y: 172,
    w: 114,
    h: 68,
    quotaTarget: 11500,
    tpsCount: 138,
    opportunityScore: 0.82,
    zone: 'HIJAU_SERANG',
    keyKelurahan: 'Cipondoh Makmur',
    rivalDominant: 'NasDem (Wahidin Halim)',
    warungCount: 14,
    dpt: 39450,
    isPriorityBeacon: true,
  },
  {
    id: 'KEC-TNG-TNG',
    name: 'Tangerang',
    cityName: 'Kota Tangerang',
    x: 560,
    y: 256,
    w: 105,
    h: 62,
    quotaTarget: 4100,
    tpsCount: 82,
    opportunityScore: 0.42,
    zone: 'MERAH_BERTAHAN',
    keyKelurahan: 'Sukasari',
    rivalDominant: 'PDIP (Rano Karno)',
    warungCount: 4,
    dpt: 24500,
  },
  {
    id: 'KEC-TNG-JTW',
    name: 'Jatiuwung',
    cityName: 'Kota Tangerang',
    x: 445,
    y: 256,
    w: 105,
    h: 62,
    quotaTarget: 6500,
    tpsCount: 84,
    opportunityScore: 0.60,
    zone: 'KUNING_INFILTRASI',
    keyKelurahan: 'Manis Jaya',
    rivalDominant: 'Golkar (Airin)',
    warungCount: 8,
    dpt: 26800,
  },
  {
    id: 'KEC-TNG-PNG',
    name: 'Pinang',
    cityName: 'Kota Tangerang',
    x: 560,
    y: 328,
    w: 110,
    h: 64,
    quotaTarget: 8900,
    tpsCount: 122,
    opportunityScore: 0.68,
    zone: 'KUNING_INFILTRASI',
    keyKelurahan: 'Kunciran Indah',
    rivalDominant: 'NasDem (Wahidin Halim)',
    warungCount: 9,
    dpt: 36800,
  },
  {
    id: 'KEC-TNG-CLD',
    name: 'Ciledug',
    cityName: 'Kota Tangerang',
    x: 680,
    y: 250,
    w: 110,
    h: 64,
    quotaTarget: 10200,
    tpsCount: 128,
    opportunityScore: 0.64,
    zone: 'KUNING_INFILTRASI',
    keyKelurahan: 'Sudimara Barat',
    rivalDominant: 'PKS (Habib Idrus)',
    warungCount: 12,
    dpt: 42100,
  },
  {
    id: 'KEC-TNG-KRT',
    name: 'Karang Tengah',
    cityName: 'Kota Tangerang',
    x: 800,
    y: 215,
    w: 105,
    h: 60,
    quotaTarget: 7100,
    tpsCount: 92,
    opportunityScore: 0.59,
    zone: 'KUNING_INFILTRASI',
    keyKelurahan: 'Pondok Bahar',
    rivalDominant: 'Golkar (Airin)',
    warungCount: 8,
    dpt: 30400,
  },
  {
    id: 'KEC-TNG-LRG',
    name: 'Larangan',
    cityName: 'Kota Tangerang',
    x: 800,
    y: 285,
    w: 105,
    h: 60,
    quotaTarget: 6800,
    tpsCount: 89,
    opportunityScore: 0.52,
    zone: 'MERAH_BERTAHAN',
    keyKelurahan: 'Kreo & Larangan',
    rivalDominant: 'PKS (Habib Idrus)',
    warungCount: 7,
    dpt: 29500,
  },

  // --- KOTA TANGERANG SELATAN (7 Kecamatan) ---
  {
    id: 'KEC-SEL-SPU',
    name: 'Serpong Utara',
    cityName: 'Kota Tangerang Selatan',
    x: 460,
    y: 360,
    w: 110,
    h: 64,
    quotaTarget: 8600,
    tpsCount: 108,
    opportunityScore: 0.70,
    zone: 'KUNING_INFILTRASI',
    keyKelurahan: 'Pondok Jagung',
    rivalDominant: 'Golkar (Airin)',
    warungCount: 10,
    dpt: 35800,
  },
  {
    id: 'KEC-SEL-PNA',
    name: 'Pondok Aren',
    cityName: 'Kota Tangerang Selatan',
    x: 680,
    y: 334,
    w: 114,
    h: 68,
    quotaTarget: 12000,
    tpsCount: 145,
    opportunityScore: 0.79,
    zone: 'HIJAU_SERANG',
    keyKelurahan: 'Jurang Mangu Timur',
    rivalDominant: 'Golkar (Airin)',
    warungCount: 15,
    dpt: 42100,
    isPriorityBeacon: true,
  },
  {
    id: 'KEC-SEL-SRP',
    name: 'Serpong',
    cityName: 'Kota Tangerang Selatan',
    x: 460,
    y: 434,
    w: 110,
    h: 62,
    quotaTarget: 10500,
    tpsCount: 124,
    opportunityScore: 0.73,
    zone: 'HIJAU_SERANG',
    keyKelurahan: 'Lengkong Gudang',
    rivalDominant: 'Golkar (Airin)',
    warungCount: 13,
    dpt: 43200,
  },
  {
    id: 'KEC-SEL-STU',
    name: 'Setu',
    cityName: 'Kota Tangerang Selatan',
    x: 580,
    y: 434,
    w: 105,
    h: 62,
    quotaTarget: 5900,
    tpsCount: 78,
    opportunityScore: 0.65,
    zone: 'KUNING_INFILTRASI',
    keyKelurahan: 'Muncul & Babakan',
    rivalDominant: 'PKS (Habib Idrus)',
    warungCount: 7,
    dpt: 24600,
  },
  {
    id: 'KEC-SEL-PML',
    name: 'Pamulang',
    cityName: 'Kota Tangerang Selatan',
    x: 695,
    y: 420,
    w: 110,
    h: 66,
    quotaTarget: 9800,
    tpsCount: 150,
    opportunityScore: 0.64,
    zone: 'KUNING_INFILTRASI',
    keyKelurahan: 'Pamulang Barat',
    rivalDominant: 'PKS (Habib Idrus)',
    warungCount: 11,
    dpt: 45600,
  },
  {
    id: 'KEC-SEL-CPT',
    name: 'Ciputat',
    cityName: 'Kota Tangerang Selatan',
    x: 815,
    y: 365,
    w: 105,
    h: 62,
    quotaTarget: 8400,
    tpsCount: 110,
    opportunityScore: 0.62,
    zone: 'KUNING_INFILTRASI',
    keyKelurahan: 'Cipayung & Ciputat',
    rivalDominant: 'Golkar (Airin)',
    warungCount: 10,
    dpt: 36200,
  },
  {
    id: 'KEC-SEL-CTM',
    name: 'Ciputat Timur',
    cityName: 'Kota Tangerang Selatan',
    x: 815,
    y: 436,
    w: 105,
    h: 60,
    quotaTarget: 7100,
    tpsCount: 92,
    opportunityScore: 0.54,
    zone: 'MERAH_BERTAHAN',
    keyKelurahan: 'Pisangan & Rengas',
    rivalDominant: 'Golkar (Airin)',
    warungCount: 8,
    dpt: 30800,
  },
];

// Basis Data Kelurahan Prioritas Banten III
const INITIAL_TERRITORIES_DATA: KelurahanData[] = [
  {
    id: 'B3-KAB-01',
    cityName: 'Kabupaten Tangerang',
    kecamatanName: 'Kelapa Dua',
    kelurahanName: 'Bojong Nangka',
    dpt: 48920,
    tpsCount: 162,
    opportunityScore: 0.88,
    zone: 'HIJAU_SERANG',
    quotaTarget: 14200,
    suaraPkb2024: 6850,
    rivalDominant: 'PDIP (Marinus Gea)',
    warungCount: 18,
  },
  {
    id: 'B3-TNG-01',
    cityName: 'Kota Tangerang',
    kecamatanName: 'Cipondoh',
    kelurahanName: 'Cipondoh Makmur',
    dpt: 39450,
    tpsCount: 138,
    opportunityScore: 0.82,
    zone: 'HIJAU_SERANG',
    quotaTarget: 11500,
    suaraPkb2024: 5920,
    rivalDominant: 'NasDem (Wahidin Halim)',
    warungCount: 14,
  },
  {
    id: 'B3-SEL-01',
    cityName: 'Kota Tangerang Selatan',
    kecamatanName: 'Pondok Aren',
    kelurahanName: 'Jurang Mangu Timur',
    dpt: 42100,
    tpsCount: 145,
    opportunityScore: 0.79,
    zone: 'HIJAU_SERANG',
    quotaTarget: 12000,
    suaraPkb2024: 5100,
    rivalDominant: 'Golkar (Airin)',
    warungCount: 15,
  },
  {
    id: 'B3-KAB-02',
    cityName: 'Kabupaten Tangerang',
    kecamatanName: 'Pasar Kemis',
    kelurahanName: 'Kuta Bumi',
    dpt: 52300,
    tpsCount: 184,
    opportunityScore: 0.76,
    zone: 'HIJAU_SERANG',
    quotaTarget: 15100,
    suaraPkb2024: 6400,
    rivalDominant: 'PKS (Habib Idrus)',
    warungCount: 22,
  },
  {
    id: 'B3-TNG-02',
    cityName: 'Kota Tangerang',
    kecamatanName: 'Pinang',
    kelurahanName: 'Kunciran Indah',
    dpt: 36800,
    tpsCount: 122,
    opportunityScore: 0.68,
    zone: 'KUNING_INFILTRASI',
    quotaTarget: 8900,
    suaraPkb2024: 3820,
    rivalDominant: 'NasDem (Wahidin Halim)',
    warungCount: 9,
  },
  {
    id: 'B3-SEL-02',
    cityName: 'Kota Tangerang Selatan',
    kecamatanName: 'Pamulang',
    kelurahanName: 'Pamulang Barat',
    dpt: 45600,
    tpsCount: 150,
    opportunityScore: 0.64,
    zone: 'KUNING_INFILTRASI',
    quotaTarget: 9800,
    suaraPkb2024: 4100,
    rivalDominant: 'PKS (Habib Idrus)',
    warungCount: 11,
  },
  {
    id: 'B3-KAB-03',
    cityName: 'Kabupaten Tangerang',
    kecamatanName: 'Curug',
    kelurahanName: 'Curug Kulon',
    dpt: 29400,
    tpsCount: 98,
    opportunityScore: 0.61,
    zone: 'KUNING_INFILTRASI',
    quotaTarget: 7200,
    suaraPkb2024: 3150,
    rivalDominant: 'Golkar (Airin)',
    warungCount: 8,
  },
  {
    id: 'B3-TNG-03',
    cityName: 'Kota Tangerang',
    kecamatanName: 'Tangerang',
    kelurahanName: 'Sukasari',
    dpt: 24500,
    tpsCount: 82,
    opportunityScore: 0.42,
    zone: 'MERAH_BERTAHAN',
    quotaTarget: 4100,
    suaraPkb2024: 1850,
    rivalDominant: 'PDIP (Rano Karno)',
    warungCount: 4,
  },
  {
    id: 'B3-SEL-03',
    cityName: 'Kota Tangerang Selatan',
    kecamatanName: 'Serpong',
    kelurahanName: 'Lengkong Gudang',
    dpt: 43200,
    tpsCount: 124,
    opportunityScore: 0.73,
    zone: 'HIJAU_SERANG',
    quotaTarget: 10500,
    suaraPkb2024: 4800,
    rivalDominant: 'Golkar (Airin)',
    warungCount: 13,
  },
  {
    id: 'B3-KAB-04',
    cityName: 'Kabupaten Tangerang',
    kecamatanName: 'Cikupa',
    kelurahanName: 'Bojong',
    dpt: 49500,
    tpsCount: 156,
    opportunityScore: 0.74,
    zone: 'HIJAU_SERANG',
    quotaTarget: 12800,
    suaraPkb2024: 5600,
    rivalDominant: 'PDIP (Marinus Gea)',
    warungCount: 17,
  },
  {
    id: 'B3-TNG-04',
    cityName: 'Kota Tangerang',
    kecamatanName: 'Karawaci',
    kelurahanName: 'Nusa Jaya',
    dpt: 38700,
    tpsCount: 116,
    opportunityScore: 0.75,
    zone: 'HIJAU_SERANG',
    quotaTarget: 9400,
    suaraPkb2024: 4300,
    rivalDominant: 'NasDem (Wahidin Halim)',
    warungCount: 13,
  },
  {
    id: 'B3-SEL-04',
    cityName: 'Kota Tangerang Selatan',
    kecamatanName: 'Ciputat',
    kelurahanName: 'Cipayung',
    dpt: 36200,
    tpsCount: 110,
    opportunityScore: 0.62,
    zone: 'KUNING_INFILTRASI',
    quotaTarget: 8400,
    suaraPkb2024: 3600,
    rivalDominant: 'Golkar (Airin)',
    warungCount: 10,
  },
];

type MetricDisplay = 'TARGET' | 'TPS' | 'OPPORTUNITY';

export const DapilTpsView: React.FC = () => {
  const [selectedCity, setSelectedCity] = useState<string>('ALL');
  const [selectedZone, setSelectedZone] = useState<string>('ALL');
  const [activeKecamatan, setActiveKecamatan] = useState<KecamatanMapNode | null>(null);
  const [searchQuery, setSearchQuery] = useState<string>('');
  const [metricDisplay, setMetricDisplay] = useState<MetricDisplay>('TARGET');
  const [sortField, setSortField] = useState<keyof KelurahanData>('opportunityScore');
  const [sortAsc, setSortAsc] = useState<boolean>(false);
  const [selectedKelurahan, setSelectedKelurahan] = useState<KelurahanData | null>(null);
  const [hoveredKecamatan, setHoveredKecamatan] = useState<KecamatanMapNode | null>(null);
  const [currentPage, setCurrentPage] = useState<number>(1);
  const pageSize = 5;

  // Filter Kecamatan for the Map
  const visibleKecamatans = KECAMATAN_NODES.filter((k) => {
    if (selectedCity !== 'ALL' && k.cityName !== selectedCity) return false;
    if (selectedZone !== 'ALL' && k.zone !== selectedZone) return false;
    return true;
  });

  // Filter Kelurahan Data for Table
  const filteredTerritories = INITIAL_TERRITORIES_DATA
    .filter((t) => {
      if (selectedCity !== 'ALL' && t.cityName !== selectedCity) return false;
      if (selectedZone !== 'ALL' && t.zone !== selectedZone) return false;
      if (activeKecamatan && t.kecamatanName.toLowerCase() !== activeKecamatan.name.toLowerCase()) {
        return false;
      }
      if (
        searchQuery &&
        !t.kelurahanName.toLowerCase().includes(searchQuery.toLowerCase()) &&
        !t.kecamatanName.toLowerCase().includes(searchQuery.toLowerCase())
      ) {
        return false;
      }
      return true;
    })
    .sort((a, b) => {
      const valA = a[sortField];
      const valB = b[sortField];
      if (typeof valA === 'number' && typeof valB === 'number') {
        return sortAsc ? valA - valB : valB - valA;
      }
      return 0;
    });

  const handleSort = (field: keyof KelurahanData) => {
    if (sortField === field) {
      setSortAsc(!sortAsc);
    } else {
      setSortField(field);
      setSortAsc(false);
    }
  };

  const handleKecamatanClick = (node: KecamatanMapNode) => {
    if (activeKecamatan?.id === node.id) {
      setActiveKecamatan(null);
    } else {
      setActiveKecamatan(node);
      // Auto-sync city filter
      setSelectedCity(node.cityName);
    }
  };

  const formatMetricVal = (node: KecamatanMapNode) => {
    if (metricDisplay === 'TARGET') {
      return `${(node.quotaTarget / 1000).toFixed(1)}k`;
    }
    if (metricDisplay === 'TPS') {
      return `${node.tpsCount}`;
    }
    return `${(node.opportunityScore * 100).toFixed(0)}%`;
  };

  const getZoneColor = (zone: 'HIJAU_SERANG' | 'KUNING_INFILTRASI' | 'MERAH_BERTAHAN') => {
    if (zone === 'HIJAU_SERANG') return { fill: '#ECFDF5', border: '#10B981', text: '#065F46', badge: '#D1FAE5' };
    if (zone === 'KUNING_INFILTRASI') return { fill: '#FFFBEB', border: '#F59E0B', text: '#92400E', badge: '#FEF3C7' };
    return { fill: '#FEF2F2', border: '#EF4444', text: '#991B1B', badge: '#FEE2E2' };
  };

  return (
    <div className="sainte-simulator-wrapper" style={{ width: '100%', maxWidth: '100%' }}>
      {/* 1. Header Ringkasan Geotargeting (Daerah Dibuat Lebih Luas & Tanpa Capslock) */}
      <div className="sim-header-card" style={{ padding: '1.75rem 2rem' }}>
        <div className="sim-header-top">
          <div>
            <div className="sim-kicker">Pemetaan Suara Teritorial · Dapil Banten III</div>
            <h2 className="sim-title" style={{ fontSize: '1.6rem', color: '#0F172A', fontWeight: 800 }}>
              Peta Wilayah &amp; Sebaran Suara TPS
            </h2>
            <p className="sim-subtitle" style={{ fontSize: '0.875rem', color: '#64748B', marginTop: '0.35rem' }}>
              Analisis spasial potensi pemilih, sebaran TPS per kecamatan, kantong suara kultural Nahdlatul Ulama, dan penetrasi lapangan Moh. Rano Alfath.
            </p>
          </div>

          <div style={{ display: 'flex', gap: '0.6rem', alignItems: 'center', flexWrap: 'wrap' }}>
            <span
              className="mint-key-badge"
              style={{
                padding: '0.5rem 1rem',
                fontSize: '0.85rem',
                borderRadius: '12px',
                background: '#E8F5EE',
                color: '#0A5C36',
                fontWeight: 700,
                border: '1px solid rgba(10, 92, 54, 0.15)',
              }}
            >
              Total 18.240 TPS Terpetakan
            </span>
          </div>
        </div>

        {/* 3 Summary Territory KPI Boxes */}
        <div style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fit, minmax(280px, 1fr))', gap: '1.25rem', marginTop: '0.25rem' }}>
          <div
            onClick={() => { setSelectedCity('Kabupaten Tangerang'); setActiveKecamatan(null); }}
            style={{
              background: selectedCity === 'Kabupaten Tangerang' ? '#F0FDF4' : '#F8FAF9',
              border: selectedCity === 'Kabupaten Tangerang' ? '2px solid #0A5C36' : '1px solid var(--mint-border)',
              borderRadius: '16px',
              padding: '1.25rem',
              cursor: 'pointer',
              transition: 'all 0.2s ease',
              boxShadow: selectedCity === 'Kabupaten Tangerang' ? '0 4px 12px rgba(10, 92, 54, 0.1)' : 'none',
            }}
          >
            <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center' }}>
              <span style={{ fontSize: '0.825rem', color: '#475569', fontWeight: 700 }}>Kabupaten Tangerang</span>
              <span style={{ fontSize: '0.7rem', padding: '0.2rem 0.5rem', background: '#E2E8F0', borderRadius: '6px', fontWeight: 600 }}>29 Kecamatan</span>
            </div>
            <div style={{ fontSize: '1.75rem', fontWeight: 800, fontFamily: 'var(--mint-font-mono)', color: '#0A5C36', marginTop: '0.4rem' }}>
              9.016 TPS
            </div>
            <div style={{ display: 'flex', justifyContent: 'space-between', marginTop: '0.35rem', fontSize: '0.8rem', color: '#056835', fontWeight: 600 }}>
              <span>Target: 265.000 Suara Sah</span>
              <span>49.4% Total Dapil</span>
            </div>
          </div>

          <div
            onClick={() => { setSelectedCity('Kota Tangerang'); setActiveKecamatan(null); }}
            style={{
              background: selectedCity === 'Kota Tangerang' ? '#F0FDF4' : '#F8FAF9',
              border: selectedCity === 'Kota Tangerang' ? '2px solid #0A5C36' : '1px solid var(--mint-border)',
              borderRadius: '16px',
              padding: '1.25rem',
              cursor: 'pointer',
              transition: 'all 0.2s ease',
              boxShadow: selectedCity === 'Kota Tangerang' ? '0 4px 12px rgba(10, 92, 54, 0.1)' : 'none',
            }}
          >
            <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center' }}>
              <span style={{ fontSize: '0.825rem', color: '#475569', fontWeight: 700 }}>Kota Tangerang</span>
              <span style={{ fontSize: '0.7rem', padding: '0.2rem 0.5rem', background: '#E2E8F0', borderRadius: '6px', fontWeight: 600 }}>13 Kecamatan</span>
            </div>
            <div style={{ fontSize: '1.75rem', fontWeight: 800, fontFamily: 'var(--mint-font-mono)', color: '#0A5C36', marginTop: '0.4rem' }}>
              5.174 TPS
            </div>
            <div style={{ display: 'flex', justifyContent: 'space-between', marginTop: '0.35rem', fontSize: '0.8rem', color: '#056835', fontWeight: 600 }}>
              <span>Target: 165.000 Suara Sah</span>
              <span>28.4% Total Dapil</span>
            </div>
          </div>

          <div
            onClick={() => { setSelectedCity('Kota Tangerang Selatan'); setActiveKecamatan(null); }}
            style={{
              background: selectedCity === 'Kota Tangerang Selatan' ? '#F0FDF4' : '#F8FAF9',
              border: selectedCity === 'Kota Tangerang Selatan' ? '2px solid #0A5C36' : '1px solid var(--mint-border)',
              borderRadius: '16px',
              padding: '1.25rem',
              cursor: 'pointer',
              transition: 'all 0.2s ease',
              boxShadow: selectedCity === 'Kota Tangerang Selatan' ? '0 4px 12px rgba(10, 92, 54, 0.1)' : 'none',
            }}
          >
            <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center' }}>
              <span style={{ fontSize: '0.825rem', color: '#475569', fontWeight: 700 }}>Kota Tangerang Selatan</span>
              <span style={{ fontSize: '0.7rem', padding: '0.2rem 0.5rem', background: '#E2E8F0', borderRadius: '6px', fontWeight: 600 }}>7 Kecamatan</span>
            </div>
            <div style={{ fontSize: '1.75rem', fontWeight: 800, fontFamily: 'var(--mint-font-mono)', color: '#0A5C36', marginTop: '0.4rem' }}>
              4.050 TPS
            </div>
            <div style={{ display: 'flex', justifyContent: 'space-between', marginTop: '0.35rem', fontSize: '0.8rem', color: '#056835', fontWeight: 600 }}>
              <span>Target: 110.000 Suara Sah</span>
              <span>22.2% Total Dapil</span>
            </div>
          </div>
        </div>

        {/* Visual Sebaran TPS Bar */}
        <div style={{ marginTop: '0.5rem', display: 'flex', flexDirection: 'column', gap: '0.4rem' }}>
          <div style={{ display: 'flex', justifyContent: 'space-between', fontSize: '0.775rem', color: '#64748B' }}>
            <span>Proporsi sebaran TPS: <strong>Kabupaten Tangerang (49.4%)</strong> · <strong>Kota Tangerang (28.4%)</strong> · <strong>Tangerang Selatan (22.2%)</strong></span>
            <span style={{ fontWeight: 700, color: '#0A5C36' }}>18.240 TPS Resmi</span>
          </div>
          <div style={{ display: 'flex', height: '10px', borderRadius: '9999px', overflow: 'hidden', background: '#E2E8F0', gap: '2px' }}>
            <div style={{ width: '49.4%', background: '#0A5C36' }} title="Kabupaten Tangerang (9.016 TPS)" />
            <div style={{ width: '28.4%', background: '#00B359' }} title="Kota Tangerang (5.174 TPS)" />
            <div style={{ width: '22.2%', background: '#10B981' }} title="Kota Tangerang Selatan (4.050 TPS)" />
          </div>
        </div>
      </div>

      {/* 2. PETA INTERAKTIF KECAMATAN DAPIL BANTEN III (ANGKA DI TENGAH & ESTETIK) */}
      <div
        className="sim-header-card"
        style={{
          padding: '1.75rem 2rem',
          background: '#FFFFFF',
          border: '1px solid var(--mint-border)',
          borderRadius: '24px',
          boxShadow: 'var(--mint-shadow-card)',
        }}
      >
        <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', flexWrap: 'wrap', gap: '1rem' }}>
          <div>
            <div style={{ display: 'flex', alignItems: 'center', gap: '0.6rem' }}>
              <div
                style={{
                  width: '32px',
                  height: '32px',
                  borderRadius: '10px',
                  background: '#E8F5EE',
                  display: 'flex',
                  alignItems: 'center',
                  justifyContent: 'center',
                  color: '#0A5C36',
                }}
              >
                <MapPin size={18} />
              </div>
              <h3 style={{ fontSize: '1.25rem', fontWeight: 800, color: '#0F172A', margin: 0 }}>
                Peta Klaster Kecamatan &amp; Target Suara
              </h3>
            </div>
            <p style={{ fontSize: '0.825rem', color: '#64748B', marginTop: '0.25rem', margin: '0.25rem 0 0 0' }}>
              Peta interaktif sebaran wilayah Dapil Banten III dengan metrik utama di tengah tiap klaster kecamatan. Klik klaster untuk menyaring rincian kelurahan.
            </p>
          </div>

          {/* Metric Selector Buttons */}
          <div style={{ display: 'flex', alignItems: 'center', gap: '0.5rem', background: '#F1F5F9', padding: '4px', borderRadius: '12px' }}>
            <button
              onClick={() => setMetricDisplay('TARGET')}
              style={{
                border: 'none',
                background: metricDisplay === 'TARGET' ? '#FFFFFF' : 'transparent',
                color: metricDisplay === 'TARGET' ? '#0A5C36' : '#64748B',
                fontWeight: metricDisplay === 'TARGET' ? 700 : 500,
                padding: '0.4rem 0.85rem',
                borderRadius: '8px',
                fontSize: '0.775rem',
                cursor: 'pointer',
                boxShadow: metricDisplay === 'TARGET' ? '0 1px 3px rgba(0,0,0,0.1)' : 'none',
                transition: 'all 0.15s ease',
              }}
            >
              Target Suara (k)
            </button>
            <button
              onClick={() => setMetricDisplay('TPS')}
              style={{
                border: 'none',
                background: metricDisplay === 'TPS' ? '#FFFFFF' : 'transparent',
                color: metricDisplay === 'TPS' ? '#0A5C36' : '#64748B',
                fontWeight: metricDisplay === 'TPS' ? 700 : 500,
                padding: '0.4rem 0.85rem',
                borderRadius: '8px',
                fontSize: '0.775rem',
                cursor: 'pointer',
                boxShadow: metricDisplay === 'TPS' ? '0 1px 3px rgba(0,0,0,0.1)' : 'none',
                transition: 'all 0.15s ease',
              }}
            >
              Jumlah TPS
            </button>
            <button
              onClick={() => setMetricDisplay('OPPORTUNITY')}
              style={{
                border: 'none',
                background: metricDisplay === 'OPPORTUNITY' ? '#FFFFFF' : 'transparent',
                color: metricDisplay === 'OPPORTUNITY' ? '#0A5C36' : '#64748B',
                fontWeight: metricDisplay === 'OPPORTUNITY' ? 700 : 500,
                padding: '0.4rem 0.85rem',
                borderRadius: '8px',
                fontSize: '0.775rem',
                cursor: 'pointer',
                boxShadow: metricDisplay === 'OPPORTUNITY' ? '0 1px 3px rgba(0,0,0,0.1)' : 'none',
                transition: 'all 0.15s ease',
              }}
            >
              Peluang Menang (%)
            </button>
          </div>
        </div>

        {/* Region Filter Pills & Legend */}
        <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', flexWrap: 'wrap', gap: '0.75rem', marginTop: '0.5rem' }}>
          <div style={{ display: 'flex', gap: '0.5rem', flexWrap: 'wrap' }}>
            {[
              { id: 'ALL', label: 'Semua Dapil Banten III' },
              { id: 'Kabupaten Tangerang', label: 'Kabupaten Tangerang' },
              { id: 'Kota Tangerang', label: 'Kota Tangerang' },
              { id: 'Kota Tangerang Selatan', label: 'Kota Tangerang Selatan' },
            ].map((tab) => (
              <button
                key={tab.id}
                onClick={() => { setSelectedCity(tab.id); setActiveKecamatan(null); }}
                style={{
                  border: selectedCity === tab.id ? '1px solid #0A5C36' : '1px solid var(--mint-border)',
                  background: selectedCity === tab.id ? '#E8F5EE' : '#F8FAF9',
                  color: selectedCity === tab.id ? '#0A5C36' : '#475569',
                  fontWeight: selectedCity === tab.id ? 700 : 600,
                  fontSize: '0.775rem',
                  padding: '0.35rem 0.8rem',
                  borderRadius: '10px',
                  cursor: 'pointer',
                  transition: 'all 0.15s ease',
                }}
              >
                {tab.label}
              </button>
            ))}
          </div>

          {/* Tactical Legend */}
          <div style={{ display: 'flex', alignItems: 'center', gap: '0.85rem', fontSize: '0.75rem', color: '#64748B' }}>
            <div style={{ display: 'flex', alignItems: 'center', gap: '5px' }}>
              <span style={{ width: '10px', height: '10px', borderRadius: '50%', background: '#10B981', display: 'inline-block' }} />
              <span>Zona Hijau (Prioritas Serang)</span>
            </div>
            <div style={{ display: 'flex', alignItems: 'center', gap: '5px' }}>
              <span style={{ width: '10px', height: '10px', borderRadius: '50%', background: '#F59E0B', display: 'inline-block' }} />
              <span>Zona Kuning (Infiltrasi Majelis)</span>
            </div>
            <div style={{ display: 'flex', alignItems: 'center', gap: '5px' }}>
              <span style={{ width: '10px', height: '10px', borderRadius: '50%', background: '#EF4444', display: 'inline-block' }} />
              <span>Zona Merah (Pertahanan Basis)</span>
            </div>
          </div>
        </div>

        {/* The Broad Aesthetic SVG Map Canvas */}
        <div
          style={{
            position: 'relative',
            width: '100%',
            background: 'linear-gradient(145deg, #F9FBFA 0%, #F1F6F3 100%)',
            border: '1px solid rgba(10, 92, 54, 0.12)',
            borderRadius: '20px',
            overflow: 'hidden',
            boxShadow: 'inset 0 2px 6px rgba(0,0,0,0.02)',
            marginTop: '0.5rem',
          }}
        >
          {/* Background Map Grid & Topology Lines */}
          <svg
            viewBox="0 0 950 530"
            style={{ width: '100%', height: 'auto', display: 'block', maxHeight: '580px' }}
          >
            <defs>
              <linearGradient id="mapBgGrad" x1="0" y1="0" x2="1" y2="1">
                <stop offset="0%" stopColor="#F8FAF9" />
                <stop offset="100%" stopColor="#EDF4F0" />
              </linearGradient>

              {/* Filter for card elevation */}
              <filter id="tileShadow" x="-10%" y="-10%" width="125%" height="125%">
                <feDropShadow dx="0" dy="3" stdDeviation="3" floodColor="#0F172A" floodOpacity="0.06" />
              </filter>
              <filter id="activeGlow" x="-20%" y="-20%" width="140%" height="140%">
                <feDropShadow dx="0" dy="4" stdDeviation="6" floodColor="#0A5C36" floodOpacity="0.25" />
              </filter>

              {/* Subdued region bounding labels pattern */}
              <pattern id="dotGrid" x="0" y="0" width="24" height="24" patternUnits="userSpaceOnUse">
                <circle cx="2" cy="2" r="1" fill="#CBD5E1" opacity="0.4" />
              </pattern>
            </defs>

            {/* Background grid dots */}
            <rect width="950" height="530" fill="url(#dotGrid)" />

            {/* Regional Sector Ambient Boundaries */}
            {/* Sector 1: Kabupaten Tangerang */}
            <path
              d="M 65 25 L 440 25 L 440 220 L 440 505 L 65 505 Z"
              fill="rgba(10, 92, 54, 0.02)"
              stroke="rgba(10, 92, 54, 0.08)"
              strokeWidth="1.5"
              strokeDasharray="4 4"
            />
            <text x="85" y="55" fill="#94A3B8" fontSize="12" fontWeight="700" letterSpacing="0.05em">
              Sektor Wilayah: Kabupaten Tangerang
            </text>

            {/* Sector 2: Kota Tangerang */}
            <path
              d="M 445 25 L 920 25 L 920 330 L 670 330 L 445 230 Z"
              fill="rgba(0, 179, 89, 0.02)"
              stroke="rgba(0, 179, 89, 0.08)"
              strokeWidth="1.5"
              strokeDasharray="4 4"
            />
            <text x="895" y="55" textAnchor="end" fill="#94A3B8" fontSize="12" fontWeight="700" letterSpacing="0.05em">
              Sektor Wilayah: Kota Tangerang
            </text>

            {/* Sector 3: Kota Tangerang Selatan */}
            <path
              d="M 445 335 L 920 335 L 920 505 L 445 505 Z"
              fill="rgba(16, 185, 129, 0.02)"
              stroke="rgba(16, 185, 129, 0.08)"
              strokeWidth="1.5"
              strokeDasharray="4 4"
            />
            <text x="895" y="500" textAnchor="end" fill="#94A3B8" fontSize="12" fontWeight="700" letterSpacing="0.05em">
              Sektor Wilayah: Kota Tangerang Selatan
            </text>

            {/* Render Kecamatan Polygonal Tiles with Centered Numbers */}
            {visibleKecamatans.map((node) => {
              const isSelected = activeKecamatan?.id === node.id;
              const isHovered = hoveredKecamatan?.id === node.id;
              const styling = getZoneColor(node.zone);
              const metricVal = formatMetricVal(node);

              // Center coordinates
              const cx = node.x + node.w / 2;
              const cy = node.y + node.h / 2;

              return (
                <g
                  key={node.id}
                  onClick={() => handleKecamatanClick(node)}
                  onMouseEnter={() => setHoveredKecamatan(node)}
                  onMouseLeave={() => setHoveredKecamatan(null)}
                  style={{ cursor: 'pointer', transition: 'all 0.2s ease' }}
                >
                  {/* Priority Beacon Radar Ring */}
                  {node.isPriorityBeacon && (
                    <circle
                      cx={cx}
                      cy={cy - 6}
                      r="26"
                      fill="none"
                      stroke="#10B981"
                      strokeWidth="2"
                      opacity="0.4"
                    >
                      <animate
                        attributeName="r"
                        values="18;32;18"
                        dur="3s"
                        repeatCount="indefinite"
                      />
                      <animate
                        attributeName="opacity"
                        values="0.6;0;0.6"
                        dur="3s"
                        repeatCount="indefinite"
                      />
                    </circle>
                  )}

                  {/* Main District Tile Box */}
                  <rect
                    x={node.x}
                    y={node.y}
                    width={node.w}
                    height={node.h}
                    rx="14"
                    fill={isSelected ? '#0A5C36' : isHovered ? '#FFFFFF' : styling.fill}
                    stroke={isSelected ? '#044226' : isHovered ? styling.border : styling.border}
                    strokeWidth={isSelected ? '2.5' : isHovered ? '2' : '1.2'}
                    filter={isSelected ? 'url(#activeGlow)' : 'url(#tileShadow)'}
                    style={{ transition: 'all 0.2s ease' }}
                  />

                  {/* Zone Indicator Mini Pill */}
                  <circle
                    cx={node.x + 12}
                    cy={node.y + 12}
                    r="4"
                    fill={isSelected ? '#34D399' : styling.border}
                  />

                  {/* PROMINENT CENTERED NUMBER (Hero Feature) */}
                  <text
                    x={cx}
                    y={cy - 1}
                    textAnchor="middle"
                    fill={isSelected ? '#FFFFFF' : styling.text}
                    fontSize="18"
                    fontWeight="800"
                    fontFamily="var(--mint-font-mono), monospace"
                    letterSpacing="-0.02em"
                  >
                    {metricVal}
                  </text>

                  {/* Kecamatan Label underneath the centered number */}
                  <text
                    x={cx}
                    y={cy + 17}
                    textAnchor="middle"
                    fill={isSelected ? '#E2E8F0' : '#475569'}
                    fontSize="10.5"
                    fontWeight="700"
                    fontFamily="inherit"
                  >
                    {node.name}
                  </text>
                </g>
              );
            })}
          </svg>

          {/* Interactive Floating Hover Info Card / Tooltip */}
          {hoveredKecamatan && (
            <div
              style={{
                position: 'absolute',
                bottom: '16px',
                left: '20px',
                background: 'rgba(255, 255, 255, 0.95)',
                backdropFilter: 'blur(8px)',
                border: '1px solid var(--mint-border)',
                borderRadius: '14px',
                padding: '0.75rem 1.15rem',
                boxShadow: '0 8px 20px rgba(0, 0, 0, 0.08)',
                display: 'flex',
                alignItems: 'center',
                gap: '1.25rem',
                animation: 'mintFadeInUp 0.15s ease both',
                pointerEvents: 'none',
              }}
            >
              <div>
                <div style={{ display: 'flex', alignItems: 'center', gap: '0.5rem' }}>
                  <span style={{ fontWeight: 800, fontSize: '0.95rem', color: '#0F172A' }}>
                    Kecamatan {hoveredKecamatan.name}
                  </span>
                  <span
                    style={{
                      fontSize: '0.675rem',
                      padding: '0.15rem 0.45rem',
                      borderRadius: '6px',
                      background: getZoneColor(hoveredKecamatan.zone).badge,
                      color: getZoneColor(hoveredKecamatan.zone).text,
                      fontWeight: 700,
                    }}
                  >
                    {hoveredKecamatan.zone === 'HIJAU_SERANG' ? 'Zona Hijau' : hoveredKecamatan.zone === 'KUNING_INFILTRASI' ? 'Zona Kuning' : 'Zona Merah'}
                  </span>
                </div>
                <div style={{ fontSize: '0.75rem', color: '#64748B', marginTop: '2px' }}>
                  {hoveredKecamatan.cityName} · Kelurahan Unggulan: <strong>{hoveredKecamatan.keyKelurahan}</strong>
                </div>
              </div>

              <div style={{ display: 'flex', gap: '1rem', borderLeft: '1px solid #E2E8F0', paddingLeft: '1rem' }}>
                <div>
                  <div style={{ fontSize: '0.675rem', color: '#64748B' }}>Target Kuota</div>
                  <div style={{ fontWeight: 800, color: '#0A5C36', fontFamily: 'var(--mint-font-mono)', fontSize: '0.9rem' }}>
                    {hoveredKecamatan.quotaTarget.toLocaleString('id-ID')}
                  </div>
                </div>
                <div>
                  <div style={{ fontSize: '0.675rem', color: '#64748B' }}>Sebaran TPS</div>
                  <div style={{ fontWeight: 700, color: '#0F172A', fontFamily: 'var(--mint-font-mono)', fontSize: '0.9rem' }}>
                    {hoveredKecamatan.tpsCount} TPS
                  </div>
                </div>
                <div>
                  <div style={{ fontSize: '0.675rem', color: '#64748B' }}>Warung Mitra</div>
                  <div style={{ fontWeight: 700, color: '#056835', fontFamily: 'var(--mint-font-mono)', fontSize: '0.9rem' }}>
                    {hoveredKecamatan.warungCount} Posko
                  </div>
                </div>
              </div>
            </div>
          )}

          {/* Active Kecamatan Indicator Pill if selected */}
          {activeKecamatan && (
            <div
              style={{
                position: 'absolute',
                top: '16px',
                right: '20px',
                background: '#0A5C36',
                color: '#FFFFFF',
                borderRadius: '12px',
                padding: '0.5rem 1rem',
                fontSize: '0.8rem',
                display: 'flex',
                alignItems: 'center',
                gap: '0.6rem',
                boxShadow: '0 4px 12px rgba(10, 92, 54, 0.25)',
              }}
            >
              <span>Klaster terpilih: <strong>Kec. {activeKecamatan.name}</strong></span>
              <button
                onClick={(e) => { e.stopPropagation(); setActiveKecamatan(null); }}
                style={{
                  background: 'rgba(255,255,255,0.2)',
                  border: 'none',
                  color: '#FFFFFF',
                  borderRadius: '6px',
                  padding: '2px 6px',
                  cursor: 'pointer',
                  fontSize: '0.75rem',
                }}
              >
                ✕ Hapus Filter
              </button>
            </div>
          )}
        </div>
      </div>

      {/* 3. Filter & Controls Bar untuk Tabel Kelurahan Prioritas */}
      <div className="sim-table-card" style={{ padding: '1.5rem', borderRadius: '20px' }}>
        <div className="sim-table-header" style={{ paddingBottom: '1rem', borderBottom: '1px solid var(--mint-border)' }}>
          <div style={{ display: 'flex', gap: '0.75rem', alignItems: 'center', flexWrap: 'wrap' }}>
            {/* Search */}
            <div className="mint-table-search" style={{ width: '280px' }}>
              <Search size={14} color="#94A3B8" />
              <input
                type="text"
                placeholder="Cari nama kelurahan atau kecamatan..."
                value={searchQuery}
                onChange={(e) => setSearchQuery(e.target.value)}
              />
            </div>

            {/* City Filter */}
            <select
              value={selectedCity}
              onChange={(e) => { setSelectedCity(e.target.value); setActiveKecamatan(null); }}
              style={{
                background: 'var(--mint-bg-subtle)',
                border: '1px solid var(--mint-border)',
                borderRadius: '10px',
                padding: '0.5rem 0.85rem',
                fontSize: '0.8rem',
                fontWeight: 600,
                color: 'var(--mint-text-main)',
                outline: 'none',
              }}
            >
              <option value="ALL">Semua Kota / Kabupaten</option>
              <option value="Kabupaten Tangerang">Kabupaten Tangerang</option>
              <option value="Kota Tangerang">Kota Tangerang</option>
              <option value="Kota Tangerang Selatan">Kota Tangerang Selatan</option>
            </select>

            {/* Zone Filter */}
            <select
              value={selectedZone}
              onChange={(e) => setSelectedZone(e.target.value)}
              style={{
                background: 'var(--mint-bg-subtle)',
                border: '1px solid var(--mint-border)',
                borderRadius: '10px',
                padding: '0.5rem 0.85rem',
                fontSize: '0.8rem',
                fontWeight: 600,
                color: 'var(--mint-text-main)',
                outline: 'none',
              }}
            >
              <option value="ALL">Semua Zona Penetrasi</option>
              <option value="HIJAU_SERANG">Zona Hijau (Serbu Kuota Penuh)</option>
              <option value="KUNING_INFILTRASI">Zona Kuning (Infiltrasi Majelis)</option>
              <option value="MERAH_BERTAHAN">Zona Merah (Pertahankan Basis)</option>
            </select>

            {activeKecamatan && (
              <span
                style={{
                  fontSize: '0.775rem',
                  padding: '0.35rem 0.75rem',
                  background: '#E8F5EE',
                  color: '#0A5C36',
                  borderRadius: '8px',
                  fontWeight: 700,
                  display: 'flex',
                  alignItems: 'center',
                  gap: '6px',
                }}
              >
                Kecamatan: {activeKecamatan.name}
                <button
                  onClick={() => setActiveKecamatan(null)}
                  style={{ border: 'none', background: 'transparent', cursor: 'pointer', color: '#0A5C36', fontWeight: 800 }}
                >
                  ✕
                </button>
              </span>
            )}
          </div>

          <span style={{ fontSize: '0.825rem', color: '#64748B' }}>
            Menampilkan <strong>{filteredTerritories.length}</strong> Kelurahan Prioritas Terpetakan
          </span>
        </div>

        {/* Territory Matrix Table (Tanpa Capslock) */}
        <table className="sim-data-table">
          <thead>
            <tr>
              <th>Wilayah &amp; Kelurahan</th>
              <th onClick={() => handleSort('dpt')} style={{ cursor: 'pointer' }}>
                <div style={{ display: 'flex', alignItems: 'center', gap: '4px' }}>
                  <span>DPT Pemilih</span>
                  <ArrowUpDown size={12} />
                </div>
              </th>
              <th>Sebaran TPS</th>
              <th onClick={() => handleSort('opportunityScore')} style={{ cursor: 'pointer' }}>
                <div style={{ display: 'flex', alignItems: 'center', gap: '4px' }}>
                  <span>Peluang Kemenangan</span>
                  <ArrowUpDown size={12} />
                </div>
              </th>
              <th>Zona Taktis</th>
              <th style={{ textAlign: 'right' }}>Target Kuota</th>
              <th>Rival Terkuat</th>
              <th>Warung Mitra</th>
            </tr>
          </thead>
          <tbody>
            {filteredTerritories.slice((currentPage - 1) * pageSize, currentPage * pageSize).map((t) => (
              <tr
                key={t.id}
                style={{ cursor: 'pointer', transition: 'background 0.15s ease' }}
                onClick={() => setSelectedKelurahan(t)}
              >
                <td>
                  <div>
                    <div style={{ fontWeight: 700, color: 'var(--mint-text-main)', fontSize: '0.9rem' }}>
                      {t.kelurahanName}
                    </div>
                    <div style={{ fontSize: '0.75rem', color: 'var(--mint-text-muted)' }}>
                      Kecamatan {t.kecamatanName} · {t.cityName}
                    </div>
                  </div>
                </td>
                <td>
                  <span className="num-mono" style={{ fontWeight: 600 }}>{t.dpt.toLocaleString('id-ID')}</span>
                </td>
                <td>
                  <span className="num-mono">{t.tpsCount} TPS</span>
                </td>
                <td>
                  <div style={{ display: 'flex', alignItems: 'center', gap: '0.5rem' }}>
                    <span className="num-mono bold" style={{ color: t.opportunityScore >= 0.75 ? '#0A5C36' : t.opportunityScore >= 0.60 ? '#D97706' : '#DC2626' }}>
                      {(t.opportunityScore * 100).toFixed(0)}%
                    </span>
                    <div style={{ width: '50px', height: '6px', background: '#E2E8F0', borderRadius: '9999px', overflow: 'hidden' }}>
                      <div
                        style={{
                          width: `${t.opportunityScore * 100}%`,
                          height: '100%',
                          background: t.opportunityScore >= 0.75 ? '#0A5C36' : t.opportunityScore >= 0.60 ? '#D97706' : '#DC2626',
                        }}
                      />
                    </div>
                  </div>
                </td>
                <td>
                  <span
                    className="status-pill"
                    style={{
                      background:
                        t.zone === 'HIJAU_SERANG'
                          ? '#E8F5EE'
                          : t.zone === 'KUNING_INFILTRASI'
                          ? '#FEF3C7'
                          : '#FEE2E2',
                      color:
                        t.zone === 'HIJAU_SERANG'
                          ? '#0A5C36'
                          : t.zone === 'KUNING_INFILTRASI'
                          ? '#B45309'
                          : '#B91C1C',
                      textTransform: 'none',
                      fontWeight: 600,
                    }}
                  >
                    {t.zone === 'HIJAU_SERANG' ? 'Hijau (Serang)' : t.zone === 'KUNING_INFILTRASI' ? 'Kuning (Infiltrasi)' : 'Merah (Bertahan)'}
                  </span>
                </td>
                <td style={{ textAlign: 'right' }}>
                  <span className="num-mono bold" style={{ color: '#0A5C36' }}>{t.quotaTarget.toLocaleString('id-ID')}</span>
                </td>
                <td>
                  <span style={{ fontSize: '0.8rem', color: '#475569' }}>{t.rivalDominant}</span>
                </td>
                <td>
                  <span className="num-mono" style={{ color: '#0A5C36', fontWeight: 600 }}>
                    {t.warungCount} Warung Aktif
                  </span>
                </td>
              </tr>
            ))}
          </tbody>
        </table>

        <Pagination
          currentPage={currentPage}
          totalItems={filteredTerritories.length}
          pageSize={pageSize}
          onPageChange={setCurrentPage}
          itemLabel="Kelurahan Prioritas"
        />
      </div>

      {/* 4. Detail Drawer Box if Kelurahan clicked (Tanpa Capslock) */}
      {selectedKelurahan && (
        <div
          style={{
            background: '#FFFFFF',
            border: '1px solid var(--mint-border)',
            borderRadius: '20px',
            padding: '1.5rem 1.75rem',
            display: 'flex',
            flexDirection: 'column',
            gap: '1rem',
            boxShadow: 'var(--mint-shadow-card)',
            animation: 'mintFadeInUp 0.3s ease both',
          }}
        >
          <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center' }}>
            <div style={{ display: 'flex', alignItems: 'center', gap: '0.6rem' }}>
              <Target size={20} color="#0A5C36" />
              <span style={{ fontWeight: 800, fontSize: '1.05rem', color: 'var(--mint-text-main)' }}>
                Brief Komando Wilayah: {selectedKelurahan.kelurahanName} (Kecamatan {selectedKelurahan.kecamatanName})
              </span>
              <span
                className="status-pill"
                style={{ background: '#E8F5EE', color: '#0A5C36', fontSize: '0.725rem', textTransform: 'none' }}
              >
                {selectedKelurahan.cityName}
              </span>
            </div>
            <button
              onClick={() => setSelectedKelurahan(null)}
              style={{
                background: 'transparent',
                border: 'none',
                cursor: 'pointer',
                fontSize: '0.8rem',
                color: '#64748B',
                fontWeight: 600,
              }}
            >
              ✕ Tutup Rincian
            </button>
          </div>

          <div
            style={{
              display: 'grid',
              gridTemplateColumns: 'repeat(auto-fit, minmax(200px, 1fr))',
              gap: '1rem',
              background: '#F8FAF9',
              borderRadius: '14px',
              padding: '1rem 1.25rem',
              border: '1px solid var(--mint-border)',
            }}
          >
            <div>
              <span style={{ fontSize: '0.725rem', color: '#64748B', fontWeight: 600 }}>DPT Resmi KPU</span>
              <div style={{ fontWeight: 800, fontSize: '1.1rem', color: '#0F172A', fontFamily: 'var(--mint-font-mono)' }}>
                {selectedKelurahan.dpt.toLocaleString('id-ID')} Pemilih
              </div>
            </div>
            <div>
              <span style={{ fontSize: '0.725rem', color: '#64748B', fontWeight: 600 }}>Target Kuota Suara</span>
              <div style={{ fontWeight: 800, fontSize: '1.1rem', color: '#0A5C36', fontFamily: 'var(--mint-font-mono)' }}>
                {selectedKelurahan.quotaTarget.toLocaleString('id-ID')} Suara Sah
              </div>
            </div>
            <div>
              <span style={{ fontSize: '0.725rem', color: '#64748B', fontWeight: 600 }}>Rival Terkuat</span>
              <div style={{ fontWeight: 700, fontSize: '0.95rem', color: '#DC2626' }}>
                {selectedKelurahan.rivalDominant}
              </div>
            </div>
            <div>
              <span style={{ fontSize: '0.725rem', color: '#64748B', fontWeight: 600 }}>Jaringan Warung Mitra</span>
              <div style={{ fontWeight: 700, fontSize: '0.95rem', color: '#0A5C36' }}>
                {selectedKelurahan.warungCount} Warung Aktif
              </div>
            </div>
          </div>

          <div
            style={{
              display: 'flex',
              justifyContent: 'space-between',
              alignItems: 'center',
              flexWrap: 'wrap',
              gap: '0.85rem',
              borderTop: '1px solid var(--mint-border)',
              paddingTop: '0.85rem',
            }}
          >
            <span style={{ fontSize: '0.825rem', color: '#475569' }}>
              Strategi lapangan: Fokus penetrasi <strong>{selectedKelurahan.warungCount} Warung Mitra DaraBaru</strong> dan konsolidasi silaturahmi majelis taklim Muslimat NU tingkat kelurahan.
            </span>
            <div style={{ display: 'flex', gap: '0.6rem' }}>
              <button
                className="mint-btn-primary"
                onClick={() => alert(`Instruksi Pengawalan TPS dikirim untuk ${selectedKelurahan.kelurahanName}`)}
                style={{ fontSize: '0.8rem', padding: '0.45rem 1rem' }}
              >
                Tugaskan Korlap Wilayah ➔
              </button>
            </div>
          </div>
        </div>
      )}
    </div>
  );
};
