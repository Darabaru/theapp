import React, { useState, useEffect, useCallback, useMemo } from 'react';
import {
  Calendar,
  Layers,
  Users,
  Store,
  Plus,
  X,
  ChevronLeft,
  ChevronRight,
  TrendingUp,
  ShieldCheck,
  CheckCircle2,
  FileText,
  CheckSquare,
  Camera,
  Scan,
  Mic,
  Activity,
  ArrowUpRight,
  Maximize2,
  Download,
  Share2,
  Sparkles,
  Award,
  Compass,
  MapPin,
  Flame,
  Volume2,
} from 'lucide-react';
import './green-mobile-luxury.css';

// Type definitions for Smart Activity Stack
export interface ActivityItem {
  id: string;
  type: 'detail' | 'quick-action' | 'map-drilldown' | 'tab' | 'scanner' | 'camera' | 'voicenote';
  title: string;
  data?: any;
}

export type MobileTab = 'overview' | 'wilayah' | 'suara' | 'warung';

interface GreenMobileAppProps {
  onSwitchToDesktop?: () => void;
}

export const GreenMobileApp: React.FC<GreenMobileAppProps> = ({ onSwitchToDesktop }) => {
  // Navigation & Activity Stack State
  const [activeTab, setActiveTab] = useState<MobileTab>('overview');
  const [activityStack, setActivityStack] = useState<ActivityItem[]>([]);
  const [isFabOpen, setIsFabOpen] = useState<boolean>(false);
  const [activeDetail, setActiveDetail] = useState<{
    id: string;
    title: string;
    category: string;
    content: React.ReactNode;
  } | null>(null);

  // Quick Action Sheet State
  const [activeQuickAction, setActiveQuickAction] = useState<string | null>(null);

  // Interactive States
  const [activeKecamatan, setActiveKecamatan] = useState<string | null>(null);
  const [isRecordingVoice, setIsRecordingVoice] = useState<boolean>(false);
  const [voiceSeconds, setVoiceSeconds] = useState<number>(0);
  const [scannedNik, setScannedNik] = useState<string | null>(null);
  const [isScanning, setIsScanning] = useState<boolean>(false);

  // Voice note timer effect
  useEffect(() => {
    let interval: any = null;
    if (isRecordingVoice) {
      interval = setInterval(() => {
        setVoiceSeconds((prev) => prev + 1);
      }, 1000);
    } else {
      setVoiceSeconds(0);
    }
    return () => clearInterval(interval);
  }, [isRecordingVoice]);

  // SMART ACTIVITY STACK PUSH
  const pushActivity = useCallback((item: ActivityItem) => {
    setActivityStack((prev) => [...prev, item]);
    // Push fake browser history state so Android/iOS back button triggers popstate
    window.history.pushState({ activityId: item.id }, '');
  }, []);

  // SMART ACTIVITY STACK POP (The core "Tombol Back Kembali ke Aktivitas Sebelumnya")
  const handleBack = useCallback(() => {
    if (activityStack.length === 0) {
      if (activeTab !== 'overview') {
        setActiveTab('overview');
      }
      return;
    }

    const currentTop = activityStack[activityStack.length - 1];
    setActivityStack((prev) => prev.slice(0, -1));

    // Teardown the specific active container / popup based on popped activity
    if (currentTop.type === 'quick-action') {
      setIsFabOpen(false);
      setActiveQuickAction(null);
    } else if (currentTop.type === 'detail') {
      setActiveDetail(null);
    } else if (currentTop.type === 'map-drilldown') {
      setActiveKecamatan(null);
    } else if (currentTop.type === 'scanner' || currentTop.type === 'camera' || currentTop.type === 'voicenote') {
      setActiveQuickAction(null);
      setIsRecordingVoice(false);
      setIsScanning(false);
    } else if (currentTop.type === 'tab') {
      // Restore previous tab from stack
      const prevTabItem = activityStack
        .slice(0, -1)
        .reverse()
        .find((item) => item.type === 'tab');
      if (prevTabItem) {
        setActiveTab(prevTabItem.data as MobileTab);
      } else {
        setActiveTab('overview');
      }
    }
  }, [activityStack, activeTab]);

  // Listen to browser hardware back button
  useEffect(() => {
    const onPopState = () => {
      if (activityStack.length > 0) {
        handleBack();
      }
    };
    window.addEventListener('popstate', onPopState);
    return () => window.removeEventListener('popstate', onPopState);
  }, [activityStack, handleBack]);

  // Tab switcher with stack logging
  const switchTab = (tab: MobileTab) => {
    if (activeTab === tab) return;
    setIsFabOpen(false);
    setActiveDetail(null);
    setActiveKecamatan(null);
    setActiveQuickAction(null);
    pushActivity({
      id: `tab-${tab}`,
      type: 'tab',
      title: tab === 'overview' ? 'Overview' : tab === 'wilayah' ? 'Peta Spasial' : tab === 'suara' ? 'Kekuatan Suara' : 'Jaringan Warung',
      data: tab,
    });
    setActiveTab(tab);
  };

  // Open detail container ("Container Baru" with minimal words)
  const openDetailContainer = (id: string, title: string, category: string, content: React.ReactNode) => {
    setActiveDetail({ id, title, category, content });
    pushActivity({
      id: `detail-${id}`,
      type: 'detail',
      title,
      data: { id, category },
    });
  };

  // Open quick action modal from FAB grid
  const handleQuickActionClick = (actionId: string, title: string) => {
    setIsFabOpen(false);
    setActiveQuickAction(actionId);
    pushActivity({
      id: `action-${actionId}`,
      type: 'quick-action',
      title,
      data: actionId,
    });

    if (actionId === 'scan') {
      setIsScanning(true);
      setTimeout(() => {
        setScannedNik('3674032911920008');
        setIsScanning(false);
      }, 1600);
    }
  };

  // Active Title for Header
  const currentHeaderTitle = useMemo(() => {
    if (activeDetail) return activeDetail.title;
    if (activeQuickAction) {
      if (activeQuickAction === 'nik') return 'Input NIK & KK';
      if (activeQuickAction === 'kanvas') return 'Kanvas Lapangan';
      if (activeQuickAction === 'foto') return 'Kamera Bukti C1';
      if (activeQuickAction === 'scan') return 'Pemindai KTP OCR';
      if (activeQuickAction === 'voice') return 'Memo Suara Intelijen';
      if (activeQuickAction === 'sainte') return 'Kalkulator Kursi';
    }
    if (activeTab === 'wilayah' && activeKecamatan) return `Kecamatan ${activeKecamatan}`;
    if (activeTab === 'overview') return 'Executive Command';
    if (activeTab === 'wilayah') return 'Radar Teritorial';
    if (activeTab === 'suara') return 'Mandat Sainte-Laguë';
    if (activeTab === 'warung') return 'Basis Grassroots';
    return 'Green OS Banten III';
  }, [activeDetail, activeQuickAction, activeTab, activeKecamatan]);

  return (
    <div className="mob-app-root">
      {/* Ambient Luxury Emerald Mesh */}
      <div className="mob-ambient-mesh" aria-hidden="true">
        <div className="mob-mesh-orb-1" />
        <div className="mob-mesh-orb-2" />
        <div className="mob-mesh-orb-3" />
      </div>

      {/* Floating Top Header */}
      <header className="mob-top-header">
        <div style={{ display: 'flex', alignItems: 'center', gap: '8px' }}>
          {activityStack.length > 0 || activeTab !== 'overview' ? (
            <button
              type="button"
              className="mob-back-btn"
              onClick={handleBack}
              title="Kembali ke aktivitas sebelumnya"
            >
              <ChevronLeft size={16} />
              <span>Kembali</span>
            </button>
          ) : (
            <div style={{ display: 'flex', alignItems: 'center', gap: '7px' }}>
              <img
                src="/assets/logo-pkb.png"
                alt="PKB"
                style={{ width: '22px', height: '22px', objectFit: 'contain' }}
              />
              <span style={{ fontSize: '0.8rem', fontWeight: 800, color: '#042A1B', letterSpacing: '-0.02em' }}>
                GREEN OS
              </span>
            </div>
          )}
        </div>

        <div className="mob-header-title">{currentHeaderTitle}</div>

        <div style={{ display: 'flex', alignItems: 'center', gap: '6px' }}>
          <div className="mob-header-chip">
            <span className="mob-pulse-dot" />
            <span>H-782</span>
          </div>
          {onSwitchToDesktop && (
            <button
              type="button"
              onClick={onSwitchToDesktop}
              style={{
                border: 'none',
                background: 'rgba(255,255,255,0.7)',
                borderRadius: '8px',
                padding: '4px',
                cursor: 'pointer',
                color: '#0A5C36',
              }}
              title="Beralih ke Layar Desktop"
            >
              <Maximize2 size={14} />
            </button>
          )}
        </div>
      </header>

      {/* Main View Area */}
      <main style={{ padding: '1rem', position: 'relative', zIndex: 10 }}>
        {/* ================================================================= */}
        {/* VIEW 1: EXECUTIVE OVERVIEW (DOMINATED BY IMAGERY & GRAPHS)       */}
        {/* ================================================================= */}
        {activeTab === 'overview' && (
          <div style={{ animation: 'mobFadeIn 0.25s ease both' }}>
            {/* Visual Hero Candidate Slot */}
            <div className="mob-hero-visual">
              <div className="mob-hero-avatar-row">
                <div className="mob-hero-avatar-ring">
                  <img
                    src="/assets/rano-alfath-tangerang-hero.jpg"
                    alt="H. Rano Alfath"
                    className="mob-hero-avatar-img"
                  />
                </div>
                <div style={{ flex: 1 }}>
                  <span className="mob-hero-badge">
                    <Award size={11} /> Mandat Kursi ke-1 PKB DPR RI
                  </span>
                  <div style={{ fontSize: '1.15rem', fontWeight: 800, letterSpacing: '-0.02em', lineHeight: 1.2 }}>
                    H. Rano Alfath, S.H., M.H.
                  </div>
                  <div style={{ fontSize: '0.75rem', opacity: 0.85, marginTop: '2px' }}>
                    Dapil Banten III (Tangerang Raya)
                  </div>
                </div>
              </div>

              {/* Stat Capsules */}
              <div className="mob-stat-capsule-grid">
                <div className="mob-stat-capsule">
                  <div className="mob-stat-capsule-val">142.8k</div>
                  <div className="mob-stat-capsule-lbl">Target Suara</div>
                </div>
                <div className="mob-stat-capsule">
                  <div className="mob-stat-capsule-val" style={{ color: '#F2C96B' }}>97.6k</div>
                  <div className="mob-stat-capsule-lbl">Suara Terkunci</div>
                </div>
                <div className="mob-stat-capsule">
                  <div className="mob-stat-capsule-val" style={{ color: '#34D399' }}>68.4%</div>
                  <div className="mob-stat-capsule-lbl">Sainte-Laguë</div>
                </div>
              </div>

              <div style={{ display: 'flex', justifyContent: 'flex-end', marginTop: '0.85rem' }}>
                <button
                  type="button"
                  className="mob-detail-pill mob-gold-pill"
                  onClick={() =>
                    openDetailContainer(
                      'mandat-detail',
                      'Rincian Mandat Politik',
                      'Executive Intel',
                      <div style={{ display: 'flex', flexDirection: 'column', gap: '1rem' }}>
                        <div style={{ fontSize: '0.85rem', color: '#334155', lineHeight: 1.5 }}>
                          Kalkulasi Sainte-Laguë DPR RI Dapil Banten III memproyeksikan perolehan suara PKB sebesar <strong>142.800 suara sah</strong> untuk mengunci Kursi ke-1 dari total 10 alokasi kursi parlemen.
                        </div>
                        <div style={{ background: '#F8FAF9', borderRadius: '16px', padding: '1rem', border: '1px solid rgba(10,92,54,0.15)' }}>
                          <div style={{ fontSize: '0.75rem', fontWeight: 700, color: '#0A5C36', marginBottom: '6px' }}>
                            DISTRIBUSI PEROLEHAN PER WILAYAH
                          </div>
                          <div style={{ display: 'flex', justifyContent: 'space-between', padding: '6px 0', borderBottom: '1px solid #E2E8F0', fontSize: '0.8rem' }}>
                            <span>Kabupaten Tangerang</span>
                            <strong>62.400 Suara</strong>
                          </div>
                          <div style={{ display: 'flex', justifyContent: 'space-between', padding: '6px 0', borderBottom: '1px solid #E2E8F0', fontSize: '0.8rem' }}>
                            <span>Kota Tangerang</span>
                            <strong>48.900 Suara</strong>
                          </div>
                          <div style={{ display: 'flex', justifyContent: 'space-between', padding: '6px 0', fontSize: '0.8rem' }}>
                            <span>Kota Tangerang Selatan</span>
                            <strong>31.500 Suara</strong>
                          </div>
                        </div>
                      </div>
                    )
                  }
                >
                  <span>Detail Mandat</span>
                  <ArrowUpRight size={13} />
                </button>
              </div>
            </div>

            {/* Visual Radial Gauge Card (Minimal Text, Dominant Graph) */}
            <div className="mob-frosted-card">
              <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginBottom: '0.75rem' }}>
                <div style={{ fontSize: '0.85rem', fontWeight: 800, color: '#042A1B' }}>
                  Akurasi Target Sainte-Laguë
                </div>
                <button
                  type="button"
                  className="mob-detail-pill"
                  onClick={() =>
                    openDetailContainer(
                      'radial-gauge-detail',
                      'Simulasi Sainte-Laguë',
                      'Matematika Pemilu',
                      <div style={{ display: 'flex', flexDirection: 'column', gap: '0.85rem' }}>
                        <div style={{ fontSize: '0.825rem', color: '#475569', lineHeight: 1.5 }}>
                          Metode Sainte-Laguë membagi total suara sah partai dengan bilangan ganjil 1, 3, 5, 7, 9. Dengan perolehan saat ini sebesar 97.640 suara (68.4%), posisi Kursi ke-1 berada di zona aman dengan margin surplus +28.420 suara di atas ambang batas kritis.
                        </div>
                        <div style={{ height: '180px', width: '100%', background: '#F0FDF4', borderRadius: '18px', display: 'flex', alignItems: 'center', justifyContent: 'center' }}>
                          <span style={{ fontSize: '0.8rem', fontWeight: 700, color: '#0A5C36' }}>
                            Quotient Pembagi 1: 97.640 ➔ Lolos Kursi 1
                          </span>
                        </div>
                      </div>
                    )
                  }
                >
                  <span>Detail</span>
                  <ArrowUpRight size={13} />
                </button>
              </div>

              {/* Pure SVG Luxury Circular Radial Dial */}
              <div style={{ display: 'flex', alignItems: 'center', justifyContent: 'center', position: 'relative', height: '170px' }}>
                <svg viewBox="0 0 200 200" style={{ width: '170px', height: '170px' }}>
                  <defs>
                    <linearGradient id="emeraldDialGrad" x1="0%" y1="0%" x2="100%" y2="100%">
                      <stop offset="0%" stopColor="#F2C96B" />
                      <stop offset="50%" stopColor="#10B981" />
                      <stop offset="100%" stopColor="#0A5C36" />
                    </linearGradient>
                  </defs>
                  {/* Track Background */}
                  <circle cx="100" cy="100" r="76" fill="none" stroke="#E2E8F0" strokeWidth="14" />
                  {/* Progress Arc: 68.4% of 477.5 circumference = ~326 */}
                  <circle
                    cx="100"
                    cy="100"
                    r="76"
                    fill="none"
                    stroke="url(#emeraldDialGrad)"
                    strokeWidth="14"
                    strokeDasharray="477.5"
                    strokeDashoffset="150"
                    strokeLinecap="round"
                    transform="rotate(-90 100 100)"
                    style={{ transition: 'stroke-dashoffset 0.8s ease' }}
                  />
                  {/* Target Goal Dot */}
                  <circle cx="100" cy="24" r="4.5" fill="#042A1B" />
                </svg>

                {/* Central Value */}
                <div style={{ position: 'absolute', textAlign: 'center' }}>
                  <div style={{ fontSize: '1.65rem', fontWeight: 900, color: '#042A1B', fontFamily: 'var(--mob-font-mono)' }}>
                    68.4%
                  </div>
                  <div style={{ fontSize: '0.68rem', fontWeight: 700, color: '#059669', textTransform: 'uppercase' }}>
                    Quota Aman
                  </div>
                </div>
              </div>

              <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginTop: '0.5rem', fontSize: '0.75rem', color: '#64748B' }}>
                <span>Ambang Kritis: 69.200</span>
                <span style={{ fontWeight: 700, color: '#0A5C36' }}>Margin: +28.440 Suara</span>
              </div>
            </div>

            {/* Visual 7-Day Velocity Curve Chart (Pure SVG) */}
            <div className="mob-frosted-card">
              <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginBottom: '0.6rem' }}>
                <div style={{ fontSize: '0.85rem', fontWeight: 800, color: '#042A1B' }}>
                  Kecepatan Verifikasi Harian
                </div>
                <button
                  type="button"
                  className="mob-detail-pill"
                  onClick={() =>
                    openDetailContainer(
                      'velocity-detail',
                      'Tren Verifikasi Harian',
                      'Log Lapangan',
                      <div style={{ display: 'flex', flexDirection: 'column', gap: '0.75rem' }}>
                        <div style={{ fontSize: '0.8rem', color: '#475569' }}>
                          Rata-rata laju akuisisi harian tercatat <strong>+142 NIK/hari</strong> melampaui target minimum kualifikasi 120 NIK/hari.
                        </div>
                        <div style={{ display: 'grid', gridTemplateColumns: 'repeat(2, 1fr)', gap: '0.5rem' }}>
                          <div style={{ background: '#F8FAF9', padding: '0.75rem', borderRadius: '12px' }}>
                            <div style={{ fontSize: '0.7rem', color: '#64748B' }}>Posyandu</div>
                            <div style={{ fontSize: '1rem', fontWeight: 800, color: '#0A5C36' }}>58 NIK</div>
                          </div>
                          <div style={{ background: '#F8FAF9', padding: '0.75rem', borderRadius: '12px' }}>
                            <div style={{ fontSize: '0.7rem', color: '#64748B' }}>Warung Mitra</div>
                            <div style={{ fontSize: '1rem', fontWeight: 800, color: '#0A5C36' }}>46 NIK</div>
                          </div>
                        </div>
                      </div>
                    )
                  }
                >
                  <span>Selengkapnya</span>
                  <ArrowUpRight size={13} />
                </button>
              </div>

              {/* Smooth Area Wave Chart in Pure SVG */}
              <div style={{ height: '110px', width: '100%', position: 'relative' }}>
                <svg viewBox="0 0 320 100" preserveAspectRatio="none" style={{ width: '100%', height: '100%' }}>
                  <defs>
                    <linearGradient id="velocityAreaGrad" x1="0" y1="0" x2="0" y2="1">
                      <stop offset="0%" stopColor="#10B981" stopOpacity="0.45" />
                      <stop offset="100%" stopColor="#10B981" stopOpacity="0.02" />
                    </linearGradient>
                  </defs>
                  {/* Shaded Area */}
                  <path
                    d="M 0,85 C 40,75 80,90 120,55 C 160,25 200,60 240,30 C 280,10 300,18 320,12 L 320,100 L 0,100 Z"
                    fill="url(#velocityAreaGrad)"
                  />
                  {/* Glowing Stroke Curve */}
                  <path
                    d="M 0,85 C 40,75 80,90 120,55 C 160,25 200,60 240,30 C 280,10 300,18 320,12"
                    fill="none"
                    stroke="#0A5C36"
                    strokeWidth="3"
                    strokeLinecap="round"
                  />
                  {/* Data Points */}
                  <circle cx="120" cy="55" r="4" fill="#FFFFFF" stroke="#0A5C36" strokeWidth="2.5" />
                  <circle cx="240" cy="30" r="4" fill="#FFFFFF" stroke="#0A5C36" strokeWidth="2.5" />
                  <circle cx="320" cy="12" r="5" fill="#F2C96B" stroke="#042A1B" strokeWidth="2.5" />
                </svg>
              </div>

              <div style={{ display: 'flex', justifyContent: 'space-between', fontSize: '0.68rem', color: '#94A3B8', marginTop: '4px' }}>
                <span>15 Nov</span>
                <span>17 Nov</span>
                <span>19 Nov</span>
                <span style={{ fontWeight: 800, color: '#0A5C36' }}>Hari Ini (+142 NIK)</span>
              </div>
            </div>

            {/* Visual Image Slot: Grassroots Logistics & Community Network */}
            <div className="mob-image-slot">
              <img src="/assets/donor-hero-banner.png" alt="Basis Grassroots" />
              <div className="mob-image-slot-overlay">
                <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'flex-end' }}>
                  <div>
                    <div style={{ fontSize: '0.7rem', fontWeight: 700, color: '#F2C96B', textTransform: 'uppercase' }}>
                      Jaringan Lapangan
                    </div>
                    <div style={{ fontSize: '0.95rem', fontWeight: 800 }}>
                      342 Warung Mitra &amp; Posyandu
                    </div>
                  </div>
                  <button
                    type="button"
                    className="mob-detail-pill"
                    style={{ background: 'rgba(255,255,255,0.9)', color: '#042A1B' }}
                    onClick={() => switchTab('warung')}
                  >
                    <span>Buka Basis</span>
                    <ChevronRight size={13} />
                  </button>
                </div>
              </div>
            </div>
          </div>
        )}

        {/* ================================================================= */}
        {/* VIEW 2: PETA SPASIAL / RADAR TERITORIAL                          */}
        {/* ================================================================= */}
        {activeTab === 'wilayah' && (
          <div style={{ animation: 'mobFadeIn 0.25s ease both' }}>
            <div className="mob-frosted-card" style={{ padding: '1rem' }}>
              <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginBottom: '0.75rem' }}>
                <div>
                  <div style={{ fontSize: '0.85rem', fontWeight: 800, color: '#042A1B' }}>
                    Peta Spasial Tangerang Raya
                  </div>
                  <div style={{ fontSize: '0.7rem', color: '#64748B' }}>
                    Tap poligon kecamatan untuk drilldown ke tingkat kelurahan
                  </div>
                </div>
                <div style={{ display: 'flex', alignItems: 'center', gap: '4px' }}>
                  <span style={{ width: '8px', height: '8px', borderRadius: '50%', background: '#10B981' }} />
                  <span style={{ fontSize: '0.68rem', fontWeight: 700, color: '#065F46' }}>34 Klaster</span>
                </div>
              </div>

              {/* Contiguous Responsive SVG Geographic Map */}
              <div style={{ position: 'relative', background: '#F8FAF9', borderRadius: '20px', border: '1px solid rgba(10,92,54,0.12)', overflow: 'hidden' }}>
                <svg viewBox="0 0 500 340" style={{ width: '100%', height: 'auto', display: 'block' }}>
                  <defs>
                    <linearGradient id="waterFlow" x1="0" y1="0" x2="1" y2="1">
                      <stop offset="0%" stopColor="#93C5FD" stopOpacity="0.8" />
                      <stop offset="100%" stopColor="#3B82F6" stopOpacity="0.5" />
                    </linearGradient>
                  </defs>

                  {/* Northern Coastline Band (Laut Jawa) */}
                  <path
                    d="M 0,0 L 500,0 L 500,45 Q 380,35 250,30 Q 120,40 0,55 Z"
                    fill="#E0F2FE"
                  />
                  <text x="250" y="22" textAnchor="middle" fill="#0284C7" fontSize="8" fontWeight="800" opacity="0.8">
                    ~ Pesisir Pantura · Laut Jawa ~
                  </text>

                  {/* River Path (Sungai Cisadane) */}
                  <path
                    d="M 60,35 Q 160,110 240,165 Q 300,210 330,340"
                    fill="none"
                    stroke="url(#waterFlow)"
                    strokeWidth="3.5"
                    strokeLinecap="round"
                  />

                  {/* Contiguous Polygons Clusters */}
                  {[
                    { id: 'Kronjo', name: 'Kronjo & Mauk', d: 'M 35,55 L 110,48 L 120,110 L 45,120 Z', cx: 75, cy: 85, quota: '8.4k', zone: '#DCFCE7' },
                    { id: 'Pakuhaji', name: 'Pakuhaji', d: 'M 110,48 L 195,40 L 205,100 L 120,110 Z', cx: 155, cy: 75, quota: '9.1k', zone: '#DCFCE7' },
                    { id: 'Teluknaga', name: 'Teluknaga', d: 'M 195,40 L 285,34 L 280,95 L 205,100 Z', cx: 240, cy: 68, quota: '9.6k', zone: '#DCFCE7' },
                    { id: 'Kosambi', name: 'Kosambi', d: 'M 285,34 L 370,42 L 355,100 L 280,95 Z', cx: 325, cy: 70, quota: '8.5k', zone: '#FEF9C3' },
                    { id: 'Benda', name: 'Benda', d: 'M 370,42 L 460,52 L 440,115 L 355,100 Z', cx: 410, cy: 78, quota: '5.4k', zone: '#FEF9C3' },
                    { id: 'Pasar Kemis', name: 'Pasar Kemis', d: 'M 120,110 L 205,100 L 200,165 L 115,175 Z', cx: 160, cy: 135, quota: '15.1k', zone: '#DCFCE7' },
                    { id: 'Kelapa Dua', name: 'Kelapa Dua', d: 'M 200,165 L 280,155 L 275,225 L 195,235 Z', cx: 240, cy: 195, quota: '14.2k', zone: '#DCFCE7' },
                    { id: 'Tangerang', name: 'Tangerang', d: 'M 280,95 L 355,100 L 350,165 L 275,160 Z', cx: 315, cy: 130, quota: '4.1k', zone: '#FEE2E2' },
                    { id: 'Cipondoh', name: 'Cipondoh', d: 'M 355,100 L 440,115 L 430,178 L 350,165 Z', cx: 395, cy: 140, quota: '11.5k', zone: '#DCFCE7' },
                    { id: 'Serpong', name: 'Serpong', d: 'M 275,225 L 355,215 L 345,285 L 265,295 Z', cx: 310, cy: 255, quota: '10.5k', zone: '#DCFCE7' },
                    { id: 'Pondok Aren', name: 'Pondok Aren', d: 'M 350,165 L 430,178 L 420,245 L 345,235 Z', cx: 388, cy: 205, quota: '12.0k', zone: '#DCFCE7' },
                  ].map((node) => {
                    const isSelected = activeKecamatan === node.name;
                    return (
                      <g
                        key={node.id}
                        onClick={() => {
                          setActiveKecamatan(node.name);
                          pushActivity({
                            id: `map-${node.id}`,
                            type: 'map-drilldown',
                            title: `Kec. ${node.name}`,
                            data: node,
                          });
                        }}
                        style={{ cursor: 'pointer' }}
                      >
                        <path
                          d={node.d}
                          fill={isSelected ? '#10B981' : node.zone}
                          stroke={isSelected ? '#042A1B' : '#FFFFFF'}
                          strokeWidth={isSelected ? '2.5' : '1.5'}
                          strokeLinejoin="round"
                        />
                        <text
                          x={node.cx}
                          y={node.cy - 3}
                          textAnchor="middle"
                          fill={isSelected ? '#FFFFFF' : '#0F172A'}
                          fontSize="9.5"
                          fontWeight="800"
                          pointerEvents="none"
                        >
                          {node.quota}
                        </text>
                        <text
                          x={node.cx}
                          y={node.cy + 9}
                          textAnchor="middle"
                          fill={isSelected ? '#E0F2FE' : '#475569'}
                          fontSize="6.8"
                          fontWeight="700"
                          pointerEvents="none"
                        >
                          {node.name}
                        </text>
                      </g>
                    );
                  })}

                  {/* Compass Rose */}
                  <g transform="translate(465, 305)" opacity="0.8">
                    <circle cx="0" cy="0" r="12" fill="#FFFFFF" stroke="rgba(10,92,54,0.3)" strokeWidth="1" />
                    <path d="M 0,-9 L 2.5,-1.5 L -2.5,-1.5 Z" fill="#0A5C36" />
                    <path d="M 0,9 L 2.5,1.5 L -2.5,1.5 Z" fill="#CBD5E1" />
                    <text x="0" y="-11" textAnchor="middle" fill="#0A5C36" fontSize="6" fontWeight="800">U</text>
                  </g>
                </svg>
              </div>

              {/* Selected Territory Summary or Prompt */}
              {activeKecamatan ? (
                <div style={{ marginTop: '0.85rem', background: '#ECFDF5', border: '1px solid rgba(16,185,129,0.3)', borderRadius: '16px', padding: '0.85rem' }}>
                  <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center' }}>
                    <div>
                      <div style={{ fontSize: '0.7rem', fontWeight: 700, color: '#047857' }}>KECAMATAN AKTIF</div>
                      <div style={{ fontSize: '1rem', fontWeight: 800, color: '#042A1B' }}>{activeKecamatan}</div>
                    </div>
                    <button
                      type="button"
                      className="mob-detail-pill"
                      onClick={() =>
                        openDetailContainer(
                          `drilldown-${activeKecamatan}`,
                          `Detail Teritorial ${activeKecamatan}`,
                          'Peta Kelurahan',
                          <div style={{ display: 'flex', flexDirection: 'column', gap: '0.85rem' }}>
                            <div style={{ fontSize: '0.825rem', color: '#334155' }}>
                              Teritorial <strong>{activeKecamatan}</strong> memiliki 8 Kelurahan prioritas dengan 118 TPS. Telah terbentuk 12 Warung Mitra sebagai titik simpul distribusi logistik sembako.
                            </div>
                            <div style={{ background: '#F8FAF9', borderRadius: '14px', padding: '0.85rem', border: '1px solid #E2E8F0' }}>
                              <div style={{ fontSize: '0.75rem', fontWeight: 700, color: '#0A5C36', marginBottom: '6px' }}>
                                TARGET SUARA KELURAHAN
                              </div>
                              <div style={{ display: 'flex', justifyContent: 'space-between', fontSize: '0.8rem', padding: '4px 0' }}>
                                <span>Kel. Bojong Nangka</span>
                                <strong>4.820 Suara</strong>
                              </div>
                              <div style={{ display: 'flex', justifyContent: 'space-between', fontSize: '0.8rem', padding: '4px 0' }}>
                                <span>Kel. Bencongan</span>
                                <strong>3.640 Suara</strong>
                              </div>
                              <div style={{ display: 'flex', justifyContent: 'space-between', fontSize: '0.8rem', padding: '4px 0' }}>
                                <span>Kel. Kelapa Dua</span>
                                <strong>5.740 Suara</strong>
                              </div>
                            </div>
                          </div>
                        )
                      }
                    >
                      <span>Buka Kelurahan</span>
                      <ArrowUpRight size={13} />
                    </button>
                  </div>
                </div>
              ) : (
                <div style={{ marginTop: '0.65rem', textAlign: 'center', fontSize: '0.72rem', color: '#94A3B8' }}>
                  Ketuk wilayah poligon untuk melihat statistik dan kelurahan turunannya
                </div>
              )}
            </div>
          </div>
        )}

        {/* ================================================================= */}
        {/* VIEW 3: KEKUATAN SUARA & RADAR KURSI (SAINTE-LAGUË ARC)          */}
        {/* ================================================================= */}
        {activeTab === 'suara' && (
          <div style={{ animation: 'mobFadeIn 0.25s ease both' }}>
            {/* Parliamentary Seat Arc Diagram (10 Seats Banten III) */}
            <div className="mob-frosted-card">
              <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginBottom: '0.6rem' }}>
                <div style={{ fontSize: '0.85rem', fontWeight: 800, color: '#042A1B' }}>
                  Radar 10 Kursi DPR RI Banten III
                </div>
                <button
                  type="button"
                  className="mob-detail-pill"
                  onClick={() =>
                    openDetailContainer(
                      'seat-matrix-detail',
                      'Matriks 10 Kursi Parlemen',
                      'Sainte-Laguë Parlemen',
                      <div style={{ display: 'flex', flexDirection: 'column', gap: '0.75rem' }}>
                        <div style={{ fontSize: '0.8rem', color: '#475569' }}>
                          PKB (H. Rano Alfath) memegang Kursi ke-1 dengan pembagi ganjil pertama. Rivalitas utama terpusat pada perebutan Kursi ke-2 s/d Kursi ke-10 dengan Golkar, PDIP, dan Gerindra.
                        </div>
                        <div style={{ background: '#F8FAF9', borderRadius: '14px', padding: '0.75rem' }}>
                          <div style={{ fontSize: '0.75rem', fontWeight: 800, color: '#0A5C36', marginBottom: '4px' }}>
                            KLASTER KURSI TERKUNCI
                          </div>
                          <div style={{ fontSize: '0.75rem', color: '#334155' }}>
                            Kursi 1: PKB (H. Rano Alfath) · 142.800 Suara
                          </div>
                          <div style={{ fontSize: '0.75rem', color: '#334155' }}>
                            Kursi 2: Golkar (Airin Rachmi Diany) · 128.500 Suara
                          </div>
                          <div style={{ fontSize: '0.75rem', color: '#334155' }}>
                            Kursi 3: PDIP (Rano Karno) · 114.200 Suara
                          </div>
                        </div>
                      </div>
                    )
                  }
                >
                  <span>Detail Matriks</span>
                  <ArrowUpRight size={13} />
                </button>
              </div>

              {/* Semicircle Seat Arc SVG */}
              <div style={{ height: '140px', width: '100%', display: 'flex', alignItems: 'center', justifyContent: 'center' }}>
                <svg viewBox="0 0 240 130" style={{ width: '220px', height: '130px' }}>
                  {/* Semicircle Track */}
                  <path d="M 20,115 A 100,100 0 0,1 220,115" fill="none" stroke="#E2E8F0" strokeWidth="18" strokeLinecap="round" />
                  
                  {/* Seat 1: PKB Highlight (Glowing Emerald & Gold) */}
                  <path d="M 20,115 A 100,100 0 0,1 55,50" fill="none" stroke="#10B981" strokeWidth="18" strokeLinecap="round" />
                  <circle cx="28" cy="98" r="5" fill="#F2C96B" stroke="#042A1B" strokeWidth="1.5" />
                  
                  {/* Seat 2 to 10 Rival Arcs */}
                  <circle cx="70" cy="40" r="4" fill="#EAB308" />
                  <circle cx="100" cy="22" r="4" fill="#EF4444" />
                  <circle cx="140" cy="22" r="4" fill="#F97316" />
                  <circle cx="170" cy="40" r="4" fill="#3B82F6" />
                  <circle cx="205" cy="95" r="4" fill="#64748B" />

                  {/* Center Text */}
                  <text x="120" y="95" textAnchor="middle" fill="#042A1B" fontSize="13" fontWeight="900" fontFamily="var(--mob-font-mono)">
                    KURSI 1
                  </text>
                  <text x="120" y="112" textAnchor="middle" fill="#059669" fontSize="8" fontWeight="800">
                    PKB TERKUNCI
                  </text>
                </svg>
              </div>

              <div style={{ display: 'grid', gridTemplateColumns: 'repeat(3, 1fr)', gap: '0.4rem', marginTop: '0.5rem', textAlign: 'center' }}>
                <div style={{ background: '#ECFDF5', padding: '6px', borderRadius: '12px' }}>
                  <div style={{ fontSize: '0.65rem', color: '#047857', fontWeight: 700 }}>PKB (Rano Alfath)</div>
                  <div style={{ fontSize: '0.85rem', fontWeight: 800, color: '#042A1B' }}>142.8k</div>
                </div>
                <div style={{ background: '#FEF9C3', padding: '6px', borderRadius: '12px' }}>
                  <div style={{ fontSize: '0.65rem', color: '#A16207', fontWeight: 700 }}>Golkar</div>
                  <div style={{ fontSize: '0.85rem', fontWeight: 800, color: '#042A1B' }}>128.5k</div>
                </div>
                <div style={{ background: '#FEE2E2', padding: '6px', borderRadius: '12px' }}>
                  <div style={{ fontSize: '0.65rem', color: '#B91C1C', fontWeight: 700 }}>PDIP</div>
                  <div style={{ fontSize: '0.85rem', fontWeight: 800, color: '#042A1B' }}>114.2k</div>
                </div>
              </div>
            </div>
          </div>
        )}

        {/* ================================================================= */}
        {/* VIEW 4: JARINGAN WARUNG & BASIS GRASSROOTS                        */}
        {/* ================================================================= */}
        {activeTab === 'warung' && (
          <div style={{ animation: 'mobFadeIn 0.25s ease both' }}>
            <div className="mob-frosted-card">
              <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginBottom: '0.75rem' }}>
                <div>
                  <div style={{ fontSize: '0.85rem', fontWeight: 800, color: '#042A1B' }}>
                    Ekosistem Warung Mitra
                  </div>
                  <div style={{ fontSize: '0.7rem', color: '#64748B' }}>
                    Simpul pembagian sembako &amp; akseptasi suara sah
                  </div>
                </div>
                <button
                  type="button"
                  className="mob-detail-pill"
                  onClick={() =>
                    openDetailContainer(
                      'warung-logistik-detail',
                      'Logistik Sembako & Settlement',
                      'Warung Grassroots',
                      <div style={{ display: 'flex', flexDirection: 'column', gap: '0.85rem' }}>
                        <div style={{ fontSize: '0.825rem', color: '#334155' }}>
                          Setiap Warung Mitra difasilitasi kuota 50 paket sembako per bulan dan QR scanner untuk verifikasi KK pemilih. Settlement dana warung dicairkan otomatis via QRIS.
                        </div>
                        <div style={{ background: '#F8FAF9', borderRadius: '14px', padding: '0.75rem' }}>
                          <div style={{ fontSize: '0.75rem', fontWeight: 700, color: '#0A5C36', marginBottom: '4px' }}>
                            STATUS SETTLEMENT TERAKHIR
                          </div>
                          <div style={{ display: 'flex', justifyContent: 'space-between', fontSize: '0.8rem', padding: '4px 0' }}>
                            <span>Total Kupon Cair</span>
                            <strong>1.420 Kupon</strong>
                          </div>
                          <div style={{ display: 'flex', justifyContent: 'space-between', fontSize: '0.8rem', padding: '4px 0' }}>
                            <span>Nominal Settlement</span>
                            <strong>Rp 71.000.000</strong>
                          </div>
                        </div>
                      </div>
                    )
                  }
                >
                  <span>Detail Logistik</span>
                  <ArrowUpRight size={13} />
                </button>
              </div>

              {/* Visual Card Grid */}
              <div style={{ display: 'flex', flexDirection: 'column', gap: '0.65rem' }}>
                {[
                  { name: 'Warung Berkah Ibu Siti', kel: 'Kel. Bojong Nangka', coupon: '42/50', val: '84% Cair', badge: '#D1FAE5', badgeCol: '#065F46' },
                  { name: 'Toko Kelontong H. Ahmad', kel: 'Kel. Sukasari', coupon: '38/50', val: '76% Cair', badge: '#D1FAE5', badgeCol: '#065F46' },
                  { name: 'Warung Sembako Barokah', kel: 'Kel. Cikokol', coupon: '49/50', val: '98% Cair', badge: '#FEF3C7', badgeCol: '#92400E' },
                ].map((item, idx) => (
                  <div
                    key={idx}
                    style={{
                      background: 'rgba(255, 255, 255, 0.7)',
                      border: '1px solid rgba(10, 92, 54, 0.1)',
                      borderRadius: '16px',
                      padding: '0.75rem 0.85rem',
                      display: 'flex',
                      alignItems: 'center',
                      justifyContent: 'space-between',
                    }}
                  >
                    <div>
                      <div style={{ fontSize: '0.825rem', fontWeight: 800, color: '#0F172A' }}>{item.name}</div>
                      <div style={{ fontSize: '0.7rem', color: '#64748B' }}>{item.kel}</div>
                    </div>
                    <div style={{ textAlign: 'right' }}>
                      <div style={{ fontSize: '0.68rem', fontWeight: 700, padding: '2px 8px', borderRadius: '9999px', background: item.badge, color: item.badgeCol, display: 'inline-block' }}>
                        {item.val}
                      </div>
                      <div style={{ fontSize: '0.725rem', fontWeight: 700, color: '#0A5C36', marginTop: '2px', fontFamily: 'var(--mob-font-mono)' }}>
                        {item.coupon} Kupon
                      </div>
                    </div>
                  </div>
                ))}
              </div>
            </div>
          </div>
        )}
      </main>

      {/* =================================================================== */}
      {/* SLIDE-UP FROSTED MIRROR CONTAINER ("Container Baru" / Detail Sheet) */}
      {/* =================================================================== */}
      {activeDetail && (
        <>
          <div className="mob-sheet-backdrop" onClick={handleBack} />
          <div className="mob-sheet-container">
            <div className="mob-sheet-header">
              <div>
                <div style={{ fontSize: '0.68rem', fontWeight: 700, color: '#059669', textTransform: 'uppercase' }}>
                  {activeDetail.category}
                </div>
                <div style={{ fontSize: '1.05rem', fontWeight: 800, color: '#042A1B' }}>
                  {activeDetail.title}
                </div>
              </div>
              <button
                type="button"
                className="mob-sheet-close-btn"
                onClick={handleBack}
                title="Tutup (Kembali)"
              >
                <X size={17} />
              </button>
            </div>
            <div className="mob-sheet-body">
              {activeDetail.content}
            </div>
          </div>
        </>
      )}

      {/* =================================================================== */}
      {/* QUICK ACTION MODAL SHEETS (Launched from Floating FAB Menu)         */}
      {/* =================================================================== */}
      {activeQuickAction && (
        <>
          <div className="mob-sheet-backdrop" onClick={handleBack} />
          <div className="mob-sheet-container">
            <div className="mob-sheet-header">
              <div>
                <div style={{ fontSize: '0.68rem', fontWeight: 700, color: '#059669', textTransform: 'uppercase' }}>
                  Aksi Cepat Lapangan
                </div>
                <div style={{ fontSize: '1.05rem', fontWeight: 800, color: '#042A1B' }}>
                  {activeQuickAction === 'nik' && 'Input Akuisisi NIK & KK'}
                  {activeQuickAction === 'kanvas' && 'Checklist Kanvas Lapangan'}
                  {activeQuickAction === 'foto' && 'Foto Bukti Formulir C1'}
                  {activeQuickAction === 'scan' && 'Pemindai KTP Berbasis OCR'}
                  {activeQuickAction === 'voice' && 'Perekam Memo Suara Intelijen'}
                  {activeQuickAction === 'sainte' && 'Simulasi Suara Sainte-Laguë'}
                </div>
              </div>
              <button
                type="button"
                className="mob-sheet-close-btn"
                onClick={handleBack}
              >
                <X size={17} />
              </button>
            </div>

            <div className="mob-sheet-body">
              {/* 1. Input NIK Action Sheet */}
              {activeQuickAction === 'nik' && (
                <form
                  onSubmit={(e) => {
                    e.preventDefault();
                    alert('Data NIK & KK berhasil disimpan ke telemetri cloud!');
                    handleBack();
                  }}
                  style={{ display: 'flex', flexDirection: 'column', gap: '0.85rem' }}
                >
                  <div>
                    <label style={{ fontSize: '0.75rem', fontWeight: 700, color: '#475569', display: 'block', marginBottom: '4px' }}>
                      Nama Kepala Keluarga
                    </label>
                    <input
                      type="text"
                      required
                      placeholder="Contoh: H. Ridwan Kamiluddin"
                      style={{ width: '100%', padding: '0.65rem 0.85rem', borderRadius: '12px', border: '1px solid #CBD5E1', background: '#F8FAF9' }}
                    />
                  </div>
                  <div>
                    <label style={{ fontSize: '0.75rem', fontWeight: 700, color: '#475569', display: 'block', marginBottom: '4px' }}>
                      Nomor NIK (16 Digit, Enkripsi UU PDP)
                    </label>
                    <input
                      type="text"
                      maxLength={16}
                      required
                      defaultValue={scannedNik || ''}
                      placeholder="367403..."
                      style={{ width: '100%', padding: '0.65rem 0.85rem', borderRadius: '12px', border: '1px solid #CBD5E1', background: '#F8FAF9', fontFamily: 'var(--mob-font-mono)' }}
                    />
                  </div>
                  <button
                    type="submit"
                    style={{
                      background: 'linear-gradient(135deg, #042A1B 0%, #0A5C36 100%)',
                      color: '#FFFFFF',
                      border: 'none',
                      borderRadius: '14px',
                      padding: '0.85rem',
                      fontWeight: 800,
                      cursor: 'pointer',
                      marginTop: '0.5rem',
                      boxShadow: '0 8px 20px rgba(4,42,27,0.25)',
                    }}
                  >
                    Simpan NIK ke Basis Data
                  </button>
                </form>
              )}

              {/* 2. Kanvas Checklist */}
              {activeQuickAction === 'kanvas' && (
                <div style={{ display: 'flex', flexDirection: 'column', gap: '0.75rem' }}>
                  <div style={{ fontSize: '0.8rem', color: '#475569' }}>
                    Checklist sasaran harian Korlap TPS di wilayah basis:
                  </div>
                  {[
                    'Kunjungan 10 KK Balita Posyandu',
                    'Cek stok sembako Warung Mitra',
                    'Validasi daftar pemilih pemula Gen-Z',
                    'Koordinasi Ketua RT / Tokoh Majelis',
                  ].map((task, idx) => (
                    <label
                      key={idx}
                      style={{
                        display: 'flex',
                        alignItems: 'center',
                        gap: '10px',
                        background: '#F8FAF9',
                        padding: '0.75rem',
                        borderRadius: '12px',
                        border: '1px solid #E2E8F0',
                        fontSize: '0.825rem',
                        fontWeight: 600,
                        cursor: 'pointer',
                      }}
                    >
                      <input type="checkbox" style={{ width: '18px', height: '18px', accentColor: '#0A5C36' }} />
                      <span>{task}</span>
                    </label>
                  ))}
                </div>
              )}

              {/* 3. Foto C1 Plano Camera Viewfinder */}
              {activeQuickAction === 'foto' && (
                <div style={{ textAlign: 'center' }}>
                  <div style={{ height: '200px', background: '#0F172A', borderRadius: '18px', display: 'flex', flexDirection: 'column', alignItems: 'center', justifyContent: 'center', color: '#FFFFFF', position: 'relative', overflow: 'hidden' }}>
                    <Camera size={36} style={{ color: '#10B981', marginBottom: '8px' }} />
                    <div style={{ fontSize: '0.85rem', fontWeight: 700 }}>Viewfinder Kamera Aktif</div>
                    <div style={{ fontSize: '0.7rem', color: '#94A3B8' }}>Arahkan lensa ke lembar formulir C1 Plano</div>
                    <div style={{ position: 'absolute', inset: '16px', border: '1.5px dashed rgba(16,185,129,0.5)', borderRadius: '12px', pointerEvents: 'none' }} />
                  </div>
                  <button
                    type="button"
                    onClick={() => {
                      alert('Foto C1 berhasil diunggah dengan stempel SHA-256 GPS & Waktu!');
                      handleBack();
                    }}
                    style={{
                      marginTop: '1rem',
                      width: '100%',
                      background: '#0A5C36',
                      color: '#FFFFFF',
                      border: 'none',
                      borderRadius: '14px',
                      padding: '0.85rem',
                      fontWeight: 800,
                      cursor: 'pointer',
                    }}
                  >
                    Ambil Foto C1
                  </button>
                </div>
              )}

              {/* 4. Scan KTP OCR */}
              {activeQuickAction === 'scan' && (
                <div style={{ textAlign: 'center' }}>
                  <div style={{ height: '180px', background: '#032014', borderRadius: '18px', display: 'flex', flexDirection: 'column', alignItems: 'center', justifyContent: 'center', color: '#FFFFFF', position: 'relative', overflow: 'hidden' }}>
                    <Scan size={42} style={{ color: '#F2C96B', marginBottom: '8px' }} />
                    {isScanning ? (
                      <>
                        <div style={{ fontSize: '0.85rem', fontWeight: 800, color: '#34D399' }}>Memindai Chip &amp; OCR KTP...</div>
                        {/* Red/Green laser scan bar */}
                        <div style={{ position: 'absolute', top: 0, left: 0, right: 0, height: '3px', background: '#10B981', boxShadow: '0 0 12px #10B981', animation: 'mobLaserScan 1.2s infinite alternate' }} />
                      </>
                    ) : (
                      <>
                        <div style={{ fontSize: '0.9rem', fontWeight: 800, color: '#F2C96B' }}>NIK Terdeteksi!</div>
                        <div style={{ fontSize: '0.85rem', fontFamily: 'var(--mob-font-mono)', marginTop: '4px' }}>{scannedNik}</div>
                      </>
                    )}
                  </div>
                  <button
                    type="button"
                    disabled={isScanning}
                    onClick={() => {
                      setActiveQuickAction('nik');
                    }}
                    style={{
                      marginTop: '1rem',
                      width: '100%',
                      background: '#0A5C36',
                      color: '#FFFFFF',
                      border: 'none',
                      borderRadius: '14px',
                      padding: '0.85rem',
                      fontWeight: 800,
                      cursor: 'pointer',
                    }}
                  >
                    Lanjutkan ke Form NIK
                  </button>
                </div>
              )}

              {/* 5. Voice Memo Recorder */}
              {activeQuickAction === 'voice' && (
                <div style={{ textAlign: 'center' }}>
                  <div style={{ height: '170px', background: '#F8FAF9', borderRadius: '18px', display: 'flex', flexDirection: 'column', alignItems: 'center', justifyContent: 'center', border: '1px solid #CBD5E1' }}>
                    <div style={{ width: '64px', height: '64px', borderRadius: '50%', background: isRecordingVoice ? '#FEE2E2' : '#E8F5EE', display: 'flex', alignItems: 'center', justifyContent: 'center', marginBottom: '10px' }}>
                      <Mic size={28} style={{ color: isRecordingVoice ? '#EF4444' : '#0A5C36' }} />
                    </div>
                    <div style={{ fontSize: '1.25rem', fontWeight: 800, fontFamily: 'var(--mob-font-mono)', color: '#0F172A' }}>
                      00:{voiceSeconds < 10 ? `0${voiceSeconds}` : voiceSeconds}
                    </div>
                    <div style={{ fontSize: '0.72rem', color: '#64748B' }}>
                      {isRecordingVoice ? 'Merekam intelijen suara...' : 'Tekan tombol untuk mulai'}
                    </div>
                  </div>
                  <div style={{ display: 'flex', gap: '0.5rem', marginTop: '1rem' }}>
                    <button
                      type="button"
                      onClick={() => setIsRecordingVoice((v) => !v)}
                      style={{
                        flex: 1,
                        background: isRecordingVoice ? '#EF4444' : '#0A5C36',
                        color: '#FFFFFF',
                        border: 'none',
                        borderRadius: '14px',
                        padding: '0.85rem',
                        fontWeight: 800,
                        cursor: 'pointer',
                      }}
                    >
                      {isRecordingVoice ? 'Hentikan Rekaman' : 'Mulai Rekam'}
                    </button>
                    {voiceSeconds > 0 && (
                      <button
                        type="button"
                        onClick={() => {
                          alert('Memo suara berhasil disimpan ke log lapangan!');
                          handleBack();
                        }}
                        style={{
                          background: '#E8F5EE',
                          color: '#0A5C36',
                          border: '1px solid #0A5C36',
                          borderRadius: '14px',
                          padding: '0.85rem 1.25rem',
                          fontWeight: 800,
                          cursor: 'pointer',
                        }}
                      >
                        Simpan
                      </button>
                    )}
                  </div>
                </div>
              )}

              {/* 6. Sainte-Laguë Slider Simulator */}
              {activeQuickAction === 'sainte' && (
                <div style={{ display: 'flex', flexDirection: 'column', gap: '1rem' }}>
                  <div style={{ fontSize: '0.825rem', color: '#475569' }}>
                    Geser simulasi target suara untuk melihat posisi perolehan kursi DPR RI:
                  </div>
                  <div style={{ background: '#F8FAF9', borderRadius: '16px', padding: '1rem', border: '1px solid #E2E8F0' }}>
                    <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center' }}>
                      <span style={{ fontSize: '0.75rem', fontWeight: 700, color: '#64748B' }}>Target Perolehan PKB</span>
                      <strong style={{ fontSize: '1.15rem', color: '#0A5C36', fontFamily: 'var(--mob-font-mono)' }}>142.800</strong>
                    </div>
                    <input
                      type="range"
                      min="50000"
                      max="220000"
                      step="2000"
                      defaultValue="142800"
                      style={{ width: '100%', accentColor: '#0A5C36', margin: '0.85rem 0' }}
                    />
                    <div style={{ display: 'flex', justifyContent: 'space-between', fontSize: '0.7rem', color: '#94A3B8' }}>
                      <span>Ambang 50k</span>
                      <span style={{ color: '#0A5C36', fontWeight: 700 }}>Aman Kursi 1 (142k)</span>
                      <span>Potensi Kursi 2 (200k)</span>
                    </div>
                  </div>
                </div>
              )}
            </div>
          </div>
        </>
      )}

      {/* =================================================================== */}
      {/* POP-UP QUICK ACTION CONTAINER (Screenshot 2: 6 Tiles Frosted Menu)  */}
      {/* =================================================================== */}
      {isFabOpen && (
        <>
          <div className="mob-popup-backdrop" onClick={() => setIsFabOpen(false)} />
          <div className="mob-popup-menu">
            <div style={{ fontSize: '0.7rem', fontWeight: 800, color: '#059669', textTransform: 'uppercase', marginBottom: '8px', letterSpacing: '0.04em' }}>
              Aksi Cepat · Korlap Lapangan
            </div>
            <div className="mob-popup-grid">
              {/* Tile 1: Note / Memo */}
              <button
                type="button"
                className="mob-popup-tile"
                onClick={() => handleQuickActionClick('nik', 'Input NIK & KK')}
              >
                <div className="mob-popup-tile-icon">
                  <FileText size={18} />
                </div>
                <div className="mob-popup-tile-label">Input NIK</div>
              </button>

              {/* Tile 2: Checklist / Kanvas */}
              <button
                type="button"
                className="mob-popup-tile"
                onClick={() => handleQuickActionClick('kanvas', 'Kanvas Lapangan')}
              >
                <div className="mob-popup-tile-icon">
                  <CheckSquare size={18} />
                </div>
                <div className="mob-popup-tile-label">Kanvas</div>
              </button>

              {/* Tile 3: Photo C1 */}
              <button
                type="button"
                className="mob-popup-tile"
                onClick={() => handleQuickActionClick('foto', 'Foto C1')}
              >
                <div className="mob-popup-tile-icon">
                  <Camera size={18} />
                </div>
                <div className="mob-popup-tile-label">Foto C1</div>
              </button>

              {/* Tile 4: Scan KTP */}
              <button
                type="button"
                className="mob-popup-tile"
                onClick={() => handleQuickActionClick('scan', 'Scan OCR KTP')}
              >
                <div className="mob-popup-tile-icon">
                  <Scan size={18} />
                </div>
                <div className="mob-popup-tile-label">Scan KTP</div>
              </button>

              {/* Tile 5: Voice Memo */}
              <button
                type="button"
                className="mob-popup-tile"
                onClick={() => handleQuickActionClick('voice', 'Memo Suara')}
              >
                <div className="mob-popup-tile-icon">
                  <Mic size={18} />
                </div>
                <div className="mob-popup-tile-label">Suara</div>
              </button>

              {/* Tile 6: Sainte-Laguë Simulasi */}
              <button
                type="button"
                className="mob-popup-tile"
                onClick={() => handleQuickActionClick('sainte', 'Simulasi Kursi')}
              >
                <div className="mob-popup-tile-icon">
                  <Activity size={18} />
                </div>
                <div className="mob-popup-tile-label">Simulasi</div>
              </button>
            </div>
          </div>
        </>
      )}

      {/* =================================================================== */}
      {/* FLOATING FROSTED MIRROR NAVBAR (Screenshot 1 & 2)                   */}
      {/* =================================================================== */}
      <nav className="mob-navbar-anchor" aria-label="Navigasi Bawah Luxury">
        {/* Main Frosted Glass Pill Capsule */}
        <div className="mob-navbar-pill">
          {/* Tab 1: Timeline / Overview */}
          <button
            type="button"
            className={`mob-nav-item ${activeTab === 'overview' ? 'active' : ''}`}
            onClick={() => switchTab('overview')}
            aria-label="Overview & Timeline"
          >
            <Calendar size={20} />
            {activeTab === 'overview' && <span className="mob-nav-dot" />}
          </button>

          {/* Tab 2: Peta Spasial */}
          <button
            type="button"
            className={`mob-nav-item ${activeTab === 'wilayah' ? 'active' : ''}`}
            onClick={() => switchTab('wilayah')}
            aria-label="Peta Spasial"
          >
            <Compass size={20} />
            {activeTab === 'wilayah' && <span className="mob-nav-dot" />}
          </button>

          {/* Tab 3: Kekuatan Suara & Kursi */}
          <button
            type="button"
            className={`mob-nav-item ${activeTab === 'suara' ? 'active' : ''}`}
            onClick={() => switchTab('suara')}
            aria-label="Kekuatan Suara"
          >
            <Users size={20} />
            {activeTab === 'suara' && <span className="mob-nav-dot" />}
          </button>

          {/* Tab 4: Basis Grassroots & Warung */}
          <button
            type="button"
            className={`mob-nav-item ${activeTab === 'warung' ? 'active' : ''}`}
            onClick={() => switchTab('warung')}
            aria-label="Basis Warung"
          >
            <Store size={20} />
            {activeTab === 'warung' && <span className="mob-nav-dot" />}
          </button>
        </div>

        {/* Detached Circular Floating Action Button (+) */}
        <button
          type="button"
          className={`mob-fab-btn ${isFabOpen ? 'open' : ''}`}
          onClick={() => {
            setIsFabOpen((prev) => {
              const next = !prev;
              if (next) {
                pushActivity({
                  id: 'fab-quick-menu',
                  type: 'quick-action',
                  title: 'Aksi Cepat',
                });
              } else {
                handleBack();
              }
              return next;
            });
          }}
          aria-label={isFabOpen ? 'Tutup Aksi Cepat' : 'Buka Aksi Cepat'}
        >
          <div className={`mob-fab-icon ${isFabOpen ? 'rotated' : ''}`}>
            <Plus size={24} />
          </div>
        </button>
      </nav>
    </div>
  );
};
