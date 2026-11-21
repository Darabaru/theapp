import React, { useState, useEffect, useCallback, useMemo, useRef } from 'react';
import {
  LayoutDashboard,
  Compass,
  TrendingUp,
  Store,
  Sparkles,
  Plus,
  X,
  ChevronLeft,
  ChevronRight,
  Users,
  ShieldAlert,
  Network,
  BarChart3,
  ClipboardCheck,
  FileText,
  CheckSquare,
  Camera,
  Scan,
  Mic,
  Activity,
  ArrowUpRight,
  Maximize2,
  Minimize2,
  Smartphone,
  Award,
  ShieldCheck,
  Search,
  CheckCircle2,
  Monitor,
  SlidersHorizontal,
} from 'lucide-react';
import './green-mobile-luxury.css';
import {
  MOBILE_KECAMATANS,
  MobileKecamatan,
  MobileKelurahan,
  computeSainteLagueSeats,
  MOBILE_VOTERS,
  MobileVoterRecord,
  MOBILE_WARUNGS,
  MOBILE_RIVALS,
  TOKOH_CONSTELLATION,
  TokohNode,
  MOBILE_TPS_C1,
  GREEN_AI_PRESETS,
  FIELD_GALLERY_SLOTS,
} from './mobile/mobileData';
import {
  LuxuryDualDialGauge,
  VelocityAreaChart,
  TangerangMobileGisMap,
  ParliamentSeatArc,
  CompetitorRadarSvg,
  TokohConstellationSvg,
  ForecastTrajectorySvg,
  VoterFunnelSvg,
} from './mobile/MobileVisuals';

export type MobileModuleId =
  | 'overview'
  | 'peta'
  | 'suara'
  | 'pemilih'
  | 'warung'
  | 'lawan'
  | 'tokoh'
  | 'analitik'
  | 'kawal'
  | 'ai';

export interface ActivityItem {
  id: string;
  type: 'tab' | 'detail' | 'fab-menu' | 'quick-action' | 'map-drilldown' | 'kelurahan' | 'island' | 'xray';
  title: string;
  data?: unknown;
}

interface GreenMobileAppProps {
  onSwitchToDesktop?: () => void;
  initialTab?: MobileModuleId;
}

const MODULE_ITEMS: Array<{
  id: MobileModuleId;
  label: string;
  headerTitle: string;
  peekStat: string;
  icon: React.ReactNode;
}> = [
  { id: 'overview', label: 'Home', headerTitle: 'Executive Command', peekStat: '68.4% Kuota · +142 NIK/hr', icon: <LayoutDashboard size={17} /> },
  { id: 'peta', label: 'Peta', headerTitle: 'Peta Spasial Dapil', peekStat: '15 Klaster · 4 Zona Serang', icon: <Compass size={17} /> },
  { id: 'suara', label: 'Suara', headerTitle: 'Sainte-Laguë Kursi', peekStat: 'Kursi #1 PKB · 142.8k', icon: <TrendingUp size={17} /> },
  { id: 'pemilih', label: 'Data KK', headerTitle: 'Basis NIK & KK', peekStat: '18.420 KK · AES-256', icon: <Users size={17} /> },
  { id: 'warung', label: 'Warung', headerTitle: 'Jaringan Warung', peekStat: '342 Outpost · 1 Perlu Isi', icon: <Store size={17} /> },
  { id: 'lawan', label: 'Lawan', headerTitle: 'Radar Kompetitor', peekStat: 'Golkar 84% · PDIP 76%', icon: <ShieldAlert size={17} /> },
  { id: 'tokoh', label: 'Tokoh', headerTitle: 'Jejaring Tokoh', peekStat: '912 Simpul · 94% Solid', icon: <Network size={17} /> },
  { id: 'analitik', label: 'Analitik', headerTitle: 'Proyeksi 2029', peekStat: 'Target 2029 · 142.8k', icon: <BarChart3 size={17} /> },
  { id: 'kawal', label: 'TPS', headerTitle: 'Real-Count C1 TPS', peekStat: '94.2% C1 · 1 Anomali', icon: <ClipboardCheck size={17} /> },
  { id: 'ai', label: 'Green AI', headerTitle: 'Strategi Green AI', peekStat: '4 Strategi Siap Eksekusi', icon: <Sparkles size={17} /> },
];

