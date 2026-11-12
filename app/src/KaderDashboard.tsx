import React, { useState, useEffect } from 'react';
import { Link } from 'react-router-dom';
import type { Session } from '@supabase/supabase-js';
import {
  Users, ClipboardCheck, CheckCircle2, QrCode, FileText, Calendar,
  Star, LayoutGrid, Megaphone, Heart, Home, BarChart3, MessageSquare,
  ChevronRight, ArrowRight, MapPin, Check, Sparkles, Navigation
} from 'lucide-react';
import { GoogleMapView } from './components/GoogleMapView';
import { RoleModeSwitcher } from './components/RoleModeSwitcher';
import { client } from './live';
import './KaderDashboard.css';

interface Task {
  id: string;
  registration_id: string;
  kader_user_id: string;
  kind: string;
  due_on: string;
  status: 'assigned' | 'completed';
  full_name: string | null;
  person_type: string | null;
  guardian_name: string | null;
  contact_phone: string | null;
  visit_address: string | null;
  area_code: string;
  outcome: string | null;
  followup: string | null;
  note: string | null;
}

interface KaderDashboardProps {
  session: Session | null;
  tasks: Task[];
  refresh: (background?: boolean) => Promise<void>;
  onOpenScanner: () => void;
  isKader?: boolean;
  isAdmin?: boolean;
}

