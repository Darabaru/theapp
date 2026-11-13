import {useState, type FormEvent} from 'react';
import {ArrowLeft, ArrowRight, Eye, EyeOff, Info} from 'lucide-react';
import {Link, Navigate, useSearchParams} from 'react-router-dom';
import type {Session, SupabaseClient} from '@supabase/supabase-js';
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
  const [mode, setMode] = useState<'login' | 'signup'>(!isKader && searchParams.get('mode') === 'signup' ? 'signup' : 'login');
  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  const [displayName, setDisplayName] = useState('');
  const [showPassword, setShowPassword] = useState(false);
  const [busy, setBusy] = useState(false);
  const [message, setMessage] = useState('');

  if (session) return <Navigate to={isKader ? '/' : '/warga'} replace/>;

  async function submit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    if (!client) return;
    setBusy(true);
    setMessage('');
    try {
      if (mode === 'signup') {
        const {error} = await client.auth.signUp({
          email: email.trim(),
          password,
          options: {
            emailRedirectTo: window.location.origin + '/masuk',
            data: {display_name: displayName.trim(), registration_intent: 'warga'},
          },
        });
        if (error) throw error;
        setMessage('Periksa email verifikasi yang dikirimkan, lalu masuk kembali untuk melengkapi data identitas warga Anda.');
      } else {
        const {error} = await client.auth.signInWithPassword({email: email.trim(), password});
        if (error) throw error;
      }
    } catch (error) {
      setMessage(friendlyError(error));
    } finally {
      setBusy(false);
    }
  }

  function changeMode(next: 'login' | 'signup') {
    setMode(next);
    setMessage('');
    setShowPassword(false);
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
          <h1 tabIndex={-1}>{isKader ? 'Selamat bertugas, Kader' : mode === 'login' ? 'Selamat datang kembali' : 'Mulai bersama DaraBaru'}</h1>
          <p>{isKader ? 'Masuk untuk melihat tugas kunjungan dan formulir Posyandu Anda.' : mode === 'login' ? 'Masuk untuk melanjutkan layanan warga Anda.' : 'Buat akun Warga dahulu. Lengkapi identitas lengkap setelah masuk.'}</p>
        </div>
      </div>
    </header>

    <section className="citizen-auth-sheet" aria-label={mode === 'login' ? 'Formulir masuk' : 'Formulir daftar akun'}>
      {!isKader && signupsEnabled ? <div className="citizen-auth-modes" role="group" aria-label="Pilih akses akun">
        <button type="button" className={mode === 'login' ? 'selected' : ''} aria-pressed={mode === 'login'} onClick={() => changeMode('login')}>Masuk</button>
        <button type="button" className={mode === 'signup' ? 'selected' : ''} aria-pressed={mode === 'signup'} onClick={() => changeMode('signup')}>Buat akun</button>
      </div> : null}

      <div className="citizen-auth-sheet-heading">
        <h2>{isKader ? 'Masuk ke Portal Kader' : mode === 'login' ? 'Masuk ke akun Anda' : 'Daftar akun Warga'}</h2>
        <p>{isKader ? 'Gunakan email yang sudah diangkat menjadi Kader oleh Ketua Posyandu atau Admin DaraBaru.' : mode === 'login' ? 'Gunakan email dan kata sandi yang Anda daftarkan.' : 'Semua pengguna mendaftar sebagai Warga terlebih dahulu dan wajib melengkapi identitas di Portal Warga.'}</p>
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
        {mode === 'signup' ? <>
          <label htmlFor="citizen-name">Nama lengkap (sesuai KTP)</label>
          <input id="citizen-name" required minLength={2} maxLength={120} autoComplete="name" value={displayName} onChange={event => setDisplayName(event.target.value)}/>
        </> : null}
        <label htmlFor="citizen-email">Email</label>
        <input id="citizen-email" type="email" inputMode="email" autoComplete="email" required placeholder="nama@email.com" value={email} onChange={event => setEmail(event.target.value)}/>
        <label htmlFor="citizen-password">Kata sandi</label>
        <div className="citizen-auth-password">
          <input id="citizen-password" type={showPassword ? 'text' : 'password'} autoComplete={mode === 'login' ? 'current-password' : 'new-password'} minLength={10} required placeholder={mode === 'login' ? 'Masukkan kata sandi' : 'Minimal 10 karakter'} value={password} onChange={event => setPassword(event.target.value)}/>
          <button type="button" onClick={() => setShowPassword(value => !value)} aria-label={showPassword ? 'Sembunyikan kata sandi' : 'Tampilkan kata sandi'}>{showPassword ? <EyeOff size={19}/> : <Eye size={19}/>}</button>
        </div>
        {message ? <p className="citizen-auth-message" role="status">{message}</p> : null}
        <button className="citizen-auth-submit" type="submit" disabled={busy || !client}>{busy ? 'Memproses…' : mode === 'login' ? 'Masuk' : 'Buat akun Warga'} <ArrowRight size={18}/></button>
      </form>

      {isKader ? <div className="citizen-auth-kader-help"><strong>Belum punya akun kader?</strong><p>Daftar sebagai Warga terlebih dahulu. Setelah identitas lengkap, Ketua Posyandu atau Admin dapat mengangkat akun Anda menjadi Kader.</p><a href="https://warga.darabaru.online/masuk?mode=signup">Daftar di Portal Warga <ArrowRight size={16}/></a></div> : !signupsEnabled ? <p className="citizen-auth-unavailable">Pendaftaran akun umum dibuka setelah layanan email verifikasi aktif.</p> : null}
      <p className="citizen-auth-footnote">Dengan menggunakan layanan ini, Anda dapat membaca <Link to="/privasi">pemberitahuan privasi DaraBaru</Link>.</p>
    </section>
  </div>;
}
