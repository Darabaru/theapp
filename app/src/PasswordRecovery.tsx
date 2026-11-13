import {useEffect,useState,type FormEvent} from 'react';
import {ArrowLeft,ArrowRight} from 'lucide-react';
import {Link,useLocation,useNavigate} from 'react-router-dom';
import type {Session,SupabaseClient} from '@supabase/supabase-js';
import {PASSWORD_HELP,passwordPolicyError} from './passwordPolicy';
import './citizen-auth.css';
import './password-recovery.css';

type Props={client:SupabaseClient|null;session:Session|null};

export function PasswordRecovery({client,session}:Props){
  const location=useLocation();
  const navigate=useNavigate();
  const resetting=location.pathname==='/atur-ulang-password';
  const [email,setEmail]=useState('');
  const [requested,setRequested]=useState(false);
  const [otp,setOtp]=useState('');
  const [password,setPassword]=useState('');
  const [confirmation,setConfirmation]=useState('');
  const [busy,setBusy]=useState(false);
  const [message,setMessage]=useState('');
  const [cooldown,setCooldown]=useState(0);
  const [sessionChecked,setSessionChecked]=useState(false);

  useEffect(()=>{
    if(!resetting||!client)return;
    void client.auth.getSession().finally(()=>setSessionChecked(true));
  },[client,resetting]);
  useEffect(()=>{
    if(cooldown<=0)return;
    const timer=window.setTimeout(()=>setCooldown(value=>value-1),1000);
    return ()=>window.clearTimeout(timer);
  },[cooldown]);

  async function requestReset(event?:FormEvent){
    event?.preventDefault();
    if(!client||!email.trim())return;
    setBusy(true);setMessage('');
    try{
      const {error}=await client.auth.resetPasswordForEmail(email.trim().toLowerCase(),{redirectTo:window.location.origin+'/atur-ulang-password'});
      if(error)throw error;
      setRequested(true);setCooldown(60);
      setMessage('Jika email terdaftar, kode dan tautan pemulihan telah dikirim. Periksa kotak masuk dan spam.');
    }catch{
      setMessage('Permintaan belum dapat diproses. Coba lagi sebentar.');
    }finally{setBusy(false)}
  }

  async function confirmOtp(event:FormEvent){
    event.preventDefault();
    if(!client||otp.length!==6)return;
    setBusy(true);setMessage('');
    try{
      const {error}=await client.auth.verifyOtp({email:email.trim().toLowerCase(),token:otp,type:'recovery'});
      if(error)throw error;
      navigate('/atur-ulang-password',{replace:true});
    }catch{
      setMessage('Kode salah atau kedaluwarsa. Periksa email atau minta kode baru.');
    }finally{setBusy(false)}
  }

  async function savePassword(event:FormEvent){
    event.preventDefault();
    if(!client||!session)return;
    const invalid=passwordPolicyError(password);
    if(invalid){setMessage(invalid);return}
    if(password!==confirmation){setMessage('Konfirmasi kata sandi tidak sama.');return}
    setBusy(true);setMessage('');
    try{
      const {error}=await client.auth.updateUser({password});
      if(error)throw error;
      await client.auth.signOut();
      navigate('/masuk?reset=berhasil',{replace:true});
    }catch{
      setMessage('Kata sandi belum dapat diganti. Minta tautan baru lalu coba lagi.');
    }finally{setBusy(false)}
  }

  const title=resetting?'Buat kata sandi baru':requested?'Periksa email Anda':'Pulihkan akun Anda';
  return <div className="citizen-auth password-recovery">
    <header className="citizen-auth-hero">
      <img className="citizen-auth-photo" src="/assets/monas-hero.png" width="1536" height="1024" fetchPriority="high" alt=""/>
      <div className="citizen-auth-shade"/>
      <div className="citizen-auth-hero-content">
        <div className="citizen-auth-top"><Link className="citizen-auth-brand" to="/masuk"><img src="/assets/symbol.png" width="160" height="120" alt=""/><span>DaraBaru</span></Link><Link className="citizen-auth-back" to="/masuk"><ArrowLeft size={17}/> Masuk</Link></div>
        <div className="citizen-auth-intro"><span>KEAMANAN AKUN</span><h1 tabIndex={-1}>{title}</h1><p>{resetting?'Pilih kata sandi baru untuk akun DaraBaru Anda.':requested?'Gunakan kode enam digit atau tombol dalam email.':'Masukkan email akun yang pernah Anda daftarkan.'}</p></div>
      </div>
    </header>
    <section className="citizen-auth-sheet" aria-label="Pemulihan kata sandi">
      {resetting?session?<>
        <div className="citizen-auth-sheet-heading"><h2>Atur ulang kata sandi</h2><p>Akun: {session.user.email}</p></div>
        <form className="citizen-auth-form" onSubmit={savePassword}>
          <label htmlFor="recovery-new">Kata sandi baru</label><input id="recovery-new" type="password" autoComplete="new-password" minLength={8} maxLength={15} required value={password} onChange={event=>setPassword(event.target.value)}/>
          <p className="citizen-auth-password-help">{PASSWORD_HELP}</p>
          <label htmlFor="recovery-confirm">Konfirmasi kata sandi baru</label><input id="recovery-confirm" type="password" autoComplete="new-password" minLength={8} maxLength={15} required value={confirmation} onChange={event=>setConfirmation(event.target.value)}/>
          {message?<p className="citizen-auth-message" role="status">{message}</p>:null}
          <button className="citizen-auth-submit" type="submit" disabled={busy}>{busy?'Menyimpan…':'Simpan kata sandi baru'} <ArrowRight size={18}/></button>
        </form>
      </>:<div className="password-recovery-state"><h2>{sessionChecked?'Tautan tidak berlaku':'Memeriksa tautan…'}</h2>{sessionChecked?<p>Tautan pemulihan sudah dipakai atau kedaluwarsa. Minta kode baru dari halaman lupa kata sandi.</p>:null}{sessionChecked?<Link to="/lupa-password">Minta tautan baru</Link>:null}</div>
      :requested?<>
        <div className="citizen-auth-sheet-heading"><h2>Kode pemulihan</h2><p>Masukkan kode dari email jika Anda tidak memakai tombol tautan.</p></div>
        <form className="citizen-auth-form" onSubmit={confirmOtp}>
          <label htmlFor="recovery-otp">Kode enam digit</label><input id="recovery-otp" type="text" inputMode="numeric" autoComplete="one-time-code" pattern="[0-9]{6}" maxLength={6} required value={otp} onChange={event=>setOtp(event.target.value.replace(/\D/g,'').slice(0,6))}/>
          {message?<p className="citizen-auth-message" role="status">{message}</p>:null}
          <button className="citizen-auth-submit" type="submit" disabled={busy||otp.length!==6}>{busy?'Memeriksa…':'Verifikasi kode'} <ArrowRight size={18}/></button>
        </form>
        <div className="citizen-auth-resend"><button type="button" disabled={busy||cooldown>0} onClick={()=>void requestReset()}>{cooldown>0?`Kirim ulang dalam ${cooldown} detik`:'Kirim ulang email'}</button><button type="button" onClick={()=>{setRequested(false);setOtp('');setMessage('')}}>Ganti alamat email</button></div>
      </>:<>
        <div className="citizen-auth-sheet-heading"><h2>Lupa kata sandi?</h2><p>Jika email terdaftar, kami akan mengirim kode dan tautan untuk mengatur ulang kata sandi.</p></div>
        <form className="citizen-auth-form" onSubmit={requestReset}>
          <label htmlFor="recovery-email">Email akun</label><input id="recovery-email" type="email" inputMode="email" autoComplete="email" required value={email} onChange={event=>setEmail(event.target.value)}/>
          {message?<p className="citizen-auth-message" role="status">{message}</p>:null}
          <button className="citizen-auth-submit" type="submit" disabled={busy||!client}>{busy?'Mengirim…':'Kirim kode pemulihan'} <ArrowRight size={18}/></button>
        </form>
      </>}
      <p className="citizen-auth-footnote">Butuh masuk kembali? <Link to="/masuk">Buka halaman login</Link>.</p>
    </section>
  </div>;
}
