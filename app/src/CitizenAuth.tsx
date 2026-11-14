import {useEffect, useState, type FormEvent} from 'react';
import {ArrowLeft, ArrowRight, Eye, EyeOff, Info} from 'lucide-react';
import {Link, Navigate, useSearchParams} from 'react-router-dom';
import type {Session, SupabaseClient} from '@supabase/supabase-js';
import {PASSWORD_HELP,passwordPolicyError} from './passwordPolicy';
import './citizen-auth.css';

type Props = {
  portal?: 'warga' | 'kader';
  session: Session | null;
  client: SupabaseClient | null;
  signupsEnabled: boolean;
  friendlyError: (error: unknown) => string;
};

export function CitizenAuth({portal = 'warga', session, client, signupsEnabled, friendlyError}: Props) {
  const [searchParams] = useSearchParams();
  const isKader = portal === 'kader';
  const [mode, setMode] = useState<'login' | 'signup' | 'referral' | 'verify'>(!isKader && searchParams.get('mode') === 'signup' ? 'signup' : 'login');
  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  const [confirmPassword, setConfirmPassword] = useState('');
  const [displayName, setDisplayName] = useState('');
  const [referralCode, setReferralCode] = useState(searchParams.get('ref')?.trim().toUpperCase() ?? '');
  const [showPassword, setShowPassword] = useState(false);
  const [busy, setBusy] = useState(false);
  const [message, setMessage] = useState(searchParams.get('reset')==='berhasil'?'Kata sandi berhasil diganti. Silakan masuk.':'');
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
  if (session) return <Navigate to={isKader ? (returnToForm ? requestedForm : '/') : '/warga'} replace/>;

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
        const policyError=passwordPolicyError(password);
        if(policyError) throw new Error(policyError);
        if(password!==confirmPassword) throw new Error('Konfirmasi kata sandi tidak sama.');
        setMode('referral');
      } else if (mode === 'referral') {
        const {error} = await client.auth.signUp({
          email: email.trim(),
          password,
          options: {
            emailRedirectTo: window.location.origin + '/masuk',
            data: {display_name: displayName.trim(), registration_intent: 'warga', referral_code: referralCode.trim().toUpperCase() || null},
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
    setPassword('');
    setConfirmPassword('');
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

  return <div className={`citizen-auth${isKader ? ' citizen-auth-kader' : ''}`}>
    <header className="citizen-auth-hero">
      <img className="citizen-auth-photo" src="/assets/monas-hero.png" width="1536" height="1024" fetchPriority="high" alt=""/>
      <div className="citizen-auth-shade"/>
      <div className="citizen-auth-hero-content">
        <div className="citizen-auth-top">
          {isKader ? <a className="citizen-auth-brand" href="https://warga.darabaru.online/warga" aria-label="DaraBaru, beranda"><img src="/assets/symbol.png" width="160" height="120" alt=""/><span>DaraBaru</span></a> : <Link className="citizen-auth-brand" to="/warga" aria-label="DaraBaru, beranda"><img src="/assets/symbol.png" width="160" height="120" alt=""/><span>DaraBaru</span></Link>}
          {isKader ? <span className="citizen-auth-portal-name">PORTAL KADER</span> : <Link className="citizen-auth-back" to="/warga"><ArrowLeft size={17}/> Beranda</Link>}
        </div>
        <div className="citizen-auth-intro">
          <span>{isKader ? 'PENDAMPINGAN WARGA' : 'LAYANAN WARGA'}</span>
          <h1 tabIndex={-1}>{isKader ? 'Selamat bertugas, Kader' : mode === 'login' ? 'Selamat datang kembali' : mode === 'verify' ? 'Periksa email Anda' : mode === 'referral' ? 'Periksa kode referral' : 'Mulai bersama DaraBaru'}</h1>
          <p>{isKader ? 'Masuk untuk melihat tugas kunjungan dan formulir Posyandu Anda.' : mode === 'login' ? 'Masuk untuk melanjutkan layanan warga Anda.' : mode === 'verify' ? 'Masukkan kode untuk mengaktifkan akun warga.' : mode === 'referral' ? 'Pastikan pilihan pendamping verifikasi Anda sudah benar.' : 'Buat akun Warga dahulu. Lengkapi identitas lengkap setelah masuk.'}</p>
        </div>
      </div>
    </header>

    <section className="citizen-auth-sheet" aria-label={mode === 'login' ? 'Formulir masuk' : mode === 'verify' ? 'Verifikasi email' : mode === 'referral' ? 'Konfirmasi kode referral' : 'Formulir daftar akun'}>
      {!isKader && signupsEnabled && (mode==='login'||mode==='signup') ? <div className="citizen-auth-modes" role="group" aria-label="Pilih akses akun">
        <button type="button" className={mode === 'login' ? 'selected' : ''} aria-pressed={mode === 'login'} onClick={() => changeMode('login')}>Masuk</button>
        <button type="button" className={mode !== 'login' ? 'selected' : ''} aria-pressed={mode !== 'login'} onClick={() => changeMode('signup')}>Buat akun</button>
      </div> : null}

      <div className="citizen-auth-sheet-heading">
        <h2>{isKader ? 'Masuk ke Portal Kader' : mode === 'login' ? 'Masuk ke akun Anda' : mode === 'verify' ? 'Verifikasi email Anda' : mode === 'referral' ? referralCode.trim() ? 'Lanjut dengan kode referral?' : 'Yakin tidak memasukkan kode referral?' : 'Daftar akun Warga'}</h2>
        <p>{isKader ? 'Gunakan email yang sudah diangkat menjadi Kader oleh Ketua Posyandu atau Admin DaraBaru.' : mode === 'login' ? 'Gunakan email dan kata sandi yang Anda daftarkan.' : mode === 'verify' ? <>Kode enam digit telah dikirim ke <strong>{otpEmail}</strong> dari noreply@darabaru.online.</> : mode === 'referral' ? referralCode.trim() ? <>Kode <strong>{referralCode.trim().toUpperCase()}</strong> akan dicatat pada pendaftaran Anda. Penugasan verifikasi mengikuti kode yang dikenali oleh sistem.</> : 'Jika tidak memasukkan kode referral, pendaftaran identitas Anda akan menunggu penugasan kader.' : 'Isi data dasar berikut. Identitas lengkap dapat dilengkapi setelah akun aktif.'}</p>
      </div>

      {mode === 'signup' ? (
        <div style={{
          background: '#eff6ff',
          border: '1px solid #bfdbfe',
          borderRadius: '14px',
          padding: '10px 12px',
          marginBottom: '1rem',
          fontSize: '0.82rem',
          color: '#1e3a8a',
          display: 'flex',
          gap: '8px',
          alignItems: 'flex-start',
          lineHeight: 1.45
        }}>
          <Info size={18} style={{flexShrink: 0, marginTop: '2px', color: '#2563eb'}}/>
          <div>
            <strong>Info Calon Kader Posyandu:</strong> Daftar sebagai <strong>Warga</strong> terlebih dahulu, lalu lengkapi <em>Pendaftaran Warga</em> &amp; <em>Kartu Keluarga</em> di <strong>warga.darabaru.online</strong>. Setelah identitas lengkap, Ketua Posyandu atau Admin DaraBaru akan mengangkat email Anda sebagai Kader.
          </div>
        </div>
      ) : null}

      <form className="citizen-auth-form" onSubmit={submit}>
        {mode === 'verify' ? <>
          <label htmlFor="citizen-otp">Kode verifikasi email</label>
          <input id="citizen-otp" type="text" inputMode="numeric" autoComplete="one-time-code" pattern="[0-9]{6}" maxLength={6} required placeholder="6 digit kode OTP" value={otp} onChange={event => setOtp(event.target.value.replace(/\D/g, '').slice(0, 6))}/>
        </> : null}
        {mode === 'signup' ? <>
          <label htmlFor="citizen-name">Nama lengkap (sesuai KTP)</label>
          <input id="citizen-name" required minLength={2} maxLength={120} autoComplete="name" value={displayName} onChange={event => setDisplayName(event.target.value)}/>
        </> : null}
        {mode !== 'verify' ? <>
          <label htmlFor="citizen-email">Email</label>
          <input id="citizen-email" type="email" inputMode="email" autoComplete="email" required placeholder="nama@email.com" value={email} onChange={event => setEmail(event.target.value)}/>
          <label htmlFor="citizen-password">Kata sandi</label>
          <div className="citizen-auth-password">
            <input id="citizen-password" type={showPassword ? 'text' : 'password'} autoComplete={mode === 'login' ? 'current-password' : 'new-password'} minLength={mode==='signup'?8:undefined} maxLength={mode==='signup'?15:undefined} required placeholder={mode === 'login' ? 'Masukkan kata sandi' : 'Buat kata sandi'} value={password} onChange={event => setPassword(event.target.value)}/>
            <button type="button" onClick={() => setShowPassword(value => !value)} aria-label={showPassword ? 'Sembunyikan kata sandi' : 'Tampilkan kata sandi'}>{showPassword ? <EyeOff size={19}/> : <Eye size={19}/>}</button>
          </div>
          {mode==='signup'?<><p className="citizen-auth-password-help">{PASSWORD_HELP}</p><label htmlFor="citizen-confirm-password">Konfirmasi kata sandi</label><input id="citizen-confirm-password" type="password" autoComplete="new-password" minLength={8} maxLength={15} required value={confirmPassword} onChange={event=>setConfirmPassword(event.target.value)}/></>:null}
        </> : null}
        {mode==='signup'?<><label htmlFor="citizen-referral">Kode referral (opsional)</label><input id="citizen-referral" type="text" maxLength={32} autoCapitalize="characters" autoComplete="off" placeholder="Isi jika Anda mempunyai kode" value={referralCode} onChange={event=>setReferralCode(event.target.value.toUpperCase().replace(/[^A-Z0-9-]/g,''))}/><p className="citizen-auth-password-help">Saat ini kode kader dapat menautkan pendaftaran ke kader tersebut. Kode dari warga terverifikasi masih disiapkan.</p></>:null}
        {mode==='referral'?<div className="citizen-auth-referral-note"><Info size={20}/><p>{referralCode.trim() ? 'Kode referral akan dibawa ke formulir identitas. Hanya kode kader yang saat ini dapat otomatis menetapkan pendamping. Verifikasi tetap memerlukan pertemuan, QR identitas, dan foto bersama.' : 'Tanpa kode, permintaan Anda menunggu kader ditugaskan setelah data identitas lengkap.'}</p></div>:null}
        {message ? <p className="citizen-auth-message" role="status">{message}</p> : null}
        <button className="citizen-auth-submit" type="submit" disabled={busy || !client || (mode === 'verify' && otp.length !== 6)}>{busy ? 'Memproses…' : mode === 'login' ? 'Masuk' : mode === 'verify' ? 'Verifikasi email' : mode === 'referral' ? 'Ya, kirim OTP' : 'Lanjut'} <ArrowRight size={18}/></button>
      </form>

      {mode==='referral'?<button className="citizen-auth-step-back" type="button" onClick={()=>{setMode('signup');setMessage('')}}><ArrowLeft size={16}/> Ubah kode referral</button>:null}

      {mode==='login'?<p className="citizen-auth-forgot"><Link to="/lupa-password">Lupa kata sandi?</Link></p>:null}

      {mode === 'verify' ? <div className="citizen-auth-resend"><p>Belum menerima kode? Periksa juga folder spam.</p><button type="button" onClick={() => void resendOtp()} disabled={busy || resendSeconds > 0}>{resendSeconds > 0 ? `Kirim ulang dalam ${resendSeconds} detik` : 'Kirim ulang OTP'}</button></div> : null}

      {isKader ? <div className="citizen-auth-kader-help"><strong>Belum punya akun kader?</strong><p>Daftar sebagai Warga terlebih dahulu. Setelah identitas lengkap, Ketua Posyandu atau Admin dapat mengangkat akun Anda menjadi Kader.</p><a href="https://warga.darabaru.online/masuk?mode=signup">Daftar di Portal Warga <ArrowRight size={16}/></a></div> : !signupsEnabled ? <p className="citizen-auth-unavailable">Pendaftaran akun umum dibuka setelah layanan email verifikasi aktif.</p> : null}
      <p className="citizen-auth-footnote">Dengan menggunakan layanan ini, Anda dapat membaca <Link to="/privasi">pemberitahuan privasi DaraBaru</Link>.</p>
    </section>
  </div>;
}
