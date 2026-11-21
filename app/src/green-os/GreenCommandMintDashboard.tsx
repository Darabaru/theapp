import React, { lazy, Suspense, useEffect, useMemo, useRef, useState } from 'react';
import { useLocation, useNavigate } from 'react-router-dom';
import type { Session } from '@supabase/supabase-js';
import { Pagination } from './Pagination';
import { GreenToastProvider, useGreenToast } from './GreenToastContext';
import { GreenAuthGate } from './GreenAuthGate';
import { client } from '../supabaseClient';
import { greenService } from './greenService';
import type { GreenElectoralTimeline } from './types';
import ranoHeroImg from '../assets/rano-alfath-tangerang-hero.jpg';
import logoPkb from '../assets/logo-pkb.png';
import {
  Sparkles,
  LayoutDashboard,
  MapPin,
  TrendingUp,
  Users,
  Store,
  ShieldAlert,
  Network,
  BarChart3,
  HelpCircle,
  Settings,
  LogOut,
  Search,
  Bell,
  Calendar,
  Download,
  Plus,
  Send,
  MoreVertical,
  ChevronDown,
  ArrowUpRight,
  TrendingDown,
  Filter,
  CheckCircle2,
  HeartHandshake,
  ShoppingBag,
  Target,
  X,
  Check,
  Radio,
  Compass,
  ExternalLink,
  Menu,
  Printer,
  ClipboardCheck,
  Shield,
  Smartphone
} from 'lucide-react';
import './green-command-mint.css';
import { GreenMobileApp, type MobileModuleId } from './GreenMobileApp';

const SainteLagueSimulatorView = lazy(() =>
  import('./SainteLagueSimulatorView').then((m) => ({ default: m.SainteLagueSimulatorView }))
);
const DapilTpsView = lazy(() =>
  import('./DapilTpsView').then((m) => ({ default: m.DapilTpsView }))
);
const VoterDatabaseView = lazy(() =>
  import('./VoterDatabaseView').then((m) => ({ default: m.VoterDatabaseView }))
);
const WarungMitraView = lazy(() =>
  import('./WarungMitraView').then((m) => ({ default: m.WarungMitraView }))
);
const RivalIntelligenceView = lazy(() =>
  import('./RivalIntelligenceView').then((m) => ({ default: m.RivalIntelligenceView }))
);
const RelationshipGraphView = lazy(() =>
  import('./RelationshipGraphView').then((m) => ({ default: m.RelationshipGraphView }))
);
const AnalyticsEngineView = lazy(() =>
  import('./AnalyticsEngineView').then((m) => ({ default: m.AnalyticsEngineView }))
);
const SopHelpView = lazy(() =>
  import('./SopHelpView').then((m) => ({ default: m.SopHelpView }))
);
const CommandSettingsView = lazy(() =>
  import('./CommandSettingsView').then((m) => ({ default: m.CommandSettingsView }))
);
const KawalTpsView = lazy(() =>
  import('./KawalTpsView').then((m) => ({ default: m.KawalTpsView }))
);

type GreenRoleCode = 'KOMANDAN_UTAMA' | 'KORLAP_KECAMATAN' | 'KASIR_WARUNG' | 'SAKSI_TPS';

const ROLE_LABELS: Record<GreenRoleCode, string> = {
  KOMANDAN_UTAMA: 'Komandan Utama',
  KORLAP_KECAMATAN: 'Korlap Kecamatan',
  KASIR_WARUNG: 'Kasir Warung Mitra',
  SAKSI_TPS: 'Saksi Resmi TPS',
};

const ROLE_ALLOWED_TABS: Record<GreenRoleCode, string[]> = {
  KOMANDAN_UTAMA: ['overview', 'dapil', 'sainte', 'voter', 'warung', 'rival', 'relasi', 'analytics', 'kawal', 'help', 'settings'],
  KORLAP_KECAMATAN: ['overview', 'dapil', 'voter', 'warung', 'kawal', 'help', 'settings'],
  KASIR_WARUNG: ['warung', 'help', 'settings'],
  SAKSI_TPS: ['kawal', 'help', 'settings'],
};

interface ActivityLogItem {
  id: string;
  title: string;
  date: string;
  time: string;
  impact: string;
  impactTone: 'plus' | 'minus';
  channel: string;
  categoryGroup: 'Posyandu' | 'Warung Mitra' | 'Kultural NU' | 'Canvassing';
  iconKind: 'heart' | 'bag' | 'users' | 'target';
  details: string;
}

interface AiMessage {
  id: string;
  sender: 'ai' | 'user';
  text: string;
  actionTab?: string;
  actionLabel?: string;
}

type RegionFilter = 'ALL' | 'Kabupaten Tangerang' | 'Kota Tangerang' | 'Kota Tangerang Selatan';
type PeriodOption = 'November 2026' | 'Oktober 2026' | 'September 2026' | 'Proyeksi Q1 2027';

const INITIAL_ACTIVITY_LOGS: ActivityLogItem[] = [
  {
    id: 'LOG-001',
    title: 'Verifikasi Posyandu & Timbang',
    date: '19 November 2026',
    time: '08:15 WIB',
    impact: '+12 NIK KK Terkunci',
    impactTone: 'plus',
    channel: 'Kader Meja Posyandu Bojong Nangka',
    categoryGroup: 'Posyandu',
    iconKind: 'heart',
    details:
      'Kader posyandu berhasil mendata 12 KK ibu hamil & balita penerima program gizi DaraBaru. Komitmen suara sah terkunci sebesar 34 potensi pemilih.',
  },
  {
    id: 'LOG-002',
    title: 'Tebus Sembako Warung Mitra',
    date: '19 November 2026',
    time: '09:40 WIB',
    impact: '24 Paket Beras',
    impactTone: 'minus',
    channel: 'Warung Berkah DaraBaru (Cipondoh)',
    categoryGroup: 'Warung Mitra',
    iconKind: 'bag',
    details:
      'Penebusan voucher sembako digital lancar menggunakan QR scanner. Rasio resiprositas warga terhadap Moh. Rano Alfath mencapai 91%.',
  },
  {
    id: 'LOG-003',
    title: 'Silaturahmi Majelis Taklim NU',
    date: '18 November 2026',
    time: '14:20 WIB',
    impact: '+35 NIK Simpul',
    impactTone: 'plus',
    channel: 'Kultural NU & Muslimat (Pondok Aren)',
    categoryGroup: 'Kultural NU',
    iconKind: 'users',
    details:
      'Pertemuan pengajian mingguan dihadiri 45 ibu-ibu fatayat & muslimat. Mengukuhkan posko relawan berbasis masjid di RT 03/RW 04.',
  },
  {
    id: 'LOG-004',
    title: 'Canvassing Door-to-Door',
    date: '18 November 2026',
    time: '16:45 WIB',
    impact: '+18 NIK Terpetakan',
    impactTone: 'plus',
    channel: 'Korlap Bojong Nangka',
    categoryGroup: 'Canvassing',
    iconKind: 'target',
    details:
      'Kunjungan langsung ke rumah-rumah warga buruh pabrik. Pembagian stiker hotline perlindungan tenaga kerja Komisi III DPR RI.',
  },
  {
    id: 'LOG-005',
    title: 'Distribusi Beras Pasar Kemis',
    date: '17 November 2026',
    time: '11:10 WIB',
    impact: '40 Paket Beras',
    impactTone: 'minus',
    channel: 'Warung Amanah Kuta Bumi',
    categoryGroup: 'Warung Mitra',
    iconKind: 'bag',
    details:
      'Dropping stok tambahan 200 Kg beras ke Warung Amanah Kuta Bumi dengan penyelesaian reimbursmen H+1 terverifikasi.',
  },
  {
    id: 'LOG-006',
    title: 'Konsolidasi Pemuda KNPI Pinang',
    date: '17 November 2026',
    time: '19:30 WIB',
    impact: '+28 Simpul Muda',
    impactTone: 'plus',
    channel: 'Kultural NU & Pemuda',
    categoryGroup: 'Kultural NU',
    iconKind: 'users',
    details:
      'Koordinasi lintas karang taruna dan pengurus KNPI Kecamatan Pinang untuk mengawal kantong suara pemilih pemula.',
  },
  {
    id: 'LOG-007',
    title: 'Posyandu Balita Jurang Mangu',
    date: '16 November 2026',
    time: '09:05 WIB',
    impact: '+15 NIK KK Terkunci',
    impactTone: 'plus',
    channel: 'Kader Posyandu Mawar Tangsel',
    categoryGroup: 'Posyandu',
    iconKind: 'heart',
    details:
      'Penimbangan balita dan pemberian paket nutrisi keluarga dengan pendataan KK terenkripsi UU PDP.',
  },
  {
    id: 'LOG-008',
    title: 'Sapa Warga Cikupa Industri',
    date: '16 November 2026',
    time: '15:50 WIB',
    impact: '+22 NIK Terpetakan',
    impactTone: 'plus',
    channel: 'Korlap Cikupa & Balaraja',
    categoryGroup: 'Canvassing',
    iconKind: 'target',
    details:
      'Pendataan keluarga pekerja di perbatasan Cikupa-Pasar Kemis serta pembentukan 4 posko pengawalan TPS.',
  },
];

const REGION_METRICS: Record<
  RegionFilter,
  {
    shortLabel: string;
    lockedVotes: number;
    verifiedVotes: number;
    growthPct: string;
    cpvText: string;
    cpvDelta: string;
    subTpsLocked: number;
    subTpsTotal: number;
    targetTotal: number;
  }
> = {
  ALL: {
    shortLabel: 'Dapil Banten III (Semua Wilayah)',
    lockedVotes: 312450,
    verifiedVotes: 241890,
    growthPct: '10.5%',
    cpvText: 'Rp 52.400',
    cpvDelta: '8.35%',
    subTpsLocked: 11856,
    subTpsTotal: 18240,
    targetTotal: 540000,
  },
  'Kabupaten Tangerang': {
    shortLabel: 'Kabupaten Tangerang (29 Kec)',
    lockedVotes: 138250,
    verifiedVotes: 110420,
    growthPct: '11.8%',
    cpvText: 'Rp 48.900',
    cpvDelta: '9.40%',
    subTpsLocked: 5840,
    subTpsTotal: 9016,
    targetTotal: 240000,
  },
  'Kota Tangerang': {
    shortLabel: 'Kota Tangerang (13 Kec)',
    lockedVotes: 124500,
    verifiedVotes: 94180,
    growthPct: '9.6%',
    cpvText: 'Rp 53.100',
    cpvDelta: '7.15%',
    subTpsLocked: 3560,
    subTpsTotal: 5174,
    targetTotal: 210000,
  },
  'Kota Tangerang Selatan': {
    shortLabel: 'Kota Tangsel (7 Kec)',
    lockedVotes: 49700,
    verifiedVotes: 37290,
    growthPct: '8.4%',
    cpvText: 'Rp 56.800',
    cpvDelta: '6.20%',
    subTpsLocked: 2456,
    subTpsTotal: 4050,
    targetTotal: 90000,
  },
};

const PERIOD_MODIFIER: Record<PeriodOption, { voteDelta: number; verifiedDelta: number; cpvLabel?: string }> = {
  'November 2026': { voteDelta: 0, verifiedDelta: 0 },
  'Oktober 2026': { voteDelta: -18400, verifiedDelta: -12900, cpvLabel: 'Rp 54.100' },
  'September 2026': { voteDelta: -36200, verifiedDelta: -25100, cpvLabel: 'Rp 56.300' },
  'Proyeksi Q1 2027': { voteDelta: 52550, verifiedDelta: 41200, cpvLabel: 'Rp 49.800' },
};

const CHART_SERIES: Record<
  'weekly' | 'monthly' | 'yearly',
  { label: string; suaraPkb: number; ambangRival: number; x: number }[]
> = {
  weekly: [
    { label: 'Sen', suaraPkb: 298000, ambangRival: 180000, x: 50 },
    { label: 'Sel', suaraPkb: 301200, ambangRival: 181500, x: 130 },
    { label: 'Rab', suaraPkb: 304800, ambangRival: 179000, x: 210 },
    { label: 'Kam', suaraPkb: 307500, ambangRival: 178500, x: 290 },
    { label: 'Jum', suaraPkb: 309900, ambangRival: 179800, x: 370 },
    { label: 'Sab', suaraPkb: 311200, ambangRival: 178400, x: 450 },
    { label: 'Min', suaraPkb: 312450, ambangRival: 178334, x: 530 },
  ],
  monthly: [
    { label: 'Jan', suaraPkb: 242000, ambangRival: 185000, x: 50 },
    { label: 'Feb', suaraPkb: 278000, ambangRival: 198000, x: 130 },
    { label: 'Mar', suaraPkb: 312450, ambangRival: 178334, x: 210 },
    { label: 'Apr', suaraPkb: 365000, ambangRival: 192000, x: 290 },
    { label: 'Mei', suaraPkb: 410000, ambangRival: 188000, x: 370 },
    { label: 'Jun', suaraPkb: 468000, ambangRival: 195000, x: 450 },
    { label: 'Jul', suaraPkb: 512000, ambangRival: 191000, x: 530 },
  ],
  yearly: [
    { label: '2024', suaraPkb: 286556, ambangRival: 178334, x: 50 },
    { label: '2025', suaraPkb: 302000, ambangRival: 181000, x: 145 },
    { label: '2026', suaraPkb: 348000, ambangRival: 184000, x: 240 },
    { label: '2027', suaraPkb: 425000, ambangRival: 186000, x: 335 },
    { label: '2028', suaraPkb: 492000, ambangRival: 188000, x: 430 },
    { label: '2029', suaraPkb: 548000, ambangRival: 178334, x: 530 },
  ],
};

const COMMAND_ITEMS: { id: string; label: string; group: string; tab?: string; cityHint?: RegionFilter; action?: string }[] = [
  { id: 'cmd-ov', label: 'Overview · Ringkasan Komando', group: 'Halaman Utama', tab: 'overview' },
  { id: 'cmd-dp', label: 'Peta Wilayah & Sebaran TPS Banten III', group: 'Halaman Utama', tab: 'dapil' },
  { id: 'cmd-st', label: 'Kekuatan Suara (Simulator Sainte-Laguë)', group: 'Halaman Utama', tab: 'sainte' },
  { id: 'cmd-vt', label: 'Data Pemilih & Basis Keluarga KK', group: 'Halaman Utama', tab: 'voter' },
  { id: 'cmd-wr', label: 'Jaringan Warung Mitra & Stok Sembako', group: 'Halaman Utama', tab: 'warung' },
  { id: 'cmd-rv', label: 'Pemetaan Lawan & Radar Manuver', group: 'Halaman Utama', tab: 'rival' },
  { id: 'cmd-rl', label: 'Jejaring Tokoh & Simpul KNPI/NU', group: 'Halaman Utama', tab: 'relasi' },
  { id: 'cmd-an', label: 'Analisis Elektoral & Optimasi CPV', group: 'Halaman Utama', tab: 'analytics' },
  { id: 'cmd-kw', label: 'Kawal Suara TPS, Saksi & Audit C1', group: 'Halaman Utama', tab: 'kawal' },
  { id: 'cmd-hp', label: 'Panduan Lapangan & Advokasi Hukum', group: 'Perangkat', tab: 'help' },
  { id: 'cmd-st2', label: 'Pengaturan Sistem Green OS', group: 'Perangkat', tab: 'settings' },
  { id: 'loc-kld', label: 'Kelapa Dua · Bojong Nangka (14.2k Target)', group: 'Wilayah Prioritas', tab: 'dapil', cityHint: 'Kabupaten Tangerang' },
  { id: 'loc-pkm', label: 'Pasar Kemis · Kuta Bumi (15.1k Target)', group: 'Wilayah Prioritas', tab: 'dapil', cityHint: 'Kabupaten Tangerang' },
  { id: 'loc-cpd', label: 'Cipondoh · Cipondoh Makmur (11.5k Target)', group: 'Wilayah Prioritas', tab: 'dapil', cityHint: 'Kota Tangerang' },
  { id: 'loc-pna', label: 'Pondok Aren · Jurang Mangu Timur (12.0k)', group: 'Wilayah Prioritas', tab: 'dapil', cityHint: 'Kota Tangerang Selatan' },
  { id: 'act-nik', label: 'Input Akuisisi NIK & KK Baru', group: 'Aksi Cepat', action: 'open-nik' },
  { id: 'act-ai', label: 'Tanya Green AI Assistant', group: 'Aksi Cepat', action: 'open-ai' },
  { id: 'act-csv', label: 'Export Ringkasan Komando (.CSV)', group: 'Aksi Cepat', action: 'export-csv' },
  { id: 'act-road', label: 'Lihat Roadmap Pemenangan 2026–2029', group: 'Aksi Cepat', action: 'open-roadmap' },
];

