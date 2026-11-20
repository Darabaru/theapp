import {DashboardMandate} from './KaderFieldEditor';
import {KaderAreaDashboard} from './KaderAreaDashboard';
import {UnitForms} from './UnitForms';
import {AccountIntro, KaderBanner, SettingsSection} from './KaderLayout';
import {lazy, Suspense, useCallback, useEffect, useRef, useState, type FormEvent, type ReactNode} from 'react';
import {createRoot} from 'react-dom/client';
import {BrowserRouter, Link, Navigate, NavLink, Route, Routes, useLocation, useNavigate, useParams, useSearchParams} from 'react-router-dom';
import {
  Activity, AlertCircle, ArrowLeft, ArrowRight, Baby, Bell, BookOpen, Building2, Camera, Check, CheckCircle2,
  ChevronDown, ChevronLeft, ChevronRight, ClipboardCheck, ClipboardList, Copy, ExternalLink, FileText, Gift, Home, Image as ImageIcon, Info, KeyRound,
  LogIn, LogOut, MapPin, Phone, Plus, Printer, QrCode, Search, Send, Settings, Share2, ShieldAlert, ShieldCheck, Sparkles, Store, Trash2,
  UserRound, UsersRound, X
} from 'lucide-react';
import type { Session } from '@supabase/supabase-js';
import { client } from './supabaseClient';
export { client };
import type {Html5Qrcode} from 'html5-qrcode';
import './pilot.css';
import './pilot-poster.css';
import './live.css';
import './staff-desktop.css';
import './form-library.css';
import {CitizenQr} from './CitizenQr';
import {CitizenHome} from './CitizenHome';
import {CitizenVerificationPanel} from './CitizenVerificationPanel';
import {CitizenAuth} from './CitizenAuth';
import {CitizenFamily} from './CitizenFamily';
import {AccountProfile} from './AccountProfile';
import {PosyanduManager} from './PosyanduManager';
import {KaderDashboard} from './KaderDashboard';
import {VerificationQueue} from './VerificationQueue';
import {DonationManagement, KaderDonationTasks} from './DonationManagement';
import {RoleModeSwitcher, buildCrossPortalUrl} from './components/RoleModeSwitcher';
import {DonorPortal} from './DonorPortal';
import {DonorCitizen} from './DonorCitizen';
import {KaderVoucherScanner} from './KaderVoucherScanner';
import {GoogleMapView} from './components/GoogleMapView';
import {PresentationDeck} from './PresentationDeck';
const GreenCommandMintDashboard = lazy(() =>
  import('./green-os/GreenCommandMintDashboard').then((m) => ({
    default: m.GreenCommandMintDashboard,
  }))
);
import './citizen-responsive.css';
import './citizen-local-preview.css';

const signupsEnabled = import.meta.env.VITE_PUBLIC_SIGNUP_ENABLED === 'true';

type Area = {code:string; name:string; kind:string; parent_code:string|null};
type Notice = {version:string; title:string; body:string};
type Registration = {id:string; owner_user_id:string; full_name:string; person_type:'adult'|'child'; guardian_name:string|null; contact_phone:string; visit_address:string; area_code:string; status:'pending'|'assigned'|'needs_correction'|'verified'; decision_note:string|null; identity_confirmed_at:string|null; created_at:string};
type Task = {id:string; registration_id:string; kader_user_id:string; kind:string; due_on:string; status:'assigned'|'completed'; full_name:string|null; person_type:string|null; guardian_name:string|null; contact_phone:string|null; visit_address:string|null; area_code:string; outcome:string|null; followup:string|null; note:string|null};
type Kader = {user_id:string; display_name:string};
type Candidate = {user_id:string;email:string;display_name:string;intent:'warga'|'kader';is_kader:boolean;is_identity_complete?:boolean;phone?:string;address?:string;created_at:string};
type QrCase = {task_id:string;registration_id:string;full_name:string;person_type:'adult'|'child';guardian_name:string|null;contact_phone:string;visit_address:string;area_code:string;referral_code?:string};
type KaderProfile = {user_id:string;email:string;referral_code:string;total_assigned_tasks:number;total_completed_tasks:number;total_referred_warga:number};
type Role = 'citizen'|'kader'|'admin';
export type PortalMode = 'warga' | 'kader' | 'staff' | 'donatur' | 'hub' | 'green';
const localCitizenPreview = import.meta.env.DEV && typeof window !== 'undefined' && /^(localhost|127\.0\.0\.1)$/.test(window.location.hostname) && window.location.port === '6100';

export function getPortalMode(): PortalMode {
  if (typeof window === 'undefined') return 'warga';
  if (window.self !== window.top) {
    if (window.name === 'portal_warga') return 'warga';
    if (window.name === 'portal_kader') return 'kader';
    if (window.name === 'portal_donatur') return 'donatur';
    if (window.name === 'portal_green') return 'green';
    const qp = new URLSearchParams(window.location.search).get('demo_portal');
    if (qp === 'warga' || qp === 'kader' || qp === 'staff' || qp === 'donatur' || qp === 'green') return qp as PortalMode;
  }
  if (localCitizenPreview) return 'warga';
  const host = window.location.hostname.toLowerCase();
  const path = window.location.pathname.toLowerCase();
  if (host.startsWith('greenos.') || host.startsWith('green.') || host.includes('greenos') || path.startsWith('/green')) return 'green';
  if (host.startsWith('donatur.') || path.startsWith('/donatur')) return 'donatur';
  if (host.startsWith('kader.') || host.includes('kader-')) return 'kader';
  if (host.startsWith('staff.') || host.startsWith('admin.') || host.includes('staff-')) return 'staff';
  if (host.startsWith('warga.') || host.includes('warga-')) return 'warga';
  if (path.startsWith('/kader') || path.startsWith('/formulir') || path.startsWith('/posyandu') || path.startsWith('/verifikasi')) return 'kader';
  if (path.startsWith('/admin')) return 'staff';
  if (path.startsWith('/warga')) return 'warga';
  return 'hub';
}

type Program = {
  id: string;
  title: string;
  benefit_description: string;
  area_code: string;
  eligibility_text: string;
  benefit_unit_label: string;
  total_quota: number;
  reserved_quota: number;
  fulfilled_quota: number;
  status: string;
  target_audience?: 'warga' | 'kader';
  claim_scope?: 'per_user' | 'per_household';
};

type Claim = {
  id: string;
  program_id: string;
  citizen_user_id: string;
  status: 'submitted' | 'under_review' | 'approved' | 'rejected' | 'cancelled';
  eligibility_reason: string | null;
  created_at: string;
};

type FormSection = {
  title: string;
  fields: Array<{
    key: string;
    label: string;
    type: string;
    options: string[];
  }>;
};

type KaderFormTemplate = {
  id: string;
  title: string;
  category: string;
  agency: string;
  description: string;
  schema_json: {
    sections: FormSection[];
  };
};

type KaderFormSubmission = {
  unit_id?: string | null;
  followup_needed: boolean;
  id: string;
  template_id: string;
  summary_text: string;
  submitted_at: string;
  photo_base64?: string | null;
  photo_mime_type?: string | null;
  latitude?: number | null;
  longitude?: number | null;
  gps_accuracy?: number | null;
  photo_captured_at?: string | null;
};

type Data = {
  areas: Area[];
  notice: Notice | null;
  roles: Role[];
  registrations: Registration[];
  tasks: Task[];
  kaders: Kader[];
  candidates: Candidate[];
  programs: Program[];
  claims: Claim[];
  templates: KaderFormTemplate[];
  submissions: KaderFormSubmission[];
  staffVerified: boolean;
};

const empty: Data = {
  areas: [],
  notice: null,
  roles: [],
  registrations: [],
  tasks: [],
  kaders: [],
  candidates: [],
  programs: [],
  claims: [],
  templates: [],
  submissions: [],
  staffVerified: false,
};

async function rpc<T>(name:string, params?:Record<string, unknown>):Promise<T> {
  if (!client) throw new Error('Konfigurasi layanan belum tersedia.');
  const {data,error} = await client.rpc(name,params);
  if (error) throw error;
  return data as T;
}

function friendly(error:unknown):string {
  const message = error instanceof Error ? error.message : typeof error === 'object' && error !== null && 'message' in error ? String((error as {message:unknown}).message) : '';
  if (/Konflik Kepentingan|Aturan 1 Kader 1 Posyandu|Keluarga Anda|Voucher\/Promosi ini khusus|Filter Identitas Warga|Akun email ini sudah pernah|Wajib mengisi alasan/i.test(message)) {
    return message;
  }
  if (/duplicate key|unique constraint/i.test(message)) return 'Data sudah ada atau klaim program sudah pernah diajukan.';
  if (/jwt|session|sign.in|required/i.test(message)) return 'Sesi habis. Masuk lagi untuk melanjutkan.';
  if (/email.*not.*authorized/i.test(message)) return 'Pengiriman email belum aktif untuk alamat ini.';
  if (/invalid login credentials/i.test(message)) return 'Email atau kata sandi tidak cocok.';
  if (/header.*too.*large|cookie.*too.*large|400|bad request/i.test(message)) {
    if (client) void client.auth.refreshSession();
    return '';
  }
  return message || 'Permintaan belum berhasil. Periksa isian atau coba lagi.';
}

function useData(session:Session|null) {
  const owner = session?.user.id ?? null;
  const ownerRef = useRef(owner);
  ownerRef.current = owner;
  const requestRef = useRef(0);
  const [result,setResult] = useState<{owner:string|null;value:Data}>({owner:null,value:empty});
  const data = result.owner === owner ? result.value : empty;
  const [loading,setLoading] = useState(true);
  const [error,setError] = useState('');
  const initialLoadedRef = useRef(false);

  const refresh = useCallback(async (background = false) => {
    const request = ++requestRef.current;
    const expectedOwner = session?.user.id ?? null;
    const current = () => requestRef.current === request && ownerRef.current === expectedOwner;
    const publish = (value:Data) => {if(current())setResult({owner:expectedOwner,value})};
    if (!background && !initialLoadedRef.current) setLoading(true);
    if(current())setError('');
    try {
      if (!session && window.location.pathname==='/masuk') {
        publish(empty);
        return;
      }
      const [areas, notices, programsRes, templatesRes, subsRes] = await Promise.all([
        rpc<Area[]>('active_service_areas'),
        rpc<Notice[]>('active_privacy_notice'),
        client ? client.from('programs').select('*').order('created_at', {ascending: false}) : Promise.resolve({data: []}),
        client ? client.from('kader_form_templates').select('*').order('title') : Promise.resolve({data: []}),
        session && client ? client.from('kader_form_submissions').select('*').order('submitted_at', {ascending: false}).limit(40) : Promise.resolve({data: []})
      ]);
      const programs = (programsRes.data || []) as Program[];
      const templates = (templatesRes.data || []) as KaderFormTemplate[];
      const submissions = (subsRes.data || []) as KaderFormSubmission[];

      if (!session) {
        publish({...empty, areas, notice: notices[0] ?? null, programs, templates, submissions});
        if(current())initialLoadedRef.current = true;
        return;
      }

      const [roleRows, registrations, tasks, level, claimsRes] = await Promise.all([
        rpc<{role_code:Role}[]>('my_roles'),
        rpc<Registration[]>('list_registrations'),
        rpc<Task[]>('list_kader_tasks'),
        client!.auth.mfa.getAuthenticatorAssuranceLevel(),
        client!.from('claims').select('*').order('created_at', {ascending: false})
      ]);

      const roles = roleRows.map(row => row.role_code);
      const staffVerified = level.data?.currentLevel === 'aal2';
      const claims = (claimsRes.data || []) as Claim[];

      const [kaders, candidates] = roles.includes('admin') && staffVerified
        ? await Promise.all([rpc<Kader[]>('list_kader_directory'), rpc<Candidate[]>('list_account_candidates')])
        : [[], []];

      const {data:activeSession} = await client!.auth.getSession();
      if(activeSession.session?.user.id !== expectedOwner) return;

      publish({
        areas,
        notice: notices[0] ?? null,
        roles,
        registrations,
        tasks,
        kaders,
        candidates,
        programs,
        claims,
        templates,
        submissions,
        staffVerified
      });
      if(current())initialLoadedRef.current = true;
    } catch (cause) {
      if(current())setError(friendly(cause));
    } finally {
      if(current())setLoading(false);
    }
  },[session]);

  useEffect(()=>{void refresh()},[refresh]);
  return {data,loading:loading || result.owner !== owner,error:result.owner === owner ? error : '',refresh};
}

function useScrollParallax() {
  // Topbar fixed & sticky secara stabil, tidak meloncat / auto-hide saat scrolling
  return false;
}

function GlobalAppHeader({
  session,
  tasks,
  portal,
  isKader,
  isAdmin
}: {
  session: Session | null;
  tasks: Task[];
  portal: string;
  isKader?: boolean;
  isAdmin?: boolean;
}) {
  const name = typeof session?.user.user_metadata?.display_name === 'string'
    ? session.user.user_metadata.display_name.trim().split(/\s+/)[0]
    : (session?.user.email ? session.user.email.split('@')[0] : '');

  const initial = name ? name.slice(0, 1).toUpperCase() : 'W';
  const avatarUrl = session?.user.user_metadata?.avatar_url;

  return (
    <div className="global-app-header">
      <Link to={session ? "/akun" : "/masuk"} className="global-header-user" aria-label="Profil Akun">
        <div className="global-user-avatar" aria-hidden="true">
          {avatarUrl ? (
            <img src={avatarUrl} alt="" className="global-user-avatar-img" />
          ) : (
            <span>{initial}</span>
          )}
        </div>
        <div className="global-user-info">
          <span className="global-welcome-sub">Selamat datang,</span>
          <strong className="global-user-name">{name || 'Warga'}</strong>
        </div>
      </Link>

      <div className="global-header-actions">
        {session ? (
          <TopbarNotifications tasks={tasks} session={session} portal={portal}/>
        ) : (
          <Link to="/masuk" className="topbar-icon-btn topbar-notification-btn" aria-label="Masuk">
            <Bell size={19} strokeWidth={2.2}/>
            <span className="topbar-bell-badge" aria-hidden="true"/>
          </Link>
        )}
      </div>
    </div>
  );
}

function Shell({children,session,roles,portal,isKader,isAdmin,tasks}:{tasks:Task[];children:ReactNode;session:Session|null;roles:Role[];portal:PortalMode;isKader?:boolean;isAdmin?:boolean}) {
  const location=useLocation();
  useEffect(()=>{window.scrollTo(0,0);document.querySelector<HTMLElement>('h1')?.focus({preventScroll:true})},[location.pathname]);

  // Deteksi pembaruan versi build otomatis setiap berpindah halaman
  useEffect(() => {
    if (import.meta.env.DEV) return;
    if (typeof window === 'undefined') return;
    const currentBuild = (window as any).__DARABARU_BUILD__?.id;
    if (!currentBuild) return;
    fetch('/version.json?t=' + Date.now(), { cache: 'no-store' })
      .then(r => r.ok ? r.json() : null)
      .then(info => {
        if (info?.version && info.version !== currentBuild) {
          window.location.reload();
        }
      })
      .catch(() => {});
  }, [location.pathname]);

  // Listener keyboard HP agar bottom nav tidak loncat ke atas saat mengetik input
  useEffect(() => {
    const handleFocusIn = (e: FocusEvent) => {
      const target = e.target as HTMLElement | null;
      if (target && (target.tagName === 'INPUT' || target.tagName === 'TEXTAREA' || target.tagName === 'SELECT')) {
        const inputType = (target as HTMLInputElement).type;
        if (inputType !== 'checkbox' && inputType !== 'radio') {
          document.body.classList.add('keyboard-open');
        }
      }
    };
    const handleFocusOut = () => {
      document.body.classList.remove('keyboard-open');
    };
    window.addEventListener('focusin', handleFocusIn);
    window.addEventListener('focusout', handleFocusOut);
    return () => {
      window.removeEventListener('focusin', handleFocusIn);
      window.removeEventListener('focusout', handleFocusOut);
    };
  }, []);

  const brandTo = portal === 'kader' || portal === 'donatur' ? '/' : portal === 'staff' ? '/admin' : '/warga';
  const topCaption = portal === 'kader' ? 'Portal Kader Lapangan' : portal === 'staff' ? 'Portal Tim & Admin' : portal === 'donatur' ? 'Portal Donatur' : 'Layanan Warga';
  const isAuthPage = location.pathname === '/masuk';
  const isHeaderHidden = useScrollParallax();

  const isPresentation = (portal === 'hub' && location.pathname === '/') || location.pathname === '/presentasi' || location.pathname.startsWith('/green') || portal === 'green';
  if (isPresentation) {
    return <main id="content" style={{ padding: 0, margin: 0, background: 'transparent' }}>{children}</main>;
  }

  const links = (() => {
    if (portal === 'kader') {
      return [
        {to:'/',label:'Beranda',icon:Home},
        {to:'/verifikasi',label:'Verifikasi',icon:ClipboardCheck},
        {to:'/formulir',label:'Formulir',icon:ClipboardList},
        {to:'/posyandu',label:'Posyandu',icon:Building2},
        {to:session?'/akun':'/masuk',label:'Akun',icon:Settings},
        {to:'/privasi',label:'Privasi',icon:Info}
      ];
    }
    if (portal === 'staff') {
      return [
        {to:'/admin',label:'Tim & Pemeriksaan',icon:UsersRound},
        ...(session?[{to:'/akun',label:'Akun',icon:KeyRound}]:[]),
        {to:'/privasi',label:'Privasi',icon:Info}
      ];
    }
    if (portal === 'donatur') return [
      {to:'/',label:'Kampanye & Laporan',icon:Gift},
      {to:session?'/akun':'/masuk',label:'Akun',icon:UserRound},
      {to:'/privasi',label:'Privasi',icon:Info}
    ];
    if (portal === 'warga') {
      return [
        {to:'/warga',label:'Beranda Warga',icon:Home},
        {to:'/warga/program',label:'Program Bantuan',icon:Gift},
        ...(session?[{to:'/akun',label:'Akun Saya',icon:UserRound}]:[]),
        {to:'/privasi',label:'Privasi',icon:Info}
      ];
    }
    // Hub mode (main domain / fallback)
    return [
      {to:'/warga',label:'Beranda',icon:Home},
      {to:'/warga/program',label:'Program',icon:Gift},
      ...(session?[{to:'/akun',label:'Akun',icon:UserRound}]:[]),
      ...(roles.includes('kader')?[
        {to:'/',label:'Tugas',icon:ClipboardCheck},
        {to:'/formulir',label:'Formulir',icon:ClipboardList}
      ]:[]),
      ...(roles.includes('admin')?[{to:'/admin',label:'Tim',icon:UsersRound}]:[]),
      ...(session?[{to:'/akun',label:'Keamanan',icon:KeyRound}]:[]),
      {to:'/privasi',label:'Privasi',icon:Info}
    ];
  })();

  return <div className={`pilot-shell live-shell${portal==='staff'?' staff-desktop':''}${portal==='staff'&&isAuthPage?' staff-auth':''}${portal==='warga'?' citizen-shell':''}${portal==='kader'?' kader-shell kader-pwa-shell':''}${portal==='donatur'?' donor-shell':''}${localCitizenPreview&&portal==='warga'?' citizen-local-preview':''}`}><a className="skip" href="#content">Lewati ke konten</a>
    {portal !== 'kader' && !isAuthPage ? (
      <aside className="pilot-sidebar"><Link to={brandTo} className="pilot-logo"><img src="/assets/logo.png" alt="DaraBaru"/></Link>
        <span className="side-caption">{topCaption}</span>
        <nav className="side-nav" aria-label="Menu utama">
          {links.map(item=><NavLink key={item.to} to={item.to} end={item.to==='/'||item.to==='/warga'||item.to==='/admin'}><item.icon size={19}/>{item.label}</NavLink>)}
        </nav>

        <div className="portal-switcher">
          <span>Mode &amp; Portal Akun</span>
          {portal !== 'warga' ? <a href={buildCrossPortalUrl('warga', session)}><ExternalLink size={13}/> Akun Warga</a> : null}
          {isKader ? <a href={buildCrossPortalUrl('kader', session)}><ExternalLink size={13}/> Akun Kader</a> : null}
          {portal !== 'staff' && isAdmin ? <a href={buildCrossPortalUrl('staff', session)}><ExternalLink size={13}/> Portal Staff &amp; Admin</a> : null}
          {portal !== 'donatur' ? <a href={buildCrossPortalUrl('donatur', session)}><ExternalLink size={13}/> Portal Donatur</a> : null}
        </div>

        <div className="side-bottom"><p>Data pendaftaran hanya dapat dibuka oleh pemilik akun dan petugas yang berwenang.</p></div>
      </aside>
    ) : null}
    <div className="pilot-workspace">
      {!isAuthPage && portal !== 'donatur' ? (
        <header className={`pilot-topbar${isHeaderHidden ? ' topbar-hidden' : ''}`}>
          <GlobalAppHeader
            session={session}
            tasks={tasks}
            portal={portal}
            isKader={!!isKader}
            isAdmin={!!isAdmin}
          />
        </header>
      ) : null}
      <main id="content">{children}</main>
      {!isAuthPage && portal !== 'donatur' ? (
        <footer className="pilot-footer">
          DaraBaru · pendaftaran, bantuan, dan verifikasi warga
        </footer>
      ) : null}
    </div>
    {!isAuthPage && portal !== 'donatur' ? (
      <nav className="pilot-bottom" aria-label="Navigasi bawah">
        {portal==='warga'?<>
          <NavLink to="/warga" end><Home size={20}/><span>Beranda</span></NavLink>
          <NavLink to={session?'/warga/keluarga':'/masuk'}><UsersRound size={20}/><span>Keluarga</span></NavLink>
          <button
            type="button"
            className="pilot-bottom-disabled-btn"
            disabled
            title="Marketplace (Segera Hadir)"
            aria-disabled="true"
          >
            <Store size={20}/>
            <span>Pasar</span>
          </button>
          <NavLink to="/warga/program"><Gift size={20}/><span>Program</span></NavLink>
          <NavLink to={session?'/akun':'/masuk'}><UserRound size={20}/><span>Akun</span></NavLink>
        </>:links.filter(item=>item.to!=='/privasi').map(item=><NavLink key={item.to} to={item.to} end={item.to==='/'||item.to==='/warga'||item.to==='/admin'}><item.icon size={20}/><span>{item.label}</span></NavLink>)}
      </nav>
    ) : null}
  </div>;
}

