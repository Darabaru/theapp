import React, { useState } from 'react';
import { Link } from 'react-router-dom';
import type { Session } from '@supabase/supabase-js';
import {
  Users, ClipboardCheck, CheckCircle2, QrCode, FileText,
  Megaphone, Heart, Home, BarChart3,
  ChevronRight, MapPin, Sparkles, Baby, Ticket, Scale,
  ShieldCheck, Building2, GraduationCap, Droplets, PhoneCall
} from 'lucide-react';
import { RoleModeSwitcher } from './components/RoleModeSwitcher';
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

type FormCategory = 'all' | 'kesehatan' | 'sosial' | 'lingkungan';

const KADER_FORMS_CATALOG = [
  {
    slug: 'kader_posyandu_ilp',
    title: 'Layanan Posyandu ILP',
    subtitle: 'Ibu hamil, balita, remaja & lansia (5 meja)',
    agency: 'Kemenkes RI',
    category: 'kesehatan' as const,
    badgeColor: 'green',
    rating: 'Wajib Bulanan',
    icon: Heart
  },
  {
    slug: 'kader_tpk_stunting',
    title: 'Pendampingan TPK Stunting',
    subtitle: 'Pemantauan gizi buruk, KMS & PMT balita',
    agency: 'BKKBN',
    category: 'kesehatan' as const,
    badgeColor: 'rose',
    rating: 'Prioritas Gizi',
    icon: Baby
  },
  {
    slug: 'kader_posyandu_aduan_spm',
    title: 'Pengaduan 6 Bidang SPM',
    subtitle: 'Laporan darurat kesehatan, sosial & tramtibum',
    agency: 'Permendagri 13/2024',
    category: 'sosial' as const,
    badgeColor: 'amber',
    rating: 'Respon Cepat',
    icon: Megaphone
  },
  {
    slug: 'kader_bansos_dtks',
    title: 'Verifikasi Bansos & DTKS',
    subtitle: 'Validasi lapangan PKH, sembako & warga rentan',
    agency: 'Kemensos RI',
    category: 'sosial' as const,
    badgeColor: 'blue',
    rating: 'Validasi KK',
    icon: Users
  },
  {
    slug: 'kader_stbm_rumah_sehat',
    title: 'Inspeksi Sanitasi & STBM',
    subtitle: 'Air bersih, jamban sehat, sampah & jentik DBD',
    agency: 'Dinkes Lingkungan',
    category: 'lingkungan' as const,
    badgeColor: 'teal',
    rating: 'Survei Rumah',
    icon: Droplets
  },
  {
    slug: 'kader_rtlh_bedah_rumah',
    title: 'Survei Bedah Rumah (RTLH)',
    subtitle: 'Penilaian atap, lantai, dinding & utilitas rumah',
    agency: 'Kementerian PUPR',
    category: 'lingkungan' as const,
    badgeColor: 'indigo',
    rating: 'Infrastruktur',
    icon: Home
  },
  {
    slug: 'kader_spm_pendidikan',
    title: 'Pendataan Anak Putus Sekolah',
    subtitle: 'Usia sekolah 7–18 tahun & kendala biaya/KIP',
    agency: 'Kemendikdasmen',
    category: 'sosial' as const,
    badgeColor: 'purple',
    rating: 'SPM Pendidikan',
    icon: GraduationCap
  }
];