const INITIAL_NOTIFS = [
  {
    id: 'N-1',
    title: 'Manuver Sembako Marinus Gea (PDIP)',
    desc: 'Terdeteksi pembagian paket di Pasar Kemis & Cikupa. Direkomendasikan respon cepat.',
    time: '12 menit lalu',
    unread: true,
    tab: 'rival',
  },
  {
    id: 'N-2',
    title: 'Akuisisi Hari Ini Melampaui Target',
    desc: '+142 NIK KK terverifikasi dari Posyandu Bojong Nangka & Cipondoh.',
    time: '45 menit lalu',
    unread: true,
    tab: 'voter',
  },
  {
    id: 'N-3',
    title: 'Restock Warung Mitra Kuta Bumi',
    desc: 'Jadwal pengiriman 500 Kg beras dari Gudang Curug siap berangkat.',
    time: '2 jam lalu',
    unread: true,
    tab: 'warung',
  },
  {
    id: 'N-4',
    title: 'Simulasi Sainte-Laguë Diperbarui',
    desc: 'Defisit penguncian kursi ke-2 mengecil setelah konsolidasi simpul NU.',
    time: 'Kemarin',
    unread: false,
    tab: 'sainte',
  },
];

interface GreenCommandMintDashboardProps {
  session?: Session | null;
  authReady?: boolean;
}