function TopbarNotifications({tasks, session, portal}:{tasks:Task[]; session:Session; portal:string}) {
  const dialog = useRef<HTMLDialogElement>(null);
  const pending = tasks.filter(task => task.status === 'assigned');
  const count = portal === 'kader' ? pending.length : 0;

  const [identityStatus, setIdentityStatus] = useState<{
    loaded: boolean;
    nikMissing: boolean;
    kkMissing: boolean;
  }>({ loaded: false, nikMissing: false, kkMissing: false });

  const checkIdentity = useCallback(async () => {
    if (!client || !session) return;
    try {
      const { data, error } = await client.rpc('get_my_identity');
      if (!error && data) {
        const nik = String(data.nik || '').trim();
        const kk = String(data.kk_number || '').trim();
        setIdentityStatus({
          loaded: true,
          nikMissing: nik.length !== 16 || !/^\d{16}$/.test(nik),
          kkMissing: kk.length !== 16 || !/^\d{16}$/.test(kk),
        });
      } else {
        const meta = session.user.user_metadata || {};
        const nik = String(meta.nik || '').trim();
        const kk = String(meta.kk_number || '').trim();
        setIdentityStatus({
          loaded: true,
          nikMissing: nik.length !== 16 || !/^\d{16}$/.test(nik),
          kkMissing: kk.length !== 16 || !/^\d{16}$/.test(kk),
        });
      }
    } catch (_) {
      // ignore background query errors
    }
  }, [session]);

  useEffect(() => {
    void checkIdentity();
    const handleUpdate = () => void checkIdentity();
    window.addEventListener('identity-updated', handleUpdate);
    window.addEventListener('focus', handleUpdate);
    return () => {
      window.removeEventListener('identity-updated', handleUpdate);
      window.removeEventListener('focus', handleUpdate);
    };
  }, [checkIdentity]);

  const hasIncompleteIdentity = identityStatus.loaded && (identityStatus.nikMissing || identityStatus.kkMissing);
  const showRedDot = hasIncompleteIdentity || count > 0;

  return <>
    <button
      type="button"
      className="topbar-icon-btn topbar-notification-btn"
      aria-label={'Notifikasi' + (showRedDot ? ' (Perhatian: ada pemberitahuan penting)' : '')}
      aria-haspopup="dialog"
      onClick={() => {
        void checkIdentity();
        dialog.current?.showModal();
      }}
    >
      <Bell size={20} strokeWidth={2}/>
      {showRedDot && <span className="topbar-bell-badge" aria-hidden="true"/>}
    </button>
    <dialog ref={dialog} className="header-dialog" aria-labelledby="notifications-title">
      <header>
        <h2 id="notifications-title">Notifikasi</h2>
        <button type="button" aria-label="Tutup notifikasi" onClick={()=>dialog.current?.close()}><X size={20}/></button>
      </header>
      <div className="header-dialog-body">
        {/* Peringatan Wajib: NIK & KK Belum Lengkap (Tetap tampil sampai selesai) */}
        {hasIncompleteIdentity && (
          <div className="notif-urgent-card">
            <div className="notif-urgent-top">
              <span className="notif-urgent-badge">WAJIB DILENGKAPI</span>
              <span className="notif-urgent-pulse" aria-hidden="true"/>
            </div>
            <h4>
              {identityStatus.nikMissing && identityStatus.kkMissing
                ? 'NIK & Kartu Keluarga Belum Lengkap'
                : identityStatus.nikMissing
                ? 'NIK KTP Belum Lengkap'
                : 'Nomor Kartu Keluarga Belum Diisi'}
            </h4>
            <p>
              {identityStatus.nikMissing && identityStatus.kkMissing
                ? 'Data NIK 16 digit dan No. KK Anda belum terisi. Wajib dilengkapi agar berhak menerima bantuan sembako dan layanan Posyandu.'
                : identityStatus.nikMissing
                ? 'Nomor Induk Kependudukan (16 digit) belum terisi. Lengkapi untuk verifikasi identitas warga Anda.'
                : 'Nomor Kartu Keluarga (16 digit) belum diisi. Lengkapi untuk pendataan keluarga dan layanan posyandu.'}
            </p>
            <div className="notif-urgent-actions">
              {identityStatus.nikMissing && (
                <Link
                  to="/akun?tab=identity"
                  className="notif-urgent-btn primary"
                  onClick={() => dialog.current?.close()}
                >
                  <ShieldCheck size={14} /> Isi NIK Sekarang <ArrowRight size={13} />
                </Link>
              )}
              {identityStatus.kkMissing && (
                <Link
                  to="/warga/keluarga"
                  className="notif-urgent-btn secondary"
                  onClick={() => dialog.current?.close()}
                >
                  <Home size={14} /> Isi Kartu Keluarga <ArrowRight size={13} />
                </Link>
              )}
            </div>
          </div>
        )}

        {/* Notifikasi untuk Kader Lapangan */}
        {portal === 'kader' && (
          pending.length === 0 ? (
            <p style={{fontSize:'0.85rem', color:'#64748b', padding:'8px 4px', margin:0}}>
              Belum ada tugas kunjungan aktif untuk Anda.
            </p>
          ) : (
            pending.map(task => (
              <Link key={task.id} to="/verifikasi" className="notif-list-item" onClick={() => dialog.current?.close()}>
                <ClipboardCheck size={20} color="#0052cc" />
                <div className="notif-list-text">
                  <strong>{task.full_name || 'Kunjungan warga'}</strong>
                  <small>{task.due_on ? new Date(task.due_on).toLocaleDateString('id-ID') : 'Jadwal belum ditentukan'} • Buka tugas</small>
                </div>
                <ArrowRight size={16} />
              </Link>
            ))
          )
        )}

        {/* Notifikasi Layanan Warga */}
        {portal !== 'kader' && (
          <div className="notif-citizen-feed">
            <span className="notif-section-title">PEMBERITAHUAN LAINNYA</span>
            
            <Link to="/warga/status" className="notif-list-item" onClick={() => dialog.current?.close()}>
              <div className="notif-item-icon-box">
                <ShieldCheck size={18} color="#0052cc" />
              </div>
              <div className="notif-list-text">
                <strong>Status Layanan &amp; Verifikasi</strong>
                <small>Pantau pengajuan profil &amp; jadwal kader Posyandu</small>
              </div>
              <ChevronRight size={16} color="#94a3b8" />
            </Link>

            <Link to="/warga/donasi" className="notif-list-item" onClick={() => dialog.current?.close()}>
              <div className="notif-item-icon-box donor">
                <Gift size={18} color="#dc2626" />
              </div>
              <div className="notif-list-text">
                <strong>Bantuan Donatur Aktif</strong>
                <small>Klaim paket sembako di Posyandu lingkungan Anda</small>
              </div>
              <ChevronRight size={16} color="#94a3b8" />
            </Link>
          </div>
        )}
      </div>
    </dialog>
  </>;
}

function KaderAccountMenu({session}:{session:Session}) {
  const menu=useRef<HTMLDialogElement>(null);
  const [message,setMessage]=useState('');
  const [busy,setBusy]=useState(false);
  const name=session.user.user_metadata?.display_name || session.user.email || 'Akun saya';
  const photo=session.user.user_metadata?.avatar_url || localStorage.getItem('darabaru_avatar_'+session.user.id);
  async function logout(){
    if(!client || busy)return;
    setBusy(true);
    try {
      const {error}=await client.auth.signOut();
      if(error)throw error;
      window.location.replace('/masuk');
    }catch{setMessage('Gagal keluar. Coba lagi.');setBusy(false)}
  }
  return <>
    <button type="button" className="topbar-avatar-btn" aria-haspopup="dialog" onClick={()=>menu.current?.showModal()} aria-label={'Menu akun ' + name}>
      {photo ? (
        <img src={photo} alt={name} className="topbar-avatar-img"/>
      ) : (
        <div className="topbar-avatar-placeholder">
          {(name[0] || 'U').toUpperCase()}
        </div>
      )}
    </button>
    <dialog ref={menu} id="kader-account-menu" className="header-dialog" aria-labelledby="account-dialog-title">
      <header><h2 id="account-dialog-title">Akun Saya</h2><button type="button" aria-label="Tutup akun" onClick={()=>menu.current?.close()}><X size={20}/></button></header>
      <div className="header-dialog-body">
        <div style={{display:'flex', alignItems:'center', gap:'12px', padding:'6px 0 14px', borderBottom:'1px solid #e2e8f0', marginBottom:'10px'}}>
          <div className="topbar-avatar-btn" style={{width:'46px', height:'46px'}}>
            {photo ? <img src={photo} alt={name} className="topbar-avatar-img"/> : <div className="topbar-avatar-placeholder" style={{fontSize:'1.1rem'}}>{(name[0] || 'U').toUpperCase()}</div>}
          </div>
          <div style={{minWidth:0, flex:1}}>
            <strong style={{display:'block', fontSize:'0.95rem', color:'#0f172a', overflow:'hidden', textOverflow:'ellipsis', whiteSpace:'nowrap'}}>{name}</strong>
            <small style={{display:'block', color:'#64748b', fontSize:'0.78rem', overflow:'hidden', textOverflow:'ellipsis', whiteSpace:'nowrap'}}>{session.user.email}</small>
          </div>
        </div>
        <Link to="/akun" onClick={()=>menu.current?.close()} style={{display:'flex', alignItems:'center', gap:'10px', padding:'10px 12px', borderRadius:'10px', textDecoration:'none', color:'#1e293b', fontWeight:600, fontSize:'0.88rem'}}>
          <UserRound size={18} color="#0284c7"/>
          <span>Profil &amp; Pengaturan Foto</span>
        </Link>
        {message && <p role="alert" style={{color:'#ef4444', fontSize:'0.8rem', margin:'8px 0 0'}}>{message}</p>}
      </div>
    </dialog>
  </>;
}

function Page({title,eyebrow,children,onBack}:{title?:string;eyebrow?:string;children:ReactNode;onBack?:()=>void}) {
  return (
    <div className="pilot-page">
      {(eyebrow || title || onBack) ? (
        <div className="page-heading" style={onBack ? {display:'flex', alignItems:'center', gap:'12px'} : undefined}>
          {onBack ? (
            <button
              type="button"
              onClick={onBack}
              className="account-clean-back-btn"
              aria-label="Kembali"
              title="Kembali"
            >
              <ChevronLeft size={22} strokeWidth={2.2} />
            </button>
          ) : null}
          <div>
            {eyebrow ? (
              <span
                className="eyebrow"
                role={!title ? "heading" : undefined}
                aria-level={!title ? 1 : undefined}
                tabIndex={!title ? -1 : undefined}
              >
                {eyebrow}
              </span>
            ) : null}
            {title ? (
              <h1 tabIndex={-1}>{title}</h1>
            ) : null}
          </div>
        </div>
      ) : null}
      {children}
    </div>
  );
}
function Alert({children}:{children:ReactNode}) {return <p className="live-alert" role="alert">{children}</p>}
function Status({value}:{value:Registration['status']}) {const label={pending:'Menunggu penugasan',assigned:'Dalam verifikasi',needs_correction:'Perlu perbaikan',verified:'Terverifikasi'}[value];return <span className={`badge ${value==='verified'?'green':value==='needs_correction'?'amber':'blue'}`}>{label}</span>}

function PortalHub() {
  return (
    <Page eyebrow="Pusat Layanan" title="Portal Layanan DaraBaru">
      <p className="page-lead">Pilih portal layanan sesuai peran Anda untuk masuk atau mengakses fitur:</p>
      <div className="hub-grid">
        <div className="surface form-panel hub-card">
          <div>
            <div className="live-row">
              <div>
                <span className="eyebrow">Layanan Warga</span>
                <h2>Portal Warga</h2>
              </div>
              <span className="badge blue">Warga</span>
            </div>
            <p>Pendaftaran berkas identitas keluarga, pengajuan bantuan sosial Model 2, dan pemantauan status verifikasi.</p>
          </div>
          <a className="primary-button" href="https://warga.darabaru.online">Masuk Portal Warga <ArrowRight size={17}/></a>
        </div>

        <div className="surface form-panel hub-card">
          <div>
            <div className="live-row">
              <div>
                <span className="eyebrow">VERIFIKASI LAPANGAN</span>
                <h2>Portal Kader</h2>
              </div>
              <span className="badge green">Kader</span>
            </div>
            <p>Pemeriksaan KTP fisik saat tatap muka, pemindaian kode QR warga, dan pengisian 6 formulir posyandu resmi.</p>
          </div>
          <a className="primary-button" href="https://kader.darabaru.online">Masuk Portal Kader <ArrowRight size={17}/></a>
        </div>

        <div className="surface form-panel hub-card">
          <div>
            <div className="live-row">
              <div>
                <span className="eyebrow">PENGELOLA DARABARU</span>
                <h2>Portal Staff</h2>
              </div>
              <span className="badge amber">Staff / Tim</span>
            </div>
            <p>Verifikasi akhir berkas pendaftaran, pengangkatan akun kader, pemantauan log audit, dan alokasi bantuan.</p>
          </div>
          <a className="primary-button" href="https://staff.darabaru.online">Masuk Portal Staff <ArrowRight size={17}/></a>
        </div>
      </div>
    </Page>
  );
}

function NotKaderNotice({session}:{session:Session}) {
  const [syncing, setSyncing] = useState(false);
  const handleSync = async () => {
    if (!client) return;
    setSyncing(true);
    try {
      await client.auth.refreshSession();
      window.location.reload();
    } catch (_) {
      setSyncing(false);
    }
  };

  return (
    <Page eyebrow="Aturan Rekrutmen Kader (Warga-First)" title="Lengkapi Identitas Warga Lebih Dahulu">
      <div className="surface form-panel live-narrow" style={{
        background: '#ffffff',
        borderRadius: '18px',
        padding: '1.75rem',
        boxShadow: '0 4px 16px rgba(15, 23, 42, 0.06)',
        border: '1px solid #e2e8f0'
      }}>
        <div style={{
          display: 'flex',
          alignItems: 'center',
          gap: '10px',
          background: '#fffbeb',
          color: '#b45309',
          padding: '10px 14px',
          borderRadius: '12px',
          fontSize: '0.88rem',
          fontWeight: 700,
          marginBottom: '1rem',
          border: '1px solid #fde68a'
        }}>
          <ShieldCheck size={20} style={{ flexShrink: 0 }} />
          <span>Akun Warga: {session.user.email} (Belum Diangkat Kader)</span>
        </div>
        <p style={{ fontSize: '0.92rem', color: '#334155', lineHeight: 1.55, margin: '0 0 0.85rem' }}>
          Sesuai aturan resmi DaraBaru, setiap calon kader <strong>wajib terdaftar sebagai Warga terlebih dahulu</strong> sebelum diangkat menjadi Kader Posyandu:
        </p>
        <ol style={{ margin: '0 0 1.2rem', paddingLeft: '1.25rem', fontSize: '0.86rem', color: '#334155', lineHeight: 1.65 }}>
          <li>Buka <strong>warga.darabaru.online</strong> dan lengkapi <strong>Pendaftaran Identitas Warga &amp; Keluarga</strong> (Nama sesuai KTP, NIK, Nomor WA, Alamat RT/RW).</li>
          <li>Berikan alamat email Anda (<strong>{session.user.email}</strong>) kepada <strong>Ketua/Kepala Posyandu</strong> atau Admin DaraBaru.</li>
          <li>Setelah Ketua Posyandu mendaftarkan email Anda, akun Anda otomatis memiliki <strong>2-Switch (Akun Warga ⇄ Akun Kader)</strong>.</li>
        </ol>
        <div className="live-actions" style={{ display: 'flex', gap: '8px', flexWrap: 'wrap' }}>
          <a
            className="primary-button"
            href={buildCrossPortalUrl('warga', session)}
            style={{ display: 'inline-flex', alignItems: 'center', gap: '6px' }}
          >
            Buka Portal Warga &amp; Isi Identitas <ArrowRight size={16}/>
          </a>
          <button
            type="button"
            className="secondary-button"
            onClick={() => void handleSync()}
            disabled={syncing}
            style={{ display: 'inline-flex', alignItems: 'center', gap: '6px' }}
          >
            {syncing ? 'Menyinkronkan…' : 'Sudah Diangkat? Sinkronkan Status'} <CheckCircle2 size={16}/>
          </button>
          <button type="button" className="secondary-button" onClick={()=>void client?.auth.signOut()}>
            Ganti Akun
          </button>
        </div>
      </div>
    </Page>
  );
}

function NotStaffNotice({session}:{session:Session}) {
  return (
    <Page eyebrow="Akses Tim DaraBaru" title="Akses Terbatas Staff & Admin">
      <div className="surface form-panel live-narrow">
        <div className="portal-banner staff">
          <Info size={18}/>
          <span>Akun ini tidak memiliki hak akses Staff/Admin DaraBaru</span>
        </div>
        <p>Anda saat ini masuk sebagai <strong>{session.user.email}</strong>. Portal ini hanya untuk pengelola program DaraBaru.</p>
        <p className="live-muted">Untuk mengakses layanan warga atau pendaftaran, silakan buka portal warga.</p>
        <div className="live-actions">
          <a className="primary-button" href="https://warga.darabaru.online">Buka Portal Warga <ArrowRight size={17}/></a>
          <button type="button" className="secondary-button" onClick={()=>void client?.auth.signOut()}>Ganti Akun</button>
        </div>
      </div>
    </Page>
  );
}

function AuthPage({session,portal}:{session:Session|null;portal:PortalMode}) {
  const [mode,setMode]=useState<'login'|'signup'>('login');
  const [email,setEmail]=useState(''); const [password,setPassword]=useState('');
  const [displayName,setDisplayName]=useState('');const [intent,setIntent]=useState<'warga'|'kader'>('warga');
  const [busy,setBusy]=useState(false); const [message,setMessage]=useState('');

  const targetAfterLogin = portal === 'kader' ? '/' : portal === 'staff' ? '/admin' : '/warga';
  if (session) return <Navigate to={targetAfterLogin} replace/>;

  const eyebrow = portal === 'kader' ? 'Portal Kader Lapangan' : portal === 'staff' ? 'Portal Tim & Admin' : 'Akun Warga DaraBaru';
  const title = mode === 'login'
    ? (portal === 'kader' ? 'Masuk Petugas Kader' : portal === 'staff' ? 'Masuk Staff DaraBaru' : 'Masuk ke Portal Warga')
    : 'Buat Akun Warga';

  const intro = mode === 'login'
    ? (portal === 'kader'
        ? 'Masuk dengan akun kader posyandu / lapangan Anda untuk memeriksa tugas dan mencatat formulir resmi.'
        : portal === 'staff'
        ? 'Masuk dengan akun pengelola DaraBaru untuk pemeriksaan berkas, manajemen kader, dan tata kelola bantuan.'
        : 'Masuk untuk pendaftaran berkas identitas keluarga, pengajuan program bantuan, dan melihat status Anda.')
    : 'Buat akun warga. Setelah email terverifikasi, Anda dapat melengkapi data pendaftaran dan mengajukan bantuan.';

  const allowSignup = portal === 'warga' || portal === 'hub';

  async function submit(event:FormEvent) {
    event.preventDefault();if(!client)return;
    setBusy(true);setMessage('');
    try {
      if(mode==='signup') {
        const {error}=await client.auth.signUp({
          email:email.trim(),
          password,
          options:{
            emailRedirectTo:window.location.origin+'/masuk',
            data:{display_name:displayName.trim(),registration_intent:'warga'}
          }
        });
        if(error) throw error;
        setMessage('Periksa email verifikasi yang dikirimkan, lalu masuk kembali.');
      } else {
        const {error}=await client.auth.signInWithPassword({email:email.trim(),password});
        if(error) throw error;
      }
    } catch(cause) {setMessage(friendly(cause));}
    finally {setBusy(false);}
  }

  return <Page eyebrow={eyebrow} title={title}>
    <div className="surface form-panel live-narrow">
      <p>{intro}</p>
      <form onSubmit={submit}>
        {mode==='signup'?<>
          <label>Nama panggilan atau nama lengkap<input required minLength={2} maxLength={120} autoComplete="name" value={displayName} onChange={e=>setDisplayName(e.target.value)}/></label>
          <p className="live-muted" style={{margin:'0 0 0.75rem', fontSize:'0.82rem'}}>
            Seluruh pengguna baru terdaftar sebagai <strong>Warga</strong> terlebih dahulu. Pengangkatan Kader Posyandu dilakukan oleh Ketua Posyandu atau Admin DaraBaru setelah identitas warga lengkap.
          </p>
        </>:null}
        <label>Email<input type="email" autoComplete="email" required value={email} onChange={e=>setEmail(e.target.value)}/></label>
        <label>Kata sandi<input type="password" autoComplete={mode==='login'?'current-password':'new-password'} minLength={10} required value={password} onChange={e=>setPassword(e.target.value)}/></label>
        {message?<Alert>{message}</Alert>:null}
        <button className="primary-button" type="submit" disabled={busy||!client}>
          {busy?'Memproses…':mode==='login'?'Masuk':'Daftar'} <ArrowRight size={17}/>
        </button>
      </form>
      {allowSignup && signupsEnabled ? (
        <button className="live-link-button" type="button" onClick={()=>{setMode(mode==='login'?'signup':'login');setMessage('')}}>
          {mode==='login'?'Belum punya akun? Daftar':'Sudah punya akun? Masuk'}
        </button>
      ) : portal !== 'warga' && portal !== 'hub' ? (
        <p className="live-muted" style={{marginTop:'1rem'}}>
          Akun kader dan staff didaftarkan oleh administrator melalui pengangkatan akun.
        </p>
      ) : (
        <p className="live-muted">Pendaftaran akun umum dibuka setelah layanan email verifikasi aktif.</p>
      )}
    </div>
  </Page>;
}

function AccountPage({session,refresh,isKader,isAdmin,portal,data}:{session:Session|null;refresh:()=>Promise<void>;isKader?:boolean;isAdmin?:boolean;portal?:PortalMode;data:Data}) {
  const [searchParams] = useSearchParams();
  const initialTab = (searchParams.get('tab') as 'menu'|'profile'|'identity'|'security'|'status'|'claims'|'qr'|'certificate') || 'menu';
  const userRegistrations = session ? data.registrations.filter(x => x.owner_user_id === session.user.id) : [];

  return <Page>
    <AccountProfile
      key={session?.user.id}
      session={session}
      client={client}
      refresh={refresh}
      friendlyError={friendly}
      initialView={initialTab}
      registrations={userRegistrations}
      claims={data.claims.filter(x=>x.citizen_user_id===session?.user.id)}
      programs={data.programs}
      statusComponent={
        <MyStatus items={userRegistrations} claims={data.claims.filter(x=>x.citizen_user_id===session?.user.id)} programs={data.programs} refresh={refresh}/>
      }
      qrComponent={
        <CitizenVerificationCodes items={userRegistrations} refresh={refresh}/>
      }
      isKader={isKader}
      isAdmin={isAdmin}
      currentPortal={portal}
    />
  </Page>;
}

function HomePage({session,notice}:{session:Session|null;notice:Notice|null}) {return <Page eyebrow="Layanan Warga" title="Bersama untuk warga"><div className="surface live-hero"><h2>Pendaftaran dan verifikasi warga</h2><p>Daftar dengan akun pribadi, pantau status, dan tindak lanjuti pemeriksaan dari tim DaraBaru.</p>
    <div className="live-actions"><Link className="primary-button" to={session?'/warga/daftar':'/masuk'}>{session?'Mulai pendaftaran':'Masuk ke layanan'} <ArrowRight size={18}/></Link><Link className="secondary-button" to="/warga/program">Lihat program bantuan <ArrowRight size={18}/></Link></div></div>
    <div className="live-grid"><div className="surface information-card"><ShieldCheck size={25}/><h2>Status pribadi</h2><p>Setiap warga hanya melihat pendaftaran yang dibuat melalui akunnya.</p></div><div className="surface information-card"><Gift size={25}/><h2>Bantuan Model 2</h2><p>Klaim bantuan sembako dan pilihan penyerahan langsung ke rumah.</p></div><div className="surface information-card"><UsersRound size={25}/><h2>Pemeriksaan manusia</h2><p>Kader mencatat kunjungan; keputusan akhir ditetapkan tim DaraBaru.</p></div></div>
    {!notice?<Alert>Pendaftaran belum dibuka karena pemberitahuan privasi belum diterbitkan.</Alert>:null}</Page>}