export function KaderDashboard({
  session,
  tasks,
  onOpenScanner,
  isAdmin = false
}: KaderDashboardProps) {
  const [activeCategory, setActiveCategory] = useState<FormCategory>('all');

  const today = new Date();
  const days = ['Minggu', 'Senin', 'Selasa', 'Rabu', 'Kamis', 'Jumat', 'Sabtu'];
  const months = ['Jan', 'Feb', 'Mar', 'Apr', 'Mei', 'Jun', 'Jul', 'Agu', 'Sep', 'Okt', 'Nov', 'Des'];
  const dayName = days[today.getDay()];
  const dateNum = today.getDate();
  const monthName = months[today.getMonth()];

  const completedCount = tasks.filter(t => t.status === 'completed').length;
  const assignedCount = tasks.length;
  const pendingTasks = tasks.filter(t => t.status !== 'completed');
  const verifiedCount = completedCount;
  const kpiPct = Math.min(100, Math.round((verifiedCount / 5) * 100));

  const filteredForms = activeCategory === 'all'
    ? KADER_FORMS_CATALOG
    : KADER_FORMS_CATALOG.filter(f => f.category === activeCategory);

  return (
    <div className="kader-dash-root">
      {/* 1. COMPACT TOP MODE BAR (Single-line pill switcher, zero duplicate profile header) */}
      <div className="gojek-top-bar-row">
        <RoleModeSwitcher
          session={session}
          currentPortal="kader"
          isKader={true}
          isAdmin={isAdmin}
          compact={true}
        />
        <Link to="/posyandu" className="gojek-unit-pill" title="Buka Posyandu RW 07">
          <span className="gojek-unit-dot" />
          <span>Posyandu RW 07</span>
          <ChevronRight size={13} />
        </Link>
      </div>

      {/* 2. GOPAY-INSPIRED BLUE COMMAND CARD (Wallet/KPI Box + 3 Inline Quick Actions) */}
      <div className="gojek-command-card">
        <Link to="/posyandu" className="gojek-wallet-box">
          <div className="gojek-wallet-badge">
            <ShieldCheck size={13} />
            <span>Posyandu Kasih Ibu RW 07</span>
          </div>
          <div className="gojek-wallet-score">
            <strong>{verifiedCount} Selesai</strong>
            <span>· {assignedCount} Tugas</span>
          </div>
          <div className="gojek-wallet-progress-wrap">
            <div className="gojek-wallet-progress-bar">
              <div className="gojek-wallet-progress-fill" style={{ width: `${Math.max(12, kpiPct)}%` }} />
            </div>
            <span className="gojek-wallet-sub">Insentif Kader: {verifiedCount}/5 Warga</span>
          </div>
        </Link>

        <div className="gojek-command-actions">
          <button type="button" className="gojek-cmd-btn" onClick={onOpenScanner}>
            <span className="gojek-cmd-icon">
              <QrCode size={19} />
            </span>
            <span className="gojek-cmd-label">Scan QR</span>
          </button>

          <Link to="/kader/voucher" className="gojek-cmd-btn">
            <span className="gojek-cmd-icon">
              <Ticket size={19} />
              <span className="gojek-cmd-badge">Baru</span>
            </span>
            <span className="gojek-cmd-label">Voucher</span>
          </Link>

          <Link to="/posyandu?tab=timbang" className="gojek-cmd-btn">
            <span className="gojek-cmd-icon">
              <Scale size={19} />
            </span>
            <span className="gojek-cmd-label">Timbang</span>
          </Link>
        </div>
      </div>

      {/* 3. GOJEK SERVICE ICON DOCK (1-Row Pill Strip with Colorful Circular Badges) */}
      <div className="gojek-service-dock">
        <Link to="/posyandu?tab=timbang" className="gojek-dock-item">
          <span className="gojek-dock-circle green">
            <Baby size={20} />
          </span>
          <span className="gojek-dock-label">Meja Timbang</span>
        </Link>

        <Link to="/verifikasi" className="gojek-dock-item">
          <span className="gojek-dock-circle blue">
            <ClipboardCheck size={20} />
          </span>
          <span className="gojek-dock-label">Verifikasi</span>
        </Link>

        <Link to="/formulir" className="gojek-dock-item">
          <span className="gojek-dock-circle amber">
            <FileText size={20} />
          </span>
          <span className="gojek-dock-label">7 Formulir</span>
        </Link>

        <Link to="/posyandu?tab=spj" className="gojek-dock-item">
          <span className="gojek-dock-circle teal">
            <BarChart3 size={20} />
          </span>
          <span className="gojek-dock-label">Laporan SPJ</span>
        </Link>

        <Link to="/posyandu?tab=kaders" className="gojek-dock-item">
          <span className="gojek-dock-circle purple">
            <Building2 size={20} />
          </span>
          <span className="gojek-dock-label">Posyandu</span>
        </Link>
      </div>

      {/* 4. GOJEK DRIVER-STYLE LIVE TASK & POSYANDU STATUS CARD (Green Header Strip + Photo + Bottom CTA) */}
      <div className="gojek-driver-card">
        <div className="gojek-driver-strip">
          <div className="gojek-driver-strip-left">
            <span className="gojek-driver-icon-badge">
              <CheckCircle2 size={14} />
            </span>
            <span>
              {pendingTasks.length > 0
                ? `${pendingTasks.length} tugas kunjungan warga menunggu verifikasi`
                : 'Posyandu Kasih Ibu RW 07 · Siap Melayani Warga'}
            </span>
          </div>
          <span className="gojek-driver-eta">{dayName}, {dateNum} {monthName}</span>
        </div>

        <div className="gojek-driver-body">
          {tasks.length > 0 ? (
            <div className="gojek-task-list">
              {tasks.slice(0, 3).map(task => (
                <div key={task.id} className="gojek-task-item">
                  <div className="gojek-task-info">
                    <div className="gojek-task-top">
                      <strong>{task.full_name || 'Verifikasi Warga'}</strong>
                      <span className={`gojek-task-pill ${task.status === 'completed' ? 'done' : 'pending'}`}>
                        {task.status === 'completed' ? 'Selesai' : 'Ditugaskan'}
                      </span>
                    </div>
                    <p className="gojek-task-sub">
                      <MapPin size={12} style={{ flexShrink: 0 }} />
                      <span>{task.visit_address || `Wilayah ${task.area_code || 'RW 07'}`} · Tenggat {task.due_on}</span>
                    </p>
                  </div>
                  <div className="gojek-task-actions">
                    {task.visit_address && (
                      <a
                        href={`https://www.google.com/maps/search/?api=1&query=${encodeURIComponent(task.visit_address)}`}
                        target="_blank"
                        rel="noopener noreferrer"
                        className="gojek-task-map-btn"
                        title="Buka Google Maps"
                      >
                        Maps
                      </a>
                    )}
                    <Link to="/verifikasi" className="gojek-task-go-btn">
                      Buka <ChevronRight size={14} />
                    </Link>
                  </div>
                </div>
              ))}
            </div>
          ) : (
            <div className="gojek-driver-main">
              <div className="gojek-driver-info">
                <div className="gojek-driver-code">RW 07 · CIPONDOH INDAH</div>
                <div className="gojek-driver-name">
                  <span>Posyandu Kasih Ibu RW 07</span>
                  <span className="gojek-driver-dot">•</span>
                  <span className="gojek-driver-trips">106 Sasaran ILP</span>
                </div>
                <p className="gojek-driver-desc">
                  54 Balita · 12 Ibu Hamil · 40 Lansia · Jadwal Rutin Selasa Minggu Ke-2 (08:00–11:30 WIB)
                </p>
              </div>
              <div className="gojek-driver-avatar-wrap">
                <img
                  src="/assets/community-clean.png"
                  alt="Posyandu RW 07"
                  className="gojek-driver-avatar"
                />
                <span className="gojek-driver-rating">★ 4.9</span>
              </div>
            </div>
          )}

          <div className="gojek-driver-footer">
            <Link to="/verifikasi" className="gojek-driver-call-btn" title="Antrean Verifikasi Warga">
              <PhoneCall size={16} />
            </Link>
            <Link to="/posyandu" className="gojek-driver-chat-bar">
              <span>Kelola Meja Timbang, Presensi Acara &amp; SPJ Posyandu RW 07</span>
              <ChevronRight size={16} />
            </Link>
          </div>
        </div>
      </div>

      {/* 5. "TOP PICKS FOR YOU" STYLE: INSTRUMEN & FORMULIR KADER WITH FILTER PILLS + 2-COL GRID */}
      <section className="gojek-picks-section">
        <div className="gojek-picks-header">
          <div>
            <h2 className="gojek-picks-title">Instrumen &amp; Formulir Kader</h2>
            <p className="gojek-picks-sub">Pilih instrumen pendataan resmi sesuai kebutuhan warga di lapangan</p>
          </div>
          <Link to="/formulir" className="gojek-see-all">
            Semua (7) <ChevronRight size={14} />
          </Link>
        </div>

        {/* Category Filter Pills (Like Gojek All / Entertainment / Food / Lifestyle) */}
        <div className="gojek-filter-pills">
          <button
            type="button"
            className={`gojek-filter-pill ${activeCategory === 'all' ? 'active' : ''}`}
            onClick={() => setActiveCategory('all')}
          >
            Semua (7)
          </button>
          <button
            type="button"
            className={`gojek-filter-pill ${activeCategory === 'kesehatan' ? 'active' : ''}`}
            onClick={() => setActiveCategory('kesehatan')}
          >
            Kesehatan &amp; Gizi
          </button>
          <button
            type="button"
            className={`gojek-filter-pill ${activeCategory === 'sosial' ? 'active' : ''}`}
            onClick={() => setActiveCategory('sosial')}
          >
            Bansos &amp; SPM
          </button>
          <button
            type="button"
            className={`gojek-filter-pill ${activeCategory === 'lingkungan' ? 'active' : ''}`}
            onClick={() => setActiveCategory('lingkungan')}
          >
            Lingkungan &amp; Rumah
          </button>
        </div>

        {/* 2-Column Visual Service Cards */}
        <div className="gojek-forms-grid">
          {filteredForms.map(item => {
            const IconComponent = item.icon;
            return (
              <Link
                key={item.slug}
                to={`/formulir/${item.slug}`}
                className="gojek-form-card"
              >
                <div className={`gojek-form-visual ${item.badgeColor}`}>
                  <div className="gojek-form-icon-box">
                    <IconComponent size={22} />
                  </div>
                  <span className="gojek-form-agency-tag">{item.agency}</span>
                </div>
                <div className="gojek-form-body">
                  <h3 className="gojek-form-title">{item.title}</h3>
                  <p className="gojek-form-desc">{item.subtitle}</p>
                  <div className="gojek-form-meta">
                    <span className="gojek-form-star">★ {item.rating}</span>
                    <span className="gojek-form-cta">Isi Data →</span>
                  </div>
                </div>
              </Link>
            );
          })}
        </div>
      </section>

      {/* 6. GOFOOD KITCHEN STYLE PROMO BANNER (Katalog Program & Bantuan Warga) */}
      <Link to="/warga/program" className="gojek-kitchen-banner">
        <div className="gojek-kitchen-top">
          <div className="gojek-kitchen-copy">
            <span className="gojek-kitchen-badge">
              <Sparkles size={12} /> Program Warga &amp; Donatur
            </span>
            <h3>Katalog Bantuan &amp; Kuota Program</h3>
            <p>Pantau kuota sembako, PMT balita, dan bantuan warga yang sedang dibuka di wilayah Anda.</p>
          </div>
          <div className="gojek-kitchen-cta-circle">
            <ChevronRight size={20} />
          </div>
        </div>
      </Link>
    </div>
  );
}
