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
  const displayName = session?.user?.user_metadata?.display_name || 'Kader';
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
  const assignedCount = tasks.length;
  const verifiedCount = completedCount;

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
              <span>{Array.from(new Set(tasks.map(t=>t.area_code))).join(', ') || 'Wilayah mengikuti penugasan'}</span>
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
          <div className="kader-metric-label">Kunjungan Selesai</div>
        </div>

        {/* Metric 2 */}
        <div className="kader-metric-card">
          <div className="kader-metric-icon-wrap">
            <ClipboardCheck size={16} />
          </div>
          <div className="kader-metric-number">{assignedCount}</div>
          <div className="kader-metric-label">Tugas Kunjungan</div>
        </div>

        {/* Metric 3 */}
        <div className="kader-metric-card">
          <div className="kader-metric-icon-wrap">
            <CheckCircle2 size={16} />
          </div>
          <div className="kader-metric-number">{tasks.length ? Math.round(completedCount / tasks.length * 100)+'%' : '—'}</div>
          <div className="kader-metric-label">Tingkat Penyelesaian</div>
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

      <section className="kader-section">
        <h2 className="kader-section-title">Tugas kunjungan</h2>
        {tasks.length===0 ? <p>Belum ada tugas kunjungan.</p> : tasks.map(task=><article className="kader-agenda-card" key={task.id}>
          <div><strong>{task.full_name || 'Verifikasi warga'}</strong>
            <p>{task.due_on} · {task.status==='completed'?'Selesai':'Ditugaskan'}</p>
            {task.visit_address && <p>{task.visit_address}</p>}
          </div>
          {task.visit_address && <a href={'https://www.google.com/maps/search/?api=1&query='+encodeURIComponent(task.visit_address)} target="_blank" rel="noopener noreferrer">Lihat alamat</a>}
        </article>)}
      </section>
      <section className="kader-section"><Link className="kader-program-banner" to="/warga/program">Lihat katalog program</Link></section>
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
