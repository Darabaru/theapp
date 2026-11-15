import {useEffect, useState, type FormEvent} from 'react';
import {ArrowLeft, ArrowRight, Eye, EyeOff, Info} from 'lucide-react';
import {Link, Navigate, useSearchParams} from 'react-router-dom';
import type {Session, SupabaseClient} from '@supabase/supabase-js';
import './citizen-auth.css';

type Props = {
  portal?: 'warga' | 'kader' | 'donatur';
  session: Session | null;
  client: SupabaseClient | null;
  signupsEnabled: boolean;
  friendlyError: (error: unknown) => string;
};

export function CitizenAuth({portal = 'warga', session, client, signupsEnabled, friendlyError}: Props) {
  const [searchParams] = useSearchParams();
  const isKader = portal === 'kader';
  const isDonatur = portal === 'donatur';
  const [mode, setMode] = useState<'login' | 'signup' | 'verify'>(!isKader && searchParams.get('mode') === 'signup' ? 'signup' : 'login');
  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  const [displayName, setDisplayName] = useState('');
  const [showPassword, setShowPassword] = useState(false);
  const [busy, setBusy] = useState(false);
  const [message, setMessage] = useState(searchParams.get('sukses') === 'kata_sandi_diperbarui' ? 'Kata sandi berhasil diperbarui. Silakan masuk kembali dengan kata sandi baru Anda.' : '');
  const [otp, setOtp] = useState('');
  const [otpEmail, setOtpEmail] = useState('');
  const [resendSeconds, setResendSeconds] = useState(0);

  useEffect(() => {
    if (resendSeconds <= 0) return;
    const timer = window.setTimeout(() => setResendSeconds(seconds => seconds - 1), 1000);
    return () => window.clearTimeout(timer);
  }, [resendSeconds]);

  const requestedForm = searchParams.get('lanjut') ?? '';
  const returnToForm = /^\/formulir(?:\/[a-zA-Z0-9_-]+)?(?:\?[^#]*)?$/.test(requestedForm);
  if (searchParams.get('mode') === 'pulihkan') return <PasswordRecovery session={session} client={client} friendlyError={friendlyError}/>;
  if (session) return <Navigate to={isDonatur ? '/' : isKader ? (returnToForm ? requestedForm : '/') : (searchParams.get('lanjut')==='/warga/qr'?'/warga/qr':'/warga')} replace/>;

  async function submit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    if (!client) return;
    setBusy(true);
    setMessage('');
    try {
      if (mode === 'verify') {
        const {error} = await client.auth.verifyOtp({email: otpEmail, token: otp.trim(), type: 'email'});
        if (error) throw error;
        setMessage('Email berhasil diverifikasi. Anda dapat melanjutkan ke layanan warga.');
        setMode('login');
      } else if (mode === 'signup') {
        const {error} = await client.auth.signUp({
          email: email.trim(),
          password,
          options: {
            emailRedirectTo: window.location.origin + '/masuk',
            data: {display_name: displayName.trim(), registration_intent: 'warga'},
          },
        });
        if (error) throw error;
        setOtpEmail(email.trim());
        setOtp('');
        setResendSeconds(60);
        setMode('verify');
      } else {
        const {error} = await client.auth.signInWithPassword({email: email.trim(), password});
        if (error) throw error;
        window.location.href = isDonatur ? '/' : isKader ? (returnToForm ? requestedForm : '/') : (searchParams.get('lanjut') === '/warga/qr' ? '/warga/qr' : '/warga');
      }
    } catch (error) {
      const detail = error instanceof Error ? error.message : '';
      setMessage(mode === 'verify' && /token|otp|expired|invalid/i.test(detail) ? 'Kode OTP salah atau kedaluwarsa. Periksa email atau kirim kode baru.' : friendlyError(error));
    } finally {
      setBusy(false);
    }
  }

  function changeMode(next: 'login' | 'signup') {
    setMode(next);
    setMessage('');
    setShowPassword(false);
  }

  async function resendOtp() {
    if (!client || !otpEmail || resendSeconds > 0) return;
    setBusy(true);
    setMessage('');
    try {
      const {error} = await client.auth.resend({type: 'signup', email: otpEmail});
      if (error) throw error;
      setResendSeconds(60);
      setMessage('Kode baru telah dikirim. Periksa kotak masuk dan folder spam.');
    } catch (error) {
      setMessage(friendlyError(error));
    } finally {
      setBusy(false);
    }
  }

  return <div className={`citizen-auth${isKader ? ' citizen-auth-kader' : ''}${isDonatur ? ' citizen-auth-donatur' : ''}`}>
    <header className="citizen-auth-hero">
      <img className="citizen-auth-photo" src="/assets/monas-hero.png" width="1536" height="1024" fetchPriority="high" alt=""/>
      <div className="citizen-auth-shade"/>
      <div className="citizen-auth-hero-content">
        <div className="citizen-auth-top">
          <div className="citizen-auth-brand" aria-label="DaraBaru">
            <img src="/assets/symbol.png" width="160" height="120" alt="Logo DaraBaru"/>
            <span>DaraBaru</span>
          </div>
          <span className="citizen-auth-portal-name">{isKader ? 'PORTAL KADER' : isDonatur ? 'PORTAL DONATUR' : 'PORTAL WARGA'}</span>
        </div>
        <div className="citizen-auth-intro">
          <span>{isKader ? 'PORTAL KADER LAPANGAN' : isDonatur ? 'KAMPANYE & LAPORAN' : 'LAYANAN WARGA'}</span>
          <div key={mode} className="citizen-auth-intro-animated">
            <h1 tabIndex={-1}>{isKader ? 'Selamat bertugas, Kader' : isDonatur && mode === 'login' ? 'Kelola bantuan Anda' : mode === 'login' ? 'Selamat datang kembali' : mode === 'verify' ? 'Periksa email Anda' : 'Mulai bersama DaraBaru'}</h1>
            <p>{isKader
              ? 'Masuk untuk mencatat kunjungan ILP, memverifikasi warga, dan mengisi formulir posyandu.'
              : (mode === 'login'
                ? isDonatur ? 'Masuk untuk menyusun kampanye dan memantau penyaluran.' : 'Masuk untuk melanjutkan layanan warga Anda.'
                : mode === 'verify'
                ? 'Masukkan kode untuk mengaktifkan akun warga.'
                : 'Buat akun Warga dahulu. Lengkapi identitas lengkap setelah masuk.')
            }</p>
          </div>
        </div>
      </div>
    </header>

    <section className="citizen-auth-sheet" aria-label={mode === 'login' ? 'Formulir masuk' : mode === 'verify' ? 'Verifikasi email' : 'Formulir daftar akun'}>
      {!isKader && signupsEnabled && mode !== 'verify' ? (
        <div className={`citizen-auth-modes mode-${mode === 'signup' ? 'signup' : 'login'}`} role="group" aria-label="Pilih akses akun">
          <div className="citizen-auth-modes-glider" aria-hidden="true" />
          <button type="button" className={mode === 'login' ? 'selected' : ''} aria-pressed={mode === 'login'} onClick={() => changeMode('login')}>Masuk</button>
          <button type="button" className={mode === 'signup' ? 'selected' : ''} aria-pressed={mode === 'signup'} onClick={() => changeMode('signup')}>Buat akun</button>
        </div>
      ) : null}

      {mode === 'verify' ? (
        <div className="citizen-auth-verify-nav">
          <button type="button" onClick={() => { setMode('signup'); setMessage(''); setOtp(''); }} className="citizen-auth-back-action">
            <ArrowLeft size={16}/> Ubah email atau kembali
          </button>
        </div>
      ) : null}

      <div key={mode} className="citizen-auth-sheet-heading citizen-auth-sheet-animated">
        <h2>{isKader ? 'Masuk ke Portal Kader' : isDonatur && mode === 'login' ? 'Masuk ke Portal Donatur' : mode === 'login' ? 'Masuk ke akun Anda' : mode === 'verify' ? 'Verifikasi email Anda' : isDonatur ? 'Daftar akun Donatur' : 'Daftar akun Warga'}</h2>
        <p>{isKader
          ? 'Gunakan email dan kata sandi akun kader aktif Anda.'
          : (mode === 'login'
            ? 'Gunakan email dan kata sandi yang Anda daftarkan.'
            : mode === 'verify'
            ? <>Kode 6 digit telah dikirim ke <strong>{otpEmail || email}</strong>.</>
            : 'Isi data dasar berikut. Identitas lengkap dapat dilengkapi setelah akun aktif.')
        }</p>
      </div>

      <form className="citizen-auth-form" onSubmit={submit}>
        {mode === 'verify' ? (
          <div key="field-verify" className="citizen-auth-field-animated citizen-auth-otp-box">
            <label htmlFor="citizen-otp">Kode verifikasi (6 angka)</label>
            <input
              id="citizen-otp"
              type="text"
              inputMode="numeric"
              autoComplete="one-time-code"
              maxLength={6}
              autoFocus
              required
              placeholder="· · · · · ·"
              value={otp}
              onChange={event => {
                const cleaned = event.target.value.replace(/\D/g, '').slice(0, 6);
                setOtp(cleaned);
              }}
            />
            <span className="citizen-auth-otp-subtext">Ketik 6 digit angka dari kotak masuk atau spam email Anda</span>
          </div>
        ) : null}
        {mode === 'signup' ? (
          <div key="field-signup-name" className="citizen-auth-field-animated">
            <label htmlFor="citizen-name">Nama lengkap (sesuai KTP)</label>
            <input id="citizen-name" required minLength={2} maxLength={120} autoComplete="name" placeholder="Nama sesuai KTP" value={displayName} onChange={event => setDisplayName(event.target.value)}/>
          </div>
        ) : null}
        {mode !== 'verify' ? <>
          <label htmlFor="citizen-email">Email</label>
          <input id="citizen-email" type="email" inputMode="email" autoComplete="email" required placeholder="nama@email.com" value={email} onChange={event => setEmail(event.target.value)}/>
          <label htmlFor="citizen-password">Kata sandi</label>
          <div className="citizen-auth-password">
            <input id="citizen-password" type={showPassword ? 'text' : 'password'} autoComplete={mode === 'login' ? 'current-password' : 'new-password'} minLength={mode === 'signup' ? 10 : undefined} required placeholder={mode === 'login' ? 'Masukkan kata sandi' : 'Minimal 10 karakter'} value={password} onChange={event => setPassword(event.target.value)}/>
            <button type="button" onClick={() => setShowPassword(value => !value)} aria-label={showPassword ? 'Sembunyikan kata sandi' : 'Tampilkan kata sandi'}>{showPassword ? <EyeOff size={19}/> : <Eye size={19}/>}</button>
          </div>
        </> : null}
        {message ? <p className="citizen-auth-message" role="status">{message}</p> : null}
        <button className="citizen-auth-submit" type="submit" disabled={busy || !client || (mode === 'verify' && otp.length !== 6)}>
          <span key={mode} className="citizen-auth-btn-label">
            {busy ? 'Memproses…' : isKader ? 'Masuk ke Portal Kader' : mode === 'login' ? 'Masuk' : mode === 'verify' ? 'Verifikasi & Masuk' : 'Kirim OTP'} <ArrowRight size={18}/>
          </span>
        </button>
      </form>

      {mode === 'login' && <p className="citizen-auth-resend"><Link to="/masuk?mode=pulihkan">Lupa kata sandi?</Link></p>}
      {mode === 'verify' ? <div className="citizen-auth-resend"><p>Belum menerima kode? Periksa juga folder spam.</p><button type="button" onClick={() => void resendOtp()} disabled={busy || resendSeconds > 0}>{resendSeconds > 0 ? `Kirim ulang dalam ${resendSeconds} detik` : 'Kirim ulang OTP'}</button></div> : null}

      {isKader ? <div className="citizen-auth-kader-help"><strong>Belum punya akun kader?</strong><p>Akun kader posyandu diangkat oleh Ketua Posyandu atau Kelurahan. Anda dapat mendaftarkan akun warga terlebih dahulu.</p><a href="https://warga.darabaru.online/masuk?mode=signup">Daftar Akun Warga <ArrowRight size={16}/></a></div> : !signupsEnabled ? <p className="citizen-auth-unavailable">Pendaftaran akun umum dibuka setelah layanan email verifikasi aktif.</p> : null}
      <p className="citizen-auth-footnote">Dengan menggunakan layanan ini, Anda dapat membaca <Link to="/privasi">pemberitahuan privasi DaraBaru</Link>.</p>
    </section>
  </div>;
}

function PasswordRecovery({session,client,friendlyError}:Pick<Props,'session'|'client'|'friendlyError'>) {
  const [email,setEmail]=useState('');
  const [password,setPassword]=useState('');
  const [message,setMessage]=useState('');
  const [busy,setBusy]=useState(false);
  const [done,setDone]=useState(false);
  async function submit(e:FormEvent) {
    e.preventDefault();
    if (!client || busy) return;
    setBusy(true); setMessage('');
    try {
      if (session) {
        const {error}=await client.auth.updateUser({password});
        if (error) throw error;
        setPassword('');setDone(true);setMessage('Kata sandi berhasil diganti.');
      } else {
        const {error}=await client.auth.resetPasswordForEmail(email.trim(),{
          redirectTo:window.location.origin+'/masuk?mode=pulihkan'
        });
        if (error) throw error;
        setMessage('Jika email terdaftar, buka tautan pemulihan di kotak masuk atau folder spam.');
      }
    } catch(err) {setMessage(friendlyError(err));}
    finally {setBusy(false);}
  }
  return <main className="citizen-auth"><section className="citizen-auth-sheet" style={{marginTop:'2rem'}}>
    <h1>{session?'Ganti kata sandi':'Pulihkan akun'}</h1>
    {!done && <form className="citizen-auth-form" onSubmit={submit}>
      {session?<label>Kata sandi baru<input type="password" autoComplete="new-password" required minLength={12} placeholder="Minimal 12 karakter" value={password} onChange={e=>setPassword(e.target.value)}/></label>:
      <label>Email terdaftar<input type="email" autoComplete="email" required value={email} onChange={e=>setEmail(e.target.value)}/></label>}
      <button className="citizen-auth-submit" disabled={!client||busy}>{busy?'Memproses…':session?'Simpan kata sandi':'Kirim tautan pemulihan'}</button>
    </form>}
    <p role="status">{message}</p><Link to="/masuk">{done?'Lanjut ke portal':'Kembali ke portal'}</Link>
  </section></main>;
}
