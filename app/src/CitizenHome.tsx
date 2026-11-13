import {ArrowRight, Bell, ClipboardList, HeartHandshake, Home, QrCode, ShieldCheck, ShoppingBasket, Sparkles, TicketPercent} from 'lucide-react';
import {Link} from 'react-router-dom';
import type {Session} from '@supabase/supabase-js';
import {RoleModeSwitcher} from './components/RoleModeSwitcher';
import './citizen-home.css';

type Program = {id:string;title:string;benefit_description:string;status:string;total_quota:number;reserved_quota:number;fulfilled_quota:number;target_audience?:'warga'|'kader';claim_scope?:'per_user'|'per_household'};
type Case = {id:string;full_name:string;status:'pending'|'assigned'|'needs_correction'|'verified';decision_note:string|null};
type Props = {
  session:Session|null;
  programs:Program[];
  registrations:Case[];
  hasNotice:boolean;
  isKader?:boolean;
  isAdmin?:boolean;
};

const statusText:Record<Case['status'],string> = {
  pending:'Menunggu penugasan',assigned:'Dalam verifikasi',
  needs_correction:'Perlu perbaikan',verified:'Terverifikasi',
};

export function CitizenHome({session,programs,registrations,hasNotice,isKader=false,isAdmin=false}:Props){
  const program=programs.find(item=>item.status==='published' && (item.target_audience ?? 'warga') === 'warga');
  const latest=registrations[0];
  const remaining=program?Math.max(0,program.total_quota-program.reserved_quota-program.fulfilled_quota):0;
  const name=typeof session?.user.user_metadata?.display_name==='string'
    ? session.user.user_metadata.display_name.trim().split(/\s+/)[0] : '';
  const next=latest?.status==='needs_correction'?`/warga/daftar?case=${latest.id}`:'/warga/status';
  return <div className="citizen-home">
    <section className="citizen-hero" aria-labelledby="citizen-greeting">
      <img className="citizen-hero-photo" src="/assets/monas-hero.png" width="1536" height="1024" fetchPriority="high" alt="Monumen Nasional dan taman kota"/>
      <div className="citizen-hero-shade"/>
      <div className="citizen-brand-row">
        <Link className="citizen-brand" to="/warga" aria-label="DaraBaru, beranda"><img src="/assets/symbol.png" width="160" height="120" alt=""/><span className="citizen-brand-copy"><strong>DaraBaru</strong><small>Satu Pintu Layanan Warga</small></span></Link>
        <Link className="citizen-header-action" to={session?'/warga/status':'/masuk'} aria-label={session?'Lihat status layanan':'Masuk ke akun'}><Bell size={22} strokeWidth={1.9}/></Link>
      </div>
      <div className="citizen-greeting">
        <h1 id="citizen-greeting">Halo, {name||'Warga'}!</h1>
        <p>Bersama DaraBaru, layanan warga lebih mudah di lingkungan kita.</p>
      </div>
    </section>

    <div className="citizen-content">
      {/* 2-SWITCH WARGA <-> KADER (Muncul otomatis jika akun telah diangkat menjadi Kader / Admin) */}
      {session && isKader ? (
        <RoleModeSwitcher
          session={session}
          currentPortal="warga"
          isKader={isKader}
          isAdmin={isAdmin}
        />
      ) : null}

      {/* PANDUAN WAJIB ISI IDENTITAS LENGKAP (Jika warga / calon kader belum mengisi pendaftaran identitas) */}
      {session && !latest ? (
        <section
          aria-label="Lengkapi identitas warga"
          style={{
            background: '#eff6ff',
            border: '1.5px solid #93c5fd',
            borderRadius: '18px',
            padding: '1rem 1.15rem',
            marginBottom: '1rem',
            display: 'flex',
            flexDirection: 'column',
            gap: '8px'
          }}
        >
          <div style={{display: 'flex', alignItems: 'center', gap: '8px', color: '#1d4ed8', fontWeight: 800, fontSize: '0.82rem'}}>
            <ShieldCheck size={18}/>
            <span>LANGKAH WAJIB WARGA &amp; CALON KADER</span>
          </div>
          <p style={{margin: 0, fontSize: '0.85rem', color: '#1e3a8a', lineHeight: 1.45}}>
            Lengkapi <strong>Formulir Identitas Warga</strong> dan <strong>Kartu Keluarga &amp; Rumah</strong> di bawah ini. Kelengkapan identitas di Portal Warga menjadi syarat wajib sebelum email Anda dapat didaftarkan sebagai anggota Kader Posyandu oleh Ketua Posyandu.
          </p>
          <div style={{display: 'flex', gap: '8px', flexWrap: 'wrap', marginTop: '4px'}}>
            <Link
              to="/warga/daftar"
              style={{
                background: '#0052cc',
                color: '#ffffff',
                padding: '7px 14px',
                borderRadius: '10px',
                fontSize: '0.8rem',
                fontWeight: 700,
                textDecoration: 'none',
                display: 'inline-flex',
                alignItems: 'center',
                gap: '5px'
              }}
            >
              1. Isi Identitas Warga <ArrowRight size={14}/>
            </Link>
            <Link
              to="/warga/keluarga"
              style={{
                background: '#ffffff',
                color: '#0052cc',
                border: '1px solid #93c5fd',
                padding: '7px 14px',
                borderRadius: '10px',
                fontSize: '0.8rem',
                fontWeight: 700,
                textDecoration: 'none',
                display: 'inline-flex',
                alignItems: 'center',
                gap: '5px'
              }}
            >
              2. Isi Kartu Keluarga &amp; NIK <ArrowRight size={14}/>
            </Link>
          </div>
        </section>
      ) : null}

      <section className="citizen-voucher" aria-label="Program bantuan unggulan">
        <div className="citizen-voucher-mark"><TicketPercent size={48} strokeWidth={1.9}/></div>
        <div className="citizen-voucher-copy">
          <h2>{program?.title??'Program warga DaraBaru'}</h2>
          <p>{program?`${remaining} kuota tersedia untuk warga yang memenuhi syarat.`:'Informasi program akan tampil di sini saat tersedia.'}</p>
          <Link className="citizen-pill-cta" to="/warga/program">{program?'Lihat Program':'Lihat Informasi'} <ArrowRight size={16}/></Link>
        </div>
      </section>

      <div className="citizen-carousel-dots" aria-hidden="true"><span/></div>

      <nav className="citizen-actions" aria-label="Layanan cepat">
        <Link to="/warga/program"><ShoppingBasket size={27}/><span>Program<br/>Bantuan</span></Link>
        <Link to={session?'/warga/keluarga':'/masuk'}><Home size={27}/><span>Rumah &amp;<br/>Keluarga</span></Link>
        <Link to={session?'/warga/qr':'/masuk?lanjut=/warga/qr'}><QrCode size={27}/><span>Pindai atau<br/>tampilkan QR</span></Link>
        <Link to={session?'/warga/status':'/masuk'}><ShieldCheck size={27}/><span>Status<br/>Layanan</span></Link>
      </nav>

      {/* Kartu Keluarga & QR Posyandu Feature Banner */}
      <section className="citizen-section" aria-labelledby="family-card-heading">
        <div className="citizen-section-heading">
          <h2 id="family-card-heading">Kartu Keluarga &amp; Posyandu Digital</h2>
          <Link to={session?'/warga/keluarga':'/masuk'}>Buka Rumah <ArrowRight size={16}/></Link>
        </div>
        <Link className="citizen-family-banner" to={session?'/warga/keluarga':'/masuk'}>
          <div className="family-banner-badge"><Sparkles size={14}/> SINKRONISASI KELUARGA &amp; QR MEJA 1 OTOMATIS</div>
          <div className="family-banner-body">
            <div className="family-banner-text">
              <h3>Profil Rumah &amp; QR Warga Posyandu</h3>
              <p>Daftarkan Nomor KK dan seluruh anggota keluarga (balita, ibu hamil, lansia). Dapatkan QR Posyandu digital untuk hadir di Posyandu Kasih Ibu tanpa perlu antrean manual!</p>
              <span className="family-banner-cta">Kelola Kartu Keluarga &amp; QR <ArrowRight size={15}/></span>
            </div>
            <div className="family-banner-icon">
              <QrCode size={42} strokeWidth={1.7}/>
            </div>
          </div>
        </Link>
      </section>

      <section className="citizen-section" aria-labelledby="citizen-program-title">
        <div className="citizen-section-heading"><h2 id="citizen-program-title">Program &amp; Informasi</h2><Link to="/warga/program">Lihat Semua <ArrowRight size={16}/></Link></div>
        <Link className="citizen-feature" to="/warga/program">
          <img src="/assets/program-groceries.png" width="1448" height="1024" loading="lazy" alt="Keranjang berisi bahan kebutuhan pokok"/>
          <div><span>PROGRAM DARABARU</span><h3>{program?.title??'Layanan kebutuhan pokok'}</h3><p>{program?.benefit_description??'Lihat informasi program yang tersedia untuk wilayah Anda.'}</p><strong>Lihat rincian <ArrowRight size={15}/></strong></div>
        </Link>
      </section>

      <section className="citizen-section citizen-status-section" aria-labelledby="citizen-status-title">
        <div className="citizen-section-heading"><h2 id="citizen-status-title">Status Pengajuan Anda</h2><Link to={session?'/warga/status':'/masuk'}>Lihat Detail <ArrowRight size={16}/></Link></div>
        <Link className="citizen-status-card" to={session?next:'/masuk'}>
          <span className="citizen-status-icon">{latest?<ClipboardList size={27}/>:<HeartHandshake size={27}/>}</span>
          <span className="citizen-status-copy"><strong>{latest?latest.full_name:session?'Belum ada pengajuan':'Masuk untuk melihat status'}</strong><small>{latest?statusText[latest.status]:session?'Mulai pendaftaran warga':'Pantau pendaftaran dan verifikasi Anda'}</small></span>
          {latest?<span className={`citizen-status-badge ${latest.status}`}>{statusText[latest.status]}</span>:<ArrowRight size={20} className="citizen-status-arrow"/>}
        </Link>
      </section>

      {!hasNotice?<p className="citizen-notice">Pendaftaran warga dibuka setelah pemberitahuan privasi tersedia.</p>:null}
    </div>
  </div>;
}
