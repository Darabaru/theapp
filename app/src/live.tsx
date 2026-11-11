import {useCallback, useEffect, useRef, useState, type FormEvent, type ReactNode} from 'react';
import {createRoot} from 'react-dom/client';
import {BrowserRouter, Link, Navigate, NavLink, Route, Routes, useLocation, useNavigate, useParams, useSearchParams} from 'react-router-dom';
import {
  AlertCircle,
  AlertTriangle,
  ArrowLeft,
  ArrowRight,
  Bell,
  Building2,
  Calendar,
  CheckCircle2,
  ChevronRight,
  ClipboardCheck,
  ClipboardList,
  CreditCard,
  ExternalLink,
  FileText,
  Gift,
  HeartHandshake,
  Home,
  Hospital,
  Info,
  KeyRound,
  LogIn,
  LogOut,
  MapPin,
  Megaphone,
  MoreHorizontal,
  Percent,
  Phone,
  PhoneCall,
  QrCode,
  ShieldCheck,
  ShoppingBag,
  Store,
  User,
  UsersRound,
  X
} from 'lucide-react';
import {createClient, type Session} from '@supabase/supabase-js';
import type {Html5Qrcode} from 'html5-qrcode';
import './pilot.css';
import './pilot-poster.css';
import './live.css';

const url = import.meta.env.VITE_SUPABASE_URL as string | undefined;
const key = import.meta.env.VITE_SUPABASE_PUBLISHABLE_KEY as string | undefined;
const signupsEnabled = import.meta.env.VITE_PUBLIC_SIGNUP_ENABLED === 'true';
const client = url && key ? createClient(url, key, {
  auth: {persistSession: true, autoRefreshToken: true, detectSessionInUrl: true},
}) : null;

type Area = {code:string; name:string; kind:string; parent_code:string|null};
type Notice = {version:string; title:string; body:string};
type Registration = {id:string; owner_user_id:string; full_name:string; person_type:'adult'|'child'; guardian_name:string|null; contact_phone:string; visit_address:string; area_code:string; status:'pending'|'assigned'|'needs_correction'|'verified'; decision_note:string|null; identity_confirmed_at:string|null; created_at:string};
type Task = {id:string; registration_id:string; kader_user_id:string; kind:string; due_on:string; status:'assigned'|'completed'; full_name:string|null; person_type:string|null; guardian_name:string|null; contact_phone:string|null; visit_address:string|null; area_code:string; outcome:string|null; followup:string|null; note:string|null};
type Kader = {user_id:string; display_name:string};
type Candidate = {user_id:string;email:string;display_name:string;intent:'warga'|'kader';is_kader:boolean;created_at:string};
type QrCase = {task_id:string;registration_id:string;full_name:string;person_type:'adult'|'child';guardian_name:string|null;contact_phone:string;visit_address:string;area_code:string};
type Role = 'citizen'|'kader'|'admin';
export type PortalMode = 'warga' | 'kader' | 'staff' | 'hub';

export function getPortalMode(): PortalMode {
  if (typeof window === 'undefined') return 'warga';
  const host = window.location.hostname.toLowerCase();
  if (host.startsWith('kader.') || host.includes('kader-')) return 'kader';
  if (host.startsWith('staff.') || host.startsWith('admin.') || host.includes('staff-')) return 'staff';
  if (host.startsWith('warga.') || host.includes('warga-')) return 'warga';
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
  id: string;
  template_id: string;
  summary_text: string;
  submitted_at: string;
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
  const message = error instanceof Error ? error.message : '';
  if (/duplicate key|unique constraint/i.test(message)) return 'Data sudah ada atau klaim program sudah pernah diajukan.';
  if (/jwt|session|sign.in|required/i.test(message)) return 'Sesi habis. Masuk lagi untuk melanjutkan.';
  if (/email.*not.*authorized/i.test(message)) return 'Pengiriman email belum aktif untuk alamat ini.';
  if (/invalid login credentials/i.test(message)) return 'Email atau kata sandi tidak cocok.';
  return 'Permintaan belum berhasil. Periksa isian atau coba lagi.';
}