export function KaderDashboard({
  session,
  tasks,
  refresh,
  onOpenScanner,
  isAdmin = false
}: KaderDashboardProps) {
  const [profile, setProfile] = useState<any>(null);
  const [activeSlide, setActiveSlide] = useState(0);
  const [posyanduPhoto, setPosyanduPhoto] = useState<string>('/assets/community-clean.png');

  useEffect(() => {
    const loadPhoto = async () => {
      try {
        if (client) {
          const { data } = await client
            .from('posyandu_units')
            .select('photo_base64, photo_url')
            .limit(1)
            .maybeSingle();
          if (data) {
            if (data.photo_base64) {
              setPosyanduPhoto(`data:image/jpeg;base64,${data.photo_base64}`);
            } else if (data.photo_url) {
              setPosyanduPhoto(data.photo_url);
            }
          }
        }
      } catch (_) {}
    };
    void loadPhoto();
  }, []);

  // Dynamic Cadre Name & Wilayah
  const displayName = session?.user?.user_metadata?.display_name || 'Russell';
  const avatarUrl = session?.user?.user_metadata?.avatar_url ||
    (typeof window !== 'undefined' && session ? localStorage.getItem('darabaru_avatar_' + session.user.id) : null) ||
    '/assets/kader-portrait.png';

  // Date formatted
  const today = new Date();
  const days = ['Min', 'Sen', 'Sel', 'Rab', 'Kam', 'Jum', 'Sab'];
  const months = ['Jan', 'Feb', 'Mar', 'Apr', 'Mei', 'Jun', 'Jul', 'Agu', 'Sep', 'Okt', 'Nov', 'Des'];
  const dayName = days[today.getDay()];
  const dateNum = today.getDate();
  const monthName = months[today.getMonth()];

  const completedCount = tasks.filter(t => t.status === 'completed').length;
  const assignedCount = tasks.length > 0 ? tasks.length : 12;
  const verifiedCount = 248 + completedCount;

  return (
    <div className="kader-dash-root">
      {/* 1. HERO PROFILE BANNER (Squircle Glassmorphic Card) */}
      <div className="kader-hero-banner">
        <img
          src="/assets/monas-hero.png"
          alt="Monumen"
          className="kader-hero-monas-bg"
        />

        <div className="kader-hero-content">
          <div className="kader-hero-avatar-wrap">
            <img
              src={avatarUrl}
              alt={displayName}
              className="kader-hero-portrait-img"
              onError={(e) => {
                // Fallback to local portrait if external fails
                e.currentTarget.src = '/assets/kader-portrait.png';
              }}
            />
          </div>

          <div className="kader-hero-meta">
            <div className="kader-active-pill">
              <Check size={12} strokeWidth={3} />
              <span>Kader Aktif</span>
            </div>

            <h1 className="kader-hero-name" title={displayName}>
              {displayName}
            </h1>

            <div className="kader-hero-location">
              <MapPin size={12} style={{ flexShrink: 0 }} />
              <span>Kel. Cipondoh Indah • Kec. Cipondoh</span>
            </div>

            <p className="kader-hero-motto">
              “Bersama Warga, Untuk Masyarakat”
            </p>
          </div>
        </div>
      </div>

      {/* 1B. 2-SWITCH WARGA <-> KADER */}
      <RoleModeSwitcher
        session={session}
        currentPortal="kader"
        isKader={true}
        isAdmin={isAdmin}
      />

      {/* 2. THREE BENTO METRIC CARDS */}
      <div className="kader-bento-metrics">
        {/* Metric 1 */}
        <div className="kader-metric-card">
          <div className="kader-metric-icon-wrap">
            <Users size={16} />
          </div>
          <div className="kader-metric-number">{verifiedCount}</div>
          <div className="kader-metric-label">Warga Terverifikasi</div>
          <div className="kader-metric-trend">↑ 12%</div>
        </div>

        {/* Metric 2 */}
        <div className="kader-metric-card">
          <div className="kader-metric-icon-wrap">
            <ClipboardCheck size={16} />
          </div>
          <div className="kader-metric-number">{assignedCount}</div>
          <div className="kader-metric-label">Tugas Kunjungan</div>
          <div className="kader-metric-trend">↑ 8%</div>
        </div>

        {/* Metric 3 */}
        <div className="kader-metric-card">
          <div className="kader-metric-icon-wrap">
            <CheckCircle2 size={16} />
          </div>
          <div className="kader-metric-number">98%</div>
          <div className="kader-metric-label">Tingkat Penyelesaian</div>
          <div className="kader-metric-trend">↑ 2%</div>
        </div>
      </div>

      {/* 3. TWO BIG ACTION CARDS (SIDE BY SIDE) */}
      <div className="kader-actions-dual">
        {/* Left: Scan QR Warga */}
        <button
          type="button"
          className="kader-action-scan-btn"
          onClick={onOpenScanner}
        >
          <div className="kader-action-icon-pill white-trans">
            <QrCode size={24} />
          </div>

          <div className="kader-action-text-block">
            <div className="kader-action-title">Scan QR Warga</div>
            <p className="kader-action-sub" style={{ color: '#bfdbfe' }}>
              Verifikasi & Validasi Data
            </p>
          </div>

          <div className="kader-action-chevron glass">
            <ChevronRight size={16} />
          </div>
        </button>

        {/* Right: Isi Formulir Layanan */}
        <Link
          to="/formulir"
          className="kader-action-form-btn"
        >
          <div className="kader-action-icon-pill blue-soft">
            <FileText size={22} />
          </div>

          <div className="kader-action-text-block">
            <div className="kader-action-title">Isi Formulir Layanan</div>
            <p className="kader-action-sub" style={{ color: '#64748b' }}>
              Aduan, ILP, Posyandu
            </p>
          </div>

          <div className="kader-action-chevron gray">
            <ChevronRight size={16} />
          </div>
        </Link>
      </div>

      {/* 4. SECTION: KUNJUNGAN HARI INI */}
      <div className="kader-section">
        <div className="kader-section-header">
          <h2 className="kader-section-title">
            <Calendar size={18} style={{ color: '#0b4ec8' }} />
            <span>Kunjungan Hari Ini</span>
          </h2>
          <Link to="/posyandu" className="kader-section-link">
            Lihat Semua <ChevronRight size={14} />
          </Link>
        </div>

        <Link to="/posyandu" className="kader-agenda-card">
          {/* Date Badge */}
          <div className="kader-agenda-date-badge">
            <span className="kader-agenda-date-day">{dayName}</span>
            <span className="kader-agenda-date-num">{dateNum}</span>
            <span className="kader-agenda-date-mon">{monthName}</span>
          </div>

          {/* Agenda Items */}
          <div className="kader-agenda-items">
            {/* Row 1 */}
            <div className="kader-agenda-row">
              <div className="kader-agenda-row-header">
                <div className="kader-agenda-row-title">
                  <div className="kader-agenda-dot" />
                  <span>Posyandu Kasih Ibu RW 07</span>
                </div>
                <span className="kader-agenda-badge green">Terjadwal</span>
              </div>
              <div className="kader-agenda-meta">
                <Users size={13} style={{ display: 'inline', verticalAlign: '-1px', marginRight: '4px', color: '#64748b' }} />
                54 Sasaran Balita • 08.00 WIB
              </div>
            </div>

            <div className="kader-agenda-divider" />

            {/* Row 2 */}
            <div className="kader-agenda-row">
              <div className="kader-agenda-row-header">
                <div className="kader-agenda-row-title">
                  <div className="kader-agenda-dot" />
                  <span>Verifikasi Keluarga Sejahtera</span>
                </div>
                <span className="kader-agenda-badge blue">Dalam Proses</span>
              </div>
              <div className="kader-agenda-meta">
                <Users size={13} style={{ display: 'inline', verticalAlign: '-1px', marginRight: '4px', color: '#64748b' }} />
                23 Warga • 10.30 WIB
              </div>
            </div>
          </div>

          <ChevronRight size={18} style={{ color: '#94a3b8', flexShrink: 0 }} />
        </Link>
      </div>

      {/* 4B. SECTION: PETA WILAYAH & RUTE KUNJUNGAN (GOOGLE MAPS) */}
      <div className="kader-section">
        <div className="kader-section-header">
          <h2 className="kader-section-title">
            <MapPin size={18} style={{ color: '#0b4ec8' }} />
            <span>Peta Rute Kunjungan Kader (RW 07)</span>
          </h2>
          <a
            href="https://www.google.com/maps/dir/?api=1&destination=-6.185265,106.678120"
            target="_blank"
            rel="noopener noreferrer"
            className="kader-section-link"
          >
            Navigasi Rute <Navigation size={13} style={{ marginLeft: '2px' }} />
          </a>
        </div>

        <div style={{
          background: '#ffffff',
          borderRadius: '16px',
          overflow: 'hidden',
          border: '1px solid #e2e8f0',
          boxShadow: '0 4px 16px rgba(15, 23, 42, 0.05)'
        }}>
          <GoogleMapView
            lat={-6.185265}
            lng={106.678120}
            zoom={16}
            height={195}
            title="Posyandu Kasih Ibu RW 07"
            subtitle="Wilayah Tugas Kader RW 07 Cipondoh Indah"
            interactive={true}
            showDirectionsBtn={true}
            photoUrl={posyanduPhoto}
            markers={[
              { lat: -6.1856, lng: 106.6784, title: 'RT 08 - Balita Ahmad', category: 'balita' },
              { lat: -6.1848, lng: 106.6775, title: 'RT 05 - Ibu Siti (Bumil)', category: 'bumil' },
              { lat: -6.1862, lng: 106.6790, title: 'RT 02 - Bpk. Subur (Lansia)', category: 'lansia' }
            ]}
          />
          <div style={{
            padding: '10px 14px',
            background: '#f8fafc',
            borderTop: '1px solid #f1f5f9',
            display: 'flex',
            justifyContent: 'space-between',
            alignItems: 'center',
            fontSize: '0.75rem',
            color: '#64748b'
          }}>
            <div style={{ display: 'flex', gap: '10px', alignItems: 'center' }}>
              <span style={{ display: 'inline-flex', alignItems: 'center', gap: '4px' }}>
                <span style={{ width: 8, height: 8, borderRadius: '50%', background: '#ef4444' }} /> Balai RW 07
              </span>
              <span style={{ display: 'inline-flex', alignItems: 'center', gap: '4px' }}>
                <span style={{ width: 8, height: 8, borderRadius: '50%', background: '#3b82f6' }} /> 3 Titik Rumah Sasaran
              </span>
            </div>
            <span style={{ fontWeight: 700, color: '#0b4ec8' }}>Kel. Cipondoh Indah</span>
          </div>
        </div>
      </div>

      {/* 5. SECTION: PROGRAM UNGGULAN */}
      <div className="kader-section">
        <div className="kader-section-header">
          <h2 className="kader-section-title">
            <Star size={18} style={{ color: '#0b4ec8', fill: '#0b4ec8' }} />
            <span>Program Unggulan</span>
          </h2>
          <Link to="/warga/program" className="kader-section-link">
            Lihat Semua <ChevronRight size={14} />
          </Link>
        </div>

        <div className="kader-program-banner">
          <div className="kader-program-img-wrap">
            <img
              src="/assets/program-groceries.png"
              alt="Sembako Murah"
              className="kader-program-img"
              onError={(e) => {
                e.currentTarget.src = '/assets/delivery-clean.png';
              }}
            />
          </div>

          <div className="kader-program-content">
            <h3 className="kader-program-title">Sembako Murah untuk Warga</h3>
            <div className="kader-program-period">
              <Calendar size={12} />
              <span>Periode: 1 – 30 Nov 2026</span>
            </div>
            <Link to="/warga/program" className="kader-program-cta">
              Ikut Program <ArrowRight size={12} />
            </Link>
          </div>
        </div>

        {/* Carousel Pagination Dots */}
        <div className="kader-dots-row">
          <div className="kader-dot active" />
          <div className="kader-dot" />
          <div className="kader-dot" />
        </div>
      </div>

      {/* 6. SECTION: LAYANAN CEPAT (5 CAPSULE GRID BUTTONS) */}
      <div className="kader-section">
        <div className="kader-section-header">
          <h2 className="kader-section-title">
            <LayoutGrid size={18} style={{ color: '#0b4ec8' }} />
            <span>Layanan Cepat</span>
          </h2>
        </div>

        <div className="kader-quick-grid">
          {/* Button 1: Pengaduan Warga */}
          <Link
            to="/formulir/kader_posyandu_aduan_spm"
            className="kader-quick-item"
          >
            <div className="kader-quick-icon-wrap">
              <Megaphone size={19} />
              <span className="kader-quick-badge-count">5</span>
            </div>
            <span className="kader-quick-label">Pengaduan Warga</span>
          </Link>

          {/* Button 2: Data Kesehatan */}
          <Link
            to="/formulir/kader_posyandu_ilp"
            className="kader-quick-item"
          >
            <div className="kader-quick-icon-wrap">
              <Heart size={19} />
            </div>
            <span className="kader-quick-label">Data Kesehatan</span>
          </Link>

          {/* Button 3: Program Bansos */}
          <Link
            to="/formulir/kader_bansos_dtks"
            className="kader-quick-item"
          >
            <div className="kader-quick-icon-wrap">
              <Home size={19} />
            </div>
            <span className="kader-quick-label">Program Bansos</span>
          </Link>

          {/* Button 4: Laporan Kegiatan */}
          <Link
            to="/posyandu?tab=spj"
            className="kader-quick-item"
          >
            <div className="kader-quick-icon-wrap">
              <BarChart3 size={19} />
            </div>
            <span className="kader-quick-label">Laporan Kegiatan</span>
          </Link>

          {/* Button 5: Forum Kader */}
          <Link
            to="/posyandu?tab=kaders"
            className="kader-quick-item"
          >
            <div className="kader-quick-icon-wrap">
              <MessageSquare size={19} />
            </div>
            <span className="kader-quick-label">Forum Kader</span>
          </Link>
        </div>
      </div>
    </div>
  );
}