const GreenCommandMintDashboardInner: React.FC<{ session?: Session | null }> = ({ session }) => {
  const location = useLocation();
  const navigate = useNavigate();
  const { showToast } = useGreenToast();

  // Active tab derived directly from current URL slash identity
  const currentPath = location.pathname.replace(/\/$/, '');
  const activeTab = (() => {
    if (currentPath.endsWith('/peta-wilayah') || currentPath.endsWith('/dapil')) return 'dapil';
    if (currentPath.endsWith('/kekuatan-suara') || currentPath.endsWith('/sainte-lague') || currentPath.endsWith('/sainte')) return 'sainte';
    if (currentPath.endsWith('/data-pemilih') || currentPath.endsWith('/database-kk') || currentPath.endsWith('/voter')) return 'voter';
    if (currentPath.endsWith('/jaringan-warung') || currentPath.endsWith('/warung-mitra') || currentPath.endsWith('/warung')) return 'warung';
    if (currentPath.endsWith('/pemetaan-lawan') || currentPath.endsWith('/analisis-rival') || currentPath.endsWith('/rival')) return 'rival';
    if (currentPath.endsWith('/jejaring-tokoh') || currentPath.endsWith('/relasi') || currentPath.endsWith('/komunitas') || currentPath.endsWith('/jaringan')) return 'relasi';
    if (currentPath.endsWith('/analisis-elektoral') || currentPath.endsWith('/analytics')) return 'analytics';
    if (currentPath.endsWith('/kawal-tps') || currentPath.endsWith('/tps')) return 'kawal';
    if (currentPath.endsWith('/panduan') || currentPath.endsWith('/bantuan') || currentPath.endsWith('/help')) return 'help';
    if (currentPath.endsWith('/pengaturan') || currentPath.endsWith('/settings')) return 'settings';
    return 'overview';
  })();

  // Sync dynamic browser tab title cleanly
  useEffect(() => {
    const titleMap: Record<string, string> = {
      overview: 'Overview',
      dapil: 'Peta Wilayah',
      sainte: 'Kekuatan Suara',
      voter: 'Data Pemilih',
      warung: 'Jaringan Warung',
      rival: 'Pemetaan Lawan',
      relasi: 'Jejaring Tokoh',
      analytics: 'Analisis Elektoral',
      kawal: 'Kawal Suara TPS',
      help: 'Panduan Lapangan',
      settings: 'Pengaturan',
    };
    const label = titleMap[activeTab] || 'Overview';
    document.title = `${label} · Green OS Banten III`;
  }, [activeTab]);

  const isMobilePath =
    currentPath.endsWith('/mobile') ||
    currentPath.endsWith('/app') ||
    currentPath.endsWith('/m');

  const [isMobileModeForced, setIsMobileModeForced] = useState<boolean>(() => isMobilePath);
  const [isWindowMobile, setIsWindowMobile] = useState<boolean>(() => {
    return typeof window !== 'undefined' ? window.innerWidth <= 860 : false;
  });

  useEffect(() => {
    const handleResize = () => {
      setIsWindowMobile(window.innerWidth <= 860);
    };
    window.addEventListener('resize', handleResize);
    return () => window.removeEventListener('resize', handleResize);
  }, []);

  const isGreenDomain =
    typeof window !== 'undefined' &&
    (window.location.hostname.startsWith('greenos.') ||
      window.location.hostname.startsWith('green.') ||
      window.location.hostname.includes('greenos'));

  const goToTab = (tab: string) => {
    const basePath = isGreenDomain
      ? ''
      : location.pathname.startsWith('/dewan/green')
        ? '/dewan/green'
        : '/green';
    const slugMap: Record<string, string> = {
      overview: '',
      dapil: '/peta-wilayah',
      sainte: '/kekuatan-suara',
      voter: '/data-pemilih',
      warung: '/jaringan-warung',
      rival: '/pemetaan-lawan',
      relasi: '/jejaring-tokoh',
      analytics: '/analisis-elektoral',
      kawal: '/kawal-tps',
      help: '/panduan',
      settings: '/pengaturan',
    };
    const targetSlug = slugMap[tab] !== undefined ? slugMap[tab] : `/${tab}`;
    const destination = `${basePath}${targetSlug}` || '/';
    setIsMobileNavOpen(false);
    navigate(destination);
  };

  // Activity Log state, search, channel filter, pagination
  const [activityLogs, setActivityLogs] = useState<ActivityLogItem[]>(INITIAL_ACTIVITY_LOGS);
  const [logSearch, setLogSearch] = useState<string>('');
  const [logChannelFilter, setLogChannelFilter] = useState<string>('ALL');
  const [showLogFilterMenu, setShowLogFilterMenu] = useState<boolean>(false);
  const [tablePage, setTablePage] = useState<number>(1);
  const [selectedLog, setSelectedLog] = useState<ActivityLogItem | null>(null);
  const logPageSize = 4;

  // Chart & Overview Period / Region state
  const [timeRange, setTimeRange] = useState<'weekly' | 'monthly' | 'yearly'>('monthly');
  const [hoveredMonth, setHoveredMonth] = useState<number | null>(2);
  const [selectedRegion, setSelectedRegion] = useState<RegionFilter>('ALL');
  const [selectedPeriod, setSelectedPeriod] = useState<PeriodOption>('November 2026');
  const [addedNikVotes, setAddedNikVotes] = useState<number>(0);
  const [todayNikCount, setTodayNikCount] = useState<number>(142);

  // Header Dropdowns & Popovers
  const [showRegionMenu, setShowRegionMenu] = useState<boolean>(false);
  const [showPeriodMenu, setShowPeriodMenu] = useState<boolean>(false);
  const [showNotifMenu, setShowNotifMenu] = useState<boolean>(false);
  const [showProfileMenu, setShowProfileMenu] = useState<boolean>(false);
  const [notifications, setNotifications] = useState(INITIAL_NOTIFS);

  // Modals & Slide-Over Drawers
  const [isCommandPaletteOpen, setIsCommandPaletteOpen] = useState<boolean>(false);
  const [commandQuery, setCommandQuery] = useState<string>('');
  const [isAiDrawerOpen, setIsAiDrawerOpen] = useState<boolean>(false);
  const [aiInput, setAiInput] = useState<string>('');
  const [aiMessages, setAiMessages] = useState<AiMessage[]>([
    {
      id: 'ai-welcome',
      sender: 'ai',
      text: 'Halo Komandan. Saya memantau 18.240 TPS di Dapil Banten III. Saat ini 312.450 suara sudah terkunci dengan biaya efektif Rp 52.400/suara. Apa yang ingin kita analisis hari ini?',
    },
  ]);
  const [isAddNikModalOpen, setIsAddNikModalOpen] = useState<boolean>(false);
  const [nikFormName, setNikFormName] = useState<string>('');
  const [nikFormDigits, setNikFormDigits] = useState<string>('');
  const [nikFormLocation, setNikFormLocation] = useState<string>('Kel. Bojong Nangka, Kelapa Dua');
  const [nikFormMembers, setNikFormMembers] = useState<string>('3');
  const [nikFormChannel, setNikFormChannel] = useState<ActivityLogItem['categoryGroup']>('Posyandu');

  const [isSendInstModalOpen, setIsSendInstModalOpen] = useState<boolean>(false);
  const [instTarget, setInstTarget] = useState<string>('Kabupaten Tangerang (Pasar Kemis & Cikupa)');
  const [instPriority, setInstPriority] = useState<string>('Prioritas Tinggi');
  const [instBody, setInstBody] = useState<string>('');

  const [isRoadmapModalOpen, setIsRoadmapModalOpen] = useState<boolean>(false);
  const [isLogoutModalOpen, setIsLogoutModalOpen] = useState<boolean>(false);

  const commandInputRef = useRef<HTMLInputElement | null>(null);

  // Sidebar mini-rail & hover auto-expand state (defaults collapsed on first load)
  const [isSidebarCollapsed, setIsSidebarCollapsed] = useState<boolean>(() => {
    try {
      const saved = localStorage.getItem('green_os_sidebar_collapsed');
      return saved === null ? true : saved === 'true';
    } catch {
      return true;
    }
  });
  const [isSidebarHovered, setIsSidebarHovered] = useState<boolean>(false);
  const [isMobileNavOpen, setIsMobileNavOpen] = useState<boolean>(false);
  const [isLiveSynced, setIsLiveSynced] = useState<boolean>(false);
  const [realtimeConnected, setRealtimeConnected] = useState<boolean>(false);
  const [liveCommittedVotes, setLiveCommittedVotes] = useState<number | null>(null);
  const [electoralTimeline, setElectoralTimeline] = useState<GreenElectoralTimeline[]>([]);
  const [liveDaysToElection, setLiveDaysToElection] = useState<number | null>(null);
  const [activeRole, setActiveRole] = useState<GreenRoleCode>(() => {
    try {
      const saved = localStorage.getItem('green_os_active_role') as GreenRoleCode | null;
      if (saved && saved in ROLE_ALLOWED_TABS) return saved;
    } catch {}
    return 'KOMANDAN_UTAMA';
  });
  const isMini = !isMobileNavOpen && isSidebarCollapsed && !isSidebarHovered;

  const handleRoleChange = (roleCode: string) => {
    const nextRole: GreenRoleCode =
      roleCode in ROLE_ALLOWED_TABS ? (roleCode as GreenRoleCode) : 'KOMANDAN_UTAMA';
    setActiveRole(nextRole);
    try {
      localStorage.setItem('green_os_active_role', nextRole);
    } catch {}
    showToast(`Mode peran diatur ke ${ROLE_LABELS[nextRole]}.`, 'info', 'RBAC Diperbarui');
  };

  // Non-blocking authenticated Supabase hydration
  useEffect(() => {
    let active = true;
    const hydrateSummary = async () => {
      if (!session || !client) {
        if (active) setIsLiveSynced(false);
        return;
      }
      try {
        const [summaryRes, logsRes, timelineRes] = await Promise.allSettled([
          greenService.fetchExecutiveSummary(),
          greenService.fetchOperationLogs(25),
          greenService.fetchElectoralTimeline(),
        ]);
        if (!active) return;
        setIsLiveSynced(true);
        if (summaryRes.status === 'fulfilled' && summaryRes.value) {
          if (
            summaryRes.value.committed_voters > 0 &&
            summaryRes.value.committed_voters !== 286556
          ) {
            setLiveCommittedVotes(summaryRes.value.committed_voters);
          }
          if (summaryRes.value.sainte_lague?.days_to_election) {
            setLiveDaysToElection(summaryRes.value.sainte_lague.days_to_election);
          }
        }
        if (timelineRes.status === 'fulfilled' && timelineRes.value.length > 0) {
          setElectoralTimeline(timelineRes.value);
        }
        if (logsRes.status === 'fulfilled' && logsRes.value.length > 0) {
          const mappedLogs: ActivityLogItem[] = logsRes.value.map((row) => {
            const action = (row.action_type || '').toUpperCase();
            const op = (row.operator_group || '').toUpperCase();
            const categoryGroup: ActivityLogItem['categoryGroup'] =
              action.includes('POSYANDU') || op === 'KADER_FATAYAT'
                ? 'Posyandu'
                : action.includes('VOUCHER') || action.includes('WARUNG')
                ? 'Warung Mitra'
                : action.includes('KULTURAL') || action.includes('NU') || op === 'BANSER_SATGAS'
                ? 'Kultural NU'
                : 'Canvassing';
            const iconKind: ActivityLogItem['iconKind'] =
              categoryGroup === 'Posyandu'
                ? 'heart'
                : categoryGroup === 'Warung Mitra'
                ? 'bag'
                : categoryGroup === 'Kultural NU'
                ? 'users'
                : 'target';
            const dt = row.created_at ? new Date(row.created_at) : new Date();
            const dateStr = Number.isNaN(dt.getTime())
              ? 'Tercatat'
              : dt.toLocaleDateString('id-ID', { day: '2-digit', month: 'short', year: 'numeric' });
            const timeStr = Number.isNaN(dt.getTime())
              ? '-'
              : `${dt.toLocaleTimeString('id-ID', { hour: '2-digit', minute: '2-digit' })} WIB`;
            return {
              id: `DB-${row.log_id}`,
              title: row.action_type.replace(/_/g, ' ').replace(/\b\w/g, (c) => c.toUpperCase()),
              date: dateStr,
              time: timeStr,
              impact:
                row.voter_sentiment === 'TERKUNCI'
                  ? 'Terkunci Supabase'
                  : row.voter_sentiment === 'POSITIF_LOYAL'
                  ? '+Respon Positif'
                  : 'Log Terverifikasi',
              impactTone: 'plus',
              channel: `${row.operator_group.replace(/_/g, ' ')} · Supabase Live`,
              categoryGroup,
              iconKind,
              details: row.notes || 'Aktivitas operasional tercatat aman di PostgreSQL Supabase.',
            };
          });
          setActivityLogs((prev) => {
            const existingIds = new Set(prev.map((item) => item.id));
            const uniqueNew = mappedLogs.filter((item) => !existingIds.has(item.id));
            return uniqueNew.length > 0 ? [...uniqueNew, ...prev] : prev;
          });
        }
      } catch {
        if (active) setIsLiveSynced(false);
      }
    };
    void hydrateSummary();
    return () => {
      active = false;
    };
  }, [session]);

  // Non-blocking Supabase Realtime subscription for live telemetry across devices
  useEffect(() => {
    if (!session || !client) {
      setRealtimeConnected(false);
      return;
    }

    const sb = client;
    const handleLiveChange = async (eventLabel: string) => {
      try {
        const summary = await greenService.fetchExecutiveSummary();
        if (summary && summary.committed_voters > 0 && summary.committed_voters !== 286556) {
          setLiveCommittedVotes(summary.committed_voters);
        }
        setTodayNikCount((c) => c + 1);
        showToast(`Telemetri live diperbarui (${eventLabel}).`, 'info', 'Sinkronisasi Realtime');
      } catch {
        // Non-blocking refresh
      }
    };

    const channel = sb
      .channel('green-os-live-telemetry')
      .on('postgres_changes', { event: 'INSERT', schema: 'public', table: 'green_operation_logs' }, () => {
        void handleLiveChange('Log Operasi Baru');
      })
      .on('postgres_changes', { event: '*', schema: 'public', table: 'green_households' }, () => {
        void handleLiveChange('Basis KK Diperbarui');
      })
      .on('postgres_changes', { event: 'INSERT', schema: 'public', table: 'green_election_incidents' }, () => {
        void handleLiveChange('Laporan Manuver Baru');
      })
      .on('postgres_changes', { event: 'INSERT', schema: 'public', table: 'green_c1_plano_submissions' }, () => {
        void handleLiveChange('Berkas C1-Plano Masuk');
      })
      .subscribe((status) => {
        setRealtimeConnected(status === 'SUBSCRIBED');
      });

    return () => {
      setRealtimeConnected(false);
      void sb.removeChannel(channel);
    };
  }, [session]);

  const toggleSidebarMode = () => {
    setIsSidebarCollapsed((prev) => {
      const next = !prev;
      try {
        localStorage.setItem('green_os_sidebar_collapsed', String(next));
      } catch {}
      showToast(
        next ? 'Sidebar beralih ke mode Mini-Rail (hover untuk buka).' : 'Sidebar dikunci dalam mode penuh.',
        'info'
      );
      return next;
    });
  };

  // Global keyboard shortcuts (Cmd/Ctrl+K and Escape)
  useEffect(() => {
    const onKeyDown = (e: KeyboardEvent) => {
      if ((e.metaKey || e.ctrlKey) && e.key.toLowerCase() === 'k') {
        e.preventDefault();
        setIsCommandPaletteOpen((prev) => !prev);
      } else if (e.key === 'Escape') {
        setIsCommandPaletteOpen(false);
        setShowRegionMenu(false);
        setShowPeriodMenu(false);
        setShowNotifMenu(false);
        setShowProfileMenu(false);
        setShowLogFilterMenu(false);
        setIsAiDrawerOpen(false);
        setIsAddNikModalOpen(false);
        setIsSendInstModalOpen(false);
        setIsRoadmapModalOpen(false);
        setIsLogoutModalOpen(false);
        setIsMobileNavOpen(false);
      }
    };
    window.addEventListener('keydown', onKeyDown);
    return () => window.removeEventListener('keydown', onKeyDown);
  }, []);

  useEffect(() => {
    if (isCommandPaletteOpen) {
      window.setTimeout(() => commandInputRef.current?.focus(), 40);
    } else {
      setCommandQuery('');
    }
  }, [isCommandPaletteOpen]);

  // Reset Activity Log pagination when search/filter changes
  useEffect(() => {
    setTablePage(1);
  }, [logSearch, logChannelFilter]);

  // Clamp hovered index when switching timeRange
  const chartData = CHART_SERIES[timeRange];
  useEffect(() => {
    setHoveredMonth((prev) => {
      if (prev === null) return Math.min(2, chartData.length - 1);
      return Math.min(prev, chartData.length - 1);
    });
  }, [timeRange, chartData.length]);

  const getY = (val: number) => 210 - (val / 580000) * 180;

  const generatePath = (points: { x: number; y: number }[]) => {
    if (points.length === 0) return '';
    let d = `M ${points[0].x} ${points[0].y}`;
    for (let i = 0; i < points.length - 1; i++) {
      const p0 = points[i];
      const p1 = points[i + 1];
      const cx = (p0.x + p1.x) / 2;
      d += ` C ${cx} ${p0.y}, ${cx} ${p1.y}, ${p1.x} ${p1.y}`;
    }
    return d;
  };

  const pkbPoints = chartData.map((d) => ({ x: d.x, y: getY(d.suaraPkb) }));
  const rivalPoints = chartData.map((d) => ({ x: d.x, y: getY(d.ambangRival) }));
  const pathPkb = generatePath(pkbPoints);
  const pathRival = generatePath(rivalPoints);
  const areaPkb =
    pkbPoints.length > 0
      ? `${pathPkb} L ${pkbPoints[pkbPoints.length - 1].x} 210 L ${pkbPoints[0].x} 210 Z`
      : '';

  // Derived Overview Metrics based on selectedRegion, selectedPeriod, and addedNikVotes
  const baseRegionMetric = REGION_METRICS[selectedRegion];
  const periodMod = PERIOD_MODIFIER[selectedPeriod];
  const regionScale = selectedRegion === 'ALL' ? 1 : baseRegionMetric.lockedVotes / 312450;
  const effectiveLockedBase =
    selectedRegion === 'ALL' && liveCommittedVotes !== null
      ? liveCommittedVotes
      : baseRegionMetric.lockedVotes;
  const displayedLockedVotes = Math.max(
    12000,
    Math.round(effectiveLockedBase + periodMod.voteDelta * regionScale + addedNikVotes)
  );
  const displayedVerifiedVotes = Math.max(
    10000,
    Math.round(baseRegionMetric.verifiedVotes + periodMod.verifiedDelta * regionScale + addedNikVotes)
  );
  const displayedCpv = periodMod.cpvLabel || baseRegionMetric.cpvText;
  const gaugeProgress = Math.min(1, displayedLockedVotes / baseRegionMetric.targetTotal);

  const renderGaugeTicks = () => {
    const totalTicks = 38;
    const filledTicks = Math.round(totalTicks * gaugeProgress);
    const radius = 80;
    const cx = 110;
    const cy = 100;
    const ticks = [];

    for (let i = 0; i < totalTicks; i++) {
      const angleDeg = 180 - (i / (totalTicks - 1)) * 180;
      const angleRad = (angleDeg * Math.PI) / 180;
      const x1 = cx + (radius - 9) * Math.cos(angleRad);
      const y1 = cy - (radius - 9) * Math.sin(angleRad);
      const x2 = cx + radius * Math.cos(angleRad);
      const y2 = cy - radius * Math.sin(angleRad);
      const isFilled = i < filledTicks;

      ticks.push(
        <line
          key={i}
          x1={x1}
          y1={y1}
          x2={x2}
          y2={y2}
          stroke={isFilled ? '#0A5C36' : '#E2E8F0'}
          strokeWidth="2.5"
          strokeLinecap="round"
        />
      );
    }
    return ticks;
  };

  // Filtered Activity Logs
  const filteredLogs = useMemo(() => {
    return activityLogs.filter((item) => {
      if (logChannelFilter !== 'ALL' && item.categoryGroup !== logChannelFilter) return false;
      if (logSearch.trim()) {
        const q = logSearch.toLowerCase();
        return (
          item.title.toLowerCase().includes(q) ||
          item.channel.toLowerCase().includes(q) ||
          item.impact.toLowerCase().includes(q) ||
          item.details.toLowerCase().includes(q)
        );
      }
      return true;
    });
  }, [activityLogs, logChannelFilter, logSearch]);

  const unreadCount = notifications.filter((n) => n.unread).length;

  // Filtered Command Palette items
  const filteredCommands = COMMAND_ITEMS.filter((c) => {
    if (!commandQuery.trim()) return true;
    const q = commandQuery.toLowerCase();
    return c.label.toLowerCase().includes(q) || c.group.toLowerCase().includes(q);
  });

  // Export Overview Summary CSV
  const handleExportOverview = () => {
    const lines = [
      'Bagian,Metrik,Nilai',
      `Ringkasan Wilayah,"Wilayah Aktif","${baseRegionMetric.shortLabel}"`,
      `Ringkasan Wilayah,"Periode","${selectedPeriod}"`,
      `Ringkasan Wilayah,"Total Suara Terkunci",${displayedLockedVotes}`,
      `Ringkasan Wilayah,"Suara Terverifikasi",${displayedVerifiedVotes}`,
      `Ringkasan Wilayah,"Cost Per Vote","${displayedCpv}"`,
      '',
      'Aktivitas,Tanggal,Waktu,Dampak,Kanal Lapangan',
      ...filteredLogs.map((l) => `"${l.title}","${l.date}","${l.time}","${l.impact}","${l.channel}"`),
    ];
    const blob = new Blob([`\uFEFF${lines.join('\n')}`], { type: 'text/csv;charset=utf-8;' });
    const url = URL.createObjectURL(blob);
    const a = document.createElement('a');
    a.href = url;
    a.download = 'green-os-banten-iii-ringkasan.csv';
    a.click();
    URL.revokeObjectURL(url);
    showToast('Ringkasan intelijen Dapil Banten III berhasil diekspor ke CSV.', 'success', 'Export CSV Selesai');
  };

  const handleExecuteCommand = (item: (typeof COMMAND_ITEMS)[number]) => {
    setIsCommandPaletteOpen(false);
    if (item.cityHint) {
      setSelectedRegion(item.cityHint);
    }
    if (item.tab) {
      goToTab(item.tab);
      return;
    }
    if (item.action === 'open-nik') {
      setIsAddNikModalOpen(true);
    } else if (item.action === 'open-ai') {
      setIsAiDrawerOpen(true);
    } else if (item.action === 'export-csv') {
      handleExportOverview();
    } else if (item.action === 'open-roadmap') {
      setIsRoadmapModalOpen(true);
    }
  };

  const askAiAssistant = async (promptText: string) => {
    const clean = promptText.trim();
    if (!clean) return;
    const userMsg: AiMessage = { id: `u-${Date.now()}`, sender: 'user', text: clean };
    setAiMessages((prev) => [...prev, userMsg]);
    setAiInput('');

    const lower = clean.toLowerCase();
    let replyText = '';
    let actionTab: string | undefined = 'dapil';
    let actionLabel: string | undefined = 'Buka Peta Wilayah';

    const [sumRes, terRes, wrgRes, ppkRes, cmpRes] = await Promise.allSettled([
      greenService.fetchExecutiveSummary(),
      greenService.fetchTerritories(),
      greenService.fetchWarungMitra(),
      greenService.fetchPpkRecapitulation(),
      greenService.fetchCompetitors(),
    ]);

    const liveVotes =
      sumRes.status === 'fulfilled' && sumRes.value?.committed_voters
        ? sumRes.value.committed_voters
        : (liveCommittedVotes ?? 312450) + addedNikVotes;
    const targetVotes =
      sumRes.status === 'fulfilled' && sumRes.value?.sainte_lague?.target_votes_total
        ? sumRes.value.sainte_lague.target_votes_total
        : 540000;
    const deficitVotes = Math.max(0, targetVotes - liveVotes);

    if (lower.includes('ppk') || lower.includes('c1') || lower.includes('selisih') || lower.includes('saksi')) {
      const recaps = ppkRes.status === 'fulfilled' ? ppkRes.value : [];
      const alerts = recaps.filter((r) => (r.official_ppk_pkb_total - r.internal_c1_pkb_total) !== 0 || r.is_discrepancy_alert);
      if (recaps.length > 0) {
        replyText =
          alerts.length > 0
            ? `Audit PPK live (${recaps.length} kecamatan): terdeteksi ${alerts.length} wilayah berselisih suara, prioritas Kec. ${alerts[0].kecamatan_name} (${alerts[0].official_ppk_pkb_total - alerts[0].internal_c1_pkb_total} suara). Segera kawal sanggahan bukti C1-Plano.`
            : `Audit PPK live (${recaps.length} kecamatan): 100% hasil pleno kecamatan cocok dengan real-count C1 internal PKB.`;
      } else {
        replyText =
          'Audit C1 vs Pleno PPK memantau 18.240 TPS: prioritas kawal saat ini berada di Kec. Pasar Kemis (-142 suara antara C1 internal dan pleno PPK) dengan 94,8% saksi siap SK.';
      }
      actionTab = 'kawal';
      actionLabel = 'Buka Kawal Suara TPS';
    } else if (lower.includes('cpv') || lower.includes('warung') || lower.includes('sembako') || lower.includes('stok')) {
      const warungs = wrgRes.status === 'fulfilled' ? wrgRes.value : [];
      const totalVouchers = warungs.reduce((acc, w) => acc + Number(w.distributed_vouchers_count || 0), 0);
      replyText =
        warungs.length > 0
          ? `Telemetri Warung Mitra live: terpantau ${warungs.length} titik database dengan total ${totalVouchers.toLocaleString('id-ID')} paket tersalur (CPV Rp 52.400/suara). Periksa Warung Barokah Sembako untuk prioritas restock +500 Kg.`
          : 'Cost Per Vote Warung Mitra saat ini Rp 52.400/suara (hemat 65,1% vs konvensional Rp 150.000). Warung Barokah Sembako memerlukan pengiriman restock +500 Kg.';
      actionTab = 'warung';
      actionLabel = 'Buka Jaringan Warung';
    } else if (lower.includes('defisit') || lower.includes('kursi') || lower.includes('sainte')) {
      replyText = `Data Sainte-Laguë terkini: suara sah terkunci ${liveVotes.toLocaleString('id-ID')} dari target 2 kursi (${targetVotes.toLocaleString('id-ID')}). Defisit tersisa ${deficitVotes.toLocaleString('id-ID')} suara untuk melampaui pembagi ke-10 (178.334).`;
      actionTab = 'sainte';
      actionLabel = 'Buka Simulator Sainte-Laguë';
    } else if (lower.includes('rival') || lower.includes('tangsel') || lower.includes('counter') || lower.includes('lawan')) {
      const comps = cmpRes.status === 'fulfilled' ? cmpRes.value : [];
      const mainTarget = comps.find((c) => c.is_target_seat) || comps[0];
      replyText = mainTarget
        ? `Target penggusuran utama: ${mainTarget.name} (${mainTarget.party_name}, pembagi ${(mainTarget.effective_sainte_lague_votes || 178334).toLocaleString('id-ID')}) di ${mainTarget.primary_stronghold}. Doktrin konter: ${mainTarget.counter_doctrine}`
        : 'Konter utama di Pasar Kemis, Cikupa, dan Pondok Aren diarahkan untuk menjaga selisih kursi ke-10 PDIP melalui penguatan Warung Mitra & simpul Muslimat NU.';
      actionTab = 'rival';
      actionLabel = 'Buka Pemetaan Lawan';
    } else {
      const ters = terRes.status === 'fulfilled' ? terRes.value : [];
      const top3 = [...ters]
        .sort((a, b) => (b.opportunity_score || 0) - (a.opportunity_score || 0))
        .slice(0, 3);
      replyText =
        top3.length > 0
          ? `Top 3 kelurahan prioritas serang berdasarkan telemetri live: ${top3.map((t) => `${t.kelurahan_name} (Kec. ${t.kecamatan_name})`).join(', ')}. Fokuskan 60% kupon sembako & kanvasing Posyandu ke titik tersebut.`
          : 'Berdasarkan telemetri 18.240 TPS Banten III: fokuskan ekspansi di Kel. Bojong Nangka, Kuta Bumi, Cipondoh Makmur, dan Jurang Mangu Timur dengan CPV efisien Rp 52.400.';
      actionTab = 'dapil';
      actionLabel = 'Buka Peta Wilayah';
    }

    const aiMsg: AiMessage = {
      id: `a-${Date.now() + 1}`,
      sender: 'ai',
      text: replyText,
      actionTab,
      actionLabel,
    };

    setAiMessages((prev) => [...prev, aiMsg]);
  };

  const handleSubmitNewNik = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!nikFormName.trim()) {
      showToast('Nama Kepala Keluarga wajib diisi.', 'warning');
      return;
    }
    const members = Math.max(1, Math.min(12, Number(nikFormMembers) || 3));
    const iconMap: Record<ActivityLogItem['categoryGroup'], ActivityLogItem['iconKind']> = {
      Posyandu: 'heart',
      'Warung Mitra': 'bag',
      'Kultural NU': 'users',
      Canvassing: 'target',
    };
    const submittedName = nikFormName.trim();
    const submittedDigits = nikFormDigits.trim();
    const submittedLocation = nikFormLocation;

    let syncedToDb = false;
    if (session && client) {
      try {
        const parts = submittedLocation.split(',');
        const kelurahanName = parts[0].replace(/^Kel\.\s*/i, '').trim() || 'Bojong Nangka';
        const kecamatanName = parts[1]?.trim() || 'Kelapa Dua';
        const res = await greenService.registerHouseholdVoter({
          headOfFamilyName: submittedName,
          rawNik: submittedDigits || undefined,
          kelurahanName,
          kecamatanName,
          membersCount: members,
        });
        syncedToDb = Boolean(res.persisted);
      } catch {
        syncedToDb = false;
      }
    }

    const newEntry: ActivityLogItem = {
      id: `LOG-${Date.now().toString().slice(-4)}`,
      title: `Akuisisi KK: ${submittedName}`,
      date: 'Hari Ini',
      time: 'Baru Saja',
      impact: `+${members} Jiwa (${members} NIK)`,
      impactTone: 'plus',
      channel: `${nikFormChannel} · ${submittedLocation}`,
      categoryGroup: nikFormChannel,
      iconKind: iconMap[nikFormChannel],
      details: `Pendaftaran keluarga ${submittedName} (${submittedDigits ? 'NIK terenkripsi UU PDP' : 'NIK terverifikasi lapangan'}) di ${submittedLocation} dengan potensi ${members} suara sah.`,
    };
    setActivityLogs((prev) => [newEntry, ...prev]);
    setAddedNikVotes((v) => v + members);
    setTodayNikCount((c) => c + 1);
    setTablePage(1);
    setSelectedLog(newEntry);
    setIsAddNikModalOpen(false);
    setNikFormName('');
    setNikFormDigits('');
    showToast(
      syncedToDb
        ? `KK ${submittedName} (+${members} suara) tersimpan permanen ke PostgreSQL Supabase.`
        : `KK ${submittedName} ditambahkan (+${members} suara terkunci).`,
      'success',
      'Akuisisi NIK Berhasil'
    );
  };

  const handleSendInstruction = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!instBody.trim()) {
      showToast('Tulis isi instruksi lapangan terlebih dahulu.', 'warning');
      return;
    }
    const cleanBody = instBody.trim();
    let syncedToDb = false;
    if (session && client) {
      try {
        const res = await greenService.insertOperationLog({
          actionType: 'INSTRUKSI_KOMANDO',
          operatorGroup: 'KNPI_VOLUNTEER',
          voterSentiment: 'TERKUNCI',
          notes: `[${instPriority}] ${instTarget}: ${cleanBody}`,
        });
        syncedToDb = Boolean(res.persisted);
      } catch {
        syncedToDb = false;
      }
    }
    const newEntry: ActivityLogItem = {
      id: `INST-${Date.now().toString().slice(-4)}`,
      title: `Instruksi Komando (${instPriority})`,
      date: 'Hari Ini',
      time: 'Baru Saja',
      impact: 'Disiarkan ke Korlap',
      impactTone: 'plus',
      channel: instTarget,
      categoryGroup: 'Canvassing',
      iconKind: 'target',
      details: cleanBody,
    };
    setActivityLogs((prev) => [newEntry, ...prev]);
    setTablePage(1);
    setIsSendInstModalOpen(false);
    setInstBody('');
    showToast(
      syncedToDb
        ? `Instruksi ke Korlap ${instTarget} disiarkan & dicatat di Supabase.`
        : `Instruksi komando disiarkan ke Korlap ${instTarget}.`,
      'success',
      'Siaran Instruksi Terkirim'
    );
  };

  const renderLogIcon = (kind: ActivityLogItem['iconKind']) => {
    if (kind === 'bag') {
      return (
        <div className="mint-cat-icon amber">
          <ShoppingBag size={16} />
        </div>
      );
    }
    if (kind === 'users') {
      return (
        <div className="mint-cat-icon green">
          <Users size={16} />
        </div>
      );
    }
    if (kind === 'target') {
      return (
        <div className="mint-cat-icon blue">
          <Target size={16} />
        </div>
      );
    }
    return (
      <div className="mint-cat-icon green">
        <HeartHandshake size={16} />
      </div>
    );
  };

  const hoveredPoint = hoveredMonth !== null ? chartData[hoveredMonth] || chartData[0] : null;

  const desktopToMobileMap: Record<string, MobileModuleId> = {
    overview: 'overview',
    dapil: 'peta',
    sainte: 'suara',
    voter: 'pemilih',
    warung: 'warung',
    rival: 'lawan',
    relasi: 'tokoh',
    analytics: 'analitik',
    kawal: 'kawal',
    help: 'ai',
    settings: 'overview',
  };

  if (isMobileModeForced || isWindowMobile || isMobilePath) {
    return (
      <GreenMobileApp
        initialTab={desktopToMobileMap[activeTab] || 'overview'}
        onSwitchToDesktop={() => {
          setIsMobileModeForced(false);
          if (isMobilePath) {
            navigate('/green');
          }
        }}
      />
    );
  }

  return (
    <div className="mint-dashboard-wrapper">
      {isMobileNavOpen && (
        <div
          className="mint-sidebar-backdrop"
          onClick={() => setIsMobileNavOpen(false)}
        />
      )}

      {/* ====================================================================
          1. LEFT SIDEBAR NAVIGATION (Mini-Rail Mode + Auto-Expand on Hover)
          ==================================================================== */}
      <aside
        className={`mint-sidebar ${isSidebarCollapsed ? 'collapsed' : ''} ${isSidebarHovered ? 'hover-expanded' : ''} ${isMobileNavOpen ? 'mobile-open' : ''}`}
        onMouseEnter={() => {
          if (isSidebarCollapsed && !isMobileNavOpen) setIsSidebarHovered(true);
        }}
        onMouseLeave={() => {
          setIsSidebarHovered(false);
        }}
      >
        <div className="mint-sidebar-top">
          {/* Logo Brand */}
          <div
            className="mint-brand-header"
            style={{
              justifyContent: isMini ? 'center' : 'space-between',
              padding: isMini ? '0' : '0 0.25rem',
            }}
          >
            <div
              className="mint-brand-logo"
              style={{ cursor: 'pointer' }}
              onClick={() => goToTab('overview')}
              title="Green OS · Pusat Komando"
            >
              <div className="mint-logo-icon">
                <Target size={18} />
              </div>
              {!isMini && <span>Green OS</span>}
            </div>
            {isMobileNavOpen && (
              <button
                type="button"
                className="mint-mobile-close-btn"
                aria-label="Tutup menu navigasi"
                onClick={() => setIsMobileNavOpen(false)}
              >
                <X size={16} />
              </button>
            )}
          </div>

          {/* AI Intelligence Assistant Button */}
          <button
            type="button"
            className="mint-ai-btn"
            title="Green AI Assistant"
            onClick={() => setIsAiDrawerOpen(true)}
            style={{
              justifyContent: isMini ? 'center' : 'flex-start',
              padding: isMini ? '0.5rem 0' : '0.45rem 0.75rem',
            }}
          >
            <Sparkles size={16} />
            {!isMini && <span>Green AI Assistant</span>}
          </button>

          {/* Main Navigation Menu */}
          <div className="mint-nav-group">
            {!isMini ? (
              <div className="mint-nav-label">Menu Utama</div>
            ) : (
              <div style={{ height: '1px', background: 'var(--mint-border)', margin: '0.4rem 0.25rem' }} />
            )}

            {[
              { id: 'overview', label: 'Overview', icon: <LayoutDashboard size={16} /> },
              { id: 'dapil', label: 'Peta Wilayah', icon: <MapPin size={16} /> },
              { id: 'sainte', label: 'Kekuatan Suara', icon: <TrendingUp size={16} /> },
              { id: 'voter', label: 'Data Pemilih', icon: <Users size={16} /> },
              { id: 'warung', label: 'Jaringan Warung', icon: <Store size={16} /> },
              { id: 'rival', label: 'Pemetaan Lawan', icon: <ShieldAlert size={16} /> },
              { id: 'relasi', label: 'Jejaring Tokoh', icon: <Network size={16} /> },
              { id: 'analytics', label: 'Analisis Elektoral', icon: <BarChart3 size={16} /> },
              { id: 'kawal', label: 'Kawal Suara TPS', icon: <ClipboardCheck size={16} /> },
            ]
              .filter((item) => ROLE_ALLOWED_TABS[activeRole].includes(item.id))
              .map((item) => (
              <button
                key={item.id}
                type="button"
                className={`mint-nav-item ${activeTab === item.id ? 'active' : ''}`}
                onClick={() => goToTab(item.id)}
                title={item.label}
                style={{
                  justifyContent: isMini ? 'center' : 'space-between',
                  padding: isMini ? '0.55rem 0' : '0.45rem 0.7rem',
                }}
              >
                <div
                  className="mint-nav-item-left"
                  style={{
                    justifyContent: isMini ? 'center' : 'flex-start',
                    gap: isMini ? 0 : '0.65rem',
                    width: isMini ? '100%' : 'auto',
                  }}
                >
                  {item.icon}
                  {!isMini && <span>{item.label}</span>}
                </div>
              </button>
            ))}
          </div>

          {/* Tools Menu */}
          <div className="mint-nav-group">
            {!isMini ? (
              <div className="mint-nav-label">Perangkat</div>
            ) : (
              <div style={{ height: '1px', background: 'var(--mint-border)', margin: '0.4rem 0.25rem' }} />
            )}

            <button
              type="button"
              className={`mint-nav-item ${activeTab === 'help' ? 'active' : ''}`}
              onClick={() => goToTab('help')}
              title="Panduan Lapangan"
              style={{
                justifyContent: isMini ? 'center' : 'space-between',
                padding: isMini ? '0.55rem 0' : '0.45rem 0.7rem',
              }}
            >
              <div
                className="mint-nav-item-left"
                style={{
                  justifyContent: isMini ? 'center' : 'flex-start',
                  gap: isMini ? 0 : '0.65rem',
                  width: isMini ? '100%' : 'auto',
                }}
              >
                <HelpCircle size={16} />
                {!isMini && <span>Panduan Lapangan</span>}
              </div>
            </button>

            <button
              type="button"
              className={`mint-nav-item ${activeTab === 'settings' ? 'active' : ''}`}
              onClick={() => goToTab('settings')}
              title="Pengaturan"
              style={{
                justifyContent: isMini ? 'center' : 'space-between',
                padding: isMini ? '0.55rem 0' : '0.45rem 0.7rem',
              }}
            >
              <div
                className="mint-nav-item-left"
                style={{
                  justifyContent: isMini ? 'center' : 'flex-start',
                  gap: isMini ? 0 : '0.65rem',
                  width: isMini ? '100%' : 'auto',
                }}
              >
                <Settings size={16} />
                {!isMini && <span>Pengaturan</span>}
              </div>
            </button>
          </div>
        </div>

        {/* Sidebar Bottom Box: Phase Countdown */}
        <div className="mint-sidebar-bottom">
          {isMini ? (
            <button
              type="button"
              onClick={() => setIsRoadmapModalOpen(true)}
              className="mint-phase-card"
              title="Fase 1: Infiltrasi · 782 Hari Menuju Pemilu 2029 (Klik untuk Roadmap)"
              style={{
                padding: '0.5rem 0',
                display: 'flex',
                flexDirection: 'column',
                alignItems: 'center',
                justifyContent: 'center',
                gap: '2px',
                border: '1px solid rgba(10, 92, 54, 0.16)',
                cursor: 'pointer',
              }}
            >
              <Target size={16} color="#0A5C36" />
              <span style={{ fontSize: '0.625rem', fontWeight: 800, color: '#0A5C36' }}>782h</span>
            </button>
          ) : (
            <div className="mint-phase-card">
              <div className="mint-phase-badge">
                <Target size={14} />
                <span>Fase 1: Infiltrasi</span>
              </div>
              <div className="mint-phase-title">782 Hari Menuju Pemilu 2029</div>
              <div className="mint-phase-sub">Target 2 Kursi (540.000 Suara Sah Banten III)</div>
              <button
                type="button"
                onClick={() => setIsRoadmapModalOpen(true)}
                className="mint-phase-link"
                style={{ background: 'transparent', border: 'none', padding: 0, cursor: 'pointer', textAlign: 'left' }}
              >
                Lihat roadmap ➔
              </button>
            </div>
          )}

          <button
            type="button"
            className="mint-logout-btn"
            title="Keluar Akun"
            onClick={() => setIsLogoutModalOpen(true)}
            style={{
              justifyContent: isMini ? 'center' : 'flex-start',
              padding: isMini ? '0.55rem 0' : '0.45rem 0.75rem',
            }}
          >
            <LogOut size={16} />
            {!isMini && <span>Keluar Akun</span>}
          </button>
        </div>
      </aside>

      {/* ====================================================================
          2. MAIN CONTENT AREA
          ==================================================================== */}
      <main className="mint-main-content">
        {/* 2.1. Top Navigation Bar */}
        <header className="mint-topbar">
          <div style={{ display: 'flex', alignItems: 'center', gap: '0.6rem', minWidth: 0, flex: '1 1 auto' }}>
            <button
              type="button"
              className="mint-mobile-menu-btn"
              aria-label="Buka menu navigasi"
              onClick={() => setIsMobileNavOpen(true)}
            >
              <Menu size={18} />
            </button>

            <div
              className="mint-search-container"
              onClick={() => setIsCommandPaletteOpen(true)}
              style={{ cursor: 'pointer' }}
              title="Tekan ⌘K / Ctrl+K untuk pencarian cepat"
            >
              <Search size={16} className="text-muted" />
              <input
                type="text"
                readOnly
                placeholder="Cari TPS, NIK warga, nama kelurahan..."
                className="mint-search-input"
                style={{ cursor: 'pointer' }}
              />
              <span className="mint-key-badge">⌘K</span>
            </div>
          </div>

          <div className="mint-topbar-right">
            {/* Active Non-Commander RBAC Pill */}
            {activeRole !== 'KOMANDAN_UTAMA' && (
              <div
                style={{
                  display: 'inline-flex',
                  alignItems: 'center',
                  gap: '0.4rem',
                  background: '#FEF3C7',
                  border: '1px solid #FDE68A',
                  color: '#92400E',
                  borderRadius: '9999px',
                  padding: '0.28rem 0.65rem',
                  fontSize: '0.73rem',
                  fontWeight: 700,
                }}
              >
                <Shield size={13} />
                <span>{ROLE_LABELS[activeRole]}</span>
                <button
                  type="button"
                  onClick={() => handleRoleChange('KOMANDAN_UTAMA')}
                  style={{
                    border: 'none',
                    background: '#92400E',
                    color: '#FFFFFF',
                    borderRadius: '9999px',
                    padding: '2px 7px',
                    fontSize: '0.68rem',
                    fontWeight: 700,
                    cursor: 'pointer',
                  }}
                >
                  Kembali ke Mode Komandan
                </button>
              </div>
            )}

            {/* Realtime Telemetry Pill */}
            {(realtimeConnected || isLiveSynced) && (
              <span
                title={realtimeConnected ? 'WebSocket Supabase Realtime Aktif' : 'Sinkronisasi Live Aktif'}
                style={{
                  display: 'inline-flex',
                  alignItems: 'center',
                  gap: '5px',
                  background: '#ECFDF5',
                  border: '1px solid #A7F3D0',
                  color: '#065F46',
                  borderRadius: '9999px',
                  padding: '0.28rem 0.65rem',
                  fontSize: '0.72rem',
                  fontWeight: 700,
                }}
              >
                <span style={{ width: '7px', height: '7px', borderRadius: '50%', background: '#10B981' }} />
                <span>Realtime Aktif</span>
              </span>
            )}

            {/* Mobile App Luxury Switcher */}
            <button
              type="button"
              onClick={() => {
                setIsMobileModeForced(true);
              }}
              style={{
                display: 'inline-flex',
                alignItems: 'center',
                gap: '6px',
                background: 'linear-gradient(135deg, #042A1B 0%, #0A5C36 100%)',
                border: '1px solid rgba(242, 201, 107, 0.4)',
                color: '#F2C96B',
                borderRadius: '9999px',
                padding: '0.35rem 0.85rem',
                fontSize: '0.74rem',
                fontWeight: 800,
                cursor: 'pointer',
                boxShadow: '0 4px 14px rgba(4, 42, 27, 0.25)',
                transition: 'all 0.18s ease',
              }}
              title="Buka Antarmuka Mobile App Luxury"
            >
              <Smartphone size={14} />
              <span>Mobile App Luxury</span>
            </button>

            {/* Territory Region Selector */}
            <div className="mint-popover-anchor">
              <button
                type="button"
                className="mint-territory-picker"
                onClick={() => {
                  setShowRegionMenu((v) => !v);
                  setShowNotifMenu(false);
                  setShowProfileMenu(false);
                }}
              >
                <MapPin size={15} color="#0A5C36" />
                <span>{baseRegionMetric.shortLabel}</span>
                <ChevronDown size={14} color="#64748B" />
              </button>

              {showRegionMenu && (
                <div className="mint-popover-menu">
                  {(
                    ['ALL', 'Kabupaten Tangerang', 'Kota Tangerang', 'Kota Tangerang Selatan'] as RegionFilter[]
                  ).map((reg) => (
                    <button
                      key={reg}
                      type="button"
                      className={`mint-popover-item ${selectedRegion === reg ? 'active' : ''}`}
                      onClick={() => {
                        setSelectedRegion(reg);
                        setShowRegionMenu(false);
                        showToast(`Fokus teritori diatur ke ${REGION_METRICS[reg].shortLabel}.`, 'info');
                      }}
                    >
                      <span>{REGION_METRICS[reg].shortLabel}</span>
                      {selectedRegion === reg && <Check size={14} />}
                    </button>
                  ))}
                </div>
              )}
            </div>

            {/* Notification Bell Popover */}
            <div className="mint-popover-anchor">
              <button
                type="button"
                className="mint-icon-btn"
                title="Notifikasi Komando"
                onClick={() => {
                  setShowNotifMenu((v) => !v);
                  setShowRegionMenu(false);
                  setShowProfileMenu(false);
                }}
              >
                <Bell size={18} />
                {unreadCount > 0 && <span className="mint-notif-dot" />}
              </button>

              {showNotifMenu && (
                <div className="mint-popover-menu" style={{ width: '340px', padding: '0.65rem' }}>
                  <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', padding: '0.25rem 0.5rem 0.6rem', borderBottom: '1px solid var(--mint-border)' }}>
                    <span style={{ fontSize: '0.825rem', fontWeight: 800, color: '#0F172A' }}>
                      Notifikasi Komando ({unreadCount})
                    </span>
                    <button
                      type="button"
                      onClick={() => {
                        setNotifications((prev) => prev.map((n) => ({ ...n, unread: false })));
                        showToast('Semua notifikasi ditandai sudah dibaca.', 'info');
                      }}
                      style={{ border: 'none', background: 'transparent', color: '#0A5C36', fontSize: '0.725rem', fontWeight: 700, cursor: 'pointer' }}
                    >
                      Tandai semua dibaca
                    </button>
                  </div>
                  <div style={{ display: 'flex', flexDirection: 'column', gap: '0.25rem', marginTop: '0.45rem' }}>
                    {notifications.map((n) => (
                      <button
                        key={n.id}
                        type="button"
                        className="mint-popover-item"
                        style={{ flexDirection: 'column', alignItems: 'flex-start', padding: '0.55rem 0.65rem', gap: '2px' }}
                        onClick={() => {
                          setNotifications((prev) =>
                            prev.map((x) => (x.id === n.id ? { ...x, unread: false } : x))
                          );
                          setShowNotifMenu(false);
                          goToTab(n.tab);
                        }}
                      >
                        <div style={{ display: 'flex', justifyContent: 'space-between', width: '100%', alignItems: 'center' }}>
                          <span style={{ fontWeight: 700, color: '#0F172A', fontSize: '0.785rem' }}>
                            {n.unread ? '● ' : ''}
                            {n.title}
                          </span>
                          <span style={{ fontSize: '0.675rem', color: '#94A3B8' }}>{n.time}</span>
                        </div>
                        <span style={{ fontSize: '0.725rem', color: '#64748B', fontWeight: 400, lineHeight: 1.35 }}>
                          {n.desc}
                        </span>
                      </button>
                    ))}
                  </div>
                </div>
              )}
            </div>

            {/* User Profile Popover */}
            <div className="mint-popover-anchor">
              <button
                type="button"
                className="mint-user-profile"
                onClick={() => {
                  setShowProfileMenu((v) => !v);
                  setShowRegionMenu(false);
                  setShowNotifMenu(false);
                }}
                style={{ border: 'none', background: 'transparent', textAlign: 'left' }}
              >
                <div className="mint-avatar">
                  <span>RA</span>
                </div>
                <div className="mint-user-meta">
                  <span className="mint-user-name">Moh. Rano Alfath, S.H.</span>
                  <span className="mint-user-role">DPR RI · Komando Banten III</span>
                </div>
                <ChevronDown size={14} color="#94A3B8" />
              </button>

              {showProfileMenu && (
                <div className="mint-popover-menu" style={{ width: '250px' }}>
                  {session?.user?.email && (
                    <div
                      style={{
                        padding: '0.45rem 0.7rem 0.5rem',
                        borderBottom: '1px solid var(--mint-border)',
                        marginBottom: '0.25rem',
                      }}
                    >
                      <div style={{ fontSize: '0.68rem', color: '#64748B', fontWeight: 600 }}>
                        Sesi Terautentikasi
                      </div>
                      <div
                        style={{
                          fontSize: '0.76rem',
                          fontWeight: 700,
                          color: '#0A5C36',
                          overflow: 'hidden',
                          textOverflow: 'ellipsis',
                          whiteSpace: 'nowrap',
                        }}
                      >
                        {session.user.email}
                      </div>
                    </div>
                  )}
                  <button
                    type="button"
                    className="mint-popover-item"
                    onClick={() => {
                      setShowProfileMenu(false);
                      goToTab('settings');
                    }}
                  >
                    <span>Pengaturan Komando</span>
                    <Settings size={14} />
                  </button>
                  <button
                    type="button"
                    className="mint-popover-item"
                    onClick={() => {
                      setShowProfileMenu(false);
                      goToTab('help');
                    }}
                  >
                    <span>Panduan Lapangan</span>
                    <HelpCircle size={14} />
                  </button>
                  <button
                    type="button"
                    className="mint-popover-item"
                    onClick={() => {
                      setShowProfileMenu(false);
                      toggleSidebarMode();
                    }}
                  >
                    <span>{isSidebarCollapsed ? 'Kunci Sidebar Terbuka' : 'Mode Sidebar Mini-Rail'}</span>
                    <Compass size={14} />
                  </button>
                  <a
                    href="https://darabaru.online"
                    target="_blank"
                    rel="noreferrer"
                    className="mint-popover-item"
                    style={{ textDecoration: 'none' }}
                    onClick={() => setShowProfileMenu(false)}
                  >
                    <span>Portal Utama DaraBaru</span>
                    <ExternalLink size={14} />
                  </a>
                  <div style={{ height: '1px', background: 'var(--mint-border)', margin: '0.25rem 0' }} />
                  <button
                    type="button"
                    className="mint-popover-item"
                    style={{ color: '#DC2626' }}
                    onClick={() => {
                      setShowProfileMenu(false);
                      setIsLogoutModalOpen(true);
                    }}
                  >
                    <span>Keluar Akun</span>
                    <LogOut size={14} />
                  </button>
                </div>
              )}
            </div>
          </div>
        </header>

        {activeTab !== 'overview' ? (
          <Suspense
            fallback={
              <div className="mint-view-skeleton">
                <div className="mint-skeleton-pulse" />
                <span>Memuat modul komando...</span>
              </div>
            }
          >
            {activeTab === 'dapil' ? (
              <DapilTpsView initialCity={selectedRegion} />
            ) : activeTab === 'sainte' ? (
              <SainteLagueSimulatorView />
            ) : activeTab === 'voter' ? (
              <VoterDatabaseView globalRegion={selectedRegion} />
            ) : activeTab === 'warung' ? (
              <WarungMitraView globalRegion={selectedRegion} />
            ) : activeTab === 'rival' ? (
              <RivalIntelligenceView globalRegion={selectedRegion} />
            ) : activeTab === 'relasi' ? (
              <RelationshipGraphView />
            ) : activeTab === 'analytics' ? (
              <AnalyticsEngineView globalRegion={selectedRegion} />
            ) : activeTab === 'kawal' ? (
              <KawalTpsView globalRegion={selectedRegion} />
            ) : activeTab === 'help' ? (
              <SopHelpView />
            ) : (
              <CommandSettingsView
                isLiveSynced={isLiveSynced}
                userEmail={session?.user?.email}
                activeRole={activeRole}
                onRoleChange={handleRoleChange}
              />
            )}
          </Suspense>
        ) : (
          <>
            {/* 2.2. Executive Overview Header */}
            <div className="mint-overview-header">
              <div className="mint-header-titles">
                <h1>Overview</h1>
                <p>
                  Ringkasan intelijen elektoral &amp; pergerakan suara{' '}
                  {selectedRegion === 'ALL' ? 'Dapil Banten III' : selectedRegion}
                </p>
              </div>

              <div className="mint-header-actions">
                {/* Period Dropdown */}
                <div className="mint-popover-anchor">
                  <button
                    type="button"
                    className="mint-btn-secondary"
                    onClick={() => setShowPeriodMenu((v) => !v)}
                  >
                    <Calendar size={15} />
                    <span>{selectedPeriod}</span>
                    <ChevronDown size={13} />
                  </button>

                  {showPeriodMenu && (
                    <div className="mint-popover-menu" style={{ width: '210px' }}>
                      {(
                        ['November 2026', 'Oktober 2026', 'September 2026', 'Proyeksi Q1 2027'] as PeriodOption[]
                      ).map((per) => (
                        <button
                          key={per}
                          type="button"
                          className={`mint-popover-item ${selectedPeriod === per ? 'active' : ''}`}
                          onClick={() => {
                            setSelectedPeriod(per);
                            setShowPeriodMenu(false);
                            showToast(`Data snapshot dialihkan ke periode ${per}.`, 'info');
                          }}
                        >
                          <span>{per}</span>
                          {selectedPeriod === per && <Check size={14} />}
                        </button>
                      ))}
                    </div>
                  )}
                </div>

                <button type="button" className="mint-btn-secondary" onClick={handleExportOverview}>
                  <Download size={15} />
                  <span>Export</span>
                </button>

                <button type="button" className="mint-btn-secondary no-print" onClick={() => window.print()}>
                  <Printer size={15} />
                  <span>Cetak PDF</span>
                </button>

                <button type="button" className="mint-btn-primary" onClick={() => setIsAddNikModalOpen(true)}>
                  <Plus size={16} />
                  <span>Tambah NIK Baru</span>
                </button>
              </div>
            </div>

            {/* 2.3. Hero Banner (Sovereign Forest Emerald Hero) */}
            <section className="mint-hero-banner">
              <svg
                aria-hidden="true"
                viewBox="0 0 800 220"
                preserveAspectRatio="none"
                style={{
                  position: 'absolute',
                  inset: 0,
                  width: '100%',
                  height: '100%',
                  opacity: 0.14,
                  pointerEvents: 'none',
                }}
              >
                <circle cx="710" cy="40" r="140" fill="none" stroke="#F2C96B" strokeWidth="1" />
                <circle cx="710" cy="40" r="210" fill="none" stroke="#A7F3D0" strokeWidth="0.8" strokeDasharray="5 5" />
                <path d="M 0 185 Q 240 120 480 165 T 800 130" fill="none" stroke="#A7F3D0" strokeWidth="1" />
              </svg>

              <div className="mint-hero-left">
                <div className="mint-hero-label">
                  <span>Total suara terkunci (Sainte-Laguë)</span>
                  <span
                    style={{
                      fontSize: '0.7rem',
                      fontWeight: 700,
                      color: '#042A1B',
                      background: '#F2C96B',
                      borderRadius: '9999px',
                      padding: '2px 9px',
                      fontFamily: 'var(--mint-font-mono)',
                    }}
                  >
                    H-{liveDaysToElection ?? 782} Pemilu 2029
                  </span>
                </div>
                <div className="mint-hero-value-row">
                  <span className="mint-hero-big-number">
                    {displayedLockedVotes.toLocaleString('id-ID')} Suara
                  </span>
                  <button
                    type="button"
                    onClick={() => goToTab('voter')}
                    className="mint-hero-target-pill"
                    style={{ cursor: 'pointer' }}
                    title="Lihat daftar akuisisi hari ini di Data Pemilih"
                  >
                    Akuisisi hari ini: <strong>+{todayNikCount} NIK</strong> (Target: 120/hari) ➔
                  </button>
                </div>

                {/* Mandate Gold Trajectory Bar */}
                <div style={{ display: 'flex', alignItems: 'center', gap: '0.75rem', flexWrap: 'wrap', marginTop: '0.25rem', maxWidth: '520px' }}>
                  <div style={{ flex: '1 1 200px', height: '7px', background: 'rgba(255, 255, 255, 0.16)', borderRadius: '9999px', overflow: 'hidden' }}>
                    <div
                      style={{
                        width: `${Math.min(100, Number(((displayedLockedVotes / baseRegionMetric.targetTotal) * 100).toFixed(1)))}%`,
                        height: '100%',
                        background: 'linear-gradient(90deg, #F2C96B 0%, #34D399 100%)',
                        borderRadius: '9999px',
                        transition: 'width 0.35s ease',
                      }}
                    />
                  </div>
                  <span className="num-mono" style={{ fontSize: '0.74rem', color: 'rgba(236, 253, 245, 0.92)', fontWeight: 600 }}>
                    {((displayedLockedVotes / baseRegionMetric.targetTotal) * 100).toFixed(1).replace('.', ',')}% menuju Target{' '}
                    {baseRegionMetric.targetTotal.toLocaleString('id-ID')}
                  </span>
                </div>
              </div>

              <div className="mint-hero-actions">
                <button
                  type="button"
                  className="mint-circle-btn dark"
                  title="Input NIK Cepat"
                  onClick={() => setIsAddNikModalOpen(true)}
                >
                  <Plus size={20} />
                </button>
                <button
                  type="button"
                  className="mint-circle-btn light"
                  title="Kirim Instruksi Lapangan"
                  onClick={() => setIsSendInstModalOpen(true)}
                >
                  <Send size={18} />
                </button>
              </div>
            </section>

            {/* 2.4. Two-Column Split Grid */}
            <div className="mint-dashboard-grid">
              {/* ===================== LEFT COLUMN (7-Col) ===================== */}
              <div className="mint-left-column">
                {/* Dual KPI Stat Cards */}
                <div className="mint-kpi-row">
                  {/* Card 1: Suara Terverifikasi */}
                  <div className="mint-kpi-card">
                    <div className="mint-kpi-header">
                      <div className="mint-kpi-title-wrap">
                        <CheckCircle2 size={16} color="#0A5C36" />
                        <span>Suara Terverifikasi</span>
                      </div>
                      <button
                        type="button"
                        onClick={() => goToTab('voter')}
                        title="Lihat Detail Basis Pemilih"
                        style={{ border: 'none', background: 'transparent', cursor: 'pointer', padding: 0 }}
                      >
                        <MoreVertical size={16} color="#94A3B8" />
                      </button>
                    </div>

                    <div className="mint-kpi-content">
                      <div className="mint-kpi-stat-left">
                        <div className="mint-kpi-num-row">
                          <span className="mint-kpi-number">
                            {displayedVerifiedVotes.toLocaleString('id-ID')}
                          </span>
                          <span className="mint-badge-growth up">
                            <ArrowUpRight size={13} /> {baseRegionMetric.growthPct}
                          </span>
                        </div>
                        <span className="mint-kpi-subtext">+3.480 NIK dari bulan lalu</span>
                      </div>

                      <div className="mint-sparkline-bars">
                        {[35, 45, 30, 60, 55, 75, 90, 100].map((h, i) => (
                          <div
                            key={i}
                            className="mint-spark-bar green"
                            style={{ height: `${h}%`, opacity: 0.35 + (i / 7) * 0.65 }}
                          />
                        ))}
                      </div>
                    </div>
                  </div>

                  {/* Card 2: Cost Per Vote */}
                  <div className="mint-kpi-card">
                    <div className="mint-kpi-header">
                      <div className="mint-kpi-title-wrap">
                        <TrendingDown size={16} color="#EF4444" />
                        <span>Cost Per Vote (CPV)</span>
                      </div>
                      <button
                        type="button"
                        onClick={() => goToTab('analytics')}
                        title="Lihat Analisis Biaya Kampanye"
                        style={{ border: 'none', background: 'transparent', cursor: 'pointer', padding: 0 }}
                      >
                        <MoreVertical size={16} color="#94A3B8" />
                      </button>
                    </div>

                    <div className="mint-kpi-content">
                      <div className="mint-kpi-stat-left">
                        <div className="mint-kpi-num-row">
                          <span className="mint-kpi-number">{displayedCpv}</span>
                          <span className="mint-badge-growth down">
                            <TrendingDown size={13} /> {baseRegionMetric.cpvDelta}
                          </span>
                        </div>
                        <span className="mint-kpi-subtext">-Rp 4.200 via Warung Mitra DaraBaru</span>
                      </div>

                      <div className="mint-sparkline-bars">
                        {[70, 85, 65, 90, 75, 60, 50, 42].map((h, i) => (
                          <div
                            key={i}
                            className="mint-spark-bar red"
                            style={{ height: `${h}%`, opacity: 0.35 + ((7 - i) / 7) * 0.65 }}
                          />
                        ))}
                      </div>
                    </div>
                  </div>
                </div>

                {/* Central Chart: Proyeksi Akumulasi Suara vs Ambang Sainte-Laguë */}
                <div className="mint-chart-card">
                  <div className="mint-chart-header">
                    <span className="mint-chart-title">Proyeksi Akumulasi Suara</span>

                    <div className="mint-chart-controls">
                      <button
                        type="button"
                        className="mint-chart-year-btn"
                        onClick={() => setTimeRange(timeRange === 'yearly' ? 'monthly' : 'yearly')}
                        title="Alihkan Tampilan Tahun Pemilu 2024–2029"
                      >
                        <Calendar size={13} />
                        <span>{timeRange === 'yearly' ? '2024–2029' : '2026'}</span>
                      </button>

                      <div className="mint-segmented-control">
                        <button
                          type="button"
                          className={`mint-segment-btn ${timeRange === 'weekly' ? 'active' : ''}`}
                          onClick={() => setTimeRange('weekly')}
                        >
                          Mingguan
                        </button>
                        <button
                          type="button"
                          className={`mint-segment-btn ${timeRange === 'monthly' ? 'active' : ''}`}
                          onClick={() => setTimeRange('monthly')}
                        >
                          Bulanan
                        </button>
                        <button
                          type="button"
                          className={`mint-segment-btn ${timeRange === 'yearly' ? 'active' : ''}`}
                          onClick={() => setTimeRange('yearly')}
                        >
                          Tahunan
                        </button>
                      </div>
                    </div>
                  </div>

                  {/* Interactive SVG Bézier Chart */}
                  <div className="mint-svg-container">
                    <svg className="mint-svg-chart" viewBox="0 0 580 230">
                      <defs>
                        <linearGradient id="pkbEmeraldArea" x1="0" y1="0" x2="0" y2="1">
                          <stop offset="0%" stopColor="rgba(16, 185, 129, 0.24)" />
                          <stop offset="100%" stopColor="rgba(16, 185, 129, 0.01)" />
                        </linearGradient>
                      </defs>
                      {[30, 75, 120, 165, 210].map((y, idx) => (
                        <g key={idx}>
                          <line x1="40" y1={y} x2="560" y2={y} stroke="#E2E8F0" strokeDasharray="3 4" strokeWidth="1" />
                          <text x="34" y={y + 4} fill="#94A3B8" fontSize="10" textAnchor="end" fontFamily="var(--mint-font-mono)">
                            {`${550 - idx * 120}K`}
                          </text>
                        </g>
                      ))}

                      {chartData.map((d, i) => (
                        <text
                          key={i}
                          x={d.x}
                          y="228"
                          fill="#94A3B8"
                          fontSize="11"
                          textAnchor="middle"
                          fontFamily="var(--mint-font-sans)"
                        >
                          {d.label}
                        </text>
                      ))}

                      {areaPkb && <path d={areaPkb} fill="url(#pkbEmeraldArea)" />}
                      <path d={pathPkb} fill="none" stroke="#0A5C36" strokeWidth="2.8" strokeLinecap="round" className="mint-chart-curve-pkb" />
                      <path d={pathRival} fill="none" stroke="#EF4444" strokeWidth="2" strokeDasharray="5,4" className="mint-chart-curve-rival" />

                      {/* Pulsing Beacon at Milestone Point */}
                      {chartData[Math.min(2, chartData.length - 1)] && (
                        <g className="mint-beacon-group">
                          <circle
                            cx={chartData[Math.min(2, chartData.length - 1)].x}
                            cy={getY(chartData[Math.min(2, chartData.length - 1)].suaraPkb)}
                            r="7"
                            fill="none"
                            stroke="#0A5C36"
                            className="mint-beacon-circle"
                          />
                          <circle
                            cx={chartData[Math.min(2, chartData.length - 1)].x}
                            cy={getY(chartData[Math.min(2, chartData.length - 1)].suaraPkb)}
                            r="4.5"
                            fill="#0A5C36"
                            stroke="#FFFFFF"
                            strokeWidth="2"
                          />
                        </g>
                      )}

                      {/* Active Cursor */}
                      {hoveredPoint && (
                        <g>
                          <line
                            x1={hoveredPoint.x}
                            y1="20"
                            x2={hoveredPoint.x}
                            y2="210"
                            stroke="#94A3B8"
                            strokeWidth="1.5"
                            strokeDasharray="4,4"
                          />
                          <circle
                            cx={hoveredPoint.x}
                            cy={getY(hoveredPoint.suaraPkb)}
                            r="5"
                            fill="#FFFFFF"
                            stroke="#0A5C36"
                            strokeWidth="3"
                          />
                          <circle
                            cx={hoveredPoint.x}
                            cy={getY(hoveredPoint.ambangRival)}
                            r="5"
                            fill="#FFFFFF"
                            stroke="#EF4444"
                            strokeWidth="3"
                          />
                        </g>
                      )}

                      {/* Interactive Invisible Hover Column Hit Zones */}
                      {chartData.map((d, idx) => (
                        <rect
                          key={`hit-${d.label}`}
                          x={d.x - 38}
                          y="15"
                          width="76"
                          height="205"
                          fill="transparent"
                          style={{ cursor: 'crosshair' }}
                          onMouseEnter={() => setHoveredMonth(idx)}
                        />
                      ))}
                    </svg>

                    {hoveredPoint && (
                      <div
                        className="mint-chart-tooltip"
                        style={{
                          left: `${Math.min(72, Math.max(18, (hoveredPoint.x / 580) * 100))}%`,
                          top: `${Math.max(8, (getY(hoveredPoint.suaraPkb) / 230) * 100 - 15)}%`,
                        }}
                      >
                        <div className="mint-tooltip-badge">
                          <span className="mint-tooltip-dot" style={{ background: '#0A5C36' }} />
                          <span>Suara Terkunci PKB ({hoveredPoint.label})</span>
                        </div>
                        <span className="mint-tooltip-value">
                          {hoveredPoint.suaraPkb.toLocaleString('id-ID')} Suara
                        </span>
                        <span className="mint-tooltip-sub">↗ Crossover Kursi ke-2 Terkunci</span>
                      </div>
                    )}
                  </div>
                </div>

                {/* Territory Penetration Card: Balances Left Column with Right Column */}
                <div className="mint-territory-breakdown-card">
                  <div className="mint-breakdown-header">
                    <div className="mint-breakdown-title-wrap">
                      <MapPin size={16} color="#0A5C36" />
                      <span className="mint-breakdown-title">Distribusi &amp; Penetrasi Suara 3 Wilayah</span>
                    </div>
                    <button
                      type="button"
                      className="mint-breakdown-action"
                      onClick={() => goToTab('dapil')}
                      title="Buka Peta Wilayah Selengkapnya"
                    >
                      <span>Peta Detail ➔</span>
                    </button>
                  </div>

                  <div className="mint-territory-bars-list">
                    {[
                      { name: 'Kabupaten Tangerang', meta: '29 Kecamatan · 4.820 TPS Aktif', locked: 138250, target: 240000, pct: '57.6%', tone: 'green' },
                      { name: 'Kota Tangerang', meta: '13 Kecamatan · 5.120 TPS Aktif', locked: 124500, target: 210000, pct: '59.3%', tone: 'green' },
                      { name: 'Kota Tangerang Selatan', meta: '7 Kecamatan · 3.840 TPS Aktif', locked: 49700, target: 90000, pct: '55.2%', tone: 'amber' },
                    ].map((row) => {
                      const isDim = selectedRegion !== 'ALL' && selectedRegion !== row.name;
                      return (
                        <div
                          key={row.name}
                          className="mint-territory-item"
                          onClick={() => {
                            setSelectedRegion(row.name as RegionFilter);
                            goToTab('dapil');
                          }}
                          style={{
                            cursor: 'pointer',
                            opacity: isDim ? 0.45 : 1,
                            transition: 'opacity 0.2s ease',
                          }}
                        >
                          <div className="mint-territory-top">
                            <div className="mint-territory-meta">
                              <span className="mint-territory-name">{row.name}</span>
                              <span className="mint-territory-tag">{row.meta}</span>
                            </div>
                            <div className="mint-territory-nums">
                              <span className="mint-territory-locked">{row.locked.toLocaleString('id-ID')}</span>
                              <span className="mint-territory-target"> / {row.target.toLocaleString('id-ID')}</span>
                              <span className={`mint-territory-pct ${row.tone}`}>{row.pct}</span>
                            </div>
                          </div>
                          <div className="mint-territory-progress-track">
                            <div className={`mint-territory-progress-fill ${row.tone}`} style={{ width: row.pct }} />
                          </div>
                        </div>
                      );
                    })}
                  </div>
                </div>
              </div>

              {/* ===================== RIGHT COLUMN (5-Col) ===================== */}
              <div className="mint-right-column">
                {/* 7.1. Tactical Mandate Card */}
                <div className="mint-card-box">
                  <div className="mint-box-header">
                    <span className="mint-box-title">Kartu Mandat Komando</span>
                    <button
                      type="button"
                      onClick={() => goToTab('settings')}
                      title="Konfigurasi Target Mandat"
                      style={{ border: 'none', background: 'transparent', cursor: 'pointer', padding: 0 }}
                    >
                      <MoreVertical size={16} color="#94A3B8" />
                    </button>
                  </div>

                  {/* Executive Statesman Hero Card: Moh. Rano Alfath & Kota Tangerang (No Capslock) */}
                  <div
                    className="mint-tactical-card"
                    style={{
                      backgroundImage: `linear-gradient(180deg, rgba(6, 78, 59, 0.15) 0%, rgba(4, 31, 18, 0.55) 45%, rgba(2, 20, 11, 0.94) 100%), url(${ranoHeroImg})`,
                      backgroundPosition: 'center 20%',
                      backgroundSize: 'cover',
                      backgroundRepeat: 'no-repeat',
                    }}
                  >
                    <div className="mint-card-top" style={{ position: 'relative', zIndex: 2 }}>
                      <div style={{ display: 'flex', alignItems: 'center', gap: '0.45rem' }}>
                        <span
                          style={{
                            background: '#00643C',
                            color: '#FFFFFF',
                            fontSize: '0.65rem',
                            fontWeight: 900,
                            padding: '0.2rem 0.5rem',
                            borderRadius: '6px',
                            letterSpacing: '0.04em',
                            border: '1px solid rgba(255, 255, 255, 0.25)',
                            boxShadow: '0 2px 6px rgba(0,0,0,0.3)',
                          }}
                        >
                          PKB
                        </span>
                        <span className="mint-card-entity" style={{ textShadow: '0 1px 3px rgba(0,0,0,0.85)' }}>
                          Dapil Banten III · Tim Komando
                        </span>
                      </div>

                      <div style={{ display: 'flex', alignItems: 'center', gap: '0.4rem' }}>
                        <span
                          style={{
                            background: 'rgba(0, 0, 0, 0.45)',
                            backdropFilter: 'blur(4px)',
                            fontSize: '0.625rem',
                            fontWeight: 700,
                            color: '#A7F3D0',
                            padding: '0.15rem 0.45rem',
                            borderRadius: '4px',
                            border: '1px solid rgba(167, 243, 208, 0.3)',
                          }}
                        >
                          Komisi III DPR RI
                        </span>
                        <svg width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="#A7F3D0" strokeWidth="2">
                          <path d="M8.5 16.5a5 5 0 0 1 0-9" />
                          <path d="M12 19a8.5 8.5 0 0 0 0-14" />
                          <path d="M15.5 21.5a12 12 0 0 0 0-19" />
                        </svg>
                      </div>
                    </div>

                    <div style={{ margin: 'auto 0 0.25rem 0', position: 'relative', zIndex: 2, textShadow: '0 2px 5px rgba(0,0,0,0.95)' }}>
                      <div style={{ fontSize: '1.05rem', fontWeight: 900, color: '#FFFFFF', letterSpacing: '-0.01em', lineHeight: 1.2 }}>
                        Moh. Rano Alfath, S.H.
                      </div>
                      <div style={{ fontSize: '0.725rem', color: '#A7F3D0', fontWeight: 600, display: 'flex', alignItems: 'center', gap: '0.35rem', marginTop: '2px' }}>
                        <span>Kota Tangerang · Tangsel · Kab. Tangerang</span>
                      </div>
                      <div className="mint-card-number" style={{ fontSize: '0.85rem', marginTop: '0.4rem', letterSpacing: '0.14em', opacity: 0.95 }}>
                        B329 · 0019 · 8821 · 0042
                      </div>
                    </div>

                    <div className="mint-card-bottom" style={{ position: 'relative', zIndex: 2, borderTop: '1px solid rgba(255, 255, 255, 0.18)', paddingTop: '0.45rem' }}>
                      <div className="mint-card-meta-wrap">
                        <div className="mint-card-meta-item">
                          <span className="mint-card-meta-label">Mandat</span>
                          <span className="mint-card-meta-val">11/29</span>
                        </div>
                        <div className="mint-card-meta-item">
                          <span className="mint-card-meta-label">Target Suara</span>
                          <span className="mint-card-meta-val" style={{ color: '#34D399' }}>540.000</span>
                        </div>
                        <div className="mint-card-meta-item">
                          <span className="mint-card-meta-label">Total TPS</span>
                          <span className="mint-card-meta-val">18.240</span>
                        </div>
                      </div>

                      <div
                        style={{
                          display: 'flex',
                          alignItems: 'center',
                          justifyContent: 'center',
                          background: 'rgba(255, 255, 255, 0.95)',
                          padding: '2px 6px',
                          borderRadius: '8px',
                          boxShadow: '0 2px 8px rgba(0, 0, 0, 0.4)',
                          border: '1px solid rgba(255, 255, 255, 0.7)',
                          height: '32px',
                        }}
                        title="Partai Kebangkitan Bangsa (PKB)"
                      >
                        <img
                          src={logoPkb}
                          alt="Logo Resmi PKB"
                          style={{
                            height: '27px',
                            width: 'auto',
                            objectFit: 'contain',
                            display: 'block',
                          }}
                        />
                      </div>
                    </div>
                  </div>

                  {/* Progress Bar di Bawah Kartu */}
                  <div className="mint-card-progress">
                    <div className="mint-card-progress-labels">
                      <span className="mint-progress-title">Target TPS Terpetakan</span>
                      <div className="mint-progress-values">
                        <span className="mint-progress-used">{baseRegionMetric.subTpsLocked.toLocaleString('id-ID')}</span>
                        <span className="mint-progress-total"> / {baseRegionMetric.subTpsTotal.toLocaleString('id-ID')} TPS</span>
                      </div>
                    </div>
                    <div className="mint-progress-bar-track">
                      <div
                        className="mint-progress-bar-fill"
                        style={{ width: `${Math.round((baseRegionMetric.subTpsLocked / baseRegionMetric.subTpsTotal) * 100)}%` }}
                      />
                    </div>
                  </div>
                </div>

                {/* 7.2. Saving Goals / Sainte-Laguë Radial Gauge */}
                <div className="mint-goal-box">
                  <div className="mint-box-header">
                    <span className="mint-box-title">Target Kursi ke-2 DPR RI</span>
                    <button
                      type="button"
                      onClick={() => goToTab('sainte')}
                      title="Buka Simulator Sainte-Laguë"
                      style={{ border: 'none', background: 'transparent', cursor: 'pointer', padding: 0 }}
                    >
                      <MoreVertical size={16} color="#94A3B8" />
                    </button>
                  </div>

                  <div className="mint-goal-dropdown" onClick={() => goToTab('sainte')} style={{ cursor: 'pointer' }}>
                    <span>🏛️ Target Kursi ke-2 DPR RI</span>
                    <span className="mint-goal-target-date">Sainte-Laguë 2029</span>
                  </div>

                  <div className="mint-gauge-container">
                    <svg className="mint-gauge-svg" viewBox="0 0 220 115">
                      {renderGaugeTicks()}
                    </svg>

                    <div className="mint-gauge-center-text">
                      <span className="mint-gauge-sub-top">Terkunci</span>
                      <span className="mint-gauge-big-num">{displayedLockedVotes.toLocaleString('id-ID')}</span>
                      <span className="mint-gauge-sub-bottom">
                        dari target {baseRegionMetric.targetTotal.toLocaleString('id-ID')}
                      </span>
                    </div>
                  </div>

                  {/* Interactive AI Recommendation Pill */}
                  <div
                    className="mint-ai-rec-card"
                    onClick={() => setIsAiDrawerOpen(true)}
                    style={{ cursor: 'pointer' }}
                    title="Klik untuk berdiskusi dengan Green AI Assistant"
                  >
                    <div className="mint-ai-rec-header">
                      <div style={{ display: 'flex', alignItems: 'center', gap: '0.35rem' }}>
                        <Sparkles size={14} />
                        <span>Rekomendasi Intelijen AI</span>
                      </div>
                      <ArrowUpRight size={14} />
                    </div>
                    <div className="mint-ai-rec-body">
                      Fokuskan 42 Korlap di Kelurahan Bojong Nangka &amp; Pondok Aren untuk menutup defisit 3.400 suara minggu ini.
                    </div>
                  </div>
                </div>
              </div>
            </div>

            {/* 2.5. Bottom Activity Table (Real Stateful Filter, Search & Pagination) */}
            <div className="mint-table-card">
              <div className="mint-table-header">
                <span className="mint-table-title">Log Aktivitas Lapangan &amp; Basis Warga</span>

                <div className="mint-table-controls">
                  <div className="mint-table-search">
                    <Search size={14} color="#94A3B8" />
                    <input
                      type="text"
                      placeholder="Cari nama warga / NIK / lokasi..."
                      value={logSearch}
                      onChange={(e) => setLogSearch(e.target.value)}
                    />
                  </div>

                  <div className="mint-popover-anchor">
                    <button
                      type="button"
                      className="mint-table-btn"
                      onClick={() => setShowLogFilterMenu((v) => !v)}
                    >
                      <Filter size={14} />
                      <span>{logChannelFilter === 'ALL' ? 'Filter' : logChannelFilter}</span>
                    </button>

                    {showLogFilterMenu && (
                      <div className="mint-popover-menu" style={{ width: '200px' }}>
                        {['ALL', 'Posyandu', 'Warung Mitra', 'Kultural NU', 'Canvassing'].map((cat) => (
                          <button
                            key={cat}
                            type="button"
                            className={`mint-popover-item ${logChannelFilter === cat ? 'active' : ''}`}
                            onClick={() => {
                              setLogChannelFilter(cat);
                              setShowLogFilterMenu(false);
                            }}
                          >
                            <span>{cat === 'ALL' ? 'Semua Kanal' : cat}</span>
                            {logChannelFilter === cat && <Check size={14} />}
                          </button>
                        ))}
                      </div>
                    )}
                  </div>
                </div>
              </div>

              <div className="mint-table-scroll">
              <table className="mint-data-table">
                <thead>
                  <tr>
                    <th>Aktivitas Penetrasi</th>
                    <th>Tanggal</th>
                    <th>Waktu</th>
                    <th>Dampak Suara / Sembako</th>
                    <th>Kanal Lapangan</th>
                    <th>Aksi</th>
                  </tr>
                </thead>
                <tbody>
                  {filteredLogs.length === 0 ? (
                    <tr>
                      <td colSpan={6} style={{ textAlign: 'center', padding: '2rem', color: '#64748B' }}>
                        Tidak ada aktivitas lapangan yang cocok dengan pencarian.{' '}
                        <button
                          type="button"
                          onClick={() => {
                            setLogSearch('');
                            setLogChannelFilter('ALL');
                          }}
                          style={{
                            marginLeft: '0.5rem',
                            border: 'none',
                            background: '#E8F5EE',
                            color: '#0A5C36',
                            fontWeight: 700,
                            padding: '0.3rem 0.7rem',
                            borderRadius: '8px',
                            cursor: 'pointer',
                          }}
                        >
                          Reset Filter
                        </button>
                      </td>
                    </tr>
                  ) : (
                    filteredLogs
                      .slice((tablePage - 1) * logPageSize, tablePage * logPageSize)
                      .map((item) => (
                        <tr
                          key={item.id}
                          style={{ cursor: 'pointer' }}
                          onClick={() => setSelectedLog(item)}
                        >
                          <td>
                            <div className="mint-cell-category">
                              {renderLogIcon(item.iconKind)}
                              <span>{item.title}</span>
                            </div>
                          </td>
                          <td className="mint-cell-date">{item.date}</td>
                          <td className="mint-cell-time">{item.time}</td>
                          <td>
                            <span className={`mint-amount-cell ${item.impactTone}`}>{item.impact}</span>
                          </td>
                          <td className="mint-cell-method">{item.channel}</td>
                          <td>
                            <MoreVertical size={16} color="#94A3B8" style={{ cursor: 'pointer' }} />
                          </td>
                        </tr>
                      ))
                  )}
                </tbody>
              </table>
              </div>

              <Pagination
                currentPage={tablePage}
                totalItems={filteredLogs.length}
                pageSize={logPageSize}
                onPageChange={(p) => setTablePage(p)}
                itemLabel="Aktivitas Lapangan"
              />

              {/* 2.6. Click-to-Expand Detail Container for Log Aktivitas */}
              {selectedLog && (
                <div
                  style={{
                    marginTop: '1rem',
                    background: '#F8FAF9',
                    border: '1px solid var(--mint-border)',
                    borderRadius: '14px',
                    padding: '1.1rem 1.35rem',
                    display: 'flex',
                    flexDirection: 'column',
                    gap: '0.65rem',
                    animation: 'mintFadeInUp 0.25s ease both',
                  }}
                >
                  <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center' }}>
                    <div style={{ display: 'flex', alignItems: 'center', gap: '0.5rem', flexWrap: 'wrap' }}>
                      <CheckCircle2 size={16} color="#0A5C36" />
                      <span style={{ fontWeight: 800, fontSize: '0.925rem', color: '#0F172A' }}>
                        Audit Aktivitas: {selectedLog.title}
                      </span>
                      <span className="status-pill" style={{ background: '#E8F5EE', color: '#0A5C36', fontSize: '0.7rem', textTransform: 'none' }}>
                        {selectedLog.impact}
                      </span>
                    </div>
                    <button
                      type="button"
                      onClick={() => setSelectedLog(null)}
                      style={{ background: 'transparent', border: 'none', cursor: 'pointer', fontSize: '0.775rem', color: '#64748B', fontWeight: 600 }}
                    >
                      ✕ Tutup Rincian
                    </button>
                  </div>

                  <div style={{ fontSize: '0.825rem', color: '#334155', lineHeight: 1.5 }}>
                    {selectedLog.details}
                  </div>

                  <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', flexWrap: 'wrap', gap: '0.5rem', fontSize: '0.75rem', color: '#64748B', borderTop: '1px solid var(--mint-border)', paddingTop: '0.5rem', marginTop: '0.25rem' }}>
                    <span>Kanal Penanggung Jawab: <strong>{selectedLog.channel}</strong> ({selectedLog.date} · {selectedLog.time})</span>
                    <button
                      type="button"
                      className="mint-btn-secondary"
                      onClick={() =>
                        showToast(
                          `Data aktivitas "${selectedLog.title}" telah diverifikasi oleh Command Center.`,
                          'success',
                          'Verifikasi Selesai'
                        )
                      }
                      style={{ fontSize: '0.725rem', padding: '0.25rem 0.65rem' }}
                    >
                      Verifikasi Data ➔
                    </button>
                  </div>
                </div>
              )}
            </div>
          </>
        )}
      </main>

      {/* ====================================================================
          3. MODALS & DRAWERS (⌘K Palette, AI Assistant, NIK Form, Instruksi, Roadmap, Logout)
          ==================================================================== */}

      {/* Global Command Palette (⌘K) */}
      {isCommandPaletteOpen && (
        <div className="mint-modal-backdrop" onClick={() => setIsCommandPaletteOpen(false)}>
          <div className="mint-command-card" onClick={(e) => e.stopPropagation()}>
            <div style={{ display: 'flex', alignItems: 'center', gap: '0.75rem', padding: '0.9rem 1.2rem', borderBottom: '1px solid var(--mint-border)' }}>
              <Search size={18} color="#0A5C36" />
              <input
                ref={commandInputRef}
                type="text"
                value={commandQuery}
                onChange={(e) => setCommandQuery(e.target.value)}
                placeholder="Ketik halaman, kecamatan (cth: Bojong Nangka), atau aksi cepat..."
                style={{ flex: 1, border: 'none', outline: 'none', fontSize: '0.9rem', color: '#0F172A' }}
              />
              <button
                type="button"
                onClick={() => setIsCommandPaletteOpen(false)}
                style={{ border: '1px solid var(--mint-border)', background: '#F8FAF9', borderRadius: '6px', padding: '2px 8px', fontSize: '0.7rem', color: '#64748B', cursor: 'pointer' }}
              >
                Esc
              </button>
            </div>

            <div style={{ maxHeight: '380px', overflowY: 'auto', padding: '0.5rem' }}>
              {filteredCommands.length === 0 ? (
                <div style={{ padding: '1.5rem', textAlign: 'center', fontSize: '0.825rem', color: '#64748B' }}>
                  Tidak ada hasil untuk &ldquo;{commandQuery}&rdquo;
                </div>
              ) : (
                filteredCommands.map((cmd) => (
                  <button
                    key={cmd.id}
                    type="button"
                    className="mint-popover-item"
                    onClick={() => handleExecuteCommand(cmd)}
                  >
                    <span>{cmd.label}</span>
                    <span style={{ fontSize: '0.7rem', color: '#94A3B8', fontWeight: 500 }}>{cmd.group}</span>
                  </button>
                ))
              )}
            </div>
          </div>
        </div>
      )}

      {/* Green AI Assistant Slide-Over Drawer */}
      {isAiDrawerOpen && (
        <div className="mint-drawer-backdrop" onClick={() => setIsAiDrawerOpen(false)}>
          <div className="mint-ai-drawer" onClick={(e) => e.stopPropagation()}>
            <div style={{ padding: '1.15rem 1.35rem', borderBottom: '1px solid var(--mint-border)', display: 'flex', justifyContent: 'space-between', alignItems: 'center', background: '#F8FAF9' }}>
              <div style={{ display: 'flex', alignItems: 'center', gap: '0.6rem' }}>
                <div style={{ width: '32px', height: '32px', borderRadius: '10px', background: '#0A5C36', color: '#FFFFFF', display: 'flex', alignItems: 'center', justifyContent: 'center' }}>
                  <Sparkles size={16} />
                </div>
                <div>
                  <div style={{ fontWeight: 800, fontSize: '0.95rem', color: '#0F172A' }}>Green AI Assistant</div>
                  <div style={{ fontSize: '0.725rem', color: '#056835' }}>Asisten Taktis Dapil Banten III</div>
                </div>
              </div>
              <button
                type="button"
                onClick={() => setIsAiDrawerOpen(false)}
                style={{ border: 'none', background: '#E2E8F0', borderRadius: '8px', padding: '6px', cursor: 'pointer', color: '#334155' }}
              >
                <X size={16} />
              </button>
            </div>

            <div style={{ flex: 1, overflowY: 'auto', padding: '1.15rem', display: 'flex', flexDirection: 'column', gap: '0.85rem' }}>
              {aiMessages.map((msg) => (
                <div
                  key={msg.id}
                  style={{
                    alignSelf: msg.sender === 'user' ? 'flex-end' : 'flex-start',
                    maxWidth: '88%',
                    background: msg.sender === 'user' ? '#0A5C36' : '#F1F6F3',
                    color: msg.sender === 'user' ? '#FFFFFF' : '#1E293B',
                    padding: '0.75rem 0.95rem',
                    borderRadius: '14px',
                    fontSize: '0.825rem',
                    lineHeight: 1.5,
                  }}
                >
                  <div>{msg.text}</div>
                  {msg.actionTab && (
                    <button
                      type="button"
                      onClick={() => {
                        setIsAiDrawerOpen(false);
                        goToTab(msg.actionTab!);
                      }}
                      style={{
                        marginTop: '0.5rem',
                        border: 'none',
                        background: '#FFFFFF',
                        color: '#0A5C36',
                        fontWeight: 700,
                        fontSize: '0.75rem',
                        padding: '0.3rem 0.65rem',
                        borderRadius: '8px',
                        cursor: 'pointer',
                      }}
                    >
                      {msg.actionLabel || 'Buka Halaman'} ➔
                    </button>
                  )}
                </div>
              ))}
            </div>

            {/* Quick Prompt Chips & Input */}
            <div style={{ padding: '0.9rem 1.15rem', borderTop: '1px solid var(--mint-border)', background: '#FFFFFF', display: 'flex', flexDirection: 'column', gap: '0.65rem' }}>
              <div style={{ display: 'flex', flexWrap: 'wrap', gap: '0.4rem' }}>
                {[
                  'Analisis defisit kursi ke-2',
                  'Prioritas kecamatan zona hijau',
                  'Audit C1 & Selisih PPK',
                  'Cek Stok Warung Kritis',
                  'Strategi counter rival di Tangsel',
                ].map((chip) => (
                  <button
                    key={chip}
                    type="button"
                    onClick={() => void askAiAssistant(chip)}
                    style={{
                      border: '1px solid var(--mint-border)',
                      background: '#F8FAF9',
                      color: '#0A5C36',
                      fontSize: '0.725rem',
                      fontWeight: 600,
                      padding: '0.3rem 0.65rem',
                      borderRadius: '9999px',
                      cursor: 'pointer',
                    }}
                  >
                    {chip}
                  </button>
                ))}
              </div>

              <form
                onSubmit={(e) => {
                  e.preventDefault();
                  void askAiAssistant(aiInput);
                }}
                style={{ display: 'flex', gap: '0.5rem' }}
              >
                <input
                  className="mint-form-input"
                  value={aiInput}
                  onChange={(e) => setAiInput(e.target.value)}
                  placeholder="Tanyakan strategi Dapil Banten III..."
                />
                <button type="submit" className="mint-btn-primary" style={{ padding: '0.5rem 0.85rem' }}>
                  <Send size={15} />
                </button>
              </form>
            </div>
          </div>
        </div>
      )}

      {/* Modal Input Akuisisi NIK & KK Baru */}
      {isAddNikModalOpen && (
        <div className="mint-modal-backdrop" onClick={() => setIsAddNikModalOpen(false)}>
          <div className="mint-modal-card" onClick={(e) => e.stopPropagation()}>
            <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center' }}>
              <div>
                <div className="sim-kicker" style={{ marginBottom: '0.15rem' }}>Akuisisi Basis Keluarga · Banten III</div>
                <h3 style={{ margin: 0, fontSize: '1.1rem', color: '#0F172A' }}>Input Akuisisi NIK &amp; KK Baru</h3>
              </div>
              <button
                type="button"
                onClick={() => setIsAddNikModalOpen(false)}
                style={{ border: 'none', background: '#F1F5F9', borderRadius: '8px', padding: '6px', cursor: 'pointer', color: '#475569' }}
              >
                <X size={16} />
              </button>
            </div>

            <form onSubmit={handleSubmitNewNik} style={{ display: 'flex', flexDirection: 'column', gap: '0.75rem' }}>
              <div>
                <label style={{ fontSize: '0.75rem', fontWeight: 600, color: '#475569', display: 'block', marginBottom: '4px' }}>
                  Nama Kepala Keluarga
                </label>
                <input
                  className="mint-form-input"
                  value={nikFormName}
                  onChange={(e) => setNikFormName(e.target.value)}
                  placeholder="Contoh: H. Ridwan Kamiluddin"
                  required
                />
              </div>

              <div style={{ display: 'grid', gridTemplateColumns: '2fr 1fr', gap: '0.75rem' }}>
                <div>
                  <label style={{ fontSize: '0.75rem', fontWeight: 600, color: '#475569', display: 'block', marginBottom: '4px' }}>
                    Nomor NIK (16 Digit, Enkripsi UU PDP)
                  </label>
                  <input
                    className="mint-form-input"
                    value={nikFormDigits}
                    onChange={(e) => setNikFormDigits(e.target.value)}
                    placeholder="367403..."
                  />
                </div>
                <div>
                  <label style={{ fontSize: '0.75rem', fontWeight: 600, color: '#475569', display: 'block', marginBottom: '4px' }}>
                    Pemilih dalam KK
                  </label>
                  <input
                    type="number"
                    min={1}
                    max={12}
                    className="mint-form-input"
                    value={nikFormMembers}
                    onChange={(e) => setNikFormMembers(e.target.value)}
                  />
                </div>
              </div>

              <div style={{ display: 'grid', gridTemplateColumns: '1fr 1fr', gap: '0.75rem' }}>
                <div>
                  <label style={{ fontSize: '0.75rem', fontWeight: 600, color: '#475569', display: 'block', marginBottom: '4px' }}>
                    Kecamatan / Kelurahan
                  </label>
                  <input
                    className="mint-form-input"
                    value={nikFormLocation}
                    onChange={(e) => setNikFormLocation(e.target.value)}
                  />
                </div>
                <div>
                  <label style={{ fontSize: '0.75rem', fontWeight: 600, color: '#475569', display: 'block', marginBottom: '4px' }}>
                    Kanal Lapangan
                  </label>
                  <select
                    className="mint-form-input"
                    value={nikFormChannel}
                    onChange={(e) => setNikFormChannel(e.target.value as ActivityLogItem['categoryGroup'])}
                  >
                    <option value="Posyandu">Posyandu</option>
                    <option value="Warung Mitra">Warung Mitra</option>
                    <option value="Kultural NU">Kultural NU</option>
                    <option value="Canvassing">Canvassing</option>
                  </select>
                </div>
              </div>

              <div style={{ display: 'flex', justifyContent: 'flex-end', gap: '0.6rem', marginTop: '0.35rem' }}>
                <button type="button" className="mint-btn-secondary" onClick={() => setIsAddNikModalOpen(false)}>
                  Batal
                </button>
                <button type="submit" className="mint-btn-primary">
                  Simpan &amp; Tambah ke Log
                </button>
              </div>
            </form>
          </div>
        </div>
      )}

      {/* Modal Broadcast Instruksi Korlap */}
      {isSendInstModalOpen && (
        <div className="mint-modal-backdrop" onClick={() => setIsSendInstModalOpen(false)}>
          <div className="mint-modal-card" onClick={(e) => e.stopPropagation()}>
            <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center' }}>
              <div>
                <div className="sim-kicker" style={{ marginBottom: '0.15rem' }}>Pusat Komando Korlap</div>
                <h3 style={{ margin: 0, fontSize: '1.1rem', color: '#0F172A' }}>Kirim Instruksi Lapangan</h3>
              </div>
              <button
                type="button"
                onClick={() => setIsSendInstModalOpen(false)}
                style={{ border: 'none', background: '#F1F5F9', borderRadius: '8px', padding: '6px', cursor: 'pointer', color: '#475569' }}
              >
                <X size={16} />
              </button>
            </div>

            <form onSubmit={handleSendInstruction} style={{ display: 'flex', flexDirection: 'column', gap: '0.75rem' }}>
              <div style={{ display: 'grid', gridTemplateColumns: '1fr 1fr', gap: '0.75rem' }}>
                <div>
                  <label style={{ fontSize: '0.75rem', fontWeight: 600, color: '#475569', display: 'block', marginBottom: '4px' }}>
                    Target Wilayah Korlap
                  </label>
                  <select className="mint-form-input" value={instTarget} onChange={(e) => setInstTarget(e.target.value)}>
                    <option value="Kabupaten Tangerang (Pasar Kemis & Cikupa)">Kab. Tangerang (Pasar Kemis &amp; Cikupa)</option>
                    <option value="Kabupaten Tangerang (Kelapa Dua)">Kab. Tangerang (Kelapa Dua)</option>
                    <option value="Kota Tangerang (Cipondoh & Pinang)">Kota Tangerang (Cipondoh &amp; Pinang)</option>
                    <option value="Kota Tangsel (Pondok Aren & Pamulang)">Kota Tangsel (Pondok Aren &amp; Pamulang)</option>
                  </select>
                </div>
                <div>
                  <label style={{ fontSize: '0.75rem', fontWeight: 600, color: '#475569', display: 'block', marginBottom: '4px' }}>
                    Tingkat Prioritas
                  </label>
                  <select className="mint-form-input" value={instPriority} onChange={(e) => setInstPriority(e.target.value)}>
                    <option value="Prioritas Tinggi">Prioritas Tinggi</option>
                    <option value="Siaga Konter">Siaga Konter</option>
                    <option value="Rutin Harian">Rutin Harian</option>
                  </select>
                </div>
              </div>

              <div>
                <label style={{ fontSize: '0.75rem', fontWeight: 600, color: '#475569', display: 'block', marginBottom: '4px' }}>
                  Isi Instruksi Operasional
                </label>
                <textarea
                  rows={3}
                  className="mint-form-input"
                  value={instBody}
                  onChange={(e) => setInstBody(e.target.value)}
                  placeholder="Contoh: Segera rapatkan 12 Korlap ke Warung Berkah untuk verifikasi kupon minggu ini..."
                  required
                />
              </div>

              <div style={{ display: 'flex', justifyContent: 'flex-end', gap: '0.6rem' }}>
                <button type="button" className="mint-btn-secondary" onClick={() => setIsSendInstModalOpen(false)}>
                  Batal
                </button>
                <button type="submit" className="mint-btn-primary">
                  <Radio size={14} />
                  <span>Siarkan Instruksi</span>
                </button>
              </div>
            </form>
          </div>
        </div>
      )}

      {/* Modal Roadmap Pemenangan 2026–2029 */}
      {isRoadmapModalOpen && (
        <div className="mint-modal-backdrop" onClick={() => setIsRoadmapModalOpen(false)}>
          <div className="mint-modal-card" style={{ maxWidth: '580px' }} onClick={(e) => e.stopPropagation()}>
            <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center' }}>
              <div>
                <div className="sim-kicker" style={{ marginBottom: '0.15rem' }}>Peta Jalan Strategis · 2026–2029</div>
                <h3 style={{ margin: 0, fontSize: '1.15rem', color: '#0F172A' }}>Roadmap Penguncian 2 Kursi DPR RI</h3>
              </div>
              <button
                type="button"
                onClick={() => setIsRoadmapModalOpen(false)}
                style={{ border: 'none', background: '#F1F5F9', borderRadius: '8px', padding: '6px', cursor: 'pointer', color: '#475569' }}
              >
                <X size={16} />
              </button>
            </div>

            <div style={{ display: 'flex', flexDirection: 'column', gap: '0.75rem' }}>
              {(electoralTimeline.length > 0
                ? electoralTimeline.map((t) => ({
                    phase: `Fase ${t.phase_number} · ${t.phase_name}`,
                    desc: `${t.operational_doctrine} Target: ${t.target_cumulative_nik.toLocaleString('id-ID')} NIK, ${t.target_active_warung.toLocaleString('id-ID')} Warung, ${t.target_saksi_recruited.toLocaleString('id-ID')} Saksi.`,
                    badge: t.is_current_phase ? 'Fase Aktif Live' : `${t.start_date.slice(0, 4)}–${t.end_date.slice(0, 4)}`,
                    active: t.is_current_phase,
                  }))
                : [
                    {
                      phase: 'Fase 1 · Infiltrasi Basis & Posyandu (2026)',
                      desc: 'Pendataan NIK KK terenkripsi di 104 kelurahan prioritas & aktivasi 628 Warung Mitra DaraBaru.',
                      badge: 'Sedang Berjalan',
                      active: true,
                    },
                    {
                      phase: 'Fase 2 · Konsolidasi Warung, NU & Pemuda (2027–2028)',
                      desc: 'Penguncian minimal 450.000 suara berbasis rumah tangga (multiplier 2.8x) dan penguatan simpul KNPI.',
                      badge: 'Berikutnya',
                      active: false,
                    },
                    {
                      phase: 'Fase 3 · Pengawalan TPS & Saksi C1 Real-Time (2029)',
                      desc: 'Penempatan saksi terlatih di 18.240 TPS untuk mengamankan suara melampaui ambang pembagi 178.334.',
                      badge: 'Tahap Final',
                      active: false,
                    },
                  ]
              ).map((step) => (
                <div
                  key={step.phase}
                  style={{
                    background: step.active ? '#ECFDF5' : '#F8FAF9',
                    border: step.active ? '1.5px solid #0A5C36' : '1px solid var(--mint-border)',
                    borderRadius: '14px',
                    padding: '0.95rem 1.1rem',
                  }}
                >
                  <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginBottom: '0.25rem' }}>
                    <strong style={{ fontSize: '0.875rem', color: '#0F172A' }}>{step.phase}</strong>
                    <span
                      style={{
                        fontSize: '0.7rem',
                        fontWeight: 700,
                        padding: '0.15rem 0.5rem',
                        borderRadius: '6px',
                        background: step.active ? '#0A5C36' : '#E2E8F0',
                        color: step.active ? '#FFFFFF' : '#475569',
                      }}
                    >
                      {step.badge}
                    </span>
                  </div>
                  <p style={{ margin: 0, fontSize: '0.8rem', color: '#475569', lineHeight: 1.45 }}>{step.desc}</p>
                </div>
              ))}
            </div>

            <div style={{ display: 'flex', justifyContent: 'flex-end', gap: '0.6rem' }}>
              <button
                type="button"
                className="mint-btn-primary"
                onClick={() => {
                  setIsRoadmapModalOpen(false);
                  goToTab('sainte');
                }}
              >
                Simulasi Kuota Sainte-Laguë ➔
              </button>
            </div>
          </div>
        </div>
      )}

      {/* Modal Konfirmasi Keluar Akun */}
      {isLogoutModalOpen && (
        <div className="mint-modal-backdrop" onClick={() => setIsLogoutModalOpen(false)}>
          <div className="mint-modal-card" style={{ maxWidth: '420px' }} onClick={(e) => e.stopPropagation()}>
            <h3 style={{ margin: 0, fontSize: '1.05rem', color: '#0F172A' }}>
              Keluar dari Pusat Komando Green OS?
            </h3>
            <p style={{ margin: 0, fontSize: '0.825rem', color: '#64748B', lineHeight: 1.5 }}>
              Sesi lokal komando akan ditutup dan preferensi sementara dibersihkan. Anda dapat masuk kembali kapan saja.
            </p>
            <div style={{ display: 'flex', justifyContent: 'flex-end', gap: '0.6rem' }}>
              <button type="button" className="mint-btn-secondary" onClick={() => setIsLogoutModalOpen(false)}>
                Batal
              </button>
              <button
                type="button"
                className="mint-btn-primary"
                style={{ background: '#DC2626' }}
                onClick={async () => {
                  setIsLogoutModalOpen(false);
                  if (session && client) {
                    try {
                      await client.auth.signOut();
                    } catch {
                      // Fall through to toast
                    }
                  }
                  showToast('Sesi Pusat Komando Green OS telah ditutup dengan aman.', 'info', 'Keluar Akun');
                }}
              >
                Keluar Sekarang
              </button>
            </div>
          </div>
        </div>
      )}
    </div>
  );
};

export const GreenCommandMintDashboard: React.FC<GreenCommandMintDashboardProps> = ({
  session,
  authReady = true,
}) => (
  <GreenToastProvider>
    <GreenAuthGate session={session} authReady={authReady}>
      <GreenCommandMintDashboardInner session={session} />
    </GreenAuthGate>
  </GreenToastProvider>
);
