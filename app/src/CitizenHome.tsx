import {useState, useEffect} from 'react';
import {
  ArrowRight, Bell, Building2, Calendar, CheckCircle2, ChevronRight, 
  ExternalLink, HeartHandshake, Home, MapPin, QrCode, ShieldCheck, 
  ShoppingBasket, Sparkles, Ticket, Users, User, Clock
} from 'lucide-react';
import {Link} from 'react-router-dom';
import type {Session, SupabaseClient} from '@supabase/supabase-js';
import {RoleModeSwitcher} from './components/RoleModeSwitcher';
import './citizen-home.css';

type Program = {
  id: string;
  title: string;
  benefit_description: string;
  status: string;
  total_quota: number;
  reserved_quota: number;
  fulfilled_quota: number;
  target_audience?: 'warga'|'kader';
  claim_scope?: 'per_user'|'per_household';
};

type Case = {
  id: string;
  full_name: string;
  status: 'pending'|'assigned'|'needs_correction'|'verified';
  decision_note: string|null;
  identity_confirmed_at?: string|null;
};

type Props = {
  session: Session|null;
  client?: SupabaseClient|null;
  programs: Program[];
  registrations: Case[];
  hasNotice: boolean;
  isKader?: boolean;
  isAdmin?: boolean;
};

const statusText: Record<Case['status'], string> = {
  pending: 'Menunggu Tim',
  assigned: 'Dalam Verifikasi',
  needs_correction: 'Perlu Revisi',
  verified: 'Terverifikasi',
};

// Filter categories (Gojek pill chips)
const CATEGORIES = ['Semua', 'Sembako', 'Gizi Balita', 'Bansos Daerah', 'Donatur'];

// Promo banners (Gojek promo card style - punchy visual, no long paragraphs)
const PROMO_SLIDES = [
  {
    id: 'promo-1',
    badge: 'POSYANDU RW',
    title: 'Cek Gizi & Vitamin Balita',
    subtitle: 'Layanan rutin Posyandu balita & lansia',
    image: '/assets/community-clean.png',
    link: '/warga/status',
    cta: 'Cek Jadwal',
  },
  {
    id: 'promo-2',
    badge: 'TANGERANG SEHAT',
    title: 'Gotong Royong Bebas Jentik',
    subtitle: 'Cegah DBD bersama warga kelurahan',
    image: '/assets/delivery-clean.png',
    link: '/warga/status',
    cta: 'Lihat Info',
  },
  {
    id: 'promo-3',
    badge: 'SOLIDARITAS',
    title: 'Bantuan Pangan DaraBaru',
    subtitle: 'Voucher digital langsung di posyandu',
    image: '/assets/sembako-banner.png',
    link: '/warga/program',
    cta: 'Buka Program',
  },
];

// Visual Programs (Reference: Japanese / Indian / Pizza food cards)
const VISUAL_PROGRAMS = [
  {
    id: 'prog-1',
    category: 'Sembako',
    title: 'Beras Premium 5kg & Minyak',
    sponsor: 'H. Andi Pratama',
    tag: 'Sisa 320 kuota',
    quizTag: 'Kuis 30s',
    image: '/assets/program-groceries.png',
    link: '/warga/donasi',
  },
  {
    id: 'prog-2',
    category: 'Gizi Balita',
    title: 'Susu Formula & Vitamin Balita',
    sponsor: 'CSR Peduli Gizi',
    tag: 'Sisa 145 kuota',
    quizTag: 'Kuis 30s',
    image: '/assets/community-clean.png',
    link: '/warga/donasi',
  },
  {
    id: 'prog-3',
    category: 'Bansos Daerah',
    title: 'Paket SPM Pangan Daerah',
    sponsor: 'Pemerintah Daerah',
    tag: 'Bansos Resmi',
    quizTag: 'Verifikasi KK',
    image: '/assets/delivery-clean.png',
    link: '/warga/program',
  },
  {
    id: 'prog-4',
    category: 'Sembako',
    title: 'Sembako Berkah Posyandu RW',
    sponsor: 'Dewan Peduli',
    tag: 'Sisa 85 kuota',
    quizTag: 'Kuis 30s',
    image: '/assets/sembako-banner.png',
    link: '/warga/donasi',
  },
];