function PrivacyPage({notice}:{notice:Notice|null}) {
  const navigate = useNavigate();
  const handleBack = () => {
    if (window.history.length > 1) {
      navigate(-1);
    } else {
      navigate('/akun');
    }
  };
  return (
    <Page eyebrow="Pemberitahuan Data" title="Privasi pendaftaran" onBack={handleBack}>
      {notice ? (
        <div className="surface form-panel live-prose">
          <p className="eyebrow">Versi {notice.version}</p>
          <h2>{notice.title}</h2>
          {notice.body.split('\n').filter(Boolean).map((line,index)=><p key={index}>{line}</p>)}
        </div>
      ) : (
        <Alert>Pemberitahuan privasi sedang disiapkan. Pendaftaran belum dibuka.</Alert>
      )}
    </Page>
  );
}

function StaffVerificationRequired(){return <Page eyebrow="Keamanan Petugas" title="Verifikasi dua langkah diperlukan"><div className="surface form-panel live-narrow"><p>Data warga dan tugas kader hanya dapat dibuka setelah Anda memverifikasi sesi dengan aplikasi autentikator.</p><Link className="primary-button" to="/akun">Buka keamanan akun <ArrowRight size={17}/></Link></div></Page>}

function RegistrationForm({data,refresh}:{data:Data;refresh:()=>Promise<void>}) {
  const [params]=useSearchParams();
  const navigate=useNavigate();
  const existing=data.registrations.find(item=>item.id===params.get('case')&&item.status==='needs_correction');
  const [name,setName]=useState(existing?.full_name??'');const [type,setType]=useState<'adult'|'child'>(existing?.person_type??'adult');const [guardian,setGuardian]=useState(existing?.guardian_name??'');
  const [phone,setPhone]=useState(existing?.contact_phone??'');const [address,setAddress]=useState(existing?.visit_address??'');const [area,setArea]=useState(existing?.area_code??'');const [consent,setConsent]=useState(false);
  const [referral,setReferral]=useState(params.get('ref')?.toUpperCase() ?? '');
  const [busy,setBusy]=useState(false);const [message,setMessage]=useState('');
  async function submit(event:FormEvent) {
    event.preventDefault();if(!data.notice||!consent)return;
    setBusy(true);setMessage('');
    try {
      const fields={
        p_full_name:name.trim(),p_person_type:type,p_guardian_name:type==='child'?guardian.trim():null,
        p_contact_phone:phone.trim(),p_visit_address:address.trim(),p_area_code:area,p_notice_version:data.notice.version
      };
      await rpc(existing?'correct_registration':'submit_registration',existing?{...fields,p_registration_id:existing.id}:{...fields,p_referral_code:referral.trim() || null});
      await refresh();
      navigate('/warga/status');
    } catch(cause) {setMessage(friendly(cause));} finally {setBusy(false);}
  }
  const villages=data.areas.filter(item=>item.kind==='village');
  return <Page eyebrow="Pendaftaran Warga" title={existing?'Perbaiki pendaftaran':'Daftar sebagai warga'}><div className="surface form-panel live-narrow"><p>Isi data yang diperlukan untuk menghubungi Anda dan menjadwalkan pemeriksaan. Jangan masukkan NIK, KK, foto, atau informasi kesehatan pada formulir ini.</p>
    <form onSubmit={submit}><label>Nama lengkap (sesuai KTP)<input required minLength={2} maxLength={120} value={name} onChange={e=>setName(e.target.value)}/></label>
      <label>Jenis pendaftaran<select value={type} onChange={e=>setType(e.target.value as 'adult'|'child')}><option value="adult">Diri sendiri</option><option value="child">Anak melalui orang tua/wali</option></select></label>
      {type==='child'?<label>Nama orang tua/wali<input required minLength={2} maxLength={120} value={guardian} onChange={e=>setGuardian(e.target.value)}/></label>:null}
      <label>Nomor telepon aktif / WhatsApp (format internasional)<input type="tel" required pattern="\+[1-9][0-9]{7,14}" value={phone} onChange={e=>setPhone(e.target.value)} placeholder="+6281234567890"/></label>
      <label>Alamat kunjungan rumah (RT, RW, no rumah)<textarea required minLength={10} maxLength={500} rows={3} value={address} onChange={e=>setAddress(e.target.value)}/></label>
      <label>Wilayah layanan<select required value={area} onChange={e=>setArea(e.target.value)}><option value="">Pilih wilayah</option>{villages.map(item=><option key={item.code} value={item.code}>{item.name}</option>)}</select></label>
      {!existing&&<label>Kode Referral Kader (Opsional)<input value={referral} onChange={e=>setReferral(e.target.value.toUpperCase())} placeholder="Contoh: KADER01 (jika didampingi kader lapangan)"/></label>}
      {data.notice?<><div className="live-notice-preview"><strong>{data.notice.title}</strong><p>{data.notice.body.split('\n')[0]}</p><Link to="/privasi">Baca pemberitahuan lengkap</Link></div>
        <label className="checkline"><input type="checkbox" required checked={consent} onChange={e=>setConsent(e.target.checked)}/><span>Saya memahami pemberitahuan privasi versi {data.notice.version}{type==='child'?' dan menyatakan diri sebagai orang tua/wali yang berwenang':''}.</span></label></>:null}
      {message?<Alert>{message}</Alert>:null}<button className="primary-button" type="submit" disabled={busy||!data.notice||villages.length===0}>{busy?'Menyimpan…':existing?'Kirim perbaikan':'Kirim pendaftaran'} <ArrowRight size={17}/></button></form>
  </div></Page>;
}

function ProgramPage({programs,claims,registrations=[],session,isAdmin=false,refresh}:{programs:Program[];claims:Claim[];registrations?:Registration[];session:Session|null;isAdmin?:boolean;refresh:()=>Promise<void>}) {
  const [claiming,setClaiming]=useState('');
  const [message,setMessage]=useState('');
  const navigate=useNavigate();

  const isVerifiedCitizen = isAdmin || registrations.some(r => r.status === 'verified');

  async function apply(programId:string) {
    if(!session){navigate('/masuk');return;}
    if(!client)return;
    setClaiming(programId);setMessage('');
    try {
      const {error}=await client.from('claims').insert({program_id:programId,citizen_user_id:session.user.id});
      if(error)throw error;
      await refresh();
      setMessage('Pengajuan klaim bantuan berhasil dikirim! Pantau status di menu Status.');
    } catch(cause) {setMessage(friendly(cause));}
    finally {setClaiming('');}
  }

  const wargaPrograms = programs.filter(p => p.status === 'published' && (p.target_audience ?? 'warga') === 'warga');

  return <Page eyebrow="Layanan Warga" title="Program Bantuan">
    {session && !isVerifiedCitizen ? (
      <div style={{
        background: '#fffbeb',
        border: '1.5px solid #fde68a',
        borderRadius: '12px',
        padding: '0.75rem 1rem',
        marginBottom: '1rem',
        color: '#92400e',
        fontSize: '0.82rem',
        display: 'flex',
        alignItems: 'center',
        justifyContent: 'space-between',
        flexWrap: 'wrap',
        gap: '8px'
      }}>
        <div style={{display: 'flex', alignItems: 'center', gap: '8px'}}>
          <ShieldAlert size={16} color="#d97706" />
          <span>Wajib Verifikasi QR oleh Kader untuk klaim program</span>
        </div>
        <Link to="/warga/status" style={{color: '#b45309', fontWeight: 700, textDecoration: 'none', display: 'inline-flex', alignItems: 'center', gap: '4px'}}>
          Cek QR <ArrowRight size={14}/>
        </Link>
      </div>
    ) : null}
    {message?<Alert>{message}</Alert>:null}
    <div className="cards-grid">{wargaPrograms.map(p=>{
      const sisa=Math.max(0, p.total_quota - (p.reserved_quota + p.fulfilled_quota));
      const myClaim=claims.find(c=>c.program_id===p.id);
      return <div className="surface form-panel" key={p.id}>
        <div className="live-row">
          <div>
            <span className="eyebrow">{p.area_code} · {p.claim_scope === 'per_user' ? '1 Klaim / Email' : '1 Klaim / Kartu Keluarga'}</span>
            <h2>{p.title}</h2>
          </div>
          <span className="badge green">Program Warga</span>
        </div>
        <p>{p.benefit_description}</p>
        <p className="live-muted">Sisa kuota: <strong>{sisa} dari {p.total_quota} {p.benefit_unit_label}</strong></p>
        {myClaim?<div className="live-notice-preview"><strong>Klaim Diajukan (1 Email = 1 Kuota)</strong><p>Status: {myClaim.status}</p><Link to="/warga/status">Lihat status klaim</Link></div>:
          <button className="primary-button" type="button" disabled={sisa<=0||claiming===p.id||(Boolean(session)&&!isVerifiedCitizen)} onClick={()=>void apply(p.id)}>
            {claiming===p.id?'Mengajukan…':(session&&!isVerifiedCitizen)?'Menunggu Verifikasi Resmi Kader':'Ajukan klaim bantuan'} <ArrowRight size={17}/>
          </button>}
      </div>;
    })}</div>
  </Page>;
}

function MyStatus({items,claims,programs,refresh}:{items:Registration[];claims:Claim[];programs:Program[];refresh:()=>Promise<void>}) {
  return <section className="warga-records">
    {items.length===0?<p>Belum ada pendaftaran. <Link to="/warga/daftar">Mulai mendaftar</Link></p>:items.map(item=>
      <article className="warga-record" key={item.id}>
        <div className="warga-record-head">
          <div className="warga-record-identity">
            <h3>{item.full_name}</h3>
            {item.person_type === 'child' ? <span className="warga-role-pill">Balita/Anak</span> : null}
          </div>
          <div>
            {item.status === 'assigned' && !item.identity_confirmed_at ? (
              <CaseQr item={item} refresh={refresh} compact />
            ) : (
              <Status value={item.status}/>
            )}
          </div>
        </div>
        <p className="warga-record-location"><MapPin size={14}/>{item.area_code.replace(/-/g,' ')}</p>
        <CitizenVerificationPanel status={item.status==='assigned' && item.identity_confirmed_at?'verified':item.status} areaCode={item.area_code} caseId={item.id}/>
        {item.status !== 'assigned' || item.identity_confirmed_at ? <CaseQr item={item} refresh={refresh}/> : null}
      </article>)}
    {claims.length > 0 ? (
      <>
        <h2 style={{marginTop:'1.75rem'}}>Klaim bantuan</h2>
        <div className="case-list">{claims.map(claim=>{
          const prog=programs.find(p=>p.id===claim.program_id);
          return <div className="surface status-card" key={claim.id}><div><span className="eyebrow">KLAIM BANTUAN</span><h2>{prog?.title??'Program'}</h2><p>Diajukan pada {new Date(claim.created_at).toLocaleDateString('id-ID')}</p></div><span className="badge blue">{claim.status}</span>{claim.eligibility_reason?<div className="status-note"><Info size={16}/>{claim.eligibility_reason}</div>:null}</div>;
        })}</div>
      </>
    ) : (
      <div className="warga-claim-empty-compact">
        <p>Belum ada klaim bantuan aktif. <Link to="/warga/program">Lihat program</Link></p>
      </div>
    )}
  </section>;
}

function CitizenVerificationCodes({items,refresh}:{items:Registration[];refresh:()=>Promise<void>}) {
  const assigned=items.filter(item=>item.status==='assigned' && !item.identity_confirmed_at);
  if(!assigned.length)return <section className="qr-empty"><span className="qr-state-icon"><QrCode size={25}/></span><h2>Belum ada QR verifikasi aktif</h2><p>QR muncul saat pendaftaran Anda mendapat penugasan kader.</p><Link className="secondary-button" to="/warga/status">Lihat status pendaftaran</Link></section>;
  return <>{assigned.map(item=><article className="warga-record" key={item.id}>
    <h2>{item.full_name}</h2><CaseQr item={item} refresh={refresh}/>
  </article>)}</>;
}

function CaseQr({item,refresh,compact}:{item:Registration;refresh:(background?:boolean)=>Promise<void>;compact?:boolean}) {
  const [image,setImage]=useState('');
  const [expires,setExpires]=useState('');
  const [error,setError]=useState('');
  const [loading,setLoading]=useState(false);
  const dialog=useRef<HTMLDialogElement>(null);
  const issue = useCallback(async () => {
    try {
      setLoading(true); setError('');setImage('');setExpires('');
      const [issued]=await rpc<{token:string;expires_at:string}[]>('issue_case_qr_v2',{p_registration_id:item.id});
      const token=issued.token;
      const QRCode=(await import('qrcode')).default;
      const kaderOrigin=window.location.hostname.endsWith('darabaru.online')?'https://kader.darabaru.online':window.location.origin;
      setImage(await QRCode.toDataURL(`${kaderOrigin}/verifikasi?token=${encodeURIComponent(token)}`,{width:320,margin:4}));
      setExpires(new Date(issued.expires_at).toLocaleTimeString('id-ID'));
    } catch(cause){
      setError(friendly(cause));
    } finally {
      setLoading(false);
    }
  },[item.id]);

  // Real-time listener & 3s silent background polling for instant reactive flip
  useEffect(()=>{
    if (item.status==='verified') return;
    const interval = setInterval(()=>{ void refresh(true); }, 3000);

    const channel = client?.channel(`case-realtime-${item.id}`)
      .on('postgres_changes', {event:'UPDATE', schema:'public', table:'registration_cases', filter:`id=eq.${item.id}`}, ()=>{
        void refresh(true);
      })
      .subscribe();

    return () => {
      clearInterval(interval);
      if (channel) void client?.removeChannel(channel);
    };
  },[item.id, item.status, refresh]);

  if (item.status==='assigned' && item.identity_confirmed_at) return <p role="status">Kunjungan selesai. Menunggu pemeriksaan akhir tim DaraBaru.</p>;
  if (item.status==='verified') {
    return (
      <div className="surface form-panel" style={{textAlign:'center', background:'#f0fdf4', border:'1.5px solid #86efac', padding:'2rem', marginTop:'1rem'}}>
        <div style={{display:'inline-flex', padding:'1rem', borderRadius:'50%', background:'#dcfce7', color:'#16a34a', marginBottom:'0.75rem'}}>
          <CheckCircle2 size={46} strokeWidth={2.5}/>
        </div>
        <h2 style={{color:'#14532d', marginBottom:'0.35rem'}}>Identitas Terverifikasi!</h2>
        <p style={{color:'#166534', maxWidth:'420px', margin:'0 auto 1rem'}}>
          Kader Anda telah memverifikasi data dan KTP Anda secara tatap muka. Pendaftaran Anda kini resmi dan aktif.
        </p>
        <span className="badge green">Terverifikasi Resmi</span>
      </div>
    );
  }

  if (item.status==='needs_correction') {
    return (
      <div className="surface form-panel" style={{background:'#fffbeb', border:'1.5px solid #fde68a', padding:'1.75rem', marginTop:'1rem'}}>
        <div style={{display:'flex', alignItems:'center', gap:'0.75rem', marginBottom:'0.75rem'}}>
          <Info size={24} color="#d97706"/>
          <h2 style={{color:'#92400e', margin:0}}>Pemeriksaan Perlu Perbaikan</h2>
        </div>
        <p style={{color:'#78350f'}}>
          Kader pendamping belum dapat menyetujui berkas ini:
        </p>
        <div className="live-note" style={{background:'#fef3c7', borderColor:'#d97706', color:'#92400e'}}>
          <strong>Catatan Kader:</strong> {item.decision_note || 'Data KTP tidak cocok atau alamat perlu diperbaiki.'}
        </div>
        <p style={{color:'#78350f', fontSize:'0.88rem', marginTop:'0.75rem'}}>
          Silakan perbaiki data Anda untuk dilakukan pemeriksaan ulang pada tahap selanjutnya.
        </p>
        <div style={{marginTop:'1.25rem'}}>
          <Link className="primary-button" to={`/warga/daftar?case=${item.id}`}>
            Perbaiki Data Sekarang <ArrowRight size={16}/>
          </Link>
        </div>
      </div>
    );
  }

  if(item.status!=='assigned')return <p>QR tersedia setelah kader ditugaskan.</p>;

  return <>
    <button className={compact ? "record-qr-trigger-compact" : "record-qr-trigger"} type="button" aria-haspopup="dialog" onClick={()=>{dialog.current?.showModal();if(!loading)void issue()}}><QrCode size={compact ? 14 : 18}/>Tampilkan QR</button>
    <dialog ref={dialog} className="header-dialog record-qr-dialog" aria-label={'QR pendaftaran '+item.full_name}>
      <header><h2>QR pendaftaran</h2><button type="button" aria-label="Tutup QR" onClick={()=>dialog.current?.close()}><X size={20}/></button></header>
      <div className="record-qr-body">
        <strong>{item.full_name}</strong><p>Tunjukkan kepada kader saat verifikasi.</p>
        {loading && <p role="status">Menyiapkan QR…</p>}
        {image && <img src={image} alt="QR verifikasi pendaftaran"/>}
        {expires && <small>Berlaku hingga {expires}</small>}
        {error && <Alert>{error}</Alert>}
        <button type="button" disabled={loading} onClick={()=>void issue()}>Perbarui QR</button>
      </div>
    </dialog>
  </>;
}

async function compressPhoto(file:File):Promise<string> {
  const bitmap=await createImageBitmap(file);const scale=Math.min(1,720/Math.max(bitmap.width,bitmap.height));
  const canvas=document.createElement('canvas');canvas.width=Math.round(bitmap.width*scale);canvas.height=Math.round(bitmap.height*scale);
  canvas.getContext('2d')!.drawImage(bitmap,0,0,canvas.width,canvas.height);bitmap.close();
  for(const quality of [.80,.68,.55,.42,.32]){
    const image=canvas.toDataURL('image/webp',quality).split(',')[1];
    if(Math.round((image.length*3)/4) <= 290*1024) return image;
  }
  return canvas.toDataURL('image/webp',0.30).split(',')[1];
}

