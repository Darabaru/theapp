import React, { useState, useEffect, useRef, useCallback } from 'react';
import { createClient } from '@supabase/supabase-js';
import {
  ChevronLeft,
  ChevronRight,
  Monitor,
  LayoutGrid,
  Maximize2,
  Minimize2,
  Users,
  ShieldCheck,
  TrendingUp,
  Store,
  Baby,
  FileText,
  HeartHandshake,
  ArrowRight,
  AlertCircle,
  Building2,
  Activity,
  QrCode,
  Smartphone,
  Eye,
  UtensilsCrossed,
  Wallet,
  MessageSquare,
  KeyRound,
  UserCheck,
  Send,
  X,
  Phone,
  LogOut,
  ZoomIn,
  ZoomOut,
  Clock,
  RotateCcw,
  Sparkles,
  CheckCircle2
} from 'lucide-react';
import './PresentationDeck.css';

const supabaseUrl = import.meta.env.VITE_SUPABASE_URL as string | undefined;
const supabaseKey = import.meta.env.VITE_SUPABASE_PUBLISHABLE_KEY as string | undefined;
const sb = supabaseUrl && supabaseKey ? createClient(supabaseUrl, supabaseKey) : null;

const ADMIN_PASS = 'Jackychan1001';
const STORAGE_KEY = 'darabaru_deck_auth_v2';

interface DeckSession {
  role: 'admin' | 'computer' | 'guest';
  name: string;
  phone: string;
  token: string;
  adminPin?: string;
}

interface CommentItem {
  id: string;
  guest_name: string;
  guest_phone?: string;
  slide_index: number;
  message: string;
  created_at: string;
}

interface GuestItem {
  id: string;
  guest_name: string;
  guest_phone: string;
  first_joined_at: string;
  last_seen_at: string;
}

interface HighlightedComment {
  id: string;
  guest_name: string;
  slide_index: number;
  message: string;
  created_at?: string;
}

interface SlideData {
  eyebrow: string;
  tag?: string;
  title: string;
  headerRight?: React.ReactNode;
  content: React.ReactNode;
}

interface ObsidianNode {
  id: string;
  label: string;
  sub: string;
  cluster: 'core' | 'local' | 'gov' | 'corp' | 'bank';
  x: number;
  y: number;
  r?: number;
}

const OBSIDIAN_NODES: ObsidianNode[] = [
  // Center Core
  { id: 'hub', label: 'DARABARU', sub: 'Ekosistem Cipondoh Indah', cluster: 'core', x: 500, y: 205, r: 30 },

  // Inner Ring: Local Grassroots (Komisi 5% - Cipondoh Indah)
  { id: 'warga', label: 'Warga & KK', sub: 'Belanja & Layanan Harian', cluster: 'local', x: 405, y: 145, r: 20 },
  { id: 'umkm', label: 'Warung & UMKM', sub: 'Komisi 5% · Kasir Gratis', cluster: 'local', x: 595, y: 145, r: 22 },
  { id: 'pasar', label: 'Pasar Tradisional', sub: 'Pasar Sipon · Cipondoh', cluster: 'local', x: 595, y: 265, r: 21 },
  { id: 'kader', label: 'Kader Posyandu', sub: 'Gizi & KMS RW Cipondoh', cluster: 'local', x: 405, y: 265, r: 20 },
  { id: 'kurir', label: 'Kurir Pemuda', sub: 'Logistik Lingkungan', cluster: 'local', x: 500, y: 305, r: 18 },
  { id: 'dewan', label: 'Dewan & Donatur', sub: 'Program Terverifikasi Langsung', cluster: 'local', x: 500, y: 105, r: 18 },

  // Outer Left & Top-Left: Pemerintahan & LPM Cipondoh Indah
  { id: 'dinkes', label: 'Dinas Kesehatan', sub: 'Stunting & KMS Kota Tangerang', cluster: 'gov', x: 185, y: 70 },
  { id: 'disnaker', label: 'Dinas Ketenagakerjaan', sub: 'Penyaluran Kerja Pemuda', cluster: 'gov', x: 95, y: 140 },
  { id: 'dinsos', label: 'Dinas Sosial', sub: 'Validasi Program Sosial', cluster: 'gov', x: 85, y: 225 },
  { id: 'dinkop', label: 'Dinas UMKM & Pasar', sub: 'Pembinaan Pedagang Kota', cluster: 'gov', x: 145, y: 310 },
  { id: 'kecamatan', label: 'Kelurahan & Kecamatan', sub: 'Cipondoh · Kota Tangerang', cluster: 'gov', x: 265, y: 355 },
  { id: 'lpm', label: 'LPM Cipondoh Indah', sub: 'Rumah Pergerakan Warga', cluster: 'gov', x: 265, y: 180, r: 19 },

  // Outer Right & Top-Right: Perusahaan Besar / FMCG / CSR
  { id: 'unilever', label: 'Unilever', sub: 'CSR & Distribusi Warung', cluster: 'corp', x: 815, y: 68 },
  { id: 'mcd', label: "McDonald's", sub: 'CSR Komunitas & Pangan', cluster: 'corp', x: 910, y: 135 },
  { id: 'indofood', label: 'Indofood', sub: 'Rantai Pasok Bahan Pokok', cluster: 'corp', x: 920, y: 215 },
  { id: 'danone', label: 'Danone / Nutrisi', sub: 'CSR Gizi & Posyandu', cluster: 'corp', x: 875, y: 295 },
  { id: 'wings', label: 'Wings & Mayora', sub: 'Grosir Langsung UMKM', cluster: 'corp', x: 745, y: 120 },

  // Outer Bottom-Right & Bottom: Perbankan & Inklusi Keuangan
  { id: 'bri', label: 'Bank BRI', sub: 'KUR Mikro & Agen Lokal', cluster: 'bank', x: 745, y: 345 },
  { id: 'mandiri', label: 'Bank Mandiri', sub: 'QRIS & Kas Mandiri', cluster: 'bank', x: 860, y: 360 },
  { id: 'bca', label: 'BCA & BNI', sub: 'Transaksi Non-Tunai', cluster: 'bank', x: 630, y: 360 },
  { id: 'bpd', label: 'Bank BJB / Daerah', sub: 'Kas Daerah Tangerang', cluster: 'bank', x: 385, y: 360 },
];

const OBSIDIAN_LINKS: Array<[string, string]> = [
  // Core to Local Ring
  ['hub', 'warga'],
  ['hub', 'umkm'],
  ['hub', 'pasar'],
  ['hub', 'kader'],
  ['hub', 'kurir'],
  ['hub', 'dewan'],
  ['warga', 'umkm'],
  ['warga', 'pasar'],
  ['warga', 'kader'],
  ['pasar', 'kurir'],
  ['umkm', 'kurir'],
  ['dewan', 'kader'],
  ['dewan', 'warga'],

  // Government connections
  ['hub', 'lpm'],
  ['lpm', 'kader'],
  ['lpm', 'warga'],
  ['lpm', 'kecamatan'],
  ['kader', 'dinkes'],
  ['hub', 'dinkes'],
  ['kurir', 'disnaker'],
  ['hub', 'disnaker'],
  ['warga', 'dinsos'],
  ['dewan', 'dinsos'],
  ['umkm', 'dinkop'],
  ['pasar', 'dinkop'],
  ['warga', 'kecamatan'],

  // Corporate / FMCG / CSR connections
  ['hub', 'unilever'],
  ['umkm', 'unilever'],
  ['pasar', 'unilever'],
  ['hub', 'mcd'],
  ['warga', 'mcd'],
  ['umkm', 'indofood'],
  ['pasar', 'indofood'],
  ['kader', 'danone'],
  ['hub', 'danone'],
  ['umkm', 'wings'],
  ['hub', 'wings'],

  // Banking connections
  ['umkm', 'bri'],
  ['pasar', 'bri'],
  ['hub', 'bri'],
  ['umkm', 'mandiri'],
  ['hub', 'mandiri'],
  ['umkm', 'bca'],
  ['pasar', 'bca'],
  ['lpm', 'bpd'],
  ['hub', 'bpd'],
];

function generateToken(): string {
  return 'gt_' + Math.random().toString(36).substring(2, 12) + '_' + Date.now().toString(36);
}

function formatTimer(seconds: number): string {
  const mins = Math.floor(seconds / 60);
  const secs = seconds % 60;
  return `${String(mins).padStart(2, '0')}:${String(secs).padStart(2, '0')}`;
}

