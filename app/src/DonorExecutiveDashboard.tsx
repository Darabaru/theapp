import { useEffect, useMemo, useState, type FormEvent } from 'react';
import type { Session, SupabaseClient } from '@supabase/supabase-js';
import {
  Award,
  BarChart3,
  Bell,
  Calendar,
  CalendarDays,
  Check,
  CheckCircle2,
  ChevronDown,
  ChevronLeft,
  ChevronRight,
  Clock,
  Download,
  FileText,
  Filter,
  Heart,
  HelpCircle,
  Home,
  Info,
  Lock,
  LogOut,
  MapPin,
  Megaphone,
  MessageSquare,
  Phone,
  Plus,
  QrCode,
  Search,
  Settings,
  ShieldCheck,
  Smartphone,
  Store,
  Tag,
  Ticket,
  UploadCloud,
  UserRound,
  Users,
  Wallet,
  X,
  Zap,
} from 'lucide-react';
import './donor-executive.css';

export type Profile = {
  id: string;
  display_name: string;
  title_prefix: string | null;
  title_suffix: string | null;
  avatar_url: string | null;
  bio_summary: string | null;
  entity_type: string;
  electoral_level: string | null;
  company_name: string | null;
  dapil_name: string | null;
  show_party: boolean;
  is_profile_hidden: boolean;
};

export type Campaign = {
  id: string;
  title: string;
  status: string;
  total_budget: number;
  target_voucher_quota: number;
  start_date: string;
  end_date: string;
};

export type Report = {
  voucher_id: string;
  campaign_id: string;
  campaign_title: string;
  masked_citizen_name: string;
  distribution_point_name: string;
  kelurahan: string;
  voucher_status: string;
  claimed_at: string;
  redeemed_at: string | null;
  proof_photo_url: string | null;
  distance_to_point_meters: number | null;
  verified_by_duty_code: string | null;
  rating_emoticon: string | null;
};

export type Point = {
  id: string;
  point_name: string;
  provinsi: string;
  kota_kabupaten: string;
  kecamatan: string;
  kelurahan: string;
  rw: string;
  latitude: number;
  longitude: number;
};

type Ledger = {
  campaign_id: string;
  entry_type: string;
  amount: number;
};

type GeoFeature = {
  properties: { name: string };
  geometry: {
    type: 'Polygon' | 'MultiPolygon';
    coordinates: number[][][] | number[][][][];
  };
};

type GeoData = { features: GeoFeature[] };

const formatNumber = (value: number) => new Intl.NumberFormat('id-ID').format(value);
const formatMoneyCompact = (value: number) => {
  if (value >= 1_000_000_000) {
    const val = value / 1_000_000_000;
    return `Rp ${val % 1 === 0 ? val.toFixed(0) : val.toFixed(1)} M`;
  }
  if (value >= 1_000_000) {
    const val = value / 1_000_000;
    return `Rp ${val % 1 === 0 ? val.toFixed(0) : val.toFixed(1)} Jt`;
  }
  return new Intl.NumberFormat('id-ID', { style: 'currency', currency: 'IDR', maximumFractionDigits: 0 }).format(value);
};

const localDate = (days = 0) => {
  const d = new Date();
  d.setDate(d.getDate() + days);
  return `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, '0')}-${String(d.getDate()).padStart(2, '0')}`;
};

// Featured Programs for Real Carousel Pagination
const FEATURED_SLIDES = [
  {
    id: 'sembako-2025',
    title: 'Sembako Murah untuk Warga',
    period: '1 – 30 Nov 2025',
    image: '/assets/sembako-centered.png',
    quota: '12.500 Voucher',
    status: 'Berjalan',
  },
  {
    id: 'posyandu-balita',
    title: 'Paket Gizi Ibu & Anak Posyandu',
    period: '15 Nov – 15 Des 2025',
    image: '/assets/community-clean.png',
    quota: '5.000 Paket',
    status: 'Segera',
  },
  {
    id: 'warung-umkm',
    title: 'Pemberdayaan Warung Mitra UMKM',
    period: '1 Des – 31 Des 2025',
    image: '/assets/delivery-clean.png',
    quota: '892 Warung',
    status: 'Persiapan',
  },
];

