import React, { useEffect, useRef, useState } from 'react';
import { Pagination } from './Pagination';
import { useGreenToast } from './GreenToastContext';
import { client } from '../supabaseClient';
import { greenService } from './greenService';
import {
  MapPin,
  Search,
  ArrowUpDown,
  Target,
  Compass,
  Store,
  ZoomIn,
  ZoomOut,
  RotateCcw,
  Download,
  Printer,
  Flame,
  ChevronLeft,
  Layers,
  Plane,
  Waves
} from 'lucide-react';

export interface KecamatanMapNode {
  id: string;
  name: string;
  cityName: 'Kabupaten Tangerang' | 'Kota Tangerang' | 'Kota Tangerang Selatan';
  path: string;
  cx: number;
  cy: number;
  compactLabel?: boolean;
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

// Peta Poligon Geografis Interlocking Tangerang Raya (34 Klaster Kecamatan Dapil Banten III)
const KECAMATAN_NODES: KecamatanMapNode[] = [
  // --- KABUPATEN TANGERANG (15 Poligon Geografis) ---
  {
    id: 'KEC-KAB-KRN',
    name: 'Kronjo & Mauk',
    cityName: 'Kabupaten Tangerang',
    path: 'M 75,115 L 185,95 L 210,165 L 105,180 Z',
    cx: 145,
    cy: 140,
    quotaTarget: 8400,
    tpsCount: 110,
    opportunityScore: 0.71,
    zone: 'HIJAU_SERANG',
    keyKelurahan: 'Mauk Timur & Kronjo',
    rivalDominant: 'Golkar (Airin)',
    warungCount: 11,
    dpt: 35600,
  },
  {
    id: 'KEC-KAB-PKH',
    name: 'Pakuhaji',
    cityName: 'Kabupaten Tangerang',
    path: 'M 185,95 L 315,72 L 325,148 L 210,165 Z',
    cx: 260,
    cy: 120,
    quotaTarget: 9100,
    tpsCount: 118,
    opportunityScore: 0.73,
    zone: 'HIJAU_SERANG',
    keyKelurahan: 'Pakuhaji & Kohod',
    rivalDominant: 'PDIP (Marinus Gea)',
    warungCount: 12,
    dpt: 37400,
  },
  {
    id: 'KEC-KAB-TLK',
    name: 'Teluknaga',
    cityName: 'Kabupaten Tangerang',
    path: 'M 315,72 L 445,58 L 440,138 L 325,148 Z',
    cx: 382,
    cy: 105,
    quotaTarget: 9600,
    tpsCount: 118,
    opportunityScore: 0.75,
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
    path: 'M 445,58 L 570,68 L 555,145 L 440,138 Z',
    cx: 503,
    cy: 102,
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
    id: 'KEC-KAB-BLR',
    name: 'Balaraja',
    cityName: 'Kabupaten Tangerang',
    path: 'M 75,180 L 185,172 L 195,255 L 70,262 Z',
    cx: 132,
    cy: 218,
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
    id: 'KEC-KAB-RJG',
    name: 'Rajeg',
    cityName: 'Kabupaten Tangerang',
    path: 'M 185,172 L 310,152 L 312,232 L 195,255 Z',
    cx: 250,
    cy: 200,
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
    path: 'M 310,152 L 435,142 L 432,218 L 312,232 Z',
    cx: 373,
    cy: 185,
    quotaTarget: 8900,
    tpsCount: 112,
    opportunityScore: 0.72,
    zone: 'HIJAU_SERANG',
    keyKelurahan: 'Kayu Agung',
    rivalDominant: 'Golkar (Airin)',
    warungCount: 11,
    dpt: 36800,
  },
  {
    id: 'KEC-KAB-TGR',
    name: 'Tigaraksa',
    cityName: 'Kabupaten Tangerang',
    path: 'M 70,262 L 195,255 L 200,350 L 82,360 Z',
    cx: 138,
    cy: 307,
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
    id: 'KEC-KAB-PKM',
    name: 'Pasar Kemis',
    cityName: 'Kabupaten Tangerang',
    path: 'M 195,255 L 325,232 L 330,310 L 200,322 Z',
    cx: 262,
    cy: 278,
    quotaTarget: 15100,
    tpsCount: 184,
    opportunityScore: 0.78,
    zone: 'HIJAU_SERANG',
    keyKelurahan: 'Kuta Bumi',
    rivalDominant: 'PKS (Habib Idrus)',
    warungCount: 22,
    dpt: 52300,
    isPriorityBeacon: true,
  },
  {
    id: 'KEC-KAB-CKP',
    name: 'Cikupa',
    cityName: 'Kabupaten Tangerang',
    path: 'M 200,322 L 330,310 L 335,388 L 205,396 Z',
    cx: 268,
    cy: 355,
    quotaTarget: 12800,
    tpsCount: 156,
    opportunityScore: 0.76,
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
    path: 'M 110,360 L 205,355 L 215,448 L 120,445 Z',
    cx: 165,
    cy: 404,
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
    path: 'M 330,310 L 448,302 L 452,375 L 335,388 Z',
    cx: 391,
    cy: 345,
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
    id: 'KEC-KAB-LGK',
    name: 'Legok',
    cityName: 'Kabupaten Tangerang',
    path: 'M 215,396 L 335,388 L 340,482 L 222,478 Z',
    cx: 278,
    cy: 438,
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
    id: 'KEC-KAB-KLD',
    name: 'Kelapa Dua',
    cityName: 'Kabupaten Tangerang',
    path: 'M 335,388 L 468,375 L 474,452 L 340,455 Z',
    cx: 404,
    cy: 418,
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
    id: 'KEC-KAB-CSK',
    name: 'Cisauk',
    cityName: 'Kabupaten Tangerang',
    path: 'M 340,455 L 474,452 L 480,525 L 348,522 Z',
    cx: 410,
    cy: 488,
    quotaTarget: 7800,
    tpsCount: 94,
    opportunityScore: 0.63,
    zone: 'KUNING_INFILTRASI',
    keyKelurahan: 'Sampora & Cibogo',
    rivalDominant: 'PKS (Habib Idrus)',
    warungCount: 8,
    dpt: 31200,
  },

  // --- KOTA TANGERANG (12 Poligon Geografis) ---
  {
    id: 'KEC-TNG-BND',
    name: 'Benda',
    cityName: 'Kota Tangerang',
    path: 'M 570,68 L 695,88 L 680,165 L 555,145 Z',
    cx: 625,
    cy: 118,
    compactLabel: true,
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
    path: 'M 440,138 L 555,145 L 550,218 L 432,218 Z',
    cx: 495,
    cy: 180,
    compactLabel: true,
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
    path: 'M 555,145 L 680,165 L 668,232 L 550,218 Z',
    cx: 614,
    cy: 190,
    compactLabel: true,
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
    path: 'M 325,232 L 448,218 L 452,298 L 330,310 Z',
    cx: 389,
    cy: 265,
    quotaTarget: 7900,
    tpsCount: 96,
    opportunityScore: 0.75,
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
    path: 'M 448,218 L 558,218 L 560,295 L 452,298 Z',
    cx: 505,
    cy: 258,
    quotaTarget: 9400,
    tpsCount: 116,
    opportunityScore: 0.77,
    zone: 'HIJAU_SERANG',
    keyKelurahan: 'Nusa Jaya',
    rivalDominant: 'NasDem (Wahidin Halim)',
    warungCount: 13,
    dpt: 38700,
  },
  {
    id: 'KEC-TNG-TNG',
    name: 'Tangerang',
    cityName: 'Kota Tangerang',
    path: 'M 558,218 L 668,232 L 664,305 L 560,295 Z',
    cx: 613,
    cy: 263,
    compactLabel: true,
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
    id: 'KEC-TNG-CPD',
    name: 'Cipondoh',
    cityName: 'Kota Tangerang',
    path: 'M 668,232 L 795,212 L 798,295 L 664,305 Z',
    cx: 732,
    cy: 262,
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
    id: 'KEC-TNG-JTW',
    name: 'Jatiuwung',
    cityName: 'Kota Tangerang',
    path: 'M 452,298 L 560,295 L 562,368 L 452,375 Z',
    cx: 506,
    cy: 334,
    compactLabel: true,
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
    path: 'M 560,295 L 678,305 L 675,378 L 562,368 Z',
    cx: 619,
    cy: 338,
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
    id: 'KEC-TNG-KRT',
    name: 'Karang Tengah',
    cityName: 'Kota Tangerang',
    path: 'M 795,212 L 912,225 L 910,295 L 798,295 Z',
    cx: 854,
    cy: 258,
    compactLabel: true,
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
    id: 'KEC-TNG-CLD',
    name: 'Ciledug',
    cityName: 'Kota Tangerang',
    path: 'M 678,305 L 798,295 L 796,368 L 675,378 Z',
    cx: 738,
    cy: 337,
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
    id: 'KEC-TNG-LRG',
    name: 'Larangan',
    cityName: 'Kota Tangerang',
    path: 'M 798,295 L 910,295 L 905,365 L 796,368 Z',
    cx: 853,
    cy: 331,
    compactLabel: true,
    quotaTarget: 6800,
    tpsCount: 89,
    opportunityScore: 0.52,
    zone: 'MERAH_BERTAHAN',
    keyKelurahan: 'Kreo & Larangan',
    rivalDominant: 'PKS (Habib Idrus)',
    warungCount: 7,
    dpt: 29500,
  },

  // --- KOTA TANGERANG SELATAN (7 Poligon Geografis) ---
  {
    id: 'KEC-SEL-SPU',
    name: 'Serpong Utara',
    cityName: 'Kota Tangerang Selatan',
    path: 'M 468,375 L 590,370 L 594,448 L 474,452 Z',
    cx: 531,
    cy: 412,
    compactLabel: true,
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
    path: 'M 590,370 L 796,368 L 788,448 L 594,448 Z',
    cx: 693,
    cy: 409,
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
    id: 'KEC-SEL-CPT',
    name: 'Ciputat',
    cityName: 'Kota Tangerang Selatan',
    path: 'M 796,368 L 905,365 L 902,448 L 788,448 Z',
    cx: 848,
    cy: 407,
    compactLabel: true,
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
    id: 'KEC-SEL-SRP',
    name: 'Serpong',
    cityName: 'Kota Tangerang Selatan',
    path: 'M 474,452 L 594,448 L 598,528 L 480,525 Z',
    cx: 537,
    cy: 488,
    quotaTarget: 10500,
    tpsCount: 124,
    opportunityScore: 0.76,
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
    path: 'M 594,448 L 690,448 L 685,532 L 598,528 Z',
    cx: 642,
    cy: 490,
    compactLabel: true,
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
    path: 'M 690,448 L 805,448 L 802,534 L 685,532 Z',
    cx: 746,
    cy: 491,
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
    id: 'KEC-SEL-CTM',
    name: 'Ciputat Timur',
    cityName: 'Kota Tangerang Selatan',
    path: 'M 805,448 L 908,448 L 902,530 L 802,534 Z',
    cx: 854,
    cy: 490,
    compactLabel: true,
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

// Basis Data Kelurahan Prioritas Banten III (Mencakup 134 Kelurahan/Desa di 34 Kecamatan)
const INITIAL_TERRITORIES_DATA: KelurahanData[] = [
  {
    "id": "KAB-KLD-01",
    "cityName": "Kabupaten Tangerang",
    "kecamatanName": "Kelapa Dua",
    "kelurahanName": "Bojong Nangka",
    "dpt": 28400,
    "tpsCount": 94,
    "opportunityScore": 0.88,
    "zone": "HIJAU_SERANG",
    "quotaTarget": 7400,
    "suaraPkb2024": 3850,
    "rivalDominant": "PDIP (Marinus Gea)",
    "warungCount": 9
  },
  {
    "id": "KAB-KLD-02",
    "cityName": "Kabupaten Tangerang",
    "kecamatanName": "Kelapa Dua",
    "kelurahanName": "Kelapa Dua",
    "dpt": 26200,
    "tpsCount": 86,
    "opportunityScore": 0.84,
    "zone": "HIJAU_SERANG",
    "quotaTarget": 6800,
    "suaraPkb2024": 3400,
    "rivalDominant": "PDIP (Marinus Gea)",
    "warungCount": 8
  },
  {
    "id": "KAB-KLD-03",
    "cityName": "Kabupaten Tangerang",
    "kecamatanName": "Kelapa Dua",
    "kelurahanName": "Bencongan",
    "dpt": 24500,
    "tpsCount": 80,
    "opportunityScore": 0.82,
    "zone": "HIJAU_SERANG",
    "quotaTarget": 6200,
    "suaraPkb2024": 3100,
    "rivalDominant": "PDIP (Marinus Gea)",
    "warungCount": 7
  },
  {
    "id": "KAB-KLD-04",
    "cityName": "Kabupaten Tangerang",
    "kecamatanName": "Kelapa Dua",
    "kelurahanName": "Bencongan Indah",
    "dpt": 22100,
    "tpsCount": 72,
    "opportunityScore": 0.8,
    "zone": "HIJAU_SERANG",
    "quotaTarget": 5600,
    "suaraPkb2024": 2800,
    "rivalDominant": "PDIP (Marinus Gea)",
    "warungCount": 6
  },
  {
    "id": "KAB-KLD-05",
    "cityName": "Kabupaten Tangerang",
    "kecamatanName": "Kelapa Dua",
    "kelurahanName": "Pakulonan Barat",
    "dpt": 19800,
    "tpsCount": 66,
    "opportunityScore": 0.76,
    "zone": "KUNING_INFILTRASI",
    "quotaTarget": 4900,
    "suaraPkb2024": 2300,
    "rivalDominant": "Golkar (Airin)",
    "warungCount": 5
  },
  {
    "id": "KAB-KLD-06",
    "cityName": "Kabupaten Tangerang",
    "kecamatanName": "Kelapa Dua",
    "kelurahanName": "Curug Sangereng",
    "dpt": 16400,
    "tpsCount": 54,
    "opportunityScore": 0.74,
    "zone": "KUNING_INFILTRASI",
    "quotaTarget": 4100,
    "suaraPkb2024": 1950,
    "rivalDominant": "Golkar (Airin)",
    "warungCount": 4
  },
  {
    "id": "KAB-PSK-01",
    "cityName": "Kabupaten Tangerang",
    "kecamatanName": "Pasar Kemis",
    "kelurahanName": "Kuta Bumi",
    "dpt": 31200,
    "tpsCount": 102,
    "opportunityScore": 0.82,
    "zone": "HIJAU_SERANG",
    "quotaTarget": 8200,
    "suaraPkb2024": 4200,
    "rivalDominant": "PKS (Habib Idrus)",
    "warungCount": 11
  },
  {
    "id": "KAB-PSK-02",
    "cityName": "Kabupaten Tangerang",
    "kecamatanName": "Pasar Kemis",
    "kelurahanName": "Sindang Sari",
    "dpt": 27400,
    "tpsCount": 90,
    "opportunityScore": 0.79,
    "zone": "HIJAU_SERANG",
    "quotaTarget": 7100,
    "suaraPkb2024": 3600,
    "rivalDominant": "PKS (Habib Idrus)",
    "warungCount": 9
  },
  {
    "id": "KAB-PSK-03",
    "cityName": "Kabupaten Tangerang",
    "kecamatanName": "Pasar Kemis",
    "kelurahanName": "Kuta Jaya",
    "dpt": 25100,
    "tpsCount": 82,
    "opportunityScore": 0.77,
    "zone": "HIJAU_SERANG",
    "quotaTarget": 6400,
    "suaraPkb2024": 3150,
    "rivalDominant": "PDIP (Marinus Gea)",
    "warungCount": 8
  },
  {
    "id": "KAB-PSK-04",
    "cityName": "Kabupaten Tangerang",
    "kecamatanName": "Pasar Kemis",
    "kelurahanName": "Kuta Baru",
    "dpt": 23600,
    "tpsCount": 78,
    "opportunityScore": 0.75,
    "zone": "HIJAU_SERANG",
    "quotaTarget": 5900,
    "suaraPkb2024": 2900,
    "rivalDominant": "PDIP (Marinus Gea)",
    "warungCount": 7
  },
  {
    "id": "KAB-PSK-05",
    "cityName": "Kabupaten Tangerang",
    "kecamatanName": "Pasar Kemis",
    "kelurahanName": "Gelam Jaya",
    "dpt": 28900,
    "tpsCount": 94,
    "opportunityScore": 0.78,
    "zone": "HIJAU_SERANG",
    "quotaTarget": 7400,
    "suaraPkb2024": 3700,
    "rivalDominant": "PDIP (Marinus Gea)",
    "warungCount": 9
  },
  {
    "id": "KAB-PSK-06",
    "cityName": "Kabupaten Tangerang",
    "kecamatanName": "Pasar Kemis",
    "kelurahanName": "Desa Pasar Kemis",
    "dpt": 21800,
    "tpsCount": 72,
    "opportunityScore": 0.72,
    "zone": "KUNING_INFILTRASI",
    "quotaTarget": 5200,
    "suaraPkb2024": 2500,
    "rivalDominant": "PKS (Habib Idrus)",
    "warungCount": 6
  },
  {
    "id": "KAB-PSK-07",
    "cityName": "Kabupaten Tangerang",
    "kecamatanName": "Pasar Kemis",
    "kelurahanName": "Suka Asih",
    "dpt": 19400,
    "tpsCount": 64,
    "opportunityScore": 0.7,
    "zone": "KUNING_INFILTRASI",
    "quotaTarget": 4800,
    "suaraPkb2024": 2300,
    "rivalDominant": "Golkar (Airin)",
    "warungCount": 5
  },
  {
    "id": "KAB-CKP-01",
    "cityName": "Kabupaten Tangerang",
    "kecamatanName": "Cikupa",
    "kelurahanName": "Bojong",
    "dpt": 26800,
    "tpsCount": 88,
    "opportunityScore": 0.81,
    "zone": "HIJAU_SERANG",
    "quotaTarget": 7000,
    "suaraPkb2024": 3500,
    "rivalDominant": "PDIP (Marinus Gea)",
    "warungCount": 9
  },
  {
    "id": "KAB-CKP-02",
    "cityName": "Kabupaten Tangerang",
    "kecamatanName": "Cikupa",
    "kelurahanName": "Bunder",
    "dpt": 24200,
    "tpsCount": 80,
    "opportunityScore": 0.78,
    "zone": "HIJAU_SERANG",
    "quotaTarget": 6300,
    "suaraPkb2024": 3100,
    "rivalDominant": "PDIP (Marinus Gea)",
    "warungCount": 8
  },
  {
    "id": "KAB-CKP-03",
    "cityName": "Kabupaten Tangerang",
    "kecamatanName": "Cikupa",
    "kelurahanName": "Desa Cikupa",
    "dpt": 22500,
    "tpsCount": 74,
    "opportunityScore": 0.76,
    "zone": "HIJAU_SERANG",
    "quotaTarget": 5800,
    "suaraPkb2024": 2850,
    "rivalDominant": "PDIP (Marinus Gea)",
    "warungCount": 7
  },
  {
    "id": "KAB-CKP-04",
    "cityName": "Kabupaten Tangerang",
    "kecamatanName": "Cikupa",
    "kelurahanName": "Pasir Gadung",
    "dpt": 20400,
    "tpsCount": 68,
    "opportunityScore": 0.75,
    "zone": "HIJAU_SERANG",
    "quotaTarget": 5200,
    "suaraPkb2024": 2550,
    "rivalDominant": "Golkar (Airin)",
    "warungCount": 6
  },
  {
    "id": "KAB-CKP-05",
    "cityName": "Kabupaten Tangerang",
    "kecamatanName": "Cikupa",
    "kelurahanName": "Talaga",
    "dpt": 18200,
    "tpsCount": 60,
    "opportunityScore": 0.7,
    "zone": "KUNING_INFILTRASI",
    "quotaTarget": 4500,
    "suaraPkb2024": 2150,
    "rivalDominant": "Golkar (Airin)",
    "warungCount": 5
  },
  {
    "id": "KAB-CKP-06",
    "cityName": "Kabupaten Tangerang",
    "kecamatanName": "Cikupa",
    "kelurahanName": "Bitung Jaya",
    "dpt": 19600,
    "tpsCount": 64,
    "opportunityScore": 0.72,
    "zone": "KUNING_INFILTRASI",
    "quotaTarget": 4800,
    "suaraPkb2024": 2350,
    "rivalDominant": "PDIP (Marinus Gea)",
    "warungCount": 6
  },
  {
    "id": "KAB-CRG-01",
    "cityName": "Kabupaten Tangerang",
    "kecamatanName": "Curug",
    "kelurahanName": "Curug Kulon",
    "dpt": 18400,
    "tpsCount": 60,
    "opportunityScore": 0.68,
    "zone": "KUNING_INFILTRASI",
    "quotaTarget": 4500,
    "suaraPkb2024": 2100,
    "rivalDominant": "Golkar (Airin)",
    "warungCount": 5
  },
  {
    "id": "KAB-CRG-02",
    "cityName": "Kabupaten Tangerang",
    "kecamatanName": "Curug",
    "kelurahanName": "Curug Wetan",
    "dpt": 16800,
    "tpsCount": 56,
    "opportunityScore": 0.65,
    "zone": "KUNING_INFILTRASI",
    "quotaTarget": 4000,
    "suaraPkb2024": 1900,
    "rivalDominant": "Golkar (Airin)",
    "warungCount": 5
  },
  {
    "id": "KAB-CRG-03",
    "cityName": "Kabupaten Tangerang",
    "kecamatanName": "Curug",
    "kelurahanName": "Sukabakti",
    "dpt": 17200,
    "tpsCount": 58,
    "opportunityScore": 0.67,
    "zone": "KUNING_INFILTRASI",
    "quotaTarget": 4200,
    "suaraPkb2024": 1980,
    "rivalDominant": "PKS (Habib Idrus)",
    "warungCount": 5
  },
  {
    "id": "KAB-CRG-04",
    "cityName": "Kabupaten Tangerang",
    "kecamatanName": "Curug",
    "kelurahanName": "Kadu Jaya",
    "dpt": 19100,
    "tpsCount": 64,
    "opportunityScore": 0.7,
    "zone": "KUNING_INFILTRASI",
    "quotaTarget": 4700,
    "suaraPkb2024": 2250,
    "rivalDominant": "Golkar (Airin)",
    "warungCount": 6
  },
  {
    "id": "KAB-KRN-01",
    "cityName": "Kabupaten Tangerang",
    "kecamatanName": "Kronjo & Mauk",
    "kelurahanName": "Mauk Timur",
    "dpt": 19400,
    "tpsCount": 64,
    "opportunityScore": 0.78,
    "zone": "HIJAU_SERANG",
    "quotaTarget": 4900,
    "suaraPkb2024": 2400,
    "rivalDominant": "Golkar (Airin)",
    "warungCount": 6
  },
  {
    "id": "KAB-KRN-02",
    "cityName": "Kabupaten Tangerang",
    "kecamatanName": "Kronjo & Mauk",
    "kelurahanName": "Kronjo",
    "dpt": 21200,
    "tpsCount": 70,
    "opportunityScore": 0.76,
    "zone": "HIJAU_SERANG",
    "quotaTarget": 5200,
    "suaraPkb2024": 2600,
    "rivalDominant": "Golkar (Airin)",
    "warungCount": 7
  },
  {
    "id": "KAB-KRN-03",
    "cityName": "Kabupaten Tangerang",
    "kecamatanName": "Kronjo & Mauk",
    "kelurahanName": "Pasilian",
    "dpt": 16500,
    "tpsCount": 54,
    "opportunityScore": 0.71,
    "zone": "HIJAU_SERANG",
    "quotaTarget": 4000,
    "suaraPkb2024": 1950,
    "rivalDominant": "Golkar (Airin)",
    "warungCount": 5
  },
  {
    "id": "KAB-KRN-04",
    "cityName": "Kabupaten Tangerang",
    "kecamatanName": "Kronjo & Mauk",
    "kelurahanName": "Tegal Kunir Lor",
    "dpt": 15800,
    "tpsCount": 52,
    "opportunityScore": 0.69,
    "zone": "KUNING_INFILTRASI",
    "quotaTarget": 3800,
    "suaraPkb2024": 1800,
    "rivalDominant": "Golkar (Airin)",
    "warungCount": 5
  },
  {
    "id": "KAB-PKH-01",
    "cityName": "Kabupaten Tangerang",
    "kecamatanName": "Pakuhaji",
    "kelurahanName": "Pakuhaji Kota",
    "dpt": 20800,
    "tpsCount": 68,
    "opportunityScore": 0.78,
    "zone": "HIJAU_SERANG",
    "quotaTarget": 5100,
    "suaraPkb2024": 2550,
    "rivalDominant": "PDIP (Marinus Gea)",
    "warungCount": 7
  },
  {
    "id": "KAB-PKH-02",
    "cityName": "Kabupaten Tangerang",
    "kecamatanName": "Pakuhaji",
    "kelurahanName": "Kohod",
    "dpt": 18400,
    "tpsCount": 60,
    "opportunityScore": 0.75,
    "zone": "HIJAU_SERANG",
    "quotaTarget": 4500,
    "suaraPkb2024": 2200,
    "rivalDominant": "PDIP (Marinus Gea)",
    "warungCount": 6
  },
  {
    "id": "KAB-PKH-03",
    "cityName": "Kabupaten Tangerang",
    "kecamatanName": "Pakuhaji",
    "kelurahanName": "Kramat",
    "dpt": 16900,
    "tpsCount": 56,
    "opportunityScore": 0.72,
    "zone": "HIJAU_SERANG",
    "quotaTarget": 4100,
    "suaraPkb2024": 2000,
    "rivalDominant": "Golkar (Airin)",
    "warungCount": 5
  },
  {
    "id": "KAB-PKH-04",
    "cityName": "Kabupaten Tangerang",
    "kecamatanName": "Pakuhaji",
    "kelurahanName": "Sukawali",
    "dpt": 15200,
    "tpsCount": 50,
    "opportunityScore": 0.68,
    "zone": "KUNING_INFILTRASI",
    "quotaTarget": 3700,
    "suaraPkb2024": 1780,
    "rivalDominant": "Golkar (Airin)",
    "warungCount": 5
  },
  {
    "id": "KAB-TLK-01",
    "cityName": "Kabupaten Tangerang",
    "kecamatanName": "Teluknaga",
    "kelurahanName": "Kampung Melayu Barat",
    "dpt": 21400,
    "tpsCount": 70,
    "opportunityScore": 0.8,
    "zone": "HIJAU_SERANG",
    "quotaTarget": 5400,
    "suaraPkb2024": 2700,
    "rivalDominant": "Golkar (Airin)",
    "warungCount": 8
  },
  {
    "id": "KAB-TLK-02",
    "cityName": "Kabupaten Tangerang",
    "kecamatanName": "Teluknaga",
    "kelurahanName": "Kampung Melayu Timur",
    "dpt": 19200,
    "tpsCount": 64,
    "opportunityScore": 0.77,
    "zone": "HIJAU_SERANG",
    "quotaTarget": 4800,
    "suaraPkb2024": 2350,
    "rivalDominant": "Golkar (Airin)",
    "warungCount": 7
  },
  {
    "id": "KAB-TLK-03",
    "cityName": "Kabupaten Tangerang",
    "kecamatanName": "Teluknaga",
    "kelurahanName": "Tanjung Pasir",
    "dpt": 17800,
    "tpsCount": 58,
    "opportunityScore": 0.75,
    "zone": "HIJAU_SERANG",
    "quotaTarget": 4400,
    "suaraPkb2024": 2150,
    "rivalDominant": "Golkar (Airin)",
    "warungCount": 6
  },
  {
    "id": "KAB-TLK-04",
    "cityName": "Kabupaten Tangerang",
    "kecamatanName": "Teluknaga",
    "kelurahanName": "Desa Teluknaga",
    "dpt": 18600,
    "tpsCount": 60,
    "opportunityScore": 0.74,
    "zone": "HIJAU_SERANG",
    "quotaTarget": 4500,
    "suaraPkb2024": 2200,
    "rivalDominant": "PDIP (Marinus Gea)",
    "warungCount": 6
  },
  {
    "id": "KAB-KSB-01",
    "cityName": "Kabupaten Tangerang",
    "kecamatanName": "Kosambi",
    "kelurahanName": "Salembaran Jaya",
    "dpt": 20500,
    "tpsCount": 66,
    "opportunityScore": 0.72,
    "zone": "KUNING_INFILTRASI",
    "quotaTarget": 5000,
    "suaraPkb2024": 2300,
    "rivalDominant": "PDIP (Rano Karno)",
    "warungCount": 6
  },
  {
    "id": "KAB-KSB-02",
    "cityName": "Kabupaten Tangerang",
    "kecamatanName": "Kosambi",
    "kelurahanName": "Dadap",
    "dpt": 24800,
    "tpsCount": 80,
    "opportunityScore": 0.58,
    "zone": "MERAH_BERTAHAN",
    "quotaTarget": 5500,
    "suaraPkb2024": 2100,
    "rivalDominant": "PDIP (Rano Karno)",
    "warungCount": 6
  },
  {
    "id": "KAB-KSB-03",
    "cityName": "Kabupaten Tangerang",
    "kecamatanName": "Kosambi",
    "kelurahanName": "Kosambi Barat",
    "dpt": 17600,
    "tpsCount": 56,
    "opportunityScore": 0.69,
    "zone": "KUNING_INFILTRASI",
    "quotaTarget": 4200,
    "suaraPkb2024": 1950,
    "rivalDominant": "Golkar (Airin)",
    "warungCount": 5
  },
  {
    "id": "KAB-KSB-04",
    "cityName": "Kabupaten Tangerang",
    "kecamatanName": "Kosambi",
    "kelurahanName": "Cengklong",
    "dpt": 15400,
    "tpsCount": 50,
    "opportunityScore": 0.66,
    "zone": "KUNING_INFILTRASI",
    "quotaTarget": 3700,
    "suaraPkb2024": 1700,
    "rivalDominant": "Golkar (Airin)",
    "warungCount": 5
  },
  {
    "id": "KAB-BLR-01",
    "cityName": "Kabupaten Tangerang",
    "kecamatanName": "Balaraja",
    "kelurahanName": "Saga Balaraja",
    "dpt": 23800,
    "tpsCount": 78,
    "opportunityScore": 0.73,
    "zone": "KUNING_INFILTRASI",
    "quotaTarget": 5800,
    "suaraPkb2024": 2700,
    "rivalDominant": "PDIP (Marinus Gea)",
    "warungCount": 7
  },
  {
    "id": "KAB-BLR-02",
    "cityName": "Kabupaten Tangerang",
    "kecamatanName": "Balaraja",
    "kelurahanName": "Desa Balaraja",
    "dpt": 20400,
    "tpsCount": 66,
    "opportunityScore": 0.7,
    "zone": "KUNING_INFILTRASI",
    "quotaTarget": 4900,
    "suaraPkb2024": 2250,
    "rivalDominant": "PDIP (Marinus Gea)",
    "warungCount": 6
  },
  {
    "id": "KAB-BLR-03",
    "cityName": "Kabupaten Tangerang",
    "kecamatanName": "Balaraja",
    "kelurahanName": "Cangkudu",
    "dpt": 19100,
    "tpsCount": 62,
    "opportunityScore": 0.68,
    "zone": "KUNING_INFILTRASI",
    "quotaTarget": 4600,
    "suaraPkb2024": 2100,
    "rivalDominant": "Golkar (Airin)",
    "warungCount": 6
  },
  {
    "id": "KAB-BLR-04",
    "cityName": "Kabupaten Tangerang",
    "kecamatanName": "Balaraja",
    "kelurahanName": "Tobat",
    "dpt": 17500,
    "tpsCount": 56,
    "opportunityScore": 0.66,
    "zone": "KUNING_INFILTRASI",
    "quotaTarget": 4200,
    "suaraPkb2024": 1900,
    "rivalDominant": "Golkar (Airin)",
    "warungCount": 5
  },
  {
    "id": "KAB-RJG-01",
    "cityName": "Kabupaten Tangerang",
    "kecamatanName": "Rajeg",
    "kelurahanName": "Sukatani Rajeg",
    "dpt": 25600,
    "tpsCount": 82,
    "opportunityScore": 0.75,
    "zone": "KUNING_INFILTRASI",
    "quotaTarget": 6200,
    "suaraPkb2024": 2900,
    "rivalDominant": "PKS (Habib Idrus)",
    "warungCount": 8
  },
  {
    "id": "KAB-RJG-02",
    "cityName": "Kabupaten Tangerang",
    "kecamatanName": "Rajeg",
    "kelurahanName": "Desa Rajeg",
    "dpt": 21800,
    "tpsCount": 70,
    "opportunityScore": 0.72,
    "zone": "KUNING_INFILTRASI",
    "quotaTarget": 5200,
    "suaraPkb2024": 2400,
    "rivalDominant": "PKS (Habib Idrus)",
    "warungCount": 7
  },
  {
    "id": "KAB-RJG-03",
    "cityName": "Kabupaten Tangerang",
    "kecamatanName": "Rajeg",
    "kelurahanName": "Tanjakan",
    "dpt": 18900,
    "tpsCount": 60,
    "opportunityScore": 0.69,
    "zone": "KUNING_INFILTRASI",
    "quotaTarget": 4500,
    "suaraPkb2024": 2050,
    "rivalDominant": "Golkar (Airin)",
    "warungCount": 6
  },
  {
    "id": "KAB-RJG-04",
    "cityName": "Kabupaten Tangerang",
    "kecamatanName": "Rajeg",
    "kelurahanName": "Mekarsari",
    "dpt": 19400,
    "tpsCount": 62,
    "opportunityScore": 0.7,
    "zone": "KUNING_INFILTRASI",
    "quotaTarget": 4600,
    "suaraPkb2024": 2100,
    "rivalDominant": "Golkar (Airin)",
    "warungCount": 6
  },
  {
    "id": "KAB-SPT-01",
    "cityName": "Kabupaten Tangerang",
    "kecamatanName": "Sepatan",
    "kelurahanName": "Kayu Agung",
    "dpt": 21600,
    "tpsCount": 70,
    "opportunityScore": 0.78,
    "zone": "HIJAU_SERANG",
    "quotaTarget": 5300,
    "suaraPkb2024": 2650,
    "rivalDominant": "Golkar (Airin)",
    "warungCount": 7
  },
  {
    "id": "KAB-SPT-02",
    "cityName": "Kabupaten Tangerang",
    "kecamatanName": "Sepatan",
    "kelurahanName": "Sepatan Kota",
    "dpt": 19400,
    "tpsCount": 62,
    "opportunityScore": 0.75,
    "zone": "HIJAU_SERANG",
    "quotaTarget": 4700,
    "suaraPkb2024": 2300,
    "rivalDominant": "Golkar (Airin)",
    "warungCount": 6
  },
  {
    "id": "KAB-SPT-03",
    "cityName": "Kabupaten Tangerang",
    "kecamatanName": "Sepatan",
    "kelurahanName": "Sarakan",
    "dpt": 17800,
    "tpsCount": 58,
    "opportunityScore": 0.73,
    "zone": "HIJAU_SERANG",
    "quotaTarget": 4300,
    "suaraPkb2024": 2100,
    "rivalDominant": "Golkar (Airin)",
    "warungCount": 6
  },
  {
    "id": "KAB-SPT-04",
    "cityName": "Kabupaten Tangerang",
    "kecamatanName": "Sepatan",
    "kelurahanName": "Pisangan Jaya",
    "dpt": 19800,
    "tpsCount": 64,
    "opportunityScore": 0.74,
    "zone": "HIJAU_SERANG",
    "quotaTarget": 4800,
    "suaraPkb2024": 2350,
    "rivalDominant": "Golkar (Airin)",
    "warungCount": 6
  },
  {
    "id": "KAB-TGR-01",
    "cityName": "Kabupaten Tangerang",
    "kecamatanName": "Tigaraksa",
    "kelurahanName": "Kadu Agung",
    "dpt": 25200,
    "tpsCount": 82,
    "opportunityScore": 0.76,
    "zone": "KUNING_INFILTRASI",
    "quotaTarget": 6100,
    "suaraPkb2024": 2900,
    "rivalDominant": "Golkar (Airin)",
    "warungCount": 8
  },
  {
    "id": "KAB-TGR-02",
    "cityName": "Kabupaten Tangerang",
    "kecamatanName": "Tigaraksa",
    "kelurahanName": "Tigaraksa Kota",
    "dpt": 22400,
    "tpsCount": 72,
    "opportunityScore": 0.73,
    "zone": "KUNING_INFILTRASI",
    "quotaTarget": 5400,
    "suaraPkb2024": 2550,
    "rivalDominant": "Golkar (Airin)",
    "warungCount": 7
  },
  {
    "id": "KAB-TGR-03",
    "cityName": "Kabupaten Tangerang",
    "kecamatanName": "Tigaraksa",
    "kelurahanName": "Matagara",
    "dpt": 19600,
    "tpsCount": 64,
    "opportunityScore": 0.7,
    "zone": "KUNING_INFILTRASI",
    "quotaTarget": 4700,
    "suaraPkb2024": 2200,
    "rivalDominant": "Golkar (Airin)",
    "warungCount": 6
  },
  {
    "id": "KAB-TGR-04",
    "cityName": "Kabupaten Tangerang",
    "kecamatanName": "Tigaraksa",
    "kelurahanName": "Pasir Bolang",
    "dpt": 17800,
    "tpsCount": 58,
    "opportunityScore": 0.68,
    "zone": "KUNING_INFILTRASI",
    "quotaTarget": 4300,
    "suaraPkb2024": 2000,
    "rivalDominant": "Golkar (Airin)",
    "warungCount": 5
  },
  {
    "id": "KAB-PNG-01",
    "cityName": "Kabupaten Tangerang",
    "kecamatanName": "Panongan",
    "kelurahanName": "Ciakar Panongan",
    "dpt": 21800,
    "tpsCount": 70,
    "opportunityScore": 0.74,
    "zone": "KUNING_INFILTRASI",
    "quotaTarget": 5200,
    "suaraPkb2024": 2450,
    "rivalDominant": "Golkar (Airin)",
    "warungCount": 7
  },
  {
    "id": "KAB-PNG-02",
    "cityName": "Kabupaten Tangerang",
    "kecamatanName": "Panongan",
    "kelurahanName": "Panongan",
    "dpt": 18900,
    "tpsCount": 60,
    "opportunityScore": 0.71,
    "zone": "KUNING_INFILTRASI",
    "quotaTarget": 4500,
    "suaraPkb2024": 2100,
    "rivalDominant": "Golkar (Airin)",
    "warungCount": 6
  },
  {
    "id": "KAB-PNG-03",
    "cityName": "Kabupaten Tangerang",
    "kecamatanName": "Panongan",
    "kelurahanName": "Mekar Jaya",
    "dpt": 17500,
    "tpsCount": 56,
    "opportunityScore": 0.69,
    "zone": "KUNING_INFILTRASI",
    "quotaTarget": 4200,
    "suaraPkb2024": 1950,
    "rivalDominant": "Golkar (Airin)",
    "warungCount": 5
  },
  {
    "id": "KAB-PNG-04",
    "cityName": "Kabupaten Tangerang",
    "kecamatanName": "Panongan",
    "kelurahanName": "Peusar",
    "dpt": 16200,
    "tpsCount": 52,
    "opportunityScore": 0.67,
    "zone": "KUNING_INFILTRASI",
    "quotaTarget": 3900,
    "suaraPkb2024": 1800,
    "rivalDominant": "Golkar (Airin)",
    "warungCount": 5
  },
  {
    "id": "KAB-LGK-01",
    "cityName": "Kabupaten Tangerang",
    "kecamatanName": "Legok",
    "kelurahanName": "Babakan Barat",
    "dpt": 20400,
    "tpsCount": 66,
    "opportunityScore": 0.72,
    "zone": "KUNING_INFILTRASI",
    "quotaTarget": 4900,
    "suaraPkb2024": 2300,
    "rivalDominant": "Golkar (Airin)",
    "warungCount": 6
  },
  {
    "id": "KAB-LGK-02",
    "cityName": "Kabupaten Tangerang",
    "kecamatanName": "Legok",
    "kelurahanName": "Desa Legok",
    "dpt": 18200,
    "tpsCount": 58,
    "opportunityScore": 0.7,
    "zone": "KUNING_INFILTRASI",
    "quotaTarget": 4400,
    "suaraPkb2024": 2050,
    "rivalDominant": "Golkar (Airin)",
    "warungCount": 6
  },
  {
    "id": "KAB-LGK-03",
    "cityName": "Kabupaten Tangerang",
    "kecamatanName": "Legok",
    "kelurahanName": "Cirarab",
    "dpt": 16500,
    "tpsCount": 52,
    "opportunityScore": 0.68,
    "zone": "KUNING_INFILTRASI",
    "quotaTarget": 3950,
    "suaraPkb2024": 1850,
    "rivalDominant": "Golkar (Airin)",
    "warungCount": 5
  },
  {
    "id": "KAB-LGK-04",
    "cityName": "Kabupaten Tangerang",
    "kecamatanName": "Legok",
    "kelurahanName": "Bojongkamal",
    "dpt": 15800,
    "tpsCount": 50,
    "opportunityScore": 0.66,
    "zone": "KUNING_INFILTRASI",
    "quotaTarget": 3800,
    "suaraPkb2024": 1750,
    "rivalDominant": "Golkar (Airin)",
    "warungCount": 5
  },
  {
    "id": "KAB-CSK-01",
    "cityName": "Kabupaten Tangerang",
    "kecamatanName": "Cisauk",
    "kelurahanName": "Sampora Cisauk",
    "dpt": 19600,
    "tpsCount": 62,
    "opportunityScore": 0.7,
    "zone": "KUNING_INFILTRASI",
    "quotaTarget": 4700,
    "suaraPkb2024": 2200,
    "rivalDominant": "PKS (Habib Idrus)",
    "warungCount": 6
  },
  {
    "id": "KAB-CSK-02",
    "cityName": "Kabupaten Tangerang",
    "kecamatanName": "Cisauk",
    "kelurahanName": "Desa Cisauk",
    "dpt": 17800,
    "tpsCount": 56,
    "opportunityScore": 0.68,
    "zone": "KUNING_INFILTRASI",
    "quotaTarget": 4300,
    "suaraPkb2024": 2000,
    "rivalDominant": "PKS (Habib Idrus)",
    "warungCount": 5
  },
  {
    "id": "KAB-CSK-03",
    "cityName": "Kabupaten Tangerang",
    "kecamatanName": "Cisauk",
    "kelurahanName": "Cibogo",
    "dpt": 16200,
    "tpsCount": 52,
    "opportunityScore": 0.66,
    "zone": "KUNING_INFILTRASI",
    "quotaTarget": 3900,
    "suaraPkb2024": 1800,
    "rivalDominant": "PKS (Habib Idrus)",
    "warungCount": 5
  },
  {
    "id": "KAB-CSK-04",
    "cityName": "Kabupaten Tangerang",
    "kecamatanName": "Cisauk",
    "kelurahanName": "Suradita",
    "dpt": 18400,
    "tpsCount": 58,
    "opportunityScore": 0.69,
    "zone": "KUNING_INFILTRASI",
    "quotaTarget": 4400,
    "suaraPkb2024": 2050,
    "rivalDominant": "PKS (Habib Idrus)",
    "warungCount": 6
  },
  {
    "id": "TNG-CPD-01",
    "cityName": "Kota Tangerang",
    "kecamatanName": "Cipondoh",
    "kelurahanName": "Cipondoh Makmur",
    "dpt": 24200,
    "tpsCount": 80,
    "opportunityScore": 0.85,
    "zone": "HIJAU_SERANG",
    "quotaTarget": 6800,
    "suaraPkb2024": 3500,
    "rivalDominant": "NasDem (Wahidin Halim)",
    "warungCount": 9
  },
  {
    "id": "TNG-CPD-02",
    "cityName": "Kota Tangerang",
    "kecamatanName": "Cipondoh",
    "kelurahanName": "Poris Plawad Utara",
    "dpt": 21500,
    "tpsCount": 72,
    "opportunityScore": 0.82,
    "zone": "HIJAU_SERANG",
    "quotaTarget": 6000,
    "suaraPkb2024": 3100,
    "rivalDominant": "NasDem (Wahidin Halim)",
    "warungCount": 8
  },
  {
    "id": "TNG-CPD-03",
    "cityName": "Kota Tangerang",
    "kecamatanName": "Cipondoh",
    "kelurahanName": "Cipondoh Indah",
    "dpt": 20800,
    "tpsCount": 68,
    "opportunityScore": 0.8,
    "zone": "HIJAU_SERANG",
    "quotaTarget": 5800,
    "suaraPkb2024": 2950,
    "rivalDominant": "NasDem (Wahidin Halim)",
    "warungCount": 8
  },
  {
    "id": "TNG-CPD-04",
    "cityName": "Kota Tangerang",
    "kecamatanName": "Cipondoh",
    "kelurahanName": "Poris Plawad",
    "dpt": 19600,
    "tpsCount": 64,
    "opportunityScore": 0.78,
    "zone": "HIJAU_SERANG",
    "quotaTarget": 5400,
    "suaraPkb2024": 2750,
    "rivalDominant": "NasDem (Wahidin Halim)",
    "warungCount": 7
  },
  {
    "id": "TNG-CPD-05",
    "cityName": "Kota Tangerang",
    "kecamatanName": "Cipondoh",
    "kelurahanName": "Kenanga",
    "dpt": 18200,
    "tpsCount": 60,
    "opportunityScore": 0.76,
    "zone": "KUNING_INFILTRASI",
    "quotaTarget": 5000,
    "suaraPkb2024": 2500,
    "rivalDominant": "NasDem (Wahidin Halim)",
    "warungCount": 6
  },
  {
    "id": "TNG-CPD-06",
    "cityName": "Kota Tangerang",
    "kecamatanName": "Cipondoh",
    "kelurahanName": "Petir",
    "dpt": 19400,
    "tpsCount": 62,
    "opportunityScore": 0.79,
    "zone": "HIJAU_SERANG",
    "quotaTarget": 5300,
    "suaraPkb2024": 2680,
    "rivalDominant": "NasDem (Wahidin Halim)",
    "warungCount": 7
  },
  {
    "id": "TNG-PNG-01",
    "cityName": "Kota Tangerang",
    "kecamatanName": "Pinang",
    "kelurahanName": "Kunciran Indah",
    "dpt": 23400,
    "tpsCount": 76,
    "opportunityScore": 0.74,
    "zone": "KUNING_INFILTRASI",
    "quotaTarget": 5700,
    "suaraPkb2024": 2700,
    "rivalDominant": "NasDem (Wahidin Halim)",
    "warungCount": 7
  },
  {
    "id": "TNG-PNG-02",
    "cityName": "Kota Tangerang",
    "kecamatanName": "Pinang",
    "kelurahanName": "Kunciran Jaya",
    "dpt": 20800,
    "tpsCount": 68,
    "opportunityScore": 0.71,
    "zone": "KUNING_INFILTRASI",
    "quotaTarget": 5000,
    "suaraPkb2024": 2350,
    "rivalDominant": "NasDem (Wahidin Halim)",
    "warungCount": 6
  },
  {
    "id": "TNG-PNG-03",
    "cityName": "Kota Tangerang",
    "kecamatanName": "Pinang",
    "kelurahanName": "Pinang",
    "dpt": 19500,
    "tpsCount": 64,
    "opportunityScore": 0.69,
    "zone": "KUNING_INFILTRASI",
    "quotaTarget": 4700,
    "suaraPkb2024": 2200,
    "rivalDominant": "NasDem (Wahidin Halim)",
    "warungCount": 6
  },
  {
    "id": "TNG-PNG-04",
    "cityName": "Kota Tangerang",
    "kecamatanName": "Pinang",
    "kelurahanName": "Nerogtog",
    "dpt": 18200,
    "tpsCount": 60,
    "opportunityScore": 0.68,
    "zone": "KUNING_INFILTRASI",
    "quotaTarget": 4400,
    "suaraPkb2024": 2050,
    "rivalDominant": "NasDem (Wahidin Halim)",
    "warungCount": 5
  },
  {
    "id": "TNG-KRW-01",
    "cityName": "Kota Tangerang",
    "kecamatanName": "Karawaci",
    "kelurahanName": "Nusa Jaya",
    "dpt": 22800,
    "tpsCount": 74,
    "opportunityScore": 0.81,
    "zone": "HIJAU_SERANG",
    "quotaTarget": 6200,
    "suaraPkb2024": 3100,
    "rivalDominant": "NasDem (Wahidin Halim)",
    "warungCount": 8
  },
  {
    "id": "TNG-KRW-02",
    "cityName": "Kota Tangerang",
    "kecamatanName": "Karawaci",
    "kelurahanName": "Karawaci Baru",
    "dpt": 20500,
    "tpsCount": 66,
    "opportunityScore": 0.79,
    "zone": "HIJAU_SERANG",
    "quotaTarget": 5500,
    "suaraPkb2024": 2750,
    "rivalDominant": "NasDem (Wahidin Halim)",
    "warungCount": 7
  },
  {
    "id": "TNG-KRW-03",
    "cityName": "Kota Tangerang",
    "kecamatanName": "Karawaci",
    "kelurahanName": "Cimone",
    "dpt": 19800,
    "tpsCount": 64,
    "opportunityScore": 0.77,
    "zone": "HIJAU_SERANG",
    "quotaTarget": 5300,
    "suaraPkb2024": 2600,
    "rivalDominant": "NasDem (Wahidin Halim)",
    "warungCount": 7
  },
  {
    "id": "TNG-KRW-04",
    "cityName": "Kota Tangerang",
    "kecamatanName": "Karawaci",
    "kelurahanName": "Bojong Jaya",
    "dpt": 18400,
    "tpsCount": 60,
    "opportunityScore": 0.75,
    "zone": "HIJAU_SERANG",
    "quotaTarget": 4900,
    "suaraPkb2024": 2400,
    "rivalDominant": "NasDem (Wahidin Halim)",
    "warungCount": 6
  },
  {
    "id": "TNG-TGR-01",
    "cityName": "Kota Tangerang",
    "kecamatanName": "Tangerang",
    "kelurahanName": "Sukasari",
    "dpt": 18200,
    "tpsCount": 60,
    "opportunityScore": 0.48,
    "zone": "MERAH_BERTAHAN",
    "quotaTarget": 3500,
    "suaraPkb2024": 1500,
    "rivalDominant": "PDIP (Rano Karno)",
    "warungCount": 4
  },
  {
    "id": "TNG-TGR-02",
    "cityName": "Kota Tangerang",
    "kecamatanName": "Tangerang",
    "kelurahanName": "Babakan",
    "dpt": 16900,
    "tpsCount": 56,
    "opportunityScore": 0.45,
    "zone": "MERAH_BERTAHAN",
    "quotaTarget": 3200,
    "suaraPkb2024": 1350,
    "rivalDominant": "PDIP (Rano Karno)",
    "warungCount": 4
  },
  {
    "id": "TNG-TGR-03",
    "cityName": "Kota Tangerang",
    "kecamatanName": "Tangerang",
    "kelurahanName": "Cikokol",
    "dpt": 21400,
    "tpsCount": 70,
    "opportunityScore": 0.52,
    "zone": "MERAH_BERTAHAN",
    "quotaTarget": 4200,
    "suaraPkb2024": 1800,
    "rivalDominant": "PDIP (Rano Karno)",
    "warungCount": 5
  },
  {
    "id": "TNG-TGR-04",
    "cityName": "Kota Tangerang",
    "kecamatanName": "Tangerang",
    "kelurahanName": "Tanah Tinggi",
    "dpt": 19800,
    "tpsCount": 64,
    "opportunityScore": 0.5,
    "zone": "MERAH_BERTAHAN",
    "quotaTarget": 3800,
    "suaraPkb2024": 1650,
    "rivalDominant": "PDIP (Rano Karno)",
    "warungCount": 5
  },
  {
    "id": "TNG-BND-01",
    "cityName": "Kota Tangerang",
    "kecamatanName": "Benda",
    "kelurahanName": "Jurumudi Baru",
    "dpt": 17800,
    "tpsCount": 58,
    "opportunityScore": 0.65,
    "zone": "KUNING_INFILTRASI",
    "quotaTarget": 4100,
    "suaraPkb2024": 1850,
    "rivalDominant": "NasDem (Wahidin Halim)",
    "warungCount": 5
  },
  {
    "id": "TNG-BND-02",
    "cityName": "Kota Tangerang",
    "kecamatanName": "Benda",
    "kelurahanName": "Benda",
    "dpt": 16200,
    "tpsCount": 52,
    "opportunityScore": 0.62,
    "zone": "KUNING_INFILTRASI",
    "quotaTarget": 3700,
    "suaraPkb2024": 1650,
    "rivalDominant": "NasDem (Wahidin Halim)",
    "warungCount": 5
  },
  {
    "id": "TNG-BND-03",
    "cityName": "Kota Tangerang",
    "kecamatanName": "Benda",
    "kelurahanName": "Belendung",
    "dpt": 15400,
    "tpsCount": 50,
    "opportunityScore": 0.6,
    "zone": "KUNING_INFILTRASI",
    "quotaTarget": 3500,
    "suaraPkb2024": 1550,
    "rivalDominant": "NasDem (Wahidin Halim)",
    "warungCount": 4
  },
  {
    "id": "TNG-NGL-01",
    "cityName": "Kota Tangerang",
    "kecamatanName": "Neglasari",
    "kelurahanName": "Mekar Sari",
    "dpt": 19400,
    "tpsCount": 64,
    "opportunityScore": 0.68,
    "zone": "KUNING_INFILTRASI",
    "quotaTarget": 4700,
    "suaraPkb2024": 2150,
    "rivalDominant": "NasDem (Wahidin Halim)",
    "warungCount": 6
  },
  {
    "id": "TNG-NGL-02",
    "cityName": "Kota Tangerang",
    "kecamatanName": "Neglasari",
    "kelurahanName": "Karangsari",
    "dpt": 17800,
    "tpsCount": 58,
    "opportunityScore": 0.65,
    "zone": "KUNING_INFILTRASI",
    "quotaTarget": 4250,
    "suaraPkb2024": 1950,
    "rivalDominant": "NasDem (Wahidin Halim)",
    "warungCount": 5
  },
  {
    "id": "TNG-NGL-03",
    "cityName": "Kota Tangerang",
    "kecamatanName": "Neglasari",
    "kelurahanName": "Selapajang Jaya",
    "dpt": 16500,
    "tpsCount": 54,
    "opportunityScore": 0.63,
    "zone": "KUNING_INFILTRASI",
    "quotaTarget": 3900,
    "suaraPkb2024": 1800,
    "rivalDominant": "NasDem (Wahidin Halim)",
    "warungCount": 5
  },
  {
    "id": "TNG-BTC-01",
    "cityName": "Kota Tangerang",
    "kecamatanName": "Batuceper",
    "kelurahanName": "Poris Gaga",
    "dpt": 20800,
    "tpsCount": 68,
    "opportunityScore": 0.72,
    "zone": "KUNING_INFILTRASI",
    "quotaTarget": 5100,
    "suaraPkb2024": 2350,
    "rivalDominant": "NasDem (Wahidin Halim)",
    "warungCount": 6
  },
  {
    "id": "TNG-BTC-02",
    "cityName": "Kota Tangerang",
    "kecamatanName": "Batuceper",
    "kelurahanName": "Batuceper",
    "dpt": 18600,
    "tpsCount": 60,
    "opportunityScore": 0.69,
    "zone": "KUNING_INFILTRASI",
    "quotaTarget": 4500,
    "suaraPkb2024": 2050,
    "rivalDominant": "NasDem (Wahidin Halim)",
    "warungCount": 6
  },
  {
    "id": "TNG-BTC-03",
    "cityName": "Kota Tangerang",
    "kecamatanName": "Batuceper",
    "kelurahanName": "Kebon Besar",
    "dpt": 17400,
    "tpsCount": 56,
    "opportunityScore": 0.67,
    "zone": "KUNING_INFILTRASI",
    "quotaTarget": 4200,
    "suaraPkb2024": 1900,
    "rivalDominant": "NasDem (Wahidin Halim)",
    "warungCount": 5
  },
  {
    "id": "TNG-PRK-01",
    "cityName": "Kota Tangerang",
    "kecamatanName": "Periuk",
    "kelurahanName": "Gebang Raya",
    "dpt": 23500,
    "tpsCount": 76,
    "opportunityScore": 0.81,
    "zone": "HIJAU_SERANG",
    "quotaTarget": 6200,
    "suaraPkb2024": 3050,
    "rivalDominant": "PDIP (Rano Karno)",
    "warungCount": 8
  },
  {
    "id": "TNG-PRK-02",
    "cityName": "Kota Tangerang",
    "kecamatanName": "Periuk",
    "kelurahanName": "Periuk Jaya",
    "dpt": 20400,
    "tpsCount": 66,
    "opportunityScore": 0.78,
    "zone": "HIJAU_SERANG",
    "quotaTarget": 5300,
    "suaraPkb2024": 2600,
    "rivalDominant": "PDIP (Rano Karno)",
    "warungCount": 7
  },
  {
    "id": "TNG-PRK-03",
    "cityName": "Kota Tangerang",
    "kecamatanName": "Periuk",
    "kelurahanName": "Sangiang Jaya",
    "dpt": 21800,
    "tpsCount": 70,
    "opportunityScore": 0.79,
    "zone": "HIJAU_SERANG",
    "quotaTarget": 5700,
    "suaraPkb2024": 2800,
    "rivalDominant": "PDIP (Rano Karno)",
    "warungCount": 7
  },
  {
    "id": "TNG-JTW-01",
    "cityName": "Kota Tangerang",
    "kecamatanName": "Jatiuwung",
    "kelurahanName": "Manis Jaya",
    "dpt": 19800,
    "tpsCount": 64,
    "opportunityScore": 0.68,
    "zone": "KUNING_INFILTRASI",
    "quotaTarget": 4800,
    "suaraPkb2024": 2200,
    "rivalDominant": "Golkar (Airin)",
    "warungCount": 6
  },
  {
    "id": "TNG-JTW-02",
    "cityName": "Kota Tangerang",
    "kecamatanName": "Jatiuwung",
    "kelurahanName": "Jatake",
    "dpt": 18500,
    "tpsCount": 60,
    "opportunityScore": 0.66,
    "zone": "KUNING_INFILTRASI",
    "quotaTarget": 4500,
    "suaraPkb2024": 2050,
    "rivalDominant": "Golkar (Airin)",
    "warungCount": 6
  },
  {
    "id": "TNG-JTW-03",
    "cityName": "Kota Tangerang",
    "kecamatanName": "Jatiuwung",
    "kelurahanName": "Pasir Jaya",
    "dpt": 17200,
    "tpsCount": 56,
    "opportunityScore": 0.64,
    "zone": "KUNING_INFILTRASI",
    "quotaTarget": 4100,
    "suaraPkb2024": 1900,
    "rivalDominant": "Golkar (Airin)",
    "warungCount": 5
  },
  {
    "id": "TNG-KRT-01",
    "cityName": "Kota Tangerang",
    "kecamatanName": "Karang Tengah",
    "kelurahanName": "Pondok Bahar",
    "dpt": 21800,
    "tpsCount": 70,
    "opportunityScore": 0.66,
    "zone": "KUNING_INFILTRASI",
    "quotaTarget": 5200,
    "suaraPkb2024": 2400,
    "rivalDominant": "Golkar (Airin)",
    "warungCount": 6
  },
  {
    "id": "TNG-KRT-02",
    "cityName": "Kota Tangerang",
    "kecamatanName": "Karang Tengah",
    "kelurahanName": "Karang Tengah",
    "dpt": 19400,
    "tpsCount": 62,
    "opportunityScore": 0.64,
    "zone": "KUNING_INFILTRASI",
    "quotaTarget": 4600,
    "suaraPkb2024": 2100,
    "rivalDominant": "Golkar (Airin)",
    "warungCount": 6
  },
  {
    "id": "TNG-KRT-03",
    "cityName": "Kota Tangerang",
    "kecamatanName": "Karang Tengah",
    "kelurahanName": "Pedurenan",
    "dpt": 18600,
    "tpsCount": 60,
    "opportunityScore": 0.63,
    "zone": "KUNING_INFILTRASI",
    "quotaTarget": 4400,
    "suaraPkb2024": 2000,
    "rivalDominant": "Golkar (Airin)",
    "warungCount": 5
  },
  {
    "id": "TNG-CLD-01",
    "cityName": "Kota Tangerang",
    "kecamatanName": "Ciledug",
    "kelurahanName": "Sudimara Barat",
    "dpt": 25800,
    "tpsCount": 84,
    "opportunityScore": 0.72,
    "zone": "KUNING_INFILTRASI",
    "quotaTarget": 6300,
    "suaraPkb2024": 2900,
    "rivalDominant": "PKS (Habib Idrus)",
    "warungCount": 8
  },
  {
    "id": "TNG-CLD-02",
    "cityName": "Kota Tangerang",
    "kecamatanName": "Ciledug",
    "kelurahanName": "Paninggilan",
    "dpt": 23600,
    "tpsCount": 76,
    "opportunityScore": 0.7,
    "zone": "KUNING_INFILTRASI",
    "quotaTarget": 5700,
    "suaraPkb2024": 2600,
    "rivalDominant": "PKS (Habib Idrus)",
    "warungCount": 7
  },
  {
    "id": "TNG-CLD-03",
    "cityName": "Kota Tangerang",
    "kecamatanName": "Ciledug",
    "kelurahanName": "Sudimara Timur",
    "dpt": 21900,
    "tpsCount": 70,
    "opportunityScore": 0.68,
    "zone": "KUNING_INFILTRASI",
    "quotaTarget": 5300,
    "suaraPkb2024": 2400,
    "rivalDominant": "PKS (Habib Idrus)",
    "warungCount": 7
  },
  {
    "id": "TNG-LRG-01",
    "cityName": "Kota Tangerang",
    "kecamatanName": "Larangan",
    "kelurahanName": "Larangan Utara",
    "dpt": 20500,
    "tpsCount": 66,
    "opportunityScore": 0.58,
    "zone": "MERAH_BERTAHAN",
    "quotaTarget": 4600,
    "suaraPkb2024": 1900,
    "rivalDominant": "PKS (Habib Idrus)",
    "warungCount": 5
  },
  {
    "id": "TNG-LRG-02",
    "cityName": "Kota Tangerang",
    "kecamatanName": "Larangan",
    "kelurahanName": "Kreo",
    "dpt": 19200,
    "tpsCount": 62,
    "opportunityScore": 0.55,
    "zone": "MERAH_BERTAHAN",
    "quotaTarget": 4300,
    "suaraPkb2024": 1750,
    "rivalDominant": "PKS (Habib Idrus)",
    "warungCount": 5
  },
  {
    "id": "TNG-LRG-03",
    "cityName": "Kota Tangerang",
    "kecamatanName": "Larangan",
    "kelurahanName": "Cipadu",
    "dpt": 18400,
    "tpsCount": 60,
    "opportunityScore": 0.54,
    "zone": "MERAH_BERTAHAN",
    "quotaTarget": 4100,
    "suaraPkb2024": 1700,
    "rivalDominant": "PKS (Habib Idrus)",
    "warungCount": 5
  },
  {
    "id": "SEL-PAR-01",
    "cityName": "Kota Tangerang Selatan",
    "kecamatanName": "Pondok Aren",
    "kelurahanName": "Jurang Mangu Timur",
    "dpt": 27200,
    "tpsCount": 88,
    "opportunityScore": 0.84,
    "zone": "HIJAU_SERANG",
    "quotaTarget": 7200,
    "suaraPkb2024": 3600,
    "rivalDominant": "Golkar (Airin)",
    "warungCount": 9
  },
  {
    "id": "SEL-PAR-02",
    "cityName": "Kota Tangerang Selatan",
    "kecamatanName": "Pondok Aren",
    "kelurahanName": "Pondok Kacang Barat",
    "dpt": 23800,
    "tpsCount": 78,
    "opportunityScore": 0.81,
    "zone": "HIJAU_SERANG",
    "quotaTarget": 6200,
    "suaraPkb2024": 3050,
    "rivalDominant": "Golkar (Airin)",
    "warungCount": 8
  },
  {
    "id": "SEL-PAR-03",
    "cityName": "Kota Tangerang Selatan",
    "kecamatanName": "Pondok Aren",
    "kelurahanName": "Bintaro",
    "dpt": 28500,
    "tpsCount": 92,
    "opportunityScore": 0.76,
    "zone": "KUNING_INFILTRASI",
    "quotaTarget": 6800,
    "suaraPkb2024": 3200,
    "rivalDominant": "Golkar (Airin)",
    "warungCount": 8
  },
  {
    "id": "SEL-PAR-04",
    "cityName": "Kota Tangerang Selatan",
    "kecamatanName": "Pondok Aren",
    "kelurahanName": "Pondok Aren",
    "dpt": 24900,
    "tpsCount": 80,
    "opportunityScore": 0.8,
    "zone": "HIJAU_SERANG",
    "quotaTarget": 6500,
    "suaraPkb2024": 3150,
    "rivalDominant": "Golkar (Airin)",
    "warungCount": 8
  },
  {
    "id": "SEL-PAR-05",
    "cityName": "Kota Tangerang Selatan",
    "kecamatanName": "Pondok Aren",
    "kelurahanName": "Jurang Mangu Barat",
    "dpt": 22400,
    "tpsCount": 72,
    "opportunityScore": 0.79,
    "zone": "HIJAU_SERANG",
    "quotaTarget": 5800,
    "suaraPkb2024": 2850,
    "rivalDominant": "Golkar (Airin)",
    "warungCount": 7
  },
  {
    "id": "SEL-PML-01",
    "cityName": "Kota Tangerang Selatan",
    "kecamatanName": "Pamulang",
    "kelurahanName": "Pamulang Barat",
    "dpt": 28900,
    "tpsCount": 94,
    "opportunityScore": 0.72,
    "zone": "KUNING_INFILTRASI",
    "quotaTarget": 6900,
    "suaraPkb2024": 3100,
    "rivalDominant": "PKS (Habib Idrus)",
    "warungCount": 8
  },
  {
    "id": "SEL-PML-02",
    "cityName": "Kota Tangerang Selatan",
    "kecamatanName": "Pamulang",
    "kelurahanName": "Pamulang Timur",
    "dpt": 26400,
    "tpsCount": 86,
    "opportunityScore": 0.7,
    "zone": "KUNING_INFILTRASI",
    "quotaTarget": 6200,
    "suaraPkb2024": 2800,
    "rivalDominant": "PKS (Habib Idrus)",
    "warungCount": 7
  },
  {
    "id": "SEL-PML-03",
    "cityName": "Kota Tangerang Selatan",
    "kecamatanName": "Pamulang",
    "kelurahanName": "Pondok Benda",
    "dpt": 27800,
    "tpsCount": 90,
    "opportunityScore": 0.71,
    "zone": "KUNING_INFILTRASI",
    "quotaTarget": 6500,
    "suaraPkb2024": 2950,
    "rivalDominant": "PKS (Habib Idrus)",
    "warungCount": 8
  },
  {
    "id": "SEL-PML-04",
    "cityName": "Kota Tangerang Selatan",
    "kecamatanName": "Pamulang",
    "kelurahanName": "Benda Baru",
    "dpt": 24500,
    "tpsCount": 80,
    "opportunityScore": 0.68,
    "zone": "KUNING_INFILTRASI",
    "quotaTarget": 5700,
    "suaraPkb2024": 2550,
    "rivalDominant": "PKS (Habib Idrus)",
    "warungCount": 7
  },
  {
    "id": "SEL-SRP-01",
    "cityName": "Kota Tangerang Selatan",
    "kecamatanName": "Serpong",
    "kelurahanName": "Lengkong Gudang",
    "dpt": 26500,
    "tpsCount": 86,
    "opportunityScore": 0.82,
    "zone": "HIJAU_SERANG",
    "quotaTarget": 7100,
    "suaraPkb2024": 3550,
    "rivalDominant": "Golkar (Airin)",
    "warungCount": 9
  },
  {
    "id": "SEL-SRP-02",
    "cityName": "Kota Tangerang Selatan",
    "kecamatanName": "Serpong",
    "kelurahanName": "Rawa Buntu",
    "dpt": 25200,
    "tpsCount": 82,
    "opportunityScore": 0.8,
    "zone": "HIJAU_SERANG",
    "quotaTarget": 6700,
    "suaraPkb2024": 3300,
    "rivalDominant": "Golkar (Airin)",
    "warungCount": 8
  },
  {
    "id": "SEL-SRP-03",
    "cityName": "Kota Tangerang Selatan",
    "kecamatanName": "Serpong",
    "kelurahanName": "Serpong Kota",
    "dpt": 23400,
    "tpsCount": 76,
    "opportunityScore": 0.78,
    "zone": "HIJAU_SERANG",
    "quotaTarget": 6100,
    "suaraPkb2024": 3000,
    "rivalDominant": "Golkar (Airin)",
    "warungCount": 8
  },
  {
    "id": "SEL-SRP-04",
    "cityName": "Kota Tangerang Selatan",
    "kecamatanName": "Serpong",
    "kelurahanName": "Ciater",
    "dpt": 22100,
    "tpsCount": 72,
    "opportunityScore": 0.76,
    "zone": "HIJAU_SERANG",
    "quotaTarget": 5800,
    "suaraPkb2024": 2850,
    "rivalDominant": "Golkar (Airin)",
    "warungCount": 7
  },
  {
    "id": "SEL-SRU-01",
    "cityName": "Kota Tangerang Selatan",
    "kecamatanName": "Serpong Utara",
    "kelurahanName": "Pondok Jagung",
    "dpt": 24200,
    "tpsCount": 78,
    "opportunityScore": 0.74,
    "zone": "KUNING_INFILTRASI",
    "quotaTarget": 5800,
    "suaraPkb2024": 2700,
    "rivalDominant": "Golkar (Airin)",
    "warungCount": 7
  },
  {
    "id": "SEL-SRU-02",
    "cityName": "Kota Tangerang Selatan",
    "kecamatanName": "Serpong Utara",
    "kelurahanName": "Paku Jaya",
    "dpt": 22800,
    "tpsCount": 74,
    "opportunityScore": 0.72,
    "zone": "KUNING_INFILTRASI",
    "quotaTarget": 5400,
    "suaraPkb2024": 2500,
    "rivalDominant": "Golkar (Airin)",
    "warungCount": 7
  },
  {
    "id": "SEL-SRU-03",
    "cityName": "Kota Tangerang Selatan",
    "kecamatanName": "Serpong Utara",
    "kelurahanName": "Jelupang",
    "dpt": 21500,
    "tpsCount": 70,
    "opportunityScore": 0.7,
    "zone": "KUNING_INFILTRASI",
    "quotaTarget": 5100,
    "suaraPkb2024": 2350,
    "rivalDominant": "Golkar (Airin)",
    "warungCount": 6
  },
  {
    "id": "SEL-CPT-01",
    "cityName": "Kota Tangerang Selatan",
    "kecamatanName": "Ciputat",
    "kelurahanName": "Cipayung",
    "dpt": 23500,
    "tpsCount": 76,
    "opportunityScore": 0.7,
    "zone": "KUNING_INFILTRASI",
    "quotaTarget": 5500,
    "suaraPkb2024": 2450,
    "rivalDominant": "Golkar (Airin)",
    "warungCount": 7
  },
  {
    "id": "SEL-CPT-02",
    "cityName": "Kota Tangerang Selatan",
    "kecamatanName": "Ciputat",
    "kelurahanName": "Jombang",
    "dpt": 24800,
    "tpsCount": 80,
    "opportunityScore": 0.69,
    "zone": "KUNING_INFILTRASI",
    "quotaTarget": 5800,
    "suaraPkb2024": 2600,
    "rivalDominant": "Golkar (Airin)",
    "warungCount": 7
  },
  {
    "id": "SEL-CPT-03",
    "cityName": "Kota Tangerang Selatan",
    "kecamatanName": "Ciputat",
    "kelurahanName": "Ciputat Kota",
    "dpt": 21900,
    "tpsCount": 72,
    "opportunityScore": 0.67,
    "zone": "KUNING_INFILTRASI",
    "quotaTarget": 5100,
    "suaraPkb2024": 2250,
    "rivalDominant": "Golkar (Airin)",
    "warungCount": 6
  },
  {
    "id": "SEL-CPTM-01",
    "cityName": "Kota Tangerang Selatan",
    "kecamatanName": "Ciputat Timur",
    "kelurahanName": "Pisangan",
    "dpt": 21500,
    "tpsCount": 70,
    "opportunityScore": 0.58,
    "zone": "MERAH_BERTAHAN",
    "quotaTarget": 4700,
    "suaraPkb2024": 1950,
    "rivalDominant": "Golkar (Airin)",
    "warungCount": 6
  },
  {
    "id": "SEL-CPTM-02",
    "cityName": "Kota Tangerang Selatan",
    "kecamatanName": "Ciputat Timur",
    "kelurahanName": "Pondok Ranji",
    "dpt": 22800,
    "tpsCount": 74,
    "opportunityScore": 0.56,
    "zone": "MERAH_BERTAHAN",
    "quotaTarget": 5000,
    "suaraPkb2024": 2100,
    "rivalDominant": "Golkar (Airin)",
    "warungCount": 6
  },
  {
    "id": "SEL-CPTM-03",
    "cityName": "Kota Tangerang Selatan",
    "kecamatanName": "Ciputat Timur",
    "kelurahanName": "Cireundeu",
    "dpt": 19800,
    "tpsCount": 64,
    "opportunityScore": 0.54,
    "zone": "MERAH_BERTAHAN",
    "quotaTarget": 4300,
    "suaraPkb2024": 1780,
    "rivalDominant": "Golkar (Airin)",
    "warungCount": 5
  },
  {
    "id": "SEL-STU-01",
    "cityName": "Kota Tangerang Selatan",
    "kecamatanName": "Setu",
    "kelurahanName": "Muncul",
    "dpt": 17500,
    "tpsCount": 56,
    "opportunityScore": 0.7,
    "zone": "KUNING_INFILTRASI",
    "quotaTarget": 4200,
    "suaraPkb2024": 1900,
    "rivalDominant": "PKS (Habib Idrus)",
    "warungCount": 5
  },
  {
    "id": "SEL-STU-02",
    "cityName": "Kota Tangerang Selatan",
    "kecamatanName": "Setu",
    "kelurahanName": "Babakan",
    "dpt": 16200,
    "tpsCount": 52,
    "opportunityScore": 0.68,
    "zone": "KUNING_INFILTRASI",
    "quotaTarget": 3900,
    "suaraPkb2024": 1750,
    "rivalDominant": "PKS (Habib Idrus)",
    "warungCount": 5
  },
  {
    "id": "SEL-STU-03",
    "cityName": "Kota Tangerang Selatan",
    "kecamatanName": "Setu",
    "kelurahanName": "Setu Kota",
    "dpt": 18100,
    "tpsCount": 58,
    "opportunityScore": 0.69,
    "zone": "KUNING_INFILTRASI",
    "quotaTarget": 4350,
    "suaraPkb2024": 1950,
    "rivalDominant": "PKS (Habib Idrus)",
    "warungCount": 5
  }
];


type MetricDisplay = 'TARGET' | 'TPS' | 'OPPORTUNITY';

interface DapilTpsViewProps {
  initialCity?: string;
}



// Generator Poligon Geografis Kontigu Sub-Distrik (Tingkat Kelurahan & Desa)
function getContiguousSubDistrictPolygons(count: number, w = 880, h = 380) {
  const padX = 50;
  const padY = 35;
  const mw = w - padX * 2; // 780
  const mh = h - padY * 2; // 310
  const cx = w / 2; // 440
  const cy = h / 2; // 190

  if (count <= 3) {
    const sw = mw / count;
    return Array.from({ length: count }, (_, i) => {
      const lx = padX + i * sw;
      const rx = padX + (i + 1) * sw;
      return {
        path: `M ${lx},${padY + 20} Q ${lx + sw / 2},${padY} ${rx},${padY + 15} L ${rx - 10},${padY + mh - 15} Q ${lx + sw / 2},${padY + mh} ${lx},${padY + mh - 20} Z`,
        cx: lx + sw / 2,
        cy,
      };
    });
  }

  if (count === 4) {
    return [
      {
        // Barat Laut
        path: `M ${padX},${padY + 25} Q ${padX + 130},${padY} ${cx - 15},${padY + 15} L ${cx},${cy} L ${padX + 20},${cy + 15} Q ${padX + 5},${padY + 130} ${padX},${padY + 25} Z`,
        cx: padX + mw / 4 - 15,
        cy: padY + mh / 4,
      },
      {
        // Timur Laut
        path: `M ${cx - 15},${padY + 15} Q ${padX + mw - 140},${padY} ${padX + mw},${padY + 30} L ${padX + mw - 20},${cy + 10} L ${cx},${cy} Z`,
        cx: padX + (3 * mw) / 4 + 15,
        cy: padY + mh / 4,
      },
      {
        // Barat Daya
        path: `M ${padX + 20},${cy + 15} L ${cx},${cy} L ${cx - 10},${padY + mh - 15} Q ${padX + 130},${padY + mh} ${padX},${padY + mh - 25} Q ${padX + 10},${cy + 80} ${padX + 20},${cy + 15} Z`,
        cx: padX + mw / 4 - 15,
        cy: padY + (3 * mh) / 4,
      },
      {
        // Tenggara
        path: `M ${cx},${cy} L ${padX + mw - 20},${cy + 10} Q ${padX + mw - 10},${padY + mh - 120} ${padX + mw - 10},${padY + mh - 25} Q ${padX + mw - 150},${padY + mh} ${cx - 10},${padY + mh - 15} Z`,
        cx: padX + (3 * mw) / 4 + 15,
        cy: padY + (3 * mh) / 4,
      },
    ];
  }

  if (count === 5) {
    const crx = mw * 0.15;
    const cry = mh * 0.22;
    return [
      {
        // Pusat
        path: `M ${cx - crx},${cy} L ${cx - crx * 0.6},${cy - cry} L ${cx + crx * 0.6},${cy - cry} L ${cx + crx},${cy} L ${cx + crx * 0.6},${cy + cry} L ${cx - crx * 0.6},${cy + cry} Z`,
        cx,
        cy,
      },
      {
        // Barat Laut
        path: `M ${padX},${padY + 25} Q ${padX + 110},${padY} ${cx},${padY + 10} L ${cx - crx * 0.6},${cy - cry} L ${cx - crx},${cy} L ${padX + 15},${cy + 10} Z`,
        cx: padX + mw / 5,
        cy: padY + mh / 4,
      },
      {
        // Timur Laut
        path: `M ${cx},${padY + 10} Q ${padX + mw - 120},${padY} ${padX + mw},${padY + 30} L ${padX + mw - 15},${cy + 10} L ${cx + crx},${cy} L ${cx + crx * 0.6},${cy - cry} Z`,
        cx: padX + (4 * mw) / 5,
        cy: padY + mh / 4,
      },
      {
        // Barat Daya
        path: `M ${padX + 15},${cy + 10} L ${cx - crx},${cy} L ${cx - crx * 0.6},${cy + cry} L ${cx},${padY + mh - 10} Q ${padX + 110},${padY + mh} ${padX},${padY + mh - 25} Z`,
        cx: padX + mw / 5,
        cy: padY + (3 * mh) / 4,
      },
      {
        // Tenggara
        path: `M ${cx + crx},${cy} L ${padX + mw - 15},${cy + 10} Q ${padX + mw - 5},${padY + mh - 100} ${padX + mw - 5},${padY + mh - 25} Q ${padX + mw - 130},${padY + mh} ${cx},${padY + mh - 10} L ${cx + crx * 0.6},${cy + cry} Z`,
        cx: padX + (4 * mw) / 5,
        cy: padY + (3 * mh) / 4,
      },
    ];
  }

  if (count === 6) {
    const x1 = padX + mw / 3;
    const x2 = padX + (2 * mw) / 3;
    return [
      {
        path: `M ${padX},${padY + 28} Q ${padX + 70},${padY} ${x1},${padY + 15} L ${x1 - 10},${cy} L ${padX + 15},${cy + 10} Z`,
        cx: padX + mw / 6,
        cy: padY + mh / 4,
      },
      {
        path: `M ${x1},${padY + 15} Q ${cx},${padY} ${x2},${padY + 15} L ${x2 - 10},${cy} L ${x1 - 10},${cy} Z`,
        cx,
        cy: padY + mh / 4,
      },
      {
        path: `M ${x2},${padY + 15} Q ${padX + mw - 80},${padY} ${padX + mw},${padY + 28} L ${padX + mw - 15},${cy + 10} L ${x2 - 10},${cy} Z`,
        cx: padX + (5 * mw) / 6,
        cy: padY + mh / 4,
      },
      {
        path: `M ${padX + 15},${cy + 10} L ${x1 - 10},${cy} L ${x1 - 5},${padY + mh - 15} Q ${padX + 80},${padY + mh} ${padX},${padY + mh - 25} Z`,
        cx: padX + mw / 6,
        cy: padY + (3 * mh) / 4,
      },
      {
        path: `M ${x1 - 10},${cy} L ${x2 - 10},${cy} L ${x2 - 5},${padY + mh - 15} Q ${cx},${padY + mh} ${x1 - 5},${padY + mh - 15} Z`,
        cx,
        cy: padY + (3 * mh) / 4,
      },
      {
        path: `M ${x2 - 10},${cy} L ${padX + mw - 15},${cy + 10} Q ${padX + mw - 5},${padY + mh - 80} ${padX + mw - 5},${padY + mh - 25} Q ${padX + mw - 80},${padY + mh} ${x2 - 5},${padY + mh - 15} Z`,
        cx: padX + (5 * mw) / 6,
        cy: padY + (3 * mh) / 4,
      },
    ];
  }

  // 7 or 8 kelurahans
  const topN = Math.ceil(count / 2);
  const botN = count - topN;
  const topW = mw / topN;
  const botW = mw / botN;
  const res: { path: string; cx: number; cy: number }[] = [];

  for (let i = 0; i < topN; i++) {
    const lx = padX + i * topW;
    const rx = padX + (i + 1) * topW;
    res.push({
      path: `M ${lx},${i > 0 ? padY + 15 : padY + 28} Q ${lx + topW / 2},${padY} ${rx},${i < topN - 1 ? padY + 15 : padY + 28} L ${i < topN - 1 ? rx - 8 : rx - 15},${cy} L ${i > 0 ? lx - 8 : lx + 15},${cy} Z`,
      cx: lx + topW / 2,
      cy: padY + mh / 4,
    });
  }

  for (let j = 0; j < botN; j++) {
    const lx = padX + j * botW;
    const rx = padX + (j + 1) * botW;
    res.push({
      path: `M ${j > 0 ? lx - 8 : lx + 15},${cy} L ${j < botN - 1 ? rx - 8 : rx - 15},${cy} L ${rx},${j < botN - 1 ? padY + mh - 15 : padY + mh - 25} Q ${lx + botW / 2},${padY + mh} ${lx},${j > 0 ? padY + mh - 15 : padY + mh - 25} Z`,
      cx: lx + botW / 2,
      cy: padY + (3 * mh) / 4,
    });
  }
  return res;
}


export const DapilTpsView: React.FC<DapilTpsViewProps> = ({ initialCity }) => {
  const { showToast } = useGreenToast();
  const [territoriesData, setTerritoriesData] = useState<KelurahanData[]>(INITIAL_TERRITORIES_DATA);
  const [selectedCity, setSelectedCity] = useState<string>(initialCity || 'ALL');

  useEffect(() => {
    if (initialCity) {
      setSelectedCity(initialCity);
      setCurrentPage(1);
    }
  }, [initialCity]);
  const [selectedZone, setSelectedZone] = useState<string>('ALL');
  const [activeKecamatan, setActiveKecamatan] = useState<KecamatanMapNode | null>(null);
  const [drilldownView, setDrilldownView] = useState<boolean>(false);
  const [searchQuery, setSearchQuery] = useState<string>('');
  const [metricDisplay, setMetricDisplay] = useState<MetricDisplay>('TARGET');
  const [sortField, setSortField] = useState<keyof KelurahanData>('opportunityScore');
  const [sortAsc, setSortAsc] = useState<boolean>(false);
  const [selectedKelurahan, setSelectedKelurahan] = useState<KelurahanData | null>(null);
  const [hoveredKecamatan, setHoveredKecamatan] = useState<KecamatanMapNode | null>(null);
  const [currentPage, setCurrentPage] = useState<number>(1);
  const [mapZoom, setMapZoom] = useState<number>(1);
  const [mapPan, setMapPan] = useState<{ x: number; y: number }>({ x: 0, y: 0 });
  const isPanningRef = useRef<boolean>(false);
  const didDragRef = useRef<boolean>(false);
  const panStartRef = useRef<{ x: number; y: number; origX: number; origY: number }>({
    x: 0,
    y: 0,
    origX: 0,
    origY: 0,
  });
  const pageSize = 5;

  // Non-blocking authenticated Supabase hydration
  useEffect(() => {
    let active = true;
    const hydrate = async () => {
      if (!client) return;
      try {
        const { data } = await client.auth.getSession();
        if (!data?.session || !active) return;
        const rows = await greenService.fetchTerritories();
        if (!active || !rows || rows.length === 0) return;

        const merged = [...INITIAL_TERRITORIES_DATA];
        rows.forEach((row) => {
          const mappedZone: KelurahanData['zone'] =
            row.zone_category === 'HIJAU_SERANG'
              ? 'HIJAU_SERANG'
              : row.zone_category === 'KUNING_INFILTRASI'
              ? 'KUNING_INFILTRASI'
              : 'MERAH_BERTAHAN';
          const normalizedScore =
            row.opportunity_score > 1
              ? Number(Math.max(0.28, Math.min(0.95, row.opportunity_score / 22)).toFixed(2))
              : Number(row.opportunity_score || 0.72);
          const idx = merged.findIndex(
            (m) => m.kelurahanName.toLowerCase() === row.kelurahan_name.toLowerCase()
          );
          if (idx >= 0) {
            merged[idx] = {
              ...merged[idx],
              dpt: row.total_dpt || merged[idx].dpt,
              tpsCount: row.total_tps || merged[idx].tpsCount,
              opportunityScore: normalizedScore,
              quotaTarget: row.target_vote_quota || merged[idx].quotaTarget,
              zone: mappedZone,
            };
          } else {
            merged.push({
              id: row.kelurahan_id,
              cityName: row.city_name,
              kecamatanName: row.kecamatan_name,
              kelurahanName: row.kelurahan_name,
              dpt: row.total_dpt,
              tpsCount: row.total_tps,
              opportunityScore: normalizedScore,
              zone: mappedZone,
              quotaTarget: row.target_vote_quota,
              suaraPkb2024: Math.round(row.target_vote_quota * 0.45),
              rivalDominant: 'Kompetitor Dapil',
              warungCount: 6,
            });
          }
        });
        setTerritoriesData(merged);
      } catch {
        // Keep Dapil Banten III baseline
      }
    };
    void hydrate();
    return () => {
      active = false;
    };
  }, []);

  // Sync with topbar global region selector when it changes
  useEffect(() => {
    if (initialCity) {
      setSelectedCity(initialCity);
      setActiveKecamatan(null);
    }
  }, [initialCity]);

  // Always reset pagination to page 1 whenever filters/search change
  useEffect(() => {
    setCurrentPage(1);
  }, [selectedCity, selectedZone, activeKecamatan, searchQuery]);

  // Filter Kelurahan Data for Table & Drilldown Strip
  const filteredTerritories = territoriesData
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

  const activeKecamatanKelurahans = activeKecamatan
    ? territoriesData.filter(
        (t) => t.kecamatanName.toLowerCase() === activeKecamatan.name.toLowerCase()
      )
    : [];

  const handleSort = (field: keyof KelurahanData) => {
    if (sortField === field) {
      setSortAsc(!sortAsc);
    } else {
      setSortField(field);
      setSortAsc(false);
    }
  };

  const handleKecamatanClick = (node: KecamatanMapNode) => {
    if (didDragRef.current) return;
    if (activeKecamatan?.id === node.id && drilldownView) {
      setActiveKecamatan(null);
      setDrilldownView(false);
    } else {
      setActiveKecamatan(node);
      setSelectedCity(node.cityName);
      setDrilldownView(true);
    }
  };

  const handleZoomIn = () => setMapZoom((z) => Math.min(2.2, Number((z + 0.3).toFixed(2))));
  const handleZoomOut = () => {
    setMapZoom((z) => {
      const next = Math.max(1, Number((z - 0.3).toFixed(2)));
      if (next <= 1) setMapPan({ x: 0, y: 0 });
      return next;
    });
  };
  const handleResetView = () => {
    setMapZoom(1);
    setMapPan({ x: 0, y: 0 });
  };

  const handleMapPointerDown = (e: React.PointerEvent<SVGSVGElement>) => {
    if (mapZoom <= 1) return;
    isPanningRef.current = true;
    didDragRef.current = false;
    panStartRef.current = {
      x: e.clientX,
      y: e.clientY,
      origX: mapPan.x,
      origY: mapPan.y,
    };
  };

  const handleMapPointerMove = (e: React.PointerEvent<SVGSVGElement>) => {
    if (!isPanningRef.current) return;
    const dx = e.clientX - panStartRef.current.x;
    const dy = e.clientY - panStartRef.current.y;
    if (Math.abs(dx) > 4 || Math.abs(dy) > 4) {
      didDragRef.current = true;
    }
    const maxPan = 220 * (mapZoom - 1);
    setMapPan({
      x: Math.max(-maxPan, Math.min(maxPan, panStartRef.current.origX + dx)),
      y: Math.max(-maxPan, Math.min(maxPan, panStartRef.current.origY + dy)),
    });
  };

  const handleMapPointerUp = () => {
    isPanningRef.current = false;
    window.setTimeout(() => {
      didDragRef.current = false;
    }, 30);
  };

  const handleExportTerritoriesCsv = () => {
    const header =
      'Kelurahan,Kecamatan,Kota/Kabupaten,DPT,TPS,Peluang (%),Zona Taktis,Target Kuota,Rival Terkuat,Warung Mitra\n';
    const body = filteredTerritories
      .map(
        (t) =>
          `"${t.kelurahanName}","${t.kecamatanName}","${t.cityName}",${t.dpt},${t.tpsCount},${Math.round(
            t.opportunityScore * 100
          )},"${t.zone}",${t.quotaTarget},"${t.rivalDominant}",${t.warungCount}`
      )
      .join('\n');
    const blob = new Blob([`\uFEFF${header}${body}`], { type: 'text/csv;charset=utf-8;' });
    const url = URL.createObjectURL(blob);
    const link = document.createElement('a');
    link.href = url;
    link.download = 'green-os-laporan-wilayah-tps.csv';
    link.click();
    URL.revokeObjectURL(url);
    showToast(
      `Berhasil mengekspor ${filteredTerritories.length} kelurahan prioritas ke CSV.`,
      'success',
      'Ekspor Wilayah Selesai'
    );
  };

  const topPriorityKelurahans = [...territoriesData]
    .sort((a, b) => b.opportunityScore - a.opportunityScore)
    .slice(0, 5);

  const handleQuickJumpPriority = (kel: KelurahanData) => {
    setSelectedCity(kel.cityName);
    setSelectedKelurahan(kel);
    const matchKec =
      KECAMATAN_NODES.find((k) => k.name.toLowerCase() === kel.kecamatanName.toLowerCase()) ||
      null;
    setActiveKecamatan(matchKec);
  };

  const resetAllFilters = () => {
    setSelectedCity('ALL');
    setSelectedZone('ALL');
    setActiveKecamatan(null);
    setSearchQuery('');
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

  const getPolygonStyle = (zone: KecamatanMapNode['zone']) => {
    if (zone === 'HIJAU_SERANG') {
      return {
        fill: '#D1FAE5',
        hoverFill: '#A7F3D0',
        activeFill: '#0A5C36',
        border: '#059669',
        text: '#064E3B',
        pillBg: '#D1FAE5',
      };
    }
    if (zone === 'KUNING_INFILTRASI') {
      return {
        fill: '#FEF3C7',
        hoverFill: '#FDE68A',
        activeFill: '#B45309',
        border: '#D97706',
        text: '#78350F',
        pillBg: '#FEF3C7',
      };
    }
    return {
      fill: '#FEE2E2',
      hoverFill: '#FECACA',
      activeFill: '#B91C1C',
      border: '#DC2626',
      text: '#7F1D1D',
      pillBg: '#FEE2E2',
    };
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

          <div style={{ display: 'flex', gap: '0.55rem', alignItems: 'center', flexWrap: 'wrap' }}>
            <button
              type="button"
              className="mint-btn-secondary no-print"
              onClick={handleExportTerritoriesCsv}
              style={{ fontSize: '0.78rem', padding: '0.45rem 0.85rem' }}
            >
              <Download size={14} />
              <span>Ekspor CSV</span>
            </button>
            <button
              type="button"
              className="mint-btn-secondary no-print"
              onClick={() => window.print()}
              style={{ fontSize: '0.78rem', padding: '0.45rem 0.85rem' }}
            >
              <Printer size={14} />
              <span>Cetak Peta</span>
            </button>
            <span
              className="mint-key-badge"
              style={{
                padding: '0.5rem 1rem',
                fontSize: '0.82rem',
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

      {/* 2. PETA POLIGON GEOGRAFIS INTERAKTIF TANGERANG RAYA (34 KLASTER KECAMATAN) */}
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
            <p style={{ fontSize: '0.825rem', color: '#64748B', margin: '0.25rem 0 0 0' }}>
              Peta geografis choropleth Dapil Banten III (Tangerang Raya) dengan angka target terpusat di tengah tiap kecamatan. Klik poligon untuk membedah kelurahan.
            </p>
          </div>

          {/* Metric Selector Buttons */}
          <div style={{ display: 'flex', alignItems: 'center', gap: '0.5rem', background: '#F1F5F9', padding: '4px', borderRadius: '12px' }}>
            <button
              type="button"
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
              type="button"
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
              type="button"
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
                type="button"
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
          <div style={{ display: 'flex', alignItems: 'center', gap: '0.85rem', fontSize: '0.75rem', color: '#64748B', flexWrap: 'wrap' }}>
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

        {/* The Broad Geographic Polygon Map Canvas (Tangerang Raya) */}
        {drilldownView && activeKecamatan ? (
          /* ========================================================= */
          /* KECAMATAN SUB-DISTRICT DRILLDOWN CANVAS                  */
          /* ========================================================= */
          <div
            style={{
              position: 'relative',
              width: '100%',
              background: '#FFFFFF',
              border: '1.5px solid rgba(10, 92, 54, 0.22)',
              borderRadius: '20px',
              overflow: 'hidden',
              boxShadow: '0 10px 30px rgba(10, 92, 54, 0.08)',
              marginTop: '0.5rem',
              padding: '1.25rem 1.5rem',
              animation: 'mintFadeInUp 0.25s ease both',
            }}
          >
            {/* Header Breadcrumb & Controls */}
            <div
              style={{
                display: 'flex',
                justifyContent: 'space-between',
                alignItems: 'center',
                flexWrap: 'wrap',
                gap: '0.75rem',
                paddingBottom: '1rem',
                borderBottom: '1px solid rgba(10, 92, 54, 0.1)',
              }}
            >
              <div style={{ display: 'flex', alignItems: 'center', gap: '0.5rem', flexWrap: 'wrap' }}>
                <button
                  type="button"
                  onClick={() => {
                    setDrilldownView(false);
                    setActiveKecamatan(null);
                  }}
                  style={{
                    background: '#E8F5EE',
                    border: '1px solid rgba(10, 92, 54, 0.25)',
                    color: '#0A5C36',
                    borderRadius: '10px',
                    padding: '0.4rem 0.85rem',
                    fontSize: '0.8rem',
                    fontWeight: 700,
                    cursor: 'pointer',
                    display: 'inline-flex',
                    alignItems: 'center',
                    gap: '5px',
                    transition: 'all 0.15s ease',
                  }}
                >
                  <ChevronLeft size={16} />
                  <span>Peta Seluruh Banten III</span>
                </button>

                <span style={{ color: '#94A3B8', fontSize: '0.85rem' }}>/</span>
                <span style={{ color: '#475569', fontSize: '0.825rem', fontWeight: 600 }}>{activeKecamatan.cityName}</span>
                <span style={{ color: '#94A3B8', fontSize: '0.85rem' }}>/</span>
                <span
                  style={{
                    background: '#0A5C36',
                    color: '#FFFFFF',
                    borderRadius: '8px',
                    padding: '0.25rem 0.7rem',
                    fontSize: '0.825rem',
                    fontWeight: 800,
                    letterSpacing: '-0.01em',
                  }}
                >
                  Kecamatan {activeKecamatan.name}
                </span>
              </div>

              <div style={{ display: 'flex', alignItems: 'center', gap: '0.5rem' }}>
                <button
                  type="button"
                  onClick={() => setDrilldownView(false)}
                  style={{
                    background: '#F8FAF9',
                    border: '1px solid var(--mint-border)',
                    color: '#334155',
                    borderRadius: '10px',
                    padding: '0.35rem 0.75rem',
                    fontSize: '0.75rem',
                    fontWeight: 600,
                    cursor: 'pointer',
                  }}
                >
                  Lihat Posisi di Peta Makro →
                </button>
              </div>
            </div>

            {/* Kecamatan KPI Intelligence Strip */}
            <div
              style={{
                display: 'grid',
                gridTemplateColumns: 'repeat(auto-fit, minmax(135px, 1fr))',
                gap: '0.75rem',
                margin: '1rem 0',
                background: 'linear-gradient(145deg, #F8FAF9 0%, #E8F5EE 100%)',
                borderRadius: '14px',
                padding: '0.9rem 1.1rem',
                border: '1px solid rgba(10, 92, 54, 0.12)',
              }}
            >
              <div>
                <div style={{ fontSize: '0.7rem', color: '#64748B', fontWeight: 600 }}>Target Kuota PKB</div>
                <div style={{ fontSize: '1.25rem', fontWeight: 800, color: '#0A5C36', fontFamily: 'var(--mint-font-mono)' }}>
                  {activeKecamatan.quotaTarget.toLocaleString('id-ID')}
                </div>
                <div style={{ fontSize: '0.675rem', color: '#059669', fontWeight: 600 }}>Sasaran Kursi ke-2</div>
              </div>
              <div>
                <div style={{ fontSize: '0.7rem', color: '#64748B', fontWeight: 600 }}>Estimasi DPT</div>
                <div style={{ fontSize: '1.25rem', fontWeight: 800, color: '#0F172A', fontFamily: 'var(--mint-font-mono)' }}>
                  {activeKecamatan.dpt.toLocaleString('id-ID')}
                </div>
                <div style={{ fontSize: '0.675rem', color: '#64748B' }}>DPT Resmi KPU</div>
              </div>
              <div>
                <div style={{ fontSize: '0.7rem', color: '#64748B', fontWeight: 600 }}>Sebaran TPS</div>
                <div style={{ fontSize: '1.25rem', fontWeight: 800, color: '#0F172A', fontFamily: 'var(--mint-font-mono)' }}>
                  {activeKecamatan.tpsCount} TPS
                </div>
                <div style={{ fontSize: '0.675rem', color: '#64748B' }}>Kawal C1-Plano</div>
              </div>
              <div>
                <div style={{ fontSize: '0.7rem', color: '#64748B', fontWeight: 600 }}>Warung Mitra DaraBaru</div>
                <div style={{ fontSize: '1.25rem', fontWeight: 800, color: '#0F766E', fontFamily: 'var(--mint-font-mono)' }}>
                  {activeKecamatan.warungCount} Warung
                </div>
                <div style={{ fontSize: '0.675rem', color: '#0F766E' }}>Simpul Penetrasi Lapangan</div>
              </div>
              <div>
                <div style={{ fontSize: '0.7rem', color: '#64748B', fontWeight: 600 }}>Peluang Kemenangan</div>
                <div style={{ fontSize: '1.25rem', fontWeight: 800, color: '#056835', fontFamily: 'var(--mint-font-mono)' }}>
                  {(activeKecamatan.opportunityScore * 100).toFixed(0)}%
                </div>
                <div style={{ fontSize: '0.675rem', color: '#056835', fontWeight: 600 }}>
                  {activeKecamatan.zone === 'HIJAU_SERANG' ? 'Prioritas Serang' : activeKecamatan.zone === 'KUNING_INFILTRASI' ? 'Infiltrasi Majelis' : 'Pertahanan Basis'}
                </div>
              </div>
              <div>
                <div style={{ fontSize: '0.7rem', color: '#64748B', fontWeight: 600 }}>Rival Terkuat</div>
                <div style={{ fontSize: '0.95rem', fontWeight: 800, color: '#DC2626', marginTop: '2px' }}>
                  {activeKecamatan.rivalDominant}
                </div>
                <div style={{ fontSize: '0.675rem', color: '#64748B' }}>Basis Lawan</div>
              </div>
            </div>

            {/* Interactive Visual Sub-District Spatial SVG Map */}
            <div
              style={{
                background: 'linear-gradient(165deg, #F8FAF9 0%, #EDF5F1 100%)',
                border: '1.5px solid rgba(10, 92, 54, 0.2)',
                borderRadius: '18px',
                padding: '1.1rem 1.25rem',
                position: 'relative',
                overflow: 'hidden',
                boxShadow: 'inset 0 2px 6px rgba(0,0,0,0.02)',
              }}
            >
              <div
                style={{
                  display: 'flex',
                  justifyContent: 'space-between',
                  alignItems: 'center',
                  marginBottom: '0.85rem',
                  flexWrap: 'wrap',
                  gap: '0.5rem',
                }}
              >
                <div style={{ display: 'flex', alignItems: 'center', gap: '8px' }}>
                  <Compass size={17} color="#0A5C36" />
                  <span style={{ fontSize: '0.9rem', fontWeight: 800, color: '#0A5C36' }}>
                    Peta Geografis Kelurahan &amp; Desa · Kecamatan {activeKecamatan.name}
                  </span>
                  <span
                    style={{
                      fontSize: '0.72rem',
                      background: '#E8F5EE',
                      color: '#0A5C36',
                      padding: '2px 8px',
                      borderRadius: '6px',
                      fontWeight: 700,
                    }}
                  >
                    {activeKecamatanKelurahans.length} Wilayah
                  </span>
                </div>
                <div style={{ display: 'flex', alignItems: 'center', gap: '0.75rem', fontSize: '0.75rem', color: '#64748B' }}>
                  <div style={{ display: 'flex', alignItems: 'center', gap: '4px' }}>
                    <span style={{ width: '8px', height: '8px', borderRadius: '50%', background: '#10B981' }} />
                    <span>Prioritas Serang</span>
                  </div>
                  <div style={{ display: 'flex', alignItems: 'center', gap: '4px' }}>
                    <span style={{ width: '8px', height: '8px', borderRadius: '50%', background: '#F59E0B' }} />
                    <span>Infiltrasi</span>
                  </div>
                  <div style={{ display: 'flex', alignItems: 'center', gap: '4px' }}>
                    <span style={{ width: '8px', height: '8px', borderRadius: '50%', background: '#EF4444' }} />
                    <span>Pertahanan</span>
                  </div>
                </div>
              </div>

              {/* Genuine Contiguous Geographic GIS Sub-District Map */}
              <svg
                viewBox="0 0 880 390"
                style={{
                  width: '100%',
                  height: 'auto',
                  maxHeight: '430px',
                  display: 'block',
                  borderRadius: '12px',
                  background: '#F1F7F4',
                }}
              >
                <defs>
                  <pattern id="gisGridSub" x="0" y="0" width="22" height="22" patternUnits="userSpaceOnUse">
                    <circle cx="2" cy="2" r="0.8" fill="#94A3B8" opacity="0.35" />
                  </pattern>
                  <filter id="subPolyActiveGlow" x="-10%" y="-10%" width="120%" height="120%">
                    <feDropShadow dx="0" dy="3" stdDeviation="5" floodColor="#0A5C36" floodOpacity="0.35" />
                  </filter>
                  <filter id="subPolyShadow" x="-5%" y="-5%" width="110%" height="110%">
                    <feDropShadow dx="0" dy="2" stdDeviation="3" floodColor="#0F172A" floodOpacity="0.06" />
                  </filter>
                </defs>

                {/* Cartographic Coordinate Backdrop */}
                <rect width="880" height="390" fill="url(#gisGridSub)" />

                {/* Cadastral Outer Territorial Boundary */}
                <path
                  d="M 45,35 Q 260,15 480,25 Q 700,15 835,35 Q 855,200 835,355 Q 670,375 440,365 Q 220,375 45,355 Q 25,200 45,35 Z"
                  fill="none"
                  stroke="#CBD5E1"
                  strokeWidth="2.5"
                  strokeDasharray="6 4"
                />

                {/* Waterway: Sungai Cisadane cutting across the sub-district */}
                <path
                  d="M 110,25 C 220,95 340,165 440,210 C 530,250 560,310 590,375"
                  fill="none"
                  stroke="#93C5FD"
                  strokeWidth="5"
                  strokeLinecap="round"
                  opacity="0.6"
                />
                <path
                  d="M 110,25 C 220,95 340,165 440,210 C 530,250 560,310 590,375"
                  fill="none"
                  stroke="#3B82F6"
                  strokeWidth="1.5"
                  strokeDasharray="4 4"
                  opacity="0.8"
                />
                <text x="445" y="226" fill="#1D4ED8" fontSize="8" fontWeight="700" letterSpacing="0.05em">
                  Sungai Cisadane
                </text>

                {/* Arterial Road Network */}
                <path
                  d="M 45,185 Q 440,210 835,190"
                  fill="none"
                  stroke="#CBD5E1"
                  strokeWidth="2.2"
                  strokeDasharray="5 3"
                  opacity="0.65"
                />
                <text x="220" y="180" fill="#64748B" fontSize="7" fontWeight="600">
                  Arteri Utama Kecamatan
                </text>

                {/* Contiguous Geographic Polygons */}
                <g filter="url(#subPolyShadow)">
                  {(() => {
                    const polys = getContiguousSubDistrictPolygons(activeKecamatanKelurahans.length, 880, 390);
                    return activeKecamatanKelurahans.map((kel, idx) => {
                      const poly = polys[idx] || polys[polys.length - 1];
                      const isSel = selectedKelurahan?.id === kel.id;
                      const st = getPolygonStyle(kel.zone);

                      return (
                        <g
                          key={kel.id}
                          onClick={() => setSelectedKelurahan(kel)}
                          style={{ cursor: 'pointer', transition: 'all 0.18s ease' }}
                        >
                          <path
                            d={poly.path}
                            fill={isSel ? '#ECFDF5' : st.fill}
                            stroke={isSel ? '#042F1C' : '#FFFFFF'}
                            strokeWidth={isSel ? '2.8' : '1.8'}
                            strokeLinejoin="round"
                            filter={isSel ? 'url(#subPolyActiveGlow)' : undefined}
                            style={{ transition: 'fill 0.15s ease, stroke 0.15s ease' }}
                          />

                          {/* Kelurahan / Desa Name Centered */}
                          <text
                            x={poly.cx}
                            y={poly.cy - 14}
                            textAnchor="middle"
                            fill={isSel ? '#0A5C36' : '#0F172A'}
                            fontSize="13.5"
                            fontWeight="800"
                            fontFamily="inherit"
                            pointerEvents="none"
                          >
                            {kel.kelurahanName}
                          </text>

                          {/* Quota Target Number */}
                          <text
                            x={poly.cx}
                            y={poly.cy + 9}
                            textAnchor="middle"
                            fill={isSel ? '#042F1C' : '#0A5C36'}
                            fontSize="16.5"
                            fontWeight="800"
                            fontFamily="var(--mint-font-mono), monospace"
                            pointerEvents="none"
                          >
                            {kel.quotaTarget.toLocaleString('id-ID')}
                          </text>

                          {/* TPS & DPT details */}
                          <text
                            x={poly.cx}
                            y={poly.cy + 27}
                            textAnchor="middle"
                            fill="#475569"
                            fontSize="9.8"
                            fontWeight="600"
                            fontFamily="inherit"
                            pointerEvents="none"
                          >
                            {kel.tpsCount} TPS · {kel.dpt.toLocaleString('id-ID')} DPT
                          </text>

                          {/* Warung & Rival indicator */}
                          <text
                            x={poly.cx}
                            y={poly.cy + 43}
                            textAnchor="middle"
                            fill={isSel ? '#0F766E' : '#64748B'}
                            fontSize="9"
                            fontWeight="700"
                            fontFamily="inherit"
                            pointerEvents="none"
                          >
                            {kel.warungCount} Warung Mitra · Rival: {kel.rivalDominant.split(' ')[0]}
                          </text>
                        </g>
                      );
                    });
                  })()}
                </g>

                {/* Compass Rose (Geometric Vector, Zero Emojis) */}
                <g transform="translate(842, 54)" opacity="0.8">
                  <circle cx="0" cy="0" r="15" fill="#FFFFFF" stroke="rgba(10,92,54,0.3)" strokeWidth="1" />
                  <path d="M 0,-11 L 3,-2 L -3,-2 Z" fill="#0A5C36" />
                  <path d="M 0,11 L 3,2 L -3,2 Z" fill="#CBD5E1" />
                  <text x="0" y="-13" textAnchor="middle" fill="#0A5C36" fontSize="7" fontWeight="800">U</text>
                </g>

                {/* GIS Scale Bar */}
                <g transform="translate(730, 365)" opacity="0.85">
                  <rect x="-8" y="-12" width="136" height="20" rx="6" fill="rgba(255,255,255,0.9)" stroke="rgba(10,92,54,0.2)" strokeWidth="0.8" />
                  <line x1="0" y1="0" x2="120" y2="0" stroke="#0F172A" strokeWidth="1.5" />
                  <line x1="0" y1="-4" x2="0" y2="4" stroke="#0F172A" strokeWidth="1.5" />
                  <line x1="60" y1="-3" x2="60" y2="3" stroke="#0F172A" strokeWidth="1.2" />
                  <line x1="120" y1="-4" x2="120" y2="4" stroke="#0F172A" strokeWidth="1.5" />
                  <text x="0" y="-6" textAnchor="middle" fill="#475569" fontSize="6.5" fontWeight="700">0</text>
                  <text x="60" y="-6" textAnchor="middle" fill="#475569" fontSize="6.5" fontWeight="700">500 m</text>
                  <text x="120" y="-6" textAnchor="middle" fill="#475569" fontSize="6.5" fontWeight="700">1 km</text>
                </g>

                {/* Projection Graticule Label */}
                <text x="45" y="372" fill="#64748B" fontSize="8" fontWeight="600" opacity="0.8">
                  Proyeksi WGS 84 · Skala 1:25.000 · Klik poligon untuk membuka Brief Komando
                </text>
              </svg>
            </div>

            {/* Kelurahan Grid Cards */}
            <div style={{ marginTop: '1.25rem' }}>
              <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginBottom: '0.75rem' }}>
                <span style={{ fontSize: '0.85rem', fontWeight: 800, color: '#0F172A' }}>
                  Rincian Detail Kelurahan &amp; Desa di Kec. {activeKecamatan.name}
                </span>
                <span style={{ fontSize: '0.75rem', color: '#64748B' }}>
                  Klik kartu untuk membuka rencana aksi &amp; penugasan korlap TPS
                </span>
              </div>

              <div style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fit, minmax(230px, 1fr))', gap: '0.85rem' }}>
                {activeKecamatanKelurahans.map((kel) => {
                  const isKelSelected = selectedKelurahan?.id === kel.id;
                  return (
                    <div
                      key={kel.id}
                      onClick={() => setSelectedKelurahan(kel)}
                      style={{
                        background: isKelSelected ? '#ECFDF5' : '#FFFFFF',
                        border: isKelSelected ? '2px solid #0A5C36' : '1px solid var(--mint-border)',
                        borderRadius: '14px',
                        padding: '1rem',
                        cursor: 'pointer',
                        display: 'flex',
                        flexDirection: 'column',
                        gap: '0.4rem',
                        boxShadow: isKelSelected ? '0 6px 16px rgba(10, 92, 54, 0.15)' : '0 2px 6px rgba(0,0,0,0.02)',
                        transition: 'all 0.18s ease',
                      }}
                    >
                      <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center' }}>
                        <span style={{ fontSize: '0.7rem', fontWeight: 700, color: '#64748B', textTransform: 'uppercase' }}>
                          {kel.kelurahanName.startsWith('Desa') ? 'Pemerintahan Desa' : 'Kelurahan'}
                        </span>
                        <span
                          style={{
                            fontSize: '0.675rem',
                            fontWeight: 700,
                            borderRadius: '6px',
                            padding: '2px 6px',
                            background: kel.zone === 'HIJAU_SERANG' ? '#D1FAE5' : kel.zone === 'KUNING_INFILTRASI' ? '#FEF3C7' : '#FEE2E2',
                            color: kel.zone === 'HIJAU_SERANG' ? '#065F46' : kel.zone === 'KUNING_INFILTRASI' ? '#92400E' : '#991B1B',
                          }}
                        >
                          Peluang {(kel.opportunityScore * 100).toFixed(0)}%
                        </span>
                      </div>

                      <div style={{ fontSize: '1rem', fontWeight: 800, color: '#0F172A' }}>
                        {kel.kelurahanName}
                      </div>

                      <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'flex-end', marginTop: '0.2rem' }}>
                        <div>
                          <div style={{ fontSize: '0.675rem', color: '#64748B' }}>Target Suara</div>
                          <div style={{ fontSize: '1.15rem', fontWeight: 800, color: '#0A5C36', fontFamily: 'var(--mint-font-mono)' }}>
                            {kel.quotaTarget.toLocaleString('id-ID')}
                          </div>
                        </div>
                        <div style={{ textAlign: 'right' }}>
                          <div style={{ fontSize: '0.675rem', color: '#64748B' }}>{kel.tpsCount} TPS · {kel.dpt.toLocaleString('id-ID')} DPT</div>
                          <div style={{ fontSize: '0.725rem', color: '#0F766E', fontWeight: 600, display: 'inline-flex', alignItems: 'center', gap: '3px' }}>
                            <Store size={12} /> {kel.warungCount} Warung
                          </div>
                        </div>
                      </div>

                      <button
                        type="button"
                        className="mint-btn-secondary"
                        onClick={(e) => { e.stopPropagation(); setSelectedKelurahan(kel); }}
                        style={{
                          marginTop: '0.4rem',
                          fontSize: '0.75rem',
                          padding: '0.35rem',
                          width: '100%',
                          justifyContent: 'center',
                          borderRadius: '8px',
                        }}
                      >
                        Buka Brief Lapangan →
                      </button>
                    </div>
                  );
                })}
              </div>
            </div>
          </div>
        ) : (
          /* ========================================================= */
          /* MACRO GEOGRAPHIC PETA BANTEN III                         */
          /* ========================================================= */
          <div
            style={{
              position: 'relative',
              width: '100%',
              background: 'linear-gradient(160deg, #F6FAF8 0%, #EDF5F1 100%)',
              border: '1px solid rgba(10, 92, 54, 0.12)',
              borderRadius: '20px',
              overflow: 'hidden',
              boxShadow: 'inset 0 2px 6px rgba(0,0,0,0.02)',
              marginTop: '0.5rem',
            }}
          >
            {/* Top Info Strip: Prompt to click for drilldown */}
            <div
              style={{
                position: 'absolute',
                top: '12px',
                left: '14px',
                zIndex: 10,
                background: 'rgba(255, 255, 255, 0.94)',
                backdropFilter: 'blur(8px)',
                border: '1px solid rgba(10, 92, 54, 0.2)',
                borderRadius: '10px',
                padding: '0.35rem 0.75rem',
                fontSize: '0.75rem',
                fontWeight: 700,
                color: '#0A5C36',
                display: 'flex',
                alignItems: 'center',
                gap: '6px',
                boxShadow: '0 2px 8px rgba(10, 92, 54, 0.08)',
              }}
            >
              <Compass size={14} color="#0A5C36" />
              <span>Klik kecamatan mana saja untuk melihat peta detail &amp; rincian kelurahan</span>
            </div>

            {/* Floating Zoom & Pan Control Pill */}
            <div
              className="no-print"
              style={{
                position: 'absolute',
                bottom: '14px',
                left: '14px',
                zIndex: 12,
                display: 'flex',
                alignItems: 'center',
                gap: '4px',
                background: 'rgba(255, 255, 255, 0.94)',
                backdropFilter: 'blur(8px)',
                border: '1px solid var(--mint-border)',
                borderRadius: '12px',
                padding: '4px',
                boxShadow: '0 4px 12px rgba(15, 23, 42, 0.08)',
              }}
            >
              <button
                type="button"
                aria-label="Perbesar peta"
                onClick={handleZoomIn}
                style={{
                  width: '28px',
                  height: '28px',
                  border: 'none',
                  borderRadius: '8px',
                  background: '#F8FAF9',
                  color: '#0A5C36',
                  cursor: 'pointer',
                  display: 'flex',
                  alignItems: 'center',
                  justifyContent: 'center',
                }}
              >
                <ZoomIn size={15} />
              </button>
              <span
                className="num-mono"
                style={{ fontSize: '0.7rem', fontWeight: 700, color: '#334155', padding: '0 4px' }}
              >
                {Math.round(mapZoom * 100)}%
              </span>
              <button
                type="button"
                aria-label="Perkecil peta"
                onClick={handleZoomOut}
                disabled={mapZoom <= 1}
                style={{
                  width: '28px',
                  height: '28px',
                  border: 'none',
                  borderRadius: '8px',
                  background: '#F8FAF9',
                  color: mapZoom <= 1 ? '#CBD5E1' : '#0A5C36',
                  cursor: mapZoom <= 1 ? 'not-allowed' : 'pointer',
                  display: 'flex',
                  alignItems: 'center',
                  justifyContent: 'center',
                }}
              >
                <ZoomOut size={15} />
              </button>
              <button
                type="button"
                aria-label="Reset zoom peta"
                onClick={handleResetView}
                style={{
                  border: 'none',
                  borderRadius: '8px',
                  background: '#E8F5EE',
                  color: '#0A5C36',
                  cursor: 'pointer',
                  fontSize: '0.7rem',
                  fontWeight: 700,
                  padding: '0.25rem 0.5rem',
                  display: 'inline-flex',
                  alignItems: 'center',
                  gap: '3px',
                }}
              >
                <RotateCcw size={12} />
                <span>Reset</span>
              </button>
            </div>

            <svg
              viewBox="0 0 1000 580"
              onPointerDown={handleMapPointerDown}
              onPointerMove={handleMapPointerMove}
              onPointerUp={handleMapPointerUp}
              onPointerLeave={handleMapPointerUp}
              style={{
                width: '100%',
                height: 'auto',
                display: 'block',
                maxHeight: '610px',
                cursor: mapZoom > 1 ? 'grab' : 'default',
                touchAction: mapZoom > 1 ? 'none' : 'auto',
              }}
            >
              <defs>
                <linearGradient id="lautJawaGrad" x1="0" y1="0" x2="0" y2="1">
                  <stop offset="0%" stopColor="#DBEAFE" stopOpacity="0.88" />
                  <stop offset="100%" stopColor="#EFF6FF" stopOpacity="0.18" />
                </linearGradient>

                <filter id="polyShadow" x="-8%" y="-8%" width="116%" height="116%">
                  <feDropShadow dx="0" dy="2" stdDeviation="2.5" floodColor="#0F172A" floodOpacity="0.08" />
                </filter>
                <filter id="polyActiveGlow" x="-15%" y="-15%" width="130%" height="130%">
                  <feDropShadow dx="0" dy="4" stdDeviation="6" floodColor="#0A5C36" floodOpacity="0.32" />
                </filter>

                <pattern id="cartoGrid" x="0" y="0" width="28" height="28" patternUnits="userSpaceOnUse">
                  <circle cx="2" cy="2" r="1" fill="#94A3B8" opacity="0.28" />
                </pattern>
              </defs>

              <g transform={`translate(${500 + mapPan.x}, ${290 + mapPan.y}) scale(${mapZoom}) translate(-500, -290)`}>
                {/* Cartographic backdrop */}
                <rect width="1000" height="580" fill="url(#cartoGrid)" />

                {/* Soft Northern Coastline Band (Laut Jawa) with natural organic curves */}
                <path
                  d="M 0,0 L 1000,0 L 1000,82 C 920,78 840,68 760,65 C 680,62 580,55 490,52 C 400,48 310,65 210,80 C 130,92 60,110 0,115 Z"
                  fill="url(#lautJawaGrad)"
                />
                <path
                  d="M 0,115 C 60,110 130,92 210,80 C 310,65 400,48 490,52 C 580,55 680,62 760,65 C 840,68 920,78 1000,82"
                  fill="none"
                  stroke="#93C5FD"
                  strokeWidth="2"
                  opacity="0.8"
                />
                <path
                  d="M 20,95 C 120,78 260,58 390,44 C 520,38 660,50 820,58 C 910,64 970,68 1000,70"
                  fill="none"
                  stroke="#BFDBFE"
                  strokeWidth="1.2"
                  strokeDasharray="6 6"
                  opacity="0.6"
                />
                <text x="350" y="32" textAnchor="middle" fill="#0369A1" fontSize="11.5" fontWeight="800" letterSpacing="0.08em" opacity="0.85">
                  ~ Laut Jawa · Pesisir Pantura Tangerang ~
                </text>

                {/* Ambient neighboring province/city geographic labels outside polygons */}
                <text x="34" y="295" textAnchor="middle" fill="#94A3B8" fontSize="10.5" fontWeight="600" transform="rotate(-90 34 295)">
                  ← Kab. Serang &amp; Lebak
                </text>
                <text x="955" y="295" textAnchor="middle" fill="#94A3B8" fontSize="10.5" fontWeight="600" transform="rotate(90 955 295)">
                  DKI Jakarta Timur / Barat →
                </text>
                <text x="640" y="562" textAnchor="middle" fill="#94A3B8" fontSize="10.5" fontWeight="600">
                  ↓ Kab. Bogor &amp; Kota Depok
                </text>

                {/* Corner sector tags outside polygons */}
                <g transform="translate(82, 495)">
                  <rect x="0" y="0" width="142" height="24" rx="7" fill="rgba(255,255,255,0.88)" stroke="rgba(10,92,54,0.2)" />
                  <text x="71" y="15.5" textAnchor="middle" fill="#0A5C36" fontSize="10" fontWeight="700">
                    Kab. Tangerang (29 Kec)
                  </text>
                </g>
                <g transform="translate(740, 86)">
                  <rect x="0" y="0" width="144" height="24" rx="7" fill="rgba(255,255,255,0.88)" stroke="rgba(10,92,54,0.2)" />
                  <text x="72" y="15.5" textAnchor="middle" fill="#0A5C36" fontSize="10" fontWeight="700">
                    Kota Tangerang (13 Kec)
                  </text>
                </g>
                <g transform="translate(82, 526)">
                  <rect x="0" y="0" width="142" height="24" rx="7" fill="rgba(255,255,255,0.88)" stroke="rgba(16,185,129,0.25)" />
                  <text x="71" y="15.5" textAnchor="middle" fill="#0F766E" fontSize="10" fontWeight="700">
                    Tangsel (7 Kec) · Selatan
                  </text>
                </g>

                {/* Landmark: Bandara Internasional Soekarno-Hatta (CGK) */}
                <g transform="translate(615, 88)" pointerEvents="none" opacity="0.88">
                  <rect x="-44" y="-13" width="88" height="26" rx="8" fill="rgba(255,255,255,0.92)" stroke="rgba(10,92,54,0.3)" strokeWidth="1" />
                  <path d="M -32,-3 L -12,-3 M -32,3 L -12,3" stroke="#475569" strokeWidth="2.5" strokeDasharray="3 3" />
                  <text x="14" y="4" textAnchor="middle" fill="#0A5C36" fontSize="8" fontWeight="800">CGK</text>
                  <text x="0" y="21" textAnchor="middle" fill="#475569" fontSize="6.5" fontWeight="700">Bandara Soekarno-Hatta</text>
                </g>

                {/* Landmark: Situ Cipondoh (Danau Cipondoh) */}
                <g transform="translate(735, 226)" pointerEvents="none" opacity="0.85">
                  <ellipse cx="0" cy="0" rx="14" ry="7" fill="#60A5FA" opacity="0.35" />
                  <ellipse cx="0" cy="0" rx="10" ry="5" fill="#3B82F6" opacity="0.4" />
                  <text x="0" y="15" textAnchor="middle" fill="#1E40AF" fontSize="6.5" fontWeight="700">Danau Cipondoh</text>
                </g>

                {/* Arteri Transportasi: Jalan Tol Jakarta - Merak */}
                <g pointerEvents="none" opacity="0.6">
                  <path
                    d="M 60,285 Q 160,270 300,265 T 520,255 T 720,258 T 940,262"
                    fill="none"
                    stroke="#F59E0B"
                    strokeWidth="3.2"
                    strokeDasharray="6 4"
                  />
                  <text x="480" y="246" textAnchor="middle" fill="#B45309" fontSize="7.5" fontWeight="800" letterSpacing="0.05em">
                    ═ Jalan Tol Jakarta - Merak (KM 26 - 38) ═
                  </text>
                </g>

                {/* Stylized Sungai Cisadane flowing South-to-North */}
                <path
                  d="M 598,530 C 578,470 558,410 560,340 C 558,270 554,210 500,150 C 460,115 445,85 442,58"
                  fill="none"
                  stroke="#60A5FA"
                  strokeWidth="4.5"
                  strokeLinecap="round"
                  opacity="0.45"
                  pointerEvents="none"
                />
                <path
                  d="M 598,530 C 578,470 558,410 560,340 C 558,270 554,210 500,150 C 460,115 445,85 442,58"
                  fill="none"
                  stroke="#93C5FD"
                  strokeWidth="1.5"
                  strokeDasharray="4 4"
                  opacity="0.7"
                  pointerEvents="none"
                />

                {/* Subtle Compass Rose in Bottom Right */}
                <g transform="translate(948, 540)" opacity="0.72">
                  <circle cx="0" cy="0" r="18" fill="#FFFFFF" stroke="rgba(10,92,54,0.22)" strokeWidth="1.2" />
                  <path d="M 0,-12 L 3.8,-2 L -3.8,-2 Z" fill="#0A5C36" />
                  <path d="M 0,12 L 3.8,2 L -3.8,2 Z" fill="#CBD5E1" />
                  <text x="0" y="-14" textAnchor="middle" fill="#0A5C36" fontSize="7.5" fontWeight="800">U</text>
                </g>

                {/* Interlocking Geographic Kecamatan Polygons with rounded corners */}
                <g filter="url(#polyShadow)">
                  {KECAMATAN_NODES.map((node) => {
                    const isSelected = activeKecamatan?.id === node.id;
                    const isHovered = hoveredKecamatan?.id === node.id;
                    const matchesCity = selectedCity === 'ALL' || node.cityName === selectedCity;
                    const matchesZone = selectedZone === 'ALL' || node.zone === selectedZone;
                    const isDimmed = !matchesCity || !matchesZone;

                    const st = getPolygonStyle(node.zone);
                    const metricVal = formatMetricVal(node);
                    const valFontSize = node.compactLabel ? '14.5' : '17';
                    const nameFontSize = node.compactLabel ? '9.3' : '10.4';

                    return (
                      <g
                        key={node.id}
                        onClick={() => handleKecamatanClick(node)}
                        onMouseEnter={() => setHoveredKecamatan(node)}
                        onMouseLeave={() => setHoveredKecamatan(null)}
                        style={{
                          cursor: 'pointer',
                          opacity: isDimmed ? 0.25 : 1,
                          transition: 'opacity 0.2s ease, transform 0.2s ease',
                        }}
                      >
                        <path
                          d={node.path}
                          fill={
                            isSelected
                              ? st.activeFill
                              : isHovered
                              ? st.hoverFill
                              : st.fill
                          }
                          stroke={isSelected ? '#042F1C' : '#FFFFFF'}
                          strokeWidth={isSelected ? '2.8' : '1.8'}
                          strokeLinejoin="round"
                          filter={isSelected ? 'url(#polyActiveGlow)' : undefined}
                          style={{ transition: 'fill 0.18s ease, stroke 0.18s ease' }}
                        />

                        {/* Priority Beacon Dot */}
                        {node.isPriorityBeacon && !isDimmed && (
                          <g pointerEvents="none">
                            <circle
                              cx={node.cx + 30}
                              cy={node.cy - 14}
                              r="6"
                              fill="none"
                              stroke={isSelected ? '#A7F3D0' : '#059669'}
                              strokeWidth="1.5"
                              opacity="0.55"
                            >
                              <animate attributeName="r" values="4;11;4" dur="3s" repeatCount="indefinite" />
                              <animate attributeName="opacity" values="0.75;0;0.75" dur="3s" repeatCount="indefinite" />
                            </circle>
                            <circle
                              cx={node.cx + 30}
                              cy={node.cy - 14}
                              r="3"
                              fill={isSelected ? '#A7F3D0' : '#059669'}
                            />
                          </g>
                        )}

                        {/* Prominent Centered Metric Number */}
                        <text
                          x={node.cx}
                          y={node.cy - 1}
                          textAnchor="middle"
                          fill={isSelected ? '#FFFFFF' : st.text}
                          fontSize={valFontSize}
                          fontWeight="800"
                          fontFamily="var(--mint-font-mono), monospace"
                          letterSpacing="-0.02em"
                          pointerEvents="none"
                        >
                          {metricVal}
                        </text>

                        {/* Kecamatan Name directly below centered number */}
                        <text
                          x={node.cx}
                          y={node.cy + 15}
                          textAnchor="middle"
                          fill={isSelected ? '#ECFDF5' : '#334155'}
                          fontSize={nameFontSize}
                          fontWeight="700"
                          fontFamily="inherit"
                          pointerEvents="none"
                        >
                          {node.name}
                        </text>
                      </g>
                    );
                  })}
                </g>

                {/* Subtle Regional Dashed Dividers between the 3 Kota/Kabupaten */}
                <path
                  d="M 445,58 L 440,138 L 432,218 L 325,232 L 330,310 L 448,302 L 452,375 L 468,375"
                  fill="none"
                  stroke="#0A5C36"
                  strokeWidth="1.6"
                  strokeDasharray="5 4"
                  opacity="0.42"
                  pointerEvents="none"
                />
                <path
                  d="M 468,375 L 590,370 L 796,368 L 905,365"
                  fill="none"
                  stroke="#0F766E"
                  strokeWidth="1.6"
                  strokeDasharray="5 4"
                  opacity="0.45"
                  pointerEvents="none"
                />
              </g>
            </svg>

            {/* Interactive Floating Hover Info Card / Tooltip */}
            {hoveredKecamatan && (
              <div
                style={{
                  position: 'absolute',
                  bottom: '16px',
                  left: '20px',
                  background: 'rgba(255, 255, 255, 0.96)',
                  backdropFilter: 'blur(8px)',
                  border: '1px solid var(--mint-border)',
                  borderRadius: '14px',
                  padding: '0.75rem 1.15rem',
                  boxShadow: '0 8px 20px rgba(0, 0, 0, 0.1)',
                  display: 'flex',
                  alignItems: 'center',
                  gap: '1.25rem',
                  animation: 'mintFadeInUp 0.15s ease both',
                  pointerEvents: 'none',
                  zIndex: 10,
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
                        background: getPolygonStyle(hoveredKecamatan.zone).pillBg,
                        color: getPolygonStyle(hoveredKecamatan.zone).text,
                        fontWeight: 700,
                      }}
                    >
                      {hoveredKecamatan.zone === 'HIJAU_SERANG' ? 'Zona Hijau' : hoveredKecamatan.zone === 'KUNING_INFILTRASI' ? 'Zona Kuning' : 'Zona Merah'}
                    </span>
                  </div>
                  <div style={{ fontSize: '0.75rem', color: '#64748B', marginTop: '2px' }}>
                    {hoveredKecamatan.cityName} · <strong>Klik untuk rincian kelurahan &amp; TPS</strong>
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
                    <div style={{ fontSize: '0.675rem', color: '#64748B' }}>Peluang</div>
                    <div style={{ fontWeight: 700, color: '#056835', fontFamily: 'var(--mint-font-mono)', fontSize: '0.9rem' }}>
                      {(hoveredKecamatan.opportunityScore * 100).toFixed(0)}%
                    </div>
                  </div>
                </div>
              </div>
            )}
          </div>
        )}

        {/* Top 5 Prioritas Serang Quick-Jump Strip */}
        <div
          className="no-print"
          style={{
            marginTop: '0.85rem',
            display: 'flex',
            alignItems: 'center',
            gap: '0.55rem',
            flexWrap: 'wrap',
          }}
        >
          <span
            style={{
              display: 'inline-flex',
              alignItems: 'center',
              gap: '4px',
              fontSize: '0.75rem',
              fontWeight: 700,
              color: '#0A5C36',
              marginRight: '0.2rem',
            }}
          >
            <Flame size={14} color="#0A5C36" />
            <span>Top 5 Prioritas Serang:</span>
          </span>

          {topPriorityKelurahans.map((kel) => {
            const isActive = selectedKelurahan?.id === kel.id;
            return (
              <button
                key={kel.id}
                type="button"
                onClick={() => handleQuickJumpPriority(kel)}
                style={{
                  border: isActive ? '1.5px solid #0A5C36' : '1px solid var(--mint-border)',
                  background: isActive ? '#E8F5EE' : '#F8FAF9',
                  color: isActive ? '#064E3B' : '#334155',
                  borderRadius: '9999px',
                  padding: '0.32rem 0.75rem',
                  fontSize: '0.75rem',
                  fontWeight: 600,
                  cursor: 'pointer',
                  display: 'inline-flex',
                  alignItems: 'center',
                  gap: '0.4rem',
                }}
              >
                <span>{kel.kelurahanName}</span>
                <span className="num-mono bold" style={{ color: '#0A5C36' }}>
                  {Math.round(kel.opportunityScore * 100)}%
                </span>
              </button>
            );
          })}
        </div>

        {/* Kelurahan Drilldown Strip when viewing Macro with selected Kecamatan */}
        {!drilldownView && activeKecamatan && activeKecamatanKelurahans.length > 0 && (
          <div
            style={{
              marginTop: '0.85rem',
              padding: '1.1rem 1.25rem',
              background: '#F8FAF9',
              border: '1px solid var(--mint-border)',
              borderRadius: '16px',
              animation: 'mintFadeInUp 0.25s ease both',
            }}
          >
            <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginBottom: '0.75rem', flexWrap: 'wrap', gap: '0.5rem' }}>
              <div style={{ display: 'flex', alignItems: 'center', gap: '0.5rem' }}>
                <Compass size={16} color="#0A5C36" />
                <span style={{ fontWeight: 800, fontSize: '0.925rem', color: '#0F172A' }}>
                  Rincian Kelurahan · Kecamatan {activeKecamatan.name} ({activeKecamatan.cityName})
                </span>
              </div>
              <span style={{ fontSize: '0.75rem', color: '#64748B' }}>
                Klik kartu kelurahan untuk membuka Brief Komando Lapangan
              </span>
            </div>

            <div style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fit, minmax(220px, 1fr))', gap: '0.85rem' }}>
              {activeKecamatanKelurahans.map((kel) => (
                <div
                  key={kel.id}
                  onClick={() => setSelectedKelurahan(kel)}
                  style={{
                    background: selectedKelurahan?.id === kel.id ? '#ECFDF5' : '#FFFFFF',
                    border: selectedKelurahan?.id === kel.id ? '1.5px solid #0A5C36' : '1px solid var(--mint-border)',
                    borderRadius: '14px',
                    padding: '0.9rem 1rem',
                    cursor: 'pointer',
                    display: 'flex',
                    flexDirection: 'column',
                    alignItems: 'center',
                    textAlign: 'center',
                    gap: '0.25rem',
                    transition: 'all 0.15s ease',
                  }}
                >
                  <span style={{ fontSize: '0.725rem', color: '#64748B', fontWeight: 600 }}>Target Kuota Kelurahan</span>
                  <div style={{ fontSize: '1.35rem', fontWeight: 800, color: '#0A5C36', fontFamily: 'var(--mint-font-mono)' }}>
                    {kel.quotaTarget.toLocaleString('id-ID')}
                  </div>
                  <div style={{ fontSize: '0.9rem', fontWeight: 800, color: '#0F172A' }}>{kel.kelurahanName}</div>
                  <div style={{ fontSize: '0.75rem', color: '#475569', display: 'flex', gap: '0.6rem', marginTop: '0.2rem' }}>
                    <span>{kel.tpsCount} TPS</span>
                    <span>·</span>
                    <span>Peluang {(kel.opportunityScore * 100).toFixed(0)}%</span>
                    <span>·</span>
                    <span style={{ display: 'inline-flex', alignItems: 'center', gap: '3px', color: '#0A5C36', fontWeight: 600 }}>
                      <Store size={12} /> {kel.warungCount}
                    </span>
                  </div>
                </div>
              ))}
            </div>
          </div>
        )}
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
                  type="button"
                  onClick={() => setActiveKecamatan(null)}
                  style={{ border: 'none', background: 'transparent', cursor: 'pointer', color: '#0A5C36', fontWeight: 800 }}
                >
                  
                </button>
              </span>
            )}
          </div>

          <span style={{ fontSize: '0.825rem', color: '#64748B' }}>
            Menampilkan <strong>{filteredTerritories.length}</strong> Kelurahan Prioritas Terpetakan
          </span>
        </div>

        {/* Territory Matrix Table (Tanpa Capslock) */}
        <div className="mint-table-scroll">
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
            {filteredTerritories.length === 0 ? (
              <tr>
                <td colSpan={8} style={{ textAlign: 'center', padding: '2.25rem', color: '#64748B' }}>
                  Tidak ada kelurahan yang sesuai dengan filter wilayah/zona saat ini.{' '}
                  <button
                    type="button"
                    onClick={resetAllFilters}
                    style={{
                      marginLeft: '0.5rem',
                      border: 'none',
                      background: '#E8F5EE',
                      color: '#0A5C36',
                      fontWeight: 700,
                      padding: '0.35rem 0.85rem',
                      borderRadius: '8px',
                      cursor: 'pointer',
                    }}
                  >
                    Reset Semua Filter
                  </button>
                </td>
              </tr>
            ) : (
              filteredTerritories.slice((currentPage - 1) * pageSize, currentPage * pageSize).map((t) => (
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
              ))
            )}
          </tbody>
        </table>
        </div>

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
            <div style={{ display: 'flex', alignItems: 'center', gap: '0.6rem', flexWrap: 'wrap' }}>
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
              type="button"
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
              Tutup Rincian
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
                type="button"
                className="mint-btn-primary"
                onClick={async () => {
                  const res = await greenService.insertOperationLog({
                    actionType: 'KORLAP_ASSIGNMENT',
                    operatorGroup: 'KADER_FATAYAT',
                    voterSentiment: 'POSITIF_LOYAL',
                    notes: `Penugasan korlap pengawalan TPS Kelurahan ${selectedKelurahan.kelurahanName} (${selectedKelurahan.kecamatanName}, ${selectedKelurahan.cityName}) · Target ${selectedKelurahan.quotaTarget.toLocaleString('id-ID')} suara.`,
                  });
                  showToast(
                    res.persisted
                      ? `Penugasan Korlap Kelurahan ${selectedKelurahan.kelurahanName} disimpan ke Supabase PostgreSQL.`
                      : `Instruksi pengawalan TPS dikirim ke Korlap Kelurahan ${selectedKelurahan.kelurahanName}.`,
                    'success',
                    'Penugasan Korlap Aktif'
                  );
                }}
                style={{ fontSize: '0.8rem', padding: '0.45rem 1rem' }}
              >
                Tugaskan Korlap Wilayah →
              </button>
            </div>
          </div>
        </div>
      )}
    </div>
  );
};