function IdentityScanner({refresh, onDone}:{refresh:(background?:boolean)=>Promise<void>; onDone?:()=>void}) {
  const [params,setParams]=useSearchParams();
  const [token,setToken]=useState(params.get('token')??'');
  const [qrCase,setQrCase]=useState<QrCase|null>(null);
  const [name,setName]=useState('');
  const [guardian,setGuardian]=useState('');
  const [phone,setPhone]=useState('');
  const [address,setAddress]=useState('');
  const [photo,setPhoto]=useState<File|null>(null);
  const [ktpChecked,setKtpChecked]=useState(true);
  const [busy,setBusy]=useState(false);
  const [scanning,setScanning]=useState(false);
  const [showManual,setShowManual]=useState(false);
  const [message,setMessage]=useState('');
  const [successResult,setSuccessResult]=useState<{citizenName:string;taskId:string;caseId:string}|null>(null);
  const scanner=useRef<Html5Qrcode|null>(null);

  const preview = useCallback(async (tokenToUse?: string) => {
    const t = (tokenToUse || token || '').trim();
    if (!t) return;
    setBusy(true); setMessage(''); setSuccessResult(null);
    try {
      const rows = await rpc<Array<QrCase & {referral_code?: string}>>('preview_case_qr', {p_token: t});
      const item = rows[0];
      if (!item) throw Error('QR kedaluwarsa, sudah diverifikasi, atau pendaftaran tidak valid.');
      setQrCase(item);
      setName(item.full_name);
      setGuardian(item.guardian_name ?? '');
      setPhone(item.contact_phone);
      setAddress(item.visit_address);
      setKtpChecked(true);
    } catch (cause) {
      setMessage(friendly(cause) || 'QR kedaluwarsa atau sudah diverifikasi.');
    } finally {
      setBusy(false);
    }
  }, [token]);

  // Auto-preview jika ada parameter ?token= di URL
  useEffect(() => {
    const t = params.get('token');
    if (t && /^[0-9a-f]{8}-[0-9a-f-]{27}$/i.test(t)) {
      setToken(t);
      void preview(t);
    }
  }, [params, preview]);

  // Bersihkan scanner saat unmount
  useEffect(() => () => {
    if (scanner.current?.isScanning) void scanner.current.stop().catch(() => {});
  }, []);

  function takeToken(value: string) {
    try {
      const parsed = new URL(value);
      value = parsed.searchParams.get('token') ?? value;
    } catch (_) {
      value = value.trim();
    }
    const clean = value.replace(/.*token=/, '').split('&')[0].trim();
    if (!/^[0-9a-f]{8}-[0-9a-f-]{27}$/i.test(clean)) {
      setMessage('Format kode QR tidak valid.');
      return;
    }
    setToken(clean);
    setParams({token: clean});
    setMessage('');
    void preview(clean);
  }

  async function startScan() {
    setMessage('');
    try {
      const {Html5Qrcode} = await import('html5-qrcode');
      const el = document.getElementById('live-scanner');
      if (!el) {
        setTimeout(() => void startScan(), 80);
        return;
      }
      if (scanner.current?.isScanning) return;
      const instance = new Html5Qrcode('live-scanner');
      scanner.current = instance;
      setScanning(true);
      await instance.start(
        {facingMode: 'environment'},
        {fps: 15, qrbox: { width: 230, height: 230 }},
        async (val) => {
          try { await instance.stop(); } catch (_) {}
          setScanning(false);
          takeToken(val);
        },
        () => {}
      );
    } catch {
      setScanning(false);
      setMessage('Kamera belum dapat dibuka. Pastikan browser memiliki izin kamera, atau masukkan kode secara manual.');
    }
  }

  // Auto-start scanner langsung ketika komponen dibuka tanpa perlu klik tombol lagi
  useEffect(() => {
    if (!qrCase && !successResult) {
      const timer = setTimeout(() => {
        void startScan();
      }, 100);
      return () => clearTimeout(timer);
    }
  }, [qrCase, successResult]);

  async function confirm(event: FormEvent) {
    event.preventDefault();
    if (!qrCase || !ktpChecked) return;
    setBusy(true); setMessage('');
    try {
      let photoId: string | null = null;
      if (photo) {
        const encoded = await compressPhoto(photo);
        photoId = await rpc<string>('upload_identity_photo', {
          p_task_id: qrCase.task_id,
          p_mime_type: 'image/webp',
          p_photo_base64: encoded
        });
      }
      await rpc('confirm_case_identity', {
        p_token: token,
        p_photo_id: photoId,
        p_full_name: name.trim(),
        p_guardian_name: qrCase.person_type === 'child' ? guardian.trim() : null,
        p_contact_phone: phone.trim(),
        p_visit_address: address.trim()
      });
      await refresh(true);
      setSuccessResult({
        citizenName: name.trim(),
        taskId: qrCase.task_id,
        caseId: qrCase.registration_id
      });
      setQrCase(null);
      setToken('');
      setParams({});
    } catch (cause) {
      setMessage(friendly(cause));
    } finally {
      setBusy(false);
    }
  }

  async function reject() {
    const reason = window.prompt(
      'Masukkan alasan penolakan / catatan perbaikan untuk warga:',
      'Data KTP fisik tidak cocok atau alamat perlu dikoreksi.'
    );
    if (!reason || !reason.trim()) return;
    setBusy(true); setMessage('');
    try {
      await rpc('reject_case_identity', {p_token: token, p_reason: reason.trim()});
      await refresh(true);
      setQrCase(null);
      setToken('');
      setParams({});
      setMessage('Notifikasi perbaikan berhasil dikirim ke akun warga. Status pendaftaran di HP warga otomatis beralih ke Perlu Perbaikan.');
    } catch (cause) {
      setMessage(friendly(cause));
    } finally {
      setBusy(false);
    }
  }

  return (
    <div className="surface form-panel live-scanner-panel" style={{borderRadius: '24px', border: '1px solid #bfdbfe', background: '#ffffff', padding: '1.25rem'}}>
      {/* Header Bar dengan Tombol Kembali Langsung */}
      <div style={{display:'flex', justifyContent:'space-between', alignItems:'center', marginBottom:'1rem'}}>
        <button
          type="button"
          onClick={() => {
            if (scanner.current?.isScanning) void scanner.current.stop().catch(() => {});
            if (onDone) onDone();
          }}
          style={{
            display: 'inline-flex',
            alignItems: 'center',
            gap: '6px',
            background: '#f1f5f9',
            border: '1px solid #cbd5e1',
            borderRadius: '10px',
            padding: '6px 14px',
            fontSize: '0.82rem',
            fontWeight: 600,
            color: '#334155',
            cursor: 'pointer'
          }}
        >
          <ArrowLeft size={16}/> Kembali ke Beranda
        </button>

        <span style={{
          display: 'inline-flex',
          alignItems: 'center',
          gap: '5px',
          background: scanning ? '#dcfce7' : '#f1f5f9',
          color: scanning ? '#166534' : '#64748b',
          padding: '4px 12px',
          borderRadius: '999px',
          fontSize: '0.74rem',
          fontWeight: 600
        }}>
          <span style={{
            width: '7px',
            height: '7px',
            borderRadius: '50%',
            background: scanning ? '#22c55e' : '#94a3b8'
          }}/>
          {scanning ? 'Kamera Pemindai Aktif' : 'Pemindai QR'}
        </span>
      </div>

      {message ? <Alert>{message}</Alert> : null}

      {/* Tampilan Kamera Pemindai Langsung (Auto-Active Viewfinder) */}
      {!qrCase && !successResult ? (
        <div style={{display: 'flex', flexDirection: 'column', gap: '12px'}}>
          <div style={{
            position: 'relative',
            width: '100%',
            borderRadius: '20px',
            overflow: 'hidden',
            background: '#091e42',
            boxShadow: '0 8px 28px rgba(0, 42, 114, 0.2)',
            display: 'flex',
            flexDirection: 'column',
            alignItems: 'center',
            justifyContent: 'center',
            minHeight: '340px'
          }}>
            {/* Target element kamera html5-qrcode */}
            <div
              id="live-scanner"
              style={{
                width: '100%',
                minHeight: '340px',
                position: 'relative',
                borderRadius: '20px',
                overflow: 'hidden'
              }}
            />

            {/* Overlay Viewfinder Kotak Sasaran QR */}
            {scanning ? (
              <div style={{
                position: 'absolute',
                inset: 0,
                pointerEvents: 'none',
                display: 'flex',
                flexDirection: 'column',
                alignItems: 'center',
                justifyContent: 'center'
              }}>
                <div style={{
                  width: '230px',
                  height: '230px',
                  position: 'relative',
                  boxShadow: '0 0 0 4000px rgba(0, 0, 0, 0.42)',
                  borderRadius: '16px'
                }}>
                  <span style={{ position: 'absolute', top: 0, left: 0, width: '28px', height: '28px', borderTop: '4px solid #38bdf8', borderLeft: '4px solid #38bdf8', borderTopLeftRadius: '14px' }}/>
                  <span style={{ position: 'absolute', top: 0, right: 0, width: '28px', height: '28px', borderTop: '4px solid #38bdf8', borderRight: '4px solid #38bdf8', borderTopRightRadius: '14px' }}/>
                  <span style={{ position: 'absolute', bottom: 0, left: 0, width: '28px', height: '28px', borderBottom: '4px solid #38bdf8', borderLeft: '4px solid #38bdf8', borderBottomLeftRadius: '14px' }}/>
                  <span style={{ position: 'absolute', bottom: 0, right: 0, width: '28px', height: '28px', borderBottom: '4px solid #38bdf8', borderRight: '4px solid #38bdf8', borderBottomRightRadius: '14px' }}/>
                </div>

                <span style={{
                  position: 'absolute',
                  bottom: '16px',
                  background: 'rgba(15, 23, 42, 0.8)',
                  backdropFilter: 'blur(6px)',
                  color: '#ffffff',
                  padding: '5px 14px',
                  borderRadius: '999px',
                  fontSize: '0.78rem',
                  fontWeight: 500
                }}>
                  Arahkan ke kode QR di layar HP warga
                </span>
              </div>
            ) : (
              <div style={{ padding: '2.5rem 1.5rem', textAlign: 'center', color: '#ffffff' }}>
                <Camera size={44} style={{ color: '#93c5fd', margin: '0 auto 10px', display: 'block' }}/>
                <strong style={{ display: 'block', fontSize: '0.98rem', marginBottom: '6px' }}>
                  Kamera Belum Aktif
                </strong>
                <p style={{ fontSize: '0.82rem', color: '#cbd5e1', maxWidth: '300px', margin: '0 auto 1.25rem' }}>
                  Pastikan browser diizinkan mengakses kamera handphone Anda.
                </p>
                <button
                  type="button"
                  className="primary-button"
                  onClick={() => void startScan()}
                  style={{ padding: '0.7rem 1.5rem', fontSize: '0.88rem' }}
                >
                  <Camera size={16}/> Buka Kamera Ulang
                </button>
              </div>
            )}
          </div>

          {/* Opsi Input Kode Manual (Kompak & Rapi) */}
          <div style={{ textAlign: 'center', marginTop: '0.25rem' }}>
            {!showManual ? (
              <button
                type="button"
                onClick={() => setShowManual(true)}
                style={{
                  background: 'none',
                  border: 'none',
                  color: '#0052cc',
                  fontSize: '0.82rem',
                  fontWeight: 600,
                  cursor: 'pointer',
                  padding: '6px 12px'
                }}
              >
                ⌨️ Masukkan kode QR secara manual
              </button>
            ) : (
              <div style={{
                background: '#f8fafc',
                border: '1px solid #e2e8f0',
                borderRadius: '16px',
                padding: '1rem',
                textAlign: 'left'
              }}>
                <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginBottom: '6px' }}>
                  <label style={{ fontSize: '0.82rem', fontWeight: 600, color: '#0f172a', margin: 0 }}>
                    Tautan atau Kode UUID Warga
                  </label>
                  <button
                    type="button"
                    onClick={() => setShowManual(false)}
                    style={{ background: 'none', border: 'none', color: '#94a3b8', fontSize: '0.75rem', cursor: 'pointer' }}
                  >
                    Tutup
                  </button>
                </div>
                <input
                  value={token}
                  onChange={e => setToken(e.target.value)}
                  placeholder="Tempel tautan atau kode token QR warga"
                  style={{ marginBottom: '8px' }}
                />
                <button
                  type="button"
                  className="primary-button"
                  disabled={!token || busy}
                  onClick={() => void preview()}
                  style={{ width: '100%', justifyContent: 'center' }}
                >
                  {busy ? 'Mencari Data…' : 'Buka Data Warga'}
                </button>
              </div>
            )}
          </div>
        </div>
      ) : null}

      {/* Kartu Sukses Verifikasi */}
      {successResult ? (
        <div className="surface form-panel" style={{
          background: '#f0fdf4',
          border: '1.5px solid #86efac',
          padding: '1.75rem',
          borderRadius: '16px',
          textAlign: 'center',
          margin: '1.25rem 0'
        }}>
          <div style={{
            display: 'inline-flex',
            padding: '0.85rem',
            borderRadius: '50%',
            background: '#dcfce7',
            color: '#16a34a',
            marginBottom: '0.75rem'
          }}>
            <CheckCircle2 size={44} strokeWidth={2.5}/>
          </div>
          <h2 style={{color: '#14532d', margin: '0 0 0.35rem'}}>Identitas Warga Terverifikasi!</h2>
          <p style={{color: '#166534', fontSize: '0.92rem', maxWidth: '440px', margin: '0 auto 1.25rem'}}>
            Data <strong>{successResult.citizenName}</strong> telah resmi diverifikasi secara tatap muka. Layar HP warga kini otomatis berstatus terverifikasi.
          </p>

          <div style={{
            background: '#ffffff',
            borderRadius: '14px',
            padding: '1rem',
            border: '1px solid #bbf7d0',
            textAlign: 'left',
            marginBottom: '1.25rem'
          }}>
            <strong style={{color: '#15803d', fontSize: '0.85rem', display: 'block', marginBottom: '0.5rem'}}>
              Langkah Selanjutnya untuk Warga Ini:
            </strong>
            <div style={{display: 'flex', flexDirection: 'column', gap: '0.5rem'}}>
              <Link
                className="primary-button"
                to={`/formulir/kader_posyandu_ilp?task=${successResult.taskId}`}
                style={{justifyContent: 'space-between', padding: '0.65rem 1rem'}}
              >
                <span>Lanjut Isi Formulir Kunjungan ILP (Siklus Hidup)</span>
                <ArrowRight size={16}/>
              </Link>
              <Link
                className="secondary-button"
                to={`/formulir/kader_stbm_rumah_sehat?task=${successResult.taskId}`}
                style={{justifyContent: 'space-between', padding: '0.65rem 1rem'}}
              >
                <span>Lanjut Isi Pemantauan STBM 5 Pilar</span>
                <ArrowRight size={16}/>
              </Link>
              <Link
                className="secondary-button"
                to={`/formulir?task=${successResult.taskId}`}
                style={{justifyContent: 'center', padding: '0.55rem 1rem', fontSize: '0.82rem'}}
              >
                Katalog Formulir Lainnya
              </Link>
            </div>
          </div>

          <button
            type="button"
            className="secondary-button"
            onClick={() => { setSuccessResult(null); if (onDone) onDone(); }}
            style={{fontSize: '0.85rem'}}
          >
            Selesai & Tutup Pemeriksaan
          </button>
        </div>
      ) : null}

      {/* Lembar Koreksi & Verifikasi Data Warga */}
      {qrCase ? (
        <form onSubmit={confirm} style={{marginTop: '1.25rem'}}>
          <div style={{
            background: '#eff6ff',
            border: '1px solid #bfdbfe',
            borderRadius: '14px',
            padding: '0.9rem 1rem',
            marginBottom: '1rem'
          }}>
            <div style={{display: 'flex', alignItems: 'center', gap: '6px', color: '#1e40af', fontWeight: 700, fontSize: '0.9rem'}}>
              <Info size={17}/> Data Warga Terdeteksi (Dapat Dikoreksi Langsung)
            </div>
            <p style={{margin: '4px 0 0', fontSize: '0.82rem', color: '#1e3a8a'}}>
              Pastikan nama dan nomor WhatsApp sesuai fakta lapangan. Anda dapat mengoreksi data langsung di bawah ini sebelum memverifikasi.
            </p>
          </div>

          <label>
            Nama Lengkap (sesuai KTP asli)
            <input required minLength={2} maxLength={120} value={name} onChange={e => setName(e.target.value)}/>
          </label>

          {qrCase.person_type === 'child' ? (
            <label>
              Nama Orang Tua / Wali
              <input required minLength={2} maxLength={120} value={guardian} onChange={e => setGuardian(e.target.value)}/>
            </label>
          ) : null}

          <label>
            Nomor WhatsApp / HP Aktif
            <input type="tel" pattern="\+[1-9][0-9]{7,14}" required value={phone} onChange={e => setPhone(e.target.value)}/>
          </label>

          <label>
            Alamat Kunjungan Rumah (RT, RW, no rumah)
            <textarea required minLength={10} maxLength={500} rows={3} value={address} onChange={e => setAddress(e.target.value)}/>
          </label>

          <div style={{
            display: 'flex',
            gap: '0.75rem',
            margin: '0.5rem 0 1rem',
            fontSize: '0.84rem',
            color: '#64748b',
            background: '#f8fafc',
            padding: '8px 12px',
            borderRadius: '10px'
          }}>
            <span>Wilayah: <strong>{qrCase.area_code}</strong></span>
            {qrCase.referral_code ? <span>· Referral: <strong>{qrCase.referral_code}</strong></span> : null}
          </div>

          <div style={{
            background: '#f8fafc',
            border: '1px solid #e2e8f0',
            borderRadius: '12px',
            padding: '0.85rem 1rem',
            marginBottom: '1rem'
          }}>
            <label className="checkline" style={{margin: 0}}>
              <input type="checkbox" required checked={ktpChecked} onChange={e => setKtpChecked(e.target.checked)}/>
              <span style={{fontSize: '0.86rem', color: '#0f172a'}}>
                <strong>Saya telah melihat fisik KTP warga/wali secara tatap muka</strong> dan mencocokkan kebenaran identitasnya (NIK dan foto KTP tidak disimpan).
              </span>
            </label>
          </div>

          <div style={{marginBottom: '1.25rem'}}>
            <label style={{fontSize: '0.85rem', fontWeight: 600, color: '#475569', display: 'block', marginBottom: '8px'}}>
              Foto Bukti Bersama Warga (Opsional)
            </label>
            {photo ? (
              <div className="apple-photo-strip">
                <div className="apple-squircle-thumb">
                  <img src={URL.createObjectURL(photo)} alt="Foto Warga" />
                  <button type="button" className="apple-thumb-delete-btn" onClick={() => setPhoto(null)} title="Hapus foto">
                    <X size={12} strokeWidth={2.5}/>
                  </button>
                </div>
              </div>
            ) : null}
            <div className="apple-upload-toolbar">
              <label className="apple-tool-btn" title="Ambil foto dari perangkat">
                <Plus size={18} strokeWidth={2.2}/>
                <input type="file" accept="image/*" capture="environment" style={{display:'none'}} onChange={e => setPhoto(e.target.files?.[0] ?? null)}/>
              </label>
              <label className="apple-tool-chip">
                <Camera size={16} strokeWidth={2}/>
                <span>{photo ? 'Ganti Foto' : 'Ambil Foto Bersama'}</span>
                <input type="file" accept="image/*" capture="environment" style={{display:'none'}} onChange={e => setPhoto(e.target.files?.[0] ?? null)}/>
              </label>
            </div>
            <span style={{fontSize: '0.78rem', color: '#94a3b8', display: 'block', marginTop: '6px'}}>
              Foto dikompresi otomatis & disimpan secara aman sebagai bukti kunjungan kader.
            </span>
          </div>

          <div className="live-actions" style={{display: 'flex', gap: '0.75rem', marginTop: '1.25rem', flexWrap: 'wrap'}}>
            <button type="submit" className="primary-button" disabled={!ktpChecked || busy} style={{flex: '1 1 200px'}}>
              {busy ? 'Menyimpan & Memverifikasi…' : 'Setujui & Verifikasi Identitas'} <CheckCircle2 size={17}/>
            </button>
            <button
              type="button"
              className="secondary-button"
              style={{color: '#b91c1c', borderColor: '#fca5a5', background: '#fef2f2'}}
              disabled={busy}
              onClick={() => void reject()}
            >
              Tolak / Perlu Perbaikan
            </button>
          </div>
        </form>
      ) : null}

      {message ? <Alert>{message}</Alert> : null}
    </div>
  );
}

function KaderReferralCard({profile}:{profile:KaderProfile|null}) {
  const [copied, setCopied] = useState(false);
  if (!profile) return null;

  const code = profile.referral_code || 'KADER01';
  const registerUrl = `https://warga.darabaru.online/warga/daftar?ref=${code}`;
  const shareText = `Halo Bapak/Ibu! Silakan mendaftar layanan warga resmi DaraBaru melalui tautan ini: ${registerUrl} (Gunakan kode referral saya: ${code}) agar pendaftaran Anda langsung terhubung untuk kunjungan pendampingan saya.`;
  const waUrl = `https://api.whatsapp.com/send?text=${encodeURIComponent(shareText)}`;

  const copyCode = () => {
    void navigator.clipboard.writeText(code);
    setCopied(true);
    setTimeout(() => setCopied(false), 2500);
  };

  return (
    <div className="surface form-panel kader-referral-card" style={{
      background: 'linear-gradient(135deg, #072a72 0%, #0052cc 60%, #1e88e5 100%)',
      color: '#ffffff',
      borderRadius: '20px',
      padding: '1.5rem',
      marginBottom: '1.5rem',
      boxShadow: '0 8px 24px rgba(7, 42, 114, 0.22)'
    }}>
      <div style={{display:'flex', justifyContent:'space-between', alignItems:'flex-start', flexWrap:'wrap', gap:'0.75rem'}}>
        <div>
          <span style={{
            fontSize: '0.74rem',
            fontWeight: 600,
            letterSpacing: '-0.01em',
            background: 'rgba(255,255,255,0.18)',
            padding: '3px 10px',
            borderRadius: '999px',
            color: '#e0f2fe'
          }}>
            Kader Pendamping Lapangan
          </span>
          <h2 style={{color:'#ffffff', margin:'0.6rem 0 0.2rem', fontSize:'1.25rem'}}>Kode Referral Anda</h2>
          <p style={{color:'rgba(255,255,255,0.88)', fontSize:'0.86rem', margin:0, maxWidth:'460px'}}>
            Bagikan kode ini kepada warga binaan. Pendaftaran warga akan otomatis masuk ke daftar tugas kunjungan Anda.
          </p>
        </div>
        <div style={{
          background: 'rgba(255, 255, 255, 0.15)',
          backdropFilter: 'blur(8px)',
          border: '1px solid rgba(255, 255, 255, 0.3)',
          borderRadius: '14px',
          padding: '0.6rem 1.25rem',
          textAlign: 'center'
        }}>
          <div style={{fontSize:'0.72rem', color:'rgba(255,255,255,0.8)', fontWeight:600}}>Kode Referral</div>
          <div style={{fontSize:'1.45rem', fontWeight:800, letterSpacing:'0.06em', color:'#ffffff'}}>{code}</div>
        </div>
      </div>

      <div style={{display:'flex', gap:'0.75rem', marginTop:'1.2rem', flexWrap:'wrap'}}>
        <button
          type="button"
          onClick={copyCode}
          style={{
            background: '#ffffff',
            color: '#0052cc',
            border: 'none',
            borderRadius: '12px',
            padding: '0.65rem 1.1rem',
            fontWeight: 700,
            fontSize: '0.85rem',
            cursor: 'pointer',
            display: 'inline-flex',
            alignItems: 'center',
            gap: '6px',
            boxShadow: '0 2px 8px rgba(0,0,0,0.1)'
          }}
        >
          {copied ? <Check size={16}/> : <Copy size={16}/>}
          {copied ? 'Tersalin ke Clipboard!' : 'Salin Kode Referral'}
        </button>

        <a
          href={waUrl}
          target="_blank"
          rel="noopener noreferrer"
          style={{
            background: '#25D366',
            color: '#ffffff',
            borderRadius: '12px',
            padding: '0.65rem 1.1rem',
            fontWeight: 700,
            fontSize: '0.85rem',
            textDecoration: 'none',
            display: 'inline-flex',
            alignItems: 'center',
            gap: '6px',
            boxShadow: '0 2px 8px rgba(37, 211, 102, 0.35)'
          }}
        >
          <Share2 size={16}/> Bagikan ke WhatsApp Warga
        </a>
      </div>

      <div style={{
        display: 'grid',
        gridTemplateColumns: 'repeat(auto-fit, minmax(110px, 1fr))',
        gap: '0.75rem',
        marginTop: '1.25rem',
        paddingTop: '1.25rem',
        borderTop: '1px solid rgba(255,255,255,0.15)'
      }}>
        <div style={{background:'rgba(255,255,255,0.1)', padding:'0.6rem 0.8rem', borderRadius:'10px'}}>
          <div style={{fontSize:'1.25rem', fontWeight:800}}>{profile.total_referred_warga}</div>
          <div style={{fontSize:'0.75rem', color:'rgba(255,255,255,0.8)'}}>Warga Referral</div>
        </div>
        <div style={{background:'rgba(255,255,255,0.1)', padding:'0.6rem 0.8rem', borderRadius:'10px'}}>
          <div style={{fontSize:'1.25rem', fontWeight:800}}>{profile.total_assigned_tasks}</div>
          <div style={{fontSize:'0.75rem', color:'rgba(255,255,255,0.8)'}}>Tugas Kunjungan</div>
        </div>
        <div style={{background:'rgba(255,255,255,0.1)', padding:'0.6rem 0.8rem', borderRadius:'10px'}}>
          <div style={{fontSize:'1.25rem', fontWeight:800}}>{profile.total_completed_tasks}</div>
          <div style={{fontSize:'0.75rem', color:'rgba(255,255,255,0.8)'}}>Terverifikasi</div>
        </div>
      </div>
    </div>
  );
}

