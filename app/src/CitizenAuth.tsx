import {useState, type FormEvent} from 'react';
import {ArrowLeft, ArrowRight, Eye, EyeOff} from 'lucide-react';
import {Link, Navigate} from 'react-router-dom';
import type {Session, SupabaseClient} from '@supabase/supabase-js';
import './citizen-auth.css';

type Props = {
  session: Session | null;
  client: SupabaseClient | null;
  signupsEnabled: boolean;
  friendlyError: (error: unknown) => string;
};

export function CitizenAuth({session, client, signupsEnabled, friendlyError}: Props) {
  const [mode, setMode] = useState<'login' | 'signup'>('login');
  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  const [displayName, setDisplayName] = useState('');
  const [intent, setIntent] = useState<'warga' | 'kader'>('warga');
  const [showPassword, setShowPassword] = useState(false);
  const [busy, setBusy] = useState(false);
  const [message, setMessage] = useState('');

  if (session) return <Navigate to="/warga" replace/>;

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
            data: {display_name: displayName.trim(), registration_intent: intent},
          },
        });
        if (error) throw error;
        setMessage('Periksa email verifikasi yang dikirimkan, lalu masuk kembali.');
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

  return <div className="citizen-auth">
    <header className="citizen-auth-hero">
      <img className="citizen-auth-photo" src="/assets/monas-hero.png" width="1536" height="1024" fetchPriority="high" alt=""/>
      <div className="citizen-auth-shade"/>
      <div className="citizen-auth-hero-content">
        <div className="citizen-auth-top">
          <Link className="citizen-auth-brand" to="/warga" aria-label="DaraBaru, beranda"><img src="/assets/symbol.png" width="160" height="120" alt=""/><span>DaraBaru</span></Link>
          <Link className="citizen-auth-back" to="/warga"><ArrowLeft size={17}/> Beranda</Link>
        </div>
        <div className="citizen-auth-intro">
          <span>LAYANAN WARGA</span>
          <h1 tabIndex={-1}>{mode === 'login' ? 'Selamat datang kembali' : 'Mulai bersama DaraBaru'}</h1>
          <p>{mode === 'login' ? 'Masuk untuk melanjutkan layanan warga Anda.' : 'Buat akun dahulu. Lengkapi data warga setelah masuk.'}</p>
        </div>
      </div>
    </header>

    <section className="citizen-auth-sheet" aria-label={mode === 'login' ? 'Formulir masuk' : 'Formulir daftar akun'}>
      {signupsEnabled ? <div className="citizen-auth-modes" role="group" aria-label="Pilih akses akun">
        <button type="button" className={mode === 'login' ? 'selected' : ''} aria-pressed={mode === 'login'} onClick={() => changeMode('login')}>Masuk</button>
        <button type="button" className={mode === 'signup' ? 'selected' : ''} aria-pressed={mode === 'signup'} onClick={() => changeMode('signup')}>Buat akun</button>
      </div> : null}

      <div className="citizen-auth-sheet-heading">
        <h2>{mode === 'login' ? 'Masuk ke akun Anda' : 'Daftar akun baru'}</h2>
        <p>{mode === 'login' ? 'Gunakan email dan kata sandi yang Anda daftarkan.' : 'Cukup isi data dasar. Identitas lengkap dapat ditambahkan nanti.'}</p>
      </div>

      <form className="citizen-auth-form" onSubmit={submit}>
        {mode === 'signup' ? <>
          <label htmlFor="citizen-name">Nama panggilan atau nama lengkap</label>
          <input id="citizen-name" required minLength={2} maxLength={120} autoComplete="name" value={displayName} onChange={event => setDisplayName(event.target.value)}/>
          <label htmlFor="citizen-intent">Daftar sebagai</label>
          <select id="citizen-intent" value={intent} onChange={event => setIntent(event.target.value as 'warga' | 'kader')}><option value="warga">Warga</option><option value="kader">Calon kader</option></select>
        </> : null}
        <label htmlFor="citizen-email">Email</label>
        <input id="citizen-email" type="email" inputMode="email" autoComplete="email" required placeholder="nama@email.com" value={email} onChange={event => setEmail(event.target.value)}/>
        <label htmlFor="citizen-password">Kata sandi</label>
        <div className="citizen-auth-password">
          <input id="citizen-password" type={showPassword ? 'text' : 'password'} autoComplete={mode === 'login' ? 'current-password' : 'new-password'} minLength={10} required placeholder={mode === 'login' ? 'Masukkan kata sandi' : 'Minimal 10 karakter'} value={password} onChange={event => setPassword(event.target.value)}/>
          <button type="button" onClick={() => setShowPassword(value => !value)} aria-label={showPassword ? 'Sembunyikan kata sandi' : 'Tampilkan kata sandi'}>{showPassword ? <EyeOff size={19}/> : <Eye size={19}/>}</button>
        </div>
        {message ? <p className="citizen-auth-message" role="status">{message}</p> : null}
        <button className="citizen-auth-submit" type="submit" disabled={busy || !client}>{busy ? 'Memproses…' : mode === 'login' ? 'Masuk' : 'Buat akun'} <ArrowRight size={18}/></button>
      </form>

      {!signupsEnabled ? <p className="citizen-auth-unavailable">Pendaftaran akun umum dibuka setelah layanan email verifikasi aktif.</p> : null}
      <p className="citizen-auth-footnote">Dengan menggunakan layanan ini, Anda dapat membaca <Link to="/privasi">pemberitahuan privasi DaraBaru</Link>.</p>
    </section>
  </div>;
}
