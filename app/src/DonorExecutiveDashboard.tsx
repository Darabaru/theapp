import { useEffect, useMemo, useState } from 'react';
import {
  BarChart3,
  Bell,
  Calendar,
  CalendarDays,
  ChevronDown,
  ChevronLeft,
  ChevronRight,
  Clock,
  Heart,
  Home,
  MapPin,
  Megaphone,
  MessageSquare,
  Plus,
  QrCode,
  Settings,
  Store,
  Tag,
  Ticket,
  Users,
  Wallet,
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

// Featured Programs for Real Carousel Pagination
const FEATURED_SLIDES = [
  {
    id: 'sembako-2025',
    title: 'Sembako Murah untuk Warga',
    period: '1 – 30 Nov 2025',
    image: '/assets/program-groceries.png',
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

// Activity Feed Mockup for Real Pagination & Filter
const ALL_ACTIVITIES = [
  { id: 1, type: 'voucher', title: 'Program Sembako', desc: '250 voucher ditebus di Cipondoh', time: '2 jam lalu' },
  { id: 2, type: 'aspirasi', title: 'Aspirasi Warga', desc: 'Pengaduan kuota bantuan RT 03 diterima', time: '3 jam lalu' },
  { id: 3, type: 'merchant', title: 'Merchant Warung Makmur', desc: 'Klaim pembayaran voucher diproses', time: '5 jam lalu' },
  { id: 4, type: 'voucher', title: 'Program Sembako', desc: '180 voucher ditebus di Poris Plawad', time: '7 jam lalu' },
  { id: 5, type: 'aspirasi', title: 'Aspirasi Warga', desc: 'Usulan penambahan pos layanan RW 05', time: '1 hari lalu' },
  { id: 6, type: 'merchant', title: 'Merchant Toko Berkah', desc: 'Verifikasi outlet mitra disetujui', time: '1 hari lalu' },
];

export function DonorExecutiveDashboard({
  profile,
  campaigns,
  selected,
  setSelected,
  reports,
  points: _points,
  ledger,
  proofUrls: _proofUrls,
  creativeUrls: _creativeUrls,
  error: _error,
  onPrivacy: _onPrivacy,
  onOpenStudio,
}: {
  profile: Profile | null;
  campaigns: Campaign[];
  selected: string;
  setSelected: (value: string) => void;
  reports: Report[];
  points: Point[];
  ledger: Ledger[];
  proofUrls: Record<string, string>;
  creativeUrls: Record<string, string>;
  error: string;
  onPrivacy: (field: 'show_party' | 'is_profile_hidden', value: boolean) => void;
  onOpenStudio: () => void;
}) {
  const [activeTab, setActiveTab] = useState<'beranda' | 'program' | 'laporan' | 'pengaturan'>('beranda');

  // Interactive Carousel State for Program Unggulan
  const [currentSlide, setCurrentSlide] = useState(0);

  // Interactive Activity Feed State: Filter & Pagination
  const [activityFilter, setActivityFilter] = useState<'all' | 'voucher' | 'aspirasi' | 'merchant'>('all');
  const [activityPage, setActivityPage] = useState(1);
  const itemsPerPage = 3;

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

  // Filtered & Paginated Activities
  const filteredActivities = useMemo(() => {
    if (activityFilter === 'all') return ALL_ACTIVITIES;
    return ALL_ACTIVITIES.filter((a) => a.type === activityFilter);
  }, [activityFilter]);

  const totalActivityPages = Math.ceil(filteredActivities.length / itemsPerPage);
  const displayedActivities = filteredActivities.slice(
    (activityPage - 1) * itemsPerPage,
    activityPage * itemsPerPage
  );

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
          {/* Executive Hero Banner Card */}
          <section className="dx-hero-banner">
            <div className="dx-hero-inner">
              <div className="dx-hero-avatar-wrap">
                <img src={avatarSrc} alt={displayName} className="dx-hero-avatar-img" />
              </div>

              <div className="dx-hero-text">
                <div className="dx-hero-badge">
                  <span>★</span> {roleBadge}
                </div>
                <h1 className="dx-hero-name">{displayName}</h1>
                <p className="dx-hero-sub">{dapil}</p>
                <p className="dx-hero-quote">“{motto}”</p>
                <button type="button" className="dx-hero-btn" onClick={onOpenStudio}>
                  Lihat Profil <ChevronRight size={14} />
                </button>
              </div>
            </div>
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

                  {/* Active Month Guideline & Point */}
                  <line x1="252" y1="20" x2="252" y2="108" stroke="#cbd5e1" strokeDasharray="2 2" strokeWidth="1" />
                  <circle cx="252" cy="32" r="7" fill="#0057ff" fillOpacity="0.18" />
                  <circle cx="252" cy="32" r="4.5" fill="#ffffff" stroke="#0057ff" strokeWidth="2.5" />

                  {/* Modern Floating Callout Badge */}
                  <rect x="228" y="10" width="44" height="17" rx="5" fill="#0057ff" />
                  <text x="250" y="22" fill="#ffffff" fontSize="8.5" fontWeight="800" textAnchor="middle">28.5K</text>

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
                  />
                  <text x="50" y="51" textAnchor="middle" fill="#0f172a" fontSize="18" fontWeight="800">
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
                  <img src="/assets/program-groceries.png" alt="Sembako Murah untuk Warga" />
                  <span className="dx-slide-status-badge">Berjalan</span>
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

          {/* Section 3: Aktivitas Terbaru & Aksi Cepat */}
          <div className="dx-grid-2col">
            {/* Card: Aktivitas (With Real Filter & Real Pagination) */}
            <section className="dx-panel">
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
                  onClick={() => setActivityFilter('all')}
                >
                  Semua <ChevronRight size={11} />
                </button>
              </div>

              {/* Filter Tabs */}
              <div className="dx-filter-bar" role="tablist">
                <button
                  type="button"
                  className={`dx-filter-chip ${activityFilter === 'all' ? 'active' : ''}`}
                  onClick={() => {
                    setActivityFilter('all');
                    setActivityPage(1);
                  }}
                >
                  Semua
                </button>
                <button
                  type="button"
                  className={`dx-filter-chip ${activityFilter === 'voucher' ? 'active' : ''}`}
                  onClick={() => {
                    setActivityFilter('voucher');
                    setActivityPage(1);
                  }}
                >
                  Voucher
                </button>
                <button
                  type="button"
                  className={`dx-filter-chip ${activityFilter === 'aspirasi' ? 'active' : ''}`}
                  onClick={() => {
                    setActivityFilter('aspirasi');
                    setActivityPage(1);
                  }}
                >
                  Aspirasi
                </button>
                <button
                  type="button"
                  className={`dx-filter-chip ${activityFilter === 'merchant' ? 'active' : ''}`}
                  onClick={() => {
                    setActivityFilter('merchant');
                    setActivityPage(1);
                  }}
                >
                  Warung
                </button>
              </div>

              {/* Paginated Activity List */}
              <div className="dx-activity-feed">
                {displayedActivities.map((act) => (
                  <article key={act.id} className="dx-activity-item">
                    <div className="dx-activity-icon">
                      {act.type === 'voucher' ? (
                        <Megaphone size={13} />
                      ) : act.type === 'aspirasi' ? (
                        <MessageSquare size={13} />
                      ) : (
                        <Store size={13} />
                      )}
                    </div>
                    <div className="dx-activity-info">
                      <strong>{act.title}</strong>
                      <p>{act.desc}</p>
                    </div>
                    <span className="dx-activity-time">{act.time}</span>
                  </article>
                ))}
              </div>

              {/* Pagination Controls */}
              {totalActivityPages > 1 && (
                <div className="dx-pagination-bar">
                  <button
                    type="button"
                    className="dx-pag-btn"
                    disabled={activityPage === 1}
                    onClick={() => setActivityPage((p) => Math.max(1, p - 1))}
                  >
                    ← Sebelumnya
                  </button>
                  <span className="dx-pag-info">
                    Hal {activityPage} dari {totalActivityPages}
                  </span>
                  <button
                    type="button"
                    className="dx-pag-btn"
                    disabled={activityPage === totalActivityPages}
                    onClick={() => setActivityPage((p) => Math.min(totalActivityPages, p + 1))}
                  >
                    Selanjutnya →
                  </button>
                </div>
              )}
            </section>

            {/* Card: Aksi Cepat (2x2 Flat Icon Squircle Buttons) */}
            <section className="dx-panel">
              <div className="dx-panel-head">
                <div className="dx-panel-title">
                  <div className="dx-panel-icon">
                    <Zap size={14} />
                  </div>
                  <h2>Aksi Cepat</h2>
                </div>
              </div>

              <div className="dx-quick-grid-2x2">
                <button type="button" className="dx-action-squircle" onClick={onOpenStudio}>
                  <div className="dx-squircle-icon">
                    <QrCode size={18} />
                  </div>
                  <span>Program</span>
                </button>

                <button type="button" className="dx-action-squircle" onClick={onOpenStudio}>
                  <div className="dx-squircle-icon">
                    <BarChart3 size={18} />
                  </div>
                  <span>Laporan</span>
                </button>

                <button type="button" className="dx-action-squircle" onClick={onOpenStudio}>
                  <div className="dx-squircle-icon">
                    <Ticket size={18} />
                  </div>
                  <span>Voucher</span>
                </button>

                <button type="button" className="dx-action-squircle" onClick={onOpenStudio}>
                  <div className="dx-squircle-icon">
                    <Users size={18} />
                  </div>
                  <span>Tim</span>
                </button>
              </div>
            </section>
          </div>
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
            onClick={() => {
              setActiveTab('program');
              onOpenStudio();
            }}
          >
            <CalendarDays size={20} />
            <span>Program</span>
          </button>

          {/* Elevated (+) Center Action Button */}
          <div className="dx-dock-center">
            <button
              type="button"
              className="dx-floating-add-btn"
              onClick={onOpenStudio}
              aria-label="Buat kampanye baru"
            >
              <Plus size={26} strokeWidth={2.8} />
            </button>
          </div>

          <button
            type="button"
            className={`dx-dock-item ${activeTab === 'laporan' ? 'active' : ''}`}
            onClick={() => {
              setActiveTab('laporan');
              onOpenStudio();
            }}
          >
            <BarChart3 size={20} />
            <span>Laporan</span>
          </button>

          <button
            type="button"
            className={`dx-dock-item ${activeTab === 'pengaturan' ? 'active' : ''}`}
            onClick={() => {
              setActiveTab('pengaturan');
              onOpenStudio();
            }}
          >
            <Settings size={20} />
            <span>Pengaturan</span>
          </button>
        </nav>
      </div>
    </div>
  );
}