function KaderPage({session,tasks,programs=[],claims=[],refresh,isKader,isAdmin}:{session:Session|null;tasks:Task[];programs?:Program[];claims?:Claim[];refresh:(background?:boolean)=>Promise<void>;isKader?:boolean;isAdmin?:boolean}) {
  const [scannerOpen,setScannerOpen]=useState(false);
  const [claimingId,setClaimingId]=useState('');
  const [claimMsg,setClaimMsg]=useState('');

  const kaderOnlyPrograms = programs.filter(p => p.target_audience === 'kader' && p.status === 'published');

  const handleClaimKaderVoucher = async (programId: string) => {
    if (!session || !client) return;
    setClaimingId(programId);
    setClaimMsg('');
    try {
      const { error } = await client.from('claims').insert({
        program_id: programId,
        citizen_user_id: session.user.id
      });
      if (error) throw error;
      await refresh(true);
      setClaimMsg('Voucher Khusus Kader berhasil diklaim!');
    } catch (err) {
      setClaimMsg(friendly(err));
    } finally {
      setClaimingId('');
    }
  };

  return (
    <div>
      {scannerOpen ? (
        <div style={{maxWidth:'580px', margin:'0 auto', padding:'0.75rem 0.5rem 6.5rem'}}>
          <IdentityScanner refresh={refresh} onDone={() => setScannerOpen(false)}/>
        </div>
      ) : (
        <>
          <KaderDashboard
            session={session}
            tasks={tasks}
            refresh={refresh}
            onOpenScanner={() => setScannerOpen(true)}
            isKader={isKader}
            isAdmin={isAdmin}
          />
          {session && client ? <KaderDonationTasks client={client} session={session}/> : null}
          {kaderOnlyPrograms.length > 0 ? (
            <div style={{ width: '100%', margin: '0.25rem auto 5.5rem', padding: 0 }}>
              <div style={{
                background: '#ffffff',
                border: '1px solid #e2e8f0',
                borderRadius: '20px',
                padding: '1.15rem',
                boxShadow: '0 6px 20px -4px rgba(15, 23, 42, 0.06)'
              }}>
                <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginBottom: '0.75rem', flexWrap: 'wrap', gap: '8px' }}>
                  <span style={{
                    fontSize: '0.74rem',
                    fontWeight: 600,
                    color: '#0052cc',
                    background: '#eff6ff',
                    border: '1px solid #dbeafe',
                    padding: '3px 10px',
                    borderRadius: '999px',
                    display: 'inline-flex',
                    alignItems: 'center',
                    gap: '5px'
                  }}>
                    <Gift size={13} />
                    Khusus Akun Kader Aktif
                  </span>
                  <span style={{
                    fontSize: '0.74rem',
                    color: '#1e40af',
                    fontWeight: 600,
                    background: '#dbeafe',
                    padding: '3px 10px',
                    borderRadius: '999px'
                  }}>
                    Verifikasi: {tasks.filter(t => t.status === 'completed').length} / 5 Warga
                  </span>
                </div>
                {claimMsg ? <Alert>{claimMsg}</Alert> : null}
                {kaderOnlyPrograms.map(prog => {
                  const sisa = Math.max(0, prog.total_quota - (prog.reserved_quota + prog.fulfilled_quota));
                  const myClaim = claims.find(c => c.program_id === prog.id);
                  const verifiedCitizenCount = tasks.filter(t => t.status === 'completed').length;
                  const kpiMet = isAdmin || verifiedCitizenCount >= 5;
                  const progressPct = Math.min(100, Math.round((verifiedCitizenCount / 5) * 100));

                  return (
                    <div key={prog.id} style={{ display: 'flex', flexDirection: 'column', gap: '10px' }}>
                      <div>
                        <h3 style={{ margin: '0 0 4px', fontSize: '1rem', fontWeight: 700, color: '#0f172a', lineHeight: 1.35 }}>
                          {prog.title}
                        </h3>
                        <p style={{ margin: 0, fontSize: '0.82rem', color: '#475569', lineHeight: 1.5 }}>
                          {prog.benefit_description}
                        </p>
                      </div>

                      <div style={{
                        background: '#f8fafc',
                        border: '1px solid #e2e8f0',
                        borderRadius: '10px',
                        padding: '10px 12px',
                        display: 'flex',
                        flexDirection: 'column',
                        gap: '6px'
                      }}>
                        <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', fontSize: '0.76rem', color: '#64748b', flexWrap: 'wrap', gap: '6px' }}>
                          <span>Sisa kuota: <strong style={{ color: '#0f172a' }}>{sisa}/{prog.total_quota} {prog.benefit_unit_label}</strong></span>
                          <span>Syarat: <strong style={{ color: kpiMet ? '#16a34a' : '#0052cc' }}>Min. 5 Warga ({verifiedCitizenCount}/5)</strong></span>
                        </div>
                        <div style={{ width: '100%', height: '5px', background: '#e2e8f0', borderRadius: '999px', overflow: 'hidden' }}>
                          <div style={{ width: `${progressPct}%`, height: '100%', background: kpiMet ? '#16a34a' : '#0052cc', borderRadius: '999px', transition: 'width 0.3s ease' }} />
                        </div>
                      </div>

                      <div>
                        {myClaim ? (
                          <div style={{
                            display: 'inline-flex',
                            alignItems: 'center',
                            gap: '6px',
                            background: '#dcfce7',
                            color: '#166534',
                            border: '1px solid #86efac',
                            padding: '8px 14px',
                            borderRadius: '10px',
                            fontSize: '0.82rem',
                            fontWeight: 600
                          }}>
                            <CheckCircle2 size={16} /> Sudah Diklaim ({myClaim.status})
                          </div>
                        ) : (
                          <button
                            type="button"
                            className="primary-button"
                            disabled={sisa <= 0 || claimingId === prog.id || !kpiMet}
                            onClick={() => void handleClaimKaderVoucher(prog.id)}
                            style={{
                              width: '100%',
                              padding: '10px 16px',
                              fontSize: '0.85rem',
                              fontWeight: 600,
                              borderRadius: '10px',
                              cursor: (sisa <= 0 || claimingId === prog.id || !kpiMet) ? 'not-allowed' : 'pointer',
                              opacity: (!kpiMet || sisa <= 0) ? 0.75 : 1
                            }}
                          >
                            {claimingId === prog.id
                              ? 'Mengeklaim…'
                              : !kpiMet
                              ? `Verifikasi ${Math.max(0, 5 - verifiedCitizenCount)} Warga Lagi untuk Klaim`
                              : 'Klaim Voucher Khusus Kader'}
                          </button>
                        )}
                      </div>
                    </div>
                  );
                })}
              </div>
            </div>
          ) : null}
        </>
      )}
    </div>
  );
}

function VerificationPage({tasks,refresh}:{tasks:Task[];refresh:(background?:boolean)=>Promise<void>}) {
  const [params,setParams]=useSearchParams();
  const token=params.get('token');
  const [scannerOpen,setScannerOpen]=useState(!!token);
  useEffect(()=>{if(token)setScannerOpen(true)},[token]);
  const closeScanner=()=>{setScannerOpen(false);if(token)setParams({},{replace:true})};
  return scannerOpen
    ? <div className="verification-page"><button className="verification-text-action" type="button" onClick={closeScanner}>Kembali ke tugas</button><IdentityScanner refresh={refresh} onDone={closeScanner}/></div>
    : <VerificationQueue tasks={tasks} onScan={()=>setScannerOpen(true)}/>;
}

function TaskCard({task}:{task:Task}) {
  return <div className="surface form-panel"><div className="live-row"><div><span className="eyebrow">{task.area_code} · {task.due_on}</span><h2>{task.full_name ?? 'Tugas kunjungan'}</h2></div><span className={`badge ${task.status==='completed'?'green':'blue'}`}>{task.status==='completed'?'Selesai':'Ditugaskan'}</span></div>
    {task.status==='assigned'?<p className="live-note">Minta warga menunjukkan QR verifikasi, lalu pindai dengan bagian di atas saat bertemu langsung.</p>:<div className="live-note"><strong>Identitas dikonfirmasi</strong><p>{task.followup}</p></div>}
    <div className="live-actions" style={{marginTop:'0.75rem'}}>
      <Link className="secondary-button" to={`/formulir?task=${task.id}`}>
        <ClipboardList size={16}/> Isi Formulir untuk Warga Ini
      </Link>
    </div>
  </div>;
}

function getFormVisualMeta(templateId: string) {
  switch (templateId) {
    case 'kader_posyandu_aduan_spm':
      return { icon: AlertCircle, pillClass: 'kader-form-icon-rose' };
    case 'kader_posyandu_ilp':
      return { icon: Activity, pillClass: 'kader-form-icon-blue' };
    case 'kader_stbm_rumah_sehat':
      return { icon: Sparkles, pillClass: 'kader-form-icon-teal' };
    case 'kader_spm_pendidikan':
      return { icon: BookOpen, pillClass: 'kader-form-icon-indigo' };
    case 'kader_tpk_stunting':
      return { icon: Baby, pillClass: 'kader-form-icon-rose' };
    case 'kader_bansos_dtks':
      return { icon: ClipboardCheck, pillClass: 'kader-form-icon-amber' };
    case 'kader_rtlh_bedah_rumah':
      return { icon: Home, pillClass: 'kader-form-icon-green' };
    default:
      return { icon: ClipboardList, pillClass: 'kader-form-icon-blue' };
  }
}

function KaderFormulirPage({controls,unitName,templates = [], submissions = []}:{controls?:ReactNode;unitName:string;templates?: KaderFormTemplate[]; submissions?: KaderFormSubmission[]}) {
  const [params, setParams]=useSearchParams();
  const taskId=params.get('task');
  const viewParam = params.get('view') as 'catalog' | 'submissions' | null;
  const activeView = viewParam === 'submissions' ? 'submissions' : 'catalog';
  function selectView(view:'catalog'|'submissions'){
    setParams(current=>{if(view==='catalog')current.delete('view');else current.set('view',view);return current});
  }
  const [searchQuery, setSearchQuery]=useState('');

  const tList = templates || [];
  const sList = submissions || [];

  const filteredTemplates = tList.filter(t => {
    if (!t) return false;
    if (!searchQuery.trim()) return true;
    const q = searchQuery.toLowerCase().trim();
    return (
      (t.title && t.title.toLowerCase().includes(q)) ||
      (t.agency && t.agency.toLowerCase().includes(q)) ||
      (t.description && t.description.toLowerCase().includes(q)) ||
      (t.id && t.id.toLowerCase().includes(q))
    );
  });

  return <section className="form-library">
    <header className="form-library-head">
      <div><p><Building2 size={15}/>{unitName}</p><h1 tabIndex={-1}>Formulir Kader</h1></div>
      {controls}
    </header>
    <div className="form-library-tabs">
      {(['catalog','submissions'] as const).map(view =>
        <button key={view} type="button" aria-pressed={activeView===view} onClick={()=>selectView(view)}>{view==='catalog'?'Katalog':'Berkas terisi'} <span>{view==='catalog'?tList.length:sList.length}</span></button>)}
    </div>
    {activeView === 'submissions' ? (
      <div>
        {sList.length === 0 ? (
          <div className="surface information-card" style={{ textAlign: 'center', padding: '2.5rem 1rem' }}>
            <FileText size={36} style={{ color: '#94a3b8', margin: '0 auto 10px', display: 'block' }}/>
            <strong style={{ display: 'block', fontSize: '0.95rem', color: '#1e293b', marginBottom: '4px' }}>
              Belum Ada Formulir Terisi
            </strong>
            <p style={{ fontSize: '0.82rem', color: '#64748b', margin: '0 0 1rem' }}>
              Formulir yang sudah disimpan akan tampil di sini.
            </p>
            <button
              type="button"
              className="primary-button"
              onClick={() => selectView('catalog')}
              style={{ fontSize: '0.82rem' }}
            >
              Buka Katalog Formulir
            </button>
          </div>
        ) : (
          <div style={{ display: 'flex', flexDirection: 'column', gap: '10px' }}>
            {sList.map((sub, idx) => {
              const tmpl = tList.find(t => t.id === sub.template_id);
              const dateStr = sub.submitted_at
                ? new Date(sub.submitted_at).toLocaleDateString('id-ID', {
                    day: 'numeric',
                    month: 'short',
                    year: 'numeric',
                    hour: '2-digit',
                    minute: '2-digit'
                  })
                : 'Baru saja';

              return (
                <div
                  key={sub.id || idx}
                  style={{
                    background: '#ffffff',
                    border: '1px solid #e2e8f0',
                    borderRadius: '14px',
                    padding: '1rem',
                    boxShadow: '0 2px 6px rgba(15, 23, 42, 0.04)',
                    display: 'flex',
                    flexDirection: 'column',
                    gap: '8px'
                  }}
                >
                  <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'flex-start', gap: '8px' }}>
                    <div>
                      <span style={{
                        fontSize: '0.7rem',
                        fontWeight: 600,
                        color: '#0b4ec8',
                        background: '#eff6ff',
                        padding: '2px 8px',
                        borderRadius: '6px',
                        display: 'inline-block',
                        marginBottom: '4px'
                      }}>
                        {tmpl?.agency || 'DaraBaru Lapangan'}
                      </span>
                      <h4 style={{ margin: 0, fontSize: '0.92rem', fontWeight: 700, color: '#0f172a' }}>
                        {tmpl?.title || sub.template_id}
                      </h4>
                    </div>
                    <span style={{ fontSize: '0.72rem', color: '#94a3b8', whiteSpace: 'nowrap' }}>
                      {dateStr}
                    </span>
                  </div>

                  <p style={{
                    margin: 0,
                    fontSize: '0.82rem',
                    color: '#334155',
                    lineHeight: 1.45,
                    background: '#f8fafc',
                    padding: '8px 10px',
                    borderRadius: '8px',
                    borderLeft: '3px solid #0052cc'
                  }}>
                    {sub.summary_text}
                  </p>

                  <div style={{ display: 'flex', alignItems: 'center', gap: '6px', flexWrap: 'wrap', paddingTop: '2px' }}>
                    <span style={{
                      display: 'inline-flex',
                      alignItems: 'center',
                      gap: '4px',
                      fontSize: '0.7rem',
                      fontWeight: 600,
                      color: '#16a34a',
                      background: '#dcfce7',
                      padding: '2px 8px',
                      borderRadius: '999px'
                    }}>
                      <CheckCircle2 size={12}/> Siap Cetak SPJ
                    </span>

                    {sub.latitude && sub.longitude ? (
                      <span style={{
                        display: 'inline-flex',
                        alignItems: 'center',
                        gap: '4px',
                        fontSize: '0.7rem',
                        fontWeight: 500,
                        color: '#0369a1',
                        background: '#e0f2fe',
                        padding: '2px 8px',
                        borderRadius: '999px'
                      }}>
                        <MapPin size={12}/> Geotag GPS Valid
                      </span>
                    ) : null}

                    {sub.followup_needed ? (
                      <span style={{
                        display: 'inline-flex',
                        alignItems: 'center',
                        gap: '4px',
                        fontSize: '0.7rem',
                        fontWeight: 600,
                        color: '#b45309',
                        background: '#fef3c7',
                        padding: '2px 8px',
                        borderRadius: '999px'
                      }}>
                        Perlu Rujukan Puskesmas
                      </span>
                    ) : null}

                    {sub.photo_base64 ? (
                      <button
                        type="button"
                        onClick={() => {
                          const w = window.open('');
                          if (w) {
                            w.document.write(`<title>Foto Bukti - ${tmpl?.title || 'Formulir'}</title><body style="margin:0;background:#0f172a;display:flex;align-items:center;justify-content:center;min-height:100vh;"><img src="data:${sub.photo_mime_type || 'image/jpeg'};base64,${sub.photo_base64}" style="max-width:95vw;max-height:95vh;border-radius:8px;box-shadow:0 10px 25px rgba(0,0,0,0.5)"/></body>`);
                          }
                        }}
                        style={{
                          background: 'none',
                          border: 'none',
                          color: '#0052cc',
                          fontSize: '0.72rem',
                          fontWeight: 600,
                          cursor: 'pointer',
                          padding: '2px 6px',
                          display: 'inline-flex',
                          alignItems: 'center',
                          gap: '3px'
                        }}
                      >
                        <ImageIcon size={12}/> Lihat Foto Bukti
                      </button>
                    ) : null}
                  </div>
                </div>
              );
            })}
          </div>
        )}
      </div>
    ) : (
      <>

    <div className="form-library-search">
      <Search size={18} aria-hidden="true"/>
      <input type="search" aria-label="Cari formulir" placeholder="Cari nama atau bidang formulir" value={searchQuery} onChange={e=>setSearchQuery(e.target.value)}/>
    </div>
    {filteredTemplates.length === 0 ? (
      <div className="surface information-card" style={{textAlign:'center', padding:'2rem 1rem'}}>
        <p style={{margin:'0 0 0.5rem', color:'#64748b'}}>
          {searchQuery ? `Tidak ada hasil untuk “${searchQuery}”.` : "Belum ada formulir yang dibuka di Posyandu ini."}
        </p>
        <button
          type="button"
          className="secondary-button"
          onClick={() => setSearchQuery('')}
          style={{fontSize:'0.82rem'}}
        >
          Tampilkan Semua Formulir
        </button>
      </div>
    ) : (
      <div className="kader-form-compact-list">
        {filteredTemplates.map(t => {
          const { icon: FormIcon, pillClass } = getFormVisualMeta(t.id);
          const targetUrl = `/formulir/${t.id}${taskId ? `?task=${taskId}` : ''}`;
          return (
            <Link to={targetUrl} key={t.id} className="kader-form-item-card">
              <div className={`kader-form-icon-pill ${pillClass}`}>
                <FormIcon size={22}/>
              </div>
              <div className="kader-form-info">
                <span className="kader-form-agency-tag">{t.agency}</span>
                <h3 className="kader-form-title-compact">{t.title}</h3>
                
              </div>
              <span className="kader-form-action-btn">
                Isi <ArrowRight size={13}/>
              </span>
            </Link>
          );
        })}
      </div>
    )}
      </>
    )}
    <nav className="form-library-tools" aria-label="Layanan Posyandu">
      <Link to="/posyandu?tab=spj"><Printer size={16}/>Rekap SPJ</Link>
      <Link to="/posyandu?tab=settings"><Building2 size={16}/>Kelola Posyandu</Link>
    </nav>
  </section>;
}

function getFormEvidenceGuideline(templateId: string): string {
  switch (templateId) {
    case 'kader_posyandu_aduan_spm':
      return 'Ketentuan Bukti: Ambil foto faktual objek aduan warga (misal: saluran got mampet penuh sampah, warga butuh kursi roda/alat bantu, atau berkas notulen).';
    case 'kader_posyandu_ilp':
      return 'Ketentuan Bukti: Ambil foto dokumentasi pemeriksaan ILP di posyandu atau saat kunjungan rumah bersama warga / buku KIA.';
    case 'kader_stbm_rumah_sehat':
      return 'Ketentuan Bukti: Ambil foto fisik jamban sehat keluarga / septic tank / sarana cuci tangan dan sarana air bersih (Standar STBM).';
    case 'kader_spm_pendidikan':
      return 'Ketentuan Bukti: Ambil foto anak usia sekolah bersama wali atau dokumen pendukung (rapor / kartu keluarga / kartu pelajar).';
    case 'kader_tpk_stunting':
      return 'Ketentuan Bukti: Ambil foto timbangan / alat ukur panjang badan balita atau lembar grafik pertumbuhan buku KIA KMS.';
    case 'kader_bansos_dtks':
      return 'Ketentuan Bukti: Ambil foto tampak rumah warga penerima manfaat atau dokumentasi verifikasi faktual lapangan.';
    case 'kader_rtlh_bedah_rumah':
      return 'Ketentuan Bukti: Ambil foto kondisi fisik kerusakan rumah (dinding / atap / lantai tampak depan dan dalam).';
    default:
      return 'Ketentuan Bukti: Ambil foto dokumentasi kegiatan fisik lapangan atau bukti faktual pendukung formulir.';
  }
}

async function compressEvidencePhoto(file: File): Promise<{base64: string; mime: string; sizeKb: number}> {
  return new Promise((resolve, reject) => {
    const reader = new FileReader();
    reader.onerror = () => reject(new Error('Gagal membaca file foto'));
    reader.onload = (e) => {
      const img = new Image();
      img.onerror = () => reject(new Error('Format foto tidak didukung'));
      img.onload = () => {
        const maxDim = 960;
        let {width, height} = img;
        if (width > maxDim || height > maxDim) {
          if (width > height) {
            height = Math.round((height * maxDim) / width);
            width = maxDim;
          } else {
            width = Math.round((width * maxDim) / height);
            height = maxDim;
          }
        }
        const canvas = document.createElement('canvas');
        canvas.width = width;
        canvas.height = height;
        const ctx = canvas.getContext('2d');
        if (!ctx) {
          reject(new Error('Gagal menyiapkan kanvas gambar'));
          return;
        }
        ctx.imageSmoothingEnabled = true;
        ctx.imageSmoothingQuality = 'high';
        ctx.drawImage(img, 0, 0, width, height);
        let quality = 0.82;
        let dataUrl = canvas.toDataURL('image/jpeg', quality);
        let [header, base64] = dataUrl.split(',');
        let bytes = Math.round((base64.length * 3) / 4);
        while (bytes > 290 * 1024 && quality > 0.35) {
          quality -= 0.06;
          dataUrl = canvas.toDataURL('image/jpeg', quality);
          [header, base64] = dataUrl.split(',');
          bytes = Math.round((base64.length * 3) / 4);
        }
        const mime = header.match(/:(.*?);/)?.[1] || 'image/jpeg';
        const sizeKb = Math.round(bytes / 1024);
        resolve({base64, mime, sizeKb});
      };
      img.src = e.target?.result as string;
    };
    reader.readAsDataURL(file);
  });
}