function useData(session:Session|null) {
  const [data,setData] = useState<Data>(empty);
  const [loading,setLoading] = useState(true);
  const [error,setError] = useState('');
  const refresh = useCallback(async()=>{
    setLoading(true); setError('');
    try {
      const [areas, notices, programsRes, templatesRes] = await Promise.all([
        rpc<Area[]>('active_service_areas'),
        rpc<Notice[]>('active_privacy_notice'),
        client ? client.from('programs').select('*').order('created_at', {ascending: false}) : Promise.resolve({data: []}),
        client ? client.from('kader_form_templates').select('*').order('title') : Promise.resolve({data: []})
      ]);
      const programs = (programsRes.data || []) as Program[];
      const templates = (templatesRes.data || []) as KaderFormTemplate[];

      if (!session) {
        setData({...empty, areas, notice: notices[0] ?? null, programs, templates});
        return;
      }

      const [roleRows, registrations, tasks, level, claimsRes, subsRes] = await Promise.all([
        rpc<{role_code:Role}[]>('my_roles'),
        rpc<Registration[]>('list_registrations'),
        rpc<Task[]>('list_kader_tasks'),
        client!.auth.mfa.getAuthenticatorAssuranceLevel(),
        client!.from('claims').select('*').order('created_at', {ascending: false}),
        client!.from('kader_form_submissions').select('*').order('submitted_at', {ascending: false}).limit(20)
      ]);

      const roles = roleRows.map(row => row.role_code);
      const staffVerified = level.data?.currentLevel === 'aal2';
      const claims = (claimsRes.data || []) as Claim[];
      const submissions = (subsRes.data || []) as KaderFormSubmission[];

      const [kaders, candidates] = roles.includes('admin') && staffVerified
        ? await Promise.all([rpc<Kader[]>('list_kader_directory'), rpc<Candidate[]>('list_account_candidates')])
        : [[], []];

      setData({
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
    } catch (cause) {
      setError(friendly(cause));
    } finally {
      setLoading(false);
    }
  },[session]);

  useEffect(()=>{void refresh()},[refresh]);
  return {data,loading,error,refresh};
}

function Shell({children,session,roles,portal}:{children:ReactNode;session:Session|null;roles:Role[];portal:PortalMode}) {
  const location=useLocation();
  useEffect(()=>{window.scrollTo(0,0);document.querySelector<HTMLElement>('h1')?.focus({preventScroll:true})},[location.pathname]);

  const brandTo = portal === 'kader' ? '/kader' : portal === 'staff' ? '/admin' : '/warga';
  const topCaption = portal === 'kader' ? 'PORTAL KADER LAPANGAN' : portal === 'staff' ? 'PORTAL TIM & ADMIN' : 'LAYANAN WARGA';

  const links = (() => {
    if (portal === 'kader') {
      return [
        {to:'/kader',label:'Tugas Kunjungan',icon:ClipboardCheck},
        {to:'/kader/formulir',label:'Formulir Resmi',icon:ClipboardList},
        ...(session?[{to:'/akun',label:'Keamanan & TOTP',icon:KeyRound}]:[]),
        {to:'/privasi',label:'Privasi',icon:Info}
      ];
    }
    if (portal === 'staff') {
      return [
        {to:'/admin',label:'Tim & Pemeriksaan',icon:UsersRound},
        ...(session?[{to:'/akun',label:'Keamanan & TOTP',icon:KeyRound}]:[]),
        {to:'/privasi',label:'Privasi',icon:Info}
      ];
    }
    if (portal === 'warga') {
      return [
        {to:'/warga',label:'Beranda Warga',icon:Home},
        {to:'/warga/program',label:'Program Bantuan',icon:Gift},
        ...(session?[{to:'/warga/status',label:'Pendaftaran Saya',icon:ShieldCheck}]:[]),
        ...(session?[{to:'/akun',label:'Keamanan',icon:KeyRound}]:[]),
        {to:'/privasi',label:'Privasi',icon:Info}
      ];
    }
    // Hub mode (main domain / fallback)
    return [
      {to:'/warga',label:'Beranda',icon:Home},
      {to:'/warga/program',label:'Program',icon:Gift},
      ...(session?[{to:'/warga/status',label:'Status',icon:ShieldCheck}]:[]),
      ...(roles.includes('kader')?[
        {to:'/kader',label:'Tugas',icon:ClipboardCheck},
        {to:'/kader/formulir',label:'Formulir',icon:ClipboardList}
      ]:[]),
      ...(roles.includes('admin')?[{to:'/admin',label:'Tim',icon:UsersRound}]:[]),
      ...(session?[{to:'/akun',label:'Keamanan',icon:KeyRound}]:[]),
      {to:'/privasi',label:'Privasi',icon:Info}
    ];
  })();

  return <div className="pilot-shell live-shell"><a className="skip" href="#content">Lewati ke konten</a>
    <aside className="pilot-sidebar"><Link to={brandTo} className="pilot-logo"><img src="/assets/logo.png" alt="DaraBaru"/></Link>
      <span className="side-caption">{topCaption}</span>
      <nav className="side-nav" aria-label="Menu utama">
        {links.map(item=><NavLink key={item.to} to={item.to} end={item.to==='/warga'||item.to==='/kader'||item.to==='/admin'}><item.icon size={19}/>{item.label}</NavLink>)}
      </nav>

      <div className="portal-switcher">
        <span>Ganti Portal</span>
        {portal !== 'warga' ? <a href="https://warga.darabaru.online"><ExternalLink size={13}/> Portal Warga</a> : null}
        {portal !== 'kader' ? <a href="https://kader.darabaru.online"><ExternalLink size={13}/> Portal Kader</a> : null}
        {portal !== 'staff' ? <a href="https://staff.darabaru.online"><ExternalLink size={13}/> Portal Staff & Admin</a> : null}
      </div>

      <div className="side-bottom"><p>Data pendaftaran hanya dapat dibuka oleh pemilik akun dan petugas yang berwenang.</p></div>
    </aside>
    <div className="pilot-workspace">
      <header className="pilot-topbar">
        <Link to={brandTo} className="top-logo" aria-label="DaraBaru, beranda"><img src="/assets/logo.png" alt="DaraBaru"/></Link>
        <div className="top-title"><span>{topCaption}</span><strong>{session?.user.email??'DaraBaru'}</strong></div>
        {session?<button type="button" className="top-auth" onClick={()=>void client?.auth.signOut()}><LogOut size={16}/> Keluar</button>:<Link className="top-auth" to="/masuk"><LogIn size={16}/> Masuk</Link>}
      </header>
      <main id="content">{children}</main>
      <footer className="pilot-footer">
        DaraBaru · pendaftaran, bantuan, dan verifikasi warga
      </footer>
    </div>
    {portal === 'warga' ? (
      <nav className="pilot-bottom warga-bottom-nav" aria-label="Navigasi warga">
        <NavLink to="/warga" end className={({isActive})=>isActive?'active':''}>
          <Home size={20}/>
          <span>Beranda</span>
        </NavLink>
        <NavLink to={session ? "/warga/status" : "/masuk"} className={({isActive})=>isActive?'active':''}>
          <User size={20}/>
          <span>Saya</span>
        </NavLink>
        <Link to="/warga/program" className="warga-nav-center" aria-label="Program & Voucher">
          <div className="warga-center-circle">
            <img src="/assets/symbol.png" alt="DaraBaru" />
          </div>
        </Link>
        <button type="button" className="warga-nav-btn" onClick={()=>window.dispatchEvent(new CustomEvent('open-warga-notif'))}>
          <Bell size={20}/>
          <span>Notifikasi</span>
        </button>
        <NavLink to="/privasi" className={({isActive})=>isActive?'active':''}>
          <MoreHorizontal size={20}/>
          <span>Lainnya</span>
        </NavLink>
      </nav>
    ) : (
      <nav className="pilot-bottom" aria-label="Navigasi bawah">
        {links.filter(item=>item.to!=='/privasi').map(item=><NavLink key={item.to} to={item.to} end={item.to==='/warga'||item.to==='/kader'||item.to==='/admin'}><item.icon size={20}/><span>{item.label}</span></NavLink>)}
      </nav>
    )}
  </div>;
}

function Page({title,eyebrow,children}:{title:string;eyebrow:string;children:ReactNode}) {return <div className="pilot-page"><div className="page-heading"><span className="eyebrow">{eyebrow}</span><h1 tabIndex={-1}>{title}</h1></div>{children}</div>}
function Alert({children}:{children:ReactNode}) {return <p className="live-alert" role="alert">{children}</p>}
function Status({value}:{value:Registration['status']}) {const label={pending:'Menunggu penugasan',assigned:'Dalam verifikasi',needs_correction:'Perlu perbaikan',verified:'Terverifikasi'}[value];return <span className={`badge ${value==='verified'?'green':value==='needs_correction'?'amber':'blue'}`}>{label}</span>}

function PortalHub() {
  return (
    <Page eyebrow="PUSAT LAYANAN" title="Portal Layanan DaraBaru">
      <p className="page-lead">Pilih portal layanan sesuai peran Anda untuk masuk atau mengakses fitur:</p>
      <div className="hub-grid">
        <div className="surface form-panel hub-card">
          <div>
            <div className="live-row">
              <div>
                <span className="eyebrow">WARGA CIPONDOH INDAH</span>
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
  return (
    <Page eyebrow="AKSES KADER LAPANGAN" title="Peran Kader Belum Terdaftar">
      <div className="surface form-panel live-narrow">
        <div className="portal-banner kader">
          <Info size={18}/>
          <span>Akun Anda belum memiliki izin akses Kader Lapangan</span>
        </div>
        <p>Anda saat ini masuk sebagai <strong>{session.user.email}</strong>, namun akun ini belum diangkat sebagai kader aktif oleh tim pengelola.</p>
        <p className="live-muted">Jika Anda adalah kader resmi di wilayah Posyandu RW 03 Cipondoh Indah, silakan hubungi Staff DaraBaru agar akun Anda didaftarkan.</p>
        <div className="live-actions">
          <a className="primary-button" href="https://warga.darabaru.online">Buka Portal Warga <ArrowRight size={17}/></a>
          <button type="button" className="secondary-button" onClick={()=>void client?.auth.signOut()}>Ganti Akun</button>
        </div>
      </div>
    </Page>
  );
}

function NotStaffNotice({session}:{session:Session}) {
  return (
    <Page eyebrow="AKSES TIM DARABARU" title="Akses Terbatas Staff & Admin">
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

  const targetAfterLogin = portal === 'kader' ? '/kader' : portal === 'staff' ? '/admin' : '/warga';
  if (session) return <Navigate to={targetAfterLogin} replace/>;

  const eyebrow = portal === 'kader' ? 'PORTAL KADER LAPANGAN' : portal === 'staff' ? 'PORTAL TIM & ADMIN' : 'AKUN WARGA DARABARU';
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
            data:{display_name:displayName.trim(),registration_intent:intent}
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
          <label>Daftar sebagai<select value={intent} onChange={e=>setIntent(e.target.value as 'warga'|'kader')}><option value="warga">Warga</option><option value="kader">Calon kader</option></select></label>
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

function AccountPage({refresh}:{refresh:()=>Promise<void>}) {
  const [password,setPassword]=useState('');const [busy,setBusy]=useState(false);const [message,setMessage]=useState('');
  const [factorId,setFactorId]=useState('');const [qr,setQr]=useState('');const [code,setCode]=useState('');
  const [verifiedFactor,setVerifiedFactor]=useState('');const [aal,setAal]=useState('');
  useEffect(()=>{if(!client)return;void Promise.all([client.auth.mfa.listFactors(),client.auth.mfa.getAuthenticatorAssuranceLevel()]).then(([factors,level])=>{
    setVerifiedFactor(factors.data?.totp?.[0]?.id??'');setAal(level.data?.currentLevel??'');
  })},[]);
  async function changePassword(event:FormEvent){event.preventDefault();if(!client)return;setBusy(true);setMessage('');try{const {error}=await client.auth.updateUser({password});if(error)throw error;setPassword('');setMessage('Kata sandi berhasil diganti.')}catch(cause){setMessage(friendly(cause))}finally{setBusy(false)}}
  async function enroll(){if(!client)return;setBusy(true);setMessage('');try{const {data,error}=await client.auth.mfa.enroll({factorType:'totp',friendlyName:'DaraBaru'});if(error)throw error;setFactorId(data.id);setQr(data.totp.qr_code)}catch(cause){setMessage(friendly(cause))}finally{setBusy(false)}}
  async function verify(){if(!client)return;setBusy(true);setMessage('');try{const id=factorId||verifiedFactor;if(!id)throw Error('No factor');const {error}=await client.auth.mfa.challengeAndVerify({factorId:id,code});if(error)throw error;setVerifiedFactor(id);setFactorId('');setQr('');setCode('');setAal('aal2');await refresh();setMessage('Verifikasi dua langkah aktif untuk sesi ini.')}catch(cause){setMessage(friendly(cause))}finally{setBusy(false)}}
  return <Page eyebrow="KEAMANAN AKUN" title="Akun saya"><div className="live-grid"><div className="surface form-panel"><h2>Ganti kata sandi</h2><p>Ganti kata sandi awal yang disimpan lokal setelah login pertama.</p><form onSubmit={changePassword}><label>Kata sandi baru<input type="password" autoComplete="new-password" minLength={12} required value={password} onChange={e=>setPassword(e.target.value)}/></label><button className="primary-button" disabled={busy} type="submit">Simpan kata sandi</button></form></div>
    <div className="surface form-panel"><h2>Verifikasi dua langkah (AAL2)</h2><p>Status sesi: {aal==='aal2'?'Terverifikasi dua langkah':'Belum diverifikasi dua langkah'}</p>
      {!verifiedFactor&&!factorId?<button className="secondary-button" disabled={busy} onClick={()=>void enroll()}>Pasang aplikasi autentikator</button>:null}
      {qr?<><p>Pindai kode berikut dengan aplikasi autentikator di ponsel Anda (Google Authenticator / Authy).</p><img className="live-qr" src={`data:image/svg+xml;charset=utf-8,${encodeURIComponent(qr)}`} alt="Kode QR untuk autentikator DaraBaru"/></>:null}
      {(factorId||verifiedFactor)&&aal!=='aal2'?<div><label>Kode enam digit<input inputMode="numeric" pattern="[0-9]{6}" maxLength={6} value={code} onChange={e=>setCode(e.target.value)}/></label><button className="primary-button" disabled={busy||code.length!==6} onClick={()=>void verify()}>Verifikasi kode</button></div>:null}
    </div></div>{message?<Alert>{message}</Alert>:null}</Page>;
}

function HomePage({
  session,
  notice,
  programs,
  claims,
  registrations,
  refresh
}:{
  session: Session | null;
  notice: Notice | null;
  programs: Program[];
  claims: Claim[];
  registrations: Registration[];
  refresh: () => Promise<void>;
}) {
  const [showSos, setShowSos] = useState(false);
  const [showNearbyModal, setShowNearbyModal] = useState(false);
  const [showNotifModal, setShowNotifModal] = useState(false);

  useEffect(() => {
    const handleOpenNotif = () => setShowNotifModal(true);
    window.addEventListener('open-warga-notif', handleOpenNotif);
    return () => window.removeEventListener('open-warga-notif', handleOpenNotif);
  }, []);

  const myRegistrations = session ? registrations.filter(r => r.owner_user_id === session.user.id) : [];
  const myClaims = session ? claims.filter(c => c.citizen_user_id === session.user.id) : [];
  const displayName = session?.user.user_metadata?.display_name || (session?.user.email ? session.user.email.split('@')[0] : 'Warga');

  return (
    <div className="warga-container">
      {/* Top Mobile/Desktop Brand Bar */}
      <div className="warga-topbar-mock">
        <div className="warga-top-brand">
          <img src="/assets/logo.png" alt="DaraBaru" />
          <span>Bersama Untuk Warga</span>
        </div>
        <div className="warga-top-actions">
          <button
            type="button"
            className="warga-top-iconbtn"
            onClick={() => setShowNotifModal(true)}
            aria-label="Lihat Notifikasi"
            title="Notifikasi"
          >
            <Bell size={18} />
            <span className="warga-badge-dot" />
          </button>
          {session ? (
            <Link to="/akun" className="warga-top-iconbtn" aria-label="Akun Saya" title="Profil Akun">
              <User size={18} />
            </Link>
          ) : (
            <Link to="/masuk" className="warga-top-iconbtn" aria-label="Masuk Akun" title="Masuk">
              <LogIn size={18} />
            </Link>
          )}
        </div>
      </div>

      {/* Hero Banner with Monas Background */}
      <div className="warga-hero-banner">
        <h1 className="warga-hero-title">Halo, {displayName}!</h1>
        <p className="warga-hero-subtitle">Bersama DaraBaru, hidup lebih mudah di lingkunganmu.</p>

        {/* Promo Voucher Card */}
        <div className="warga-voucher-card">
          <div className="warga-voucher-icon">
            <Percent size={24} />
          </div>
          <div className="warga-voucher-text">
            <strong>Voucher Sembako Gratis</strong>
            <small>Klaim sekarang, sebelum kuota habis!</small>
          </div>
          <Link to="/warga/program" className="warga-voucher-btn">
            Klaim Sekarang <ChevronRight size={15} />
          </Link>
        </div>
      </div>

      {/* 4 Quick Action Shortcuts */}
      <div className="warga-quick-grid">
        <Link to="/warga/program" className="warga-quick-item">
          <div className="warga-quick-circle blue">
            <ShoppingBag size={22} />
          </div>
          <span>Sembako Murah</span>
        </Link>
        <Link to={session ? "/warga/daftar" : "/masuk"} className="warga-quick-item">
          <div className="warga-quick-circle blue">
            <FileText size={22} />
          </div>
          <span>Layanan Administrasi</span>
        </Link>
        <Link to={session ? "/warga/status" : "/masuk"} className="warga-quick-item">
          <div className="warga-quick-circle blue">
            <HeartHandshake size={22} />
          </div>
          <span>Tiket Layanan Sosial</span>
        </Link>
        <button
          type="button"
          onClick={() => setShowSos(true)}
          className="warga-quick-item warga-quick-sos"
        >
          <div className="warga-quick-circle red">
            <PhoneCall size={22} />
          </div>
          <span>Darurat SOS</span>
        </button>
      </div>

      {/* Layanan Terdekat */}
      <section className="warga-section">
        <div className="warga-section-head">
          <h2>Layanan Terdekat</h2>
          <button
            type="button"
            className="warga-head-link"
            onClick={() => setShowNearbyModal(true)}
          >
            Lihat Semua <ChevronRight size={14} />
          </button>
        </div>
        <div className="warga-nearby-list">
          <div className="warga-nearby-item" onClick={() => setShowNearbyModal(true)}>
            <div className="warga-nearby-icon"><Store size={20} /></div>
            <div className="warga-nearby-info">
              <span className="warga-nearby-title">Warung Sembako</span>
              <span className="warga-nearby-sub">Warung Berkah Mitra RW 03</span>
            </div>
            <span className="warga-nearby-dist">1.2 km</span>
          </div>

          <div className="warga-nearby-item" onClick={() => setShowNearbyModal(true)}>
            <div className="warga-nearby-icon"><Hospital size={20} /></div>
            <div className="warga-nearby-info">
              <span className="warga-nearby-title">Puskesmas</span>
              <span className="warga-nearby-sub">Puskesmas Cipondoh</span>
            </div>
            <span className="warga-nearby-dist">1.5 km</span>
          </div>

          <div className="warga-nearby-item" onClick={() => setShowNearbyModal(true)}>
            <div className="warga-nearby-icon"><Building2 size={20} /></div>
            <div className="warga-nearby-info">
              <span className="warga-nearby-title">Kelurahan</span>
              <span className="warga-nearby-sub">Kantor Kelurahan Cipondoh Indah</span>
            </div>
            <span className="warga-nearby-dist">1.8 km</span>
          </div>

          <div className="warga-nearby-item" onClick={() => setShowNearbyModal(true)}>
            <div className="warga-nearby-icon"><CreditCard size={20} /></div>
            <div className="warga-nearby-info">
              <span className="warga-nearby-title">ATM</span>
              <span className="warga-nearby-sub">ATM Bersama & BCA SPBU</span>
            </div>
            <span className="warga-nearby-dist">2.0 km</span>
          </div>
        </div>
      </section>

      {/* 1-Click SOS Banner */}
      <div
        className="warga-sos-banner"
        onClick={() => setShowSos(true)}
        role="button"
        tabIndex={0}
      >
        <div className="warga-sos-icon">
          <Phone size={24} />
        </div>
        <div className="warga-sos-copy">
          <span className="warga-sos-label">Layanan Darurat</span>
          <strong className="warga-sos-title">1-Click SOS</strong>
        </div>
        <ChevronRight size={22} className="warga-sos-arrow" />
      </div>

      {/* Program & Informasi + Pengumuman Grid */}
      <div className="warga-dual-grid">
        {/* Program & Informasi */}
        <section className="warga-section">
          <div className="warga-section-head">
            <h2>Program & Informasi</h2>
            <Link to="/warga/program" className="warga-head-link">
              Lihat Semua <ChevronRight size={14} />
            </Link>
          </div>
          <Link to="/warga/program" className="warga-program-card">
            <div className="warga-program-media">
              <img src="/assets/dewan-profile-example.png" alt="Program Warga" />
            </div>
            <div className="warga-program-body">
              <span className="warga-badge-tag">Aspirasi Warga</span>
              <h3>Mengenal Program DPRD untuk Warga</h3>
              <p>Mekanisme bansos pangan & kepatuhan pendataan lapangan.</p>
              <div className="warga-program-meta">
                <MapPin size={13} /> Cipondoh Indah · RW 03
              </div>
            </div>
          </Link>
        </section>

        {/* Pengumuman */}
        <section className="warga-section">
          <div className="warga-section-head">
            <h2>Pengumuman</h2>
            <button
              type="button"
              className="warga-head-link"
              onClick={() => setShowNotifModal(true)}
            >
              Lihat Semua <ChevronRight size={14} />
            </button>
          </div>
          <div className="warga-announce-card">
            <div className="warga-announce-icon">
              <Megaphone size={22} />
            </div>
            <div className="warga-announce-body">
              <strong>Jadwal Pelayanan</strong>
              <p>Kelurahan Senin - Jumat · 08.00 - 16.00 WIB</p>
              <span className="warga-announce-date">12 Nov 2026</span>
            </div>
          </div>
        </section>
      </div>

      {/* Active User Status Strip (if logged in) */}
      {session && (myRegistrations.length > 0 || myClaims.length > 0) ? (
        <div className="warga-status-strip">
          <div>
            <span className="eyebrow">STATUS AKTIF ANDA</span>
            <strong>{myRegistrations.length} Pendaftaran · {myClaims.length} Pengajuan Bantuan</strong>
          </div>
          <Link to="/warga/status" className="primary-button" style={{minHeight:'36px',padding:'6px 14px',fontSize:'.78rem'}}>
            Buka Status <ArrowRight size={14}/>
          </Link>
        </div>
      ) : null}

      {/* Privacy Notice Banner */}
      {!notice ? (
        <Alert>Pendaftaran belum dibuka karena pemberitahuan privasi belum diterbitkan.</Alert>
      ) : (
        <div className="surface live-notice-preview" style={{marginTop:'1.5rem'}}>
          <div className="live-row">
            <div>
              <strong>{notice.title}</strong>
              <p style={{fontSize:'.84rem',margin:'.25rem 0'}}>{notice.body.split('\n')[0]}</p>
            </div>
            <Link to="/privasi" className="secondary-button" style={{minHeight:'34px',padding:'6px 12px',fontSize:'.75rem'}}>
              Privasi UU PDP
            </Link>
          </div>
        </div>
      )}

      {/* ================= MODAL: 1-CLICK SOS ================= */}
      {showSos ? (
        <div className="warga-modal-backdrop" onClick={() => setShowSos(false)}>
          <div className="warga-modal-content" onClick={e => e.stopPropagation()}>
            <div className="warga-modal-header">
              <h3>🚨 Layanan Darurat Cipondoh</h3>
              <button
                type="button"
                className="warga-modal-close"
                onClick={() => setShowSos(false)}
                aria-label="Tutup"
              >
                <X size={20} />
              </button>
            </div>
            <div className="warga-modal-body">
              <p style={{fontSize:'.88rem',color:'#4b5e78',marginBottom:'1.2rem',lineHeight:1.5}}>
                Hubungi segera layanan tanggap darurat resmi untuk wilayah Kelurahan Cipondoh Indah:
              </p>
              <div className="warga-emergency-list">
                <div className="warga-emergency-item">
                  <div>
                    <strong style={{display:'block',fontSize:'.92rem'}}>Panggilan Darurat Bebas Pulsa</strong>
                    <small style={{color:'#64748b'}}>Layanan Terpadu Kota Tangerang</small>
                  </div>
                  <a href="tel:112" className="warga-emergency-callbtn" style={{background:'#dc2626'}}>
                    <Phone size={14}/> 112
                  </a>
                </div>

                <div className="warga-emergency-item">
                  <div>
                    <strong style={{display:'block',fontSize:'.92rem'}}>Puskesmas Cipondoh (IGD)</strong>
                    <small style={{color:'#64748b'}}>Layanan Medis & Ambulans</small>
                  </div>
                  <a href="tel:+622155750118" className="warga-emergency-callbtn">
                    <Phone size={14}/> (021) 5575-0118
                  </a>
                </div>

                <div className="warga-emergency-item">
                  <div>
                    <strong style={{display:'block',fontSize:'.92rem'}}>Polsek Cipondoh</strong>
                    <small style={{color:'#64748b'}}>Keamanan & Ketertiban Masyarakat</small>
                  </div>
                  <a href="tel:+62215541110" className="warga-emergency-callbtn">
                    <Phone size={14}/> (021) 554-1110
                  </a>
                </div>

                <div className="warga-emergency-item">
                  <div>
                    <strong style={{display:'block',fontSize:'.92rem'}}>Posko Siaga Warga DaraBaru</strong>
                    <small style={{color:'#64748b'}}>Relawan RW 03 Cipondoh Indah</small>
                  </div>
                  <a href="tel:+6281288880301" className="warga-emergency-callbtn" style={{background:'#059669'}}>
                    <Phone size={14}/> Hubungi Posko
                  </a>
                </div>
              </div>
            </div>
          </div>
        </div>
      ) : null}

      {/* ================= MODAL: LAYANAN TERDEKAT ================= */}
      {showNearbyModal ? (
        <div className="warga-modal-backdrop" onClick={() => setShowNearbyModal(false)}>
          <div className="warga-modal-content" onClick={e => e.stopPropagation()}>
            <div className="warga-modal-header">
              <h3>📍 Titik Layanan Terdekat</h3>
              <button
                type="button"
                className="warga-modal-close"
                onClick={() => setShowNearbyModal(false)}
                aria-label="Tutup"
              >
                <X size={20} />
              </button>
            </div>
            <div className="warga-modal-body">
              <div className="warga-emergency-list">
                <div className="warga-emergency-item">
                  <div>
                    <strong style={{display:'block',fontSize:'.94rem'}}>Warung Berkah (Mitra Sembako)</strong>
                    <p style={{fontSize:'.78rem',color:'#556e92',margin:'.2rem 0'}}>Jalan Melati Raya Blok A No. 12 (1.2 km)</p>
                    <small style={{color:'#16a34a',fontWeight:700}}>Buka · 07.00 - 21.00 WIB</small>
                  </div>
                  <span className="badge green">Mitra Aktif</span>
                </div>

                <div className="warga-emergency-item">
                  <div>
                    <strong style={{display:'block',fontSize:'.94rem'}}>Puskesmas Cipondoh</strong>
                    <p style={{fontSize:'.78rem',color:'#556e92',margin:'.2rem 0'}}>Jl. KH. Hasyim Ashari No. 45 (1.5 km)</p>
                    <small style={{color:'#0856e8',fontWeight:700}}>Layanan 24 Jam (IGD)</small>
                  </div>
                  <span className="badge blue">Faskes 1</span>
                </div>

                <div className="warga-emergency-item">
                  <div>
                    <strong style={{display:'block',fontSize:'.94rem'}}>Kantor Kelurahan Cipondoh Indah</strong>
                    <p style={{fontSize:'.78rem',color:'#556e92',margin:'.2rem 0'}}>Jl. Taman Cipondoh Indah (1.8 km)</p>
                    <small style={{color:'#64748b'}}>Senin - Jumat · 08.00 - 16.00 WIB</small>
                  </div>
                  <span className="badge amber">Pelayanan</span>
                </div>

                <div className="warga-emergency-item">
                  <div>
                    <strong style={{display:'block',fontSize:'.94rem'}}>Galeri ATM Center SPBU</strong>
                    <p style={{fontSize:'.78rem',color:'#556e92',margin:'.2rem 0'}}>SPBU Pertamina Cipondoh (2.0 km)</p>
                    <small style={{color:'#16a34a',fontWeight:700}}>BCA · Mandiri · BRI · BNI (24 Jam)</small>
                  </div>
                  <span className="badge blue">ATM</span>
                </div>
              </div>
            </div>
          </div>
        </div>
      ) : null}

      {/* ================= MODAL: NOTIFIKASI ================= */}
      {showNotifModal ? (
        <div className="warga-modal-backdrop" onClick={() => setShowNotifModal(false)}>
          <div className="warga-modal-content" onClick={e => e.stopPropagation()}>
            <div className="warga-modal-header">
              <h3>🔔 Notifikasi & Informasi Warga</h3>
              <button
                type="button"
                className="warga-modal-close"
                onClick={() => setShowNotifModal(false)}
                aria-label="Tutup"
              >
                <X size={20} />
              </button>
            </div>
            <div className="warga-modal-body">
              <div className="warga-emergency-list">
                <div className="warga-emergency-item" style={{flexDirection:'column',alignItems:'flex-start'}}>
                  <div style={{display:'flex',justifyContent:'space-between',width:'100%',alignItems:'center'}}>
                    <strong style={{color:'#0c2b64'}}>Voucher Sembako Murah Dibuka</strong>
                    <span className="warga-announce-date">Baru</span>
                  </div>
                  <p style={{fontSize:'.82rem',color:'#546c8e',margin:'.35rem 0'}}>
                    Alokasi paket sembako untuk 100 warga RW 03 Cipondoh Indah telah tersedia. Segera ajukan klaim sebelum kuota habis.
                  </p>
                  <Link to="/warga/program" onClick={() => setShowNotifModal(false)} className="warga-voucher-btn" style={{padding:'4px 12px',fontSize:'.74rem'}}>
                    Lihat Program
                  </Link>
                </div>

                <div className="warga-emergency-item" style={{flexDirection:'column',alignItems:'flex-start'}}>
                  <div style={{display:'flex',justifyContent:'space-between',width:'100%',alignItems:'center'}}>
                    <strong style={{color:'#0c2b64'}}>Jadwal Kunjungan Kader Posyandu</strong>
                    <small style={{color:'#7086a6'}}>11 Nov 2026</small>
                  </div>
                  <p style={{fontSize:'.82rem',color:'#546c8e',margin:'.35rem 0'}}>
                    Kader lapangan akan melakukan verifikasi fisik alamat dan penimbangan balita berkala bagi warga yang telah terdaftar.
                  </p>
                </div>
              </div>
            </div>
          </div>
        </div>
      ) : null}
    </div>
  );
}

function PrivacyPage({notice}:{notice:Notice|null}) {return <Page eyebrow="PEMBERITAHUAN DATA" title="Privasi pendaftaran">{notice?<div className="surface form-panel live-prose"><p className="eyebrow">Versi {notice.version}</p><h2>{notice.title}</h2>{notice.body.split('\n').filter(Boolean).map((line,index)=><p key={index}>{line}</p>)}</div>:<Alert>Pemberitahuan privasi sedang disiapkan. Pendaftaran belum dibuka.</Alert>}</Page>}

function StaffVerificationRequired(){return <Page eyebrow="KEAMANAN PETUGAS" title="Verifikasi dua langkah diperlukan"><div className="surface form-panel live-narrow"><p>Data warga dan tugas kader hanya dapat dibuka setelah Anda memverifikasi sesi dengan aplikasi autentikator.</p><Link className="primary-button" to="/akun">Buka keamanan akun <ArrowRight size={17}/></Link></div></Page>}

function RegistrationForm({data,refresh}:{data:Data;refresh:()=>Promise<void>}) {
  const [params]=useSearchParams();
  const existing=data.registrations.find(item=>item.id===params.get('case')&&item.status==='needs_correction');
  const [name,setName]=useState(existing?.full_name??'');const [type,setType]=useState<'adult'|'child'>(existing?.person_type??'adult');const [guardian,setGuardian]=useState(existing?.guardian_name??'');
  const [phone,setPhone]=useState(existing?.contact_phone??'+62');const [address,setAddress]=useState(existing?.visit_address??'');const [area,setArea]=useState(existing?.area_code??'cipondoh-indah');const [consent,setConsent]=useState(false);
  const [busy,setBusy]=useState(false);const [message,setMessage]=useState('');
  async function submit(event:FormEvent) {
    event.preventDefault();if(!data.notice||!consent)return;
    setBusy(true);setMessage('');
    try {
      const fields={p_full_name:name.trim(),p_person_type:type,p_guardian_name:type==='child'?guardian.trim():null,
        p_contact_phone:phone.trim(),p_visit_address:address.trim(),p_area_code:area,p_notice_version:data.notice.version};
      await rpc(existing?'correct_registration':'submit_registration',existing?{...fields,p_registration_id:existing.id}:fields);
      await refresh();setMessage(existing?'Perbaikan terkirim. Tim akan meninjau kembali.':'Pendaftaran tersimpan. Lihat status pada menu Status.');
      setName('');setGuardian('');setAddress('');setConsent(false);
    } catch(cause) {setMessage(friendly(cause));} finally {setBusy(false);}
  }
  const villages=data.areas.filter(item=>item.kind==='village');
  return <Page eyebrow="PENDAFTARAN WARGA" title={existing?'Perbaiki pendaftaran':'Daftar sebagai warga'}><div className="surface form-panel live-narrow"><p>Isi data yang diperlukan untuk menghubungi Anda dan menjadwalkan pemeriksaan. Jangan masukkan NIK, KK, foto, atau informasi kesehatan pada formulir ini.</p>
    <form onSubmit={submit}><label>Nama lengkap<input required minLength={2} maxLength={120} value={name} onChange={e=>setName(e.target.value)}/></label>
      <label>Jenis pendaftaran<select value={type} onChange={e=>setType(e.target.value as 'adult'|'child')}><option value="adult">Diri sendiri</option><option value="child">Anak melalui orang tua/wali</option></select></label>
      {type==='child'?<label>Nama orang tua/wali<input required minLength={2} maxLength={120} value={guardian} onChange={e=>setGuardian(e.target.value)}/></label>:null}
      <label>Nomor telepon aktif (format internasional)<input type="tel" required pattern="\+[1-9][0-9]{7,14}" value={phone} onChange={e=>setPhone(e.target.value)} placeholder="+6281234567890"/></label>
      <label>Alamat kunjungan<textarea required minLength={10} maxLength={500} rows={3} value={address} onChange={e=>setAddress(e.target.value)}/></label>
      <label>Wilayah layanan<select required value={area} onChange={e=>setArea(e.target.value)}>{villages.map(item=><option key={item.code} value={item.code}>{item.name}</option>)}</select></label>
      {data.notice?<><div className="live-notice-preview"><strong>{data.notice.title}</strong><p>{data.notice.body.split('\n')[0]}</p><Link to="/privasi">Baca pemberitahuan lengkap</Link></div>
        <label className="checkline"><input type="checkbox" required checked={consent} onChange={e=>setConsent(e.target.checked)}/><span>Saya memahami pemberitahuan privasi versi {data.notice.version}{type==='child'?' dan menyatakan diri sebagai orang tua/wali yang berwenang':''}.</span></label></>:null}
      {message?<Alert>{message}</Alert>:null}<button className="primary-button" type="submit" disabled={busy||!data.notice||villages.length===0}>{busy?'Menyimpan…':existing?'Kirim perbaikan':'Kirim pendaftaran'} <ArrowRight size={17}/></button></form>
  </div></Page>;
}

function ProgramPage({programs,claims,session,refresh}:{programs:Program[];claims:Claim[];session:Session|null;refresh:()=>Promise<void>}) {
  const [claiming,setClaiming]=useState('');
  const [message,setMessage]=useState('');
  const navigate=useNavigate();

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

  return <Page eyebrow="PROGRAM BANTUAN" title="Katalog program aktif"><p className="page-lead">Pilih program bantuan sesuai kebutuhan keluarga Anda. Tim DaraBaru memverifikasi setiap pengajuan.</p>
    {message?<Alert>{message}</Alert>:null}
    <div className="cards-grid">{programs.map(p=>{
      const sisa=Math.max(0, p.total_quota - (p.reserved_quota + p.fulfilled_quota));
      const myClaim=claims.find(c=>c.program_id===p.id);
      return <div className="surface form-panel" key={p.id}>
        <div className="live-row"><div><span className="eyebrow">{p.area_code}</span><h2>{p.title}</h2></div><span className="badge green">Aktif</span></div>
        <p>{p.benefit_description}</p>
        <div className="live-note"><strong>Kriteria Penerima:</strong><p>{p.eligibility_text}</p></div>
        <p className="live-muted">Sisa kuota: <strong>{sisa} dari {p.total_quota} {p.benefit_unit_label}</strong></p>
        {myClaim?<div className="live-notice-preview"><strong>Klaim Diajukan</strong><p>Status: {myClaim.status}</p><Link to="/warga/status">Lihat status klaim</Link></div>:
          <button className="primary-button" type="button" disabled={sisa<=0||claiming===p.id} onClick={()=>void apply(p.id)}>{claiming===p.id?'Mengajukan…':'Ajukan klaim bantuan'} <ArrowRight size={17}/></button>}
      </div>;
    })}</div>
  </Page>;
}

function MyStatus({items,claims,programs}:{items:Registration[];claims:Claim[];programs:Program[]}) {
  return <Page eyebrow="STATUS PRIBADI" title="Pendaftaran & klaim saya">
    <div className="section-heading"><h2>Pendaftaran Warga</h2></div>
    {items.length===0?<div className="surface information-card"><p>Belum ada pendaftaran akun. <Link to="/warga/daftar">Mulai mendaftar</Link></p></div>:<div className="case-list">{items.map(item=><div className="surface status-card" key={item.id}><div><span className="eyebrow">{item.area_code}</span><h2>{item.full_name}</h2><p>{item.person_type==='child'?`Anak melalui ${item.guardian_name}`:'Pendaftaran diri sendiri'} · {new Date(item.created_at).toLocaleDateString('id-ID')}</p></div><Status value={item.status}/>{item.decision_note?<div className="status-note"><Info size={16}/>{item.decision_note}</div>:null}{item.status==='needs_correction'?<Link className="secondary-button" to={`/warga/daftar?case=${item.id}`}>Perbaiki pendaftaran</Link>:null}{item.status==='assigned'&&!item.identity_confirmed_at?<CaseQr item={item}/>:null}</div>)}</div>}

    <div className="section-heading" style={{marginTop:'2rem'}}><h2>Klaim Bantuan Model 2</h2></div>
    {claims.length===0?<div className="surface information-card"><p>Belum ada klaim bantuan aktif. <Link to="/warga/program">Lihat program</Link></p></div>:<div className="case-list">{claims.map(claim=>{
      const prog=programs.find(p=>p.id===claim.program_id);
      return <div className="surface status-card" key={claim.id}><div><span className="eyebrow">KLAIM BANTUAN</span><h2>{prog?.title??'Program'}</h2><p>Diajukan pada {new Date(claim.created_at).toLocaleDateString('id-ID')}</p></div><span className="badge blue">{claim.status}</span>{claim.eligibility_reason?<div className="status-note"><Info size={16}/>{claim.eligibility_reason}</div>:null}</div>;
    })}</div>}
  </Page>;
}

function CaseQr({item}:{item:Registration}) {const [image,setImage]=useState('');const [expires,setExpires]=useState('');const [error,setError]=useState('');
  async function issue(){try{setError('');const token=await rpc<string>('issue_case_qr',{p_registration_id:item.id});const QRCode=(await import('qrcode')).default;setImage(await QRCode.toDataURL(`${window.location.origin}/kader?token=${token}`,{width:260,margin:2}));setExpires(new Date(Date.now()+10*60_000).toLocaleTimeString('id-ID'))}catch(cause){setError(friendly(cause))}}
  return <div className="live-qr-panel"><p>Tunjukkan QR ini kepada kader yang ditugaskan saat bertemu langsung. Berlaku satu kali selama 10 menit.</p><button type="button" className="secondary-button" onClick={()=>void issue()}>Tampilkan QR verifikasi</button>{image?<><img className="live-qr" src={image} alt="QR verifikasi sementara untuk kader"/><p>Berlaku hingga {expires}</p></>:null}{error?<Alert>{error}</Alert>:null}</div>
}

async function compressPhoto(file:File):Promise<string> {
  const bitmap=await createImageBitmap(file);const scale=Math.min(1,720/Math.max(bitmap.width,bitmap.height));
  const canvas=document.createElement('canvas');canvas.width=Math.round(bitmap.width*scale);canvas.height=Math.round(bitmap.height*scale);
  canvas.getContext('2d')!.drawImage(bitmap,0,0,canvas.width,canvas.height);bitmap.close();
  for(const quality of [.72,.55,.4]){const image=canvas.toDataURL('image/webp',quality).split(',')[1];if(image.length<330000)return image}
  throw new Error('Photo too large');
}

function IdentityScanner({refresh}:{refresh:()=>Promise<void>}) {
  const [params,setParams]=useSearchParams();const [token,setToken]=useState(params.get('token')??'');
  const [qrCase,setQrCase]=useState<QrCase|null>(null);const [name,setName]=useState('');const [guardian,setGuardian]=useState('');const [phone,setPhone]=useState('');const [address,setAddress]=useState('');
  const [photo,setPhoto]=useState<File|null>(null);const [photoConsent,setPhotoConsent]=useState(false);const [ktpChecked,setKtpChecked]=useState(false);const [busy,setBusy]=useState(false);const [scanning,setScanning]=useState(false);const [message,setMessage]=useState('');
  const scanner=useRef<Html5Qrcode|null>(null);
  useEffect(()=>()=>{if(scanner.current?.isScanning)void scanner.current.stop().catch(()=>{})},[]);
  function takeToken(value:string){try{const parsed=new URL(value);if(parsed.origin!==window.location.origin)throw Error('Other origin');value=parsed.searchParams.get('token')??''}catch{value=value.trim()};if(!/^[0-9a-f]{8}-[0-9a-f-]{27}$/i.test(value)){setMessage('QR tidak valid.');return}setToken(value);setParams({token:value});setMessage('')}
  async function startScan(){setMessage('');try{const {Html5Qrcode}=await import('html5-qrcode');const instance=new Html5Qrcode('live-scanner');scanner.current=instance;setScanning(true);await instance.start({facingMode:'environment'},{fps:10,qrbox:220},value=>{takeToken(value);void instance.stop().then(()=>setScanning(false))},()=>{})}catch{setScanning(false);setMessage('Kamera belum tersedia. Anda dapat menempel tautan QR dari warga.')}}
  async function preview(){setBusy(true);setMessage('');try{const rows=await rpc<QrCase[]>('preview_case_qr',{p_token:token});const item=rows[0];if(!item)throw Error('QR expired');setQrCase(item);setName(item.full_name);setGuardian(item.guardian_name??'');setPhone(item.contact_phone);setAddress(item.visit_address)}catch{setMessage('QR kedaluwarsa, sudah dipakai, atau bukan tugas Anda. Minta warga menampilkan QR baru.')}finally{setBusy(false)}}
  async function confirm(event:FormEvent){event.preventDefault();if(!qrCase||!photo||!photoConsent||!ktpChecked)return;setBusy(true);setMessage('');try{const encoded=await compressPhoto(photo);const photoId=await rpc<string>('upload_identity_photo',{p_task_id:qrCase.task_id,p_mime_type:'image/webp',p_photo_base64:encoded});await rpc('confirm_case_identity',{p_token:token,p_photo_id:photoId,p_full_name:name.trim(),p_guardian_name:qrCase.person_type==='child'?guardian.trim():null,p_contact_phone:phone.trim(),p_visit_address:address.trim(),p_photo_consent:true,p_ktp_checked:true});await refresh();setQrCase(null);setPhoto(null);setPhotoConsent(false);setKtpChecked(false);setToken('');setParams({});setMessage('Identitas terkonfirmasi. Perubahan data tercatat untuk pemeriksaan tim.')}catch(cause){setMessage(friendly(cause))}finally{setBusy(false)}}
  return <div className="surface form-panel live-scanner-panel"><h2>Verifikasi identitas warga</h2><p>Temui warga atau wali, periksa KTP secara langsung, lalu pindai QR pada akun warga. Jangan memotret KTP atau menyimpan NIK.</p>
    <div id="live-scanner" className="live-scanner" aria-label="Pemindai QR menggunakan kamera"/>
    {!scanning?<button type="button" className="secondary-button" onClick={()=>void startScan()}>Pindai QR dengan kamera</button>:<button type="button" className="secondary-button" onClick={()=>void scanner.current?.stop().then(()=>setScanning(false))}>Hentikan kamera</button>}
    <label>Tautan atau kode QR warga<input value={token} onChange={e=>setToken(e.target.value)} placeholder="Tempel tautan QR jika kamera tidak tersedia"/></label><button type="button" className="secondary-button" disabled={!token||busy} onClick={()=>void preview()}>Buka data warga</button>
    {qrCase?<form onSubmit={confirm}><p className="live-notice-preview">Cocokkan data berikut dengan warga dan KTP di hadapan Anda. Setiap perubahan akan dicatat.</p><label>Nama sesuai KTP<input required minLength={2} maxLength={120} value={name} onChange={e=>setName(e.target.value)}/></label>
      {qrCase.person_type==='child'?<label>Nama wali<input required minLength={2} maxLength={120} value={guardian} onChange={e=>setGuardian(e.target.value)}/></label>:null}
      <label>Telepon<input type="tel" pattern="\+[1-9][0-9]{7,14}" required value={phone} onChange={e=>setPhone(e.target.value)}/></label><label>Alamat kunjungan<textarea required minLength={10} maxLength={500} value={address} onChange={e=>setAddress(e.target.value)}/></label>
      <label>Foto bersama kader dan warga/wali<input type="file" accept="image/*" capture="environment" required onChange={e=>setPhoto(e.target.files?.[0]??null)}/></label><p className="live-muted">Foto dikompresi dan disimpan secara privat bersama kasus hingga jadwal penghapusan.</p>
      <label className="checkline"><input type="checkbox" required checked={ktpChecked} onChange={e=>setKtpChecked(e.target.checked)}/><span>Saya telah melihat KTP warga atau wali secara langsung dan mencocokkan identitasnya; NIK dan foto KTP tidak disimpan.</span></label>
      <label className="checkline"><input type="checkbox" required checked={photoConsent} onChange={e=>setPhotoConsent(e.target.checked)}/><span>Saya telah meminta dan memperoleh persetujuan warga atau wali untuk foto bersama sebagai bukti verifikasi.</span></label>
      <button type="submit" className="primary-button" disabled={!photo||!photoConsent||!ktpChecked||busy}>{busy?'Memverifikasi…':'Verifikasi identitas'}</button></form>:null}{message?<Alert>{message}</Alert>:null}</div>
}

function KaderPage({tasks,refresh}:{tasks:Task[];refresh:()=>Promise<void>}) {
  return <Page eyebrow="TUGAS KADER" title="Kunjungan saya"><IdentityScanner refresh={refresh}/>
    <div className="section-heading"><h2>Daftar Tugas Kunjungan</h2><Link className="secondary-button" to="/kader/formulir">Buka Formulir Resmi</Link></div>
    {tasks.length===0?<div className="surface information-card"><p>Belum ada tugas yang ditugaskan ke akun ini.</p></div>:<div className="case-list">{tasks.map(task=><TaskCard key={task.id} task={task}/>)}</div>}
  </Page>;
}

function TaskCard({task}:{task:Task}) {
  return <div className="surface form-panel"><div className="live-row"><div><span className="eyebrow">{task.area_code} · {task.due_on}</span><h2>{task.full_name ?? 'Tugas kunjungan'}</h2></div><span className={`badge ${task.status==='completed'?'green':'blue'}`}>{task.status==='completed'?'Selesai':'Ditugaskan'}</span></div>
    {task.status==='assigned'?<p className="live-note">Minta warga menunjukkan QR verifikasi, lalu pindai dengan bagian di atas saat bertemu langsung.</p>:<div className="live-note"><strong>Identitas dikonfirmasi</strong><p>{task.followup}</p></div>}
    <div className="live-actions" style={{marginTop:'0.75rem'}}>
      <Link className="secondary-button" to={`/kader/formulir?task=${task.id}`}>
        <ClipboardList size={16}/> Isi Formulir untuk Warga Ini
      </Link>
    </div>
  </div>;
}

function KaderFormulirPage({templates,submissions}:{templates:KaderFormTemplate[];submissions:KaderFormSubmission[]}) {
  const [params]=useSearchParams();
  const taskId=params.get('task');
  return <Page eyebrow="FORMULIR RESMI KADER" title="Pusat Formulir Lapangan">
    <p className="page-lead">6 instrumen resmi posyandu dan pemda untuk mencatat temuan faktual warga di lapangan.</p>
    <div className="cards-grid">{templates.map(t=><div className="surface form-panel" key={t.id}>
      <div className="live-row"><div><span className="eyebrow">{t.agency}</span><h2>{t.title}</h2></div><span className={`badge ${t.category==='kota_tangerang'?'green':'blue'}`}>{t.category==='kota_tangerang'?'Kota Tangerang':'Standar Nasional'}</span></div>
      <p>{t.description}</p>
      <Link className="primary-button" to={`/kader/formulir/${t.id}${taskId?`?task=${taskId}`:''}`}>Buka Formulir <ArrowRight size={17}/></Link>
    </div>)}</div>
    {submissions.length>0?<><div className="section-heading" style={{marginTop:'2rem'}}><h2>Riwayat Laporan Kader Terkini</h2></div><div className="case-list">{submissions.map(sub=><div className="surface status-card" key={sub.id}><div><span className="eyebrow">{sub.template_id}</span><p>{sub.summary_text}</p></div><span className="badge green">{new Date(sub.submitted_at).toLocaleDateString('id-ID')}</span></div>)}</div></>:null}
  </Page>;
}

function KaderFormFillPage({templates,tasks,session,refresh}:{templates:KaderFormTemplate[];tasks:Task[];session:Session|null;refresh:()=>Promise<void>}) {
  const {id}=useParams();
  const [params]=useSearchParams();
  const template=templates.find(t=>t.id===id);
  const [selectedTaskId,setSelectedTaskId]=useState(params.get('task')??'');
  const [manualCitizenName,setManualCitizenName]=useState('');
  const [answers,setAnswers]=useState<Record<string,string>>({});
  const [note,setNote]=useState('');
  const [followup,setFollowup]=useState(false);
  const [busy,setBusy]=useState(false);
  const [message,setMessage]=useState('');
  const navigate=useNavigate();

  if(!template)return <Page eyebrow="FORMULIR" title="Formulir tidak ditemukan"><p>Pilih dari <Link to="/kader/formulir">katalog formulir</Link>.</p></Page>;

  const selectedTask=tasks.find(t=>t.id===selectedTaskId);

  async function submit(event:FormEvent) {
    event.preventDefault();
    if(!session||!client)return;
    setBusy(true);setMessage('');
    try {
      const citizenLabel = selectedTask?.full_name ?? (manualCitizenName.trim() || 'Warga');
      const summaryParts:string[]=[`[Warga: ${citizenLabel}]`];
      template!.schema_json.sections.forEach(sec=>{
        sec.fields.forEach(f=>{
          if(answers[f.key]) summaryParts.push(`${f.label}: ${answers[f.key]}`);
        });
      });
      if(note.trim()) summaryParts.push(`Catatan: ${note.trim()}`);
      const summaryText=summaryParts.join(' · ') || 'Laporan formulir kader';

      const payload: Record<string, unknown> = {
        template_id: template!.id,
        kader_user_id: session.user.id,
        responses: answers,
        summary_text: summaryText,
        followup_needed: followup,
        followup_note: followup ? note.trim() : null
      };

      if (selectedTask) {
        payload.task_id = selectedTask.id;
        payload.registration_case_id = selectedTask.registration_id;
      }

      const {error}=await client.from('kader_form_submissions').insert(payload);
      if(error)throw error;
      await refresh();
      setMessage(`Formulir kader berhasil disimpan untuk ${citizenLabel}!`);
      setTimeout(()=>navigate('/kader/formulir'),1500);
    } catch(cause){setMessage(friendly(cause));}
    finally{setBusy(false);}
  }

  return <Page eyebrow={template.agency} title={template.title}><div className="surface form-panel live-narrow"><p>{template.description}</p>
    <form onSubmit={submit}>
      <div className="surface form-panel" style={{marginBottom:'1.25rem',background:'#f8fbff',border:'1px solid #bfdbfe'}}>
        <label><strong>Pilih Warga yang Ditangani / Dikunjungi</strong>
          <select value={selectedTaskId} onChange={e=>{setSelectedTaskId(e.target.value);if(e.target.value!=='manual')setManualCitizenName('');}}>
            <option value="">-- Pilih dari Daftar Tugas Kunjungan --</option>
            {tasks.map(t=><option key={t.id} value={t.id}>{t.full_name ? `${t.full_name} (${t.area_code} · ${t.kind==='visit'?'Kunjungan Verifikasi':'Tindak Lanjut'})` : `Tugas: ${t.id.slice(0,8)}`}</option>)}
            <option value="manual">+ Warga Lain / Kunjungan Insidentil</option>
          </select>
        </label>
        {selectedTaskId==='manual'?<label style={{marginTop:'0.5rem'}}>Nama Warga yang Dikunjungi<input required minLength={2} maxLength={120} value={manualCitizenName} onChange={e=>setManualCitizenName(e.target.value)} placeholder="Contoh: Ibu Fatimah / Bpk. Rudi"/></label>:null}
      </div>

      {template.schema_json.sections.map((sec,sIdx)=><div key={sIdx} className="live-notice-preview"><h3>{sec.title}</h3>{sec.fields.map(f=><label key={f.key}>{f.label}<select required value={answers[f.key]||''} onChange={e=>setAnswers(prev=>({...prev,[f.key]:e.target.value}))}><option value="">Pilih opsi</option>{f.options.map(opt=><option key={opt} value={opt}>{opt}</option>)}</select></label>)}</div>)}
      <label>Catatan lapangan tambahan<textarea rows={3} maxLength={500} value={note} onChange={e=>setNote(e.target.value)} placeholder="Tambahkan temuan faktual bila diperlukan"/></label>
      <label className="checkline"><input type="checkbox" checked={followup} onChange={e=>setFollowup(e.target.checked)}/><span>Kasus ini membutuhkan tindak lanjut atau rujukan khusus ke puskesmas / kelurahan.</span></label>
      {message?<Alert>{message}</Alert>:null}
      <div className="live-actions"><button className="primary-button" type="submit" disabled={busy}>{busy?'Menyimpan…':'Simpan laporan formulir'} <ArrowRight size={17}/></button><Link className="secondary-button" to="/kader/formulir"><ArrowLeft size={16}/> Kembali</Link></div>
    </form>
  </div></Page>;
}

function AdminPage({data,refresh}:{data:Data;refresh:()=>Promise<void>}) {return <Page eyebrow="TIM DARABARU" title="Pemeriksaan pendaftaran"><div className="live-metrics"><div className="metric"><strong>{data.registrations.length}</strong><span>Pendaftaran</span></div><div className="metric"><strong>{data.registrations.filter(x=>x.status==='assigned').length}</strong><span>Dalam verifikasi</span></div><div className="metric"><strong>{data.tasks.filter(x=>x.status==='completed').length}</strong><span>Laporan kader</span></div><div className="metric"><strong>{data.claims.length}</strong><span>Klaim bantuan</span></div></div>
    <StaffManager kaders={data.kaders} candidates={data.candidates} refresh={refresh}/><div className="case-list">{data.registrations.map(item=><AdminCard key={item.id} item={item} tasks={data.tasks.filter(x=>x.registration_id===item.id)} kaders={data.kaders} refresh={refresh}/>)}</div>
    {data.registrations.length===0?<div className="surface information-card"><p>Belum ada pendaftaran nyata.</p></div>:null}</Page>}

function StaffManager({kaders,candidates,refresh}:{kaders:Kader[];candidates:Candidate[];refresh:()=>Promise<void>}) {const [email,setEmail]=useState('');const [message,setMessage]=useState('');const [busy,setBusy]=useState(false);
  async function change(action:'grant'|'revoke'){if(!email.trim())return;setBusy(true);setMessage('');try{await rpc(action==='grant'?'grant_kader_by_email':'revoke_kader_by_email',{p_email:email.trim()});await refresh();setMessage(action==='grant'?'Peran kader diberikan.':'Peran kader dicabut.')}catch(cause){setMessage(friendly(cause))}finally{setBusy(false)}}
  return <div className="surface form-panel live-staff"><h2>Pengangkatan kader</h2><p>{kaders.length} akun kader aktif. Pilih akun dengan email terverifikasi, lalu berikan atau cabut peran kader.</p><label>Pilih akun<select value={email} onChange={e=>setEmail(e.target.value)}><option value="">Pilih akun</option>{candidates.map(x=><option value={x.email} key={x.user_id}>{x.display_name} · {x.email} · {x.intent==='kader'?'calon kader':'warga'}{x.is_kader?' · kader aktif':''}</option>)}</select></label><div className="live-actions"><button className="secondary-button" disabled={busy||!email} onClick={()=>void change('grant')}>Angkat sebagai kader</button><button className="secondary-button" disabled={busy||!email} onClick={()=>{if(window.confirm('Cabut akses kader untuk akun ini?'))void change('revoke')}}>Cabut peran</button></div>{message?<Alert>{message}</Alert>:null}</div>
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
    if(!client){setAuthReady(true);return;}
    void client.auth.getSession().then(({data})=>{
      setSession(data.session);
      setAuthReady(true);
    });
    const {data:{subscription}}=client.auth.onAuthStateChange((_event,next)=>setSession(next));
    return()=>subscription.unsubscribe();
  },[]);

  const {data,loading,error,refresh}=useData(session);

  if(!authReady) return <div className="live-loading">Memuat layanan…</div>;

  const isKader = data.roles.includes('kader');
  const isAdmin = data.roles.includes('admin');

  // Default redirect root based on subdomain
  const defaultRoot = portal === 'kader'
    ? (session ? (isKader ? '/kader' : '/akses-ditolak') : '/masuk')
    : portal === 'staff'
    ? (session ? (isAdmin ? '/admin' : '/akses-ditolak') : '/masuk')
    : (portal === 'hub' ? '/' : '/warga');

  return (
    <BrowserRouter>
      <Shell session={session} roles={data.roles} portal={portal}>
        {!client?<Alert>Konfigurasi Supabase publik belum tersedia.</Alert>:null}
        {error?<Alert>{error}</Alert>:null}
        {loading?<p className="live-loading">Memuat data…</p>:(
          <Routes>
            {/* Root route */}
            <Route path="/" element={
              portal === 'hub' ? <PortalHub/> : <Navigate to={defaultRoot} replace/>
            }/>

            {/* Auth page */}
            <Route path="/masuk" element={<AuthPage session={session} portal={portal}/>}/>

            {/* Role denial pages */}
            <Route path="/akses-ditolak" element={
              session ? (portal === 'kader' ? <NotKaderNotice session={session}/> : <NotStaffNotice session={session}/>) : <Navigate to="/masuk" replace/>
            }/>

            {/* Warga routes */}
            <Route path="/warga" element={<HomePage session={session} notice={data.notice} programs={data.programs} claims={data.claims} registrations={data.registrations} refresh={refresh}/>}/>
            <Route path="/warga/program" element={<ProgramPage programs={data.programs} claims={data.claims} session={session} refresh={refresh}/>}/>
            <Route path="/warga/daftar" element={session?<RegistrationForm data={data} refresh={refresh}/>:<Navigate to="/masuk" replace/>}/>
            <Route path="/warga/status" element={session?<MyStatus items={data.registrations.filter(x=>x.owner_user_id===session.user.id)} claims={data.claims} programs={data.programs}/>:<Navigate to="/masuk" replace/>}/>

            {/* Kader routes */}
            <Route path="/kader" element={
              session ? (
                isKader ? (
                  <KaderPage tasks={data.tasks.filter(x=>x.kader_user_id===session.user.id)} refresh={refresh}/>
                ) : <NotKaderNotice session={session}/>
              ) : <Navigate to="/masuk" replace/>
            }/>
            <Route path="/kader/formulir" element={
              session ? (
                isKader ? (
                  <KaderFormulirPage templates={data.templates} submissions={data.submissions}/>
                ) : <NotKaderNotice session={session}/>
              ) : <Navigate to="/masuk" replace/>
            }/>
            <Route path="/kader/formulir/:id" element={
              session ? (
                isKader ? (
                  <KaderFormFillPage templates={data.templates} tasks={data.tasks.filter(x=>x.kader_user_id===session.user.id)} session={session} refresh={refresh}/>
                ) : <NotKaderNotice session={session}/>
              ) : <Navigate to="/masuk" replace/>
            }/>

            {/* Admin / Staff routes */}
            <Route path="/admin" element={
              session ? (
                isAdmin ? (
                  <AdminPage data={data} refresh={refresh}/>
                ) : <NotStaffNotice session={session}/>
              ) : <Navigate to="/masuk" replace/>
            }/>

            {/* Common routes */}
            <Route path="/akun" element={session?<AccountPage refresh={refresh}/>:<Navigate to="/masuk" replace/>}/>
            <Route path="/privasi" element={<PrivacyPage notice={data.notice}/>}/>

            {/* Catch-all */}
            <Route path="*" element={<Navigate to={defaultRoot} replace/>}/>
          </Routes>
        )}
      </Shell>
    </BrowserRouter>
  );
}

createRoot(document.getElementById('root')!).render(<App/>);
