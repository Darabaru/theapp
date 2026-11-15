import {useState, useEffect} from 'react';
import {
  ArrowRight, Building2, ChevronRight, Clock, 
  HeartHandshake, Home, QrCode, ShieldCheck, 
  ShoppingBasket, Ticket
} from 'lucide-react';
import {Link} from 'react-router-dom';
import type {Session, SupabaseClient} from '@supabase/supabase-js';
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
const CATEGORIES = ['Semua', 'Sembako', 'Gizi Balita', 'Bansos SPM', 'Donatur'];

// Mock Tangerang Banner Ads (Gambar 1: Banner Iklan Geser Tangerang)
const TANGERANG_BANNER_SLIDES = [
  {
    id: 'slide-1',
    badge: 'KOTA TANGERANG • LAYANAN WARGA',
    title: 'Cek Gizi Balita & Posyandu Tangerang',
    description: 'Pemeriksaan rutin setiap bulan di posyandu terdekat lingkungan Anda.',
    image: '/assets/community-clean.png',
    link: '/warga/status',
    cta: 'Lihat Jadwal',
  },
  {
    id: 'slide-2',
    badge: 'PROGRAM KELURAHAN • TANGERANG BERSIH',
    title: 'Gotong Royong Bebas Jentik & Sampah',
    description: 'Mari jaga kebersihan lingkungan demi kesehatan keluarga kita bersama.',
    image: '/assets/delivery-clean.png',
    link: '/warga/status',
    cta: 'Lihat Info',
  },
  {
    id: 'slide-3',
    badge: 'SOLIDARITAS WARGA • DARABARU',
    title: 'Satu Pintu Bantuan & Kepedulian Bersama',
    description: 'Menghubungkan warga, kader posyandu, dan sponsor peduli Tangerang.',
    image: '/assets/sembako-banner.png',
    link: '/warga/program',
    cta: 'Buka Program',
  },
];

// Interactive Visual Program Cards (Gambar 3: Slide Kanan Kiri)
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
    category: 'Bansos SPM',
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
  programs,
  registrations,
  isKader = false,
}: Props) {
  const latest = registrations[0];
  const next = latest?.status === 'needs_correction' ? `/warga/daftar?case=${latest.id}` : '/warga/status';

  // Filter chips state
  const [selectedCategory, setSelectedCategory] = useState('Semua');

  // Hero carousel auto-rotate state
  const [activeSlide, setActiveSlide] = useState(0);

  useEffect(() => {
    const timer = setInterval(() => {
      setActiveSlide((prev) => (prev + 1) % TANGERANG_BANNER_SLIDES.length);
    }, 5000);
    return () => clearInterval(timer);
  }, []);

  const displayedPrograms = selectedCategory === 'Semua'
    ? VISUAL_PROGRAMS
    : VISUAL_PROGRAMS.filter(p => p.category === selectedCategory || (selectedCategory === 'Donatur' && p.quizTag.includes('Kuis')));

  return (
    <div className="citizen-app-root">
      {/* 1. Gambar 1: Banner Iklan Geser Tangerang (Auto-rotating 5s) */}
      <section className="citizen-hero-slider" aria-label="Iklan Layanan Warga">
        <div className="citizen-carousel-viewport">
          {TANGERANG_BANNER_SLIDES.map((slide, idx) => (
            <div 
              key={slide.id} 
              className={`citizen-slide-item ${activeSlide === idx ? 'active' : ''}`}
              style={{
                backgroundImage: `linear-gradient(90deg, rgba(8, 48, 116, 0.94) 0%, rgba(7, 70, 160, 0.82) 58%, rgba(6, 79, 165, 0.35) 100%), url(${slide.image})`
              }}
            >
              <div className="citizen-slide-content">
                <span className="citizen-slide-badge">{slide.badge}</span>
                <h2>{slide.title}</h2>
                <p>{slide.description}</p>
                <Link to={slide.link} className="citizen-slide-cta">
                  {slide.cta} <ChevronRight size={14}/>
                </Link>
              </div>
            </div>
          ))}
        </div>

        {/* Carousel Indicator Dots */}
        <div className="citizen-slider-dots">
          {TANGERANG_BANNER_SLIDES.map((_, idx) => (
            <button
              key={idx}
              type="button"
              className={`citizen-slider-dot ${activeSlide === idx ? 'active' : ''}`}
              onClick={() => setActiveSlide(idx)}
              aria-label={`Buka slide ${idx + 1}`}
            />
          ))}
        </div>
      </section>

      {/* 2. Menu Layanan Cepat (Gojek-Style Single Row Flat Icons) */}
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

      {/* 3. Gambar 4: Status Verifikasi 3x Lebih Simple & Minimalis */}
      {latest ? (
        <Link to={next} className="citizen-status-minimal" aria-label="Status pendaftaran">
          <div className="status-minimal-left">
            <span className="status-pulse-dot" />
            <span className="status-minimal-badge">{statusText[latest.status]}</span>
            <span className="status-minimal-divider">•</span>
            <strong className="status-minimal-name">{latest.full_name}</strong>
          </div>
          <div className="status-minimal-right">
            <span>Detail</span>
            <ChevronRight size={14} />
          </div>
        </Link>
      ) : session ? (
        <Link to="/warga/daftar" className="citizen-status-minimal onboarding" aria-label="Lengkapi data profil">
          <div className="status-minimal-left">
            <ShieldCheck size={16} className="status-shield-icon" />
            <span className="status-minimal-name">Lengkapi NIK &amp; Kartu Keluarga</span>
          </div>
          <div className="status-minimal-right">
            <span>Lengkapi</span>
            <ArrowRight size={13} />
          </div>
        </Link>
      ) : null}

      {/* 4. Voucher Siap Ambil Card (Clean & Compact) */}
      <section className="citizen-voucher-strip" aria-label="Voucher Aktif Anda">
        <div className="voucher-strip-left">
          <div className="voucher-strip-badge">
            <Ticket size={12}/>
            <span>1 VOUCHER SIAP AMBIL</span>
          </div>
          <strong>Paket Sembako Posyandu RW 04</strong>
          <small><Clock size={11}/> Beras 5kg, Minyak 2L • Sisa 18 hari</small>
        </div>
        <Link to={session ? '/warga/qr' : '/masuk'} className="voucher-strip-btn">
          <QrCode size={15}/>
          <span>Buka QR</span>
        </Link>
      </section>

      {/* 5. Filter Chips (Gojek Pill Filters) */}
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

      {/* 6. Gambar 3: Program Pilihan SLIDE KANAN KIRI (Interaktif Horizontal Swipe) */}
      <section className="citizen-program-section" aria-label="Daftar Program Bantuan">
        <div className="section-head-row">
          <h2 className="section-title">Program Pilihan</h2>
          <Link to="/warga/donasi" className="section-more-link">
            Lihat Semua <ChevronRight size={14}/>
          </Link>
        </div>

        <div className="citizen-visual-scroll">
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