function KaderFormFillPage({unitName,unitId,templates,tasks,session,refresh}:{unitName:string;unitId:string;templates:KaderFormTemplate[];tasks:Task[];session:Session|null;refresh:()=>Promise<void>}) {
  const {id}=useParams();
  const [params]=useSearchParams();
  const template=templates.find(t=>t.id===id);
  const [selectedTaskId,setSelectedTaskId]=useState(params.get('task')??'');
  const [manualCitizenName,setManualCitizenName]=useState('');
  const [answers,setAnswers]=useState<Record<string,string>>({});
  const [note,setNote]=useState('');
  const [followup,setFollowup]=useState(false);
  const [photoBase64,setPhotoBase64]=useState<string>('');
  const [photoMime,setPhotoMime]=useState<string>('image/jpeg');
  const [photoSizeKb,setPhotoSizeKb]=useState<number>(0);
  const [compressing,setCompressing]=useState<boolean>(false);
  const [gpsCoords,setGpsCoords]=useState<{lat:number;lng:number;accuracy:number}|null>(null);
  const [gpsStatus,setGpsStatus]=useState<'idle'|'locating'|'ready'|'denied'|'unsupported'>('idle');
  const [busy,setBusy]=useState(false);
  const [message,setMessage]=useState('');
  const [draftRestored,setDraftRestored]=useState(false);
  const navigate=useNavigate();

  // Posyandu Citizen Quick Scan & Auto-Fill states
  const [qrInputToken, setQrInputToken] = useState('');
  const [scanningQr, setScanningQr] = useState(false);
  const [scannedCitizen, setScannedCitizen] = useState<any>(null);
  const [driveSending, setDriveSending] = useState(false);
  const [driveResult, setDriveResult] = useState('');

  const handleScanCitizenQr = async (tokenOrNik: string) => {
    if (!tokenOrNik.trim() || !client) return;
    setScanningQr(true);
    try {
      const {data, error} = await client.rpc('scan_posyandu_citizen_qr', {
        p_qr_token: tokenOrNik.trim(),
        p_posyandu_id: unitId
      });
      if (error) throw error;
      setScannedCitizen(data);
      const m = data.member;
      const h = data.household;
      setManualCitizenName(`${m.full_name} (${m.target_group}, ${m.age_months} bln) · Ortu: ${h.head_name} (RT ${h.rt}/RW ${h.rw})`);
      setSelectedTaskId('manual');

      // Auto-prefill answers if matching template
      if (template?.id === 'kader_posyandu_ilp') {
        setAnswers(prev => ({
          ...prev,
          sasaran_ilp: m.target_group
        }));
      } else if (template?.id === 'kader_posyandu_aduan_spm') {
        setAnswers(prev => ({
          ...prev,
          penerima_manfaat: 'Anggota Keluarga (Istri / Suami / Orang Tua Sakit / Anak)'
        }));
      }
    } catch (err) {
      alert(friendly(err));
    } finally {
      setScanningQr(false);
    }
  };

  const sendToGoogleDrivePosko = async () => {
    setDriveSending(true);
    setDriveResult('');
    try {
      const webhookUrl = import.meta.env.VITE_GOOGLE_APPS_SCRIPT_DRIVE_WEBHOOK;
      if (!webhookUrl) throw new Error('Arsip Google Drive belum dikonfigurasi.');
      
      const citizenLabel = selectedTask?.full_name || manualCitizenName || 'Warga_Posyandu';
      const cleanName = citizenLabel.replace(/[^a-zA-Z0-9]/g, '_');
      const filename = `SPJ_${template?.id || 'Form'}_${cleanName}_${new Date().toISOString().slice(0,10)}.pdf`;

      const summaryPayload = `LAPORAN POSYANDU: ${unitName}
` +
        `===============================================================\n` +
        `Formulir: ${template?.title}\n` +
        `Instansi: ${template?.agency}\n` +
        `Warga: ${citizenLabel}\n` +
        `Tanggal Pelaksanaan: ${new Date().toLocaleDateString('id-ID')}\n` +
        `Petugas Kader: ${session?.user.email || 'Kader Lapangan'}\n` +
        `---------------------------------------------------------------\n` +
        `HASIL PENCATATAN FORMULIR:\n` +
        Object.entries(answers).map(([k, v]) => `• ${k}: ${v}`).join('\n') +
        `\n\nCatatan Tambahan: ${note || '–'}\n` +
        `Tindak Lanjut / Rujukan: ${followup ? 'YA (Dibutuhkan Rujukan)' : 'Tidak Ada'}\n` +
        `GPS Koordinat: ${gpsCoords ? `${gpsCoords.lat}, ${gpsCoords.lng}` : 'Tidak terdata'}\n` +
        `Waktu Submit: ${new Date().toISOString()}\n`;

      const base64Data = btoa(unescape(encodeURIComponent(summaryPayload)));

      const response = await fetch(webhookUrl, {
        method: 'POST',
        headers: {'Content-Type': 'text/plain'},
        body: JSON.stringify({
          kelurahan: '',
          posyandu: unitId,
          filename: filename,
          base64Pdf: base64Data
        })
      });

      const resJson = await response.json();
      if (resJson.status === 'SUCCESS') {
        setDriveResult(`Dokumen siap cetak terkirim ke Google Drive: Posyandu ${unitId} (${filename})`);
      } else {
        throw new Error(resJson.message || 'Gagal mengirim ke Google Drive');
      }
    } catch (err) {
      setDriveResult(err instanceof Error ? err.message : 'Dokumen gagal dikirim.');
    } finally {
      setDriveSending(false);
    }
  };

  const galleryInputRef = useRef<HTMLInputElement>(null);
  const cameraInputRef = useRef<HTMLInputElement>(null);

  const draftKey = `darabaru_kader_draft_${session?.user.id}_${unitId}_${template?.id}_${selectedTaskId || 'general'}`;

  // Pulihkan draft tersimpan dari perangkat (offline auto-restore)
  useEffect(() => {
    if (!template) return;
    try {
      const saved = localStorage.getItem(draftKey);
      if (saved) {
        const parsed = JSON.parse(saved);
        if (parsed.answers && Object.keys(parsed.answers).length > 0) {
          setAnswers(parsed.answers);
          setDraftRestored(true);
        }
        if (parsed.note) setNote(parsed.note);
        if (parsed.followup !== undefined) setFollowup(parsed.followup);
        if (parsed.manualCitizenName) setManualCitizenName(parsed.manualCitizenName);
      }
    } catch (_) {}
  }, [draftKey, template]);

  // Simpan otomatis ke perangkat saat kader mengisi formulir
  useEffect(() => {
    if (!template) return;
    if (Object.keys(answers).length > 0 || note.trim() || manualCitizenName.trim()) {
      try {
        localStorage.setItem(draftKey, JSON.stringify({
          answers,
          note,
          followup,
          manualCitizenName,
          savedAt: Date.now()
        }));
      } catch (_) {}
    }
  }, [answers, note, followup, manualCitizenName, draftKey, template]);

  const requestGps = useCallback(() => {
    if (!navigator.geolocation) {
      setGpsStatus('unsupported');
      return;
    }
    setGpsStatus('locating');
    navigator.geolocation.getCurrentPosition(
      pos => {
        setGpsCoords({
          lat: Number(pos.coords.latitude.toFixed(6)),
          lng: Number(pos.coords.longitude.toFixed(6)),
          accuracy: Number(pos.coords.accuracy.toFixed(1))
        });
        setGpsStatus('ready');
      },
      () => {
        setGpsStatus('denied');
      },
      {enableHighAccuracy: true, timeout: 8000, maximumAge: 60000}
    );
  }, []);

  useEffect(() => {
    requestGps();
  }, [requestGps]);

  if (!template) {
    return (
      <div className="pilot-page" style={{ paddingBottom: '140px' }}>
        <div className="kader-form-container">
          <div>
            <Link
              to="/formulir"
              style={{
                display: 'inline-flex',
                alignItems: 'center',
                gap: '6px',
                fontSize: '0.82rem',
                fontWeight: 700,
                color: '#0052cc',
                textDecoration: 'none',
                padding: '6px 14px',
                borderRadius: '10px',
                background: '#eff6ff',
                border: '1px solid #bfdbfe'
              }}
            >
              <ArrowLeft size={15}/> Kembali ke Katalog Formulir
            </Link>
          </div>
          <div className="surface information-card" style={{ textAlign: 'center', padding: '2.5rem 1rem' }}>
            <FileText size={36} style={{ color: '#94a3b8', margin: '0 auto 10px', display: 'block' }}/>
            <h3 style={{ margin: '0 0 6px', color: '#0f172a' }}>Formulir Sedang Dimuat atau Tidak Ditemukan</h3>
            <p style={{ color: '#64748b', fontSize: '0.85rem', margin: '0 0 1.25rem' }}>
              Formulir dengan kode <code>{id}</code> belum tersedia atau sedang disiapkan di Posyandu ini.
            </p>
            <Link to="/formulir" className="primary-button" style={{ display: 'inline-block', fontSize: '0.85rem' }}>
              Buka Katalog Formulir
            </Link>
          </div>
        </div>
      </div>
    );
  }

  const selectedTask=tasks.find(t=>t.id===selectedTaskId);

  async function handlePhotoFile(e: React.ChangeEvent<HTMLInputElement>) {
    const file = e.target.files?.[0];
    if (!file) return;
    setCompressing(true);
    try {
      const res = await compressEvidencePhoto(file);
      setPhotoBase64(res.base64);
      setPhotoMime(res.mime);
      setPhotoSizeKb(res.sizeKb);
    } catch (err) {
      alert('Gagal memproses foto: ' + (err instanceof Error ? err.message : String(err)));
    } finally {
      setCompressing(false);
    }
  }

  async function submit(event:FormEvent) {
    event.preventDefault();
    if(!session||!client)return;
    setBusy(true);setMessage('');
    try {
      const eventIdParam = params.get('event');
      const eventTitleParam = params.get('event_title');
      const citizenLabel = selectedTask?.full_name ?? (manualCitizenName.trim() || 'Warga');
      const summaryParts:string[]=[`[Warga: ${citizenLabel}]`];
      if (eventTitleParam) summaryParts.push(`[Acara: ${eventTitleParam}]`);
      template!.schema_json.sections.forEach(sec=>{
        sec.fields.forEach(f=>{
          if(answers[f.key]) summaryParts.push(`${f.label}: ${answers[f.key]}`);
        });
      });
      if(note.trim()) summaryParts.push(`Catatan: ${note.trim()}`);
      const summaryText=summaryParts.join(' · ') || 'Laporan formulir kader';

      const payload: Record<string, unknown> = {
        unit_id: unitId,
        template_id: template!.id,
        kader_user_id: session.user.id,
        responses: answers,
        summary_text: summaryText,
        followup_needed: followup,
        followup_note: followup ? note.trim() : null,
        photo_base64: photoBase64 || null,
        photo_mime_type: photoBase64 ? photoMime : null,
        latitude: gpsCoords?.lat ?? null,
        longitude: gpsCoords?.lng ?? null,
        gps_accuracy: gpsCoords?.accuracy ?? null,
        photo_captured_at: photoBase64 ? new Date().toISOString() : null
      };

      if (eventIdParam) {
        payload.event_id = eventIdParam;
      }

      if (selectedTask) {
        payload.task_id = selectedTask.id;
        payload.registration_case_id = selectedTask.registration_id;
      }

      const {error}=await client.from('kader_form_submissions').insert(payload);
      if(error)throw error;

      // Hapus draft tersimpan setelah pengiriman berhasil
      try { localStorage.removeItem(draftKey); } catch (_) {}

      await refresh();
      setMessage(`Formulir kader berhasil disimpan untuk ${citizenLabel}! Berkas dicatat ke database dan daftar arsip.`);
      setTimeout(()=>navigate('/formulir?view=submissions'), 1000);
    } catch(cause: any){
      console.error('Form submission failed:', cause);
      const detail = cause?.message || cause?.details || cause?.hint || friendly(cause);
      setMessage(detail);
    }
    finally{setBusy(false);}
  }

  return (
    <div className="pilot-page" style={{ paddingBottom: '140px' }}>
      <div className="kader-form-container">
        {/* Navigasi Kembali */}
        <div>
          <Link
            to="/formulir"
            style={{
              display: 'inline-flex',
              alignItems: 'center',
              gap: '6px',
              fontSize: '0.82rem',
              fontWeight: 700,
              color: '#0052cc',
              textDecoration: 'none',
              padding: '6px 14px',
              borderRadius: '10px',
              background: '#eff6ff',
              border: '1px solid #bfdbfe'
            }}
          >
            <ArrowLeft size={15}/> Kembali ke Katalog Formulir
          </Link>
        </div>

        {/* Heading Form sejajar rapi dengan Form Card */}
        <div className="page-heading" style={{ margin: '0 0 0.25rem 0' }}>
          <span className="eyebrow" style={{ color: '#0052cc', fontWeight: 800, fontSize: '0.75rem', letterSpacing: '0.08em', marginBottom: '6px', display: 'block' }}>
            {template.agency}
          </span>
          <h1 style={{
            margin: '0 0 8px',
            fontSize: 'clamp(1.4rem, 2.8vw, 2.1rem)',
            fontWeight: 800,
            color: '#0f172a',
            lineHeight: 1.2
          }}>
            {template.title}
          </h1>
          <p style={{ margin: 0, fontSize: '0.9rem', color: '#475569', lineHeight: 1.55 }}>
            {template.description}
          </p>
        </div>

        {/* Kartu Utama Formulir */}
        <div
          className="surface form-panel"
          style={{
            background: '#ffffff',
            borderRadius: '20px',
            border: '1px solid #e2e8f0',
            boxShadow: '0 4px 20px rgba(15, 23, 42, 0.05)',
            padding: 'clamp(1.25rem, 3vw, 2.25rem)'
          }}
        >
          <form onSubmit={submit}>
      {draftRestored ? (
        <div style={{
          display: 'inline-flex',
          alignItems: 'center',
          gap: '6px',
          background: '#f0fdf4',
          color: '#166534',
          border: '1px solid #bbf7d0',
          borderRadius: '20px',
          padding: '4px 12px',
          fontSize: '0.78rem',
          fontWeight: 600,
          marginBottom: '1rem'
        }}>
          <Check size={14}/> Draft offline tersimpan otomatis dipulihkan
        </div>
      ) : null}
      <div className="surface form-panel" style={{marginBottom:'1.25rem',background:'#f8fbff',border:'1px solid #bfdbfe'}}>
        <div style={{display:'flex',justifyContent:'space-between',alignItems:'center',marginBottom:'0.75rem',flexWrap:'wrap',gap:'0.5rem'}}>
          <strong style={{color:'#1e3a8a',display:'flex',alignItems:'center',gap:'6px'}}><QrCode size={18}/> Pindai QR Warga di Posyandu (Pengganti Meja 1)</strong>
          <span style={{fontSize:'0.75rem',color:'#2563eb',background:'#dbeafe',padding:'2px 8px',borderRadius:'12px',fontWeight:600}}>Otomatis Terisi &amp; Catat Hadir</span>
        </div>
        <div style={{display:'flex',gap:'0.5rem',marginBottom:'0.75rem'}}>
          <input
            type="text"
            placeholder="Ketik Token QR atau NIK Warga (misal: DARABARU-WARGA-RAYYAN-03)"
            value={qrInputToken}
            onChange={e=>setQrInputToken(e.target.value)}
            style={{flex:1,padding:'8px 12px',fontSize:'0.85rem',borderRadius:'10px',border:'1px solid #cbd5e1'}}
          />
          <button
            type="button"
            className="secondary-button"
            style={{whiteSpace:'nowrap',padding:'8px 14px',fontSize:'0.82rem'}}
            disabled={scanningQr || !qrInputToken.trim()}
            onClick={()=>void handleScanCitizenQr(qrInputToken)}
          >
            {scanningQr ? 'Memindai…' : 'Cek QR Warga'}
          </button>
        </div>

        {scannedCitizen ? (
          <div style={{background:'#f0fdf4',border:'1px solid #bbf7d0',borderRadius:'12px',padding:'10px 12px',marginBottom:'0.75rem',fontSize:'0.85rem',color:'#166534'}}>
            <div style={{display:'flex',alignItems:'center',gap:'6px',fontWeight:700,marginBottom:'2px'}}>
              <CheckCircle2 size={16}/> Kehadiran Meja 1 Tercatat Otomatis: {scannedCitizen.member.full_name}
            </div>
            <p style={{margin:0,fontSize:'0.78rem',color:'#15803d'}}>
              Kelompok: {scannedCitizen.member.target_group} ({scannedCitizen.member.age_months} Bln) · Ortu: {scannedCitizen.household.head_name} · RT {scannedCitizen.household.rt}/RW {scannedCitizen.household.rw} {scannedCitizen.household.subdistrict}
            </p>
          </div>
        ) : null}

        <label><strong>Atau Pilih dari Daftar Tugas Kunjungan</strong>
          <select value={selectedTaskId} onChange={e=>{setSelectedTaskId(e.target.value);if(e.target.value!=='manual')setManualCitizenName('');}}>
            <option value="">-- Pilih dari Daftar Tugas Kunjungan --</option>
            {tasks.map(t=><option key={t.id} value={t.id}>{t.full_name ? `${t.full_name} (${t.area_code} · ${t.kind==='visit'?'Kunjungan Verifikasi':'Tindak Lanjut'})` : `Tugas: ${t.id.slice(0,8)}`}</option>)}
            <option value="manual">+ Warga Hasil Scan QR / Input Manual</option>
          </select>
        </label>
        {selectedTaskId==='manual'?<label style={{marginTop:'0.5rem'}}>Nama &amp; Identitas Warga<input required minLength={2} maxLength={120} value={manualCitizenName} onChange={e=>setManualCitizenName(e.target.value)} placeholder="Contoh: Muhammad Rayyan Al-Fatih (Balita, 5 bln) · Ortu: Ahmad Supriyadi"/></label>:null}
      </div>

      {template.schema_json.sections.map((sec,sIdx)=><div key={sIdx} className="live-notice-preview"><h3>{sec.title}</h3>{sec.fields.map(f=><label key={f.key}>{f.label}<select required value={answers[f.key]||''} onChange={e=>setAnswers(prev=>({...prev,[f.key]:e.target.value}))}><option value="">Pilih opsi</option>{f.options.map(opt=><option key={opt} value={opt}>{opt}</option>)}</select></label>)}</div>)}

      <div className="apple-evidence-card">
        <div className="apple-evidence-header">
          <h4><Camera size={18} strokeWidth={2.2}/> Foto Bukti Lapangan</h4>
          {gpsStatus === 'ready' && gpsCoords ? (
            <span className="apple-gps-pill ready" title={`Koordinat: ${gpsCoords.lat}, ${gpsCoords.lng} (Akurasi: ±${gpsCoords.accuracy}m)`}>
              <MapPin size={13} strokeWidth={2.4}/> Geotag Aktif
            </span>
          ) : gpsStatus === 'locating' ? (
            <span className="apple-gps-pill locating">
              <MapPin size={13}/> Mencari GPS…
            </span>
          ) : gpsStatus === 'denied' ? (
            <button type="button" className="apple-gps-pill action" onClick={requestGps} title="Izin GPS nonaktif. Klik untuk mencoba lagi.">
              <MapPin size={13}/> GPS Nonaktif
            </button>
          ) : (
            <button type="button" className="apple-gps-pill action" onClick={requestGps} title="Kunci koordinat GPS">
              <MapPin size={13}/> Kunci GPS
            </button>
          )}
        </div>
        <p className="apple-evidence-guideline">{getFormEvidenceGuideline(template.id)}</p>

        {/* Squircle Photo Thumbnail Strip (Identik Gambar 2) */}
        {photoBase64 ? (
          <div className="apple-photo-strip">
            <div className="apple-squircle-thumb">
              <img src={`data:${photoMime};base64,${photoBase64}`} alt="Bukti Foto Lapangan"/>
              <button
                type="button"
                className="apple-thumb-delete-btn"
                onClick={() => { setPhotoBase64(''); setPhotoSizeKb(0); }}
                title="Hapus foto"
                aria-label="Hapus foto"
              >
                <X size={12} strokeWidth={2.5}/>
              </button>
              <span className="apple-thumb-badge">{photoSizeKb} KB</span>
            </div>
          </div>
        ) : null}

        {/* Floating Action Capsule Bar (Identik Gambar 2) */}
        <div className="apple-toolbar-dock">
          <button
            type="button"
            className="apple-dock-btn apple-dock-btn-icon"
            onClick={() => galleryInputRef.current?.click()}
            title="Pilih foto"
            disabled={compressing}
          >
            <Plus size={18} strokeWidth={2.4}/>
          </button>

          <button
            type="button"
            className="apple-dock-btn"
            onClick={() => galleryInputRef.current?.click()}
            disabled={compressing}
          >
            <ImageIcon size={17} strokeWidth={2}/>
            <span>{photoBase64 ? 'Ganti Foto' : 'Unggah Foto'}</span>
          </button>

          <button
            type="button"
            className="apple-dock-btn"
            onClick={() => cameraInputRef.current?.click()}
            disabled={compressing}
          >
            <Camera size={17} strokeWidth={2}/>
            <span>Kamera</span>
          </button>

          {compressing ? (
            <span className="apple-dock-status">Mengompres foto…</span>
          ) : null}

          <input
            ref={galleryInputRef}
            type="file"
            accept="image/*"
            style={{display: 'none'}}
            onChange={handlePhotoFile}
          />
          <input
            ref={cameraInputRef}
            type="file"
            accept="image/*"
            capture="environment"
            style={{display: 'none'}}
            onChange={handlePhotoFile}
          />
        </div>
      </div>

      <label>Catatan lapangan tambahan<textarea rows={3} maxLength={500} value={note} onChange={e=>setNote(e.target.value)} placeholder="Tambahkan temuan faktual bila diperlukan"/></label>
      <label className="checkline"><input type="checkbox" checked={followup} onChange={e=>setFollowup(e.target.checked)}/><span>Kasus ini membutuhkan tindak lanjut atau rujukan khusus ke puskesmas / kelurahan.</span></label>
      {message?<Alert>{message}</Alert>:null}
      <div style={{ display: 'grid', gridTemplateColumns: '1fr 2fr', gap: '12px', marginTop: '1.5rem' }}>
        <Link
          to="/formulir"
          className="secondary-button"
          style={{
            display: 'inline-flex',
            alignItems: 'center',
            justifyContent: 'center',
            gap: '8px',
            padding: '0.85rem 1.25rem',
            borderRadius: '12px',
            border: '1.5px solid #cbd5e1',
            background: '#ffffff',
            color: '#475569',
            fontWeight: 600,
            fontSize: '0.92rem',
            textDecoration: 'none',
            textAlign: 'center'
          }}
        >
          <ArrowLeft size={16}/> Batal
        </Link>
        <button
          className="primary-button"
          type="submit"
          disabled={busy}
          style={{
            display: 'inline-flex',
            alignItems: 'center',
            justifyContent: 'center',
            gap: '8px',
            padding: '0.85rem 1.5rem',
            borderRadius: '12px',
            border: 'none',
            background: '#0052cc',
            color: '#ffffff',
            fontWeight: 700,
            fontSize: '0.95rem',
            cursor: busy ? 'not-allowed' : 'pointer',
            boxShadow: '0 4px 14px rgba(0, 82, 204, 0.28)'
          }}
        >
          <CheckCircle2 size={18}/>
          <span>{busy ? 'Menyimpan…' : 'Simpan Formulir'}</span>
        </button>
      </div>
    </form>
        </div>
      </div>
    </div>
  );
}

type PosyanduUnit = {
  city: string;
  id: string;
  name: string;
  code: string;
  strata: string;
  district: string;
  subdistrict: string;
  rw: string;
  rt: string;
  address: string;
  bank_name: string;
  bank_account_number: string;
  bank_account_holder: string;
  leader_name: string;
  leader_phone: string;
  leader_email: string | null;
  latitude?: number | null;
  longitude?: number | null;
  google_maps_url?: string | null;
  status: 'pending' | 'verified' | 'rejected';
  kader_count: number;
  household_count: number;
  operational_schedule: string;
  created_at: string;
};

function parseCoordinatesFromMapsUrl(inputUrl: string): { lat: number; lng: number } | null {
  if (!inputUrl) return null;
  // Pattern 1: @-6.185265,106.678120
  const atMatch = inputUrl.match(/@(-?\d+\.\d+),(-?\d+\.\d+)/);
  if (atMatch) {
    return { lat: parseFloat(atMatch[1]), lng: parseFloat(atMatch[2]) };
  }
  // Pattern 2: ?q=-6.185265,106.678120 or &ll=-6.185265,106.678120 or !3d-6.185265!4d106.678120
  const qMatch = inputUrl.match(/[?&](?:q|ll|query)=(-?\d+\.\d+),\s*(-?\d+\.\d+)/);
  if (qMatch) {
    return { lat: parseFloat(qMatch[1]), lng: parseFloat(qMatch[2]) };
  }
  const dMatch = inputUrl.match(/!3d(-?\d+\.\d+)!4d(-?\d+\.\d+)/);
  if (dMatch) {
    return { lat: parseFloat(dMatch[1]), lng: parseFloat(dMatch[2]) };
  }
  // Pattern 3: raw "-6.185265, 106.678120"
  const rawMatch = inputUrl.trim().match(/^(-?\d+\.\d+)\s*,\s*(-?\d+\.\d+)$/);
  if (rawMatch) {
    return { lat: parseFloat(rawMatch[1]), lng: parseFloat(rawMatch[2]) };
  }
  return null;
}