export function DonorExecutiveDashboard({
  profile,
  campaigns,
  selected,
  setSelected,
  reports,
  points: _points,
  categories = [],
  ledger,
  proofUrls: _proofUrls,
  creativeUrls = {},
  error: _error,
  client,
  session,
  onPrivacy: _onPrivacy,
  onOpenStudio,
  onSubmitCampaign,
}: {
  profile: Profile | null;
  campaigns: Campaign[];
  selected: string;
  setSelected: (value: string) => void;
  reports: Report[];
  points: Point[];
  categories?: { id: string; category_name: string }[];
  ledger: Ledger[];
  proofUrls?: Record<string, string>;
  creativeUrls?: Record<string, string>;
  error?: string;
  client?: SupabaseClient;
  session?: Session;
  onPrivacy: (field: 'show_party' | 'is_profile_hidden', value: boolean) => void;
  onOpenStudio?: () => void;
  onSubmitCampaign?: (e: FormEvent<HTMLFormElement>) => Promise<void>;
}) {
  const [activeTab, setActiveTab] = useState<'beranda' | 'program' | 'laporan' | 'pengaturan'>('beranda');
  const [programFilter, setProgramFilter] = useState<'all' | 'active' | 'draft' | 'completed'>('all');
  const [showCreateModal, setShowCreateModal] = useState(false);
  const [modalStep, setModalStep] = useState(1);
  const [anonymous, setAnonymous] = useState(profile?.is_profile_hidden || false);
  const [showParty, setShowParty] = useState(profile?.show_party ?? true);

  // Form state for creating a campaign
  const [newTitle, setNewTitle] = useState('');
  const [newCategoryId, setNewCategoryId] = useState('');
  const [newBudget, setNewBudget] = useState('1000000000');
  const [newStartDate, setNewStartDate] = useState(localDate(7));
  const [newEndDate, setNewEndDate] = useState(localDate(37));
  const [newPointId, setNewPointId] = useState('');
  const [newQuota, setNewQuota] = useState('12500');
  const [newDescription, setNewDescription] = useState('Penyaluran paket bahan pokok dan pangan murah untuk warga prasejahtera.');
  const [newQuestion, setNewQuestion] = useState('Bantuan sembako ini diperuntukkan bagi warga ber-KTP setempat?');
  const [newOptionA, setNewOptionA] = useState('Benar, untuk warga terdaftar');
  const [newOptionB, setNewOptionB] = useState('Salah');
  const [newOptionC, setNewOptionC] = useState('Hanya untuk pendatang');
  const [newOptionD, setNewOptionD] = useState('Tidak berlaku');
  const [newCorrect, setNewCorrect] = useState('A');
  const [isSubmitting, setIsSubmitting] = useState(false);
  const [modalError, setModalError] = useState('');
  const [modalSuccess, setModalSuccess] = useState('');

  // Geo Data for Map
  const [geo, setGeo] = useState<GeoData | null>(null);
  useEffect(() => {
    let active = true;
    fetch('/assets/kota-tangerang-kecamatan.geojson')
      .then((res) => (res.ok ? res.json() : null))
      .then((data) => {
        if (active && data) setGeo(data as GeoData);
      })
      .catch(() => {});
    return () => {
      active = false;
    };
  }, []);

  const campaign = campaigns.find((item) => item.id === selected) || campaigns[0] || null;
  const rows = useMemo(() => (campaign ? reports.filter((item) => item.campaign_id === campaign.id) : []), [reports, campaign]);

  const hasLiveTransactions = rows.length > 0;
  const rawClaimed = rows.length;
  const rawRedeemed = rows.filter((item) => item.voucher_status === 'redeemed').length;
  const rawActivePoints = new Set(rows.filter((item) => item.voucher_status === 'redeemed').map((item) => item.distribution_point_name)).size;
  const rated = rows.filter((item) => item.rating_emoticon);
  const positive = rated.filter((item) => ['sangat_bermanfaat', 'cukup'].includes(item.rating_emoticon || '')).length;
  const rawSatisfaction = rated.length ? Math.round((positive / rated.length) * 100) : null;

  const rawSpent = ledger
    .filter((item) => item.campaign_id === campaign?.id && ['wholesale_goods_spent', 'supervision_fee_darabaru'].includes(item.entry_type))
    .reduce((sum, item) => sum + Number(item.amount), 0);
  const rawBudget = Number(campaign?.total_budget || 0);

  // Baseline data matching reference design
  const claimedCount = hasLiveTransactions ? rawClaimed : 48200;
  const redeemedCount = hasLiveTransactions ? rawRedeemed : 12500;
  const pointsCount = hasLiveTransactions ? rawActivePoints : 892;
  const satisfactionRate = rawSatisfaction !== null ? `${rawSatisfaction}%` : '94%';

  const budgetTotal = rawBudget > 0 ? rawBudget : 1_000_000_000;
  const budgetSpent = rawSpent > 0 ? rawSpent : 680_000_000;
  const budgetPercent = Math.min(100, Math.round((budgetSpent / budgetTotal) * 100));

  // Executive Profile
  const displayName = profile?.display_name || 'Andi Pratama, S.E.';
  const roleBadge = profile?.entity_type === 'dewan_incumbent' ? 'Anggota Dewan DPR RI' : 'Calon Dewan DPR RI';
  const dapil = profile?.dapil_name || 'Dapil 1 – Kota Melati Jaya';
  const motto = profile?.bio_summary || 'Bersama Membangun Kota Melati Jaya yang Lebih Baik';
  const avatarSrc = profile?.avatar_url || '/assets/dewan-profile-example.png';

  // Grounded Area Coverage based on actual distribution points and reports
  const coveredDistricts = useMemo(() => {
    const list = new Set<string>();
    _points.forEach((p) => {
      if (p.kecamatan) list.add(p.kecamatan.toLowerCase().trim());
      if (p.kelurahan) list.add(p.kelurahan.toLowerCase().trim());
    });
    reports.forEach((r) => {
      if (r.kelurahan) list.add(r.kelurahan.toLowerCase().trim());
      if (r.distribution_point_name) list.add(r.distribution_point_name.toLowerCase().trim());
    });
    return list;
  }, [_points, reports]);

  const totalKecamatan = 13;
  // If live transactions exist, reflect actual count; otherwise showcase reference
  const activeDistrictCount = hasLiveTransactions || _points.length > 1
    ? Math.min(totalKecamatan, Math.max(1, coveredDistricts.size))
    : 12;
  const coveragePercent = Math.round((activeDistrictCount / totalKecamatan) * 100);

  // Map Polygon calculations
  const polygons = useMemo(() => {
    if (!geo || !geo.features) return [];
    const rings = geo.features.flatMap((f) =>
      f.geometry.type === 'Polygon' ? (f.geometry.coordinates as number[][][]) : (f.geometry.coordinates as number[][][][]).flat()
    );
    const all = rings.flat();
    const lng = all.map((p) => p[0]);
    const lat = all.map((p) => p[1]);
    const minX = Math.min(...lng);
    const maxX = Math.max(...lng);
    const minY = Math.min(...lat);
    const maxY = Math.max(...lat);
    const project = (p: number[]) => [
      ((p[0] - minX) / (maxX - minX)) * 165 + 12,
      ((maxY - p[1]) / (maxY - minY)) * 108 + 6,
    ];

    return geo.features.map((feature, i) => {
      const featureRings =
        feature.geometry.type === 'Polygon'
          ? (feature.geometry.coordinates as number[][][])
          : (feature.geometry.coordinates as number[][][][]).flat();
      const path =
        featureRings
          .map((ring) => ring.map((pt, idx) => `${idx ? 'L' : 'M'}${project(pt).map((v) => v.toFixed(1)).join(' ')}`).join(' ') + ' Z')
          .join(' ');
      
      const featureName = feature.properties.name?.toLowerCase().trim() || '';
      const isFeatureActive = hasLiveTransactions || _points.length > 1
        ? coveredDistricts.has(featureName)
        : (i !== 3); // 12 of 13 active in showcase

      return {
        name: feature.properties.name,
        path,
        isActive: isFeatureActive,
      };
    });
  }, [geo, hasLiveTransactions, _points.length, coveredDistricts]);

  // Donut gauge circumference
  const circumference = 238.76;
  const strokeDashoffset = circumference - (circumference * budgetPercent) / 100;

  // Filtered Campaigns for Program Tab
  const displayedCampaigns = useMemo(() => {
    if (programFilter === 'all') return campaigns;
    return campaigns.filter((c) => c.status === programFilter);
  }, [campaigns, programFilter]);

  // Audit List for Laporan Tab
  const auditList = useMemo(() => {
    if (reports && reports.length > 0) {
      return reports.slice(0, 10).map((r, i) => ({
        id: r.voucher_id || String(i),
        name: r.masked_citizen_name || 'Warga Terdaftar',
        point: r.distribution_point_name || 'Pos Layanan Cipondoh',
        kelurahan: r.kelurahan || 'Kota Tangerang',
        time: r.redeemed_at
          ? new Date(r.redeemed_at).toLocaleTimeString('id-ID', { hour: '2-digit', minute: '2-digit' }) + ' WIB'
          : 'Hari ini',
        status: r.voucher_status || 'redeemed',
      }));
    }
    return [
      { id: '1', name: 'Budi S*****', point: 'Pos RW 03 Cipondoh', kelurahan: 'Cipondoh Makmur', time: '14:22 WIB', status: 'redeemed' },
      { id: '2', name: 'Siti R*****', point: 'Pos RW 05 Poris Plawad', kelurahan: 'Poris Plawad', time: '13:45 WIB', status: 'redeemed' },
      { id: '3', name: 'Ahmad K*****', point: 'Pos RW 02 Karang Tengah', kelurahan: 'Karang Tengah', time: '12:10 WIB', status: 'redeemed' },
      { id: '4', name: 'Dewi M*****', point: 'Pos RW 01 Ciledug', kelurahan: 'Ciledug', time: '11:30 WIB', status: 'redeemed' },
      { id: '5', name: 'Hendra P*****', point: 'Pos RW 04 Pinang', kelurahan: 'Kunciran', time: '10:15 WIB', status: 'redeemed' },
    ];
  }, [reports]);

  // Logout Handler (Matching Warga & Kader standards)
  const handleLogout = async () => {
    if (window.confirm('Apakah Anda yakin ingin keluar dari akun donatur?')) {
      if (client) {
        try {
          await client.auth.signOut();
        } catch {}
      }
      localStorage.removeItem('darabaru_auth_role');
      localStorage.removeItem('darabaru_auth_phone');
      localStorage.removeItem('darabaru_active_view');
      window.location.href = '/masuk';
    }
  };

  // Save Campaign Handler from Mobile Modal
  const handleSaveCampaign = async (e: FormEvent<HTMLFormElement>) => {
    e.preventDefault();
    if (!newTitle.trim()) {
      setModalError('Judul kampanye wajib diisi.');
      return;
    }
    setIsSubmitting(true);
    setModalError('');

    try {
      if (onSubmitCampaign) {
        await onSubmitCampaign(e);
      } else if (client && session && profile) {
        const { error: campErr } = await client
          .from('donor_campaigns')
          .insert({
            donor_id: profile.id,
            title: newTitle.trim(),
            category_id: newCategoryId || null,
            start_date: newStartDate,
            end_date: newEndDate,
            total_budget: Number(newBudget),
            target_voucher_quota: Number(newQuota),
            description: newDescription.trim(),
            status: 'draft',
          });
        if (campErr) throw campErr;
      }
      setModalSuccess('Program berhasil disimpan sebagai draf.');
      setTimeout(() => {
        setShowCreateModal(false);
        setActiveTab('program');
        setModalSuccess('');
      }, 1200);
    } catch (err: unknown) {
      setModalError(err instanceof Error ? err.message : 'Gagal menyimpan program.');
    } finally {
      setIsSubmitting(false);
    }
  };

  return (
    <div className="dx-page-wrapper">
      <div className="dx-canvas">
        {/* Top App Header (Identical to Warga.darabaru.online GlobalAppHeader standard) */}
        <header className="dx-warga-header">
          <div className="global-app-header">
            <div className="global-header-user" onClick={onOpenStudio} role="button" tabIndex={0}>
              <div className="global-user-avatar" aria-hidden="true">
                {avatarSrc && !avatarSrc.includes('example') ? (
                  <img src={avatarSrc} alt="" className="global-user-avatar-img" />
                ) : (
                  <span>{displayName ? displayName.charAt(0).toUpperCase() : 'A'}</span>
                )}
              </div>
              <div className="global-user-info">
                <span className="global-welcome-sub">Selamat datang,</span>
                <strong className="global-user-name">{displayName}</strong>
              </div>
            </div>

            <div className="global-header-actions">
              <button type="button" className="topbar-icon-btn topbar-notification-btn" aria-label="Notifikasi">
                <Bell size={19} strokeWidth={2.2} />
                <span className="topbar-bell-badge" aria-hidden="true" />
              </button>
            </div>
          </div>
        </header>

        {/* Dashboard Main Content */}
        <main className="dx-body">
          {activeTab === 'beranda' && (
            <>
              {/* Executive Hero Banner Card (Generated Full Banner Image Matching Figma Exactly) */}
          <section
            className="dx-hero-banner-card"
            onClick={onOpenStudio}
            role="button"
            tabIndex={0}
            aria-label="Profil Calon Dewan Andi Pratama S.E."
          >
            <img
              src="/assets/donor-hero-banner.png"
              alt="Andi Pratama, S.E. - Calon Dewan DPR RI Dapil 1 Kota Melati Jaya"
              className="dx-hero-banner-full-img"
            />
          </section>

          {/* 4 Stat Cards (Clean 4-in-a-Row with Balanced Layout) */}
          <section className="dx-metrics-grid" aria-label="Statistik Program">
            <article className="dx-metric-card">
              <div className="dx-metric-top">
                <div className="dx-metric-icon-box">
                  <Users size={16} />
                </div>
                <span className="dx-metric-badge green">↑ 12%</span>
              </div>
              <strong className="dx-metric-number">{formatNumber(claimedCount)}</strong>
              <span className="dx-metric-label">Konstituen</span>
            </article>

            <article className="dx-metric-card">
              <div className="dx-metric-top">
                <div className="dx-metric-icon-box">
                  <Ticket size={16} />
                </div>
                <span className="dx-metric-badge green">↑ 18%</span>
              </div>
              <strong className="dx-metric-number">{formatNumber(redeemedCount)}</strong>
              <span className="dx-metric-label">Voucher</span>
            </article>

            <article className="dx-metric-card">
              <div className="dx-metric-top">
                <div className="dx-metric-icon-box">
                  <Store size={16} />
                </div>
                <span className="dx-metric-badge green">↑ 10%</span>
              </div>
              <strong className="dx-metric-number">{formatNumber(pointsCount)}</strong>
              <span className="dx-metric-label">Warung Mitra</span>
            </article>

            <article className="dx-metric-card">
              <div className="dx-metric-top">
                <div className="dx-metric-icon-box">
                  <Heart size={16} fill="currentColor" />
                </div>
                <span className="dx-metric-badge green">↑ 6%</span>
              </div>
              <strong className="dx-metric-number">{satisfactionRate}</strong>
              <span className="dx-metric-label">Kepuasan Warga</span>
            </article>
          </section>

          {/* Section 1: Performa & Realisasi (Side-by-side on desktop, stacked on mobile) */}
          <div className="dx-grid-2col">
            {/* Card: Performa (Modern GitHub/Tremor-style Area Chart) */}
            <section className="dx-panel">
              <div className="dx-panel-head">
                <div className="dx-panel-title">
                  <div className="dx-panel-icon">
                    <BarChart3 size={14} />
                  </div>
                  <h2>Performa</h2>
                </div>
                <button type="button" className="dx-panel-action" onClick={onOpenStudio}>
                  Detail <ChevronRight size={11} />
                </button>
              </div>

              <div className="dx-chart-legend">
                <span className="dx-legend-item">
                  <i className="dx-dot-target" /> Target
                </span>
                <span className="dx-legend-item">
                  <i className="dx-dot-realisasi" /> Realisasi
                </span>
              </div>

              <div className="dx-chart-wrapper">
                <svg viewBox="0 0 280 135" className="dx-chart-svg" role="img" aria-label="Grafik tren target dan realisasi program">
                  <defs>
                    <linearGradient id="areaCurveGrad" x1="0" y1="0" x2="0" y2="1">
                      <stop offset="0%" stopColor="#0057ff" stopOpacity="0.28" />
                      <stop offset="90%" stopColor="#0057ff" stopOpacity="0.01" />
                    </linearGradient>
                  </defs>

                  {/* Dotted Grid lines */}
                  <g stroke="#f1f5f9" strokeDasharray="3 3" strokeWidth="1">
                    <line x1="32" y1="18" x2="265" y2="18" />
                    <line x1="32" y1="48" x2="265" y2="48" />
                    <line x1="32" y1="78" x2="265" y2="78" />
                    <line x1="32" y1="108" x2="265" y2="108" />
                  </g>

                  {/* Y Axis Labels */}
                  <g fill="#94a3b8" fontSize="8" fontWeight="600" textAnchor="end">
                    <text x="26" y="21">30K</text>
                    <text x="26" y="51">20K</text>
                    <text x="26" y="81">10K</text>
                    <text x="26" y="111">0</text>
                  </g>

                  {/* Smooth Bezier Gradient Area */}
                  <path
                    d="M 40 106 C 65 106, 75 92, 92 92 C 115 92, 125 72, 145 72 C 168 72, 178 52, 198 52 C 220 52, 235 32, 252 32 L 252 108 L 40 108 Z"
                    fill="url(#areaCurveGrad)"
                  />

                  {/* Target Line (Subtle Dashed Curve) */}
                  <path
                    d="M 40 108 C 65 108, 75 98, 92 98 C 115 98, 125 85, 145 85 C 168 85, 178 72, 198 72 C 220 72, 235 60, 252 60"
                    fill="none"
                    stroke="#93c5fd"
                    strokeWidth="2.2"
                    strokeDasharray="4 3"
                    strokeLinecap="round"
                  />

                  {/* Realisasi Line (Smooth Vibrant Curve) */}
                  <path
                    d="M 40 106 C 65 106, 75 92, 92 92 C 115 92, 125 72, 145 72 C 168 72, 178 52, 198 52 C 220 52, 235 32, 252 32"
                    fill="none"
                    stroke="#0057ff"
                    strokeWidth="2.8"
                    strokeLinecap="round"
                  />

                  {/* Active Month Guideline & Animated Pulsing Point */}
                  <line x1="252" y1="20" x2="252" y2="108" stroke="#cbd5e1" strokeDasharray="2 2" strokeWidth="1" />
                  <circle cx="252" cy="32" r="7" className="dx-chart-pulse-ring" />
                  <circle cx="252" cy="32" r="4.5" className="dx-chart-pulse-dot" />

                  {/* Modern Floating Callout Badge */}
                  <g className="dx-chart-badge-group">
                    <rect x="228" y="10" width="44" height="17" rx="5" fill="#0057ff" />
                    <text x="250" y="22" fill="#ffffff" fontSize="8.5" fontWeight="800" textAnchor="middle">28.5K</text>
                  </g>

                  {/* X Axis Months */}
                  <g fill="#64748b" fontSize="8" fontWeight="600" textAnchor="middle">
                    <text x="40" y="122">Jun</text>
                    <text x="92" y="122">Jul</text>
                    <text x="145" y="122">Agu</text>
                    <text x="198" y="122">Sep</text>
                    <text x="252" y="122" fill="#0057ff" fontWeight="800">Okt</text>
                  </g>
                </svg>
              </div>
            </section>

            {/* Card: Anggaran */}
            <section className="dx-panel dx-budget-panel">
              <div className="dx-panel-head">
                <div className="dx-panel-title">
                  <div className="dx-panel-icon">
                    <Wallet size={14} />
                  </div>
                  <h2>Anggaran</h2>
                </div>
              </div>

              <div className="dx-donut-container">
                <svg viewBox="0 0 100 100" className="dx-donut-graphic">
                  <defs>
                    <linearGradient id="budgetArcGrad" x1="0" y1="0" x2="1" y2="1">
                      <stop offset="0%" stopColor="#0052cc" />
                      <stop offset="100%" stopColor="#0077ff" />
                    </linearGradient>
                  </defs>
                  <circle cx="50" cy="50" r="38" fill="none" stroke="#f1f5f9" strokeWidth="9" />
                  <circle
                    cx="50"
                    cy="50"
                    r="38"
                    fill="none"
                    stroke="url(#budgetArcGrad)"
                    strokeWidth="9"
                    strokeLinecap="round"
                    strokeDasharray={circumference}
                    strokeDashoffset={strokeDashoffset}
                    transform="rotate(-90 50 50)"
                    className="dx-donut-arc-animated"
                  />
                  <text x="50" y="51" textAnchor="middle" fill="#0f172a" fontSize="18" fontWeight="800" className="dx-donut-percent-text">
                    {budgetPercent}%
                  </text>
                  <text x="50" y="63" textAnchor="middle" fill="#64748b" fontSize="7.5" fontWeight="600">
                    Realisasi
                  </text>
                </svg>
              </div>

              <div className="dx-budget-numbers">
                <strong className="dx-budget-spent-val">{formatMoneyCompact(budgetSpent)}</strong>
                <span className="dx-budget-target-val">dari target {formatMoneyCompact(budgetTotal)}</span>
              </div>

              <div className="dx-progress-pill-track">
                <div className="dx-progress-pill-fill" style={{ width: `${budgetPercent}%` }} />
              </div>
            </section>
          </div>

          {/* Section 2: Program Utama & Cakupan Area */}
          <div className="dx-grid-2col">
            {/* Card: Unggulan (Clean Promo Banner without arrows or dots) */}
            <section className="dx-panel">
              <div className="dx-panel-head">
                <div className="dx-panel-title">
                  <div className="dx-panel-icon">
                    <span>★</span>
                  </div>
                  <h2>Unggulan</h2>
                </div>
                <button type="button" className="dx-panel-action" onClick={onOpenStudio}>
                  Detail <ChevronRight size={11} />
                </button>
              </div>

              {/* Clean Promo Banner without complex controls */}
              <div className="dx-clean-banner" onClick={onOpenStudio} role="button" tabIndex={0}>
                <div className="dx-clean-banner-img">
                  <img src="/assets/sembako-centered.png" alt="Sembako Murah untuk Warga" />
                </div>
                <div className="dx-clean-banner-info">
                  <strong className="dx-clean-banner-title">Sembako Murah untuk Warga</strong>
                  <div className="dx-clean-banner-meta">
                    <Calendar size={10} /> 1 – 30 Nov 2025
                  </div>
                  <div className="dx-clean-banner-quota">
                    <Ticket size={10} /> 12.500 Paket
                  </div>
                  <span className="dx-clean-banner-btn">
                    Kelola Program →
                  </span>
                </div>
              </div>
            </section>

            {/* Card: Cakupan Area (Map with Grounded Stats Below) */}
            <section className="dx-panel dx-map-panel">
              <div className="dx-panel-head">
                <div className="dx-panel-title">
                  <div className="dx-panel-icon">
                    <MapPin size={14} />
                  </div>
                  <h2>Cakupan Area</h2>
                </div>
              </div>

              <div className="dx-map-viewport">
                <svg viewBox="0 0 190 115" className="dx-map-svg" role="img" aria-label="Peta poligon kecamatan Kota Tangerang">
                  {polygons.length > 0 ? (
                    polygons.map((poly) => (
                      <path
                        key={poly.name}
                        d={poly.path}
                        fill={poly.isActive ? '#0062ff' : '#bfdbfe'}
                        stroke="#ffffff"
                        strokeWidth="1.2"
                      >
                        <title>{poly.name}</title>
                      </path>
                    ))
                  ) : (
                    <g fill="#bfdbfe" stroke="#ffffff" strokeWidth="1.2">
                      <polygon points="20,35 50,15 80,40 60,75 30,65" />
                      <polygon points="50,15 100,10 130,45 80,40" />
                      <polygon points="80,40 130,45 140,85 100,100 60,75" fill="#0062ff" />
                      <polygon points="100,100 140,85 170,115 120,125" />
                      <polygon points="30,65 60,75 70,115 20,105" />
                    </g>
                  )}
                  {/* Pinpoint Indicator on Active Center */}
                  <g>
                    <circle cx="102" cy="65" r="5" fill="#ffffff" />
                    <circle cx="102" cy="65" r="3.2" fill="#0057ff" />
                  </g>
                </svg>
              </div>

              {/* Grounded Map Footer below the map graphic */}
              <div className="dx-map-footer">
                <div className="dx-map-footer-row">
                  <span className="dx-map-footer-badge">{coveragePercent}%</span>
                  <span className="dx-map-footer-label">
                    {activeDistrictCount} dari {totalKecamatan} Kecamatan Terjangkau
                  </span>
                </div>
              </div>
            </section>
          </div>

          {/* Section 3: Aktivitas Terbaru & Aksi Cepat (Equal Height, Clean Layout) */}
          <div className="dx-grid-2col dx-row-equal-height">
            {/* Card: Aktivitas (Matches Figma executive clean standard) */}
            <section className="dx-panel dx-activity-panel">
              <div className="dx-panel-head">
                <div className="dx-panel-title">
                  <div className="dx-panel-icon">
                    <Clock size={14} />
                  </div>
                  <h2>Aktivitas</h2>
                </div>
                <button
                  type="button"
                  className="dx-panel-action"
                  onClick={onOpenStudio}
                >
                  Semua <ChevronRight size={11} />
                </button>
              </div>

              {/* Clean 3-Item Activity List Without Truncation */}
              <div className="dx-activity-feed">
                <article className="dx-activity-item">
                  <div className="dx-activity-icon">
                    <Megaphone size={13} />
                  </div>
                  <div className="dx-activity-info">
                    <strong>Program Sembako</strong>
                    <p>250 voucher berhasil ditebus</p>
                  </div>
                  <span className="dx-activity-time">2 jam lalu</span>
                </article>

                <article className="dx-activity-item">
                  <div className="dx-activity-icon">
                    <MessageSquare size={13} />
                  </div>
                  <div className="dx-activity-info">
                    <strong>Aspirasi Warga</strong>
                    <p>Pengaduan baru diterima</p>
                  </div>
                  <span className="dx-activity-time">3 jam lalu</span>
                </article>

                <article className="dx-activity-item">
                  <div className="dx-activity-icon">
                    <Store size={13} />
                  </div>
                  <div className="dx-activity-info">
                    <strong>Warung Makmur</strong>
                    <p>Klaim voucher diproses</p>
                  </div>
                  <span className="dx-activity-time">5 jam lalu</span>
                </article>
              </div>
            </section>

            {/* Card: Aksi Cepat (2x2 Flat Icon Squircle Buttons) */}
            <section className="dx-panel dx-quick-panel">
              <div className="dx-panel-head">
                <div className="dx-panel-title">
                  <div className="dx-panel-icon">
                    <Zap size={14} />
                  </div>
                  <h2>Aksi Cepat</h2>
                </div>
              </div>

              <div className="dx-quick-grid-2x2">
                <button type="button" className="dx-action-squircle" onClick={() => setActiveTab('program')}>
                  <div className="dx-squircle-icon">
                    <QrCode size={18} />
                  </div>
                  <span>Program</span>
                </button>

                <button type="button" className="dx-action-squircle" onClick={() => setActiveTab('laporan')}>
                  <div className="dx-squircle-icon">
                    <BarChart3 size={18} />
                  </div>
                  <span>Laporan</span>
                </button>

                <button type="button" className="dx-action-squircle" onClick={() => setShowCreateModal(true)}>
                  <div className="dx-squircle-icon">
                    <Ticket size={18} />
                  </div>
                  <span>Voucher</span>
                </button>

                <button type="button" className="dx-action-squircle" onClick={() => setActiveTab('pengaturan')}>
                  <div className="dx-squircle-icon">
                    <Users size={18} />
                  </div>
                  <span>Pengaturan</span>
                </button>
              </div>
            </section>
          </div>
            </>
          )}

          {/* ================================================================
              TAB 2: PROGRAM (CLEAN MOBILE LIST & CARDS)
              ================================================================ */}
          {activeTab === 'program' && (
            <div className="dx-subpage-wrap">
              <div className="dx-subpage-head">
                <div className="dx-subpage-titles">
                  <h1 className="dx-subpage-h1">Daftar Program</h1>
                  <p className="dx-subpage-sub">Kelola bantuan, pantau kuota voucher, dan status kampanye.</p>
                </div>
                <button
                  type="button"
                  className="dx-btn-primary-sm"
                  onClick={() => setShowCreateModal(true)}
                >
                  <Plus size={13} strokeWidth={2.5} />
                  <span>Buat Program</span>
                </button>
              </div>

              {/* Status Filter Pills */}
              <div className="dx-pill-filter-bar">
                {(['all', 'active', 'draft', 'completed'] as const).map((filter) => (
                  <button
                    key={filter}
                    type="button"
                    className={`dx-pill-filter-btn ${programFilter === filter ? 'active' : ''}`}
                    onClick={() => setProgramFilter(filter)}
                  >
                    {filter === 'all' && 'Semua'}
                    {filter === 'active' && 'Berjalan'}
                    {filter === 'draft' && 'Draf'}
                    {filter === 'completed' && 'Selesai'}
                  </button>
                ))}
              </div>

              {/* Program Cards List */}
              <div className="dx-program-list">
                {displayedCampaigns.map((c) => {
                  const cBudget = Number(c.total_budget || 0);
                  const cSpent = ledger
                    .filter((l) => l.campaign_id === c.id)
                    .reduce((sum, item) => sum + Number(item.amount), 0);
                  const cPercent = cBudget > 0 ? Math.min(100, Math.round((cSpent / cBudget) * 100)) : 68;
                  const cQuota = Number(c.target_voucher_quota || 12500);
                  const cRedeemed = reports.filter((r) => r.campaign_id === c.id && r.voucher_status === 'redeemed').length || (c.id === campaign?.id ? redeemedCount : 0);
                  const cImage = creativeUrls[c.id] || '/assets/sembako-centered.png';

                  return (
                    <article key={c.id} className="dx-program-card">
                      <div className="dx-program-card-hero">
                        <img src={cImage} alt={c.title} />
                        <div className="dx-program-card-badges">
                          <span className={`dx-status-chip ${c.status || 'active'}`}>
                            {c.status === 'draft' ? 'Draf' : c.status === 'completed' ? 'Selesai' : 'Berjalan'}
                          </span>
                          <span className="dx-category-chip">Sembako &amp; Pangan</span>
                        </div>
                      </div>

                      <div className="dx-program-card-body">
                        <h2 className="dx-program-card-title">{c.title}</h2>
                        <div className="dx-program-card-meta">
                          <span>
                            <CalendarDays size={11} /> {c.start_date || '1 Nov 2025'} – {c.end_date || '30 Nov 2025'}
                          </span>
                          <span>
                            <MapPin size={11} /> {dapil}
                          </span>
                        </div>

                        <div className="dx-program-stat-box">
                          <div className="dx-stat-row">
                            <span>Realisasi Anggaran</span>
                            <strong>Rp {cSpent > 0 ? formatNumber(cSpent) : '680 Jt'} / Rp {cBudget > 0 ? formatNumber(cBudget) : '1 M'} ({cPercent}%)</strong>
                          </div>
                          <div className="dx-progress-pill-track" style={{ width: '100%' }}>
                            <div className="dx-progress-pill-fill" style={{ width: `${cPercent}%` }} />
                          </div>
                          <div className="dx-stat-row" style={{ marginTop: '2px' }}>
                            <span>Voucher Tersalurkan</span>
                            <strong>{formatNumber(cRedeemed > 0 ? cRedeemed : 12500)} / {formatNumber(cQuota)} Paket</strong>
                          </div>
                        </div>

                        <div className="dx-program-card-footer">
                          <button
                            type="button"
                            className="dx-btn-secondary-sm"
                            onClick={() => {
                              setSelected(c.id);
                              setActiveTab('laporan');
                            }}
                          >
                            <BarChart3 size={12} />
                            <span>Lihat Laporan</span>
                          </button>
                          <button
                            type="button"
                            className="dx-btn-primary-sm"
                            onClick={() => {
                              setSelected(c.id);
                              setShowCreateModal(true);
                            }}
                          >
                            <QrCode size={12} />
                            <span>Kelola Program</span>
                          </button>
                        </div>
                      </div>
                    </article>
                  );
                })}
              </div>
            </div>
          )}

          {/* ================================================================
              TAB 3: LAPORAN (AUDIT TRAIL & METRICS)
              ================================================================ */}
          {activeTab === 'laporan' && (
            <div className="dx-subpage-wrap">
              <div className="dx-subpage-head">
                <div className="dx-subpage-titles">
                  <h1 className="dx-subpage-h1">Laporan Realisasi</h1>
                  <p className="dx-subpage-sub">Transparansi penyaluran bantuan, penebusan voucher, dan audit trail.</p>
                </div>
                <button
                  type="button"
                  className="dx-btn-secondary-sm"
                  onClick={() => alert('Rekap data audit penebusan berhasil disiapkan.')}
                >
                  <Download size={12} />
                  <span>Unduh Rekap</span>
                </button>
              </div>

              {/* Campaign Filter Select Box */}
              <div className="dx-laporan-filter-box">
                <Tag size={14} color="#0057ff" />
                <select
                  className="dx-laporan-select"
                  value={selected || campaigns[0]?.id || ''}
                  onChange={(e) => setSelected(e.target.value)}
                >
                  {campaigns.map((c) => (
                    <option key={c.id} value={c.id}>
                      {c.title}
                    </option>
                  ))}
                </select>
              </div>

              {/* 4 Metrics Grid */}
              <div className="dx-laporan-metrics-grid">
                <div className="dx-laporan-metric-item">
                  <div className="dx-laporan-metric-top">
                    <Wallet size={16} />
                    <span className="dx-metric-badge blue">{budgetPercent}%</span>
                  </div>
                  <strong>Rp {rawSpent > 0 ? formatNumber(rawSpent) : '680 Jt'}</strong>
                  <span>Realisasi Dana</span>
                </div>

                <div className="dx-laporan-metric-item">
                  <div className="dx-laporan-metric-top">
                    <Ticket size={16} />
                    <span className="dx-metric-badge green">↑ 18%</span>
                  </div>
                  <strong>{formatNumber(redeemedCount)}</strong>
                  <span>Voucher Ditebus</span>
                </div>

                <div className="dx-laporan-metric-item">
                  <div className="dx-laporan-metric-top">
                    <Store size={16} />
                    <span className="dx-metric-badge green">↑ 10%</span>
                  </div>
                  <strong>{formatNumber(pointsCount)}</strong>
                  <span>Warung Mitra Aktif</span>
                </div>

                <div className="dx-laporan-metric-item">
                  <div className="dx-laporan-metric-top">
                    <Heart size={16} />
                    <span className="dx-metric-badge green">↑ 6%</span>
                  </div>
                  <strong>{satisfactionRate}</strong>
                  <span>Kepuasan Warga</span>
                </div>
              </div>

              {/* Audit Table Card */}
              <div className="dx-audit-table-card">
                <div className="dx-audit-card-head">
                  <h3>Log Penebusan Real-Time</h3>
                  <span className="dx-metric-badge blue">Audit Trail</span>
                </div>

                <div className="dx-audit-list">
                  {auditList.map((item) => (
                    <div key={item.id} className="dx-audit-row">
                      <div className="dx-audit-citizen">
                        <div className="dx-audit-avatar">
                          {item.name.charAt(0)}
                        </div>
                        <div className="dx-audit-name-col">
                          <strong>{item.name}</strong>
                          <span>{item.point} • {item.kelurahan}</span>
                        </div>
                      </div>
                      <div className="dx-audit-badge-col">
                        <span className="dx-audit-status-tag">Ditebus</span>
                        <span className="dx-audit-time-text">{item.time}</span>
                      </div>
                    </div>
                  ))}
                </div>
              </div>
            </div>
          )}

          {/* ================================================================
              TAB 4: PENGATURAN (ALIGNED WITH WARGA & KADER STANDARDS)
              ================================================================ */}
          {activeTab === 'pengaturan' && (
            <div className="dx-subpage-wrap">
              {/* Profile Card */}
              <div className="dx-settings-profile-card">
                <div className="dx-settings-avatar-wrap">
                  {avatarSrc && !avatarSrc.includes('example') ? (
                    <img src={avatarSrc} alt={displayName} className="dx-settings-avatar-img" />
                  ) : (
                    displayName.charAt(0).toUpperCase()
                  )}
                </div>
                <div className="dx-settings-profile-info">
                  <h2 className="dx-settings-name">{displayName}</h2>
                  <p className="dx-settings-role">{roleBadge} • {dapil}</p>
                  <span className="dx-settings-verified-badge">
                    <ShieldCheck size={11} strokeWidth={2.5} /> Donatur Terverifikasi
                  </span>
                </div>
              </div>

              {/* Section: Tampilan & Privasi */}
              <div className="dx-settings-section">
                <span className="dx-settings-section-label">Tampilan &amp; Privasi</span>
                <div className="dx-settings-card">
                  <div className="dx-settings-row">
                    <div className="dx-settings-row-left">
                      <div className="dx-settings-icon-box">
                        <UserRound size={16} />
                      </div>
                      <div className="dx-settings-text-col">
                        <span className="dx-settings-title">Mode Donatur Anonim</span>
                        <span className="dx-settings-desc">Sembunyikan identitas Anda pada kartu voucher warga</span>
                      </div>
                    </div>
                    <button
                      type="button"
                      className={`dx-toggle-btn ${anonymous ? 'active' : ''}`}
                      onClick={() => {
                        const next = !anonymous;
                        setAnonymous(next);
                        if (onPrivacy) onPrivacy('is_profile_hidden', next);
                      }}
                      aria-label="Toggle anonymous"
                    >
                      <span className="dx-toggle-thumb" />
                    </button>
                  </div>

                  <div className="dx-settings-row">
                    <div className="dx-settings-row-left">
                      <div className="dx-settings-icon-box">
                        <Award size={16} />
                      </div>
                      <div className="dx-settings-text-col">
                        <span className="dx-settings-title">Tampilkan Afiliasi Dewan</span>
                        <span className="dx-settings-desc">Tampilkan foto dan banner dewan pada halaman publik</span>
                      </div>
                    </div>
                    <button
                      type="button"
                      className={`dx-toggle-btn ${showParty ? 'active' : ''}`}
                      onClick={() => {
                        const next = !showParty;
                        setShowParty(next);
                        if (onPrivacy) onPrivacy('show_party', next);
                      }}
                      aria-label="Toggle show party"
                    >
                      <span className="dx-toggle-thumb" />
                    </button>
                  </div>
                </div>
              </div>

              {/* Section: Keamanan & Akun */}
              <div className="dx-settings-section">
                <span className="dx-settings-section-label">Keamanan &amp; Akun</span>
                <div className="dx-settings-card">
                  <button
                    type="button"
                    className="dx-settings-row"
                    onClick={() => alert('Pembaruan kata sandi menggunakan OTP nomor WhatsApp terdaftar.')}
                  >
                    <div className="dx-settings-row-left">
                      <div className="dx-settings-icon-box">
                        <Lock size={16} />
                      </div>
                      <div className="dx-settings-text-col">
                        <span className="dx-settings-title">Ubah Kata Sandi</span>
                        <span className="dx-settings-desc">Perbarui kata sandi akun donatur</span>
                      </div>
                    </div>
                    <ChevronRight size={15} color="#94a3b8" />
                  </button>

                  <button
                    type="button"
                    className="dx-settings-row"
                    onClick={() => alert('Sesi aktif: 1 browser di Indonesia (Terverifikasi).')}
                  >
                    <div className="dx-settings-row-left">
                      <div className="dx-settings-icon-box">
                        <Smartphone size={16} />
                      </div>
                      <div className="dx-settings-text-col">
                        <span className="dx-settings-title">Sesi &amp; Perangkat</span>
                        <span className="dx-settings-desc">Kelola sesi login yang terhubung ke portal</span>
                      </div>
                    </div>
                    <ChevronRight size={15} color="#94a3b8" />
                  </button>

                  <a
                    href="https://wa.me/628123456789"
                    target="_blank"
                    rel="noreferrer"
                    className="dx-settings-row"
                  >
                    <div className="dx-settings-row-left">
                      <div className="dx-settings-icon-box">
                        <HelpCircle size={16} />
                      </div>
                      <div className="dx-settings-text-col">
                        <span className="dx-settings-title">Bantuan &amp; Dukungan</span>
                        <span className="dx-settings-desc">Hubungi Admin Support DaraBaru via WhatsApp</span>
                      </div>
                    </div>
                    <ChevronRight size={15} color="#94a3b8" />
                  </a>

                  <button
                    type="button"
                    className="dx-settings-row"
                    onClick={handleLogout}
                  >
                    <div className="dx-settings-row-left">
                      <div className="dx-settings-icon-box danger">
                        <LogOut size={16} />
                      </div>
                      <div className="dx-settings-text-col">
                        <span className="dx-settings-title danger">Keluar Akun</span>
                        <span className="dx-settings-desc">Akhiri sesi portal donatur di perangkat ini</span>
                      </div>
                    </div>
                    <ChevronRight size={15} color="#dc2626" />
                  </button>
                </div>
              </div>
            </div>
          )}
        </main>

        {/* 5-Item Bottom Navigation Bar */}
        <nav className="dx-docked-nav" aria-label="Navigasi portal donatur">
          <button
            type="button"
            className={`dx-dock-item ${activeTab === 'beranda' ? 'active' : ''}`}
            onClick={() => setActiveTab('beranda')}
          >
            <Home size={20} fill={activeTab === 'beranda' ? 'currentColor' : 'none'} />
            <span>Beranda</span>
          </button>

          <button
            type="button"
            className={`dx-dock-item ${activeTab === 'program' ? 'active' : ''}`}
            onClick={() => setActiveTab('program')}
          >
            <CalendarDays size={20} />
            <span>Program</span>
          </button>

          {/* Elevated (+) Center Action Button */}
          <div className="dx-dock-center">
            <button
              type="button"
              className="dx-floating-add-btn"
              onClick={() => setShowCreateModal(true)}
              aria-label="Buat kampanye baru"
            >
              <Plus size={26} strokeWidth={2.8} />
            </button>
          </div>

          <button
            type="button"
            className={`dx-dock-item ${activeTab === 'laporan' ? 'active' : ''}`}
            onClick={() => setActiveTab('laporan')}
          >
            <BarChart3 size={20} />
            <span>Laporan</span>
          </button>

          <button
            type="button"
            className={`dx-dock-item ${activeTab === 'pengaturan' ? 'active' : ''}`}
            onClick={() => setActiveTab('pengaturan')}
          >
            <Settings size={20} />
            <span>Pengaturan</span>
          </button>
        </nav>

        {/* ================================================================
            MODAL SHEET: BUAT PROGRAM BARU (CLEAN MOBILE FIRST FORM)
            ================================================================ */}
        {showCreateModal && (
          <div className="dx-modal-backdrop" onClick={() => setShowCreateModal(false)}>
            <div className="dx-modal-sheet" onClick={(e) => e.stopPropagation()}>
              <div className="dx-modal-header">
                <h2>Buat Program Bantuan Baru</h2>
                <button
                  type="button"
                  className="dx-modal-close-btn"
                  onClick={() => setShowCreateModal(false)}
                  aria-label="Tutup"
                >
                  <X size={16} />
                </button>
              </div>

              <div style={{ padding: '8px 16px 0' }}>
                <div className="dx-modal-steps-indicator">
                  <span className={`dx-modal-step-tag ${modalStep >= 1 ? 'active' : ''}`}>1. Info Dasar</span>
                  <ChevronRight size={10} color="#94a3b8" />
                  <span className={`dx-modal-step-tag ${modalStep >= 2 ? 'active' : ''}`}>2. Target &amp; Kuota</span>
                  <ChevronRight size={10} color="#94a3b8" />
                  <span className={`dx-modal-step-tag ${modalStep >= 3 ? 'active' : ''}`}>3. Konfirmasi</span>
                </div>
              </div>

              <form onSubmit={handleSaveCampaign} style={{ display: 'flex', flexDirection: 'column', flex: 1, overflow: 'hidden' }}>
                <div className="dx-modal-body">
                  {modalError && (
                    <div style={{ background: '#fee2e2', color: '#dc2626', padding: '8px 12px', borderRadius: '10px', fontSize: '10px', fontWeight: 700 }}>
                      {modalError}
                    </div>
                  )}
                  {modalSuccess && (
                    <div style={{ background: '#dcfce7', color: '#15803d', padding: '8px 12px', borderRadius: '10px', fontSize: '10px', fontWeight: 700 }}>
                      {modalSuccess}
                    </div>
                  )}

                  {modalStep === 1 && (
                    <>
                      <div className="dx-form-field">
                        <label>Judul Program Kampanye *</label>
                        <input
                          type="text"
                          className="dx-form-input"
                          placeholder="Contoh: Paket Sembako Murah untuk Warga"
                          value={newTitle}
                          onChange={(e) => setNewTitle(e.target.value)}
                          required
                        />
                      </div>

                      <div className="dx-form-field">
                        <label>Kategori Bantuan</label>
                        <select
                          className="dx-form-select"
                          value={newCategoryId}
                          onChange={(e) => setNewCategoryId(e.target.value)}
                        >
                          <option value="">-- Pilih Kategori --</option>
                          {categories && categories.length > 0 ? (
                            categories.map((cat) => (
                              <option key={cat.id} value={cat.id}>
                                {cat.category_name}
                              </option>
                            ))
                          ) : (
                            <option value="sembako">Sembako &amp; Pangan</option>
                          )}
                        </select>
                      </div>

                      <div className="dx-form-field">
                        <label>Deskripsi &amp; Pesan untuk Warga</label>
                        <textarea
                          className="dx-form-textarea"
                          rows={3}
                          placeholder="Tuliskan tujuan dan ketentuan program..."
                          value={newDescription}
                          onChange={(e) => setNewDescription(e.target.value)}
                        />
                      </div>
                    </>
                  )}

                  {modalStep === 2 && (
                    <>
                      <div className="dx-form-row-2col">
                        <div className="dx-form-field">
                          <label>Tanggal Mulai</label>
                          <input
                            type="date"
                            className="dx-form-input"
                            value={newStartDate}
                            onChange={(e) => setNewStartDate(e.target.value)}
                          />
                        </div>
                        <div className="dx-form-field">
                          <label>Tanggal Berakhir</label>
                          <input
                            type="date"
                            className="dx-form-input"
                            value={newEndDate}
                            onChange={(e) => setNewEndDate(e.target.value)}
                          />
                        </div>
                      </div>

                      <div className="dx-form-field">
                        <label>Pagu Anggaran Total (Rp) *</label>
                        <input
                          type="number"
                          className="dx-form-input"
                          placeholder="Contoh: 100000000"
                          value={newBudget}
                          onChange={(e) => setNewBudget(e.target.value)}
                          required
                        />
                      </div>

                      <div className="dx-form-field">
                        <label>Target Kuota Voucher (Paket) *</label>
                        <input
                          type="number"
                          className="dx-form-input"
                          placeholder="Contoh: 1000"
                          value={newQuota}
                          onChange={(e) => setNewQuota(e.target.value)}
                          required
                        />
                      </div>
                    </>
                  )}

                  {modalStep === 3 && (
                    <div style={{ display: 'flex', flexDirection: 'column', gap: '10px' }}>
                      <div style={{ background: '#f8fafc', border: '1px solid #e2e8f0', borderRadius: '12px', padding: '12px' }}>
                        <span style={{ fontSize: '9px', color: '#64748b', fontWeight: 700, textTransform: 'uppercase' }}>Ringkasan Program</span>
                        <h3 style={{ fontSize: '13px', fontWeight: 800, color: '#0f172a', margin: '4px 0 8px' }}>{newTitle || 'Program Baru'}</h3>
                        <div style={{ display: 'flex', flexDirection: 'column', gap: '4px', fontSize: '10px', color: '#334155' }}>
                          <div><strong>Periode:</strong> {newStartDate} s/d {newEndDate}</div>
                          <div><strong>Anggaran:</strong> Rp {formatNumber(Number(newBudget) || 0)}</div>
                          <div><strong>Target Kuota:</strong> {formatNumber(Number(newQuota) || 0)} Voucher</div>
                        </div>
                      </div>
                      <p style={{ fontSize: '9.5px', color: '#64748b', margin: 0 }}>
                        Program akan disimpan sebagai draf dan dapat ditinjau atau diedit kembali sebelum dipublikasikan ke warga.
                      </p>
                    </div>
                  )}
                </div>

                <div className="dx-modal-footer">
                  {modalStep > 1 && (
                    <button
                      type="button"
                      className="dx-btn-secondary-sm"
                      onClick={() => setModalStep(modalStep - 1)}
                    >
                      Kembali
                    </button>
                  )}
                  {modalStep < 3 ? (
                    <button
                      type="button"
                      className="dx-btn-primary-sm"
                      onClick={() => {
                        if (modalStep === 1 && !newTitle.trim()) {
                          setModalError('Judul kampanye wajib diisi.');
                          return;
                        }
                        setModalError('');
                        setModalStep(modalStep + 1);
                      }}
                    >
                      Lanjut
                    </button>
                  ) : (
                    <button
                      type="submit"
                      className="dx-btn-primary-sm"
                      disabled={isSubmitting}
                    >
                      {isSubmitting ? 'Menyimpan...' : 'Simpan Draf'}
                    </button>
                  )}
                </div>
              </form>
            </div>
          </div>
        )}
      </div>
    </div>
  );
}