export function PresentationDeck() {
  // 1. Session & Boarding State
  const [deckSession, setDeckSession] = useState<DeckSession | null>(() => {
    try {
      const saved = localStorage.getItem(STORAGE_KEY);
      if (saved) return JSON.parse(saved) as DeckSession;
    } catch (_) {}
    return null;
  });

  const [boardingMode, setBoardingMode] = useState<'guest' | 'admin' | 'computer'>('guest');
  const [guestName, setGuestName] = useState('');
  const [guestPhone, setGuestPhone] = useState('');
  const [adminPassword, setAdminPassword] = useState('');
  const [boardingError, setBoardingError] = useState('');
  const [boardingBusy, setBoardingBusy] = useState(false);

  // 2. Presentation Live State
  const [isLiveSession, setIsLiveSession] = useState(true);
  const [activeTab, setActiveTab] = useState<'slides' | 'demo'>('slides');
  const [currentSlide, setCurrentSlide] = useState(0);
  const [highlightedComment, setHighlightedComment] = useState<HighlightedComment | null>(null);
  const [isFullscreen, setIsFullscreen] = useState(false);

  // 3. Fixed 1280x720 Auto-Scale + User Zoom & Pan State
  const [baseScale, setBaseScale] = useState(1);
  const [userZoom, setUserZoom] = useState(1);
  const [pan, setPan] = useState<{ x: number; y: number }>({ x: 0, y: 0 });
  const pinchStartDistRef = useRef<number | null>(null);
  const pinchStartZoomRef = useRef<number>(1);
  const dragStartRef = useRef<{ x: number; y: number; panX: number; panY: number } | null>(null);

  // Interactive Slide States (Synced live to guests when Presenter clicks)
  const [s1Mode, setS1Mode] = useState<'conventional' | 'darabaru'>('conventional');
  const [s2Node, setS2Node] = useState<number>(0);
  const [s3ZoomedOut, setS3ZoomedOut] = useState<boolean>(false);
  const [s3Cluster, setS3Cluster] = useState<'all' | 'local' | 'gov' | 'corp' | 'bank'>('all');
  const [s4Scale, setS4Scale] = useState<'kelurahan' | 'kecamatan' | 'kota'>('kelurahan');
  const [s5Mode, setS5Mode] = useState<'baliho' | 'panggung'>('panggung');
  const [s6Role, setS6Role] = useState<number>(0);
  const [s7Scale, setS7Scale] = useState<'desa' | 'kecamatan' | 'bali'>('desa');

  // Obsidian Interactive Draggable & Spring Physics State
  const [obsCoords, setObsCoords] = useState<Record<string, { x: number; y: number }>>(() =>
    Object.fromEntries(OBSIDIAN_NODES.map((n) => [n.id, { x: n.x, y: n.y }]))
  );
  const [activeObsNode, setActiveObsNode] = useState<string | null>(null);
  const obsSvgRef = useRef<SVGSVGElement | null>(null);
  const draggingObsRef = useRef<{
    id: string;
    targetX: number;
    targetY: number;
  } | null>(null);
  const obsVelRef = useRef<Record<string, { vx: number; vy: number }>>(
    Object.fromEntries(OBSIDIAN_NODES.map((n) => [n.id, { vx: 0, vy: 0 }]))
  );

  // 4. Admin Reference Count-Up Timer (starts at 00:00 when admin enters screen)
  const [elapsedSeconds, setElapsedSeconds] = useState(0);

  // 5. Drawer (Comments & Guest Attendance Book)
  const [drawerOpen, setDrawerOpen] = useState(false);
  const [adminDrawerTab, setAdminDrawerTab] = useState<'comments' | 'guests'>('comments');
  const [commentInput, setCommentInput] = useState('');
  const [submittingComment, setSubmittingComment] = useState(false);
  const [commentNotice, setCommentNotice] = useState('');
  const [comments, setComments] = useState<CommentItem[]>([]);
  const [guests, setGuests] = useState<GuestItem[]>([]);

  const containerRef = useRef<HTMLDivElement>(null);
  const channelRef = useRef<any>(null);
  const totalSlides = 9;

  const isAdmin = deckSession?.role === 'admin';
  const isComputer = deckSession?.role === 'computer';
  const canControl = isAdmin || isComputer;

  // Compute exact 1280x720 scale so phone & laptop look 100% identical and dock is never hidden
  const updateViewportScale = useCallback(() => {
    const vw = window.visualViewport ? window.visualViewport.width : window.innerWidth;
    const vh = window.visualViewport ? window.visualViewport.height : window.innerHeight;
    const availW = Math.max(280, vw - 16);
    const availH = Math.max(180, vh - 64); // Reserve 64px at bottom for floating dock
    const scale = Math.min(availW / 1280, availH / 720);
    setBaseScale(scale);
  }, []);

  useEffect(() => {
    updateViewportScale();
    window.addEventListener('resize', updateViewportScale);
    window.visualViewport?.addEventListener('resize', updateViewportScale);
    return () => {
      window.removeEventListener('resize', updateViewportScale);
      window.visualViewport?.removeEventListener('resize', updateViewportScale);
    };
  }, [updateViewportScale]);

  // Reset pan when zoom returns to 1
  useEffect(() => {
    if (userZoom <= 1.01) {
      setPan({ x: 0, y: 0 });
    }
  }, [userZoom, currentSlide, activeTab]);

  // Reference timer (counts up indefinitely from 00:00 as a pacing guide for Admin & Computer)
  useEffect(() => {
    if (!canControl) return;
    setElapsedSeconds(0);
    const timer = setInterval(() => {
      setElapsedSeconds((prev) => prev + 1);
    }, 1000);
    return () => clearInterval(timer);
  }, [canControl]);

  // Save session helper
  const saveDeckSession = (sess: DeckSession | null) => {
    setDeckSession(sess);
    try {
      if (sess) {
        localStorage.setItem(STORAGE_KEY, JSON.stringify(sess));
      } else {
        localStorage.removeItem(STORAGE_KEY);
      }
    } catch (_) {}
  };

  // Apply state payload from DB or Realtime
  const applyRemoteState = useCallback(
    (state: any) => {
      if (!state) return;
      if (typeof state.is_live === 'boolean') {
        setIsLiveSession(state.is_live);
      }
      if (state.active_tab === 'slides' || state.active_tab === 'demo') {
        setActiveTab(state.active_tab);
      }
      if (typeof state.current_slide === 'number') {
        setCurrentSlide(Math.max(0, Math.min(state.current_slide, totalSlides - 1)));
      }
      setHighlightedComment(state.highlighted_comment || null);
    },
    [totalSlides]
  );

  // Handle Guest Boarding -> Immediately saves Name & Phone to Attendance Book in DB
  const handleGuestBoard = async (e: React.FormEvent) => {
    e.preventDefault();
    setBoardingError('');
    const cleanName = guestName.trim();
    const cleanPhone = guestPhone.trim();
    if (cleanName.length < 2) {
      setBoardingError('Mohon masukkan nama lengkap Anda.');
      return;
    }
    if (cleanPhone.length < 7) {
      setBoardingError('Mohon masukkan nomor HP / WhatsApp yang aktif.');
      return;
    }

    let existingToken = generateToken();
    try {
      const prevToken = localStorage.getItem('darabaru_guest_token');
      if (prevToken) existingToken = prevToken;
      else localStorage.setItem('darabaru_guest_token', existingToken);
    } catch (_) {}

    setBoardingBusy(true);
    try {
      if (sb) {
        const { data, error } = await sb.rpc('register_presentation_guest', {
          p_guest_name: cleanName,
          p_guest_phone: cleanPhone,
          p_guest_token: existingToken,
        });
        if (error) throw error;
        if (data?.state) {
          applyRemoteState(data.state);
        }
      }
      saveDeckSession({
        role: 'guest',
        name: cleanName,
        phone: cleanPhone,
        token: existingToken,
      });
      // Notify admin that a new guest joined
      channelRef.current?.send({
        type: 'broadcast',
        event: 'guest_joined',
        payload: { at: Date.now() },
      });
    } catch (err: any) {
      setBoardingError(err?.message || 'Gagal mencatat kehadiran.');
    } finally {
      setBoardingBusy(false);
    }
  };

  // Handle Admin or Computer (Main Frame) Boarding -> Uses password Jackychan1001
  const handleAdminBoard = async (e: React.FormEvent) => {
    e.preventDefault();
    setBoardingError('');
    if (adminPassword !== ADMIN_PASS) {
      setBoardingError('Password tidak sesuai.');
      return;
    }
    const targetRole: 'admin' | 'computer' = boardingMode === 'computer' ? 'computer' : 'admin';
    const targetName = targetRole === 'computer' ? 'Komputer Utama' : 'Pemateri DaraBaru';
    setBoardingBusy(true);
    try {
      if (sb) {
        const { data } = await sb.rpc('start_or_end_presentation_session', {
          p_admin_pin: ADMIN_PASS,
          p_is_live: true,
        });
        if (data) applyRemoteState(data);
      }
      saveDeckSession({
        role: targetRole,
        name: targetName,
        phone: '-',
        token: targetRole,
        adminPin: ADMIN_PASS,
      });
    } catch (_) {
      saveDeckSession({
        role: targetRole,
        name: targetName,
        phone: '-',
        token: targetRole,
        adminPin: ADMIN_PASS,
      });
    } finally {
      setBoardingBusy(false);
    }
  };

  // Handle Logout (If Admin logs out, session ends for all guests!)
  const handleLogout = async () => {
    if (isAdmin && sb) {
      try {
        const { data } = await sb.rpc('start_or_end_presentation_session', {
          p_admin_pin: ADMIN_PASS,
          p_is_live: false,
        });
        channelRef.current?.send({
          type: 'broadcast',
          event: 'slide_sync',
          payload: data || { is_live: false, highlighted_comment: null },
        });
      } catch (_) {}
    }
    saveDeckSession(null);
  };

  // Load presentation state from DB
  const fetchPresentationState = useCallback(async () => {
    if (!sb) return;
    try {
      const { data, error } = await sb.rpc('get_presentation_state');
      if (!error && data) {
        applyRemoteState(data);
      }
    } catch (_) {}
  }, [applyRemoteState]);

  // Load comments & guests (Admin gets full dashboard; Guest gets only their own comments)
  const fetchDashboardData = useCallback(async () => {
    if (!sb || !deckSession) return;
    try {
      if (deckSession.role === 'admin') {
        const { data, error } = await sb.rpc('get_admin_presentation_dashboard', {
          p_admin_pin: ADMIN_PASS,
        });
        if (!error && data) {
          if (Array.isArray(data.comments)) setComments(data.comments as CommentItem[]);
          if (Array.isArray(data.guests)) setGuests(data.guests as GuestItem[]);
          if (data.state) applyRemoteState(data.state);
        }
      } else {
        const { data, error } = await sb.rpc('get_my_presentation_comments', {
          p_guest_token: deckSession.token,
        });
        if (!error && Array.isArray(data)) {
          setComments(data as CommentItem[]);
        }
      }
    } catch (_) {}
  }, [deckSession, applyRemoteState]);

  // Ensure returning guest is registered in attendance book on mount
  useEffect(() => {
    if (!sb || !deckSession || deckSession.role !== 'guest') return;
    void sb.rpc('register_presentation_guest', {
      p_guest_name: deckSession.name,
      p_guest_phone: deckSession.phone,
      p_guest_token: deckSession.token,
    });
  }, [deckSession]);

  // Admin or Computer updates slide/tab/highlight and broadcasts to all viewers
  const updatePresentationState = useCallback(
    async (
      newTab: 'slides' | 'demo',
      newSlide: number,
      newHighlightId: string | null = highlightedComment?.id || null
    ) => {
      setActiveTab(newTab);
      setCurrentSlide(newSlide);
      if (!canControl) return;

      if (sb) {
        try {
          const { data } = await sb.rpc('set_presentation_state', {
            p_admin_pin: ADMIN_PASS,
            p_active_tab: newTab,
            p_current_slide: newSlide,
            p_is_live: true,
            p_highlighted_comment_id: newHighlightId,
          });
          if (data) {
            applyRemoteState(data);
            channelRef.current?.send({
              type: 'broadcast',
              event: 'slide_sync',
              payload: data,
            });
          }
        } catch (_) {}
      }
    },
    [canControl, highlightedComment, applyRemoteState]
  );

  // Admin toggles highlighting a question on screen
  const handleToggleHighlight = async (comment: CommentItem | null) => {
    if (!canControl) return;
    const nextId = comment && highlightedComment?.id !== comment.id ? comment.id : null;
    await updatePresentationState(activeTab, currentSlide, nextId);
  };

  // Realtime channel subscription & periodic sync
  useEffect(() => {
    if (!deckSession) return;

    void fetchPresentationState();
    void fetchDashboardData();

    if (sb) {
      const channel = sb.channel('darabaru-live-deck', {
        config: { broadcast: { self: false } },
      });

      channel
        .on('broadcast', { event: 'slide_sync' }, (msg) => {
          if (msg?.payload) {
            applyRemoteState(msg.payload);
          }
        })
        .on('broadcast', { event: 'slide_interact' }, (msg) => {
          if (msg?.payload) {
            const p = msg.payload;
            if (p.s1Mode) setS1Mode(p.s1Mode);
            if (typeof p.s2Node === 'number') setS2Node(p.s2Node);
            if (typeof p.s3ZoomedOut === 'boolean') setS3ZoomedOut(p.s3ZoomedOut);
            if (p.s3Cluster) setS3Cluster(p.s3Cluster);
            if (p.s4Scale) setS4Scale(p.s4Scale);
            if (p.s5Mode) setS5Mode(p.s5Mode);
            if (typeof p.s6Role === 'number') setS6Role(p.s6Role);
            if (p.s7Scale) setS7Scale(p.s7Scale);
            if (p.obsCoords) setObsCoords(p.obsCoords);
            if (p.activeObsNode !== undefined) setActiveObsNode(p.activeObsNode);
          }
        })
        .on('broadcast', { event: 'new_comment' }, () => {
          if (deckSession.role === 'admin') {
            void fetchDashboardData();
          }
        })
        .on('broadcast', { event: 'guest_joined' }, () => {
          if (deckSession.role === 'admin') {
            void fetchDashboardData();
          }
        })
        .subscribe();

      channelRef.current = channel;
    }

    const interval = setInterval(() => {
      if (deckSession.role === 'guest' || deckSession.role === 'computer') {
        void fetchPresentationState();
      } else if (deckSession.role === 'admin') {
        void fetchDashboardData();
      }
    }, 3000);

    return () => {
      clearInterval(interval);
      if (sb && channelRef.current) {
        void sb.removeChannel(channelRef.current);
      }
    };
  }, [deckSession, fetchPresentationState, fetchDashboardData, applyRemoteState]);

  // Keyboard navigation (FOR ADMIN AND COMPUTER)
  useEffect(() => {
    const handleKeyDown = (e: KeyboardEvent) => {
      const tag = (e.target as HTMLElement)?.tagName;
      if (tag === 'INPUT' || tag === 'TEXTAREA') return;

      if (canControl && activeTab === 'slides' && !drawerOpen) {
        if (e.key === 'ArrowRight' || e.key === ' ' || e.key === 'PageDown') {
          e.preventDefault();
          const next = Math.min(currentSlide + 1, totalSlides - 1);
          void updatePresentationState('slides', next, null);
        } else if (e.key === 'ArrowLeft' || e.key === 'PageUp') {
          e.preventDefault();
          const prev = Math.max(currentSlide - 1, 0);
          void updatePresentationState('slides', prev, null);
        }
      }
      if (e.key === 'f' || e.key === 'F') {
        void toggleFullscreen();
      }
    };

    window.addEventListener('keydown', handleKeyDown);
    return () => window.removeEventListener('keydown', handleKeyDown);
  }, [canControl, activeTab, currentSlide, totalSlides, drawerOpen, updatePresentationState]);

  // Fullscreen toggle handler
  const toggleFullscreen = async () => {
    try {
      if (!document.fullscreenElement) {
        if (containerRef.current?.requestFullscreen) {
          await containerRef.current.requestFullscreen();
        }
        setIsFullscreen(true);
        if (screen.orientation && 'lock' in screen.orientation) {
          await (screen.orientation as any).lock('landscape').catch(() => {});
        }
      } else {
        if (document.exitFullscreen) {
          await document.exitFullscreen();
        }
        setIsFullscreen(false);
        if (screen.orientation && 'unlock' in screen.orientation) {
          (screen.orientation as any).unlock?.();
        }
      }
    } catch (_) {}
  };

  useEffect(() => {
    const handleFsChange = () => {
      setIsFullscreen(!!document.fullscreenElement);
      setTimeout(updateViewportScale, 100);
    };
    document.addEventListener('fullscreenchange', handleFsChange);
    return () => document.removeEventListener('fullscreenchange', handleFsChange);
  }, [updateViewportScale]);

  // Touch Pinch-to-Zoom & Drag/Pan handlers on Stage
  const handleTouchStart = (e: React.TouchEvent) => {
    if (e.touches.length === 2) {
      const dx = e.touches[0].clientX - e.touches[1].clientX;
      const dy = e.touches[0].clientY - e.touches[1].clientY;
      pinchStartDistRef.current = Math.hypot(dx, dy);
      pinchStartZoomRef.current = userZoom;
    } else if (e.touches.length === 1 && userZoom > 1.02) {
      dragStartRef.current = {
        x: e.touches[0].clientX,
        y: e.touches[0].clientY,
        panX: pan.x,
        panY: pan.y,
      };
    }
  };

  const handleTouchMove = (e: React.TouchEvent) => {
    if (e.touches.length === 2 && pinchStartDistRef.current) {
      const dx = e.touches[0].clientX - e.touches[1].clientX;
      const dy = e.touches[0].clientY - e.touches[1].clientY;
      const dist = Math.hypot(dx, dy);
      const ratio = dist / pinchStartDistRef.current;
      const nextZoom = Math.max(1, Math.min(2.5, pinchStartZoomRef.current * ratio));
      setUserZoom(nextZoom);
    } else if (e.touches.length === 1 && dragStartRef.current && userZoom > 1.02) {
      const dx = e.touches[0].clientX - dragStartRef.current.x;
      const dy = e.touches[0].clientY - dragStartRef.current.y;
      setPan({
        x: Math.max(-420, Math.min(420, dragStartRef.current.panX + dx)),
        y: Math.max(-260, Math.min(260, dragStartRef.current.panY + dy)),
      });
    }
  };

  const handleTouchEnd = () => {
    pinchStartDistRef.current = null;
    dragStartRef.current = null;
  };

  // Mouse drag when zoomed in on laptop/desktop
  const handleMouseDown = (e: React.MouseEvent) => {
    if (userZoom <= 1.02) return;
    dragStartRef.current = {
      x: e.clientX,
      y: e.clientY,
      panX: pan.x,
      panY: pan.y,
    };
  };

  const handleMouseMove = (e: React.MouseEvent) => {
    if (!dragStartRef.current || userZoom <= 1.02) return;
    const dx = e.clientX - dragStartRef.current.x;
    const dy = e.clientY - dragStartRef.current.y;
    setPan({
      x: Math.max(-420, Math.min(420, dragStartRef.current.panX + dx)),
      y: Math.max(-260, Math.min(260, dragStartRef.current.panY + dy)),
    });
  };

  const handleMouseUp = () => {
    dragStartRef.current = null;
  };

  // Submit Guest Comment
  const handleSendComment = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!deckSession || !commentInput.trim() || submittingComment) return;

    setSubmittingComment(true);
    setCommentNotice('');
    try {
      if (sb) {
        const { error } = await sb.rpc('submit_presentation_comment', {
          p_guest_name: deckSession.name,
          p_guest_phone: deckSession.phone,
          p_guest_token: deckSession.token,
          p_slide_index: currentSlide + 1,
          p_message: commentInput.trim(),
        });
        if (error) throw error;

        channelRef.current?.send({
          type: 'broadcast',
          event: 'new_comment',
          payload: { at: Date.now() },
        });

        setCommentInput('');
        setCommentNotice('Pertanyaan Anda berhasil disimpan dan dikirim ke Pemateri.');
        await fetchDashboardData();
      }
    } catch (err: any) {
      setCommentNotice(err?.message || 'Gagal mengirim komentar.');
    } finally {
      setSubmittingComment(false);
    }
  };

  // Helper to broadcast interactive slide actions from Presenter or Computer to all viewers
  const syncSlideInteract = (patch: Record<string, any>) => {
    if (canControl && channelRef.current) {
      channelRef.current.send({
        type: 'broadcast',
        event: 'slide_interact',
        payload: patch,
      });
    }
  };

  // Obsidian Elastic Spring Physics Loop (60fps when dragging or settling on Slide 5 / index 4)
  useEffect(() => {
    if (activeTab !== 'slides' || currentSlide !== 4) return;
    let rafId = 0;

    const stepPhysics = () => {
      const drag = draggingObsRef.current;
      setObsCoords((prev) => {
        const next: Record<string, { x: number; y: number }> = { ...prev };
        let changed = false;

        // 1. If a node is actively dragged, snap it to target and pull connected neighbors elastically
        if (drag) {
          const cur = prev[drag.id];
          if (cur) {
            const dx = drag.targetX - cur.x;
            const dy = drag.targetY - cur.y;
            next[drag.id] = { x: drag.targetX, y: drag.targetY };
            obsVelRef.current[drag.id] = { vx: 0, vy: 0 };
            if (Math.abs(dx) > 0.1 || Math.abs(dy) > 0.1) changed = true;

            // Elastic pull on connected neighbors
            for (const [a, b] of OBSIDIAN_LINKS) {
              const neighborId = a === drag.id ? b : b === drag.id ? a : null;
              if (neighborId && obsVelRef.current[neighborId]) {
                obsVelRef.current[neighborId].vx += dx * 0.12;
                obsVelRef.current[neighborId].vy += dy * 0.12;
              }
            }
          }
        }

        // 2. Spring back toward home coordinates with damping for all non-dragged nodes
        for (const baseNode of OBSIDIAN_NODES) {
          if (drag && drag.id === baseNode.id) continue;
          const pos = next[baseNode.id] || { x: baseNode.x, y: baseNode.y };
          const vel = obsVelRef.current[baseNode.id] || { vx: 0, vy: 0 };

          // Spring force back toward home position
          const fx = (baseNode.x - pos.x) * 0.08;
          const fy = (baseNode.y - pos.y) * 0.08;

          const nvx = (vel.vx + fx) * 0.82;
          const nvy = (vel.vy + fy) * 0.82;
          obsVelRef.current[baseNode.id] = { vx: nvx, vy: nvy };

          if (Math.abs(nvx) > 0.05 || Math.abs(nvy) > 0.05 || Math.hypot(baseNode.x - pos.x, baseNode.y - pos.y) > 0.25) {
            next[baseNode.id] = {
              x: Math.max(45, Math.min(955, pos.x + nvx)),
              y: Math.max(38, Math.min(372, pos.y + nvy)),
            };
            changed = true;
          } else if (pos.x !== baseNode.x || pos.y !== baseNode.y) {
            next[baseNode.id] = { x: baseNode.x, y: baseNode.y };
            changed = true;
          }
        }

        return changed ? next : prev;
      });

      rafId = requestAnimationFrame(stepPhysics);
    };

    rafId = requestAnimationFrame(stepPhysics);
    return () => cancelAnimationFrame(rafId);
  }, [activeTab, currentSlide]);

  // Convert pointer event into SVG 1000x430 space
  const pointerToObsSvg = (e: React.PointerEvent): { x: number; y: number } | null => {
    const svg = obsSvgRef.current;
    if (!svg) return null;
    const rect = svg.getBoundingClientRect();
    if (!rect.width || !rect.height) return null;
    const x = ((e.clientX - rect.left) / rect.width) * 1000;
    const y = ((e.clientY - rect.top) / rect.height) * 430;
    return {
      x: Math.max(45, Math.min(955, x)),
      y: Math.max(38, Math.min(372, y)),
    };
  };

  const handleObsNodePointerDown = (nodeId: string, e: React.PointerEvent) => {
    e.stopPropagation();
    (e.currentTarget as Element).setPointerCapture?.(e.pointerId);
    const pt = pointerToObsSvg(e);
    const cur = obsCoords[nodeId] || { x: 500, y: 215 };
    draggingObsRef.current = {
      id: nodeId,
      targetX: pt ? pt.x : cur.x,
      targetY: pt ? pt.y : cur.y,
    };
    setActiveObsNode(nodeId);
    syncSlideInteract({ activeObsNode: nodeId });
  };

  const handleObsSvgPointerMove = (e: React.PointerEvent) => {
    if (!draggingObsRef.current) return;
    e.stopPropagation();
    const pt = pointerToObsSvg(e);
    if (!pt) return;
    draggingObsRef.current.targetX = pt.x;
    draggingObsRef.current.targetY = pt.y;
  };

  const handleObsSvgPointerUp = () => {
    if (!draggingObsRef.current) return;
    draggingObsRef.current = null;
    setActiveObsNode(null);
    syncSlideInteract({ activeObsNode: null });
  };

  const kaderNodes = [
    {
      label: 'Grafik KMS Presisi',
      metric: 'BB · TB · Lingkar Kepala',
      badge: 'Real-Time ke HP Ibu',
      icon: <Activity size={20} />,
    },
    {
      label: 'Audit Isi Piring',
      metric: 'Menu · Dapur · Juru Masak',
      badge: 'Proses Masak Terverifikasi',
      icon: <UtensilsCrossed size={20} />,
    },
    {
      label: 'Sarana & PMT Gizi',
      metric: 'Antropometri & Nutrisi Balita',
      badge: 'Standar Pelayanan Dinkes',
      icon: <HeartHandshake size={20} />,
    },
    {
      label: 'Validasi LPM',
      metric: 'Pemberdayaan Lingkungan',
      badge: 'Data Tunggal Wilayah',
      icon: <Users size={20} />,
    },
    {
      label: 'Surat Birokrasi',
      metric: 'Kelurahan & Kecamatan',
      badge: '0% Calo · Jalur Cepat',
      icon: <FileText size={20} />,
    },
  ];

  const youthRoles = [
    {
      title: 'Wasit & Auditor Data',
      stat: '100% Netral',
      sub: 'Menjaga pedagang untung, warga terlindungi, data pemerintah akurat',
      icon: <ShieldCheck size={24} />,
    },
    {
      title: 'Kurir Pasar & Kuliner',
      stat: 'Penghasilan Harian',
      sub: 'Logistik lingkungan dari pasar tradisional ke pintu rumah tetangga',
      icon: <Store size={24} />,
    },
    {
      title: 'Kreator & Pelestari Spot',
      stat: 'Media Lokal',
      sub: 'Mengangkat cerita UMKM dan melestarikan spot budaya kelurahan',
      icon: <Sparkles size={24} />,
    },
  ];

  const slides: SlideData[] = [
    // SLIDE 0: ICONIC LOGO COVER (APPLE KEYNOTE OPENING)
    {
      eyebrow: '',
      title: '',
      content: (
        <div className="kn-logo-cover">
          <div className="kn-logo-halo-wrap">
            <div className="kn-logo-halo-ring" />
            <div className="kn-logo-halo-ring outer" />
            <img
              src="/assets/darabaru-logo-mark.png"
              alt="DaraBaru"
              className="kn-logo-mark-img"
            />
          </div>
          <span className="kn-logo-wordmark">DARABARU</span>
        </div>
      ),
    },

    // SLIDE 1: PEMBUKAAN & PENGHORMATAN LPM KOTA TANGERANG - CIPONDOH - LPM BALI
    {
      eyebrow: 'SALAM HORMAT & KOLABORASI NUSANTARA',
      tag: 'Pembukaan',
      title: 'Keluarga Besar Lembaga Pemberdayaan Masyarakat',
      headerRight: (
        <div className="kn-header-lpm-badge">
          <img
            src="/assets/logo-lpm.png"
            alt="Logo Lembaga Pemberdayaan Masyarakat"
            className="kn-header-lpm-img"
          />
          <div className="kn-header-lpm-labels">
            <strong className="kn-header-lpm-title">LEMBAGA PEMBERDAYAAN MASYARAKAT</strong>
            <span className="kn-header-lpm-sub">DPD LPM Kota Tangerang</span>
          </div>
        </div>
      ),
      content: (
        <div className="kn-honor-stage">
          <div className="kn-honor-top-grid">
            <div className="kn-honor-card vip">
              <span className="kn-honor-role">PEMBINA LPM · WALI KOTA TANGERANG</span>
              <strong className="kn-honor-name">Bpk. Drs. H. Sachrudin</strong>
              <span className="kn-honor-loc">Pemerintah Kota Tangerang</span>
            </div>

            <div className="kn-honor-card vip">
              <span className="kn-honor-role">PEMBINA LPM · WAKIL WALI KOTA TANGERANG</span>
              <strong className="kn-honor-name">Bpk. H. Maryono Hasan, A.P., M.Si.</strong>
              <span className="kn-honor-loc">Pemerintah Kota Tangerang</span>
            </div>
          </div>

          <div className="kn-honor-mid-grid three-cols">
            <div className="kn-honor-panel">
              <div className="kn-honor-panel-badge">DPD LPM KOTA TANGERANG</div>
              <div className="kn-honor-person">
                <span className="kn-honor-subrole">Ketua DPD LPM Kota Tangerang</span>
                <strong className="kn-honor-person-name">Bpk. H. Hasanudin Bije</strong>
              </div>
              <div className="kn-honor-person">
                <span className="kn-honor-subrole">Sekjen DPD LPM Kota Tangerang</span>
                <strong className="kn-honor-person-name">Bpk. Arief</strong>
              </div>
            </div>

            <div className="kn-honor-panel">
              <div className="kn-honor-panel-badge">DPC LPM KECAMATAN CIPONDOH</div>
              <div className="kn-honor-person">
                <span className="kn-honor-subrole">Ketua DPC LPM Kec. Cipondoh</span>
                <strong className="kn-honor-person-name">Bpk. H. Muhammad Rojak</strong>
              </div>
              <div className="kn-honor-person">
                <span className="kn-honor-subrole">Sekjen DPC LPM Kec. Cipondoh</span>
                <strong className="kn-honor-person-name">Bpk. Arsyad</strong>
              </div>
            </div>

            <div className="kn-honor-panel highlight">
              <div className="kn-honor-panel-badge">KELURAHAN CIPONDOH INDAH</div>
              <div className="kn-honor-person">
                <span className="kn-honor-subrole">Lurah Cipondoh Indah</span>
                <strong className="kn-honor-person-name">Bpk. H. Husein</strong>
              </div>
              <div className="kn-honor-person">
                <span className="kn-honor-subrole">Ketua LPM Cipondoh Indah</span>
                <strong className="kn-honor-person-name">Bpk. Cucun Feryanto</strong>
              </div>
              <div className="kn-honor-team-tag">
                Serta Rekan-rekan LPM Cipondoh Indah
              </div>
            </div>
          </div>

          <div className="kn-honor-guest-banner">
            <span className="kn-guest-kicker">TAMU KEHORMATAN YANG TERKASIH</span>
            <strong className="kn-guest-title">Keluarga Besar LPM Provinsi Bali</strong>
            <span className="kn-guest-sub">Selamat Datang di Rumah Pergerakan DaraBaru · Kota Tangerang</span>
          </div>
        </div>
      ),
    },

    // SLIDE 2: PERKENALAN PEMATERI (RUSSELL - SEKRETARIS LPM CIPONDOH INDAH)
    {
      eyebrow: 'PERKENALAN PEMATERI',
      tag: 'Pengantar',
      title: 'Halo, saya Russell.',
      headerRight: (
        <div className="kn-header-lpm-badge">
          <img
            src="/assets/logo-lpm.png"
            alt="Logo Lembaga Pemberdayaan Masyarakat"
            className="kn-header-lpm-img"
          />
          <div className="kn-header-lpm-labels">
            <strong className="kn-header-lpm-title">LEMBAGA PEMBERDAYAAN MASYARAKAT</strong>
            <span className="kn-header-lpm-sub">Kelurahan Cipondoh Indah</span>
          </div>
        </div>
      ),
      content: (
        <div className="kn-intro-stage">
          <div className="kn-intro-hero-card">
            <div className="kn-intro-avatar-wrap">
              <div className="kn-intro-avatar-ring" />
              <div className="kn-intro-avatar-box">
                <span className="kn-intro-initial">R</span>
              </div>
            </div>

            <div className="kn-intro-content">
              <span className="kn-intro-kicker">SEKRETARIS LPM KELURAHAN CIPONDOH INDAH</span>
              <h2 className="kn-intro-name">Russell</h2>
              <p className="kn-intro-quote">
                &ldquo;Halo, saya Russell, Sekretaris LPM Kelurahan Cipondoh Indah.&rdquo;
              </p>
              <p className="kn-intro-sub">
                Bersama pengurus LPM, para kader posyandu, dan pedagang warung, kami menginisiasi DaraBaru sebagai jembatan kemandirian ekonomi warga dan akuntabilitas kepemimpinan di tingkat kelurahan.
              </p>

              <div className="kn-intro-pills">
                <div className="kn-intro-pill">
                  <span className="kn-intro-pill-dot green" />
                  <span>Sekretaris LPM Cipondoh Indah</span>
                </div>
                <div className="kn-intro-pill">
                  <span className="kn-intro-pill-dot blue" />
                  <span>Kecamatan Cipondoh · Kota Tangerang</span>
                </div>
                <div className="kn-intro-pill">
                  <span className="kn-intro-pill-dot cyan" />
                  <span>Penggerak Digitalisasi Warga</span>
                </div>
              </div>
            </div>
          </div>
        </div>
      ),
    },

    // SLIDE 2: APPLE KEYNOTE INTERACTIVE SWITCH (CONVENTIONAL VS DARABARU FLYWHEEL)
    {
      eyebrow: '01 · TITIK BERANGKAT',
      tag: 'Paradigma Baru',
      title: 'Bansos Musiman vs Ekosistem Harian',
      content: (
        <div className="kn-stage">
          <div className="kn-segmented">
            <button
              type="button"
              className={`kn-seg-btn ${s1Mode === 'conventional' ? 'active danger' : ''}`}
              onClick={() => {
                setS1Mode('conventional');
                syncSlideInteract({ s1Mode: 'conventional' });
              }}
            >
              <span>Pola Konvensional (Mati Suri)</span>
            </button>
            <button
              type="button"
              className={`kn-seg-btn ${s1Mode === 'darabaru' ? 'active primary' : ''}`}
              onClick={() => {
                setS1Mode('darabaru');
                syncSlideInteract({ s1Mode: 'darabaru' });
              }}
            >
              <span>Ekosistem DaraBaru (Aktif 365 Hari)</span>
            </button>
          </div>

          {s1Mode === 'conventional' ? (
            <div className="kn-flow-broken" key="conv">
              <div className="kn-flow-step">
                <div className="kn-step-circle muted">01</div>
                <strong>Bansos Turun</strong>
                <span>Data Ganda & Manual</span>
              </div>
              <div className="kn-flow-line broken" />
              <div className="kn-flow-step">
                <div className="kn-step-circle muted">02</div>
                <strong>Unduh Sesaat</strong>
                <span>Hanya Saat Pembagian</span>
              </div>
              <div className="kn-flow-line broken" />
              <div className="kn-flow-step danger">
                <div className="kn-step-circle danger">✕</div>
                <strong>Aplikasi Dihapus</strong>
                <span>Data Basi & Mati Suri</span>
              </div>
            </div>
          ) : (
            <div className="kn-flywheel-wrap" key="dara">
              <svg className="kn-flywheel-svg" viewBox="0 0 700 320">
                <defs>
                  <linearGradient id="fwGrad" x1="0%" y1="0%" x2="100%" y2="0%">
                    <stop offset="0%" stopColor="#0284c7" />
                    <stop offset="50%" stopColor="#10b981" />
                    <stop offset="100%" stopColor="#0284c7" />
                  </linearGradient>
                </defs>
                {/* Animated Orbital Track */}
                <ellipse
                  cx="350"
                  cy="160"
                  rx="240"
                  ry="110"
                  fill="none"
                  stroke="#e2e8f0"
                  strokeWidth="3"
                />
                <ellipse
                  cx="350"
                  cy="160"
                  rx="240"
                  ry="110"
                  fill="none"
                  stroke="url(#fwGrad)"
                  strokeWidth="4"
                  strokeDasharray="18 12"
                  className="kn-svg-orbit-anim"
                />
              </svg>

              <div className="kn-fw-center">
                <span className="kn-fw-kicker">URAT NADI WARGA</span>
                <strong>365 Hari</strong>
                <span>Data Selalu Hidup</span>
              </div>

              <div className="kn-fw-node top">
                <Baby size={18} color="#0284c7" />
                <strong>Posyandu & Gizi</strong>
              </div>
              <div className="kn-fw-node right">
                <Store size={18} color="#10b981" />
                <strong>Pasar & Kuliner 5%</strong>
              </div>
              <div className="kn-fw-node bottom">
                <FileText size={18} color="#0284c7" />
                <strong>Surat & Layanan RT</strong>
              </div>
              <div className="kn-fw-node left">
                <ShieldCheck size={18} color="#10b981" />
                <strong>Bantuan Tepat Sasaran</strong>
              </div>
            </div>
          )}
        </div>
      ),
    },

    // SLIDE 2: RADIAL PULSE X-RAY OF KADER POSYANDU
    {
      eyebrow: '02 · SENTUHAN HATI',
      tag: 'Ujung Tombak',
      title: 'Memuliakan Kader Posyandu',
      content: (
        <div className="kn-stage">
          <div className="kn-kader-radial">
            <div className="kn-kader-orbit-ring" />
            <div className="kn-kader-orbit-ring outer" />

            {/* Center Hub */}
            <div className="kn-kader-hub">
              <div className="kn-kader-hub-icon">
                <Baby size={32} color="#ffffff" />
              </div>
              <strong>Kader & Balita</strong>
              <span>Beban Terberat · Data Tervalid</span>
            </div>

            {/* 5 Interactive Satellite Nodes */}
            {kaderNodes.map((node, idx) => {
              const angles = [-90, -18, 54, 126, 198];
              const rad = (angles[idx] * Math.PI) / 180;
              const rx = 255;
              const ry = 138;
              const x = Math.cos(rad) * rx;
              const y = Math.sin(rad) * ry;
              const active = s2Node === idx;
              return (
                <button
                  key={node.label}
                  type="button"
                  className={`kn-kader-sat ${active ? 'active' : ''}`}
                  style={{ transform: `translate(calc(-50% + ${x}px), calc(-50% + ${y}px))` }}
                  onClick={() => {
                    setS2Node(idx);
                    syncSlideInteract({ s2Node: idx });
                  }}
                >
                  <div className="kn-sat-icon">{node.icon}</div>
                  <div className="kn-sat-text">
                    <strong>{node.label}</strong>
                    <span>{node.metric}</span>
                    {active && <em className="kn-sat-badge">{node.badge}</em>}
                  </div>
                </button>
              );
            })}
          </div>
        </div>
      ),
    },

    // SLIDE 3: OBSIDIAN FORCE GRAPH (ZOOM IN 5% LOCAL -> ZOOM OUT 23-NODE GALAXY)
    {
      eyebrow: '03 · SENTUHAN LOGIKA & EKOSISTEM',
      tag: 'Obsidian Network View',
      title: s3ZoomedOut
        ? 'Ekosistem Luas: Dinas, Korporasi CSR, & Perbankan'
        : 'Potong Komisi 25% Jadi 5%',
      content: (
        <div className="kn-obsidian-shell">
          {/* Top Control Bar inside Obsidian Canvas */}
          <div className="kn-obs-toolbar">
            <div className="kn-obs-zoom-group">
              <button
                type="button"
                className={`kn-obs-btn ${!s3ZoomedOut ? 'active' : ''}`}
                onClick={() => {
                  setS3ZoomedOut(false);
                  setS3Cluster('all');
                  syncSlideInteract({ s3ZoomedOut: false, s3Cluster: 'all' });
                }}
              >
                <ZoomIn size={14} />
                <span>Zoom In: Inti UMKM 5%</span>
              </button>
              <button
                type="button"
                className={`kn-obs-btn highlight ${s3ZoomedOut ? 'active' : ''}`}
                onClick={() => {
                  setS3ZoomedOut(true);
                  syncSlideInteract({ s3ZoomedOut: true });
                }}
              >
                <ZoomOut size={14} />
                <span>Zoom Out: Seluruh Ekosistem (20+ Pihak)</span>
              </button>
            </div>

            {s3ZoomedOut && (
              <div className="kn-obs-filters">
                {[
                  { id: 'all', label: 'Semua', color: '#38bdf8' },
                  { id: 'gov', label: 'Pemerintah & Dinas', color: '#60a5fa' },
                  { id: 'corp', label: 'Korporasi & FMCG', color: '#f59e0b' },
                  { id: 'bank', label: 'Perbankan', color: '#a78bfa' },
                  { id: 'local', label: 'Akar Rumput', color: '#34d399' },
                ].map((f) => (
                  <button
                    key={f.id}
                    type="button"
                    className={`kn-obs-chip ${s3Cluster === f.id ? 'active' : ''}`}
                    onClick={() => {
                      setS3Cluster(f.id as any);
                      syncSlideInteract({ s3Cluster: f.id });
                    }}
                  >
                    <span className="kn-chip-dot" style={{ background: f.color }} />
                    <span>{f.label}</span>
                  </button>
                ))}
              </div>
            )}
          </div>

          {/* SVG Constellation Graph (Interactive Draggable Physics Nodes) */}
          <div className="kn-obs-viewport">
            <svg
              ref={obsSvgRef}
              viewBox="0 0 1000 430"
              className={`kn-obs-svg ${s3ZoomedOut ? 'zoomed-out' : 'zoomed-in'}`}
              onPointerMove={handleObsSvgPointerMove}
              onPointerUp={handleObsSvgPointerUp}
              onPointerCancel={handleObsSvgPointerUp}
              onPointerLeave={handleObsSvgPointerUp}
            >
              <defs>
                <radialGradient id="coreGlow" cx="50%" cy="50%" r="50%">
                  <stop offset="0%" stopColor="rgba(56, 189, 248, 0.32)" />
                  <stop offset="100%" stopColor="rgba(56, 189, 248, 0)" />
                </radialGradient>
              </defs>

              {/* Ambient Glow behind Hub */}
              <circle
                cx={obsCoords.hub?.x ?? 500}
                cy={obsCoords.hub?.y ?? 205}
                r="165"
                fill="url(#coreGlow)"
              />

              {/* Links */}
              {OBSIDIAN_LINKS.map(([srcId, dstId], idx) => {
                const s = OBSIDIAN_NODES.find((n) => n.id === srcId);
                const d = OBSIDIAN_NODES.find((n) => n.id === dstId);
                if (!s || !d) return null;
                const isOuter =
                  s.cluster === 'gov' ||
                  s.cluster === 'corp' ||
                  s.cluster === 'bank' ||
                  d.cluster === 'gov' ||
                  d.cluster === 'corp' ||
                  d.cluster === 'bank';
                if (!s3ZoomedOut && isOuter) return null;

                const sp = obsCoords[srcId] || s;
                const dp = obsCoords[dstId] || d;

                const isHighlighted =
                  activeObsNode === srcId || activeObsNode === dstId;

                const dimmed =
                  (s3ZoomedOut &&
                    s3Cluster !== 'all' &&
                    s.cluster !== s3Cluster &&
                    d.cluster !== s3Cluster) ||
                  (activeObsNode !== null && !isHighlighted);

                const strokeColor = isHighlighted
                  ? '#38bdf8'
                  : d.cluster === 'gov'
                  ? '#60a5fa'
                  : d.cluster === 'corp'
                  ? '#f59e0b'
                  : d.cluster === 'bank'
                  ? '#a78bfa'
                  : '#34d399';

                return (
                  <g key={`${srcId}-${dstId}-${idx}`} style={{ opacity: dimmed ? 0.14 : 1 }}>
                    <line
                      x1={sp.x}
                      y1={sp.y}
                      x2={dp.x}
                      y2={dp.y}
                      stroke={strokeColor}
                      strokeOpacity={isHighlighted ? 0.95 : isOuter ? 0.38 : 0.68}
                      strokeWidth={isHighlighted ? 2.8 : isOuter ? 1.4 : 2.2}
                    />
                    <line
                      x1={sp.x}
                      y1={sp.y}
                      x2={dp.x}
                      y2={dp.y}
                      stroke={strokeColor}
                      strokeWidth={isHighlighted ? 3.2 : isOuter ? 1.8 : 2.6}
                      strokeDasharray="6 18"
                      className="kn-obs-pulse-line"
                    />
                  </g>
                );
              })}

              {/* Draggable Nodes */}
              {OBSIDIAN_NODES.map((node) => {
                const isOuter =
                  node.cluster === 'gov' || node.cluster === 'corp' || node.cluster === 'bank';
                if (!s3ZoomedOut && isOuter) return null;

                const pos = obsCoords[node.id] || node;

                const isConnectedToActive =
                  activeObsNode === node.id ||
                  OBSIDIAN_LINKS.some(
                    ([a, b]) =>
                      (a === activeObsNode && b === node.id) ||
                      (b === activeObsNode && a === node.id)
                  );

                const dimmed =
                  (s3ZoomedOut &&
                    s3Cluster !== 'all' &&
                    node.cluster !== 'core' &&
                    node.cluster !== s3Cluster) ||
                  (activeObsNode !== null && !isConnectedToActive);

                const fill =
                  node.cluster === 'core'
                    ? '#0284c7'
                    : node.cluster === 'local'
                    ? '#10b981'
                    : node.cluster === 'gov'
                    ? '#3b82f6'
                    : node.cluster === 'corp'
                    ? '#f59e0b'
                    : '#8b5cf6';

                const radius = (node.r || 14) + (activeObsNode === node.id ? 4 : 0);

                return (
                  <g
                    key={node.id}
                    className="kn-obs-node-group"
                    style={{
                      opacity: dimmed ? 0.22 : 1,
                      cursor: activeObsNode === node.id ? 'grabbing' : 'grab',
                    }}
                    onPointerDown={(e) => handleObsNodePointerDown(node.id, e)}
                    onMouseEnter={() => {
                      if (!draggingObsRef.current) setActiveObsNode(node.id);
                    }}
                    onMouseLeave={() => {
                      if (!draggingObsRef.current) setActiveObsNode(null);
                    }}
                  >
                    {/* Invisible larger hit target for easy touch/mouse grabbing */}
                    <circle cx={pos.x} cy={pos.y} r={radius + 16} fill="transparent" />
                    <circle
                      cx={pos.x}
                      cy={pos.y}
                      r={radius + 6}
                      fill={fill}
                      fillOpacity={activeObsNode === node.id ? 0.38 : 0.18}
                      className="kn-obs-halo"
                    />
                    <circle
                      cx={pos.x}
                      cy={pos.y}
                      r={radius}
                      fill={fill}
                      stroke={activeObsNode === node.id ? '#ffffff' : '#0f172a'}
                      strokeWidth="2.5"
                    />
                    <text
                      x={pos.x}
                      y={pos.y + radius + 14}
                      textAnchor="middle"
                      fill="#f8fafc"
                      fontSize={node.cluster === 'core' ? '13' : '11'}
                      fontWeight="800"
                      style={{ pointerEvents: 'none', userSelect: 'none' }}
                    >
                      {node.label}
                    </text>
                    <text
                      x={pos.x}
                      y={pos.y + radius + 26}
                      textAnchor="middle"
                      fill="#94a3b8"
                      fontSize="9.2"
                      fontWeight="600"
                      style={{ pointerEvents: 'none', userSelect: 'none' }}
                    >
                      {node.sub}
                    </text>
                  </g>
                );
              })}
            </svg>

            {/* Floating Callout Pill in Zoom-In Mode */}
            {!s3ZoomedOut && (
              <div className="kn-obs-callout">
                <div className="kn-obs-stat-compare">
                  <span className="bad">Aplikasi Luar: 20%–25%</span>
                  <ArrowRight size={14} color="#38bdf8" />
                  <span className="good">DaraBaru: 5% · LPM Cipondoh Indah</span>
                </div>
              </div>
            )}
          </div>
        </div>
      ),
    },

    // SLIDE 4: INTERACTIVE REVENUE SCALE SIMULATOR (TANGERANG)
    {
      eyebrow: '04 · KEMANDIRIAN FINANSIAL',
      tag: 'Tanpa Beban APBD',
      title: 'Langganan Pedagang = Kas Mandiri Kelurahan',
      content: (
        <div className="kn-stage">
          <div className="kn-tier-strip">
            <div className="kn-tier-pill">
              <span>Kasir & Stok Digital</span>
              <strong>GRATIS</strong>
            </div>
            <div className="kn-tier-pill">
              <span>Lapak Pasar</span>
              <strong>Rp 50rb – 100rb</strong>
            </div>
            <div className="kn-tier-pill active">
              <span>UMKM & Kuliner</span>
              <strong>Rp 150rb – 200rb</strong>
            </div>
            <div className="kn-tier-pill">
              <span>Ruko Komersial</span>
              <strong>Rp 200rb</strong>
            </div>
          </div>

          <div className="kn-sim-card">
            <div className="kn-segmented">
              {[
                { id: 'kelurahan', label: '1 Kelurahan (500 UMKM)' },
                { id: 'kecamatan', label: '1 Kecamatan (8 Kelurahan)' },
                { id: 'kota', label: 'Kota Tangerang (104 Kelurahan)' },
              ].map((s) => (
                <button
                  key={s.id}
                  type="button"
                  className={`kn-seg-btn ${s4Scale === s.id ? 'active primary' : ''}`}
                  onClick={() => {
                    setS4Scale(s.id as any);
                    syncSlideInteract({ s4Scale: s.id });
                  }}
                >
                  <span>{s.label}</span>
                </button>
              ))}
            </div>

            <div className="kn-giant-number-row">
              <div className="kn-giant-col">
                <span className="kn-giant-label">SIRKULASI KAS MANDIRI / BULAN</span>
                <strong className="kn-giant-value">
                  {s4Scale === 'kelurahan'
                    ? 'Rp 75 Juta'
                    : s4Scale === 'kecamatan'
                    ? 'Rp 600 Juta'
                    : 'Rp 7,8 Miliar'}
                </strong>
                <span className="kn-giant-sub">
                  {s4Scale === 'kelurahan'
                    ? 'Rp 900 Juta / Tahun · Mandiri di tingkat Kelurahan'
                    : s4Scale === 'kecamatan'
                    ? 'Rp 7,2 Miliar / Tahun · 4.000 Unit Usaha Aktif'
                    : 'Rp 93,6 Miliar / Tahun · 52.000 UMKM se-Kota Tangerang'}
                </span>
              </div>

              <div className="kn-alloc-bars">
                <div className="kn-alloc-item">
                  <div className="kn-alloc-top">
                    <span>Operasional & Gizi Posyandu</span>
                    <strong>Terjamin Rutin</strong>
                  </div>
                  <div className="kn-bar-track">
                    <div className="kn-bar-fill blue" style={{ width: '100%' }} />
                  </div>
                </div>
                <div className="kn-alloc-item">
                  <div className="kn-alloc-top">
                    <span>Operasional Pemuda & Kurir</span>
                    <strong>Mandiri</strong>
                  </div>
                  <div className="kn-bar-track">
                    <div className="kn-bar-fill green" style={{ width: '92%' }} />
                  </div>
                </div>
                <div className="kn-alloc-item">
                  <div className="kn-alloc-top">
                    <span>Dana Sosial & Darurat Warga</span>
                    <strong>Tanpa Proposal</strong>
                  </div>
                  <div className="kn-bar-track">
                    <div className="kn-bar-fill cyan" style={{ width: '85%' }} />
                  </div>
                </div>
              </div>
            </div>
          </div>
        </div>
      ),
    },

    // SLIDE 5: UJI NYALI DEWAN (BALIHO VS PANGGUNG TERBUKA)
    {
      eyebrow: '05 · AKUNTABILITAS PUBLIK',
      tag: 'Uji Nyali Pemimpin',
      title: 'Hentikan Bakar Uang di Baliho',
      content: (
        <div className="kn-stage">
          <div className="kn-segmented">
            <button
              type="button"
              className={`kn-seg-btn ${s5Mode === 'baliho' ? 'active danger' : ''}`}
              onClick={() => {
                setS5Mode('baliho');
                syncSlideInteract({ s5Mode: 'baliho' });
              }}
            >
              <span>Cara Lama: Baliho Jalanan</span>
            </button>
            <button
              type="button"
              className={`kn-seg-btn ${s5Mode === 'panggung' ? 'active primary' : ''}`}
              onClick={() => {
                setS5Mode('panggung');
                syncSlideInteract({ s5Mode: 'panggung' });
              }}
            >
              <span>Panggung DaraBaru: Bukti Nyata</span>
            </button>
          </div>

          {s5Mode === 'baliho' ? (
            <div className="kn-compare-stage danger" key="baliho">
              <div className="kn-stat-pillar danger">
                <span className="kn-pillar-val">Rp Miliaran</span>
                <strong>Hangus Tanpa Bekas</strong>
              </div>
              <div className="kn-stat-pillar danger">
                <span className="kn-pillar-val">0 Data</span>
                <strong>Tidak Pegang Basis Data Warga</strong>
              </div>
              <div className="kn-stat-pillar danger">
                <span className="kn-pillar-val">Terputus</span>
                <strong>Dilupakan Pasca Pemilu</strong>
              </div>
            </div>
          ) : (
            <div className="kn-compare-stage primary" key="panggung">
              <div className="kn-stat-pillar primary">
                <Eye size={28} color="#0284c7" />
                <span className="kn-pillar-val">100% Terbuka</span>
                <strong>Kinerja Ditonton Warga</strong>
              </div>
              <div className="kn-stat-pillar primary">
                <MessageSquare size={28} color="#10b981" />
                <span className="kn-pillar-val">Siap Dikritik</span>
                <strong>Pesan & Nilai Langsung</strong>
              </div>
              <div className="kn-stat-pillar primary">
                <ShieldCheck size={28} color="#0284c7" />
                <span className="kn-pillar-val">0% Makelar</span>
                <strong>Dijaga Independen oleh Pemuda</strong>
              </div>
            </div>
          )}
        </div>
      ),
    },

    // SLIDE 6: GERAKAN PEMUDA (3 REACTOR NODES)
    {
      eyebrow: '06 · REGENERASI & LAPANGAN KERJA',
      tag: 'Mesin Anak Muda',
      title: 'Pemuda Memegang Kendali Data & Ekonomi',
      content: (
        <div className="kn-stage">
          <div className="kn-youth-grid">
            {youthRoles.map((r, idx) => (
              <button
                key={r.title}
                type="button"
                className={`kn-youth-card ${s6Role === idx ? 'active' : ''}`}
                onClick={() => {
                  setS6Role(idx);
                  syncSlideInteract({ s6Role: idx });
                }}
              >
                <div className="kn-youth-icon">{r.icon}</div>
                <span className="kn-youth-stat">{r.stat}</span>
                <strong className="kn-youth-title">{r.title}</strong>
                <p className="kn-youth-sub">{r.sub}</p>
              </button>
            ))}
          </div>
        </div>
      ),
    },

    // SLIDE 7: BALI LEISURE & TOURISM TRAFFIC -> LPM REVENUE SIMULATOR (RP 150.000/MONTH)
    {
      eyebrow: '07 · INSPIRASI UNTUK LPM BALI',
      tag: 'Leisure & Tourism Engine',
      title: 'Trafik Wisata & Leisure Bali Menjadi Kas Mandiri LPM',
      headerRight: (
        <div className="kn-header-lpm-badge">
          <img
            src="/assets/logo-lpm.png"
            alt="Logo Lembaga Pemberdayaan Masyarakat"
            className="kn-header-lpm-img"
          />
          <div className="kn-header-lpm-labels">
            <strong className="kn-header-lpm-title">LEMBAGA PEMBERDAYAAN MASYARAKAT</strong>
            <span className="kn-header-lpm-sub">LPM Provinsi Bali</span>
          </div>
        </div>
      ),
      content: (
        <div className="kn-stage">
          {/* Visual Pipeline: Tourism Traffic -> Local Leisure Business -> LPM Revenue */}
          <div className="kn-bali-pipeline">
            <div className="kn-bali-step">
              <span className="kn-bali-kicker">SUMBER TRAFIK</span>
              <strong>Turis & Leisure Bali</strong>
              <span>Villa · Cafe · Sewa Motor · Spa · Craft</span>
            </div>
            <ArrowRight size={22} color="#0284c7" />
            <div className="kn-bali-step highlight">
              <span className="kn-bali-kicker">RATA-RATA IURAN</span>
              <strong>Rp 150.000 / Bln</strong>
              <span>Per Unit Usaha Warga & Leisure</span>
            </div>
            <ArrowRight size={22} color="#10b981" />
            <div className="kn-bali-step success">
              <span className="kn-bali-kicker">DAMPAK LPM & BANJAR</span>
              <strong>Kas Mandiri Desa</strong>
              <span>Hidupkan STT, Posyandu & Adat</span>
            </div>
          </div>

          {/* Interactive Bali Scale & 10% Population as UMKM Simulator (BPS Data: 4.463.510 Jiwa) */}
          <div className="kn-sim-card bali">
            <div className="kn-segmented">
              {[
                { id: 'desa', label: '1 Desa / Kelurahan (~6.230 Jiwa · 10% UMKM)' },
                { id: 'kecamatan', label: '1 Kecamatan Bali (~78.300 Jiwa · 10% UMKM)' },
                { id: 'bali', label: 'Provinsi Bali (4,46 Juta Jiwa · 10% UMKM)' },
              ].map((b) => (
                <button
                  key={b.id}
                  type="button"
                  className={`kn-seg-btn ${s7Scale === b.id ? 'active primary' : ''}`}
                  onClick={() => {
                    setS7Scale(b.id as any);
                    syncSlideInteract({ s7Scale: b.id });
                  }}
                >
                  <span>{b.label}</span>
                </button>
              ))}
            </div>

            <div className="kn-bali-metrics">
              <div className="kn-bali-metric-box">
                <span className="kn-bm-label">10% POPULASI SEBAGAI UMKM (DATA BPS)</span>
                <strong className="kn-bm-val">
                  {s7Scale === 'desa'
                    ? '623 UMKM'
                    : s7Scale === 'kecamatan'
                    ? '7.830 UMKM'
                    : '446.350 UMKM'}
                </strong>
                <span className="kn-bm-sub">
                  {s7Scale === 'desa'
                    ? '10% dari ~6.230 Penduduk / Desa (716 Desa & Kel)'
                    : s7Scale === 'kecamatan'
                    ? '10% dari ~78.300 Penduduk / Kecamatan (57 Kec)'
                    : '10% dari 4.463.510 Penduduk Provinsi Bali (BPS)'}
                </span>
              </div>

              <div className="kn-bali-metric-box primary">
                <span className="kn-bm-label">ESTIMASI REVENUE (× Rp 150.000 / BLN)</span>
                <strong className="kn-bm-val highlight">
                  {s7Scale === 'desa'
                    ? 'Rp 93,4 Juta / Bln'
                    : s7Scale === 'kecamatan'
                    ? 'Rp 1,17 Miliar / Bln'
                    : 'Rp 66,95 Miliar / Bln'}
                </strong>
                <span className="kn-bm-sub">
                  {s7Scale === 'desa'
                    ? 'Rp 1,12 Miliar / Tahun per LPM Desa / Kelurahan'
                    : s7Scale === 'kecamatan'
                    ? 'Rp 14,1 Miliar / Tahun di Tingkat Kecamatan'
                    : 'Rp 803,4 Miliar / Tahun Berputar di Komunitas Bali'}
                </span>
              </div>
            </div>
          </div>
        </div>
      ),
    },

    // SLIDE 8: PENUTUP · TERIMA KASIH & MATUR SUKSMA
    {
      eyebrow: '',
      title: '',
      content: (
        <div className="kn-closing-stage">
          {/* Dual Logo: DaraBaru & LPM */}
          <div className="kn-closing-logos">
            <div className="kn-closing-logo-wrap">
              <div className="kn-closing-glow darabaru" />
              <img
                src="/assets/darabaru-logo-mark.png"
                alt="DaraBaru"
                className="kn-closing-logo-img darabaru"
              />
              <span className="kn-closing-brand-name">DARABARU</span>
            </div>

            <div className="kn-closing-divider" />

            <div className="kn-closing-logo-wrap">
              <div className="kn-closing-glow lpm" />
              <img
                src="/assets/logo-lpm.png"
                alt="Lembaga Pemberdayaan Masyarakat"
                className="kn-closing-logo-img lpm"
              />
              <span className="kn-closing-brand-name">LPM NUSANTARA</span>
            </div>
          </div>

          {/* Main Thank You Typography */}
          <div className="kn-closing-text-wrap">
            <h1 className="kn-closing-title">Terima Kasih</h1>
            <h2 className="kn-closing-bali">Matur Suksma</h2>
            <div className="kn-closing-blessing">
              <span>Om Shanti Shanti Shanti Om</span>
            </div>
            <p className="kn-closing-sub">
              Sinergi Gerakan Pemberdayaan & Kemandirian Warga · Kota Tangerang & Provinsi Bali
            </p>
          </div>
        </div>
      ),
    },
  ];

  // =========================================================================
  // 1. RENDER BOARDING GATE IF NOT LOGGED IN
  // =========================================================================
  if (!deckSession) {
    return (
      <div className="db-boarding-backdrop">
        <div className="db-boarding-card">
          <div className="db-boarding-head">
            <span className="db-boarding-kicker">DARABARU · LIVE PRESENTATION</span>
            <h1 className="db-boarding-title">Selamat Datang</h1>
            <p className="db-boarding-sub">
              Pilih akses masuk untuk mengikuti paparan materi dan sesi diskusi interaktif DaraBaru.
            </p>
          </div>

          <div className="db-boarding-tabs three-cols">
            <button
              type="button"
              className={`db-boarding-tab ${boardingMode === 'guest' ? 'active' : ''}`}
              onClick={() => {
                setBoardingMode('guest');
                setBoardingError('');
              }}
            >
              <UserCheck size={14} />
              <span>Tamu</span>
            </button>
            <button
              type="button"
              className={`db-boarding-tab ${boardingMode === 'admin' ? 'active' : ''}`}
              onClick={() => {
                setBoardingMode('admin');
                setBoardingError('');
              }}
            >
              <KeyRound size={14} />
              <span>Pemateri</span>
            </button>
            <button
              type="button"
              className={`db-boarding-tab ${boardingMode === 'computer' ? 'active' : ''}`}
              onClick={() => {
                setBoardingMode('computer');
                setBoardingError('');
              }}
            >
              <Monitor size={14} />
              <span>Komputer</span>
            </button>
          </div>

          {boardingMode === 'guest' ? (
            <form className="db-boarding-form" onSubmit={handleGuestBoard}>
              <div className="db-field">
                <label htmlFor="guest-name">Nama Lengkap / Asal LPM</label>
                <input
                  id="guest-name"
                  type="text"
                  placeholder="Contoh: Bapak Wayan - LPM Bali"
                  value={guestName}
                  onChange={(e) => setGuestName(e.target.value)}
                  maxLength={80}
                  required
                />
              </div>

              <div className="db-field">
                <label htmlFor="guest-phone">Nomor HP / WhatsApp</label>
                <input
                  id="guest-phone"
                  type="tel"
                  placeholder="Contoh: 081234567890"
                  value={guestPhone}
                  onChange={(e) => setGuestPhone(e.target.value)}
                  maxLength={25}
                  required
                />
              </div>

              <p className="db-boarding-note">
                Layar Anda akan otomatis mengikuti slide pemateri. Nomor HP digunakan agar pertanyaan atau diskusi Anda dapat kami tindak lanjuti secara personal.
              </p>

              {boardingError && <p className="db-boarding-error">{boardingError}</p>}

              <button type="submit" className="db-boarding-submit" disabled={boardingBusy}>
                <span>{boardingBusy ? 'Menyimpan...' : 'Masuk Ruang Presentasi'}</span>
                <ArrowRight size={16} />
              </button>
            </form>
          ) : (
            <form className="db-boarding-form" onSubmit={handleAdminBoard}>
              <div className="db-field">
                <label htmlFor="admin-pass">
                  {boardingMode === 'computer'
                    ? 'Password Layar Komputer / Proyektor'
                    : 'Password Kendali Pemateri'}
                </label>
                <input
                  id="admin-pass"
                  type="password"
                  placeholder="Masukkan password"
                  value={adminPassword}
                  onChange={(e) => setAdminPassword(e.target.value)}
                  required
                />
              </div>

              <p className="db-boarding-note">
                {boardingMode === 'computer'
                  ? 'Mode Komputer mengunci layar laptop/proyektor agar 100% stabil fokus ke Main Frame tanpa tergeser, sekaligus tersinkronisasi penuh dengan kendali Pemateri.'
                  : 'Mode Pemateri membuka kendali penuh navigasi slide, simulasi ekosistem, buku tamu hadir, dan daftar seluruh pertanyaan peserta.'}
              </p>

              {boardingError && <p className="db-boarding-error">{boardingError}</p>}

              <button type="submit" className="db-boarding-submit" disabled={boardingBusy}>
                <span>
                  {boardingBusy
                    ? 'Memproses...'
                    : boardingMode === 'computer'
                    ? 'Buka Layar Utama (Komputer)'
                    : 'Buka Kendali Presentasi'}
                </span>
                <ArrowRight size={16} />
              </button>
            </form>
          )}
        </div>
      </div>
    );
  }

  const effectiveZoom = isComputer ? 1 : userZoom;
  const effectivePan = isComputer ? { x: 0, y: 0 } : pan;
  const finalScale = baseScale * effectiveZoom;

  // =========================================================================
  // 2. RENDER MAIN PRESENTATION DECK (FIXED 1280x720 VIRTUAL STAGE)
  // =========================================================================
  return (
    <>
      {/* Mobile Portrait Forced Rotate Overlay */}
      <div className="db-rotate-prompt">
        <div className="db-rotate-box">
          <div className="db-rotate-icon">
            <Smartphone size={40} className="db-phone-rotating" />
          </div>
          <h3 className="db-rotate-title">Putar Layar ke Landscape</h3>
          <p className="db-rotate-desc">
            Halo <strong>{deckSession.name}</strong>, silakan putar ponsel Anda ke posisi mendatar (landscape) agar tampilan sama persis dengan layar pemateri.
          </p>
        </div>
      </div>

      <div className="db-viewport-root" ref={containerRef}>
        {/* Stage Area holding the 1280x720 Virtual Laptop Canvas */}
        <div
          className="db-stage-area"
          onTouchStart={isComputer ? undefined : handleTouchStart}
          onTouchMove={isComputer ? undefined : handleTouchMove}
          onTouchEnd={isComputer ? undefined : handleTouchEnd}
          onMouseDown={isComputer ? undefined : handleMouseDown}
          onMouseMove={isComputer ? undefined : handleMouseMove}
          onMouseUp={isComputer ? undefined : handleMouseUp}
          onMouseLeave={isComputer ? undefined : handleMouseUp}
          style={{ cursor: !isComputer && userZoom > 1.02 ? 'grab' : 'default' }}
        >
          <div
            className="db-virtual-canvas"
            style={{
              transform: `translate(${effectivePan.x}px, ${effectivePan.y}px) scale(${finalScale})`,
            }}
          >
            {/* Top-right status bar inside 1280x720 canvas */}
            <div className="db-top-status">
              {/* Reference Count-Up Timer (Admin & Computer) */}
              {canControl && (
                <button
                  type="button"
                  className="db-timer-pill"
                  onClick={() => setElapsedSeconds(0)}
                  title="Acuan Waktu Bicara (Klik untuk Reset ke 00:00)"
                >
                  <Clock size={13} color="#38bdf8" />
                  <span>{formatTimer(elapsedSeconds)}</span>
                  <RotateCcw size={11} color="#94a3b8" />
                </button>
              )}

              <div className="db-live-pill">
                <span
                  className="db-live-dot"
                  style={{ background: isLiveSession || canControl ? '#16a34a' : '#f59e0b' }}
                />
                <span>
                  {isAdmin
                    ? `Pemateri Aktif · ${guests.length} Tamu Hadir`
                    : isComputer
                    ? 'Layar Utama (Komputer)'
                    : isLiveSession
                    ? `Tamu: ${deckSession.name}`
                    : 'Sesi Selesai'}
                </span>
              </div>

              <button
                type="button"
                className="db-role-switch-btn"
                onClick={() => void handleLogout()}
                title={isAdmin ? 'Akhiri Sesi & Keluar' : 'Keluar / Ganti Mode'}
              >
                <LogOut size={12} />
                <span>{isAdmin ? 'Akhiri Sesi' : 'Keluar'}</span>
              </button>
            </div>

            {/* IF HOST HAS LOGGED OUT (isLiveSession === false) AND USER IS GUEST -> SHOW SESSION ENDED SCREEN */}
            {!canControl && !isLiveSession ? (
              <div className="db-ended-screen">
                <div className="db-ended-icon">
                  <CheckCircle2 size={36} />
                </div>
                <span className="db-eyebrow">DARABARU · CIPONDOH INDAH & KOTA TANGERANG</span>
                <h1 className="db-ended-title">Sesi Paparan Telah Selesai</h1>
                <p className="db-ended-sub">
                  Matur Suksma & Terima Kasih Bapak/Ibu <strong>{deckSession.name}</strong> atas kehadiran dan partisipasinya. Nomor kontak Anda telah tercatat di buku tamu DaraBaru untuk kolaborasi lebih lanjut.
                </p>
                <div style={{ display: 'flex', gap: '12px', marginTop: '8px' }}>
                  <button
                    type="button"
                    className="db-boarding-submit"
                    onClick={() => setDrawerOpen(true)}
                  >
                    <MessageSquare size={16} />
                    <span>Kirim Pertanyaan / Pesan Susulan</span>
                  </button>
                </div>
              </div>
            ) : (
              <>
                {/* Left Arrow (VISIBLE FOR ADMIN & COMPUTER) */}
                {canControl && activeTab === 'slides' && (
                  <button
                    className="db-nav-arrow db-nav-left"
                    onClick={() =>
                      void updatePresentationState('slides', Math.max(currentSlide - 1, 0), null)
                    }
                    disabled={currentSlide === 0}
                    title="Slide Sebelumnya (Panah Kiri)"
                    aria-label="Previous Slide"
                  >
                    <ChevronLeft size={36} />
                  </button>
                )}

                {/* Right Arrow (VISIBLE FOR ADMIN & COMPUTER) */}
                {canControl && activeTab === 'slides' && (
                  <button
                    className="db-nav-arrow db-nav-right"
                    onClick={() =>
                      void updatePresentationState(
                        'slides',
                        Math.min(currentSlide + 1, totalSlides - 1),
                        null
                      )
                    }
                    disabled={currentSlide === totalSlides - 1}
                    title="Slide Berikutnya (Panah Kanan / Spasi)"
                    aria-label="Next Slide"
                  >
                    <ChevronRight size={36} />
                  </button>
                )}

                {/* MAIN BODY: SLIDES OR 3-IN-1 DEMO */}
                {activeTab === 'slides' ? (
                  <div className="db-slide-content" key={currentSlide}>
                    {slides[currentSlide].title ? (
                      <div className="db-slide-header kn-slide-header-bar">
                        <div className="kn-header-left">
                          <div className="db-eyebrow">
                            <span>{slides[currentSlide].eyebrow}</span>
                            {slides[currentSlide].tag && (
                              <span className="db-eyebrow-tag">{slides[currentSlide].tag}</span>
                            )}
                          </div>
                          <h1 className="db-slide-title kn-hero-title">{slides[currentSlide].title}</h1>
                        </div>

                        <div className="kn-header-right">
                          {slides[currentSlide].headerRight ? (
                            slides[currentSlide].headerRight
                          ) : (
                            <div className="kn-header-lpm-badge">
                              <img
                                src="/assets/logo-lpm.png"
                                alt="Logo Lembaga Pemberdayaan Masyarakat"
                                className="kn-header-lpm-img"
                              />
                              <div className="kn-header-lpm-labels">
                                <strong className="kn-header-lpm-title">LEMBAGA PEMBERDAYAAN MASYARAKAT</strong>
                                <span className="kn-header-lpm-sub">DPD LPM Kota Tangerang</span>
                              </div>
                            </div>
                          )}
                        </div>
                      </div>
                    ) : null}

                    <div className="db-slide-body kn-slide-body">{slides[currentSlide].content}</div>
                  </div>
                ) : (
                  /* 3-IN-1 ECOSYSTEM DEMO VIEW */
                  <div className="db-demo-canvas">
                    <div className="db-demo-header">
                      <span className="db-eyebrow">
                        <span>SIMULASI 3-IN-1 · SATU BASIS DATA TERPADU</span>
                      </span>
                      <h2 className="db-demo-title">
                        Ekosistem Saling Mengunci: Warga, Kader, & Dewan
                      </h2>
                      <p className="db-demo-subtitle">
                        Data bergerak instan dari pemindaian warga, pencatatan kader posyandu, hingga dashboard pengambil kebijakan.
                      </p>
                    </div>

                    <div className="db-triad-grid">
                      {/* DEVICE 1: SMARTPHONE WARGA */}
                      <div className="db-phone-unit">
                        <div className="db-phone-role-pill">
                          <span className="db-phone-role-dot" style={{ background: '#16a34a' }} />
                          <span>1. HP Warga · warga.darabaru.online</span>
                        </div>
                        <div className="db-phone-frame">
                          <div className="db-phone-notch" />
                          <div className="db-phone-screen">
                            <iframe
                              name="portal_warga"
                              src="/warga?demo_portal=warga"
                              title="Simulasi HP Warga"
                              className="db-phone-iframe"
                            />
                          </div>
                        </div>
                      </div>

                      {/* DEVICE 2: SMARTPHONE KADER POSYANDU */}
                      <div className="db-phone-unit">
                        <div className="db-phone-role-pill" style={{ borderColor: '#bae6fd', background: '#f0f9ff', color: '#0369a1' }}>
                          <span className="db-phone-role-dot" style={{ background: '#0284c7' }} />
                          <span>2. HP Kader · kader.darabaru.online</span>
                        </div>
                        <div className="db-phone-frame" style={{ borderColor: '#0284c7' }}>
                          <div className="db-phone-notch" style={{ background: '#0284c7' }} />
                          <div className="db-phone-screen">
                            <iframe
                              name="portal_kader"
                              src="/?demo_portal=kader"
                              title="Simulasi HP Kader Posyandu"
                              className="db-phone-iframe"
                            />
                          </div>
                        </div>
                      </div>

                      {/* DEVICE 3: SMARTPHONE DEWAN & DONATUR */}
                      <div className="db-phone-unit">
                        <div className="db-phone-role-pill" style={{ borderColor: '#cbd5e1', background: '#0f172a', color: '#f8fafc' }}>
                          <span className="db-phone-role-dot" style={{ background: '#38bdf8' }} />
                          <span>3. HP Dewan · donatur.darabaru.online</span>
                        </div>
                        <div className="db-phone-frame" style={{ borderColor: '#1e293b' }}>
                          <div className="db-phone-notch" style={{ background: '#1e293b' }} />
                          <div className="db-phone-screen">
                            <iframe
                              name="portal_donatur"
                              src="/?demo_portal=donatur"
                              title="Simulasi HP Dewan & Donatur"
                              className="db-phone-iframe"
                            />
                          </div>
                        </div>
                      </div>
                    </div>
                  </div>
                )}

                {/* HIGHLIGHTED QUESTION SPOTLIGHT OVERLAY (When Admin highlights a question) */}
                {highlightedComment && (
                  <div className="db-spotlight-overlay">
                    <div className="db-spotlight-card">
                      <span className="db-spotlight-kicker">
                        SOROTAN PERTANYAAN PESERTA · SLIDE {highlightedComment.slide_index}
                      </span>
                      <p className="db-spotlight-message">"{highlightedComment.message}"</p>
                      <div className="db-spotlight-footer">
                        <span className="db-spotlight-author">
                          Ditanyakan oleh: {highlightedComment.guest_name}
                        </span>
                        {isAdmin && (
                          <button
                            type="button"
                            className="db-boarding-submit"
                            style={{ padding: '8px 16px', fontSize: '12.5px' }}
                            onClick={() => void handleToggleHighlight(null)}
                          >
                            <X size={15} />
                            <span>Tutup Sorotan</span>
                          </button>
                        )}
                      </div>
                    </div>
                  </div>
                )}

                {/* BOTTOM RIGHT COUNTER (ONLY IN SLIDES MODE) */}
                {activeTab === 'slides' && (
                  <div className="db-slide-counter">
                    {currentSlide + 1} / {totalSlides}
                  </div>
                )}
              </>
            )}
          </div>
        </div>

        {/* FLOATING PILL DOCK AT BOTTOM OF VIEWPORT (Never cut off on Mobile or Laptop) */}
        <nav className="db-floating-dock" aria-label="Navigasi Presentasi">
          {canControl ? (
            <>
              <button
                className={`db-dock-item ${activeTab === 'slides' && !drawerOpen ? 'active' : ''}`}
                onClick={() => {
                  setDrawerOpen(false);
                  void updatePresentationState('slides', currentSlide, highlightedComment?.id || null);
                }}
              >
                <Monitor size={14} />
                <span>Presentasi</span>
              </button>

              <button
                className={`db-dock-item ${activeTab === 'demo' && !drawerOpen ? 'active' : ''}`}
                onClick={() => {
                  setDrawerOpen(false);
                  void updatePresentationState('demo', currentSlide, highlightedComment?.id || null);
                }}
              >
                <LayoutGrid size={14} />
                <span>Demo Ekosistem</span>
              </button>

              {isAdmin && (
                <button
                  className={`db-dock-item ${drawerOpen ? 'active' : ''}`}
                  onClick={() => {
                    setDrawerOpen((o) => !o);
                    void fetchDashboardData();
                  }}
                >
                  <MessageSquare size={14} />
                  <span>Komentar & Tamu</span>
                  {(comments.length > 0 || guests.length > 0) && (
                    <span className="db-dock-badge">
                      {comments.length}/{guests.length}
                    </span>
                  )}
                </button>
              )}
            </>
          ) : (
            /* GUEST DOCK */
            <button
              className={`db-dock-item ${drawerOpen ? 'active' : ''}`}
              onClick={() => {
                setDrawerOpen((o) => !o);
                void fetchDashboardData();
              }}
            >
              <MessageSquare size={14} />
              <span>Tulis Pertanyaan / Komentar</span>
              {comments.length > 0 && <span className="db-dock-badge">{comments.length}</span>}
            </button>
          )}

          {/* ZOOM CONTROLS (Hidden in Komputer mode so laptop main frame stays 100% locked & stable) */}
          {!isComputer && (
            <>
              <div className="db-dock-divider" />

              <button
                className="db-dock-item"
                onClick={() => setUserZoom((z) => Math.max(1, Number((z - 0.25).toFixed(2))))}
                disabled={userZoom <= 1}
                title="Perkecil (Zoom Out)"
              >
                <ZoomOut size={14} />
              </button>

              <button
                className="db-dock-item"
                onClick={() => setUserZoom(1)}
                title="Reset Ukuran Normal (100%)"
                style={{ padding: '6px 8px', fontVariantNumeric: 'tabular-nums' }}
              >
                <span>{Math.round(userZoom * 100)}%</span>
              </button>

              <button
                className="db-dock-item"
                onClick={() => setUserZoom((z) => Math.min(2.5, Number((z + 0.25).toFixed(2))))}
                disabled={userZoom >= 2.5}
                title="Perbesar (Zoom In)"
              >
                <ZoomIn size={14} />
              </button>
            </>
          )}

          <div className="db-dock-divider" />

          <button
            className="db-dock-item"
            onClick={() => void toggleFullscreen()}
            title={isFullscreen ? 'Keluar Layar Penuh (ESC)' : 'Layar Penuh (F)'}
          >
            {isFullscreen ? <Minimize2 size={14} /> : <Maximize2 size={14} />}
            <span>{isFullscreen ? 'Normal' : 'Fullscreen'}</span>
          </button>
        </nav>

        {/* COMMENTS & GUEST ATTENDANCE DRAWER */}
        {drawerOpen && (
          <div className="db-drawer-overlay" onClick={() => setDrawerOpen(false)}>
            <div className="db-drawer-panel" onClick={(e) => e.stopPropagation()}>
              <div className="db-drawer-header">
                <h3 className="db-drawer-title">
                  {isAdmin ? 'Panel Interaksi & Buku Tamu' : 'Pertanyaan & Masukan Saya'}
                </h3>
                <button
                  type="button"
                  className="db-drawer-close"
                  onClick={() => setDrawerOpen(false)}
                  aria-label="Tutup"
                >
                  <X size={16} />
                </button>
              </div>

              {/* Admin Tabs: Comments vs Guest Attendance Book */}
              {isAdmin && (
                <div className="db-drawer-tabs">
                  <button
                    type="button"
                    className={`db-drawer-tab ${adminDrawerTab === 'comments' ? 'active' : ''}`}
                    onClick={() => setAdminDrawerTab('comments')}
                  >
                    <MessageSquare size={13} />
                    <span>Pertanyaan ({comments.length})</span>
                  </button>
                  <button
                    type="button"
                    className={`db-drawer-tab ${adminDrawerTab === 'guests' ? 'active' : ''}`}
                    onClick={() => setAdminDrawerTab('guests')}
                  >
                    <Users size={13} />
                    <span>Buku Tamu ({guests.length})</span>
                  </button>
                </div>
              )}

              <div className="db-drawer-body">
                {/* Guest Input Form */}
                {!isAdmin && (
                  <form className="db-comment-form" onSubmit={handleSendComment}>
                    <div className="db-field">
                      <label htmlFor="comment-box">
                        Kirim pertanyaan atau tanggapan (Slide {currentSlide + 1}/{totalSlides})
                      </label>
                      <textarea
                        id="comment-box"
                        rows={3}
                        placeholder="Ketik pertanyaan atau ide kolaborasi Anda di sini..."
                        value={commentInput}
                        onChange={(e) => setCommentInput(e.target.value)}
                        maxLength={500}
                        required
                      />
                    </div>
                    {commentNotice && (
                      <span style={{ fontSize: '11.5px', color: '#0369a1', fontWeight: 600 }}>
                        {commentNotice}
                      </span>
                    )}
                    <button
                      type="submit"
                      className="db-boarding-submit"
                      style={{ padding: '9px 14px', fontSize: '12.5px' }}
                      disabled={submittingComment || !commentInput.trim()}
                    >
                      <Send size={14} />
                      <span>{submittingComment ? 'Mengirim...' : 'Kirim ke Pemateri'}</span>
                    </button>
                  </form>
                )}

                {/* ADMIN TAB 2: GUEST ATTENDANCE BOOK */}
                {isAdmin && adminDrawerTab === 'guests' ? (
                  guests.length === 0 ? (
                    <div
                      style={{
                        textAlign: 'center',
                        padding: '32px 12px',
                        color: '#94a3b8',
                        fontSize: '12.5px',
                      }}
                    >
                      Belum ada tamu yang masuk. Setiap tamu yang mengisi Nama & Nomor HP saat masuk otomatis tercatat di sini.
                    </div>
                  ) : (
                    guests.map((g) => (
                      <div className="db-comment-item" key={g.id}>
                        <div className="db-comment-meta">
                          <span className="db-comment-author">{g.guest_name}</span>
                          <span className="db-comment-slide-badge">Hadir</span>
                        </div>
                        <div style={{ display: 'flex', alignItems: 'center', gap: '8px' }}>
                          <a
                            href={`https://wa.me/${g.guest_phone
                              .replace(/[^0-9]/g, '')
                              .replace(/^0/, '62')}`}
                            target="_blank"
                            rel="noreferrer"
                            className="db-comment-phone"
                            title="Hubungi via WhatsApp"
                          >
                            <Phone size={10} style={{ marginRight: '4px', verticalAlign: 'middle' }} />
                            {g.guest_phone}
                          </a>
                          <span style={{ fontSize: '10px', color: '#94a3b8' }}>
                            Masuk:{' '}
                            {new Date(g.last_seen_at).toLocaleTimeString('id-ID', {
                              hour: '2-digit',
                              minute: '2-digit',
                            })}
                          </span>
                        </div>
                      </div>
                    ))
                  )
                ) : /* COMMENTS LIST (FOR ADMIN OR GUEST PRIVATE) */
                comments.length === 0 ? (
                  <div
                    style={{
                      textAlign: 'center',
                      padding: '32px 12px',
                      color: '#94a3b8',
                      fontSize: '12.5px',
                    }}
                  >
                    {isAdmin
                      ? 'Belum ada pertanyaan yang masuk dari peserta.'
                      : 'Anda belum mengirim pertanyaan. Komentar yang Anda tulis bersifat privat dan hanya dapat dilihat oleh Anda serta Pemateri.'}
                  </div>
                ) : (
                  comments.map((item) => {
                    const isHighlighted = highlightedComment?.id === item.id;
                    return (
                      <div
                        className={`db-comment-item ${isHighlighted ? 'highlighted' : ''}`}
                        key={item.id}
                      >
                        <div className="db-comment-meta">
                          <span className="db-comment-author">{item.guest_name}</span>
                          <span className="db-comment-slide-badge">Slide {item.slide_index}</span>
                        </div>
                        {isAdmin && item.guest_phone && (
                          <div style={{ display: 'flex', alignItems: 'center', gap: '6px' }}>
                            <a
                              href={`https://wa.me/${item.guest_phone
                                .replace(/[^0-9]/g, '')
                                .replace(/^0/, '62')}`}
                              target="_blank"
                              rel="noreferrer"
                              className="db-comment-phone"
                              title="Hubungi via WhatsApp"
                            >
                              <Phone
                                size={10}
                                style={{ marginRight: '4px', verticalAlign: 'middle' }}
                              />
                              {item.guest_phone}
                            </a>
                            <span style={{ fontSize: '10px', color: '#94a3b8' }}>
                              {new Date(item.created_at).toLocaleTimeString('id-ID', {
                                hour: '2-digit',
                                minute: '2-digit',
                              })}
                            </span>
                          </div>
                        )}
                        <p className="db-comment-text">{item.message}</p>
                        {isAdmin && (
                          <button
                            type="button"
                            className={`db-highlight-btn ${isHighlighted ? 'active' : ''}`}
                            onClick={() => void handleToggleHighlight(item)}
                          >
                            <Sparkles size={12} />
                            <span>
                              {isHighlighted ? 'Sedang Tampil di Layar (Tutup)' : 'Tampilkan di Layar'}
                            </span>
                          </button>
                        )}
                      </div>
                    );
                  })
                )}
              </div>
            </div>
          </div>
        )}
      </div>
    </>
  );
}
