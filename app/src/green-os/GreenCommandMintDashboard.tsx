import React, { useState } from 'react';
import { useLocation, useNavigate } from 'react-router-dom';
import { SainteLagueSimulatorView } from './SainteLagueSimulatorView';
import { DapilTpsView } from './DapilTpsView';
import { VoterDatabaseView } from './VoterDatabaseView';
import { WarungMitraView } from './WarungMitraView';
import { RivalIntelligenceView } from './RivalIntelligenceView';
import { RelationshipGraphView } from './RelationshipGraphView';
import { AnalyticsEngineView } from './AnalyticsEngineView';
import { SopHelpView } from './SopHelpView';
import { CommandSettingsView } from './CommandSettingsView';
import { Pagination } from './Pagination';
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
  Target
} from 'lucide-react';
import './green-command-mint.css';

export const GreenCommandMintDashboard: React.FC = () => {
  const location = useLocation();
  const navigate = useNavigate();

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
    if (currentPath.endsWith('/panduan') || currentPath.endsWith('/bantuan') || currentPath.endsWith('/help')) return 'help';
    if (currentPath.endsWith('/pengaturan') || currentPath.endsWith('/settings')) return 'settings';
    return 'overview';
  })();

  const isGreenDomain = typeof window !== 'undefined' && (
    window.location.hostname.startsWith('greenos.') ||
    window.location.hostname.startsWith('green.') ||
    window.location.hostname.includes('greenos')
  );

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
      help: '/panduan',
      settings: '/pengaturan',
    };
    const targetSlug = slugMap[tab] !== undefined ? slugMap[tab] : `/${tab}`;
    const destination = `${basePath}${targetSlug}` || '/';
    navigate(destination);
  };

  const [tablePage, setTablePage] = useState<number>(1);
  const [selectedLog, setSelectedLog] = useState<{
    title: string;
    date: string;
    time: string;
    impact: string;
    channel: string;
    details: string;
  } | null>(null);
  const [timeRange, setTimeRange] = useState<'weekly' | 'monthly' | 'yearly'>('monthly');
  const [hoveredMonth, setHoveredMonth] = useState<number | null>(2); // Default March (index 2) like screenshot

  // Sidebar mini-rail & hover auto-expand state
  const [isSidebarCollapsed, setIsSidebarCollapsed] = useState<boolean>(() => {
    try {
      return localStorage.getItem('green_os_sidebar_collapsed') === 'true';
    } catch {
      return false;
    }
  });
  const [isSidebarHovered, setIsSidebarHovered] = useState<boolean>(false);
  const isMini = isSidebarCollapsed && !isSidebarHovered;

  const toggleSidebar = () => {
    setIsSidebarCollapsed((prev) => {
      const next = !prev;
      try {
        localStorage.setItem('green_os_sidebar_collapsed', String(next));
      } catch {}
      return next;
    });
  };

  // Chart data points (Jan - Jul)
  const chartData = [
    { month: 'Jan', suaraPkb: 242000, ambangRival: 185000, x: 50 },
    { month: 'Feb', suaraPkb: 278000, ambangRival: 198000, x: 130 },
    { month: 'Mar', suaraPkb: 312450, ambangRival: 178334, x: 210 }, // Crossover Point
    { month: 'Apr', suaraPkb: 365000, ambangRival: 192000, x: 290 },
    { month: 'Mei', suaraPkb: 410000, ambangRival: 188000, x: 370 },
    { month: 'Jun', suaraPkb: 468000, ambangRival: 195000, x: 450 },
    { month: 'Jul', suaraPkb: 512000, ambangRival: 191000, x: 530 },
  ];

  // Helper to map values (0 - 550,000) to SVG Y coordinates (200 down to 20)
  const getY = (val: number) => 210 - (val / 550000) * 180;

  // Generate smooth cubic bezier SVG path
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

  // Generate 38 tick marks for Radial Speedometer Arc
  const renderGaugeTicks = () => {
    const totalTicks = 38;
    const filledTicks = Math.round(totalTicks * 0.578); // 57.8% filled
    const radius = 80;
    const cx = 110;
    const cy = 100;
    const ticks = [];

    for (let i = 0; i < totalTicks; i++) {
      // Angle sweeps from 180 deg (left) to 0 deg (right)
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

  return (
    <div className="mint-dashboard-wrapper">
      {/* ====================================================================
          1. LEFT SIDEBAR NAVIGATION (Mini-Rail Mode + Auto-Expand on Hover)
          ==================================================================== */}
      <aside
        className={`mint-sidebar ${isSidebarCollapsed ? 'collapsed' : ''} ${isSidebarHovered ? 'hover-expanded' : ''}`}
        onMouseEnter={() => {
          if (isSidebarCollapsed) setIsSidebarHovered(true);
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
          </div>

          {/* AI Intelligence Assistant Button */}
          <button
            className="mint-ai-btn"
            title="Green AI Assistant"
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
              <div className="mint-nav-label">MAIN MENU</div>
            ) : (
              <div style={{ height: '1px', background: 'var(--mint-border)', margin: '0.4rem 0.25rem' }} />
            )}

            <button
              className={`mint-nav-item ${activeTab === 'overview' ? 'active' : ''}`}
              onClick={() => goToTab('overview')}
              title="Overview"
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
                <LayoutDashboard size={16} />
                {!isMini && <span>Overview</span>}
              </div>
            </button>

            <button
              className={`mint-nav-item ${activeTab === 'dapil' ? 'active' : ''}`}
              onClick={() => goToTab('dapil')}
              title="Peta Wilayah"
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
                <MapPin size={16} />
                {!isMini && <span>Peta Wilayah</span>}
              </div>
            </button>

            <button
              className={`mint-nav-item ${activeTab === 'sainte' ? 'active' : ''}`}
              onClick={() => goToTab('sainte')}
              title="Kekuatan Suara"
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
                <TrendingUp size={16} />
                {!isMini && <span>Kekuatan Suara</span>}
              </div>
            </button>

            <button
              className={`mint-nav-item ${activeTab === 'voter' ? 'active' : ''}`}
              onClick={() => goToTab('voter')}
              title="Data Pemilih"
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
                <Users size={16} />
                {!isMini && <span>Data Pemilih</span>}
              </div>
            </button>

            <button
              className={`mint-nav-item ${activeTab === 'warung' ? 'active' : ''}`}
              onClick={() => goToTab('warung')}
              title="Jaringan Warung"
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
                <Store size={16} />
                {!isMini && <span>Jaringan Warung</span>}
              </div>
            </button>

            <button
              className={`mint-nav-item ${activeTab === 'rival' ? 'active' : ''}`}
              onClick={() => goToTab('rival')}
              title="Pemetaan Lawan"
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
                <ShieldAlert size={16} />
                {!isMini && <span>Pemetaan Lawan</span>}
              </div>
            </button>

            <button
              className={`mint-nav-item ${activeTab === 'relasi' ? 'active' : ''}`}
              onClick={() => goToTab('relasi')}
              title="Jejaring Tokoh"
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
                <Network size={16} />
                {!isMini && <span>Jejaring Tokoh</span>}
              </div>
            </button>

            <button
              className={`mint-nav-item ${activeTab === 'analytics' ? 'active' : ''}`}
              onClick={() => goToTab('analytics')}
              title="Analisis Elektoral"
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
                <BarChart3 size={16} />
                {!isMini && <span>Analisis Elektoral</span>}
              </div>
            </button>
          </div>

          {/* Tools Menu */}
          <div className="mint-nav-group">
            {!isMini ? (
              <div className="mint-nav-label">TOOLS</div>
            ) : (
              <div style={{ height: '1px', background: 'var(--mint-border)', margin: '0.4rem 0.25rem' }} />
            )}

            <button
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
            <div
              className="mint-phase-card"
              title="Fase 1: Infiltrasi · 782 Hari Menuju Pemilu 2029"
              style={{
                padding: '0.5rem 0',
                display: 'flex',
                flexDirection: 'column',
                alignItems: 'center',
                justifyContent: 'center',
                gap: '2px',
              }}
            >
              <Target size={16} color="#0A5C36" />
              <span style={{ fontSize: '0.625rem', fontWeight: 800, color: '#0A5C36' }}>782h</span>
            </div>
          ) : (
            <div className="mint-phase-card">
              <div className="mint-phase-badge">
                <Target size={14} />
                <span>Fase 1: Infiltrasi</span>
              </div>
              <div className="mint-phase-title">782 Hari Menuju Pemilu 2029</div>
              <div className="mint-phase-sub">Target 2 Kursi (540.000 Suara Sah Banten III)</div>
              <a href="#roadmap" className="mint-phase-link">
                Lihat roadmap ➔
              </a>
            </div>
          )}

          <button
            className="mint-logout-btn"
            title="Keluar Akun"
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
          <div className="mint-search-container">
            <Search size={16} className="text-muted" />
            <input
              type="text"
              placeholder="Cari TPS, NIK warga, nama kelurahan..."
              className="mint-search-input"
            />
            <span className="mint-key-badge">⌘K</span>
          </div>

          <div className="mint-topbar-right">
            <div className="mint-territory-picker">
              <MapPin size={15} color="#0A5C36" />
              <span>Dapil Banten III (Semua Wilayah)</span>
              <ChevronDown size={14} color="#64748B" />
            </div>

            <button className="mint-icon-btn" title="Notifikasi Komando">
              <Bell size={18} />
              <span className="mint-notif-dot" />
            </button>

            <div className="mint-user-profile">
              <div className="mint-avatar">
                <span>RA</span>
              </div>
              <div className="mint-user-meta">
                <span className="mint-user-name">Moh. Rano Alfath, S.H.</span>
                <span className="mint-user-role">DPR RI · Komando Banten III</span>
              </div>
              <ChevronDown size={14} color="#94A3B8" />
            </div>
          </div>
        </header>

        {activeTab === 'dapil' ? (
          <DapilTpsView />
        ) : activeTab === 'sainte' ? (
          <SainteLagueSimulatorView />
        ) : activeTab === 'voter' ? (
          <VoterDatabaseView />
        ) : activeTab === 'warung' ? (
          <WarungMitraView />
        ) : activeTab === 'rival' ? (
          <RivalIntelligenceView />
        ) : activeTab === 'relasi' ? (
          <RelationshipGraphView />
        ) : activeTab === 'analytics' ? (
          <AnalyticsEngineView />
        ) : activeTab === 'help' ? (
          <SopHelpView />
        ) : activeTab === 'settings' ? (
          <CommandSettingsView />
        ) : (
          <>
            {/* 2.2. Executive Overview Header */}
        <div className="mint-overview-header">
          <div className="mint-header-titles">
            <h1>Overview</h1>
            <p>Ringkasan intelijen elektoral & pergerakan suara Dapil Banten III</p>
          </div>

          <div className="mint-header-actions">
            <button className="mint-btn-secondary">
              <Calendar size={15} />
              <span>November 2026</span>
              <ChevronDown size={13} />
            </button>

            <button className="mint-btn-secondary">
              <Download size={15} />
              <span>Export</span>
            </button>

            <button className="mint-btn-primary">
              <Plus size={16} />
              <span>Tambah NIK Baru</span>
            </button>
          </div>
        </div>

        {/* 2.3. Hero Banner (Total Suara Terkunci) */}
        <section className="mint-hero-banner">
          <div className="mint-hero-left">
            <span className="mint-hero-label">Total suara terkunci (Sainte-Laguë)</span>
            <div className="mint-hero-value-row">
              <span className="mint-hero-big-number">312.450 Suara</span>
              <span className="mint-hero-target-pill">
                Akuisisi hari ini: <strong>+142 NIK</strong> (Target: 120/hari) ➔
              </span>
            </div>
          </div>

          <div className="mint-hero-actions">
            <button className="mint-circle-btn dark" title="Input NIK Cepat">
              <Plus size={20} />
            </button>
            <button className="mint-circle-btn light" title="Kirim Instruksi Lapangan">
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
                  <MoreVertical size={16} color="#94A3B8" style={{ cursor: 'pointer' }} />
                </div>

                <div className="mint-kpi-content">
                  <div className="mint-kpi-stat-left">
                    <div className="mint-kpi-num-row">
                      <span className="mint-kpi-number">241.890</span>
                      <span className="mint-badge-growth up">
                        <ArrowUpRight size={13} /> 10.5%
                      </span>
                    </div>
                    <span className="mint-kpi-subtext">+3.480 NIK dari bulan lalu</span>
                  </div>

                  {/* Sparkline Bar Chart Hijau */}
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

              {/* Card 2: Cost Per Vote (CPV Efisiensi) */}
              <div className="mint-kpi-card">
                <div className="mint-kpi-header">
                  <div className="mint-kpi-title-wrap">
                    <TrendingDown size={16} color="#EF4444" />
                    <span>Cost Per Vote (CPV)</span>
                  </div>
                  <MoreVertical size={16} color="#94A3B8" style={{ cursor: 'pointer' }} />
                </div>

                <div className="mint-kpi-content">
                  <div className="mint-kpi-stat-left">
                    <div className="mint-kpi-num-row">
                      <span className="mint-kpi-number">Rp 52.400</span>
                      <span className="mint-badge-growth down">
                        <TrendingDown size={13} /> 8.35%
                      </span>
                    </div>
                    <span className="mint-kpi-subtext">-Rp 4.200 via Warung Mitra DaraBaru</span>
                  </div>

                  {/* Sparkline Bar Chart Coral/Merah */}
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
                  <button className="mint-chart-year-btn">
                    <Calendar size={13} />
                    <span>2026</span>
                  </button>

                  <div className="mint-segmented-control">
                    <button
                      className={`mint-segment-btn ${timeRange === 'weekly' ? 'active' : ''}`}
                      onClick={() => setTimeRange('weekly')}
                    >
                      Mingguan
                    </button>
                    <button
                      className={`mint-segment-btn ${timeRange === 'monthly' ? 'active' : ''}`}
                      onClick={() => setTimeRange('monthly')}
                    >
                      Bulanan
                    </button>
                    <button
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
                  {/* Grid lines horizontal */}
                  {[30, 75, 120, 165, 210].map((y, idx) => (
                    <g key={idx}>
                      <line x1="40" y1={y} x2="560" y2={y} stroke="#EEF2F0" strokeWidth="1" />
                      <text x="32" y={y + 4} fill="#94A3B8" fontSize="10" textAnchor="end" fontFamily="sans-serif">
                        {`${500 - idx * 100}K`}
                      </text>
                    </g>
                  ))}

                  {/* Month X-Axis Labels */}
                  {chartData.map((d, i) => (
                    <text
                      key={i}
                      x={d.x}
                      y="228"
                      fill="#94A3B8"
                      fontSize="11"
                      textAnchor="middle"
                      fontFamily="sans-serif"
                    >
                      {d.month}
                    </text>
                  ))}

                  {/* Dual Cubic Bézier Spline Curves */}
                  <path d={pathPkb} fill="none" stroke="#0A5C36" strokeWidth="2.5" className="mint-chart-curve-pkb" />
                  <path d={pathRival} fill="none" stroke="#EF4444" strokeWidth="2" strokeDasharray="5,4" className="mint-chart-curve-rival" />

                  {/* Pulsing Beacon at Current Month Crossover (March) */}
                  <g className="mint-beacon-group">
                    <circle
                      cx={chartData[2].x}
                      cy={getY(chartData[2].suaraPkb)}
                      r="7"
                      fill="none"
                      stroke="#0A5C36"
                      className="mint-beacon-circle"
                    />
                    <circle
                      cx={chartData[2].x}
                      cy={getY(chartData[2].suaraPkb)}
                      r="4.5"
                      fill="#0A5C36"
                      stroke="#FFFFFF"
                      strokeWidth="2"
                    />
                  </g>

                  {/* Interactive Cursor at hovered month */}
                  {hoveredMonth !== null && (
                    <g>
                      {/* Vertical Dashed Guideline */}
                      <line
                        x1={chartData[hoveredMonth].x}
                        y1="20"
                        x2={chartData[hoveredMonth].x}
                        y2="210"
                        stroke="#94A3B8"
                        strokeWidth="1.5"
                        strokeDasharray="4,4"
                      />

                      {/* Node on Green Curve */}
                      <circle
                        cx={chartData[hoveredMonth].x}
                        cy={getY(chartData[hoveredMonth].suaraPkb)}
                        r="5"
                        fill="#FFFFFF"
                        stroke="#0A5C36"
                        strokeWidth="3"
                      />

                      {/* Node on Red Curve */}
                      <circle
                        cx={chartData[hoveredMonth].x}
                        cy={getY(chartData[hoveredMonth].ambangRival)}
                        r="5"
                        fill="#FFFFFF"
                        stroke="#EF4444"
                        strokeWidth="3"
                      />
                    </g>
                  )}
                </svg>

                {/* Floating Dual Tooltip on Hover Point */}
                {hoveredMonth !== null && (
                  <div
                    className="mint-chart-tooltip"
                    style={{
                      left: `${(chartData[hoveredMonth].x / 580) * 100}%`,
                      top: `${(getY(chartData[hoveredMonth].suaraPkb) / 230) * 100 - 15}%`,
                    }}
                  >
                    <div className="mint-tooltip-badge">
                      <span className="mint-tooltip-dot" style={{ background: '#0A5C36' }} />
                      <span>Suara Terkunci PKB ({chartData[hoveredMonth].month})</span>
                    </div>
                    <span className="mint-tooltip-value">
                      {chartData[hoveredMonth].suaraPkb.toLocaleString('id-ID')} Suara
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
                  <span className="mint-breakdown-title">Distribusi & Penetrasi Suara 3 Wilayah</span>
                </div>
                <button
                  className="mint-breakdown-action"
                  onClick={() => goToTab('dapil')}
                  title="Buka Peta Wilayah Selengkapnya"
                >
                  <span>Peta Detail ➔</span>
                </button>
              </div>

              <div className="mint-territory-bars-list">
                {/* 1. Kab Tangerang */}
                <div className="mint-territory-item">
                  <div className="mint-territory-top">
                    <div className="mint-territory-meta">
                      <span className="mint-territory-name">Kabupaten Tangerang</span>
                      <span className="mint-territory-tag">29 Kecamatan · 4.820 TPS Aktif</span>
                    </div>
                    <div className="mint-territory-nums">
                      <span className="mint-territory-locked">138.250</span>
                      <span className="mint-territory-target"> / 240.000</span>
                      <span className="mint-territory-pct green">57.6%</span>
                    </div>
                  </div>
                  <div className="mint-territory-progress-track">
                    <div
                      className="mint-territory-progress-fill green"
                      style={{ width: '57.6%' }}
                    />
                  </div>
                </div>

                {/* 2. Kota Tangerang */}
                <div className="mint-territory-item">
                  <div className="mint-territory-top">
                    <div className="mint-territory-meta">
                      <span className="mint-territory-name">Kota Tangerang</span>
                      <span className="mint-territory-tag">13 Kecamatan · 5.120 TPS Aktif</span>
                    </div>
                    <div className="mint-territory-nums">
                      <span className="mint-territory-locked">124.500</span>
                      <span className="mint-territory-target"> / 210.000</span>
                      <span className="mint-territory-pct green">59.3%</span>
                    </div>
                  </div>
                  <div className="mint-territory-progress-track">
                    <div
                      className="mint-territory-progress-fill green"
                      style={{ width: '59.3%' }}
                    />
                  </div>
                </div>

                {/* 3. Kota Tangerang Selatan */}
                <div className="mint-territory-item">
                  <div className="mint-territory-top">
                    <div className="mint-territory-meta">
                      <span className="mint-territory-name">Kota Tangerang Selatan</span>
                      <span className="mint-territory-tag">7 Kecamatan · 3.840 TPS Aktif</span>
                    </div>
                    <div className="mint-territory-nums">
                      <span className="mint-territory-locked">49.700</span>
                      <span className="mint-territory-target"> / 90.000</span>
                      <span className="mint-territory-pct amber">55.2%</span>
                    </div>
                  </div>
                  <div className="mint-territory-progress-track">
                    <div
                      className="mint-territory-progress-fill amber"
                      style={{ width: '55.2%' }}
                    />
                  </div>
                </div>
              </div>
            </div>
          </div>

          {/* ===================== RIGHT COLUMN (5-Col) ===================== */}
          <div className="mint-right-column">
            {/* 7.1. Tactical Mandate Card (My Cards) */}
            <div className="mint-card-box">
              <div className="mint-box-header">
                <span className="mint-box-title">Kartu Mandat Komando</span>
                <MoreVertical size={16} color="#94A3B8" style={{ cursor: 'pointer' }} />
              </div>

              {/* Executive Statesman Hero Card: Moh. Rano Alfath & Kota Tangerang */}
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
                        letterSpacing: '0.06em',
                        border: '1px solid rgba(255, 255, 255, 0.25)',
                        boxShadow: '0 2px 6px rgba(0,0,0,0.3)',
                      }}
                    >
                      PKB
                    </span>
                    <span className="mint-card-entity" style={{ textShadow: '0 1px 3px rgba(0,0,0,0.85)' }}>
                      DAPIL BANTEN III · TIM KOMANDO
                    </span>
                  </div>

                  {/* Contactless Wave Icon & Komisi III Pill */}
                  <div style={{ display: 'flex', alignItems: 'center', gap: '0.4rem' }}>
                    <span
                      style={{
                        background: 'rgba(0, 0, 0, 0.45)',
                        backdropFilter: 'blur(4px)',
                        fontSize: '0.6rem',
                        fontWeight: 700,
                        color: '#A7F3D0',
                        padding: '0.15rem 0.45rem',
                        borderRadius: '4px',
                        border: '1px solid rgba(167, 243, 208, 0.3)',
                      }}
                    >
                      KOMISI III DPR RI
                    </span>
                    <svg width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="#A7F3D0" strokeWidth="2">
                      <path d="M8.5 16.5a5 5 0 0 1 0-9" />
                      <path d="M12 19a8.5 8.5 0 0 0 0-14" />
                      <path d="M15.5 21.5a12 12 0 0 0 0-19" />
                    </svg>
                  </div>
                </div>

                {/* Candidate & Territory Branding with Tangerang Skyline backdrop */}
                <div style={{ margin: 'auto 0 0.25rem 0', position: 'relative', zIndex: 2, textShadow: '0 2px 5px rgba(0,0,0,0.95)' }}>
                  <div style={{ fontSize: '1.05rem', fontWeight: 900, color: '#FFFFFF', letterSpacing: '-0.01em', lineHeight: 1.2 }}>
                    MOH. RANO ALFATH, S.H.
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
                      <span className="mint-card-meta-label">MANDAT</span>
                      <span className="mint-card-meta-val">11/29</span>
                    </div>
                    <div className="mint-card-meta-item">
                      <span className="mint-card-meta-label">TARGET SUARA</span>
                      <span className="mint-card-meta-val" style={{ color: '#34D399' }}>540.000</span>
                    </div>
                    <div className="mint-card-meta-item">
                      <span className="mint-card-meta-label">TOTAL TPS</span>
                      <span className="mint-card-meta-val">18.240</span>
                    </div>
                  </div>

                  {/* Official PKB Emblem Seal */}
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
                    <span className="mint-progress-used">11.856</span>
                    <span className="mint-progress-total"> / 18.240 TPS</span>
                  </div>
                </div>
                <div className="mint-progress-bar-track">
                  <div className="mint-progress-bar-fill" style={{ width: '65%' }} />
                </div>
              </div>
            </div>

            {/* 7.2. Saving Goals / Sainte-Laguë Radial Gauge */}
            <div className="mint-goal-box">
              <div className="mint-box-header">
                <span className="mint-box-title">Target Kursi ke-2 DPR RI</span>
                <MoreVertical size={16} color="#94A3B8" style={{ cursor: 'pointer' }} />
              </div>

              {/* Dropdown Goal */}
              <div className="mint-goal-dropdown">
                <span>🏛️ Target Kursi ke-2 DPR RI</span>
                <span className="mint-goal-target-date">Sainte-Laguë 2029</span>
              </div>

              {/* Speedometer Radial Gauge */}
              <div className="mint-gauge-container">
                <svg className="mint-gauge-svg" viewBox="0 0 220 115">
                  {renderGaugeTicks()}
                </svg>

                <div className="mint-gauge-center-text">
                  <span className="mint-gauge-sub-top">Terkunci</span>
                  <span className="mint-gauge-big-num">312.450</span>
                  <span className="mint-gauge-sub-bottom">dari target 540.000</span>
                </div>
              </div>

              {/* AI Recommendation Pill */}
              <div className="mint-ai-rec-card">
                <div className="mint-ai-rec-header">
                  <div style={{ display: 'flex', alignItems: 'center', gap: '0.35rem' }}>
                    <Sparkles size={14} />
                    <span>Rekomendasi Intelijen AI</span>
                  </div>
                  <ArrowUpRight size={14} />
                </div>
                <div className="mint-ai-rec-body">
                  Fokuskan 42 Korlap di Kelurahan Bojong Nangka & Pondok Aren untuk menutup defisit 3.400 suara minggu ini.
                </div>
              </div>
            </div>
          </div>
        </div>

        {/* 2.5. Bottom Activity Table (Recent Transactions) */}
        <div className="mint-table-card">
          <div className="mint-table-header">
            <span className="mint-table-title">Log Aktivitas Lapangan & Basis Warga</span>

            <div className="mint-table-controls">
              <div className="mint-table-search">
                <Search size={14} color="#94A3B8" />
                <input type="text" placeholder="Cari nama warga / NIK / lokasi..." />
              </div>

              <button className="mint-table-btn">
                <Filter size={14} />
                <span>Filter</span>
              </button>

              <MoreVertical size={16} color="#94A3B8" style={{ cursor: 'pointer' }} />
            </div>
          </div>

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
              <tr
                style={{ cursor: 'pointer' }}
                onClick={() =>
                  setSelectedLog({
                    title: 'Verifikasi Posyandu & Timbang',
                    date: '19 November 2026',
                    time: '08:15 WIB',
                    impact: '+12 NIK KK Terkunci',
                    channel: 'Kader Meja Posyandu Bojong Nangka',
                    details: 'Kader posyandu berhasil mendata 12 KK ibu hamil & balita penerima program gizi DaraBaru. Komitmen suara sah terkunci sebesar 34 potensi pemilih.',
                  })
                }
              >
                <td>
                  <div className="mint-cell-category">
                    <div className="mint-cat-icon green">
                      <HeartHandshake size={16} />
                    </div>
                    <span>Verifikasi Posyandu & Timbang</span>
                  </div>
                </td>
                <td className="mint-cell-date">19 November 2026</td>
                <td className="mint-cell-time">08:15 WIB</td>
                <td>
                  <span className="mint-amount-cell plus">+12 NIK KK Terkunci</span>
                </td>
                <td className="mint-cell-method">Kader Meja Posyandu</td>
                <td>
                  <MoreVertical size={16} color="#94A3B8" style={{ cursor: 'pointer' }} />
                </td>
              </tr>

              <tr
                style={{ cursor: 'pointer' }}
                onClick={() =>
                  setSelectedLog({
                    title: 'Tebus Sembako Warung Mitra',
                    date: '19 November 2026',
                    time: '09:40 WIB',
                    impact: '24 Paket Beras 5kg',
                    channel: 'Warung Berkah DaraBaru (Cipondoh)',
                    details: 'Penebusan voucher sembako digital lancar menggunakan QR scanner. Rasio resiprositas warga terhadap Moh. Rano Alfath mencapai 91%.',
                  })
                }
              >
                <td>
                  <div className="mint-cell-category">
                    <div className="mint-cat-icon amber">
                      <ShoppingBag size={16} />
                    </div>
                    <span>Tebus Sembako Warung Mitra</span>
                  </div>
                </td>
                <td className="mint-cell-date">19 November 2026</td>
                <td className="mint-cell-time">09:40 WIB</td>
                <td>
                  <span className="mint-amount-cell minus">24 Paket Beras</span>
                </td>
                <td className="mint-cell-method">Warung Berkah DaraBaru</td>
                <td>
                  <MoreVertical size={16} color="#94A3B8" style={{ cursor: 'pointer' }} />
                </td>
              </tr>

              <tr
                style={{ cursor: 'pointer' }}
                onClick={() =>
                  setSelectedLog({
                    title: 'Silaturahmi Majelis Taklim NU',
                    date: '18 November 2026',
                    time: '14:20 WIB',
                    impact: '+35 NIK Simpul',
                    channel: 'Kultural NU & Muslimat (Pondok Aren)',
                    details: 'Pertemuan pengajian mingguan dihadiri 45 ibu-ibu fatayat & muslimat. Mengukuhkan posko relawan berbasis masjid di RT 03/RW 04.',
                  })
                }
              >
                <td>
                  <div className="mint-cell-category">
                    <div className="mint-cat-icon green">
                      <Users size={16} />
                    </div>
                    <span>Silaturahmi Majelis Taklim NU</span>
                  </div>
                </td>
                <td className="mint-cell-date">18 November 2026</td>
                <td className="mint-cell-time">14:20 WIB</td>
                <td>
                  <span className="mint-amount-cell plus">+35 NIK Simpul</span>
                </td>
                <td className="mint-cell-method">Kultural NU & Muslimat</td>
                <td>
                  <MoreVertical size={16} color="#94A3B8" style={{ cursor: 'pointer' }} />
                </td>
              </tr>

              <tr
                style={{ cursor: 'pointer' }}
                onClick={() =>
                  setSelectedLog({
                    title: 'Canvassing Door-to-Door',
                    date: '18 November 2026',
                    time: '16:45 WIB',
                    impact: '+18 NIK Terpetakan',
                    channel: 'Korlap Bojong Nangka',
                    details: 'Kunjungan langsung ke rumah-rumah warga buruh pabrik. Pembagian stiker hotline perlindungan tenaga kerja Komisi III DPR RI.',
                  })
                }
              >
                <td>
                  <div className="mint-cell-category">
                    <div className="mint-cat-icon blue">
                      <Target size={16} />
                    </div>
                    <span>Canvassing Door-to-Door</span>
                  </div>
                </td>
                <td className="mint-cell-date">18 November 2026</td>
                <td className="mint-cell-time">16:45 WIB</td>
                <td>
                  <span className="mint-amount-cell plus">+18 NIK Terpetakan</span>
                </td>
                <td className="mint-cell-method">Korlap Bojong Nangka</td>
                <td>
                  <MoreVertical size={16} color="#94A3B8" style={{ cursor: 'pointer' }} />
                </td>
              </tr>
            </tbody>
          </table>

          {/* Anti-Slop High Density Pagination */}
          <Pagination
            currentPage={tablePage}
            totalItems={28}
            pageSize={4}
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
                <div style={{ display: 'flex', alignItems: 'center', gap: '0.5rem' }}>
                  <CheckCircle2 size={16} color="#0A5C36" />
                  <span style={{ fontWeight: 800, fontSize: '0.925rem', color: '#0F172A' }}>
                    Audit Aktivitas: {selectedLog.title}
                  </span>
                  <span className="status-pill" style={{ background: '#E8F5EE', color: '#0A5C36', fontSize: '0.7rem' }}>
                    {selectedLog.impact}
                  </span>
                </div>
                <button
                  onClick={() => setSelectedLog(null)}
                  style={{ background: 'transparent', border: 'none', cursor: 'pointer', fontSize: '0.775rem', color: '#64748B', fontWeight: 600 }}
                >
                  ✕ Tutup Rincian
                </button>
              </div>

              <div style={{ fontSize: '0.825rem', color: '#334155', lineHeight: 1.5 }}>
                {selectedLog.details}
              </div>

              <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', fontSize: '0.75rem', color: '#64748B', borderTop: '1px solid var(--mint-border)', paddingTop: '0.5rem', marginTop: '0.25rem' }}>
                <span>Kanal Penanggung Jawab: <strong>{selectedLog.channel}</strong> ({selectedLog.date} · {selectedLog.time})</span>
                <button
                  className="mint-btn-secondary"
                  onClick={() => alert(`Data aktivitas "${selectedLog.title}" telah diverifikasi oleh Command Center.`)}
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
    </div>
  );
};
