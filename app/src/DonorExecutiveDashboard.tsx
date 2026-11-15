import { useEffect, useMemo, useState } from 'react';
import {
  BarChart3,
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
      ((p[0] - minX) / (maxX - minX)) * 170 + 10,
      ((maxY - p[1]) / (maxY - minY)) * 120 + 8,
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
      const isCentral = i === 4 || i === 5 || i === 7;
      return {
        name: feature.properties.name,
        path,
        isActive: isCentral,
      };
    });
  }, [geo]);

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
        {/* Clean Web/PWA App Header (NO fake iOS status bar!) */}
        <header className="dx-app-header">
          <div className="dx-header-brand">
            <div className="dx-brand-symbol">
              <img src="/assets/symbol.png" alt="DaraBaru" />
            </div>
            <div className="dx-brand-text">
              <strong>DaraBaru</strong>
              <small>Bersama Untuk Warga</small>
            </div>
          </div>

          <div className="dx-header-actions">
            <button type="button" className="dx-icon-btn dx-bell-btn" aria-label="Notifikasi">
              <svg width="20" height="20" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round">
                <path d="M18 8A6 6 0 0 0 6 8c0 7-3 9-3 9h18s-3-2-3-9" />
                <path d="M13.73 21a2 2 0 0 1-3.46 0" />
              </svg>
              <span className="dx-notification-badge">1</span>
            </button>

            <div className="dx-avatar-menu">
              <img src={avatarSrc} alt={displayName} className="dx-header-avatar" />
              <ChevronDown size={14} className="dx-chevron-muted" />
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

          {/* Integrated Program Toolbar (Conceptually Grounded) */}
          <div className="dx-toolbar-card">
            <div className="dx-toolbar-label">
              <Tag size={14} className="dx-toolbar-icon" />
              <span>Program yang dilaporkan:</span>
            </div>
            <div className="dx-toolbar-select-box">
              <select
                aria-label="Pilih kampanye"
                value={selected}
                onChange={(e) => setSelected(e.target.value)}
                className="dx-toolbar-select"
              >
                {campaigns.length > 0 ? (
                  campaigns.map((c) => (
                    <option key={c.id} value={c.id}>
                      {c.title}
                    </option>
                  ))
                ) : (
                  <option value="default">Sembako Murah untuk Warga</option>
                )}
              </select>
              <ChevronDown size={14} className="dx-toolbar-chevron" />
            </div>
          </div>

          {/* 4 Stat Cards (2x2 Balanced Grid so text never crushes!) */}
          <section className="dx-metrics-grid" aria-label="Statistik Program">
            <article className="dx-metric-card">
              <div className="dx-metric-top">
                <div className="dx-metric-icon-box">
                  <Users size={18} />
                </div>
                <span className="dx-metric-badge green">↑ 12%</span>
              </div>
              <strong className="dx-metric-number">{formatNumber(claimedCount)}</strong>
              <span className="dx-metric-label">Konstituen Terjangkau</span>
            </article>

            <article className="dx-metric-card">
              <div className="dx-metric-top">
                <div className="dx-metric-icon-box">
                  <Ticket size={18} />
                </div>
                <span className="dx-metric-badge green">↑ 18%</span>
              </div>
              <strong className="dx-metric-number">{formatNumber(redeemedCount)}</strong>
              <span className="dx-metric-label">Voucher Tersalurkan</span>
            </article>

            <article className="dx-metric-card">
              <div className="dx-metric-top">
                <div className="dx-metric-icon-box">
                  <Store size={18} />
                </div>
                <span className="dx-metric-badge green">↑ 10%</span>
              </div>
              <strong className="dx-metric-number">{formatNumber(pointsCount)}</strong>
              <span className="dx-metric-label">Warung Mitra</span>
            </article>

            <article className="dx-metric-card">
              <div className="dx-metric-top">
                <div className="dx-metric-icon-box">
                  <Heart size={18} fill="currentColor" />
                </div>
                <span className="dx-metric-badge green">↑ 6%</span>
              </div>
              <strong className="dx-metric-number">{satisfactionRate}</strong>
              <span className="dx-metric-label">Tingkat Kepuasan Warga</span>
            </article>
          </section>

          {/* Section 1: Performa & Realisasi (Side-by-side on desktop, stacked on mobile) */}
          <div className="dx-grid-2col">
            {/* Card: Performa Program */}
            <section className="dx-panel">
              <div className="dx-panel-head">
                <div className="dx-panel-title">
                  <div className="dx-panel-icon">
                    <BarChart3 size={16} />
                  </div>
                  <h2>Performa Program</h2>
                </div>
                <button type="button" className="dx-panel-action" onClick={onOpenStudio}>
                  Lihat Detail <ChevronRight size={13} />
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
                <svg viewBox="0 0 280 135" className="dx-chart-svg" role="img" aria-label="Grafik target dan realisasi program">
                  <defs>
                    <linearGradient id="curveFill" x1="0" y1="0" x2="0" y2="1">
                      <stop offset="0%" stopColor="#0062ff" stopOpacity="0.2" />
                      <stop offset="100%" stopColor="#0062ff" stopOpacity="0.0" />
                    </linearGradient>
                  </defs>

                  {/* Grid Lines */}
                  <g stroke="#f1f5f9" strokeDasharray="3 3" strokeWidth="1">
                    <line x1="32" y1="20" x2="270" y2="20" />
                    <line x1="32" y1="50" x2="270" y2="50" />
                    <line x1="32" y1="80" x2="270" y2="80" />
                    <line x1="32" y1="110" x2="270" y2="110" />
                  </g>

                  {/* Y Axis Labels */}
                  <g fill="#94a3b8" fontSize="8" fontWeight="600" textAnchor="end">
                    <text x="26" y="23">30K</text>
                    <text x="26" y="53">20K</text>
                    <text x="26" y="83">10K</text>
                    <text x="26" y="113">0</text>
                  </g>

                  {/* Gradient Area */}
                  <path d="M 45 102 L 98 90 L 152 74 L 206 56 L 260 38 L 260 110 L 45 110 Z" fill="url(#curveFill)" />

                  {/* Target Line */}
                  <path d="M 45 106 L 98 98 L 152 87 L 206 76 L 260 65" fill="none" stroke="#93c5fd" strokeWidth="2.5" strokeLinecap="round" />

                  {/* Realisasi Line */}
                  <path d="M 45 102 L 98 90 L 152 74 L 206 56 L 260 38" fill="none" stroke="#0057ff" strokeWidth="2.8" strokeLinecap="round" />

                  {/* Dots */}
                  {[[45, 106], [98, 98], [152, 87], [206, 76], [260, 65]].map(([cx, cy], i) => (
                    <circle key={`t-${i}`} cx={cx} cy={cy} r="3" fill="#93c5fd" />
                  ))}
                  {[[45, 102], [98, 90], [152, 74], [206, 56], [260, 38]].map(([cx, cy], i) => (
                    <circle key={`r-${i}`} cx={cx} cy={cy} r="3.2" fill="#0057ff" />
                  ))}

                  {/* Endpoint Badges */}
                  <rect x="236" y="25" width="34" height="15" rx="4" fill="#0057ff" />
                  <text x="253" y="36" fill="#ffffff" fontSize="8" fontWeight="700" textAnchor="middle">28.5K</text>

                  <rect x="236" y="56" width="34" height="15" rx="4" fill="#93c5fd" />
                  <text x="253" y="67" fill="#0f2942" fontSize="8" fontWeight="700" textAnchor="middle">24.1K</text>

                  {/* X Axis Months */}
                  <g fill="#64748b" fontSize="8" fontWeight="600" textAnchor="middle">
                    <text x="45" y="125">Jun</text>
                    <text x="98" y="125">Jul</text>
                    <text x="152" y="125">Agu</text>
                    <text x="206" y="125">Sep</text>
                    <text x="260" y="125">Okt</text>
                  </g>
                </svg>
              </div>
            </section>

            {/* Card: Realisasi Anggaran */}
            <section className="dx-panel dx-budget-panel">
              <div className="dx-panel-head">
                <div className="dx-panel-title">
                  <div className="dx-panel-icon">
                    <Wallet size={16} />
                  </div>
                  <h2>Realisasi Anggaran</h2>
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
                  <circle cx="50" cy="50" r="38" fill="none" stroke="#e8f1fd" strokeWidth="10" />
                  <circle
                    cx="50"
                    cy="50"
                    r="38"
                    fill="none"
                    stroke="url(#budgetArcGrad)"
                    strokeWidth="10"
                    strokeLinecap="round"
                    strokeDasharray={circumference}
                    strokeDashoffset={strokeDashoffset}
                    transform="rotate(-90 50 50)"
                  />
                  <text x="50" y="56" textAnchor="middle" fill="#0f172a" fontSize="19" fontWeight="800">
                    {budgetPercent}%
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

          {/* Section 2: Program Unggulan & Peta Cakupan */}
          <div className="dx-grid-2col">
            {/* Card: Program Unggulan (With REAL Interactive Pagination) */}
            <section className="dx-panel">
              <div className="dx-panel-head">
                <div className="dx-panel-title">
                  <div className="dx-panel-icon">
                    <span>★</span>
                  </div>
                  <h2>Program Unggulan</h2>
                </div>
                <div className="dx-carousel-controls">
                  <button
                    type="button"
                    className="dx-carousel-arrow"
                    onClick={() => setCurrentSlide((prev) => (prev > 0 ? prev - 1 : FEATURED_SLIDES.length - 1))}
                    aria-label="Program sebelumnya"
                  >
                    <ChevronLeft size={14} />
                  </button>
                  <button
                    type="button"
                    className="dx-carousel-arrow"
                    onClick={() => setCurrentSlide((prev) => (prev < FEATURED_SLIDES.length - 1 ? prev + 1 : 0))}
                    aria-label="Program berikutnya"
                  >
                    <ChevronRight size={14} />
                  </button>
                </div>
              </div>

              {/* Active Slide Display */}
              <div className="dx-featured-slide">
                <div className="dx-slide-img-box">
                  <img src={FEATURED_SLIDES[currentSlide].image} alt={FEATURED_SLIDES[currentSlide].title} />
                  <span className="dx-slide-status-badge">{FEATURED_SLIDES[currentSlide].status}</span>
                </div>
                <div className="dx-slide-content">
                  <strong className="dx-slide-title">{FEATURED_SLIDES[currentSlide].title}</strong>
                  <div className="dx-slide-meta">
                    <Calendar size={12} /> {FEATURED_SLIDES[currentSlide].period}
                  </div>
                  <div className="dx-slide-quota">
                    <Ticket size={12} /> Kuota: {FEATURED_SLIDES[currentSlide].quota}
                  </div>
                  <button type="button" className="dx-slide-action" onClick={onOpenStudio}>
                    Kelola Program →
                  </button>
                </div>
              </div>

              {/* Interactive Pagination Dots */}
              <div className="dx-carousel-pagination" role="tablist" aria-label="Halaman program unggulan">
                {FEATURED_SLIDES.map((slide, idx) => (
                  <button
                    key={slide.id}
                    type="button"
                    className={`dx-page-dot ${currentSlide === idx ? 'active' : ''}`}
                    onClick={() => setCurrentSlide(idx)}
                    aria-label={`Lihat program ${idx + 1}: ${slide.title}`}
                    role="tab"
                    aria-selected={currentSlide === idx}
                  />
                ))}
              </div>
            </section>

            {/* Card: Peta Cakupan Program */}
            <section className="dx-panel">
              <div className="dx-panel-head">
                <div className="dx-panel-title">
                  <div className="dx-panel-icon">
                    <MapPin size={16} />
                  </div>
                  <h2>Peta Cakupan Program</h2>
                </div>
                <span className="dx-map-summary">12 / 13 Area</span>
              </div>

              <div className="dx-map-viewport">
                <svg viewBox="0 0 190 135" className="dx-map-svg" role="img" aria-label="Peta poligon wilayah administrasi cakupan bantuan">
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
                      <polygon points="20,40 50,20 80,45 60,80 30,70" />
                      <polygon points="50,20 100,15 130,50 80,45" />
                      <polygon points="80,45 130,50 140,90 100,105 60,80" fill="#0062ff" />
                      <polygon points="100,105 140,90 170,120 120,130" />
                      <polygon points="30,70 60,80 70,120 20,110" />
                    </g>
                  )}
                  {/* Pinpoint Indicator */}
                  <g>
                    <circle cx="102" cy="72" r="6" fill="#ffffff" />
                    <circle cx="102" cy="72" r="4" fill="#0057ff" />
                  </g>
                </svg>

                <div className="dx-map-badge-pill">
                  <strong>92%</strong>
                  <span>Cakupan</span>
                </div>
              </div>
            </section>
          </div>

          {/* Section 3: Aktivitas Terbaru & Aksi Cepat */}
          <div className="dx-grid-2col">
            {/* Card: Aktivitas Terbaru (With Real Filter & Real Pagination) */}
            <section className="dx-panel">
              <div className="dx-panel-head">
                <div className="dx-panel-title">
                  <div className="dx-panel-icon">
                    <Clock size={16} />
                  </div>
                  <h2>Aktivitas Terbaru</h2>
                </div>
                <button
                  type="button"
                  className="dx-panel-action"
                  onClick={() => setActivityFilter('all')}
                >
                  Lihat Semua <ChevronRight size={13} />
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
                        <Megaphone size={14} />
                      ) : act.type === 'aspirasi' ? (
                        <MessageSquare size={14} />
                      ) : (
                        <Store size={14} />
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
                    <Zap size={16} />
                  </div>
                  <h2>Aksi Cepat</h2>
                </div>
              </div>

              <div className="dx-quick-grid-2x2">
                <button type="button" className="dx-action-squircle" onClick={onOpenStudio}>
                  <div className="dx-squircle-icon">
                    <QrCode size={20} />
                  </div>
                  <span>Kelola Program</span>
                </button>

                <button type="button" className="dx-action-squircle" onClick={onOpenStudio}>
                  <div className="dx-squircle-icon">
                    <BarChart3 size={20} />
                  </div>
                  <span>Lihat Laporan</span>
                </button>

                <button type="button" className="dx-action-squircle" onClick={onOpenStudio}>
                  <div className="dx-squircle-icon">
                    <Ticket size={20} />
                  </div>
                  <span>Kelola Voucher</span>
                </button>

                <button type="button" className="dx-action-squircle" onClick={onOpenStudio}>
                  <div className="dx-squircle-icon">
                    <Users size={20} />
                  </div>
                  <span>Atur Tim</span>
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