export function CitizenHome({
  session,
  client,
  programs,
  registrations,
  hasNotice,
  isKader = false,
  isAdmin = false,
}: Props) {
  const program = programs.find(item => item.status === 'published' && (item.target_audience ?? 'warga') === 'warga');
  const latest = registrations[0];
  const name = typeof session?.user.user_metadata?.display_name === 'string'
    ? session.user.user_metadata.display_name.trim().split(/\s+/)[0] : '';
  const next = latest?.status === 'needs_correction' ? `/warga/daftar?case=${latest.id}` : '/warga/status';

  // Active filter state
  const [selectedCategory, setSelectedCategory] = useState('Semua');

  // Carousel slide state
  const [activeSlide, setActiveSlide] = useState(0);

  useEffect(() => {
    const timer = setInterval(() => {
      setActiveSlide((prev) => (prev + 1) % PROMO_SLIDES.length);
    }, 4500);
    return () => clearInterval(timer);
  }, []);

  // Filtered programs
  const displayedPrograms = selectedCategory === 'Semua'
    ? VISUAL_PROGRAMS
    : VISUAL_PROGRAMS.filter(p => p.category === selectedCategory || (selectedCategory === 'Donatur' && p.quizTag.includes('Kuis')));

  return (
    <div className="citizen-app-root">
      {/* 1. Header Bar: Profile greeting + Notification */}
      <header className="citizen-top-bar">
        <div className="citizen-user-greeting">
          <div className="citizen-user-avatar" aria-hidden="true">
            {name ? name.slice(0, 1).toUpperCase() : <User size={18} strokeWidth={2.5}/>}
          </div>
          <div className="citizen-user-info">
            <span className="citizen-welcome-sub">Selamat datang,</span>
            <strong className="citizen-user-name">{name || 'Warga'}</strong>
          </div>
        </div>

        <div className="citizen-top-actions">
          <Link to={session ? '/warga/status' : '/masuk'} className="citizen-bell-btn" aria-label="Notifikasi">
            <Bell size={20}/>
            <span className="citizen-bell-badge" aria-hidden="true"/>
          </Link>
        </div>
      </header>

      {/* Role Mode Switcher if Kader / Admin */}
      {session && isKader ? (
        <div className="citizen-role-switcher-wrap">
          <RoleModeSwitcher
            session={session}
            currentPortal="warga"
            isKader={isKader}
            isAdmin={isAdmin}
          />
        </div>
      ) : null}

      {/* 2. Gopay-Style Wallet / Voucher Card */}
      <section className="citizen-wallet-card" aria-label="Status Voucher Anda">
        <div className="wallet-card-main">
          <div className="wallet-badge-row">
            <span className="wallet-label">VOUCHER WARGA</span>
            <span className="wallet-dot">•</span>
            <span className="wallet-timer"><Clock size={11}/> 18 hari tersisa</span>
          </div>
          <h2 className="wallet-voucher-title">1 Paket Sembako Siap Ambil</h2>
          <span className="wallet-voucher-meta">Posyandu RW 04 • Beras 5kg &amp; Minyak</span>
        </div>

        <div className="wallet-actions-divider"/>

        <div className="wallet-card-actions">
          <Link to={session ? '/warga/qr' : '/masuk?lanjut=/warga/qr'} className="wallet-action-pill" aria-label="Pakai QR Voucher">
            <QrCode size={18} strokeWidth={2.4}/>
            <span>Pindai QR</span>
          </Link>
          <Link to={session ? '/warga/status' : '/masuk'} className="wallet-action-pill outline" aria-label="Riwayat Bantuan">
            <Ticket size={16}/>
            <span>Riwayat</span>
          </Link>
        </div>
      </section>

      {/* 3. Gojek-Style Service Icons (Single row, visual flat icon shortcuts) */}
      <nav className="citizen-service-grid" aria-label="Menu Layanan Utama">
        <Link to="/warga/program" className="citizen-service-item">
          <div className="service-icon-box bg-blue">
            <ShoppingBasket size={22} strokeWidth={2.2}/>
          </div>
          <span className="service-name">Bansos</span>
        </Link>

        <Link to={session ? '/warga/keluarga' : '/masuk'} className="citizen-service-item">
          <div className="service-icon-box bg-purple">
            <Home size={22} strokeWidth={2.2}/>
          </div>
          <span className="service-name">Keluarga</span>
        </Link>

        <Link to={session ? '/warga/qr' : '/masuk?lanjut=/warga/qr'} className="citizen-service-item highlight">
          <div className="service-icon-box bg-qr">
            <QrCode size={22} strokeWidth={2.4}/>
          </div>
          <span className="service-name">Pindai QR</span>
        </Link>

        <Link to="/warga/donasi" className="citizen-service-item">
          <div className="service-icon-box bg-red">
            <HeartHandshake size={22} strokeWidth={2.2}/>
          </div>
          <span className="service-name">Donatur</span>
        </Link>

        <Link to={session ? '/warga/status' : '/masuk'} className="citizen-service-item">
          <div className="service-icon-box bg-emerald">
            <Building2 size={22} strokeWidth={2.2}/>
          </div>
          <span className="service-name">Posyandu</span>
        </Link>
      </nav>

      {/* 4. Active Status Card (Gojek Driver Status Style) */}
      {latest ? (
        <section className="citizen-tracker-card" aria-label="Status Layanan Aktif">
          <div className="tracker-top-bar">
            <span className="tracker-status-indicator"/>
            <span className="tracker-header-text">Status: <strong>{statusText[latest.status]}</strong></span>
            <Link to={next} className="tracker-link">
              Lihat <ChevronRight size={13}/>
            </Link>
          </div>
          <div className="tracker-body">
            <div className="tracker-info">
              <strong className="tracker-name">{latest.full_name}</strong>
              <span className="tracker-sub">Verifikasi identitas warga oleh kader</span>
            </div>
            <Link to={next} className="tracker-action-btn">
              Detail
            </Link>
          </div>
        </section>
      ) : session ? (
        <section className="citizen-onboarding-chip" aria-label="Lengkapi data profil">
          <div className="onboarding-chip-content">
            <ShieldCheck size={18} className="onboarding-icon"/>
            <span>Lengkapi NIK &amp; Kartu Keluarga</span>
          </div>
          <Link to="/warga/daftar" className="onboarding-chip-btn">
            Lengkapi <ArrowRight size={12}/>
          </Link>
        </section>
      ) : null}

      {/* 5. GoFood Kitchen Style Visual Promo Banner */}
      <section className="citizen-promo-slider" aria-label="Iklan Layanan & Promo">
        <div className="promo-viewport">
          {PROMO_SLIDES.map((slide, idx) => (
            <div
              key={slide.id}
              className={`promo-slide-item ${activeSlide === idx ? 'active' : ''}`}
              style={{
                backgroundImage: `linear-gradient(90deg, rgba(7, 36, 86, 0.95) 0%, rgba(9, 64, 153, 0.82) 60%, rgba(9, 64, 153, 0.3) 100%), url(${slide.image})`
              }}
            >
              <div className="promo-content">
                <span className="promo-badge">{slide.badge}</span>
                <h3 className="promo-title">{slide.title}</h3>
                <span className="promo-sub">{slide.subtitle}</span>
                <Link to={slide.link} className="promo-btn">
                  {slide.cta} <ArrowRight size={13}/>
                </Link>
              </div>
            </div>
          ))}
        </div>

        <div className="promo-dots">
          {PROMO_SLIDES.map((_, idx) => (
            <button
              key={idx}
              type="button"
              className={`promo-dot ${activeSlide === idx ? 'active' : ''}`}
              onClick={() => setActiveSlide(idx)}
              aria-label={`Slide ${idx + 1}`}
            />
          ))}
        </div>
      </section>

      {/* 6. Filter Chips (Gojek Pill Filters: [All] [Entertainment] [Food] [Lifestyle]) */}
      <section className="citizen-chips-wrapper" aria-label="Filter Kategori Bantuan">
        <div className="citizen-chips-scroll">
          {CATEGORIES.map(cat => (
            <button
              key={cat}
              type="button"
              className={`citizen-filter-chip ${selectedCategory === cat ? 'active' : ''}`}
              onClick={() => setSelectedCategory(cat)}
            >
              {cat}
            </button>
          ))}
        </div>
      </section>

      {/* 7. Product / Program Cards Grid (Reference: Japanese / Indian / Pizza Place cards) */}
      <section className="citizen-program-section" aria-label="Daftar Program Bantuan">
        <div className="section-head-row">
          <h2 className="section-title">Program Pilihan</h2>
          <Link to="/warga/donasi" className="section-more-link">
            Lihat Semua <ChevronRight size={14}/>
          </Link>
        </div>

        <div className="citizen-visual-grid">
          {displayedPrograms.map(prog => (
            <Link key={prog.id} to={prog.link} className="citizen-program-card">
              <div className="program-card-thumb">
                <img src={prog.image} alt={prog.title} loading="lazy" />
                <span className="program-card-tag">{prog.tag}</span>
              </div>
              <div className="program-card-details">
                <h3 className="program-card-title">{prog.title}</h3>
                <div className="program-card-meta">
                  <span className="program-sponsor">{prog.sponsor}</span>
                  <span className="program-quiz-badge">{prog.quizTag}</span>
                </div>
              </div>
            </Link>
          ))}
        </div>
      </section>
    </div>
  );
}