export const GreenMobileApp: React.FC<GreenMobileAppProps> = ({
  onSwitchToDesktop,
  initialTab = 'overview',
}) => {
  // Showcase Layout Mode on Desktop
  const [isFullWidthDesktop, setIsFullWidthDesktop] = useState<boolean>(false);

  // Primary Module Navigation & Smart Activity Stack
  const [activeTab, setActiveTab] = useState<MobileModuleId>(initialTab);
  const [activityStack, setActivityStack] = useState<ActivityItem[]>([]);
  const [isFabOpen, setIsFabOpen] = useState<boolean>(false);
  const [activeQuickAction, setActiveQuickAction] = useState<string | null>(null);
  const [activeDetail, setActiveDetail] = useState<{
    id: string;
    title: string;
    category: string;
    content: React.ReactNode;
  } | null>(null);

  // In-Phone Frosted Mirror Toast
  const [toastMsg, setToastMsg] = useState<string | null>(null);
  const triggerToast = useCallback((msg: string) => {
    setToastMsg(msg);
  }, []);

  useEffect(() => {
    if (!toastMsg) return;
    const t = setTimeout(() => setToastMsg(null), 3200);
    return () => clearTimeout(t);
  }, [toastMsg]);

  // Interactive State across the 10 Modules
  const [cityFilter, setCityFilter] = useState<string>('ALL');
  const [mapMetric, setMapMetric] = useState<'quota' | 'opportunity' | 'warung'>('quota');
  const [selectedKecamatan, setSelectedKecamatan] = useState<MobileKecamatan | null>(null);
  const [selectedKelurahan, setSelectedKelurahan] = useState<MobileKelurahan | null>(null);
  const [peekedKecamatan, setPeekedKecamatan] = useState<MobileKecamatan | null>(null);

  // Apple-Style Multi-Modal States: Dynamic Island, Trackpad Peek, Action Button Scrub, Swipe Cards
  const [isIslandOpen, setIsIslandOpen] = useState<boolean>(false);
  const [islandTab, setIslandTab] = useState<'pulse' | 'spotlight'>('pulse');
  const [activeRole, setActiveRole] = useState<'Komandan' | 'Korlap' | 'Saksi'>('Komandan');
  const islandHoldTimerRef = useRef<ReturnType<typeof setTimeout> | null>(null);
  const islandDidHoldRef = useRef<boolean>(false);

  const [peekModuleId, setPeekModuleId] = useState<MobileModuleId | null>(null);
  const navLastTapRef = useRef<{ id: string; time: number }>({ id: '', time: 0 });
  const screenScrollRef = useRef<HTMLDivElement | null>(null);

  const fabLastTapRef = useRef<number>(0);
  const fabHoldTimerRef = useRef<ReturnType<typeof setTimeout> | null>(null);
  const [isFabScrubbing, setIsFabScrubbing] = useState<boolean>(false);
  const [scrubActionId, setScrubActionId] = useState<string | null>(null);

  const [tpsStatuses, setTpsStatuses] = useState<Record<string, 'Tervalidasi' | 'Perlu Review' | 'Anomali'>>(() =>
    Object.fromEntries(MOBILE_TPS_C1.map((c) => [c.id, c.status]))
  );
  const cardSwipeStartXRef = useRef<number | null>(null);

  const [simPkbVotes, setSimPkbVotes] = useState<number>(142800);
  const [selectedSeatNo, setSelectedSeatNo] = useState<number>(1);
  const simSeats = useMemo(() => computeSainteLagueSeats(simPkbVotes), [simPkbVotes]);

  const [voters, setVoters] = useState<MobileVoterRecord[]>(MOBILE_VOTERS);
  const [voterSearch, setVoterSearch] = useState<string>('');
  const [voterChannelFilter, setVoterChannelFilter] = useState<string>('ALL');

  const [warungStocks, setWarungStocks] = useState<Record<string, number>>(() =>
    Object.fromEntries(MOBILE_WARUNGS.map((w) => [w.id, w.stockPct]))
  );

  const [selectedRivalId, setSelectedRivalId] = useState<string>(MOBILE_RIVALS[0].id);
  const [selectedTokoh, setSelectedTokoh] = useState<TokohNode>(TOKOH_CONSTELLATION[0]);
  const [forecastYear, setForecastYear] = useState<number>(2029);
  const [selectedAiPresetId, setSelectedAiPresetId] = useState<string>(GREEN_AI_PRESETS[0].id);

  // Quick Action Sub-States
  const [nikFormName, setNikFormName] = useState<string>('');
  const [nikFormNumber, setNikFormNumber] = useState<string>('');
  const [nikFormChannel, setNikFormChannel] = useState<MobileVoterRecord['channel']>('Posyandu');
  const [kanvasChecked, setKanvasChecked] = useState<boolean[]>([true, true, false, false]);
  const [isScanning, setIsScanning] = useState<boolean>(false);
  const [scannedNik, setScannedNik] = useState<string>('3674032911920008');
  const [isRecordingVoice, setIsRecordingVoice] = useState<boolean>(false);
  const [voiceSeconds, setVoiceSeconds] = useState<number>(0);

  useEffect(() => {
    if (!isRecordingVoice) return;
    const iv = setInterval(() => setVoiceSeconds((s) => s + 1), 1000);
    return () => clearInterval(iv);
  }, [isRecordingVoice]);

  // ============================================================================
  // SMART ACTIVITY STACK ENGINE (Tombol Back = Kembali ke Aktivitas Sebelumnya)
  // ============================================================================
  const pushActivity = useCallback((item: ActivityItem) => {
    setActivityStack((prev) => [...prev, item]);
    if (typeof window !== 'undefined') {
      window.history.pushState({ greenMobActivity: item.id }, '');
    }
  }, []);

  const handleBack = useCallback(() => {
    if (activityStack.length === 0) {
      if (isIslandOpen) {
        setIsIslandOpen(false);
        return;
      }
      if (peekedKecamatan) {
        setPeekedKecamatan(null);
        return;
      }
      if (selectedKelurahan) {
        setSelectedKelurahan(null);
        return;
      }
      if (selectedKecamatan) {
        setSelectedKecamatan(null);
        return;
      }
      if (activeTab !== 'overview') {
        setActiveTab('overview');
      }
      return;
    }

    const popped = activityStack[activityStack.length - 1];
    const remaining = activityStack.slice(0, -1);
    setActivityStack(remaining);

    if (popped.type === 'island') {
      setIsIslandOpen(false);
    } else if (popped.type === 'xray') {
      setPeekedKecamatan(null);
    } else if (popped.type === 'detail') {
      setActiveDetail(null);
    } else if (popped.type === 'quick-action') {
      setActiveQuickAction(null);
      setIsScanning(false);
      // Keep voice recording alive as a Dynamic Island Live Activity if active!
    } else if (popped.type === 'fab-menu') {
      setIsFabOpen(false);
      setIsFabScrubbing(false);
      setScrubActionId(null);
    } else if (popped.type === 'kelurahan') {
      setSelectedKelurahan(null);
      setActiveDetail(null);
    } else if (popped.type === 'map-drilldown') {
      setSelectedKelurahan(null);
      setSelectedKecamatan(null);
    } else if (popped.type === 'tab') {
      const prevTab = [...remaining].reverse().find((a) => a.type === 'tab');
      setSelectedKelurahan(null);
      setSelectedKecamatan(null);
      setPeekedKecamatan(null);
      setActiveTab(prevTab ? (prevTab.data as MobileModuleId) : 'overview');
    }
  }, [activityStack, activeTab, selectedKecamatan, selectedKelurahan, isIslandOpen, peekedKecamatan]);

  useEffect(() => {
    const onPopState = () => {
      if (activityStack.length > 0 || activeTab !== 'overview' || selectedKecamatan || isIslandOpen) {
        handleBack();
      }
    };
    window.addEventListener('popstate', onPopState);
    return () => window.removeEventListener('popstate', onPopState);
  }, [activityStack.length, activeTab, selectedKecamatan, isIslandOpen, handleBack]);

  const switchModule = (modId: MobileModuleId) => {
    setIsFabOpen(false);
    setIsIslandOpen(false);
    setActiveDetail(null);
    setActiveQuickAction(null);
    setPeekedKecamatan(null);
    if (modId === activeTab) {
      if (selectedKecamatan || selectedKelurahan) {
        setSelectedKelurahan(null);
        setSelectedKecamatan(null);
      }
      return;
    }
    setSelectedKelurahan(null);
    setSelectedKecamatan(null);
    pushActivity({
      id: `tab-${modId}`,
      type: 'tab',
      title: MODULE_ITEMS.find((m) => m.id === modId)?.label || modId,
      data: modId,
    });
    setActiveTab(modId);
  };

  const openDynamicIsland = (mode: 'pulse' | 'spotlight') => {
    setIslandTab(mode);
    if (!isIslandOpen) {
      setIsIslandOpen(true);
      pushActivity({ id: `island-${mode}`, type: 'island', title: 'Dynamic Island' });
    }
  };

  const openDetailContainer = (
    id: string,
    title: string,
    category: string,
    content: React.ReactNode
  ) => {
    setActiveDetail({ id, title, category, content });
    pushActivity({ id: `detail-${id}`, type: 'detail', title, data: { id } });
  };

  const handleSelectKecamatan = (kec: MobileKecamatan) => {
    setPeekedKecamatan(null);
    setSelectedKecamatan(kec);
    setSelectedKelurahan(null);
    pushActivity({
      id: `map-${kec.id}`,
      type: 'map-drilldown',
      title: `Kec. ${kec.name}`,
      data: kec.id,
    });
  };

  const handlePeekKecamatan = (kec: MobileKecamatan) => {
    setPeekedKecamatan(kec);
    pushActivity({
      id: `xray-${kec.id}`,
      type: 'xray',
      title: `X-Ray ${kec.name}`,
      data: kec.id,
    });
    triggerToast(`X-Ray Intip: ${kec.name} (${kec.kelurahans.length} Kelurahan · ${kec.quotaLabel})`);
  };

  const handleSelectKelurahan = (kel: MobileKelurahan) => {
    setSelectedKelurahan(kel);
    pushActivity({
      id: `kel-${kel.id}`,
      type: 'kelurahan',
      title: `Kel. ${kel.name}`,
      data: kel.id,
    });
  };

  const openQuickActionSheet = (actionId: string, label: string) => {
    setIsFabOpen(false);
    setIsFabScrubbing(false);
    setScrubActionId(null);
    setActiveQuickAction(actionId);
    pushActivity({
      id: `action-${actionId}`,
      type: 'quick-action',
      title: label,
      data: actionId,
    });

    if (actionId === 'scan') {
      setIsScanning(true);
      setTimeout(() => {
        setScannedNik('3674032911920008');
        setNikFormNumber('3674032911920008');
        setIsScanning(false);
      }, 1400);
    }
  };

  // Context-Aware Smart Action Button (Double-Tap executes page-specific primary action!)
  const executeContextPrimaryAction = () => {
    setIsFabOpen(false);
    if (activeTab === 'kawal') {
      triggerToast('Action Button: Membuka Kamera Bukti C1 untuk Kawal TPS');
      openQuickActionSheet('foto', 'Foto C1');
    } else if (activeTab === 'pemilih') {
      triggerToast('Action Button: Membuka Pemindai OCR KTP');
      openQuickActionSheet('scan', 'Scan KTP');
    } else if (activeTab === 'peta') {
      triggerToast('Action Button: Membuka Checklist Kanvas Wilayah');
      openQuickActionSheet('kanvas', 'Kanvas');
    } else if (activeTab === 'warung') {
      setWarungStocks(Object.fromEntries(MOBILE_WARUNGS.map((w) => [w.id, 100])));
      triggerToast('Action Button: Seluruh stok Warung Mitra diisi ulang 100%!');
    } else if (activeTab === 'suara') {
      setSimPkbVotes(204000);
      triggerToast('Action Button: Simulasi Sainte-Laguë disetel ke 204.000 (2 Kursi PKB)');
    } else {
      triggerToast('Action Button: Membuka Form Input NIK Cepat');
      openQuickActionSheet('nik', 'Input NIK');
    }
  };

  const toggleFab = () => {
    const now = Date.now();
    if (now - fabLastTapRef.current < 300) {
      fabLastTapRef.current = 0;
      executeContextPrimaryAction();
      return;
    }
    fabLastTapRef.current = now;

    if (isFabOpen) {
      setIsFabOpen(false);
      setIsFabScrubbing(false);
      setScrubActionId(null);
      if (activityStack[activityStack.length - 1]?.type === 'fab-menu') {
        setActivityStack((prev) => prev.slice(0, -1));
      }
    } else {
      setIsFabOpen(true);
      pushActivity({ id: 'fab-menu', type: 'fab-menu', title: 'Menu Cepat' });
    }
  };

  // Scrollable Bottom Navbar Track Refs & Drag-Slide State
  const navTrackRef = useRef<HTMLDivElement | null>(null);
  const navItemRefs = useRef<Record<string, HTMLButtonElement | null>>({});
  const [canScrollLeft, setCanScrollLeft] = useState<boolean>(false);
  const [canScrollRight, setCanScrollRight] = useState<boolean>(true);
  const [isNavDragging, setIsNavDragging] = useState<boolean>(false);
  const navDragStartXRef = useRef<number>(0);
  const navDragStartScrollRef = useRef<number>(0);
  const navDragMovedRef = useRef<boolean>(false);

  const syncNavScrollEdges = useCallback(() => {
    const el = navTrackRef.current;
    if (!el) return;
    setCanScrollLeft(el.scrollLeft > 4);
    setCanScrollRight(el.scrollLeft + el.clientWidth < el.scrollWidth - 4);
  }, []);

  useEffect(() => {
    syncNavScrollEdges();
    window.addEventListener('resize', syncNavScrollEdges);
    return () => window.removeEventListener('resize', syncNavScrollEdges);
  }, [syncNavScrollEdges]);

  useEffect(() => {
    const el = navTrackRef.current;
    if (!el) return;
    const onWheel = (e: WheelEvent) => {
      if (Math.abs(e.deltaY) > Math.abs(e.deltaX)) {
        e.preventDefault();
        el.scrollLeft += e.deltaY;
      }
    };
    el.addEventListener('wheel', onWheel, { passive: false });
    return () => el.removeEventListener('wheel', onWheel);
  }, []);

  useEffect(() => {
    const btn = navItemRefs.current[activeTab];
    if (btn && typeof btn.scrollIntoView === 'function') {
      btn.scrollIntoView({ behavior: 'smooth', inline: 'center', block: 'nearest' });
    }
    const timer = setTimeout(syncNavScrollEdges, 300);
    return () => clearTimeout(timer);
  }, [activeTab, syncNavScrollEdges]);

  const handleNavPointerDown = (e: React.PointerEvent<HTMLDivElement>) => {
    const el = navTrackRef.current;
    if (!el || e.button !== 0) return;
    navDragStartXRef.current = e.clientX;
    navDragStartScrollRef.current = el.scrollLeft;
    navDragMovedRef.current = false;
    setIsNavDragging(true);
  };

  const handleNavPointerMove = (e: React.PointerEvent<HTMLDivElement>) => {
    if (!isNavDragging || !navTrackRef.current) return;
    const delta = e.clientX - navDragStartXRef.current;
    if (Math.abs(delta) > 6) {
      navDragMovedRef.current = true;
      navTrackRef.current.scrollLeft = navDragStartScrollRef.current - delta;
    }
  };

  const handleNavPointerEnd = () => {
    setIsNavDragging(false);
  };

  // Filtered voters for Basis Pemilih screen
  const filteredVoters = useMemo(() => {
    return voters.filter((v) => {
      const q = voterSearch.trim().toLowerCase();
      const matchText =
        !q ||
        v.name.toLowerCase().includes(q) ||
        v.kelurahan.toLowerCase().includes(q) ||
        v.kecamatan.toLowerCase().includes(q);
      const matchChan = voterChannelFilter === 'ALL' || v.channel === voterChannelFilter;
      return matchText && matchChan;
    });
  }, [voters, voterSearch, voterChannelFilter]);

  const activeModuleMeta = MODULE_ITEMS.find((m) => m.id === activeTab) || MODULE_ITEMS[0];
  const headerTitle = activeDetail
    ? activeDetail.title
    : selectedKelurahan
    ? `Kel. ${selectedKelurahan.name}`
    : selectedKecamatan
    ? `Kec. ${selectedKecamatan.name}`
    : activeModuleMeta.headerTitle;

  const canGoBack =
    activityStack.length > 0 ||
    activeTab !== 'overview' ||
    Boolean(selectedKecamatan) ||
    Boolean(selectedKelurahan) ||
    Boolean(peekedKecamatan) ||
    isIslandOpen ||
    isFabOpen;

  const activeRival = MOBILE_RIVALS.find((r) => r.id === selectedRivalId) || MOBILE_RIVALS[0];
  const activeAiPreset = GREEN_AI_PRESETS.find((p) => p.id === selectedAiPresetId) || GREEN_AI_PRESETS[0];

  return (
    <div className={`mob-stage-wrapper ${isFullWidthDesktop ? 'full-width' : ''}`}>
      {/* Desktop Stage Showcase Toolbar (hidden automatically on <= 640px mobile) */}
      <div className="mob-stage-controls">
        <div style={{ display: 'flex', alignItems: 'center', gap: '8px', color: '#FFFFFF', fontSize: '0.76rem', fontWeight: 700, paddingLeft: '6px' }}>
          <img src="/assets/logo-pkb.png" alt="PKB" style={{ width: '18px', height: '18px', objectFit: 'contain' }} />
          <span>Green OS Mobile · Mode Eksekutif</span>
        </div>
        <div style={{ display: 'flex', alignItems: 'center', gap: '6px' }}>
          <button
            type="button"
            className={`mob-stage-btn ${!isFullWidthDesktop ? 'active' : ''}`}
            onClick={() => setIsFullWidthDesktop(false)}
          >
            <Smartphone size={13} />
            <span>Ponsel</span>
          </button>
          <button
            type="button"
            className={`mob-stage-btn ${isFullWidthDesktop ? 'active' : ''}`}
            onClick={() => setIsFullWidthDesktop(true)}
          >
            <Maximize2 size={13} />
            <span>Layar Penuh</span>
          </button>
          {onSwitchToDesktop && (
            <button type="button" className="mob-stage-btn" onClick={onSwitchToDesktop}>
              <Monitor size={13} />
              <span>Kembali ke Desktop</span>
            </button>
          )}
        </div>
      </div>

      {/* Contained Mobile App Viewport Frame */}
      <div className="mob-device-frame">
        <div ref={screenScrollRef} className="mob-screen-scroll">
          <div className="mob-app-root">
            {/* Ambient Luxury Emerald Mesh Orbs */}
            <div className="mob-ambient-mesh" aria-hidden="true">
              <div className="mob-mesh-orb-1" />
              <div className="mob-mesh-orb-2" />
              <div className="mob-mesh-orb-3" />
            </div>

            {/* In-Phone Frosted Mirror Toast */}
            {toastMsg && (
              <div className="mob-inline-toast" role="status">
                <CheckCircle2 size={16} style={{ color: '#34D399', flexShrink: 0 }} />
                <span>{toastMsg}</span>
              </div>
            )}

            {/* Floating Sticky Top Frosted Header */}
            <header className="mob-top-header">
              <div style={{ display: 'flex', alignItems: 'center', minWidth: '86px' }}>
                {canGoBack ? (
                  <button
                    type="button"
                    className="mob-back-btn"
                    onClick={handleBack}
                    title="Kembali ke aktivitas sebelumnya"
                  >
                    <ChevronLeft size={15} />
                    <span>Kembali</span>
                  </button>
                ) : (
                  <div style={{ display: 'flex', alignItems: 'center', gap: '6px' }}>
                    <img
                      src="/assets/logo-pkb.png"
                      alt="PKB"
                      style={{ width: '21px', height: '21px', objectFit: 'contain' }}
                    />
                    <span
                      style={{
                        fontFamily: 'var(--mob-font-display)',
                        fontSize: '0.82rem',
                        fontWeight: 800,
                        color: '#032014',
                        whiteSpace: 'nowrap',
                      }}
                    >
                      Green OS
                    </span>
                  </div>
                )}
              </div>

              <div className="mob-header-title">{headerTitle}</div>

              <div style={{ display: 'flex', alignItems: 'center', gap: '5px' }}>
                {/* Apple-Style Green Dynamic Island (Tap = Pulse & Territory, Hold = Role & Spotlight, Morphs on Live Activity) */}
                <button
                  type="button"
                  className={`mob-dynamic-island ${isRecordingVoice || isScanning || isIslandOpen ? 'live-active' : ''}`}
                  title="Dynamic Island: Ketuk untuk Pulse & Filter Wilayah · Tahan untuk Peran & Spotlight"
                  onPointerDown={() => {
                    islandDidHoldRef.current = false;
                    if (islandHoldTimerRef.current) clearTimeout(islandHoldTimerRef.current);
                    islandHoldTimerRef.current = setTimeout(() => {
                      islandDidHoldRef.current = true;
                      openDynamicIsland('spotlight');
                    }, 380);
                  }}
                  onPointerUp={() => {
                    if (islandHoldTimerRef.current) clearTimeout(islandHoldTimerRef.current);
                  }}
                  onPointerLeave={() => {
                    if (islandHoldTimerRef.current) clearTimeout(islandHoldTimerRef.current);
                  }}
                  onContextMenu={(e) => {
                    e.preventDefault();
                    openDynamicIsland('spotlight');
                  }}
                  onClick={() => {
                    if (islandDidHoldRef.current) {
                      islandDidHoldRef.current = false;
                      return;
                    }
                    if (isIslandOpen) {
                      handleBack();
                    } else {
                      openDynamicIsland('pulse');
                    }
                  }}
                >
                  {isRecordingVoice ? (
                    <>
                      <Mic size={11} style={{ color: '#34D399' }} />
                      <span style={{ color: '#6EE7B7' }}>
                        00:{voiceSeconds < 10 ? `0${voiceSeconds}` : voiceSeconds} · Live
                      </span>
                    </>
                  ) : isScanning ? (
                    <>
                      <Scan size={11} style={{ color: '#FDE68A' }} />
                      <span style={{ color: '#FDE68A' }}>OCR Live</span>
                    </>
                  ) : (
                    <>
                      <span className="mob-pulse-dot" />
                      <span>
                        H-782
                        {cityFilter !== 'ALL'
                          ? ` · ${cityFilter.includes('Selatan') ? 'Tangsel' : cityFilter.includes('Kab') ? 'Kab' : 'Kota'}`
                          : activeRole !== 'Komandan'
                          ? ` · ${activeRole}`
                          : ''}
                      </span>
                    </>
                  )}
                </button>
                {onSwitchToDesktop && (
                  <button
                    type="button"
                    onClick={onSwitchToDesktop}
                    className="mob-sheet-close-btn"
                    style={{ width: '28px', height: '28px', background: '#FFFFFF', border: '1px solid rgba(10,92,54,0.14)' }}
                    title="Mode Desktop"
                  >
                    <Minimize2 size={12} />
                  </button>
                )}
              </div>
            </header>

            {/* Expanded Green Dynamic Island Capsule */}
            {isIslandOpen && (
              <>
                <div className="mob-popup-backdrop" style={{ zIndex: 1350 }} onClick={handleBack} />
                <div className="mob-island-drawer" role="dialog" aria-label="Green Dynamic Island">
                  <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginBottom: '0.65rem' }}>
                    <div style={{ display: 'flex', gap: '5px' }}>
                      <button
                        type="button"
                        onClick={() => setIslandTab('pulse')}
                        style={{
                          border: islandTab === 'pulse' ? '1px solid #F2C96B' : '1px solid rgba(255,255,255,0.2)',
                          background: islandTab === 'pulse' ? 'rgba(242,201,107,0.22)' : 'rgba(255,255,255,0.08)',
                          color: islandTab === 'pulse' ? '#FDE68A' : '#FFFFFF',
                          borderRadius: '9999px',
                          padding: '4px 10px',
                          fontSize: '0.68rem',
                          fontWeight: 700,
                          cursor: 'pointer',
                        }}
                      >
                        Pulse &amp; Wilayah
                      </button>
                      <button
                        type="button"
                        onClick={() => setIslandTab('spotlight')}
                        style={{
                          border: islandTab === 'spotlight' ? '1px solid #F2C96B' : '1px solid rgba(255,255,255,0.2)',
                          background: islandTab === 'spotlight' ? 'rgba(242,201,107,0.22)' : 'rgba(255,255,255,0.08)',
                          color: islandTab === 'spotlight' ? '#FDE68A' : '#FFFFFF',
                          borderRadius: '9999px',
                          padding: '4px 10px',
                          fontSize: '0.68rem',
                          fontWeight: 700,
                          cursor: 'pointer',
                        }}
                      >
                        Peran &amp; Spotlight
                      </button>
                    </div>
                    <button
                      type="button"
                      onClick={handleBack}
                      style={{
                        border: 'none',
                        background: 'rgba(255,255,255,0.14)',
                        color: '#FFFFFF',
                        width: '26px',
                        height: '26px',
                        borderRadius: '50%',
                        display: 'flex',
                        alignItems: 'center',
                        justifyContent: 'center',
                        cursor: 'pointer',
                      }}
                    >
                      <X size={14} />
                    </button>
                  </div>

                  {islandTab === 'pulse' ? (
                    <div style={{ display: 'flex', flexDirection: 'column', gap: '0.65rem' }}>
                      {/* Live Telemetry 3-Chip Bar */}
                      <div style={{ display: 'grid', gridTemplateColumns: 'repeat(3, 1fr)', gap: '0.45rem', textAlign: 'center' }}>
                        <div style={{ background: 'rgba(255,255,255,0.1)', borderRadius: '14px', padding: '0.45rem 0.3rem' }}>
                          <div style={{ fontFamily: 'var(--mob-font-mono)', fontSize: '0.88rem', fontWeight: 800, color: '#6EE7B7' }}>+142/120</div>
                          <div style={{ fontSize: '0.58rem', color: '#D1FAE5' }}>NIK Hari Ini</div>
                        </div>
                        <div style={{ background: 'rgba(255,255,255,0.1)', borderRadius: '14px', padding: '0.45rem 0.3rem' }}>
                          <div style={{ fontFamily: 'var(--mob-font-mono)', fontSize: '0.88rem', fontWeight: 800, color: '#FDE68A' }}>45.1k</div>
                          <div style={{ fontSize: '0.58rem', color: '#D1FAE5' }}>Sisa Kuota</div>
                        </div>
                        <div style={{ background: 'rgba(255,255,255,0.1)', borderRadius: '14px', padding: '0.45rem 0.3rem' }}>
                          <div style={{ fontFamily: 'var(--mob-font-mono)', fontSize: '0.88rem', fontWeight: 800, color: '#FFFFFF' }}>94.2%</div>
                          <div style={{ fontSize: '0.58rem', color: '#D1FAE5' }}>Saksi C1</div>
                        </div>
                      </div>

                      {/* Unified Global Territory Filter inside Dynamic Island */}
                      <div>
                        <div style={{ fontSize: '0.63rem', fontWeight: 700, color: '#A7F3D0', marginBottom: '5px' }}>
                          Filter Wilayah Global (Peta &amp; Data)
                        </div>
                        <div style={{ display: 'grid', gridTemplateColumns: 'repeat(4, 1fr)', gap: '4px' }}>
                          {[
                            { id: 'ALL', label: 'Semua' },
                            { id: 'Kabupaten Tangerang', label: 'Kab.' },
                            { id: 'Kota Tangerang', label: 'Kota' },
                            { id: 'Kota Tangerang Selatan', label: 'Tangsel' },
                          ].map((reg) => (
                            <button
                              key={reg.id}
                              type="button"
                              onClick={() => {
                                setCityFilter(reg.id);
                                triggerToast(`Filter Wilayah Global: ${reg.id === 'ALL' ? 'Seluruh Banten III' : reg.id}`);
                              }}
                              style={{
                                border: cityFilter === reg.id ? '1px solid #F2C96B' : '1px solid rgba(255,255,255,0.16)',
                                background: cityFilter === reg.id ? '#F2C96B' : 'rgba(255,255,255,0.08)',
                                color: cityFilter === reg.id ? '#032014' : '#FFFFFF',
                                borderRadius: '10px',
                                padding: '5px 4px',
                                fontSize: '0.66rem',
                                fontWeight: 800,
                                cursor: 'pointer',
                              }}
                            >
                              {reg.label}
                            </button>
                          ))}
                        </div>
                      </div>

                      {/* Live Activity Background Voice Memo Toggle */}
                      <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', background: 'rgba(255,255,255,0.1)', borderRadius: '14px', padding: '0.5rem 0.75rem' }}>
                        <div style={{ display: 'flex', alignItems: 'center', gap: '7px' }}>
                          <Mic size={14} color={isRecordingVoice ? '#34D399' : '#FDE68A'} />
                          <span style={{ fontSize: '0.72rem', fontWeight: 700 }}>
                            {isRecordingVoice ? `Live Activity Rekam (00:${voiceSeconds < 10 ? `0${voiceSeconds}` : voiceSeconds})` : 'Background Voice Memo'}
                          </span>
                        </div>
                        <button
                          type="button"
                          onClick={() => {
                            setIsRecordingVoice((v) => {
                              const next = !v;
                              triggerToast(next ? 'Live Activity: Perekam latar aktif di Dynamic Island' : 'Memo suara latar disimpan.');
                              return next;
                            });
                          }}
                          style={{
                            border: 'none',
                            background: isRecordingVoice ? '#34D399' : 'rgba(242,201,107,0.25)',
                            color: isRecordingVoice ? '#032014' : '#FDE68A',
                            borderRadius: '9999px',
                            padding: '4px 10px',
                            fontSize: '0.66rem',
                            fontWeight: 800,
                            cursor: 'pointer',
                          }}
                        >
                          {isRecordingVoice ? 'Simpan' : 'Aktifkan'}
                        </button>
                      </div>
                    </div>
                  ) : (
                    <div style={{ display: 'flex', flexDirection: 'column', gap: '0.65rem' }}>
                      <div>
                        <div style={{ fontSize: '0.63rem', fontWeight: 700, color: '#A7F3D0', marginBottom: '5px' }}>
                          Mode Peran Operasional (RBAC)
                        </div>
                        <div style={{ display: 'grid', gridTemplateColumns: 'repeat(3, 1fr)', gap: '5px' }}>
                          {(['Komandan', 'Korlap', 'Saksi'] as const).map((r) => (
                            <button
                              key={r}
                              type="button"
                              onClick={() => {
                                setActiveRole(r);
                                triggerToast(`Peran dialihkan ke Mode ${r}.`);
                              }}
                              style={{
                                border: activeRole === r ? '1px solid #F2C96B' : '1px solid rgba(255,255,255,0.18)',
                                background: activeRole === r ? '#F2C96B' : 'rgba(255,255,255,0.08)',
                                color: activeRole === r ? '#032014' : '#FFFFFF',
                                borderRadius: '10px',
                                padding: '6px 4px',
                                fontSize: '0.68rem',
                                fontWeight: 800,
                                cursor: 'pointer',
                              }}
                            >
                              {r}
                            </button>
                          ))}
                        </div>
                      </div>

                      <div>
                        <div style={{ fontSize: '0.63rem', fontWeight: 700, color: '#A7F3D0', marginBottom: '5px' }}>
                          Command Spotlight · Lompat Cepat
                        </div>
                        <div style={{ display: 'flex', gap: '5px', flexWrap: 'wrap' }}>
                          {[
                            { label: 'Pasar Kemis 15.1k', fn: () => { switchModule('peta'); handleSelectKecamatan(MOBILE_KECAMATANS[6]); } },
                            { label: 'Kelapa Dua 14.2k', fn: () => { switchModule('peta'); handleSelectKecamatan(MOBILE_KECAMATANS[11]); } },
                            { label: 'TPS 021 Anomali', fn: () => switchModule('kawal') },
                            { label: 'Simulasi 2 Kursi', fn: () => { setSimPkbVotes(204000); switchModule('suara'); } },
                          ].map((sp) => (
                            <button
                              key={sp.label}
                              type="button"
                              onClick={sp.fn}
                              style={{
                                border: '1px solid rgba(167,243,208,0.35)',
                                background: 'rgba(255,255,255,0.1)',
                                color: '#FDE68A',
                                borderRadius: '9999px',
                                padding: '4px 10px',
                                fontSize: '0.66rem',
                                fontWeight: 700,
                                cursor: 'pointer',
                              }}
                            >
                              {sp.label} →
                            </button>
                          ))}
                        </div>
                      </div>
                    </div>
                  )}
                </div>
              </>
            )}

            {/* =============================================================== */}
            {/* MAIN VISUAL SCREEN CONTENT (10 COMPLETE LUXURY MODULES)        */}
            {/* =============================================================== */}
            <main style={{ padding: '0.85rem 1rem 0', position: 'relative', zIndex: 10 }}>
              {/* 1. EXECUTIVE OVERVIEW */}
              {activeTab === 'overview' && (
                <div>
                  {/* Full-Bleed Portrait Hero Slot with Glass Sheen */}
                  <div className="mob-hero-editorial">
                    <img
                      src="/assets/rano-alfath-tangerang-hero.jpg"
                      alt="H. Rano Alfath"
                      className="mob-hero-editorial-bg"
                    />
                    <div className="mob-hero-editorial-scrim" />
                    <div className="mob-glass-sheen" />

                    <div className="mob-hero-editorial-content">
                      <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'flex-start', gap: '8px' }}>
                        <span
                          style={{
                            display: 'inline-flex',
                            alignItems: 'center',
                            gap: '5px',
                            background: 'rgba(3, 32, 20, 0.72)',
                            backdropFilter: 'blur(12px)',
                            border: '1px solid rgba(242, 201, 107, 0.48)',
                            color: '#FDE68A',
                            borderRadius: '9999px',
                            padding: '4px 10px',
                            fontSize: '0.67rem',
                            fontWeight: 700,
                            whiteSpace: 'nowrap',
                          }}
                        >
                          <Award size={11} />
                          <span>Mandat Kursi ke-1 PKB DPR RI</span>
                        </span>

                        <button
                          type="button"
                          className="mob-gold-dark-pill"
                          onClick={() =>
                            openDetailContainer(
                              'mandat-hero-detail',
                              'Ringkasan Mandat Banten III',
                              'Pusat Komando',
                              <div style={{ display: 'flex', flexDirection: 'column', gap: '0.85rem' }}>
                                <p style={{ margin: 0, fontSize: '0.82rem', color: '#334155', lineHeight: 1.55 }}>
                                  Target kunci kursi ke-1 DPR RI Dapil Banten III (Tangerang Raya) sebesar <strong>142.800 suara sah</strong> dari 3,42 juta DPT tersebar pada 34 klaster kecamatan.
                                </p>
                                {[
                                  { area: 'Kabupaten Tangerang (29 Kec)', target: '62.400 Suara', pct: '74%' },
                                  { area: 'Kota Tangerang (13 Kec)', target: '48.900 Suara', pct: '66%' },
                                  { area: 'Kota Tangerang Selatan (7 Kec)', target: '31.500 Suara', pct: '61%' },
                                ].map((row) => (
                                  <div key={row.area} style={{ background: '#F8FAF9', padding: '0.75rem', borderRadius: '14px', border: '1px solid rgba(10,92,54,0.12)', display: 'flex', justifyContent: 'space-between', alignItems: 'center' }}>
                                    <div>
                                      <div style={{ fontSize: '0.78rem', fontWeight: 700, color: '#032014' }}>{row.area}</div>
                                      <div style={{ fontSize: '0.7rem', color: '#059669', fontWeight: 700 }}>{row.target}</div>
                                    </div>
                                    <span style={{ fontFamily: 'var(--mob-font-mono)', fontSize: '0.9rem', fontWeight: 800, color: '#0A5C36' }}>{row.pct}</span>
                                  </div>
                                ))}
                              </div>
                            )
                          }
                        >
                          <span>Detail Mandat</span>
                          <ArrowUpRight size={13} />
                        </button>
                      </div>

                      <div>
                        <div style={{ fontFamily: 'var(--mob-font-display)', fontSize: '1.22rem', fontWeight: 800, lineHeight: 1.15 }}>
                          H. Rano Alfath, S.H., M.H.
                        </div>
                        <div style={{ fontSize: '0.72rem', color: 'rgba(255,255,255,0.82)', marginBottom: '0.65rem' }}>
                          Dapil Banten III · Tangerang Raya
                        </div>

                        <div style={{ display: 'grid', gridTemplateColumns: 'repeat(3, 1fr)', gap: '0.5rem' }}>
                          {[
                            { val: '142.8k', lbl: 'Target Suara', col: '#FFFFFF' },
                            { val: '97.6k', lbl: 'Suara Terkunci', col: '#FDE68A' },
                            { val: '+142', lbl: 'NIK Hari Ini', col: '#6EE7B7' },
                          ].map((s) => (
                            <div
                              key={s.lbl}
                              style={{
                                background: 'rgba(255, 255, 255, 0.13)',
                                backdropFilter: 'blur(14px)',
                                border: '1px solid rgba(255, 255, 255, 0.24)',
                                borderRadius: '14px',
                                padding: '0.45rem 0.4rem',
                                textAlign: 'center',
                              }}
                            >
                              <div style={{ fontFamily: 'var(--mob-font-mono)', fontSize: '0.95rem', fontWeight: 800, color: s.col }}>
                                {s.val}
                              </div>
                              <div style={{ fontSize: '0.61rem', color: 'rgba(255,255,255,0.82)', fontWeight: 600 }}>
                                {s.lbl}
                              </div>
                            </div>
                          ))}
                        </div>
                      </div>
                    </div>
                  </div>

                  {/* Dual-Ring Imperial Emerald Telemetry Gauge Card */}
                  <div className="mob-frosted-dark">
                    <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginBottom: '0.4rem' }}>
                      <div style={{ fontFamily: 'var(--mob-font-display)', fontSize: '0.88rem', fontWeight: 700, color: '#FFFFFF' }}>
                        Akurasi Target Sainte-Laguë
                      </div>
                      <button
                        type="button"
                        className="mob-gold-dark-pill"
                        onClick={() => switchModule('suara')}
                      >
                        <span>Simulasi</span>
                        <ArrowUpRight size={12} />
                      </button>
                    </div>
                    <LuxuryDualDialGauge votePct={68.4} fieldPct={82.1} lockedVotesLabel="97.640 / 142.800" />
                  </div>

                  {/* 7-Day Velocity Wave Chart Card */}
                  <div className="mob-frosted-card">
                    <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginBottom: '0.55rem' }}>
                      <div style={{ fontFamily: 'var(--mob-font-display)', fontSize: '0.88rem', fontWeight: 800, color: '#032014' }}>
                        Kecepatan Akuisisi Harian
                      </div>
                      <button
                        type="button"
                        className="mob-detail-pill"
                        onClick={() => switchModule('pemilih')}
                      >
                        <span>Basis KK</span>
                        <ArrowUpRight size={12} />
                      </button>
                    </div>
                    <VelocityAreaChart />
                  </div>

                  {/* Horizontal Field Gallery Image Slots */}
                  <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginBottom: '0.45rem', padding: '0 2px' }}>
                    <span style={{ fontFamily: 'var(--mob-font-display)', fontSize: '0.86rem', fontWeight: 800, color: '#032014' }}>
                      Galeri Operasi Lapangan
                    </span>
                    <span style={{ fontSize: '0.68rem', color: '#64748B', fontWeight: 600 }}>Geser →</span>
                  </div>

                  <div className="mob-photo-carousel">
                    {FIELD_GALLERY_SLOTS.map((slot) => (
                      <div
                        key={slot.id}
                        className="mob-photo-slide"
                        onClick={() => switchModule(slot.targetModule)}
                      >
                        <img src={slot.image} alt={slot.title} />
                        <div className="mob-photo-slide-glass">
                          <div style={{ minWidth: 0 }}>
                            <div style={{ fontSize: '0.6rem', fontWeight: 700, color: '#FDE68A' }}>{slot.tag}</div>
                            <div style={{ fontSize: '0.76rem', fontWeight: 800, whiteSpace: 'nowrap', overflow: 'hidden', textOverflow: 'ellipsis' }}>
                              {slot.title}
                            </div>
                            <div style={{ fontSize: '0.64rem', color: 'rgba(255,255,255,0.82)' }}>{slot.subtitle}</div>
                          </div>
                          <ChevronRight size={16} style={{ color: '#FDE68A', flexShrink: 0 }} />
                        </div>
                      </div>
                    ))}
                  </div>
                </div>
              )}

              {/* 2. PETA SPASIAL GIS & DRILLDOWN KELURAHAN */}
              {activeTab === 'peta' && (
                <div>
                  <div className="mob-frosted-card" style={{ padding: '0.9rem' }}>
                    <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', gap: '8px', marginBottom: '0.55rem' }}>
                      <div>
                        <div style={{ fontFamily: 'var(--mob-font-display)', fontSize: '0.9rem', fontWeight: 800, color: '#032014' }}>
                          {selectedKecamatan ? `Peta Kelurahan · ${selectedKecamatan.name}` : 'Peta Geografis Banten III'}
                        </div>
                        <div style={{ fontSize: '0.68rem', color: '#64748B' }}>
                          {selectedKecamatan ? selectedKecamatan.city : '15 Klaster Kecamatan Kontigu · Ketuk Poligon'}
                        </div>
                      </div>
                      {selectedKecamatan && (
                        <button type="button" className="mob-detail-pill" onClick={handleBack}>
                          <span>Peta Makro</span>
                        </button>
                      )}
                    </div>

                    {/* City & Metric Filter Pills */}
                    {!selectedKecamatan && (
                      <div style={{ display: 'flex', gap: '5px', overflowX: 'auto', scrollbarWidth: 'none', marginBottom: '0.6rem' }}>
                        {[
                          { id: 'ALL', label: 'Semua' },
                          { id: 'Kabupaten Tangerang', label: 'Kab. Tangerang' },
                          { id: 'Kota Tangerang', label: 'Kota Tangerang' },
                          { id: 'Kota Tangerang Selatan', label: 'Tangsel' },
                        ].map((f) => (
                          <button
                            key={f.id}
                            type="button"
                            onClick={() => setCityFilter(f.id)}
                            style={{
                              flex: '0 0 auto',
                              border: cityFilter === f.id ? '1px solid #0A5C36' : '1px solid #E2E8F0',
                              background: cityFilter === f.id ? '#E8F5EE' : '#FFFFFF',
                              color: cityFilter === f.id ? '#0A5C36' : '#64748B',
                              borderRadius: '9999px',
                              padding: '4px 10px',
                              fontSize: '0.68rem',
                              fontWeight: 700,
                              cursor: 'pointer',
                            }}
                          >
                            {f.label}
                          </button>
                        ))}
                      </div>
                    )}

                    {/* Seamless Contiguous Map SVG (Short Tap = Drilldown, Hold/Right-Click = X-Ray Peek) */}
                    <TangerangMobileGisMap
                      cityFilter={cityFilter}
                      metricMode={mapMetric}
                      selectedKecamatan={selectedKecamatan}
                      selectedKelurahan={selectedKelurahan}
                      onSelectKecamatan={handleSelectKecamatan}
                      onSelectKelurahan={handleSelectKelurahan}
                      onPeekKecamatan={handlePeekKecamatan}
                    />

                    {/* Apple Haptic Peek & Pop X-Ray Overlay Card */}
                    {peekedKecamatan && !selectedKecamatan && (
                      <div className="mob-xray-peek-card" role="region" aria-label={`X-Ray ${peekedKecamatan.name}`}>
                        <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginBottom: '6px' }}>
                          <div>
                            <div style={{ fontSize: '0.62rem', fontWeight: 700, color: '#FDE68A' }}>
                              X-Ray Intip Kecamatan · {peekedKecamatan.city}
                            </div>
                            <div style={{ fontFamily: 'var(--mob-font-display)', fontSize: '0.96rem', fontWeight: 800 }}>
                              Kec. {peekedKecamatan.name} ({peekedKecamatan.quotaLabel})
                            </div>
                          </div>
                          <button
                            type="button"
                            onClick={() => setPeekedKecamatan(null)}
                            style={{ border: 'none', background: 'rgba(255,255,255,0.14)', color: '#FFF', borderRadius: '50%', width: '24px', height: '24px', cursor: 'pointer' }}
                          >
                            <X size={13} />
                          </button>
                        </div>

                        <div style={{ display: 'grid', gridTemplateColumns: 'repeat(2, 1fr)', gap: '5px', marginBottom: '8px' }}>
                          {peekedKecamatan.kelurahans.map((kl) => (
                            <div
                              key={kl.id}
                              onClick={() => {
                                handleSelectKecamatan(peekedKecamatan);
                                handleSelectKelurahan(kl);
                              }}
                              style={{ background: 'rgba(255,255,255,0.1)', borderRadius: '10px', padding: '5px 8px', cursor: 'pointer', display: 'flex', justifyContent: 'space-between', alignItems: 'center' }}
                            >
                              <span style={{ fontSize: '0.7rem', fontWeight: 700, whiteSpace: 'nowrap', overflow: 'hidden', textOverflow: 'ellipsis' }}>{kl.name}</span>
                              <span style={{ fontFamily: 'var(--mob-font-mono)', fontSize: '0.7rem', fontWeight: 800, color: '#6EE7B7' }}>{(kl.quota / 1000).toFixed(1)}k</span>
                            </div>
                          ))}
                        </div>

                        <div style={{ display: 'flex', gap: '6px' }}>
                          <button
                            type="button"
                            onClick={() => handleSelectKecamatan(peekedKecamatan)}
                            style={{ flex: 1, border: 'none', background: '#F2C96B', color: '#032014', borderRadius: '10px', padding: '6px', fontSize: '0.7rem', fontWeight: 800, cursor: 'pointer' }}
                          >
                            Buka Peta Kelurahan
                          </button>
                          <button
                            type="button"
                            onClick={() => {
                              triggerToast(`Korlap Kec. ${peekedKecamatan.name} diinstruksikan siaga penuh.`);
                              setPeekedKecamatan(null);
                            }}
                            style={{ border: '1px solid rgba(255,255,255,0.28)', background: 'rgba(255,255,255,0.1)', color: '#FFFFFF', borderRadius: '10px', padding: '6px 10px', fontSize: '0.7rem', fontWeight: 700, cursor: 'pointer' }}
                          >
                            Tugaskan Korlap
                          </button>
                        </div>
                      </div>
                    )}

                    {/* Layer Metric Switcher */}
                    {!selectedKecamatan && (
                      <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginTop: '0.6rem' }}>
                        <span style={{ fontSize: '0.66rem', color: '#64748B', fontWeight: 700 }}>Lapisan Metrik:</span>
                        <div style={{ display: 'flex', gap: '4px' }}>
                          {[
                            { id: 'quota', label: 'Target Suara' },
                            { id: 'opportunity', label: 'Peluang' },
                            { id: 'warung', label: 'Warung' },
                          ].map((m) => (
                            <button
                              key={m.id}
                              type="button"
                              onClick={() => setMapMetric(m.id as 'quota' | 'opportunity' | 'warung')}
                              style={{
                                border: 'none',
                                background: mapMetric === m.id ? '#042A1B' : '#F1F5F3',
                                color: mapMetric === m.id ? '#FDE68A' : '#475569',
                                borderRadius: '8px',
                                padding: '3px 8px',
                                fontSize: '0.65rem',
                                fontWeight: 700,
                                cursor: 'pointer',
                              }}
                            >
                              {m.label}
                            </button>
                          ))}
                        </div>
                      </div>
                    )}
                  </div>

                  {/* Selected Kelurahan Brief OR Top Priority Deck */}
                  {selectedKelurahan ? (
                    <div className="mob-frosted-dark">
                      <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginBottom: '0.5rem' }}>
                        <div>
                          <span style={{ fontSize: '0.65rem', fontWeight: 700, color: '#FDE68A' }}>Brief Komando Kelurahan</span>
                          <div style={{ fontFamily: 'var(--mob-font-display)', fontSize: '1.05rem', fontWeight: 800 }}>
                            {selectedKelurahan.name}
                          </div>
                        </div>
                        <button
                          type="button"
                          className="mob-gold-dark-pill"
                          onClick={() =>
                            openDetailContainer(
                              `kel-brief-${selectedKelurahan.id}`,
                              `Brief ${selectedKelurahan.name}`,
                              'Operasi Kelurahan',
                              <div style={{ display: 'flex', flexDirection: 'column', gap: '0.85rem' }}>
                                <div style={{ background: '#F0FDF4', padding: '0.85rem', borderRadius: '16px', border: '1px solid #BBF7D0' }}>
                                  <div style={{ fontSize: '0.7rem', fontWeight: 700, color: '#047857' }}>Arahan Korlap ({selectedKelurahan.korlap})</div>
                                  <div style={{ fontSize: '0.82rem', color: '#032014', fontWeight: 600, marginTop: '4px' }}>
                                    {selectedKelurahan.strategy}
                                  </div>
                                </div>
                                <div style={{ display: 'grid', gridTemplateColumns: 'repeat(2, 1fr)', gap: '0.5rem' }}>
                                  <div style={{ background: '#F8FAF9', padding: '0.7rem', borderRadius: '14px' }}>
                                    <div style={{ fontSize: '0.68rem', color: '#64748B' }}>Target Suara</div>
                                    <div style={{ fontSize: '1rem', fontWeight: 800, fontFamily: 'var(--mob-font-mono)', color: '#0A5C36' }}>
                                      {selectedKelurahan.quota.toLocaleString('id-ID')}
                                    </div>
                                  </div>
                                  <div style={{ background: '#F8FAF9', padding: '0.7rem', borderRadius: '14px' }}>
                                    <div style={{ fontSize: '0.68rem', color: '#64748B' }}>Total DPT / TPS</div>
                                    <div style={{ fontSize: '0.95rem', fontWeight: 800, fontFamily: 'var(--mob-font-mono)', color: '#032014' }}>
                                      {selectedKelurahan.dpt.toLocaleString('id-ID')} / {selectedKelurahan.tps} TPS
                                    </div>
                                  </div>
                                </div>
                                <button
                                  type="button"
                                  onClick={() => {
                                    triggerToast(`Instruksi lapangan terkirim ke Korlap ${selectedKelurahan.korlap}.`);
                                    handleBack();
                                  }}
                                  style={{
                                    border: 'none',
                                    background: 'linear-gradient(135deg, #042A1B 0%, #0A5C36 100%)',
                                    color: '#FFFFFF',
                                    borderRadius: '14px',
                                    padding: '0.78rem',
                                    fontWeight: 700,
                                    fontSize: '0.8rem',
                                    cursor: 'pointer',
                                  }}
                                >
                                  Tugaskan Korlap Sekarang
                                </button>
                              </div>
                            )
                          }
                        >
                          <span>Detail Aksi</span>
                          <ArrowUpRight size={12} />
                        </button>
                      </div>
                      <div style={{ display: 'grid', gridTemplateColumns: 'repeat(3, 1fr)', gap: '0.45rem', textAlign: 'center' }}>
                        <div style={{ background: 'rgba(255,255,255,0.1)', borderRadius: '12px', padding: '0.5rem' }}>
                          <div style={{ fontFamily: 'var(--mob-font-mono)', fontWeight: 800, color: '#FDE68A' }}>{selectedKelurahan.quota.toLocaleString('id-ID')}</div>
                          <div style={{ fontSize: '0.62rem', color: '#A7F3D0' }}>Kuota Suara</div>
                        </div>
                        <div style={{ background: 'rgba(255,255,255,0.1)', borderRadius: '12px', padding: '0.5rem' }}>
                          <div style={{ fontFamily: 'var(--mob-font-mono)', fontWeight: 800 }}>{selectedKelurahan.tps} TPS</div>
                          <div style={{ fontSize: '0.62rem', color: '#A7F3D0' }}>Basis Tempat</div>
                        </div>
                        <div style={{ background: 'rgba(255,255,255,0.1)', borderRadius: '12px', padding: '0.5rem' }}>
                          <div style={{ fontFamily: 'var(--mob-font-mono)', fontWeight: 800 }}>{selectedKelurahan.warung}</div>
                          <div style={{ fontSize: '0.62rem', color: '#A7F3D0' }}>Warung Mitra</div>
                        </div>
                      </div>
                    </div>
                  ) : (
                    <div className="mob-frosted-card">
                      <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginBottom: '0.6rem' }}>
                        <span style={{ fontFamily: 'var(--mob-font-display)', fontSize: '0.84rem', fontWeight: 800, color: '#032014' }}>
                          {selectedKecamatan ? `Klaster Kelurahan (${selectedKecamatan.kelurahans.length})` : 'Top Klaster Prioritas Serang'}
                        </span>
                        <span style={{ fontSize: '0.68rem', color: '#059669', fontWeight: 700 }}>Ketuk untuk fokus</span>
                      </div>

                      <div style={{ display: 'flex', flexDirection: 'column', gap: '0.5rem' }}>
                        {selectedKecamatan
                          ? selectedKecamatan.kelurahans.map((kel) => (
                              <div
                                key={kel.id}
                                onClick={() => handleSelectKelurahan(kel)}
                                style={{
                                  display: 'flex',
                                  justifyContent: 'space-between',
                                  alignItems: 'center',
                                  background: '#F8FAF9',
                                  border: '1px solid rgba(10,92,54,0.12)',
                                  borderRadius: '14px',
                                  padding: '0.6rem 0.75rem',
                                  cursor: 'pointer',
                                }}
                              >
                                <div>
                                  <div style={{ fontSize: '0.8rem', fontWeight: 800, color: '#032014' }}>{kel.name}</div>
                                  <div style={{ fontSize: '0.66rem', color: '#64748B' }}>{kel.tps} TPS · {kel.warung} Warung · Rival {kel.rival}</div>
                                </div>
                                <div style={{ textAlign: 'right' }}>
                                  <div style={{ fontFamily: 'var(--mob-font-mono)', fontSize: '0.84rem', fontWeight: 800, color: '#0A5C36' }}>
                                    {kel.quota.toLocaleString('id-ID')}
                                  </div>
                                  <div style={{ fontSize: '0.64rem', fontWeight: 700, color: '#059669' }}>{kel.opportunity}% Peluang</div>
                                </div>
                              </div>
                            ))
                          : MOBILE_KECAMATANS.filter((k) => k.priorityPulse).map((kec) => (
                              <div
                                key={kec.id}
                                onClick={() => handleSelectKecamatan(kec)}
                                style={{
                                  display: 'flex',
                                  justifyContent: 'space-between',
                                  alignItems: 'center',
                                  background: '#F0FDF4',
                                  border: '1px solid rgba(16,185,129,0.28)',
                                  borderRadius: '14px',
                                  padding: '0.6rem 0.75rem',
                                  cursor: 'pointer',
                                }}
                              >
                                <div>
                                  <div style={{ fontSize: '0.8rem', fontWeight: 800, color: '#032014' }}>Kec. {kec.name}</div>
                                  <div style={{ fontSize: '0.66rem', color: '#047857' }}>{kec.tps} TPS · {kec.warung} Warung Aktif</div>
                                </div>
                                <div style={{ display: 'flex', alignItems: 'center', gap: '6px' }}>
                                  <span style={{ fontFamily: 'var(--mob-font-mono)', fontSize: '0.84rem', fontWeight: 800, color: '#0A5C36' }}>
                                    {kec.quotaLabel}
                                  </span>
                                  <ChevronRight size={15} color="#0A5C36" />
                                </div>
                              </div>
                            ))}
                      </div>
                    </div>
                  )}
                </div>
              )}

              {/* 3. KEKUATAN SUARA & SAINTE-LAGUË SIMULATOR */}
              {activeTab === 'suara' && (
                <div>
                  <div className="mob-frosted-card">
                    <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginBottom: '0.4rem' }}>
                      <div style={{ fontFamily: 'var(--mob-font-display)', fontSize: '0.9rem', fontWeight: 800, color: '#032014' }}>
                        Radar 10 Kursi Banten III
                      </div>
                      <button
                        type="button"
                        className="mob-detail-pill"
                        onClick={() =>
                          openDetailContainer(
                            'sainte-table',
                            'Matriks Pembagi Sainte-Laguë',
                            'Kalkulasi Kursi 1-10',
                            <div style={{ display: 'flex', flexDirection: 'column', gap: '0.55rem' }}>
                              <div style={{ fontSize: '0.78rem', color: '#475569', marginBottom: '4px' }}>
                                Urutan 10 kursi berdasarkan hasil bagi suara sah dengan pembagi ganjil (1, 3, 5, 7) pada simulasi <strong>{simPkbVotes.toLocaleString('id-ID')}</strong> suara PKB:
                              </div>
                              {simSeats.map((seat) => (
                                <div
                                  key={seat.id}
                                  style={{
                                    display: 'flex',
                                    justifyContent: 'space-between',
                                    alignItems: 'center',
                                    background: seat.isOurs ? '#ECFDF5' : '#F8FAF9',
                                    border: seat.isOurs ? '1px solid #10B981' : '1px solid #E2E8F0',
                                    borderRadius: '12px',
                                    padding: '0.55rem 0.75rem',
                                  }}
                                >
                                  <div style={{ display: 'flex', alignItems: 'center', gap: '8px' }}>
                                    <span style={{ width: '22px', height: '22px', borderRadius: '50%', background: seat.color, color: '#FFF', fontSize: '0.7rem', fontWeight: 800, display: 'inline-flex', alignItems: 'center', justifyContent: 'center' }}>
                                      {seat.seatNo}
                                    </span>
                                    <div>
                                      <div style={{ fontSize: '0.78rem', fontWeight: 800, color: '#032014' }}>{seat.party}</div>
                                      <div style={{ fontSize: '0.66rem', color: '#64748B' }}>{seat.candidate}</div>
                                    </div>
                                  </div>
                                  <span style={{ fontFamily: 'var(--mob-font-mono)', fontSize: '0.8rem', fontWeight: 800, color: '#0A5C36' }}>
                                    {seat.votes.toLocaleString('id-ID')}
                                  </span>
                                </div>
                              ))}
                            </div>
                          )
                        }
                      >
                        <span>Detail Pembagi</span>
                        <ArrowUpRight size={12} />
                      </button>
                    </div>

                    <ParliamentSeatArc
                      seats={simSeats}
                      selectedSeatNo={selectedSeatNo}
                      onSelectSeat={(s) => setSelectedSeatNo(s.seatNo)}
                    />

                    {/* Selected Seat Mini Card */}
                    {(() => {
                      const activeSeat = simSeats.find((s) => s.seatNo === selectedSeatNo) || simSeats[0];
                      return (
                        <div style={{ background: activeSeat.isOurs ? '#ECFDF5' : '#F8FAF9', border: '1px solid rgba(10,92,54,0.14)', borderRadius: '14px', padding: '0.55rem 0.75rem', display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginTop: '0.25rem' }}>
                          <div>
                            <div style={{ fontSize: '0.65rem', fontWeight: 700, color: '#059669' }}>Kursi #{activeSeat.seatNo} · Pembagi ÷{activeSeat.divisor}</div>
                            <div style={{ fontSize: '0.82rem', fontWeight: 800, color: '#032014' }}>{activeSeat.party} · {activeSeat.candidate}</div>
                          </div>
                          <span style={{ fontFamily: 'var(--mob-font-mono)', fontWeight: 800, color: '#0A5C36', fontSize: '0.86rem' }}>
                            {activeSeat.votes.toLocaleString('id-ID')}
                          </span>
                        </div>
                      );
                    })()}
                  </div>

                  {/* Interactive Live Vote Slider Card */}
                  <div className="mob-frosted-dark">
                    <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginBottom: '0.45rem' }}>
                      <div style={{ display: 'inline-flex', alignItems: 'center', gap: '6px', fontSize: '0.8rem', fontWeight: 700, color: '#FDE68A' }}>
                        <SlidersHorizontal size={14} />
                        <span>Simulator Target Suara PKB</span>
                      </div>
                      <span style={{ fontFamily: 'var(--mob-font-mono)', fontSize: '1rem', fontWeight: 800, color: '#FFFFFF' }}>
                        {simPkbVotes.toLocaleString('id-ID')}
                      </span>
                    </div>

                    <input
                      type="range"
                      min={70000}
                      max={240000}
                      step={2000}
                      value={simPkbVotes}
                      onChange={(e) => setSimPkbVotes(Number(e.target.value))}
                      style={{ width: '100%', accentColor: '#F2C96B', cursor: 'pointer', margin: '0.35rem 0' }}
                    />

                    <div style={{ display: 'flex', justifyContent: 'space-between', fontSize: '0.66rem', color: '#A7F3D0' }}>
                      <span>70k (Batas)</span>
                      <span>142.8k (Target Utama)</span>
                      <span>220k+ (2 Kursi)</span>
                    </div>
                  </div>

                  {/* Comparative Party Bar Chart */}
                  <div className="mob-frosted-card">
                    <div style={{ fontFamily: 'var(--mob-font-display)', fontSize: '0.86rem', fontWeight: 800, color: '#032014', marginBottom: '0.6rem' }}>
                      Perolehan Suara Partai Teratas
                    </div>
                    <div style={{ display: 'flex', flexDirection: 'column', gap: '0.55rem' }}>
                      {simSeats.slice(0, 5).map((seat) => {
                        const pct = Math.min(100, Math.round((seat.votes / 240000) * 100));
                        return (
                          <div key={seat.id}>
                            <div style={{ display: 'flex', justifyContent: 'space-between', fontSize: '0.72rem', fontWeight: 700, marginBottom: '3px' }}>
                              <span style={{ color: '#032014' }}>{seat.party}</span>
                              <span style={{ fontFamily: 'var(--mob-font-mono)', color: '#0A5C36' }}>{seat.votes.toLocaleString('id-ID')}</span>
                            </div>
                            <div style={{ height: '8px', background: '#E2E8F0', borderRadius: '9999px', overflow: 'hidden' }}>
                              <div style={{ width: `${Math.max(18, pct)}%`, height: '100%', background: seat.color, borderRadius: '9999px', transition: 'width 0.3s ease' }} />
                            </div>
                          </div>
                        );
                      })}
                    </div>
                  </div>
                </div>
              )}

              {/* 4. BASIS PEMILIH KK & NIK (UU PDP VAULT) */}
              {activeTab === 'pemilih' && (
                <div>
                  <div className="mob-frosted-dark">
                    <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center' }}>
                      <div>
                        <div style={{ display: 'inline-flex', alignItems: 'center', gap: '5px', fontSize: '0.67rem', fontWeight: 700, color: '#6EE7B7' }}>
                          <ShieldCheck size={13} />
                          <span>Enkripsi AES-256 · UU PDP</span>
                        </div>
                        <div style={{ fontFamily: 'var(--mob-font-display)', fontSize: '1.35rem', fontWeight: 800, marginTop: '2px' }}>
                          {(18420 + (voters.length - MOBILE_VOTERS.length)).toLocaleString('id-ID')} KK Terkunci
                        </div>
                      </div>
                      <button
                        type="button"
                        className="mob-gold-dark-pill"
                        onClick={() => openQuickActionSheet('nik', 'Input NIK Baru')}
                      >
                        <Plus size={12} />
                        <span>Input NIK</span>
                      </button>
                    </div>

                    {/* Visual Cohort Channel Split Bars */}
                    <div style={{ display: 'grid', gridTemplateColumns: 'repeat(4, 1fr)', gap: '0.45rem', marginTop: '0.85rem' }}>
                      {[
                        { label: 'Posyandu', pct: '38%' },
                        { label: 'Warung', pct: '29%' },
                        { label: 'NU Kultural', pct: '21%' },
                        { label: 'Canvassing', pct: '12%' },
                      ].map((c) => (
                        <div key={c.label} style={{ background: 'rgba(255,255,255,0.1)', borderRadius: '12px', padding: '0.45rem 0.3rem', textAlign: 'center' }}>
                          <div style={{ fontFamily: 'var(--mob-font-mono)', fontSize: '0.86rem', fontWeight: 800, color: '#FDE68A' }}>{c.pct}</div>
                          <div style={{ fontSize: '0.6rem', color: '#D1FAE5' }}>{c.label}</div>
                        </div>
                      ))}
                    </div>
                  </div>

                  {/* Compact Search & Filter Bar */}
                  <div className="mob-frosted-card" style={{ padding: '0.75rem' }}>
                    <div style={{ display: 'flex', alignItems: 'center', gap: '8px', background: '#F4F7F5', borderRadius: '12px', padding: '0.45rem 0.75rem', border: '1px solid #E2E8F0', marginBottom: '0.55rem' }}>
                      <Search size={14} color="#64748B" />
                      <input
                        type="text"
                        value={voterSearch}
                        onChange={(e) => setVoterSearch(e.target.value)}
                        placeholder="Cari nama kepala KK atau kelurahan..."
                        style={{ border: 'none', background: 'transparent', outline: 'none', width: '100%', fontSize: '0.78rem', color: '#032014' }}
                      />
                    </div>
                    <div style={{ display: 'flex', gap: '5px', overflowX: 'auto', scrollbarWidth: 'none' }}>
                      {['ALL', 'Posyandu', 'Warung Mitra', 'Kultural NU', 'Canvassing'].map((ch) => (
                        <button
                          key={ch}
                          type="button"
                          onClick={() => setVoterChannelFilter(ch)}
                          style={{
                            flex: '0 0 auto',
                            border: 'none',
                            background: voterChannelFilter === ch ? '#042A1B' : '#F1F5F3',
                            color: voterChannelFilter === ch ? '#FDE68A' : '#475569',
                            borderRadius: '9999px',
                            padding: '4px 10px',
                            fontSize: '0.66rem',
                            fontWeight: 700,
                            cursor: 'pointer',
                          }}
                        >
                          {ch === 'ALL' ? 'Semua Kanal' : ch}
                        </button>
                      ))}
                    </div>
                  </div>

                  {/* Minimalist Voter KK Cards */}
                  <div style={{ display: 'flex', flexDirection: 'column', gap: '0.6rem' }}>
                    {filteredVoters.map((v) => (
                      <div key={v.id} className="mob-frosted-card" style={{ marginBottom: 0, padding: '0.8rem 0.95rem', display: 'flex', justifyContent: 'space-between', alignItems: 'center' }}>
                        <div>
                          <div style={{ fontSize: '0.82rem', fontWeight: 800, color: '#032014' }}>{v.name}</div>
                          <div style={{ fontSize: '0.66rem', fontFamily: 'var(--mob-font-mono)', color: '#64748B' }}>
                            {v.nikMasked} · {v.kkVoters} Pemilih
                          </div>
                          <div style={{ fontSize: '0.66rem', color: '#059669', fontWeight: 700, marginTop: '2px' }}>
                            {v.kelurahan}, {v.kecamatan}
                          </div>
                        </div>
                        <button
                          type="button"
                          className="mob-detail-pill"
                          onClick={() =>
                            openDetailContainer(
                              `voter-${v.id}`,
                              v.name,
                              'Basis Pemilih Terenkripsi',
                              <div style={{ display: 'flex', flexDirection: 'column', gap: '0.7rem' }}>
                                <div style={{ background: '#F8FAF9', padding: '0.85rem', borderRadius: '14px', border: '1px solid #E2E8F0' }}>
                                  <div style={{ fontSize: '0.7rem', color: '#64748B' }}>Identitas UU PDP</div>
                                  <div style={{ fontSize: '0.92rem', fontWeight: 800, fontFamily: 'var(--mob-font-mono)', color: '#032014' }}>{v.nikMasked}</div>
                                  <div style={{ fontSize: '0.75rem', color: '#059669', marginTop: '4px', fontWeight: 700 }}>
                                    Kanal {v.channel} · Korlap {v.korlap}
                                  </div>
                                </div>
                                <div style={{ fontSize: '0.78rem', color: '#334155' }}>
                                  Status komitmen keluarga: <strong>{v.status}</strong> ({v.kkVoters} anggota KK berhak pilih di {v.kelurahan}).
                                </div>
                              </div>
                            )
                          }
                        >
                          <span>Detail KK</span>
                        </button>
                      </div>
                    ))}
                  </div>
                </div>
              )}

              {/* 5. JARINGAN WARUNG MITRA & LOGISTIK */}
              {activeTab === 'warung' && (
                <div>
                  {/* Photo Hero Banner */}
                  <div className="mob-hero-editorial" style={{ height: '190px' }}>
                    <img src="/assets/program-groceries.png" alt="Warung Mitra" className="mob-hero-editorial-bg" />
                    <div className="mob-hero-editorial-scrim" />
                    <div className="mob-hero-editorial-content">
                      <span style={{ alignSelf: 'flex-start', background: 'rgba(3,32,20,0.75)', border: '1px solid rgba(242,201,107,0.45)', color: '#FDE68A', borderRadius: '9999px', padding: '3px 10px', fontSize: '0.66rem', fontWeight: 700 }}>
                        Logistik QRIS · 342 Outpost
                      </span>
                      <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'flex-end' }}>
                        <div>
                          <div style={{ fontFamily: 'var(--mob-font-display)', fontSize: '1.1rem', fontWeight: 800 }}>
                            Ekosistem Warung Mitra
                          </div>
                          <div style={{ fontSize: '0.72rem', color: '#A7F3D0' }}>
                            1.420 Kupon Cair · Rp 71 Juta Settlement
                          </div>
                        </div>
                        <button
                          type="button"
                          className="mob-gold-dark-pill"
                          onClick={() =>
                            openDetailContainer(
                              'warung-flow',
                              'Alur Logistik & Settlement',
                              'Warung Grassroots',
                              <div style={{ display: 'flex', flexDirection: 'column', gap: '0.75rem' }}>
                                <p style={{ margin: 0, fontSize: '0.8rem', color: '#475569', lineHeight: 1.5 }}>
                                  Warga menukarkan kupon QR di Warung Mitra terverifikasi. Stok beras & minyak otomatis terpantau dan dana settlement cair instan ke rekening pemilik warung.
                                </p>
                                <div style={{ background: '#F0FDF4', borderRadius: '14px', padding: '0.85rem', border: '1px solid #BBF7D0' }}>
                                  <div style={{ fontSize: '0.72rem', fontWeight: 700, color: '#047857' }}>Rasio Retensi Suara Warung</div>
                                  <div style={{ fontFamily: 'var(--mob-font-mono)', fontSize: '1.25rem', fontWeight: 800, color: '#032014' }}>94.6% Terkonversi</div>
                                </div>
                              </div>
                            )
                          }
                        >
                          <span>Detail Alur</span>
                          <ArrowUpRight size={12} />
                        </button>
                      </div>
                    </div>
                  </div>

                  {/* Photo-Backed Warung Outpost Cards (Apple Swipe-Right = Isi Stok 100%, Swipe-Left = Audit) */}
                  <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginBottom: '0.4rem', padding: '0 2px' }}>
                    <span style={{ fontSize: '0.66rem', fontWeight: 700, color: '#059669' }}>
                      Geser kartu ke kanan untuk Isi Stok 100% · Geser kiri untuk Audit
                    </span>
                  </div>
                  <div style={{ display: 'flex', flexDirection: 'column', gap: '0.75rem' }}>
                    {MOBILE_WARUNGS.map((w) => {
                      const stock = warungStocks[w.id] ?? w.stockPct;
                      const low = stock < 40;
                      return (
                        <div
                          key={w.id}
                          className="mob-frosted-card"
                          style={{ marginBottom: 0, padding: '0.85rem', touchAction: 'pan-y' }}
                          onPointerDown={(e) => {
                            cardSwipeStartXRef.current = e.clientX;
                          }}
                          onPointerUp={(e) => {
                            if (cardSwipeStartXRef.current === null) return;
                            const dx = e.clientX - cardSwipeStartXRef.current;
                            cardSwipeStartXRef.current = null;
                            if (dx > 48) {
                              setWarungStocks((prev) => ({ ...prev, [w.id]: 100 }));
                              triggerToast(`Swipe Action: Stok ${w.name} diisi penuh 100%!`);
                            } else if (dx < -48) {
                              triggerToast(`Swipe Action: ${w.name} ditandai untuk audit logistik Korlap.`);
                            }
                          }}
                        >
                          <div style={{ display: 'flex', gap: '0.75rem', alignItems: 'center' }}>
                            <img
                              src={w.image}
                              alt={w.name}
                              style={{ width: '64px', height: '64px', borderRadius: '16px', objectFit: 'cover', flexShrink: 0, border: '1px solid rgba(10,92,54,0.14)' }}
                            />
                            <div style={{ flex: 1, minWidth: 0 }}>
                              <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', gap: '6px' }}>
                                <div style={{ fontSize: '0.84rem', fontWeight: 800, color: '#032014', whiteSpace: 'nowrap', overflow: 'hidden', textOverflow: 'ellipsis' }}>
                                  {w.name}
                                </div>
                                <span
                                  style={{
                                    fontSize: '0.62rem',
                                    fontWeight: 700,
                                    borderRadius: '9999px',
                                    padding: '2px 7px',
                                    whiteSpace: 'nowrap',
                                    background: low ? '#FEF3C7' : '#D1FAE5',
                                    color: low ? '#92400E' : '#065F46',
                                  }}
                                >
                                  {low ? 'Perlu Isi' : 'Aktif'}
                                </span>
                              </div>
                              <div style={{ fontSize: '0.68rem', color: '#64748B', marginTop: '2px' }}>
                                {w.kelurahan}, {w.kecamatan} · {w.couponsRedeemed}/{w.couponsQuota} Kupon
                              </div>
                              {/* Stock Progress Bar */}
                              <div style={{ display: 'flex', alignItems: 'center', gap: '8px', marginTop: '6px' }}>
                                <div style={{ flex: 1, height: '6px', background: '#E2E8F0', borderRadius: '9999px', overflow: 'hidden' }}>
                                  <div style={{ width: `${stock}%`, height: '100%', background: low ? '#D97706' : '#10B981', transition: 'width 0.3s ease' }} />
                                </div>
                                <span style={{ fontFamily: 'var(--mob-font-mono)', fontSize: '0.68rem', fontWeight: 700, color: '#032014' }}>
                                  Stok {stock}%
                                </span>
                              </div>
                            </div>
                          </div>

                          <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginTop: '0.65rem', paddingTop: '0.55rem', borderTop: '1px solid rgba(10,92,54,0.08)' }}>
                            <span style={{ fontFamily: 'var(--mob-font-mono)', fontSize: '0.74rem', fontWeight: 800, color: '#0A5C36' }}>
                              {w.settlementRp}
                            </span>
                            <button
                              type="button"
                              className="mob-detail-pill"
                              onClick={() =>
                                openDetailContainer(
                                  `warung-${w.id}`,
                                  w.name,
                                  'Logistik Warung',
                                  <div style={{ display: 'flex', flexDirection: 'column', gap: '0.8rem' }}>
                                    <img src={w.image} alt={w.name} style={{ width: '100%', height: '130px', objectFit: 'cover', borderRadius: '16px' }} />
                                    <div style={{ fontSize: '0.8rem', color: '#334155' }}>
                                      Pemilik: <strong>{w.owner}</strong> · Wilayah {w.kelurahan}, {w.kecamatan}. Total kupon terealisasi bulan ini: <strong>{w.couponsRedeemed} paket sembako</strong>.
                                    </div>
                                    <button
                                      type="button"
                                      onClick={() => {
                                        setWarungStocks((prev) => ({ ...prev, [w.id]: 100 }));
                                        triggerToast(`Pengiriman 50 paket sembako dijadwalkan untuk ${w.name}.`);
                                        handleBack();
                                      }}
                                      style={{
                                        border: 'none',
                                        background: '#0A5C36',
                                        color: '#FFFFFF',
                                        borderRadius: '14px',
                                        padding: '0.78rem',
                                        fontWeight: 700,
                                        cursor: 'pointer',
                                      }}
                                    >
                                      Kirim Tambahan Stok 100%
                                    </button>
                                  </div>
                                )
                              }
                            >
                              <span>Detail Warung</span>
                            </button>
                          </div>
                        </div>
                      );
                    })}
                  </div>
                </div>
              )}

              {/* 6. PEMETAAN LAWAN (6-AXIS RADAR) */}
              {activeTab === 'lawan' && (
                <div>
                  <div className="mob-frosted-dark">
                    <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginBottom: '0.5rem' }}>
                      <div>
                        <div style={{ fontSize: '0.67rem', fontWeight: 700, color: '#FDE68A' }}>Komparasi 6 Sumbu</div>
                        <div style={{ fontFamily: 'var(--mob-font-display)', fontSize: '0.96rem', fontWeight: 800 }}>
                          PKB vs {activeRival.party} ({activeRival.name.split(' ')[0]})
                        </div>
                      </div>
                      <button
                        type="button"
                        className="mob-gold-dark-pill"
                        onClick={() =>
                          openDetailContainer(
                            `rival-${activeRival.id}`,
                            `Strategi Counter ${activeRival.party}`,
                            'Intelijen Kompetitor',
                            <div style={{ display: 'flex', flexDirection: 'column', gap: '0.8rem' }}>
                              <div style={{ background: '#FEF3C7', padding: '0.8rem', borderRadius: '14px', color: '#78350F', fontSize: '0.8rem' }}>
                                <strong>Titik Lemah Rival:</strong> {activeRival.weakness}
                              </div>
                              <div style={{ background: '#ECFDF5', padding: '0.8rem', borderRadius: '14px', color: '#064E3B', fontSize: '0.8rem' }}>
                                <strong>Manuver Serangan Balik:</strong> {activeRival.counterMove}
                              </div>
                            </div>
                          )
                        }
                      >
                        <span>Counter Move</span>
                        <ArrowUpRight size={12} />
                      </button>
                    </div>

                    {/* Rival Toggle Pills */}
                    <div style={{ display: 'flex', gap: '5px', marginBottom: '0.45rem', flexWrap: 'wrap' }}>
                      {MOBILE_RIVALS.map((rv) => (
                        <button
                          key={rv.id}
                          type="button"
                          onClick={() => setSelectedRivalId(rv.id)}
                          style={{
                            border: selectedRivalId === rv.id ? `1px solid ${rv.color}` : '1px solid rgba(255,255,255,0.2)',
                            background: selectedRivalId === rv.id ? 'rgba(255,255,255,0.16)' : 'rgba(255,255,255,0.06)',
                            color: '#FFFFFF',
                            borderRadius: '9999px',
                            padding: '4px 10px',
                            fontSize: '0.68rem',
                            fontWeight: 700,
                            cursor: 'pointer',
                          }}
                        >
                          {rv.party}
                        </button>
                      ))}
                    </div>

                    <CompetitorRadarSvg rival={activeRival} />

                    <div style={{ display: 'flex', justifyContent: 'center', gap: '1rem', fontSize: '0.68rem', fontWeight: 700, marginTop: '0.2rem' }}>
                      <span style={{ color: '#6EE7B7' }}>● PKB (Dominasi 90+)</span>
                      <span style={{ color: activeRival.color }}>● {activeRival.party} ({activeRival.threatScore}/100)</span>
                    </div>
                  </div>

                  {/* Rival Threat List */}
                  <div style={{ display: 'flex', flexDirection: 'column', gap: '0.55rem' }}>
                    {MOBILE_RIVALS.map((rv) => (
                      <div
                        key={rv.id}
                        onClick={() => setSelectedRivalId(rv.id)}
                        className="mob-frosted-card"
                        style={{
                          marginBottom: 0,
                          padding: '0.8rem 0.95rem',
                          borderColor: rv.id === selectedRivalId ? '#0A5C36' : undefined,
                          cursor: 'pointer',
                        }}
                      >
                        <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center' }}>
                          <div>
                            <div style={{ fontSize: '0.82rem', fontWeight: 800, color: '#032014' }}>{rv.party} · {rv.name}</div>
                            <div style={{ fontSize: '0.67rem', color: '#64748B' }}>Basis: {rv.baseZone}</div>
                          </div>
                          <span style={{ fontFamily: 'var(--mob-font-mono)', fontSize: '0.85rem', fontWeight: 800, color: rv.threatScore > 78 ? '#B45309' : '#0A5C36' }}>
                            {rv.threatScore}% Ancaman
                          </span>
                        </div>
                      </div>
                    ))}
                  </div>
                </div>
              )}

              {/* 7. JEJARING TOKOH & KONSTELASI */}
              {activeTab === 'tokoh' && (
                <div>
                  <div className="mob-frosted-dark">
                    <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginBottom: '0.35rem' }}>
                      <div>
                        <div style={{ fontSize: '0.67rem', fontWeight: 700, color: '#FDE68A' }}>912 Simpul Kultural</div>
                        <div style={{ fontFamily: 'var(--mob-font-display)', fontSize: '0.96rem', fontWeight: 800 }}>
                          Konstelasi Tokoh Banten III
                        </div>
                      </div>
                      <span style={{ fontSize: '0.66rem', color: '#A7F3D0', fontWeight: 700 }}>Ketuk simpul</span>
                    </div>

                    <TokohConstellationSvg selectedNodeId={selectedTokoh.id} onSelectNode={setSelectedTokoh} />

                    {/* Selected Cluster Inspector */}
                    <div style={{ background: 'rgba(255,255,255,0.11)', border: '1px solid rgba(255,255,255,0.2)', borderRadius: '16px', padding: '0.7rem', display: 'flex', alignItems: 'center', justifyContent: 'space-between', gap: '8px', marginTop: '0.25rem' }}>
                      <div style={{ display: 'flex', alignItems: 'center', gap: '9px', minWidth: 0 }}>
                        <img src={selectedTokoh.image} alt={selectedTokoh.label} style={{ width: '42px', height: '42px', borderRadius: '12px', objectFit: 'cover', flexShrink: 0 }} />
                        <div style={{ minWidth: 0 }}>
                          <div style={{ fontSize: '0.82rem', fontWeight: 800, color: '#FDE68A' }}>{selectedTokoh.label} ({selectedTokoh.count})</div>
                          <div style={{ fontSize: '0.68rem', color: '#FFFFFF', whiteSpace: 'nowrap', overflow: 'hidden', textOverflow: 'ellipsis' }}>
                            {selectedTokoh.leader} · {selectedTokoh.votesEstimate}
                          </div>
                        </div>
                      </div>
                      <button
                        type="button"
                        className="mob-gold-dark-pill"
                        onClick={() =>
                          openDetailContainer(
                            `tokoh-${selectedTokoh.id}`,
                            selectedTokoh.label,
                            'Simpul Komunitas',
                            <div style={{ display: 'flex', flexDirection: 'column', gap: '0.75rem' }}>
                              <img src={selectedTokoh.image} alt={selectedTokoh.label} style={{ width: '100%', height: '140px', objectFit: 'cover', borderRadius: '16px' }} />
                              <div style={{ fontSize: '0.82rem', color: '#334155', lineHeight: 1.5 }}>
                                Penanggung jawab simpul <strong>{selectedTokoh.leader}</strong> di wilayah {selectedTokoh.region}. Estimasi kontribusi suara: <strong>{selectedTokoh.votesEstimate}</strong> ({selectedTokoh.status}).
                              </div>
                            </div>
                          )
                        }
                      >
                        <span>Detail Simpul</span>
                      </button>
                    </div>
                  </div>

                  {/* Quick Tokoh Visual Cards */}
                  <div style={{ display: 'grid', gridTemplateColumns: 'repeat(2, 1fr)', gap: '0.65rem' }}>
                    {TOKOH_CONSTELLATION.slice(0, 4).map((tn) => (
                      <div
                        key={tn.id}
                        onClick={() => setSelectedTokoh(tn)}
                        className="mob-frosted-card"
                        style={{ marginBottom: 0, padding: '0.7rem', cursor: 'pointer' }}
                      >
                        <img src={tn.image} alt={tn.label} style={{ width: '100%', height: '72px', borderRadius: '12px', objectFit: 'cover', marginBottom: '0.45rem' }} />
                        <div style={{ fontSize: '0.78rem', fontWeight: 800, color: '#032014' }}>{tn.label}</div>
                        <div style={{ fontFamily: 'var(--mob-font-mono)', fontSize: '0.74rem', fontWeight: 800, color: '#0A5C36' }}>
                          {tn.votesEstimate}
                        </div>
                      </div>
                    ))}
                  </div>
                </div>
              )}

              {/* 8. ANALISIS & PROYEKSI 2029 */}
              {activeTab === 'analitik' && (
                <div>
                  <div className="mob-frosted-card">
                    <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginBottom: '0.5rem' }}>
                      <div>
                        <div style={{ fontFamily: 'var(--mob-font-display)', fontSize: '0.9rem', fontWeight: 800, color: '#032014' }}>
                          Trajektori Elektoral 2026–2029
                        </div>
                        <div style={{ fontSize: '0.68rem', color: '#64748B' }}>Proyeksi pertumbuhan suara lintas 3 skenario</div>
                      </div>
                      <button
                        type="button"
                        className="mob-detail-pill"
                        onClick={() =>
                          openDetailContainer(
                            'analitik-detail',
                            'Model Proyeksi 2029',
                            'Analisis Prediktif',
                            <div style={{ display: 'flex', flexDirection: 'column', gap: '0.7rem', fontSize: '0.8rem', color: '#334155' }}>
                              <div>Skenario <strong>Optimis (185.000 Suara)</strong> membutuhkan akselerasi 180 NIK/hari mulai Q2 2027 dan penambahan 120 Warung Mitra.</div>
                              <div>Skenario <strong>Target Utama (142.800 Suara)</strong> terjaga pada kecepatan saat ini +142 NIK/hari.</div>
                            </div>
                          )
                        }
                      >
                        <span>Detail Model</span>
                      </button>
                    </div>

                    <ForecastTrajectorySvg activeYear={forecastYear} />

                    <div style={{ display: 'flex', justifyContent: 'center', gap: '6px', marginTop: '0.5rem' }}>
                      {[2026, 2027, 2028, 2029].map((yr) => (
                        <button
                          key={yr}
                          type="button"
                          onClick={() => setForecastYear(yr)}
                          style={{
                            border: 'none',
                            background: forecastYear === yr ? '#042A1B' : '#F1F5F3',
                            color: forecastYear === yr ? '#FDE68A' : '#475569',
                            borderRadius: '9999px',
                            padding: '4px 12px',
                            fontSize: '0.7rem',
                            fontWeight: 800,
                            fontFamily: 'var(--mob-font-mono)',
                            cursor: 'pointer',
                          }}
                        >
                          {yr}
                        </button>
                      ))}
                    </div>
                  </div>

                  {/* Voter Acquisition Funnel Card */}
                  <div className="mob-frosted-card">
                    <div style={{ fontFamily: 'var(--mob-font-display)', fontSize: '0.88rem', fontWeight: 800, color: '#032014', marginBottom: '0.55rem' }}>
                      Corong Konversi DPT → Suara Sah
                    </div>
                    <VoterFunnelSvg />
                  </div>
                </div>
              )}

              {/* 9. KAWAL SUARA TPS & PLANO C1 */}
              {activeTab === 'kawal' && (
                <div>
                  <div className="mob-frosted-dark">
                    <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center' }}>
                      <div>
                        <div style={{ fontSize: '0.67rem', fontWeight: 700, color: '#6EE7B7' }}>Verifikasi Saksi Terpusat</div>
                        <div style={{ fontFamily: 'var(--mob-font-display)', fontSize: '1.25rem', fontWeight: 800 }}>
                          4.280 Saksi · 94.2% C1 Masuk
                        </div>
                      </div>
                      <button
                        type="button"
                        className="mob-gold-dark-pill"
                        onClick={() => openQuickActionSheet('foto', 'Foto C1 Plano')}
                      >
                        <Camera size={12} />
                        <span>Upload C1</span>
                      </button>
                    </div>
                  </div>

                  <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginBottom: '0.4rem', padding: '0 2px' }}>
                    <span style={{ fontSize: '0.66rem', fontWeight: 700, color: '#059669' }}>
                      Geser kartu ke kanan untuk Validasi Sah C1 · Geser kiri untuk Audit
                    </span>
                  </div>
                  <div style={{ display: 'flex', flexDirection: 'column', gap: '0.6rem' }}>
                    {MOBILE_TPS_C1.map((c1) => {
                      const currentStatus = tpsStatuses[c1.id] || c1.status;
                      const isAnom = currentStatus === 'Anomali';
                      return (
                        <div
                          key={c1.id}
                          className="mob-frosted-card"
                          style={{ marginBottom: 0, padding: '0.85rem', touchAction: 'pan-y' }}
                          onPointerDown={(e) => {
                            cardSwipeStartXRef.current = e.clientX;
                          }}
                          onPointerUp={(e) => {
                            if (cardSwipeStartXRef.current === null) return;
                            const dx = e.clientX - cardSwipeStartXRef.current;
                            cardSwipeStartXRef.current = null;
                            if (dx > 48) {
                              setTpsStatuses((prev) => ({ ...prev, [c1.id]: 'Tervalidasi' }));
                              triggerToast(`Swipe Action: ${c1.tpsName} ${c1.kelurahan} Tervalidasi Sah!`);
                            } else if (dx < -48) {
                              setTpsStatuses((prev) => ({ ...prev, [c1.id]: 'Perlu Review' }));
                              triggerToast(`Swipe Action: ${c1.tpsName} dijadwalkan audit ulang saksi.`);
                            }
                          }}
                        >
                          <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginBottom: '0.4rem' }}>
                            <div>
                              <div style={{ fontSize: '0.84rem', fontWeight: 800, color: '#032014' }}>
                                {c1.tpsName} · {c1.kelurahan}
                              </div>
                              <div style={{ fontSize: '0.66rem', color: '#64748B' }}>
                                Saksi: {c1.saksi} · {c1.hash}
                              </div>
                            </div>
                            <span
                              style={{
                                fontSize: '0.63rem',
                                fontWeight: 700,
                                borderRadius: '9999px',
                                padding: '3px 8px',
                                whiteSpace: 'nowrap',
                                background: isAnom ? '#FEE2E2' : currentStatus === 'Perlu Review' ? '#FEF3C7' : '#D1FAE5',
                                color: isAnom ? '#991B1B' : currentStatus === 'Perlu Review' ? '#92400E' : '#065F46',
                              }}
                            >
                              {currentStatus}
                            </span>
                          </div>

                          <div style={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between', gap: '8px', background: '#F8FAF9', borderRadius: '12px', padding: '0.5rem 0.7rem' }}>
                            <div style={{ fontSize: '0.76rem', fontWeight: 800, color: '#0A5C36', fontFamily: 'var(--mob-font-mono)' }}>
                              PKB: {c1.pkbVotes} Suara
                            </div>
                            <div style={{ fontSize: '0.72rem', fontWeight: 700, color: '#64748B', fontFamily: 'var(--mob-font-mono)' }}>
                              {c1.rivalParty}: {c1.rivalTopVotes}
                            </div>
                            <button
                              type="button"
                              className="mob-detail-pill"
                              onClick={() =>
                                openDetailContainer(
                                  `c1-${c1.id}`,
                                  `${c1.tpsName} ${c1.kelurahan}`,
                                  'Audit Plano C1',
                                  <div style={{ display: 'flex', flexDirection: 'column', gap: '0.75rem' }}>
                                    <div style={{ fontSize: '0.8rem', color: '#334155' }}>
                                      Data Plano C1 dikirim oleh <strong>{c1.saksi}</strong> pada {c1.time} dengan jejak integritas <code>{c1.hash}</code>.
                                    </div>
                                    <button
                                      type="button"
                                      onClick={() => {
                                        triggerToast(`${c1.tpsName} ${c1.kelurahan} ditandai tervalidasi aman.`);
                                        handleBack();
                                      }}
                                      style={{ border: 'none', background: '#0A5C36', color: '#FFFFFF', borderRadius: '12px', padding: '0.75rem', fontWeight: 700, cursor: 'pointer' }}
                                    >
                                      Validasi Suara Sah C1
                                    </button>
                                  </div>
                                )
                              }
                            >
                              <span>Detail</span>
                            </button>
                          </div>
                        </div>
                      );
                    })}
                  </div>
                </div>
              )}

              {/* 10. GREEN AI STRATEGIST */}
              {activeTab === 'ai' && (
                <div>
                  <div className="mob-frosted-dark">
                    <div style={{ display: 'flex', alignItems: 'center', gap: '10px', marginBottom: '0.75rem' }}>
                      <div
                        style={{
                          width: '42px',
                          height: '42px',
                          borderRadius: '14px',
                          background: 'linear-gradient(135deg, #F2C96B 0%, #10B981 100%)',
                          display: 'flex',
                          alignItems: 'center',
                          justifyContent: 'center',
                          color: '#032014',
                          boxShadow: '0 0 20px rgba(16, 185, 129, 0.5)',
                          flexShrink: 0,
                        }}
                      >
                        <Sparkles size={20} />
                      </div>
                      <div>
                        <div style={{ fontFamily: 'var(--mob-font-display)', fontSize: '1rem', fontWeight: 800 }}>
                          Green AI Command Strategist
                        </div>
                        <div style={{ fontSize: '0.68rem', color: '#A7F3D0' }}>
                          Pilih skenario intelijen instan di bawah
                        </div>
                      </div>
                    </div>

                    <div style={{ display: 'flex', gap: '6px', overflowX: 'auto', scrollbarWidth: 'none', paddingBottom: '2px' }}>
                      {GREEN_AI_PRESETS.map((preset) => (
                        <button
                          key={preset.id}
                          type="button"
                          onClick={() => setSelectedAiPresetId(preset.id)}
                          style={{
                            flex: '0 0 auto',
                            border: selectedAiPresetId === preset.id ? '1px solid #F2C96B' : '1px solid rgba(255,255,255,0.2)',
                            background: selectedAiPresetId === preset.id ? 'rgba(242, 201, 107, 0.2)' : 'rgba(255,255,255,0.08)',
                            color: selectedAiPresetId === preset.id ? '#FDE68A' : '#FFFFFF',
                            borderRadius: '9999px',
                            padding: '5px 11px',
                            fontSize: '0.7rem',
                            fontWeight: 700,
                            cursor: 'pointer',
                            whiteSpace: 'nowrap',
                          }}
                        >
                          {preset.label}
                        </button>
                      ))}
                    </div>
                  </div>

                  {/* AI Visual Recommendation Card */}
                  <div className="mob-frosted-card">
                    <div style={{ fontSize: '0.68rem', fontWeight: 700, color: '#059669' }}>Rekomendasi Eksekutif</div>
                    <div style={{ fontFamily: 'var(--mob-font-display)', fontSize: '1.05rem', fontWeight: 800, color: '#032014', marginTop: '2px' }}>
                      {activeAiPreset.headline}
                    </div>
                    <div style={{ display: 'inline-block', background: '#ECFDF5', color: '#0A5C36', fontFamily: 'var(--mob-font-mono)', fontSize: '0.82rem', fontWeight: 800, borderRadius: '10px', padding: '4px 10px', margin: '0.5rem 0' }}>
                      {activeAiPreset.metric}
                    </div>
                    <p style={{ margin: '0 0 0.75rem', fontSize: '0.78rem', color: '#475569', lineHeight: 1.5 }}>
                      {activeAiPreset.summary}
                    </p>

                    <div style={{ display: 'flex', flexDirection: 'column', gap: '0.45rem', marginBottom: '0.85rem' }}>
                      {activeAiPreset.actions.map((act) => (
                        <div key={act} style={{ display: 'flex', alignItems: 'center', gap: '7px', background: '#F8FAF9', borderRadius: '12px', padding: '0.5rem 0.7rem', fontSize: '0.75rem', fontWeight: 700, color: '#032014' }}>
                          <CheckCircle2 size={14} color="#10B981" style={{ flexShrink: 0 }} />
                          <span>{act}</span>
                        </div>
                      ))}
                    </div>

                    <button
                      type="button"
                      onClick={() => triggerToast(`Instruksi "${activeAiPreset.label}" didistribusikan ke seluruh Korlap wilayah.`)}
                      style={{
                        width: '100%',
                        border: 'none',
                        background: 'linear-gradient(135deg, #042A1B 0%, #0A5C36 100%)',
                        color: '#FDE68A',
                        borderRadius: '14px',
                        padding: '0.75rem',
                        fontWeight: 800,
                        fontSize: '0.8rem',
                        cursor: 'pointer',
                      }}
                    >
                      Terapkan Instruksi Lapangan
                    </button>
                  </div>
                </div>
              )}
            </main>

            {/* =============================================================== */}
            {/* SLIDE-UP FROSTED MIRROR CONTAINER ("Container Baru")            */}
            {/* =============================================================== */}
            {activeDetail && (
              <>
                <div className="mob-sheet-backdrop" onClick={handleBack} />
                <div className="mob-sheet-container">
                  <div className="mob-sheet-header">
                    <div>
                      <div style={{ fontSize: '0.67rem', fontWeight: 700, color: '#059669' }}>
                        {activeDetail.category}
                      </div>
                      <div style={{ fontFamily: 'var(--mob-font-display)', fontSize: '1rem', fontWeight: 800, color: '#032014' }}>
                        {activeDetail.title}
                      </div>
                    </div>
                    <button
                      type="button"
                      className="mob-sheet-close-btn"
                      onClick={handleBack}
                      aria-label="Tutup detail"
                    >
                      <X size={16} />
                    </button>
                  </div>
                  <div className="mob-sheet-body">{activeDetail.content}</div>
                </div>
              </>
            )}

            {/* =============================================================== */}
            {/* QUICK ACTION MODAL SHEETS (6 Aksi Cepat Korlap)                */}
            {/* =============================================================== */}
            {activeQuickAction && (
              <>
                <div className="mob-sheet-backdrop" onClick={handleBack} />
                <div className="mob-sheet-container">
                  <div className="mob-sheet-header">
                    <div>
                      <div style={{ fontSize: '0.67rem', fontWeight: 700, color: '#059669' }}>
                        Aksi Cepat Lapangan
                      </div>
                      <div style={{ fontFamily: 'var(--mob-font-display)', fontSize: '1rem', fontWeight: 800, color: '#032014' }}>
                        {activeQuickAction === 'nik' && 'Input Akuisisi NIK & KK'}
                        {activeQuickAction === 'kanvas' && 'Checklist Kanvas Lapangan'}
                        {activeQuickAction === 'foto' && 'Kamera Bukti Plano C1'}
                        {activeQuickAction === 'scan' && 'Pemindai KTP Berbasis OCR'}
                        {activeQuickAction === 'voice' && 'Perekam Memo Suara Intelijen'}
                      </div>
                    </div>
                    <button type="button" className="mob-sheet-close-btn" onClick={handleBack}>
                      <X size={16} />
                    </button>
                  </div>

                  <div className="mob-sheet-body">
                    {activeQuickAction === 'nik' && (
                      <form
                        onSubmit={(e) => {
                          e.preventDefault();
                          const masked = nikFormNumber.length >= 10
                            ? `${nikFormNumber.slice(0, 6)}******${nikFormNumber.slice(-4)}`
                            : '367403******0099';
                          const newVoter: MobileVoterRecord = {
                            id: `V-${Date.now()}`,
                            name: nikFormName.trim() || 'Warga Terdata Baru',
                            nikMasked: masked,
                            kelurahan: selectedKelurahan?.name || 'Bojong Nangka',
                            kecamatan: selectedKecamatan?.name || 'Kelapa Dua',
                            kkVoters: 3,
                            channel: nikFormChannel,
                            status: 'Terkunci',
                            time: 'Baru saja',
                            korlap: 'Korlap Lapangan',
                          };
                          setVoters((prev) => [newVoter, ...prev]);
                          setNikFormName('');
                          setNikFormNumber('');
                          triggerToast(`NIK ${newVoter.name} tersimpan ke vault UU PDP.`);
                          handleBack();
                        }}
                        style={{ display: 'flex', flexDirection: 'column', gap: '0.75rem' }}
                      >
                        <div>
                          <label style={{ fontSize: '0.74rem', fontWeight: 700, color: '#475569', display: 'block', marginBottom: '4px' }}>
                            Nama Kepala Keluarga
                          </label>
                          <input
                            type="text"
                            required
                            value={nikFormName}
                            onChange={(e) => setNikFormName(e.target.value)}
                            placeholder="Contoh: H. Ridwan Kamiluddin"
                            style={{ width: '100%', padding: '0.62rem 0.85rem', borderRadius: '12px', border: '1px solid #CBD5E1', background: '#F8FAF9', boxSizing: 'border-box' }}
                          />
                        </div>
                        <div>
                          <label style={{ fontSize: '0.74rem', fontWeight: 700, color: '#475569', display: 'block', marginBottom: '4px' }}>
                            Nomor NIK (16 Digit, Enkripsi UU PDP)
                          </label>
                          <input
                            type="text"
                            maxLength={16}
                            required
                            value={nikFormNumber}
                            onChange={(e) => setNikFormNumber(e.target.value)}
                            placeholder="367403..."
                            style={{ width: '100%', padding: '0.62rem 0.85rem', borderRadius: '12px', border: '1px solid #CBD5E1', background: '#F8FAF9', fontFamily: 'var(--mob-font-mono)', boxSizing: 'border-box' }}
                          />
                        </div>
                        <div>
                          <label style={{ fontSize: '0.74rem', fontWeight: 700, color: '#475569', display: 'block', marginBottom: '4px' }}>
                            Kanal Lapangan
                          </label>
                          <select
                            value={nikFormChannel}
                            onChange={(e) => setNikFormChannel(e.target.value as MobileVoterRecord['channel'])}
                            style={{ width: '100%', padding: '0.62rem 0.85rem', borderRadius: '12px', border: '1px solid #CBD5E1', background: '#F8FAF9', boxSizing: 'border-box' }}
                          >
                            <option value="Posyandu">Posyandu</option>
                            <option value="Warung Mitra">Warung Mitra</option>
                            <option value="Kultural NU">Kultural NU</option>
                            <option value="Canvassing">Canvassing</option>
                          </select>
                        </div>
                        <button
                          type="submit"
                          style={{
                            border: 'none',
                            background: 'linear-gradient(135deg, #042A1B 0%, #0A5C36 100%)',
                            color: '#FFFFFF',
                            borderRadius: '14px',
                            padding: '0.82rem',
                            fontWeight: 800,
                            cursor: 'pointer',
                            marginTop: '0.25rem',
                          }}
                        >
                          Simpan NIK Terenkripsi
                        </button>
                      </form>
                    )}

                    {activeQuickAction === 'kanvas' && (
                      <div style={{ display: 'flex', flexDirection: 'column', gap: '0.65rem' }}>
                        <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', background: '#ECFDF5', padding: '0.65rem 0.85rem', borderRadius: '14px' }}>
                          <span style={{ fontSize: '0.76rem', fontWeight: 700, color: '#047857' }}>Progres Kanvas Harian</span>
                          <span style={{ fontFamily: 'var(--mob-font-mono)', fontWeight: 800, color: '#032014' }}>
                            {Math.round((kanvasChecked.filter(Boolean).length / kanvasChecked.length) * 100)}%
                          </span>
                        </div>
                        {[
                          'Kunjungan 10 KK Balita Posyandu',
                          'Audit stok sembako Warung Mitra',
                          'Validasi pemilih pemula Gen-Z',
                          'Koordinasi Ketua RT & Tokoh Majelis',
                        ].map((task, idx) => (
                          <label
                            key={task}
                            style={{
                              display: 'flex',
                              alignItems: 'center',
                              gap: '10px',
                              background: '#F8FAF9',
                              padding: '0.7rem',
                              borderRadius: '12px',
                              border: '1px solid #E2E8F0',
                              fontSize: '0.8rem',
                              fontWeight: 600,
                              cursor: 'pointer',
                            }}
                          >
                            <input
                              type="checkbox"
                              checked={kanvasChecked[idx]}
                              onChange={() =>
                                setKanvasChecked((prev) => prev.map((v, i) => (i === idx ? !v : v)))
                              }
                              style={{ width: '17px', height: '17px', accentColor: '#0A5C36' }}
                            />
                            <span>{task}</span>
                          </label>
                        ))}
                      </div>
                    )}

                    {activeQuickAction === 'foto' && (
                      <div style={{ textAlign: 'center' }}>
                        <div style={{ height: '170px', background: '#032014', borderRadius: '18px', display: 'flex', flexDirection: 'column', alignItems: 'center', justifyContent: 'center', color: '#FFFFFF', position: 'relative', overflow: 'hidden' }}>
                          <Camera size={34} style={{ color: '#34D399', marginBottom: '6px' }} />
                          <div style={{ fontSize: '0.82rem', fontWeight: 700 }}>Viewfinder Kamera Plano C1</div>
                          <div style={{ fontSize: '0.68rem', color: '#A7F3D0' }}>Stempel GPS &amp; SHA-256 Otomatis</div>
                          <div style={{ position: 'absolute', inset: '14px', border: '1.5px dashed rgba(52,211,153,0.55)', borderRadius: '12px', pointerEvents: 'none' }} />
                        </div>
                        <button
                          type="button"
                          onClick={() => {
                            triggerToast('Foto Plano C1 terverifikasi stempel SHA-256 berhasil diunggah.');
                            handleBack();
                          }}
                          style={{
                            marginTop: '0.85rem',
                            width: '100%',
                            background: '#0A5C36',
                            color: '#FFFFFF',
                            border: 'none',
                            borderRadius: '14px',
                            padding: '0.82rem',
                            fontWeight: 800,
                            cursor: 'pointer',
                          }}
                        >
                          Ambil &amp; Unggah Foto C1
                        </button>
                      </div>
                    )}

                    {activeQuickAction === 'scan' && (
                      <div style={{ textAlign: 'center' }}>
                        <div style={{ height: '170px', background: '#032014', borderRadius: '18px', display: 'flex', flexDirection: 'column', alignItems: 'center', justifyContent: 'center', color: '#FFFFFF', position: 'relative', overflow: 'hidden' }}>
                          <Scan size={38} style={{ color: '#F2C96B', marginBottom: '8px' }} />
                          {isScanning ? (
                            <>
                              <div style={{ fontSize: '0.82rem', fontWeight: 800, color: '#34D399' }}>
                                Memindai Chip &amp; OCR KTP...
                              </div>
                              <div
                                style={{
                                  position: 'absolute',
                                  top: 0,
                                  left: '16px',
                                  right: '16px',
                                  height: '3px',
                                  background: '#10B981',
                                  boxShadow: '0 0 12px #10B981',
                                  animation: 'mobLaserScan 1.1s infinite alternate',
                                }}
                              />
                            </>
                          ) : (
                            <>
                              <div style={{ fontSize: '0.86rem', fontWeight: 800, color: '#FDE68A' }}>
                                NIK Terdeteksi Valid
                              </div>
                              <div style={{ fontSize: '0.9rem', fontFamily: 'var(--mob-font-mono)', marginTop: '4px', color: '#FFFFFF' }}>
                                {scannedNik}
                              </div>
                            </>
                          )}
                        </div>
                        <button
                          type="button"
                          disabled={isScanning}
                          onClick={() => setActiveQuickAction('nik')}
                          style={{
                            marginTop: '0.85rem',
                            width: '100%',
                            background: '#0A5C36',
                            color: '#FFFFFF',
                            border: 'none',
                            borderRadius: '14px',
                            padding: '0.82rem',
                            fontWeight: 800,
                            cursor: 'pointer',
                          }}
                        >
                          Lanjutkan ke Form NIK
                        </button>
                      </div>
                    )}

                    {activeQuickAction === 'voice' && (
                      <div style={{ textAlign: 'center' }}>
                        <div style={{ height: '165px', background: '#F8FAF9', borderRadius: '18px', display: 'flex', flexDirection: 'column', alignItems: 'center', justifyContent: 'center', border: '1px solid #CBD5E1' }}>
                          {isRecordingVoice ? (
                            <div className="mob-wave-bars" style={{ marginBottom: '6px' }}>
                              {[0.1, 0.25, 0.4, 0.15, 0.35, 0.2, 0.45].map((delay, i) => (
                                <span key={i} className="mob-wave-bar" style={{ animationDelay: `${delay}s` }} />
                              ))}
                            </div>
                          ) : (
                            <div style={{ width: '52px', height: '52px', borderRadius: '50%', background: '#E8F5EE', display: 'flex', alignItems: 'center', justifyContent: 'center', marginBottom: '8px' }}>
                              <Mic size={24} style={{ color: '#0A5C36' }} />
                            </div>
                          )}
                          <div style={{ fontSize: '1.2rem', fontWeight: 800, fontFamily: 'var(--mob-font-mono)', color: '#032014' }}>
                            00:{voiceSeconds < 10 ? `0${voiceSeconds}` : voiceSeconds}
                          </div>
                          <div style={{ fontSize: '0.7rem', color: '#64748B' }}>
                            {isRecordingVoice ? 'Merekam laporan suara Korlap...' : 'Tekan tombol untuk mulai rekam'}
                          </div>
                        </div>
                        <div style={{ display: 'flex', gap: '0.5rem', marginTop: '0.85rem' }}>
                          <button
                            type="button"
                            onClick={() => setIsRecordingVoice((v) => !v)}
                            style={{
                              flex: 1,
                              background: isRecordingVoice ? '#032014' : '#0A5C36',
                              color: '#FFFFFF',
                              border: 'none',
                              borderRadius: '14px',
                              padding: '0.78rem',
                              fontWeight: 800,
                              cursor: 'pointer',
                            }}
                          >
                            {isRecordingVoice ? 'Jeda Rekaman' : 'Mulai Rekam'}
                          </button>
                          {voiceSeconds > 0 && (
                            <button
                              type="button"
                              onClick={() => {
                                triggerToast('Memo suara intelijen berhasil diarsipkan.');
                                handleBack();
                              }}
                              style={{
                                background: '#E8F5EE',
                                color: '#0A5C36',
                                border: '1px solid #0A5C36',
                                borderRadius: '14px',
                                padding: '0.78rem 1.1rem',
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
                  </div>
                </div>
              </>
            )}

            {/* =============================================================== */}
            {/* POP-UP COMMAND CENTER (Apple Action Button + Hold-and-Scrub)    */}
            {/* =============================================================== */}
            {isFabOpen && (
              <>
                <div className="mob-popup-backdrop" onClick={toggleFab} />
                <div
                  className="mob-popup-menu"
                  onPointerMove={(e) => {
                    if (!isFabScrubbing) return;
                    const target = document.elementFromPoint(e.clientX, e.clientY)?.closest('[data-quick-action]') as HTMLElement | null;
                    setScrubActionId(target ? target.getAttribute('data-quick-action') : null);
                  }}
                  onPointerUp={() => {
                    if (isFabScrubbing && scrubActionId) {
                      if (scrubActionId === 'simulasi') {
                        setIsFabOpen(false);
                        setIsFabScrubbing(false);
                        setScrubActionId(null);
                        switchModule('suara');
                      } else {
                        openQuickActionSheet(scrubActionId, scrubActionId.toUpperCase());
                      }
                    }
                    setIsFabScrubbing(false);
                    setScrubActionId(null);
                  }}
                >
                  <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginBottom: '8px' }}>
                    <span style={{ fontSize: '0.69rem', fontWeight: 800, color: '#059669' }}>
                      Aksi Cepat · Action Button
                    </span>
                    <button
                      type="button"
                      onClick={executeContextPrimaryAction}
                      style={{
                        border: '1px solid rgba(10, 92, 54, 0.22)',
                        background: '#ECFDF5',
                        color: '#0A5C36',
                        borderRadius: '9999px',
                        padding: '3px 9px',
                        fontSize: '0.62rem',
                        fontWeight: 800,
                        cursor: 'pointer',
                      }}
                    >
                      Aksi Instan Halaman Ini →
                    </button>
                  </div>
                  <div className="mob-popup-grid">
                    {[
                      { id: 'nik', label: 'Input NIK', icon: <FileText size={18} /> },
                      { id: 'kanvas', label: 'Kanvas', icon: <CheckSquare size={18} /> },
                      { id: 'foto', label: 'Foto C1', icon: <Camera size={18} /> },
                      { id: 'scan', label: 'Scan KTP', icon: <Scan size={18} /> },
                      { id: 'voice', label: 'Suara', icon: <Mic size={18} /> },
                      { id: 'simulasi', label: 'Simulasi', icon: <Activity size={18} /> },
                    ].map((tile) => (
                      <button
                        key={tile.id}
                        type="button"
                        data-quick-action={tile.id}
                        className={`mob-popup-tile ${scrubActionId === tile.id ? 'scrub-active' : ''}`}
                        onPointerEnter={() => {
                          if (isFabScrubbing) setScrubActionId(tile.id);
                        }}
                        onClick={() => {
                          if (tile.id === 'simulasi') {
                            switchModule('suara');
                          } else {
                            openQuickActionSheet(tile.id, tile.label);
                          }
                        }}
                      >
                        <div className="mob-popup-tile-icon">{tile.icon}</div>
                        <div className="mob-popup-tile-label">{tile.label}</div>
                      </button>
                    ))}
                  </div>
                </div>
              </>
            )}

            {/* Apple Trackpad Scrub Live Peek Bubble above Bottom Navbar */}
            {peekModuleId && (
              <div className="mob-nav-peek-bubble" role="status">
                <span style={{ color: '#FDE68A', fontWeight: 800, fontSize: '0.72rem' }}>
                  {MODULE_ITEMS.find((m) => m.id === peekModuleId)?.headerTitle}
                </span>
                <span style={{ color: 'rgba(255,255,255,0.35)' }}>|</span>
                <span style={{ color: '#6EE7B7', fontFamily: 'var(--mob-font-mono)', fontSize: '0.68rem', fontWeight: 700 }}>
                  {MODULE_ITEMS.find((m) => m.id === peekModuleId)?.peekStat}
                </span>
              </div>
            )}

            {/* =============================================================== */}
            {/* FLOATING FROSTED MIRROR NAVBAR (Slidable 10-Module Pill + FAB)  */}
            {/* =============================================================== */}
            <nav className="mob-navbar-anchor" aria-label="Navigasi Utama Green OS Mobile">
              <div className="mob-navbar-pill-shell">
                <div
                  className="mob-nav-fade-left"
                  style={{ opacity: canScrollLeft ? 1 : 0 }}
                  aria-hidden="true"
                />
                <div
                  ref={navTrackRef}
                  className={`mob-navbar-track ${isNavDragging ? 'dragging' : ''}`}
                  role="tablist"
                  aria-label="Geser kanan kiri untuk memilih 10 modul Green OS"
                  onScroll={syncNavScrollEdges}
                  onPointerDown={handleNavPointerDown}
                  onPointerMove={(e) => {
                    handleNavPointerMove(e);
                    if (isNavDragging) {
                      const el = document.elementFromPoint(e.clientX, e.clientY)?.closest('[data-nav-mod]') as HTMLElement | null;
                      const mod = el?.getAttribute('data-nav-mod') as MobileModuleId | null;
                      if (mod) setPeekModuleId(mod);
                    }
                  }}
                  onPointerUp={() => {
                    handleNavPointerEnd();
                    setPeekModuleId(null);
                  }}
                  onPointerLeave={() => {
                    handleNavPointerEnd();
                    setPeekModuleId(null);
                  }}
                  onPointerCancel={() => {
                    handleNavPointerEnd();
                    setPeekModuleId(null);
                  }}
                >
                  {MODULE_ITEMS.map((item) => {
                    const isActive = activeTab === item.id;
                    const isMagnified = peekModuleId === item.id;
                    return (
                      <button
                        key={item.id}
                        ref={(el) => {
                          navItemRefs.current[item.id] = el;
                        }}
                        type="button"
                        role="tab"
                        data-nav-mod={item.id}
                        aria-selected={isActive}
                        aria-label={item.headerTitle}
                        className={`mob-nav-item ${isActive ? 'active' : ''} ${isMagnified ? 'dock-magnified' : ''}`}
                        onPointerDown={() => setPeekModuleId(item.id)}
                        onPointerEnter={() => setPeekModuleId(item.id)}
                        onMouseEnter={() => setPeekModuleId(item.id)}
                        onFocus={() => setPeekModuleId(item.id)}
                        onBlur={() => setPeekModuleId((prev) => (prev === item.id ? null : prev))}
                        onPointerLeave={() => setPeekModuleId((prev) => (prev === item.id ? null : prev))}
                        onClick={() => {
                          if (navDragMovedRef.current) {
                            navDragMovedRef.current = false;
                            return;
                          }
                          const now = Date.now();
                          if (isActive && navLastTapRef.current.id === item.id && now - navLastTapRef.current.time < 320) {
                            navLastTapRef.current = { id: '', time: 0 };
                            setSelectedKelurahan(null);
                            setSelectedKecamatan(null);
                            setPeekedKecamatan(null);
                            setCityFilter('ALL');
                            setVoterSearch('');
                            if (screenScrollRef.current) {
                              screenScrollRef.current.scrollTo({ top: 0, behavior: 'smooth' });
                            }
                            window.scrollTo({ top: 0, behavior: 'smooth' });
                            triggerToast(`Reset ${item.headerTitle} ke tampilan awal.`);
                            return;
                          }
                          navLastTapRef.current = { id: item.id, time: now };
                          switchModule(item.id);
                        }}
                      >
                        {item.icon}
                        <span className="mob-nav-label">{item.label}</span>
                      </button>
                    );
                  })}
                </div>
                <div
                  className="mob-nav-fade-right"
                  style={{ opacity: canScrollRight ? 1 : 0 }}
                  aria-hidden="true"
                />
              </div>

              <button
                type="button"
                className={`mob-fab-btn ${isFabOpen ? 'open' : ''}`}
                title="Ketuk: Menu Aksi · Double-Tap: Aksi Instan Halaman · Tahan & Geser: Lepas Cepat"
                onPointerDown={() => {
                  if (fabHoldTimerRef.current) clearTimeout(fabHoldTimerRef.current);
                  fabHoldTimerRef.current = setTimeout(() => {
                    setIsFabScrubbing(true);
                    if (!isFabOpen) {
                      setIsFabOpen(true);
                      pushActivity({ id: 'fab-menu', type: 'fab-menu', title: 'Menu Cepat' });
                    }
                  }, 260);
                }}
                onPointerUp={() => {
                  if (fabHoldTimerRef.current) clearTimeout(fabHoldTimerRef.current);
                }}
                onClick={toggleFab}
                aria-label={isFabOpen ? 'Tutup Aksi Cepat' : 'Buka Aksi Cepat'}
              >
                <div className={`mob-fab-icon ${isFabOpen ? 'rotated' : ''}`}>
                  <Plus size={22} />
                </div>
              </button>
            </nav>
          </div>
        </div>
      </div>
    </div>
  );
};