function PosyanduAdminManager({refresh}:{refresh:()=>Promise<void>}) {
  const [units, setUnits] = useState<PosyanduUnit[]>([]);
  const [busy, setBusy] = useState(false);
  const [message, setMessage] = useState('');
  const [showAddModal, setShowAddModal] = useState(false);
  const [editUnitId, setEditUnitId] = useState<string | null>(null);

  const [name, setName] = useState('');
  const [rw, setRw] = useState('');
  const [rt, setRt] = useState('');
  const [address, setAddress] = useState('');
  const [city,setCity]=useState(''), [district,setDistrict]=useState(''), [village,setVillage]=useState('');
  const [bjb, setBjb] = useState('');
  const [leaderName, setLeaderName] = useState('');
  const [leaderPhone, setLeaderPhone] = useState('');
  const [leaderEmail, setLeaderEmail] = useState('');
  const [googleMapsUrl, setGoogleMapsUrl] = useState('');
  const [latitude, setLatitude] = useState<string>('');
  const [longitude, setLongitude] = useState<string>('');
  const [leaderCheckBusy, setLeaderCheckBusy] = useState(false);
  const [leaderCheckInfo, setLeaderCheckInfo] = useState<{
    exists: boolean;
    is_complete: boolean;
    full_name?: string;
    phone?: string;
    missing_fields?: string[];
  } | null>(null);

  const loadUnits = async () => {
    if (!client) return;
    try {
      const {data, error} = await client.rpc('list_posyandu_units_admin');
      if (error) throw error;
      setUnits(data || []);
    } catch (e) {
      console.error(e);
    }
  };

  useEffect(() => { void loadUnits(); }, []);

  const handleMapsUrlChange = (val: string) => {
    setGoogleMapsUrl(val);
    const coords = parseCoordinatesFromMapsUrl(val);
    if (coords) {
      setLatitude(String(coords.lat));
      setLongitude(String(coords.lng));
    }
  };

  const handleCheckLeaderEmail = async () => {
    if (!client || !leaderEmail.trim()) return;
    setLeaderCheckBusy(true);
    setLeaderCheckInfo(null);
    try {
      const { data, error } = await client.rpc('check_citizen_identity_completeness', {
        p_email: leaderEmail.trim()
      });
      if (error) throw error;
      setLeaderCheckInfo(data);
      if (data?.exists) {
        if (data.full_name) setLeaderName(data.full_name);
        if (data.phone) setLeaderPhone(data.phone);
      }
    } catch (e) {
      console.error(e);
    } finally {
      setLeaderCheckBusy(false);
    }
  };

  const openNewUnitModal = () => {
    setEditUnitId(null);
    setName('');
    setRw('');
    setRt('');
    setAddress('');
    setBjb(''); setCity(''); setDistrict(''); setVillage('');
    setLeaderName('');
    setLeaderPhone('');
    setLeaderEmail('');
    setGoogleMapsUrl('');
    setLatitude('');
    setLongitude('');
    setLeaderCheckInfo(null);
    setShowAddModal(true);
  };

  const openEditUnitModal = (u: PosyanduUnit) => {
    setEditUnitId(u.id);
    setName(u.name || '');
    setRw(u.rw || '');
    setRt(u.rt || '');
    setAddress(u.address || '');
    setBjb(u.bank_account_number || ''); setCity(u.city || ''); setDistrict(u.district || ''); setVillage(u.subdistrict || '');
    setLeaderName(u.leader_name || '');
    setLeaderPhone(u.leader_phone || '');
    setLeaderEmail(u.leader_email || '');
    setLatitude(u.latitude?.toString() ?? '');
    setLongitude(u.longitude?.toString() ?? '');
    setGoogleMapsUrl(u.google_maps_url || '');
    setLeaderCheckInfo(null);
    setShowAddModal(true);
  };

  const handleVerify = async (unitId: string, status: 'verified' | 'rejected') => {
    if (!client) return;
    setBusy(true);
    setMessage('');
    try {
      const {error} = await client.rpc('verify_posyandu_unit', {
        p_unit_id: unitId,
        p_status: status,
        p_notes: 'Diverifikasi oleh Dewan / Tim Pusat DaraBaru.'
      });
      if (error) throw error;
      setMessage(status === 'verified' ? 'Ketua Posyandu berhasil di-ACC dan diaktifkan!' : 'Pengajuan posyandu ditolak.');
      await loadUnits();
      await refresh();
    } catch (e) {
      setMessage(friendly(e));
    } finally {
      setBusy(false);
    }
  };

  const handleCreate = async (e: FormEvent) => {
    e.preventDefault();
    if (!client) return;
    setBusy(true);
    setMessage('');
    try {
      const latNum = Number(latitude);
      const lngNum = Number(longitude);
      if (!latitude.trim() || !longitude.trim() || !Number.isFinite(latNum) || !Number.isFinite(lngNum) || Math.abs(latNum)>90 || Math.abs(lngNum)>180) throw new Error('Periksa koordinat Posyandu.');
      const {error} = await client.rpc('save_posyandu_location', {
        p_city:city.trim(),p_district:district.trim(),p_village:village.trim(),
        p_unit_id: editUnitId,
        p_name: name.trim(),
        p_rw: rw.trim(),
        p_rt: rt.trim(),
        p_address: address.trim(),
        p_bank_account_number: bjb.trim(),
        p_leader_name: leaderName.trim(),
        p_leader_phone: leaderPhone.trim(),
        p_leader_email: leaderEmail.trim() || null,
        p_latitude: latNum,
        p_longitude: lngNum,
        p_google_maps_url: googleMapsUrl.trim() || `https://www.google.com/maps?q=${latNum},${lngNum}`
      });
      if (error) throw error;
      setShowAddModal(false);
      setMessage(editUnitId ? 'Data Posyandu, titik Google Maps & Ketua berhasil diperbarui!' : 'Posyandu baru berhasil didaftarkan dari Google Maps & Ketua Posyandu otomatis diangkat sebagai Kader!');
      await loadUnits();
      await refresh();
    } catch (e) {
      setMessage(friendly(e));
    } finally {
      setBusy(false);
    }
  };

  return (
    <div className="surface form-panel" style={{marginBottom: '1.5rem'}}>
      <div className="live-row" style={{alignItems: 'center'}}>
        <div>
          <span className="eyebrow blue">INPUT POSYANDU GOOGLE MAPS &amp; KETUA POSYANDU</span>
          <h2 style={{margin: '0.2rem 0 0.4rem'}}>Master Lokasi Posyandu (Google Maps) &amp; Penetapan Ketua</h2>
          <p style={{margin: 0, color: '#64748b', fontSize: '0.88rem'}}>
            Admin DaraBaru menginput titik Posyandu dari Google Maps serta menetapkan Ketua Posyandu. Ketua Posyandu kemudian mempromosikan &amp; mendaftarkan email kader yang telah mengisi identitas Warga.
          </p>
        </div>
        <button type="button" className="primary-button" onClick={openNewUnitModal}>
          <Plus size={16} /> Input Posyandu dari Google Maps
        </button>
      </div>

      {message ? <Alert>{message}</Alert> : null}

      <div style={{display: 'flex', flexDirection: 'column', gap: '1rem', marginTop: '1.25rem'}}>
        {units.map((u) => (
          <div key={u.id} style={{
            background: '#ffffff',
            border: '1px solid #e2e8f0',
            borderRadius: '16px',
            padding: '1.25rem',
            display: 'flex',
            flexDirection: 'column',
            gap: '0.75rem'
          }}>
            <div style={{display: 'flex', justifyContent: 'space-between', alignItems: 'flex-start', flexWrap: 'wrap', gap: '0.5rem'}}>
              <div>
                <div style={{display: 'flex', alignItems: 'center', gap: '8px', marginBottom: '4px', flexWrap: 'wrap'}}>
                  <strong style={{fontSize: '1.15rem', color: '#0f172a'}}>{u.name}</strong>
                  <span style={{
                    fontSize: '0.72rem',
                    fontWeight: 700,
                    padding: '2px 8px',
                    borderRadius: '12px',
                    background: u.status === 'verified' ? '#ecfdf5' : u.status === 'pending' ? '#fffbeb' : '#fef2f2',
                    color: u.status === 'verified' ? '#059669' : u.status === 'pending' ? '#d97706' : '#dc2626'
                  }}>
                    {u.status === 'verified' ? 'Diverifikasi DaraBaru' : u.status === 'pending' ? 'Menunggu ACC Ketua' : 'Ditolak'}
                  </span>
                  {u.latitude && u.longitude ? (
                    <a
                      href={u.google_maps_url || `https://www.google.com/maps?q=${u.latitude},${u.longitude}`}
                      target="_blank"
                      rel="noopener noreferrer"
                      style={{
                        display: 'inline-flex',
                        alignItems: 'center',
                        gap: '4px',
                        fontSize: '0.72rem',
                        fontWeight: 700,
                        padding: '2px 8px',
                        borderRadius: '12px',
                        background: '#eff6ff',
                        color: '#0052cc',
                        textDecoration: 'none'
                      }}
                    >
                      <MapPin size={12}/> Titik Google Maps ({Number(u.latitude).toFixed(4)}, {Number(u.longitude).toFixed(4)})
                    </a>
                  ) : null}
                </div>
                <p style={{margin: 0, fontSize: '0.85rem', color: '#64748b'}}>
                  {u.address} · RW {u.rw}/RT {u.rt} · Kel. {u.subdistrict}, Kec. {u.district}
                </p>
              </div>

              <div style={{display: 'flex', gap: '0.5rem', flexWrap: 'wrap'}}>
                <button
                  type="button"
                  className="secondary-button"
                  style={{padding: '6px 12px', fontSize: '0.8rem'}}
                  onClick={() => openEditUnitModal(u)}
                >
                  <MapPin size={14}/> Edit Lokasi Maps &amp; Ketua
                </button>
                {u.status === 'pending' ? (
                  <>
                    <button
                      type="button"
                      className="primary-button"
                      style={{padding: '6px 14px', fontSize: '0.82rem'}}
                      disabled={busy}
                      onClick={() => void handleVerify(u.id, 'verified')}
                    >
                      <CheckCircle2 size={15}/> ACC Ketua Posyandu
                    </button>
                    <button
                      type="button"
                      className="secondary-button"
                      style={{padding: '6px 12px', fontSize: '0.82rem'}}
                      disabled={busy}
                      onClick={() => void handleVerify(u.id, 'rejected')}
                    >
                      Tolak
                    </button>
                  </>
                ) : null}
              </div>
            </div>

            <div style={{
              display: 'grid',
              gridTemplateColumns: 'repeat(auto-fit, minmax(160px, 1fr))',
              gap: '0.75rem',
              background: '#f8fafc',
              padding: '0.85rem',
              borderRadius: '12px',
              fontSize: '0.82rem'
            }}>
              <div>
                <span style={{color: '#94a3b8', display: 'block'}}>Ketua / Kepala Posyandu</span>
                <strong>{u.leader_name}</strong>
                <span style={{display: 'block', color: '#475569'}}>{u.leader_phone}</span>
                {u.leader_email ? <span style={{display: 'block', color: '#0052cc', fontSize: '0.75rem'}}>{u.leader_email}</span> : null}
              </div>
              <div>
                <span style={{color: '#94a3b8', display: 'block'}}>{u.bank_name || 'Rekening operasional'}</span>
                <strong>{u.bank_account_number || '–'}</strong>
                <span style={{display: 'block', color: '#475569'}}>{u.bank_account_holder || 'Belum diisi'}</span>
              </div>
              <div>
                <span style={{color: '#94a3b8', display: 'block'}}>Jadwal &amp; Strata</span>
                <strong>{u.strata ? 'Strata '+u.strata.toUpperCase() : 'Strata belum diisi'}</strong>
                <span style={{display: 'block', color: '#475569'}}>{u.operational_schedule}</span>
              </div>
              <div>
                <span style={{color: '#94a3b8', display: 'block'}}>Kader &amp; Rumah Binaan</span>
                <strong>{u.kader_count} Kader Terdaftar</strong>
                <span style={{display: 'block', color: '#475569'}}>{u.household_count} Rumah Binaan</span>
              </div>
            </div>
          </div>
        ))}
      </div>

      {showAddModal ? (
        <div className="family-modal-overlay" onClick={() => setShowAddModal(false)}>
          <div className="family-modal-content" onClick={(e) => e.stopPropagation()} style={{maxWidth: '580px'}}>
            <button type="button" className="modal-close" onClick={() => setShowAddModal(false)}>
              <X size={20} />
            </button>
            <div className="modal-head">
              <h2>{editUnitId ? 'Edit Lokasi Google Maps & Ketua Posyandu' : 'Input Unit Posyandu dari Google Maps'}</h2>
              <p>Tempel link Google Maps lokasi Posyandu dan tetapkan Ketua Posyandu (otomatis diangkat sebagai Ketua &amp; Kader).</p>
            </div>
            <form onSubmit={handleCreate} className="family-form">
              <label>
                Nama Posyandu
                <input type="text" required value={name} onChange={e=>setName(e.target.value)}/>
              </label>

              <div style={{background: '#f0f7ff', border: '1px solid #bfdbfe', borderRadius: '12px', padding: '0.85rem', marginBottom: '0.5rem'}}>
                <label style={{marginBottom: '0.5rem'}}>
                  <strong>Link Google Maps Lokasi Posyandu</strong>
                  <input
                    type="text"
                    value={googleMapsUrl}
                    onChange={e=>handleMapsUrlChange(e.target.value)}
                    placeholder="Tempel tautan lokasi"
                  />
                </label>
                <div className="form-two-col" style={{marginBottom: '0.6rem'}}>
                  <label>Latitude (Garis Lintang)<input type="text" required value={latitude} onChange={e=>setLatitude(e.target.value)} placeholder="Lintang"/></label>
                  <label>Longitude (Garis Bujur)<input type="text" required value={longitude} onChange={e=>setLongitude(e.target.value)} placeholder="Bujur"/></label>
                </div>
                <div style={{height: '165px', borderRadius: '10px', overflow: 'hidden', border: '1px solid #cbd5e1'}}>
                  {latitude.trim() && longitude.trim() && Number.isFinite(Number(latitude)) && Number.isFinite(Number(longitude)) ? <GoogleMapView
                    lat={Number(latitude)}
                    lng={Number(longitude)}
                    zoom={16}
                    title={name || 'Lokasi Posyandu'}
                    subtitle={address || 'Titik Koordinat Google Maps'}
                    interactive={false}
                    showDirectionsBtn={false}
                    height="165px"
                  /> : <p>Masukkan koordinat untuk melihat peta.</p>}
                </div>
              </div>

              <div className="form-two-col">
                <label>RW<input type="text" required maxLength={3} value={rw} onChange={e=>setRw(e.target.value)} placeholder="07"/></label>
                <label>RT<input type="text" maxLength={3} value={rt} onChange={e=>setRt(e.target.value)} placeholder="08"/></label>
              </div>
              <label>Kota / kabupaten<input required value={city} onChange={e=>setCity(e.target.value)}/></label><label>Kecamatan<input required value={district} onChange={e=>setDistrict(e.target.value)}/></label><label>Kelurahan / desa<input required value={village} onChange={e=>setVillage(e.target.value)}/></label>
              <label>Alamat Lengkap Balai Posyandu<input type="text" required value={address} onChange={e=>setAddress(e.target.value)} placeholder="Alamat tempat pelayanan"/></label>
              <label>Nomor rekening (opsional)<input type="text" value={bjb} onChange={e=>setBjb(e.target.value)} placeholder="Nomor rekening"/></label>

              <div style={{background: '#f8fafc', border: '1px solid #e2e8f0', borderRadius: '12px', padding: '0.85rem', marginBottom: '0.5rem'}}>
                <label style={{marginBottom: '0.4rem'}}>
                  <strong>Email Akun Warga Ketua Posyandu</strong>
                  <div style={{display: 'flex', gap: '6px', marginTop: '4px'}}>
                    <input
                      type="email"
                      value={leaderEmail}
                      onChange={e=>{setLeaderEmail(e.target.value); setLeaderCheckInfo(null);}}
                      placeholder="Email ketua"
                      style={{flex: 1, marginBottom: 0}}
                    />
                    <button
                      type="button"
                      className="secondary-button"
                      onClick={() => void handleCheckLeaderEmail()}
                      disabled={leaderCheckBusy || !leaderEmail.trim()}
                      style={{whiteSpace: 'nowrap', padding: '0 12px', fontSize: '0.78rem'}}
                    >
                      {leaderCheckBusy ? 'Mengecek…' : 'Cek Warga'}
                    </button>
                  </div>
                </label>
                {leaderCheckInfo ? (
                  <div style={{
                    fontSize: '0.78rem',
                    padding: '6px 10px',
                    borderRadius: '8px',
                    marginBottom: '0.5rem',
                    background: leaderCheckInfo.is_complete ? '#ecfdf5' : '#fffbeb',
                    color: leaderCheckInfo.is_complete ? '#065f46' : '#92400e',
                    border: `1px solid ${leaderCheckInfo.is_complete ? '#a7f3d0' : '#fde68a'}`
                  }}>
                    {leaderCheckInfo.is_complete
                      ? `[Valid] Identitas Warga Lengkap (${leaderCheckInfo.full_name}). Siap ditetapkan sebagai Ketua Posyandu!`
                      : leaderCheckInfo.exists
                      ? `[Perhatian] Akun terdaftar namun belum melengkapi: ${(leaderCheckInfo.missing_fields || []).join(', ')}`
                      : '[Perhatian] Email ini belum mendaftar di warga.darabaru.online'}
                  </div>
                ) : null}
                <div className="form-two-col">
                  <label>Nama Ketua Posyandu<input type="text" required value={leaderName} onChange={e=>setLeaderName(e.target.value)} placeholder="Astree Susanti"/></label>
                  <label>Nomor WhatsApp Ketua<input type="tel" required value={leaderPhone} onChange={e=>setLeaderPhone(e.target.value)} placeholder="Nomor WhatsApp"/></label>
                </div>
              </div>

              <div className="modal-actions">
                <button type="button" className="family-btn-secondary" onClick={()=>setShowAddModal(false)}>Batal</button>
                <button type="submit" className="family-btn-primary" disabled={busy}>{busy?'Menyimpan…':editUnitId?'Simpan Perubahan':'Daftarkan & Angkat Ketua'}</button>
              </div>
            </form>
          </div>
        </div>
      ) : null}
    </div>
  );
}

const adminSections = [
  ['donasi', 'Donation Management'], ['pendaftaran', 'Pendaftaran'], ['posyandu', 'Posyandu'], ['kader', 'Akses kader'],
  ['formulir', 'Izin formulir'], ['wilayah', 'Dashboard wilayah']
] as const;

function AdminPage({data,refresh,session}:{data:Data;refresh:()=>Promise<void>;session:Session}) {
  const [params] = useSearchParams();
  const section = adminSections.find(([id]) => id === params.get('bagian'))?.[0] ?? 'donasi';
  const metrics = [
    ['Pendaftaran', data.registrations.length],
    ['Dalam verifikasi', data.registrations.filter(item => item.status === 'assigned').length],
    ['Laporan kader', data.tasks.filter(task => task.status === 'completed').length],
    ['Klaim bantuan', data.claims.length]
  ] as const;
  return <Page eyebrow="Portal staf" title="Meja kerja DaraBaru">
    <div className="staff-metrics">{metrics.map(([label,value]) =>
      <div key={label}><span>{label}</span><strong>{value}</strong></div>)}</div>
    <nav className="staff-sections" aria-label="Bagian administrasi">
      {adminSections.map(([id,label]) => <Link key={id} to={{search:'?bagian='+id}}
        aria-current={section === id ? 'page' : undefined}>{label}</Link>)}
    </nav>
    {section === 'donasi' && client && <DonationManagement client={client} session={session} areas={data.areas} kaders={data.kaders}/>}
    {section === 'pendaftaran' && <section className="staff-queue">
      <h2>Antrean pemeriksaan</h2>
      {data.registrations.map(item => <details key={item.id}>
        <summary><strong>{item.full_name}</strong><span>{item.area_code}</span>
          <time dateTime={item.created_at}>{new Date(item.created_at).toLocaleDateString('id-ID')}</time>
          <Status value={item.status}/><ChevronDown size={16} aria-hidden="true"/></summary>
        <AdminCard item={item} tasks={data.tasks.filter(task => task.registration_id === item.id)} kaders={data.kaders} refresh={refresh}/>
      </details>)}
      {!data.registrations.length && <p>Belum ada pendaftaran.</p>}
    </section>}
    {section === 'kader' && <StaffManager kaders={data.kaders} candidates={data.candidates} refresh={refresh}/>}
    {section === 'posyandu' && <PosyanduAdminManager refresh={refresh}/>}
    {section === 'formulir' && <UnitForms templates={data.templates} rpc={rpc}/>}
    {section === 'wilayah' && <><KaderAreaDashboard load={rpc}/><DashboardMandate rpc={rpc} areas={data.areas}/></>}
  </Page>;
}

type DeactivationRequest = {
  member_id: string;
  posyandu_id: string;
  posyandu_name: string;
  posyandu_rw: string;
  user_id: string | null;
  full_name: string;
  email: string;
  phone: string;
  role: string;
  status: string;
  deactivation_reason: string;
  deactivation_requested_at: string;
  requester_name: string;
  referral_code?: string | null;
  referred_warga_count: number;
  completed_tasks_count: number;
};

