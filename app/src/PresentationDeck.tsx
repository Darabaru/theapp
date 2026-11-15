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
  role: 'admin' | 'guest';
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
  subtitle: string;
  content: React.ReactNode;
  punchline: string;
}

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

  const [boardingMode, setBoardingMode] = useState<'guest' | 'admin'>('guest');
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
  const totalSlides = 7;

  const isAdmin = deckSession?.role === 'admin';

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

  // Admin reference timer (counts up indefinitely from 00:00 as a pacing guide)
  useEffect(() => {
    if (!isAdmin) return;
    setElapsedSeconds(0);
    const timer = setInterval(() => {
      setElapsedSeconds((prev) => prev + 1);
    }, 1000);
    return () => clearInterval(timer);
  }, [isAdmin]);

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

  // Handle Admin Boarding -> Automatically starts/resumes live session
  const handleAdminBoard = async (e: React.FormEvent) => {
    e.preventDefault();
    setBoardingError('');
    if (adminPassword !== ADMIN_PASS) {
      setBoardingError('Password pemateri tidak sesuai.');
      return;
    }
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
        role: 'admin',
        name: 'Pemateri DaraBaru',
        phone: '-',
        token: 'admin',
        adminPin: ADMIN_PASS,
      });
    } catch (_) {
      saveDeckSession({
        role: 'admin',
        name: 'Pemateri DaraBaru',
        phone: '-',
        token: 'admin',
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

  // Admin updates slide/tab/highlight and broadcasts to all guests
  const updatePresentationState = useCallback(
    async (
      newTab: 'slides' | 'demo',
      newSlide: number,
      newHighlightId: string | null = highlightedComment?.id || null
    ) => {
      setActiveTab(newTab);
      setCurrentSlide(newSlide);
      if (!isAdmin) return;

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
    [isAdmin, highlightedComment, applyRemoteState]
  );

  // Admin toggles highlighting a question on screen
  const handleToggleHighlight = async (comment: CommentItem | null) => {
    if (!isAdmin) return;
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
          if (deckSession.role === 'guest' && msg?.payload) {
            applyRemoteState(msg.payload);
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
      if (deckSession.role === 'guest') {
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

  // Keyboard navigation (ONLY FOR ADMIN)
  useEffect(() => {
    const handleKeyDown = (e: KeyboardEvent) => {
      const tag = (e.target as HTMLElement)?.tagName;
      if (tag === 'INPUT' || tag === 'TEXTAREA') return;

      if (isAdmin && activeTab === 'slides' && !drawerOpen) {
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
  }, [isAdmin, activeTab, currentSlide, totalSlides, drawerOpen, updatePresentationState]);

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

  const slides: SlideData[] = [
    // SLIDE 1
    {
      eyebrow: 'DaraBaru · Gerakan Kemandirian Kelurahan',
      tag: 'Titik Berangkat',
      title: 'Dari Niat Bansos ke Realita Lapangan',
      subtitle: 'Mengapa sistem bantuan sosial konvensional terancam mati suri tanpa integrasi kebutuhan harian warga.',
      punchline: 'Bansos itu penting, tetapi jika hanya menunggu bansos, aplikasi pasti mati. Kunci keberlanjutan adalah mengalir di urat nadi kebutuhan harian warga.',
      content: (
        <div className="db-grid-2">
          <div className="db-card">
            <div className="db-card-header">
              <div className="db-card-icon"><ShieldCheck size={18}/></div>
              <h3 className="db-card-title">Masalah Klasik Bantuan Sosial</h3>
            </div>
            <ul className="db-card-list">
              <li><strong>Data Ganda & Ketidaktepatan Sasaran:</strong> Pembagian bansos di lapangan kerap terdistribusi secara manual tanpa validasi identitas tunggal.</li>
              <li><strong>Kekhawatiran Donatur & Sponsor:</strong> Lembaga pengusul dan pemberi dana kesulitan melacak bukti serah terima nyata di tingkat rumah tangga.</li>
              <li><strong>Hubungan Pasif:</strong> Interaksi warga hanya terjadi saat pembagian sembako, lalu terputus total pasca program.</li>
            </ul>
          </div>

          <div className="db-card accent">
            <div className="db-card-header">
              <div className="db-card-icon"><AlertCircle size={18}/></div>
              <h3 className="db-card-title">Paradoks Aplikasi Bantuan</h3>
            </div>
            <ul className="db-card-list">
              <li><strong>Aplikasi Sekali Pakai:</strong> Warga mengunduh aplikasi hanya saat pengumuman sembako, lalu segera menghapusnya setelah menerima kuota.</li>
              <li><strong>Data Menjadi Basi:</strong> Tanpa aktivitas berkala, profil kesehatan dan kondisi ekonomi keluarga tidak pernah terbarui.</li>
              <li><strong>Pemberdayaan Berkelanjutan:</strong> DaraBaru mentransformasi platform donasi menjadi ekosistem harian: pangan, posyandu, dan ekonomi warga.</li>
            </ul>
          </div>
        </div>
      ),
    },

    // SLIDE 2
    {
      eyebrow: 'Tulang Punggung Pelayanan Lingkungan',
      tag: 'Sentuhan Hati',
      title: 'Ujung Tombak Terpenting: Memuliakan Kader',
      subtitle: 'Beban kerja struktural terberat ada di pundak kader Posyandu. DaraBaru hadir memberi instrumen kerja presisi dan insentif yang layak.',
      punchline: 'DaraBaru mulai dari memuliakan kader lapangan. Karena mereka yang paling tahu kondisi dapur, gizi anak, dan kesehatan warga sesungguhnya.',
      content: (
        <div className="db-grid-2">
          <div className="db-card">
            <div className="db-card-header">
              <div className="db-card-icon"><Baby size={18}/></div>
              <h3 className="db-card-title">Pencatatan Gizi & Balita Terinci</h3>
            </div>
            <ul className="db-card-list">
              <li><strong>Monitoring Pertumbuhan Presisi:</strong> Berat badan, tinggi badan, dan grafik KMS tersimpan otomatis dan dapat dilihat orang tua.</li>
              <li><strong>Audit Asupan Makanan Harian:</strong> Rekam riil menu makan anak, lokasi dapur pengolahan, identitas juru masak, hingga higienitas proses masak.</li>
              <li><strong>Bukti Terverifikasi & Dihargai:</strong> Setiap unggahan foto dan verifikasi kader lapangan diberi kompensasi insentif yang layak.</li>
            </ul>
          </div>

          <div className="db-card highlight">
            <div className="db-card-header">
              <div className="db-card-icon"><FileText size={18}/></div>
              <h3 className="db-card-title">Kolaborasi Terpadu: Kader, LPM, & Birokrasi</h3>
            </div>
            <ul className="db-card-list">
              <li><strong>Koneksi Surat Tanpa Pungli:</strong> Data yang diverifikasi kader terhubung ke LPM, Kelurahan, hingga Kecamatan untuk verifikasi domisili dan bantuan.</li>
              <li><strong>Beban Administrasi Manual Dipangkas:</strong> Buku catatan fisik beralih ke formulir terstruktur di ponsel pintar kader.</li>
              <li><strong>Deteksi Dini Stunting:</strong> Sistem otomatis menandai balita dengan kurva berat badan menurun untuk intervensi langsung.</li>
            </ul>
          </div>
        </div>
      ),
    },

    // SLIDE 3
    {
      eyebrow: 'Sirkulasi Ekonomi Tetangga',
      tag: 'Sentuhan Logika',
      title: 'Menghidupkan Transaksi Lokal: Potong Komisi 25% Jadi 5%',
      subtitle: 'Memecahkan kelesuan ekonomi dengan mengalirkan transaksi kebutuhan pokok antartetangga tanpa terbebani komisi aplikasi raksasa.',
      punchline: 'Ekonomi lesu karena uang warga tersedot keluar daerah oleh komisi 25%. DaraBaru mengembalikan uang belanja agar berputar di kantong sesama tetangga.',
      content: (
        <div className="db-grid-3">
          <div className="db-card">
            <div className="db-card-header">
              <div className="db-card-icon"><UtensilsCrossed size={18}/></div>
              <h3 className="db-card-title">Kuliner Warga</h3>
            </div>
            <p className="db-card-body">
              Layanan pesan antar makanan olahan rumahan dan warung sekitar. Pedagang tidak dibebani biaya promosi terselubung.
            </p>
            <div className="db-metric-box">
              <span className="db-metric-value">5%</span>
              <span className="db-metric-label">Beban Komisi DaraBaru</span>
              <span className="db-metric-desc">Bandingkan dengan 20% - 25% di aplikasi korporasi luar.</span>
            </div>
          </div>

          <div className="db-card">
            <div className="db-card-header">
              <div className="db-card-icon"><Store size={18}/></div>
              <h3 className="db-card-title">Titip Belanja Pasar</h3>
            </div>
            <p className="db-card-body">
              Belanja sayur, bumbu dapur, dan lauk segar dari pasar tradisional Cipondoh / Tangerang diantar langsung ke rumah warga.
            </p>
            <div className="db-metric-box">
              <span className="db-metric-value">Pasar Hidup</span>
              <span className="db-metric-label">Omzet Pedagang Subuh</span>
              <span className="db-metric-desc">Memberdayakan kurir lingkungan dari pemuda kelurahan.</span>
            </div>
          </div>

          <div className="db-card accent">
            <div className="db-card-header">
              <div className="db-card-icon"><TrendingUp size={18}/></div>
              <h3 className="db-card-title">Katalog UMKM Warga</h3>
            </div>
            <p className="db-card-body">
              Etalase produk unggulan kelurahan untuk menjangkau pembeli di tingkat kota tanpa algoritma predatory.
            </p>
            <div className="db-metric-box">
              <span className="db-metric-value">Harga Asli</span>
              <span className="db-metric-label">Proteksi Konsumen</span>
              <span className="db-metric-desc">Harga di aplikasi sama persis dengan harga beli langsung di toko.</span>
            </div>
          </div>
        </div>
      ),
    },

    // SLIDE 4
    {
      eyebrow: 'Unit Economics Berkelanjutan',
      tag: 'Kemandirian Finansial',
      title: 'Model Berlangganan: Kas Mandiri Tanpa Bergantung APBD',
      subtitle: 'Simulasi riil pendanaan operasional kelurahan melalui iuran berkeadilan untuk pedagang dan unit usaha.',
      punchline: 'Dengan rata-rata 500 UMKM per kelurahan, terbentuk perputaran kas puluhan juta rupiah tiap bulan untuk membiayai insentif kader dan pemuda secara mandiri.',
      content: (
        <div className="db-grid-2">
          <div className="db-card">
            <div className="db-card-header">
              <div className="db-card-icon"><Wallet size={18}/></div>
              <h3 className="db-card-title">Skema Langganan & Fasilitas Gratis</h3>
            </div>
            <ul className="db-card-list">
              <li><strong>Dashboard Bisnis Gratis:</strong> Pedagang mendapatkan aplikasi kasir, rekapan penjualan, pembelian bahan baku, dan stok secara cuma-cuma.</li>
              <li><strong>Lapak Pasar Tradisional:</strong> Rp 50.000 – Rp 100.000 / bulan.</li>
              <li><strong>UMKM Kuliner & Rumahan:</strong> Rp 150.000 – Rp 200.000 / bulan.</li>
              <li><strong>Ruko & Usaha Komersial:</strong> Rp 200.000 / bulan.</li>
            </ul>
          </div>

          <div className="db-card accent">
            <div className="db-card-header">
              <div className="db-card-icon"><TrendingUp size={18}/></div>
              <h3 className="db-card-title">Simulasi Riil Kota Tangerang</h3>
            </div>
            <div className="db-grid-2" style={{ gap: '12px' }}>
              <div className="db-metric-box">
                <span className="db-metric-value">Rp 75 Juta</span>
                <span className="db-metric-label">Per Kelurahan / Bulan</span>
                <span className="db-metric-desc">Basis 500 UMKM x Rp 150.000 langganan.</span>
              </div>
              <div className="db-metric-box">
                <span className="db-metric-value">104</span>
                <span className="db-metric-label">Kelurahan se-Kota Tangerang</span>
                <span className="db-metric-desc">Potensi sirkulasi ekonomi miliaran rupiah.</span>
              </div>
            </div>
            <p className="db-card-body" style={{ margin: 0, fontSize: '12.5px' }}>
              Dana ini menjadi sumber pembiayaan insentif kader posyandu, operasional pemuda, dan dana darurat lingkungan tanpa perlu menunggu birokrasi proposal.
            </p>
          </div>
        </div>
      ),
    },

    // SLIDE 5
    {
      eyebrow: 'Akuntabilitas Publik Radikal',
      tag: 'Uji Nyali Dewan',
      title: 'Panggung Terbuka Pemimpin: Berani Diawasi, Siap Dinilai',
      subtitle: 'Menghentikan politik bakar uang di baliho. Membangun legitimasi sejati melalui pembuktian kerja nyata yang dipantau langsung oleh rakyat.',
      punchline: 'Bagi para calon pemimpin: jangan buang miliaran di baliho kosong. Masuk ke DaraBaru, bantu gizi anak dan modal warung. Rakyat akan mengingat siapa yang menolong dapurnya.',
      content: (
        <div className="db-grid-2">
          <div className="db-card">
            <div className="db-card-header">
              <div className="db-card-icon"><Building2 size={18}/></div>
              <h3 className="db-card-title">Kelemahan Pola Konvensional</h3>
            </div>
            <ul className="db-card-list">
              <li><strong>Miliaran Rupiah Hangus di Jalanan:</strong> Biaya habis untuk baliho dan sembako sesaat tanpa sisa aset basis data pemilih.</li>
              <li><strong>Setelah Pemilu Terlupakan:</strong> Tidak ada ikatan harian antara pemilih dengan perwakilan rakyatnya.</li>
              <li><strong>Celah Makelar Bantuan:</strong> Anggaran reses dan pokir rawan dipotong oknum perantara di lapangan.</li>
            </ul>
          </div>

          <div className="db-card highlight">
            <div className="db-card-header">
              <div className="db-card-icon"><Eye size={18}/></div>
              <h3 className="db-card-title">Standar Integritas Masuk DaraBaru</h3>
            </div>
            <ul className="db-card-list">
              <li><strong>Aktivitas Ditonton Terbuka:</strong> Program bantuan dipublikasikan dengan kuota, tanggal, dan bukti serah terima by NIK.</li>
              <li><strong>Siap Dinilai & Siap Dikritik:</strong> Warga memiliki saluran pesan langsung dan penilaian kepuasan program.</li>
              <li><strong>Dioperasikan Anak Muda:</strong> Sistem dijaga secara independen oleh generasi muda. Jika pemegang kekuasaan tidak siap diawasi, silakan mundur secara terhormat.</li>
            </ul>
          </div>
        </div>
      ),
    },

    // SLIDE 6
    {
      eyebrow: 'Regenerasi & Ekonomi Kreatif',
      tag: 'Gerakan Pemuda',
      title: 'Anak Muda Memegang Kendali Sistem & Lapangan Kerja',
      subtitle: 'Memposisikan generasi muda bukan sebagai objek pesuruh politik, melainkan auditor data, konten kreator, dan penggerak logistik kelurahan.',
      punchline: 'Anak muda menjadi jangkar netralitas DaraBaru: menjaga kepentingan pedagang tetap untung, hak warga terlindungi, dan data pemerintah tetap akurat.',
      content: (
        <div className="db-grid-3">
          <div className="db-card">
            <div className="db-card-header">
              <div className="db-card-icon"><Users size={18}/></div>
              <h3 className="db-card-title">Auditor & Operator Data</h3>
            </div>
            <p className="db-card-body">
              Anak-anak muda mengelola alur verifikasi data dan memastikan program bantuan terdistribusi 100% tanpa manipulasi politik praktis.
            </p>
          </div>

          <div className="db-card">
            <div className="db-card-header">
              <div className="db-card-icon"><TrendingUp size={18}/></div>
              <h3 className="db-card-title">Konten Kreator Wilayah</h3>
            </div>
            <p className="db-card-body">
              Memproduksi liputan profil UMKM, dokumentasi kegiatan lingkungan, dan melestarikan spot potensi lokal serta cagar budaya bersama pemerintah.
            </p>
          </div>

          <div className="db-card accent">
            <div className="db-card-header">
              <div className="db-card-icon"><Activity size={18}/></div>
              <h3 className="db-card-title">Logistik & Kurir Tetangga</h3>
            </div>
            <p className="db-card-body">
              Peluang penghasilan harian bagi pemuda lingkungan untuk melayani jasa titip belanja pasar tradisional dan pesanan makanan warga.
            </p>
          </div>
        </div>
      ),
    },

    // SLIDE 7
    {
      eyebrow: 'Kemitraan & Replikasi Nusantara',
      tag: 'Undangan Kolaborasi',
      title: 'Kemandirian Kelurahan: Dari Tangerang untuk Inspirasi Bali',
      subtitle: 'Menggabungkan kekuatan sosial budaya Banjar dan Desa Adat dengan platform tata kelola digital terpadu.',
      punchline: 'Di Bali kekuatan adat dan pemudanya luar biasa kuat. Bayangkan jika model kemandirian ini hidup di Banjar Bapak/Ibu. Pintu DaraBaru terbuka lebar, mari duduk bersama.',
      content: (
        <div className="db-grid-2">
          <div className="db-card">
            <div className="db-card-header">
              <div className="db-card-icon"><HeartHandshake size={18}/></div>
              <h3 className="db-card-title">Potensi Replikasi di Bali</h3>
            </div>
            <ul className="db-card-list">
              <li><strong>Sinergi dengan Banjar & Desa Adat:</strong> Penguatan kelembagaan lokal agar ekonomi pariwisata dan UMKM krama adat terlindungi.</li>
              <li><strong>Pemberdayaan Sekaa Teruna-Teruni (STT):</strong> Pemuda banjar menjadi pengelola ekosistem digital dan pelestari potensi desa.</li>
              <li><strong>Kemandirian Pangan & Kesehatan Banjar:</strong> Pemantauan gizi terpadu dan sirkulasi belanja pasar tradisional lokal.</li>
            </ul>
          </div>

          <div className="db-card accent">
            <div className="db-card-header">
              <div className="db-card-icon"><ArrowRight size={18}/></div>
              <h3 className="db-card-title">Langkah Tindak Lanjut</h3>
            </div>
            <ul className="db-card-list">
              <li><strong>Bukan Teori:</strong> Sistem telah aktif berjalan dan siap diujicobakan dalam format pilot percontohan.</li>
              <li><strong>Kemitraan Terbuka:</strong> DaraBaru menyambut baik diskusi teknis, kerja sama pelatihan kader, dan adopsi platform.</li>
              <li><strong>Mari Berdialog:</strong> Kami mengundang seluruh perwakilan LPM Bali untuk berdiskusi langsung pascapresentasi.</li>
            </ul>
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

          <div className="db-boarding-tabs">
            <button
              type="button"
              className={`db-boarding-tab ${boardingMode === 'guest' ? 'active' : ''}`}
              onClick={() => {
                setBoardingMode('guest');
                setBoardingError('');
              }}
            >
              <UserCheck size={15} />
              <span>Tamu / Peserta</span>
            </button>
            <button
              type="button"
              className={`db-boarding-tab ${boardingMode === 'admin' ? 'active' : ''}`}
              onClick={() => {
                setBoardingMode('admin');
                setBoardingError('');
              }}
            >
              <KeyRound size={15} />
              <span>Pemateri (Admin)</span>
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
                <label htmlFor="admin-pass">Password Kendali Pemateri</label>
                <input
                  id="admin-pass"
                  type="password"
                  placeholder="Masukkan password pemateri"
                  value={adminPassword}
                  onChange={(e) => setAdminPassword(e.target.value)}
                  required
                />
              </div>

              <p className="db-boarding-note">
                Mode Pemateri membuka kendali penuh navigasi slide, simulasi ekosistem, buku tamu hadir, dan daftar seluruh pertanyaan peserta.
              </p>

              {boardingError && <p className="db-boarding-error">{boardingError}</p>}

              <button type="submit" className="db-boarding-submit" disabled={boardingBusy}>
                <span>{boardingBusy ? 'Memproses...' : 'Buka Kendali Presentasi'}</span>
                <ArrowRight size={16} />
              </button>
            </form>
          )}
        </div>
      </div>
    );
  }

  const finalScale = baseScale * userZoom;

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
          onTouchStart={handleTouchStart}
          onTouchMove={handleTouchMove}
          onTouchEnd={handleTouchEnd}
          onMouseDown={handleMouseDown}
          onMouseMove={handleMouseMove}
          onMouseUp={handleMouseUp}
          onMouseLeave={handleMouseUp}
          style={{ cursor: userZoom > 1.02 ? 'grab' : 'default' }}
        >
          <div
            className="db-virtual-canvas"
            style={{
              transform: `translate(${pan.x}px, ${pan.y}px) scale(${finalScale})`,
            }}
          >
            {/* Top-right status bar inside 1280x720 canvas */}
            <div className="db-top-status">
              {/* Reference Count-Up Timer (Admin Only) */}
              {isAdmin && (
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
                  style={{ background: isLiveSession || isAdmin ? '#16a34a' : '#f59e0b' }}
                />
                <span>
                  {isAdmin
                    ? `Pemateri Aktif · ${guests.length} Tamu Hadir`
                    : isLiveSession
                    ? `Tamu: ${deckSession.name}`
                    : 'Sesi Selesai'}
                </span>
              </div>

              <button
                type="button"
                className="db-role-switch-btn"
                onClick={() => void handleLogout()}
                title={isAdmin ? 'Akhiri Sesi & Keluar' : 'Keluar / Ganti Akun'}
              >
                <LogOut size={12} />
                <span>{isAdmin ? 'Akhiri Sesi' : 'Keluar'}</span>
              </button>
            </div>

            {/* IF HOST HAS LOGGED OUT (isLiveSession === false) AND USER IS GUEST -> SHOW SESSION ENDED SCREEN */}
            {!isAdmin && !isLiveSession ? (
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
                {/* Left Arrow (ONLY VISIBLE FOR ADMIN) */}
                {isAdmin && activeTab === 'slides' && (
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

                {/* Right Arrow (ONLY VISIBLE FOR ADMIN) */}
                {isAdmin && activeTab === 'slides' && (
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
                  <div className="db-slide-content">
                    <div className="db-slide-header">
                      <div className="db-eyebrow">
                        <span>{slides[currentSlide].eyebrow}</span>
                        {slides[currentSlide].tag && (
                          <span className="db-eyebrow-tag">{slides[currentSlide].tag}</span>
                        )}
                      </div>
                      <h1 className="db-slide-title">{slides[currentSlide].title}</h1>
                      <p className="db-slide-subtitle">{slides[currentSlide].subtitle}</p>
                    </div>

                    <div className="db-slide-body">{slides[currentSlide].content}</div>

                    <div className="db-punchline-bar">
                      <strong>Poin Inti:</strong> {slides[currentSlide].punchline}
                    </div>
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
                      <div className="db-phone-frame">
                        <div className="db-phone-notch" />
                        <div className="db-phone-screen">
                          <div className="db-phone-header">
                            <div>
                              <strong style={{ fontSize: '11px', display: 'block' }}>
                                warga.darabaru.online
                              </strong>
                              <span style={{ fontSize: '9.5px', color: '#64748b' }}>
                                Kel. Cipondoh Indah
                              </span>
                            </div>
                            <span className="db-badge-green">KTP Terverifikasi</span>
                          </div>
                          <div className="db-phone-body">
                            <div
                              className="db-mini-card"
                              style={{ alignItems: 'center', textAlign: 'center', padding: '12px' }}
                            >
                              <div
                                style={{
                                  background: '#f8fafc',
                                  padding: '6px',
                                  border: '1px solid #cbd5e1',
                                  borderRadius: '6px',
                                }}
                              >
                                <QrCode size={52} color="#0f172a" />
                              </div>
                              <strong style={{ fontSize: '11px', marginTop: '6px' }}>
                                Master QR Warga
                              </strong>
                              <span style={{ fontSize: '9.5px', color: '#64748b' }}>
                                NIK 367104******0002
                              </span>
                            </div>

                            <div className="db-mini-card">
                              <div className="db-mini-row">
                                <strong style={{ fontSize: '10.5px' }}>
                                  Jadwal Posyandu Balita
                                </strong>
                                <span className="db-badge-blue">18 Nov 2026</span>
                              </div>
                              <span style={{ fontSize: '9.5px', color: '#475569' }}>
                                Posyandu Melati RW 04 · Balita Arya
                              </span>
                            </div>

                            <div className="db-mini-card">
                              <strong style={{ fontSize: '10.5px' }}>
                                Titip Belanja Pasar Cipondoh
                              </strong>
                              <span style={{ fontSize: '9.5px', color: '#475569' }}>
                                Sayur mayur & lauk segar (Komisi 5%)
                              </span>
                            </div>
                          </div>
                        </div>
                      </div>

                      {/* DEVICE 2: SMARTPHONE KADER POSYANDU */}
                      <div className="db-phone-frame" style={{ borderColor: '#0284c7' }}>
                        <div className="db-phone-notch" style={{ background: '#0284c7' }} />
                        <div className="db-phone-screen">
                          <div className="db-phone-header" style={{ background: '#f0f9ff' }}>
                            <div>
                              <strong
                                style={{ fontSize: '11px', display: 'block', color: '#0369a1' }}
                              >
                                kader.darabaru.online
                              </strong>
                              <span style={{ fontSize: '9.5px', color: '#64748b' }}>
                                Kader: Siti Rahma (RW 04)
                              </span>
                            </div>
                            <span className="db-badge-blue">Tugas Aktif</span>
                          </div>
                          <div className="db-phone-body">
                            <div
                              className="db-mini-card"
                              style={{ borderLeft: '3px solid #0284c7' }}
                            >
                              <strong style={{ fontSize: '11px', color: '#0f172a' }}>
                                Pencatatan Gizi & Balita
                              </strong>
                              <div className="db-mini-row" style={{ marginTop: '4px' }}>
                                <span>BB: 11.8 kg</span>
                                <span>TB: 87.5 cm</span>
                                <span className="db-badge-green">KMS Normal</span>
                              </div>
                            </div>

                            <div className="db-mini-card">
                              <strong style={{ fontSize: '10.5px' }}>
                                Detail Asupan Makanan
                              </strong>
                              <ul
                                style={{
                                  margin: '4px 0 0 0',
                                  paddingLeft: '14px',
                                  fontSize: '9.5px',
                                  color: '#334155',
                                }}
                              >
                                <li>Menu: Nasi Tim Hati Ayam Sayur</li>
                                <li>Dimasak di: Dapur Rumah Tangga</li>
                                <li>Juru Masak: Ibu Kandung</li>
                                <li>Proses: Rebus & Haluskan</li>
                              </ul>
                            </div>

                            <div
                              className="db-mini-card"
                              style={{ background: '#ecfdf5', borderColor: '#a7f3d0' }}
                            >
                              <div className="db-mini-row">
                                <span style={{ fontWeight: 700, color: '#065f46' }}>
                                  Insentif Kunjungan
                                </span>
                                <strong style={{ color: '#047857' }}>+Rp 15.000</strong>
                              </div>
                              <span style={{ fontSize: '9px', color: '#047857' }}>
                                Verifikasi foto & geotag tersimpan
                              </span>
                            </div>
                          </div>
                        </div>
                      </div>

                      {/* DEVICE 3: SMARTPHONE DEWAN & LPM */}
                      <div className="db-phone-frame" style={{ borderColor: '#1e293b' }}>
                        <div className="db-phone-notch" style={{ background: '#1e293b' }} />
                        <div className="db-phone-screen">
                          <div
                            className="db-phone-header"
                            style={{ background: '#0f172a', borderBottomColor: '#1e293b' }}
                          >
                            <div>
                              <strong
                                style={{ fontSize: '11px', display: 'block', color: '#ffffff' }}
                              >
                                dewan.darabaru.online
                              </strong>
                              <span style={{ fontSize: '9.5px', color: '#94a3b8' }}>
                                Kendali Dewan & LPM
                              </span>
                            </div>
                            <span
                              className="db-badge-blue"
                              style={{ background: '#1e293b', color: '#38bdf8' }}
                            >
                              Live Pantau
                            </span>
                          </div>
                          <div className="db-phone-body">
                            <div
                              style={{
                                display: 'grid',
                                gridTemplateColumns: '1fr 1fr 1fr',
                                gap: '6px',
                              }}
                            >
                              <div
                                className="db-metric-box"
                                style={{ padding: '7px 4px', textAlign: 'center' }}
                              >
                                <span className="db-metric-value" style={{ fontSize: '14px' }}>
                                  512
                                </span>
                                <span className="db-metric-label" style={{ fontSize: '8px' }}>
                                  UMKM Aktif
                                </span>
                              </div>
                              <div
                                className="db-metric-box"
                                style={{ padding: '7px 4px', textAlign: 'center' }}
                              >
                                <span className="db-metric-value" style={{ fontSize: '14px' }}>
                                  99.2%
                                </span>
                                <span className="db-metric-label" style={{ fontSize: '8px' }}>
                                  Tepat NIK
                                </span>
                              </div>
                              <div
                                className="db-metric-box"
                                style={{ padding: '7px 4px', textAlign: 'center' }}
                              >
                                <span
                                  className="db-metric-value"
                                  style={{ fontSize: '14px', color: '#16a34a' }}
                                >
                                  1.8%
                                </span>
                                <span className="db-metric-label" style={{ fontSize: '8px' }}>
                                  Stunting
                                </span>
                              </div>
                            </div>

                            <div className="db-mini-card">
                              <strong style={{ fontSize: '10.5px' }}>
                                Penyaluran Program Pangan
                              </strong>
                              <div className="db-mini-row" style={{ fontSize: '9.5px' }}>
                                <span>Kupon Beras RW 01–06</span>
                                <span className="db-badge-green">100% Tuntas</span>
                              </div>
                              <div
                                style={{
                                  background: '#e2e8f0',
                                  height: '6px',
                                  borderRadius: '4px',
                                  overflow: 'hidden',
                                  marginTop: '2px',
                                }}
                              >
                                <div
                                  style={{
                                    background: '#0284c7',
                                    width: '100%',
                                    height: '100%',
                                  }}
                                />
                              </div>
                              <span style={{ fontSize: '9px', color: '#64748b' }}>
                                0% Kebocoran · Cair ke Warung Mitra RW
                              </span>
                            </div>

                            <div className="db-mini-card">
                              <div className="db-mini-row">
                                <strong style={{ fontSize: '10.5px' }}>
                                  Suara & Kritik Warga
                                </strong>
                                <span className="db-badge-blue">Terbuka</span>
                              </div>
                              <p
                                style={{
                                  fontSize: '9.5px',
                                  color: '#475569',
                                  margin: 0,
                                  lineHeight: 1.4,
                                }}
                              >
                                "Jadwal posyandu dan gizi anak kini transparan lewat HP tanpa kartu manual."
                              </p>
                            </div>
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
          {isAdmin ? (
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

          <div className="db-dock-divider" />

          {/* ZOOM CONTROLS FOR BOTH GUEST & ADMIN */}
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