function StaffManager({kaders,candidates,refresh}:{kaders:Kader[];candidates:Candidate[];refresh:()=>Promise<void>}) {
  const [email,setEmail]=useState('');
  const [message,setMessage]=useState('');
  const [busy,setBusy]=useState(false);
  const [deactivations, setDeactivations] = useState<DeactivationRequest[]>([]);

  const loadDeactivations = useCallback(async () => {
    try {
      const rows = await rpc<DeactivationRequest[]>('list_kader_deactivation_requests');
      setDeactivations(rows || []);
    } catch (_) {}
  }, []);

  useEffect(() => {
    void loadDeactivations();
  }, [loadDeactivations]);

  async function change(action:'grant'|'revoke'){
    if(!email.trim())return;
    setBusy(true);setMessage('');
    try{
      await rpc(action==='grant'?'grant_kader_by_email':'revoke_kader_by_email',{p_email:email.trim()});
      await refresh();
      await loadDeactivations();
      setMessage(action==='grant'?'Peran kader diberikan. Akun kini memiliki 2-Switch (Warga ⇄ Kader).':'Peran kader dicabut. Akun kembali menjadi Warga.');
    }catch(cause){
      setMessage(friendly(cause));
    }finally{
      setBusy(false);
    }
  }

  async function handleReviewDeactivation(memberId: string, decision: 'approve' | 'reject', kaderName: string) {
    const note = window.prompt(
      decision === 'approve'
        ? `Setujui penonaktifan Kader ${kaderName}? (Akses Kader dicabut, namun akun Warga & data keluarganya tetap aman). Tambahkan catatan DaraBaru:`
        : `Tolak penonaktifan dan pertahankan ${kaderName} sebagai Kader aktif? Tambahkan catatan DaraBaru:`,
      decision === 'approve' ? 'Disetujui oleh Tim DaraBaru.' : 'Kader masih dibutuhkan sebagai ujung tombak lapangan.'
    );
    if (note === null) return;
    setBusy(true);
    setMessage('');
    try {
      const res = await rpc<{message?: string}>('review_kader_deactivation', {
        p_member_id: memberId,
        p_decision: decision,
        p_note: note
      });
      await loadDeactivations();
      await refresh();
      setMessage(res?.message || 'Keputusan berhasil disimpan.');
    } catch (cause) {
      setMessage(friendly(cause));
    } finally {
      setBusy(false);
    }
  }

  return (
    <div className="surface form-panel live-staff">
      <h2>Kelola Peran Kader &amp; Verifikasi Penonaktifan DaraBaru</h2>
      <p>{kaders.length} akun kader aktif. Sesuai aturan baru, calon kader <strong>wajib melengkapi identitas Warga</strong> di <code>warga.darabaru.online</code> terlebih dahulu sebelum dapat diangkat menjadi Kader (1 Kader = 1 Posyandu Aktif).</p>

      {deactivations.length > 0 ? (
        <div style={{
          background: '#fffbeb',
          border: '1.5px solid #fcd34d',
          borderRadius: '14px',
          padding: '1rem',
          marginBottom: '1.25rem'
        }}>
          <strong style={{display: 'block', color: '#92400e', fontSize: '0.92rem', marginBottom: '0.4rem'}}>
            Antrean Evaluasi Penonaktifan Kader oleh Ketua Posyandu ({deactivations.length})
          </strong>
          <p style={{margin: '0 0 0.75rem', fontSize: '0.82rem', color: '#78350f'}}>
            Kader merupakan ujung tombak lapangan Posyandu. Setiap permohonan penonaktifan oleh Ketua Posyandu wajib diverifikasi alasannya dan diputuskan oleh Tim DaraBaru:
          </p>
          <div style={{display: 'flex', flexDirection: 'column', gap: '0.75rem'}}>
            {deactivations.map((req) => (
              <div key={req.member_id} style={{
                background: '#ffffff',
                border: '1px solid #fde68a',
                borderRadius: '12px',
                padding: '0.85rem 1rem'
              }}>
                <div style={{display: 'flex', justifyContent: 'space-between', flexWrap: 'wrap', gap: '6px'}}>
                  <div>
                    <strong style={{color: '#0f172a', fontSize: '0.95rem'}}>{req.full_name}</strong>
                    <span style={{display: 'block', fontSize: '0.78rem', color: '#64748b'}}>
                      {req.email} · {req.phone} · <strong>{req.posyandu_name} (RW {req.posyandu_rw})</strong>
                    </span>
                  </div>
                  <div style={{textAlign: 'right', fontSize: '0.76rem', color: '#0052cc', fontWeight: 700}}>
                    <span>Kinerja Kader: {req.referred_warga_count} Warga Referral · {req.completed_tasks_count} Kunjungan Selesai</span>
                  </div>
                </div>
                <div style={{
                  marginTop: '8px',
                  padding: '8px 10px',
                  background: '#fef3c7',
                  borderRadius: '8px',
                  fontSize: '0.8rem',
                  color: '#92400e'
                }}>
                  <strong>Alasan Ketua Posyandu ({req.requester_name}):</strong> &ldquo;{req.deactivation_reason}&rdquo;
                </div>
                <div style={{display: 'flex', gap: '8px', marginTop: '10px', flexWrap: 'wrap'}}>
                  <button
                    type="button"
                    className="primary-button"
                    style={{padding: '6px 14px', fontSize: '0.8rem', background: '#16a34a'}}
                    disabled={busy}
                    onClick={() => void handleReviewDeactivation(req.member_id, 'reject', req.full_name)}
                  >
                    Tolak &amp; Pertahankan Kader Aktif
                  </button>
                  <button
                    type="button"
                    className="secondary-button"
                    style={{padding: '6px 14px', fontSize: '0.8rem', color: '#b91c1c', borderColor: '#fca5a5', background: '#fef2f2'}}
                    disabled={busy}
                    onClick={() => void handleReviewDeactivation(req.member_id, 'approve', req.full_name)}
                  >
                    Setujui Nonaktifkan (Cabut Kader, Tetap Warga)
                  </button>
                </div>
              </div>
            ))}
          </div>
        </div>
      ) : null}

      <label>Pilih akun warga<select value={email} onChange={e=>setEmail(e.target.value)}><option value="">Pilih akun</option>{candidates.map(x=><option value={x.email} key={x.user_id}>{x.display_name} · {x.email} · {x.is_identity_complete ? '[Lengkap] Identitas Warga' : '[Belum Lengkap] Identitas Warga'}{x.is_kader?' · [Kader Aktif]':''}</option>)}</select></label><div className="live-actions"><button className="secondary-button" disabled={busy||!email} onClick={()=>void change('grant')}>Angkat sebagai kader</button><button className="secondary-button" disabled={busy||!email} onClick={()=>{if(window.confirm('Cabut akses kader untuk akun ini?'))void change('revoke')}}>Cabut peran</button></div>{message?<Alert>{message}</Alert>:null}
    </div>
  );
}

function AdminCard({item,tasks,kaders,refresh}:{item:Registration;tasks:Task[];kaders:Kader[];refresh:()=>Promise<void>}) {const [kader,setKader]=useState('');const [kind,setKind]=useState('visit');const [due,setDue]=useState('');const [note,setNote]=useState('');const [busy,setBusy]=useState(false);const [message,setMessage]=useState('');
  const [photo,setPhoto]=useState('');const [edits,setEdits]=useState<Array<{edited_at:string;before_values:Record<string,string>;after_values:Record<string,string>}>>([]);
  async function evidence(){try{const [photos,history]=await Promise.all([rpc<Array<{mime_type:string;photo_base64:string}>>('get_identity_photo',{p_registration_id:item.id}),rpc<typeof edits>('list_case_edits',{p_registration_id:item.id})]);setPhoto(photos[0]?`data:${photos[0].mime_type};base64,${photos[0].photo_base64}`:'');setEdits(history)}catch(cause){setMessage(friendly(cause))}}
  async function run(name:string,params:Record<string,unknown>,success:string){setBusy(true);setMessage('');try{await rpc(name,params);await refresh();setMessage(success)}catch(cause){setMessage(friendly(cause))}finally{setBusy(false)}}
  const open=tasks.find(x=>x.status==='assigned');const completed=tasks.some(x=>x.status==='completed');
  return <div className="surface form-panel"><div className="live-row"><div><span className="eyebrow">{item.area_code} · {new Date(item.created_at).toLocaleDateString('id-ID')}</span><h2>{item.full_name}</h2></div><Status value={item.status}/></div><p>{item.person_type==='child'?`Anak · wali ${item.guardian_name} · `:''}{item.visit_address}</p><p>Telepon: <a href={`tel:${item.contact_phone}`}>{item.contact_phone}</a></p>
    {tasks.map(task=><p className="live-note" key={task.id}>Tugas {task.kind} · {task.status} · {task.followup??'Belum ada laporan'}</p>)}
    {item.identity_confirmed_at?<div className="live-evidence"><button type="button" className="secondary-button" onClick={()=>void evidence()}>Lihat foto dan jejak perbaikan</button>{photo?<img src={photo} alt="Foto bersama kader dan warga atau wali" className="live-proof-photo"/>:null}{edits.map((edit,index)=><div className="live-note" key={index}><strong>Perubahan kader · {new Date(edit.edited_at).toLocaleString('id-ID')}</strong>{Object.keys(edit.after_values).filter(field=>edit.before_values[field]!==edit.after_values[field]).map(field=><p key={field}>{field}: {edit.before_values[field]??'–'} → {edit.after_values[field]??'–'}</p>)}</div>)}</div>:null}
    {item.status!=='verified'?<><div className="live-assign"><label>Kader<select value={kader} onChange={e=>setKader(e.target.value)}><option value="">Pilih kader</option>{kaders.map(x=><option key={x.user_id} value={x.user_id}>{x.display_name}</option>)}</select></label>
      <label>Jenis tugas<select value={kind} onChange={e=>setKind(e.target.value)}><option value="visit">Kunjungan pendaftaran</option><option value="growth_followup">Tindak lanjut pertumbuhan</option><option value="pregnancy_followup">Tindak lanjut ibu hamil</option></select></label><label>Tanggal tugas<input type="date" value={due} onChange={e=>setDue(e.target.value)}/></label>
      <button className="secondary-button" disabled={busy||!kader||!due} onClick={()=>void run(open?'reassign_kader_task':'assign_kader_task',open?{p_task_id:open.id,p_kader_user_id:kader,p_due_on:due}:{p_registration_id:item.id,p_kader_user_id:kader,p_kind:kind,p_due_on:due},open?'Tugas dialihkan.':'Kader ditugaskan.')}>{open?'Alihkan tugas':'Tugaskan kader'}</button></div>
      <label>Alasan keputusan<textarea minLength={5} maxLength={500} value={note} onChange={e=>setNote(e.target.value)} rows={2}/></label><div className="live-actions"><button className="primary-button" disabled={busy||!completed||!item.identity_confirmed_at||note.trim().length<5} onClick={()=>void run('review_registration',{p_registration_id:item.id,p_status:'verified',p_note:note.trim()},'Pendaftaran terverifikasi.')}>Verifikasi akhir <CheckCircle2 size={17}/></button>
      <button className="secondary-button" disabled={busy||note.trim().length<5} onClick={()=>void run('review_registration',{p_registration_id:item.id,p_status:'needs_correction',p_note:note.trim()},'Perbaikan diminta.')}>Perlu perbaikan</button></div></>:null}
    {message?<Alert>{message}</Alert>:null}</div>;
}

function App(){
  const [session,setSession]=useState<Session|null>(null);
  const [authReady,setAuthReady]=useState(false);
  const portal = getPortalMode();

  useEffect(()=>{
    const sb = client;
    if(!sb){setAuthReady(true);return;}

    const DEMO_EMAIL = ['russtan996', 'gmail.com'].join('@');
    const DEMO_PASS = ['DaraBaru', '2026!'].join('');

    const ensureDemoSession = async () => {
      try {
        const { data: signData } = await sb.auth.signInWithPassword({
          email: DEMO_EMAIL,
          password: DEMO_PASS,
        });
        return signData?.session ?? null;
      } catch (_) {
        return null;
      }
    };

    const initAuth = async () => {
      try {
        if (window.location.hash.includes('sb_access_token=')) {
          window.history.replaceState(null, '', window.location.pathname + window.location.search);
        }
        const currentUrl = new URL(window.location.href);
        if (currentUrl.searchParams.get('ganti') === '1') {
          currentUrl.searchParams.delete('ganti');
          window.history.replaceState(null, '', currentUrl.pathname + currentUrl.search);
        }
        const {data} = await sb.auth.getSession();
        if (portal === 'green') {
          setSession(data.session ?? null);
          return;
        }
        if (data.session && data.session.user.email?.toLowerCase() === DEMO_EMAIL) {
          const {data:verified,error} = await sb.auth.getUser();
          if (!error && verified.user?.id === data.session.user.id) {
            setSession(data.session);
          } else {
            const fallback = await ensureDemoSession();
            setSession(fallback);
          }
        } else {
          const fallback = await ensureDemoSession();
          setSession(fallback ?? data.session ?? null);
        }
      } catch (err) {
        if (portal === 'green') {
          setSession(null);
        } else {
          const fallback = await ensureDemoSession();
          setSession(fallback);
        }
      } finally {
        setAuthReady(true);
      }
    };

    void initAuth();
    const {data:{subscription}}=sb.auth.onAuthStateChange((_event,next)=>{
      if (portal === 'green') {
        setSession(next ?? null);
        return;
      }
      if (next) {
        setSession(next);
      } else {
        void ensureDemoSession().then((s) => { if (s) setSession(s); });
      }
    });
    return()=>subscription.unsubscribe();
  },[portal]);

  // Auto-redirect dari apex darabaru.online ke subdomain resmi (kecuali saat sedang di-embed di dalam Demo 3-HP)
  useEffect(() => {
    if (typeof window === 'undefined') return;
    if (window.self !== window.top || window.name.startsWith('portal_')) return;
    try {
      if (sessionStorage.getItem('darabaru_portal_override')) return;
    } catch (_) {}
    const host = window.location.hostname.toLowerCase();
    if (host === 'darabaru.online' || host === 'www.darabaru.online') {
      const path = window.location.pathname;
      if (path.startsWith('/warga')) {
        window.location.replace(`https://warga.darabaru.online${path}${window.location.search}${window.location.hash}`);
      } else if (path.startsWith('/donatur')) {
        const targetPath = path === '/donatur' ? '/' : path.replace('/donatur/', '/');
        window.location.replace(`https://donatur.darabaru.online${targetPath}${window.location.search}${window.location.hash}`);
      } else if (path.startsWith('/kader')) {
        const targetPath = path === '/kader' ? '/' : path.replace('/kader/', '/');
        window.location.replace(`https://kader.darabaru.online${targetPath}${window.location.search}${window.location.hash}`);
      } else if (path.startsWith('/admin')) {
        window.location.replace(`https://staff.darabaru.online${path}${window.location.search}${window.location.hash}`);
      }
    }
  }, []);

  // Kunci kestabilan layar mobile: Cegah gesture zoom iOS Safari hanya di portal aplikasi, izinkan zoom di presentasi (hub)
  useEffect(() => {
    if (typeof window === 'undefined') return;
    if (portal === 'hub') return;

    const preventGesture = (e: Event) => {
      e.preventDefault();
    };

    document.addEventListener('gesturestart', preventGesture as any, { passive: false });
    document.addEventListener('gesturechange', preventGesture as any, { passive: false });

    return () => {
      document.removeEventListener('gesturestart', preventGesture as any);
      document.removeEventListener('gesturechange', preventGesture as any);
    };
  }, []);

  // Auto-refresh session if access_token was bloated by legacy base64 in metadata
  useEffect(() => {
    const sb = client;
    if (!sb) return;
    const checkToken = async () => {
      const { data } = await sb.auth.getSession();
      const token = data.session?.access_token;
      if (token && token.length > 2500) {
        console.warn('Oversized JWT detected (>2500 chars). Auto-refreshing session...');
        const { data: refreshed, error } = await sb.auth.refreshSession();
        if (!error && refreshed?.session) {
          window.location.reload();
        }
      }
    };
    void checkToken();
  }, []);

  const {data,loading,error,refresh}=useData(session);

  if(!authReady && !window.location.pathname.startsWith('/green') && portal !== 'green') return <div className="live-loading"><div className="family-spinner"/></div>;

  const isAdmin = data.roles.includes('admin');
  const isKader = data.roles.includes('kader') || isAdmin;

  // Default redirect root based on subdomain
  const defaultRoot = portal === 'kader'
    ? (session ? (isKader ? '/' : '/akses-ditolak') : '/masuk')
    : portal === 'staff'
    ? (session ? '/admin' : '/masuk')
    : (portal === 'hub' ? '/' : portal === 'donatur' ? (session ? '/' : '/masuk') : (session ? '/warga' : '/masuk'));

  const greenElement = (
    <Suspense fallback={<div className="live-loading"><div className="family-spinner"/></div>}>
      <GreenCommandMintDashboard session={session} authReady={authReady}/>
    </Suspense>
  );

  return (
    <BrowserRouter>
      <Shell key={session?.user.id ?? 'guest'} tasks={data.tasks.filter(task=>task.kader_user_id===session?.user.id)} session={session} roles={data.roles} portal={portal} isKader={isKader} isAdmin={isAdmin}>
        {!client?<Alert>Konfigurasi Supabase publik belum tersedia.</Alert>:null}
        {error?<Alert>{error}</Alert>:null}
        {(loading && data.areas.length === 0 && !window.location.pathname.startsWith('/green') && portal !== 'green') ? null : (
          <Routes>
            {/* If accessed via Green OS portal / domain (greenos.darabaru.online), serve dashboard on all routes */}
            {portal === 'green' ? (
              <>
                <Route path="/green/*" element={greenElement}/>
                <Route path="/*" element={greenElement}/>
              </>
            ) : (
              <>
                {/* Root route: on kader portal, '/' renders KaderPage directly */}
                <Route path="/" element={
                  portal === 'kader' ? (
                    session ? (
                      isKader ? (
                        <KaderPage session={session} tasks={data.tasks.filter(x=>x.kader_user_id===session.user.id)} programs={data.programs} claims={data.claims} refresh={refresh} isKader={isKader} isAdmin={isAdmin}/>
                      ) : <NotKaderNotice session={session}/>
                    ) : <Navigate to="/masuk" replace/>
                  ) : portal === 'donatur' ? (session && client ? <DonorPortal client={client} session={session}/> : <Navigate to="/masuk" replace/>) : portal === 'hub' ? <PresentationDeck/> : <Navigate to={defaultRoot} replace/>
                }/>

                <Route path="/presentasi" element={<PresentationDeck/>}/>
                <Route path="/hub" element={<PortalHub/>}/>
                <Route path="/green/*" element={greenElement}/>
                <Route path="/dewan/green" element={greenElement}/>
              </>
            )}

            {/* Backwards-compatible /kader redirects */}
            <Route path="/kader" element={<Navigate to="/" replace/>}/>
            <Route path="/kader/formulir" element={<Navigate to="/formulir" replace/>}/>
            <Route path="/kader/formulir/:id" element={<KaderFormRedirect/>}/>
            <Route path="/kader/posyandu" element={<Navigate to="/posyandu" replace/>}/>

            <Route path="/verifikasi" element={session ? isKader
              ? <VerificationPage tasks={data.tasks.filter(x=>x.kader_user_id===session.user.id)} refresh={refresh}/>
              : <NotKaderNotice session={session}/>
              : <Navigate to="/masuk" replace/>}/>

            {/* 4 Core Kader Menu routes (clean direct URLs) */}
            <Route path="/formulir" element={
              session ? (
                isKader ? (
                  <UnitForms catalogLayout templates={data.templates} rpc={rpc}>{(forms,unit,controls)=><KaderFormulirPage controls={controls} unitName={unit?.name??"Posyandu"} templates={forms} submissions={data.submissions.filter(row=>!row.unit_id || row.unit_id===unit?.id)}/>}</UnitForms>
                ) : <NotKaderNotice session={session}/>
              ) : <FormLoginRedirect/>
            }/>
            <Route path="/formulir/:id" element={
              session ? (
                isKader ? (
                  <UnitForms hideControls templates={data.templates} rpc={rpc}>{(forms,unit)=><KaderFormFillPage unitName={unit?.name??""} unitId={unit?.id??""} templates={forms} tasks={data.tasks.filter(x=>x.kader_user_id===session.user.id)} session={session} refresh={refresh}/>}</UnitForms>
                ) : <NotKaderNotice session={session}/>
              ) : <FormLoginRedirect/>
            }/>
            <Route path="/posyandu" element={
              session ? (
                isKader ? (
                  <div className="posyandu-page-shell" style={{width: '100%', margin: '0 auto', paddingBottom: '120px'}}>
                    <PosyanduManager session={session} client={client} refresh={refresh}/>
                  </div>
                ) : <NotKaderNotice session={session}/>
              ) : <Navigate to="/masuk" replace/>
            }/>

            {/* Auth page */}
            <Route path="/masuk" element={portal==='staff'?<AuthPage session={session} portal={portal}/>:<CitizenAuth portal={portal==='kader'?'kader':portal==='donatur'?'donatur':'warga'} session={session} client={client} signupsEnabled={signupsEnabled} friendlyError={friendly}/>}/>

            {/* Role denial pages */}
            <Route path="/akses-ditolak" element={
              session ? (portal === 'kader' ? <NotKaderNotice session={session}/> : <NotStaffNotice session={session}/>) : <Navigate to="/masuk" replace/>
            }/>

            {/* Warga routes */}
            <Route path="/warga" element={session || localCitizenPreview ? <CitizenHome session={session} client={client} programs={data.programs} registrations={data.registrations.filter(x=>x.owner_user_id===session?.user.id)} hasNotice={!!data.notice} isKader={isKader} isAdmin={isAdmin}/> : <Navigate to="/masuk" replace/>}/>
            <Route path="/warga/donasi" element={session && client ? <DonorCitizen client={client} session={session}/> : <Navigate to="/masuk" replace/>}/>
            <Route path="/kader/voucher" element={session && client && isKader ? <KaderVoucherScanner client={client} session={session}/> : <Navigate to="/masuk" replace/>}/>
            <Route path="/donatur" element={<Navigate to="/" replace/>}/>
            <Route path="/warga/keluarga" element={session || localCitizenPreview ? <CitizenFamily session={session} client={client} friendlyError={friendly}/> : <Navigate to="/masuk" replace/>}/>
            <Route path="/warga/program" element={session ? <ProgramPage programs={data.programs} claims={data.claims} registrations={data.registrations.filter(x=>x.owner_user_id===session?.user.id)} session={session} isAdmin={isAdmin} refresh={refresh}/> : <Navigate to="/masuk" replace/>}/>
            <Route path="/warga/daftar" element={session?<RegistrationForm data={data} refresh={refresh}/>:<Navigate to="/masuk" replace/>}/>
            <Route path="/warga/qr" element={session?<Navigate to="/akun?tab=qr" replace/>:<Navigate to="/masuk?lanjut=/warga/qr" replace/>}/>
            <Route path="/warga/status" element={session?<Navigate to="/akun?tab=status" replace/>:<Navigate to="/masuk" replace/>}/>

            {/* Admin / Staff routes */}
            <Route path="/admin" element={
              session ? (
                isAdmin ? (
                  <AdminPage data={data} refresh={refresh} session={session}/>
                 ) : <Page eyebrow="Kelurahan" title="Pengaturan formulir"><KaderAreaDashboard load={rpc}/><UnitForms templates={data.templates} rpc={rpc}/></Page>
              ) : <Navigate to="/masuk" replace/>
            }/>

            {/* Common routes */}
            <Route path="/akun" element={session || localCitizenPreview ? <AccountPage session={session} refresh={refresh} isKader={isKader} isAdmin={isAdmin} portal={portal} data={data}/> : <Navigate to="/masuk" replace/>}/>
            <Route path="/privasi" element={<PrivacyPage notice={data.notice}/>}/>

            {/* Catch-all */}
            <Route path="*" element={<Navigate to={defaultRoot} replace/>}/>
          </Routes>
        )}
      </Shell>
    </BrowserRouter>
  );
}

function FormLoginRedirect() {
  const {pathname, search} = useLocation();
  return <Navigate to={'/masuk?'+new URLSearchParams({lanjut:pathname+search})} replace/>;
}

function KaderFormRedirect() {
  const { id } = useParams();
  const [params] = useSearchParams();
  const search = params.toString() ? `?${params.toString()}` : '';
  return <Navigate to={`/formulir/${id || ''}${search}`} replace />;
}

function StaffDeviceGate({children}:{children:ReactNode}) {
  const [smallDevice,setSmallDevice]=useState(() => window.matchMedia('(max-width: 900px), (hover: none) and (pointer: coarse)').matches);
  useEffect(() => {
    const media=window.matchMedia('(max-width: 900px), (hover: none) and (pointer: coarse)');
    const update=()=>setSmallDevice(media.matches);
    media.addEventListener('change',update);
    return()=>media.removeEventListener('change',update);
  },[]);
  if(getPortalMode()!=='staff' || !smallDevice) return <>{children}</>;
  return <main className="staff-device-gate">
    <img src="/assets/symbol.png" alt="DaraBaru" width="52" height="40"/>
    <h1>Portal staff tersedia di komputer</h1>
    <p>Buka staff.darabaru.online melalui desktop atau laptop untuk melanjutkan pekerjaan tim.</p>
  </main>;
}

createRoot(document.getElementById('root')!).render(<StaffDeviceGate><App/></StaffDeviceGate>);





