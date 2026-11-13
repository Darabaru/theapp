import {useState, useEffect} from 'react';
import {ArrowRight, Bell, Building2, Calendar, CheckCircle2, ClipboardList, Clock, HeartHandshake, Home, MapPin, QrCode, ShieldCheck, ShoppingBasket, Sparkles, Users} from 'lucide-react';
import {Link} from 'react-router-dom';
import type {Session, SupabaseClient} from '@supabase/supabase-js';
import {RoleModeSwitcher} from './components/RoleModeSwitcher';
import './citizen-home.css';

type Program = {id:string;title:string;benefit_description:string;status:string;total_quota:number;reserved_quota:number;fulfilled_quota:number;target_audience?:'warga'|'kader';claim_scope?:'per_user'|'per_household'};
type Case = {id:string;full_name:string;status:'pending'|'assigned'|'needs_correction'|'verified';decision_note:string|null;identity_confirmed_at?:string|null};
type Props = {
  session:Session|null;
  client?:SupabaseClient|null;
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

export function CitizenHome({session,client,programs,registrations,hasNotice,isKader=false,isAdmin=false}:Props){
  const program=programs.find(item=>item.status==='published' && (item.target_audience ?? 'warga') === 'warga');
  const latest=registrations[0];
  const remaining=program?Math.max(0,program.total_quota-program.reserved_quota-program.fulfilled_quota):0;
  const name=typeof session?.user.user_metadata?.display_name==='string'
    ? session.user.user_metadata.display_name.trim().split(/\s+/)[0] : '';
  const next=latest?.status==='needs_correction'?`/warga/daftar?case=${latest.id}`:'/warga/status';

  // Posyandu Membership & Notification Feed state
  const [posyanduFeed, setPosyanduFeed] = useState<{
    units: any[];
    subscribed_posyandu_ids: string[];
    notifications: any[];
    upcoming_events: any[];
  }>({ units: [], subscribed_posyandu_ids: [], notifications: [], upcoming_events: [] });
  const [togglingPosyanduId, setTogglingPosyanduId] = useState<string>('');
  const [posyanduMsg, setPosyanduMsg] = useState<string>('');

  const loadPosyanduFeed = async () => {
    if (!client) return;
    try {
      const { data, error } = await client.rpc('get_citizen_posyandu_feed');
      if (!error && data) {
        setPosyanduFeed({
          units: (data.units || []).filter((unit:{id:string}) => data.subscribed_posyandu_ids?.includes(unit.id)),
          subscribed_posyandu_ids: data.subscribed_posyandu_ids || [],
          notifications: data.notifications || [],
          upcoming_events: data.upcoming_events || []
        });
      }
    } catch (_) {
      // ignore background feed errors
    }
  };

  useEffect(() => {
    void loadPosyanduFeed();
  }, [client, session?.user.id]);

  const handleTogglePosyandu = async (posyanduId: string, subscribe: boolean) => {
    if (!client || !session) return;
    setTogglingPosyanduId(posyanduId);
    setPosyanduMsg('');
    try {
      const { error } = await client.rpc('toggle_citizen_posyandu_membership', {
        p_posyandu_id: posyanduId,
        p_subscribe: subscribe
      });
      if (error) throw error;
      setPosyanduMsg(
        subscribe
          ? 'Berhasil mengikuti Posyandu! Anda akan menerima notifikasi jadwal & acara.'
          : 'Notifikasi Posyandu dinonaktifkan.'
      );
      await loadPosyanduFeed();
    } catch (err: any) {
      setPosyanduMsg(err.message || 'Gagal memperbarui keanggotaan Posyandu');
    } finally {
      setTogglingPosyanduId('');
    }
  };

  return (
    <div className="citizen-home">
      {/* Hero Banner with Monas background */}
      <section className="citizen-hero" aria-labelledby="citizen-greeting">
        <img className="citizen-hero-photo" src="/assets/monas-hero.png" width="1536" height="1024" fetchPriority="high" alt="Monumen Nasional dan taman kota"/>
        <div className="citizen-hero-shade"/>
        <div className="citizen-brand-row">
          <Link className="citizen-brand" to="/warga" aria-label="DaraBaru, beranda">
            <img src="/assets/symbol.png" width="160" height="120" alt="Logo DaraBaru"/>
            <span className="citizen-brand-copy">
              <strong>DaraBaru</strong>
              <small>Satu Pintu Layanan Warga</small>
            </span>
          </Link>
          <Link className="citizen-header-action" to={session ? '/warga/status' : '/masuk'} aria-label={session ? 'Lihat status layanan' : 'Masuk ke akun'}>
            <Bell size={22} strokeWidth={1.9}/>
          </Link>
        </div>
        <div className="citizen-greeting">
          <h1 id="citizen-greeting">Halo, {name || 'Warga'}!</h1>
          <p>Bersama DaraBaru, layanan warga lebih mudah di lingkungan kita.</p>
        </div>
      </section>

      <div className="citizen-content">
        {/* Role Mode Switcher (jika akun memiliki peran Kader/Admin) */}
        {session && isKader ? (
          <RoleModeSwitcher
            session={session}
            currentPortal="warga"
            isKader={isKader}
            isAdmin={isAdmin}
          />
        ) : null}

        {/* Banner Panduan Lengkapi Identitas Warga */}
        {session && !latest ? (
          <section className="citizen-onboarding-banner" aria-label="Lengkapi identitas warga">
            <div className="citizen-onboarding-header">
              <ShieldCheck size={20} className="citizen-onboarding-icon"/>
              <span className="citizen-onboarding-title">Langkah Wajib Warga</span>
            </div>
            <p className="citizen-onboarding-text">
              Lengkapi <strong>Identitas Warga</strong> dan <strong>Kartu Keluarga &amp; Rumah</strong> di bawah ini agar data Anda terverifikasi resmi oleh pengurus lingkungan.
            </p>
            <div className="citizen-onboarding-actions">
              <Link to="/warga/daftar" className="citizen-onboarding-btn primary">
                1. Isi Identitas Warga <ArrowRight size={14}/>
              </Link>
              <Link to="/warga/keluarga" className="citizen-onboarding-btn secondary">
                2. Isi Kartu Keluarga &amp; NIK <ArrowRight size={14}/>
              </Link>
            </div>
          </section>
        ) : null}

        {/* 4 Menu Cepat / Layanan Utama */}
        <nav className="citizen-actions" aria-label="Layanan cepat">
          <Link to="/warga/program" className="citizen-action-item">
            <div className="citizen-action-icon-wrap">
              <ShoppingBasket size={24}/>
            </div>
            <span>Program<br/>Bantuan</span>
          </Link>
          <Link to={session ? '/warga/keluarga' : '/masuk'} className="citizen-action-item">
            <div className="citizen-action-icon-wrap">
              <Home size={24}/>
            </div>
            <span>Rumah &amp;<br/>Keluarga</span>
          </Link>
          <Link to={session ? '/warga/qr' : '/masuk?lanjut=/warga/qr'} className="citizen-action-item">
            <div className="citizen-action-icon-wrap">
              <QrCode size={24}/>
            </div>
            <span>Pindai /<br/>Tampil QR</span>
          </Link>
          <Link to={session ? '/warga/status' : '/masuk'} className="citizen-action-item">
            <div className="citizen-action-icon-wrap">
              <ShieldCheck size={24}/>
            </div>
            <span>Status<br/>Layanan</span>
          </Link>
        </nav>

        {/* Kartu Keluarga & QR Posyandu Feature Banner */}
        <section className="citizen-section" aria-labelledby="family-card-heading">
          <div className="citizen-section-heading">
            <h2 id="family-card-heading">Kartu Keluarga &amp; Posyandu Digital</h2>
            <Link to={session ? '/warga/keluarga' : '/masuk'}>Buka Rumah <ArrowRight size={15}/></Link>
          </div>
          <Link className="citizen-family-banner" to={session ? '/warga/keluarga' : '/masuk'}>
            <div className="family-banner-badge">
              <Sparkles size={13}/> SINKRONISASI KELUARGA &amp; QR MEJA 1 OTOMATIS
            </div>
            <div className="family-banner-body">
              <div className="family-banner-text">
                <h3>Profil Rumah &amp; QR Warga Posyandu</h3>
                <p>Daftarkan Nomor KK dan anggota keluarga (balita, ibu hamil, lansia) untuk hadir di Posyandu tanpa antrean manual.</p>
                <span className="family-banner-cta">Kelola Kartu Keluarga &amp; QR <ArrowRight size={14}/></span>
              </div>
              <div className="family-banner-icon">
                <QrCode size={40} strokeWidth={1.8}/>
              </div>
            </div>
          </Link>
        </section>

        {/* Keanggotaan & Notifikasi Posyandu */}
        {posyanduFeed.units.length > 0 && (
          <section className="citizen-section" aria-labelledby="posyandu-member-heading">
            <div className="citizen-section-heading">
              <h2 id="posyandu-member-heading">Keanggotaan Posyandu</h2>
            </div>

            <div className="citizen-posyandu-card">
              {posyanduMsg && (
                <div className="citizen-posyandu-msg">
                  {posyanduMsg}
                </div>
              )}

              {posyanduFeed.units.map((u: any) => {
                const isSubscribed = posyanduFeed.subscribed_posyandu_ids.includes(u.id);
                return (
                  <div key={u.id} className={`citizen-posyandu-item ${isSubscribed ? 'active' : ''}`}>
                    <div className="citizen-posyandu-top">
                      <div>
                        {u.rw && <span className="citizen-posyandu-badge">RW {u.rw}</span>}
                        <h3 className="citizen-posyandu-name">
                          <Building2 size={16} color="#0052cc"/> {u.name}
                        </h3>
                      </div>

                      {session ? (
                        <button
                          type="button"
                          disabled={togglingPosyanduId === u.id}
                          onClick={() => void handleTogglePosyandu(u.id, !isSubscribed)}
                          className={`citizen-posyandu-btn ${isSubscribed ? 'subscribed' : ''}`}
                        >
                          {isSubscribed ? <><CheckCircle2 size={14}/> Member Aktif</> : <><Bell size={14}/> Ikuti Posyandu</>}
                        </button>
                      ) : (
                        <Link to="/masuk" className="citizen-posyandu-btn">
                          Masuk untuk Ikuti
                        </Link>
                      )}
                    </div>

                    <div className="citizen-posyandu-meta">
                      <span><MapPin size={13} color="#64748b"/> {u.address} (RW {u.rw} / {u.subdistrict})</span>
                      <span className={(u.is_open_now ?? true) ? 'open' : 'closed'}>
                        <Clock size={13}/> {(u.is_open_now ?? true) ? 'Buka Sesuai Jadwal' : 'Tutup Sementara'} • {Array.isArray(u.open_days) ? u.open_days.join(', ') : 'Selasa'} ({u.open_time || '08:00'} - {u.close_time || '11:30'} WIB)
                      </span>
                    </div>
                  </div>
                );
              })}

              {/* Notifikasi Jadwal & Acara */}
              {posyanduFeed.subscribed_posyandu_ids.length > 0 && (posyanduFeed.upcoming_events.length > 0 || posyanduFeed.notifications.length > 0) ? (
                <div className="citizen-posyandu-notifs">
                  <div className="citizen-posyandu-notif-title">
                    <Bell size={14}/>
                    <span>Jadwal &amp; Acara Posyandu</span>
                  </div>

                  {posyanduFeed.upcoming_events.map((ev: any) => (
                    <div key={ev.id} className="citizen-event-item">
                      <span className="citizen-event-date">
                        <Calendar size={12}/> {new Date(ev.event_date).toLocaleDateString('id-ID', {weekday: 'long', day: 'numeric', month: 'short', year: 'numeric'})} ({ev.start_time} - {ev.end_time} WIB)
                      </span>
                      <strong>{ev.title}</strong>
                      {ev.description ? <p>{ev.description}</p> : null}
                    </div>
                  ))}

                  {posyanduFeed.notifications.slice(0, 2).map((notif: any) => (
                    <div key={notif.id} className="citizen-notif-item">
                      <strong>{notif.title}</strong>
                      <p>{notif.body}</p>
                    </div>
                  ))}
                </div>
              ) : null}
            </div>
          </section>
        )}

        {/* Program Unggulan */}
        <section className="citizen-section" aria-labelledby="citizen-program-title">
          <div className="citizen-section-heading">
            <h2 id="citizen-program-title">Program Bantuan</h2>
            <Link to="/warga/program">Lihat Semua <ArrowRight size={15}/></Link>
          </div>
          <Link className="citizen-feature" to="/warga/program">
            <img src="/assets/program-groceries.png" width="1448" height="1024" loading="lazy" alt="Keranjang kebutuhan pokok"/>
            <div>
              <span>PROGRAM DARABARU</span>
              <h3>{program?.title ?? 'Paket Kebutuhan Pokok Keluarga'}</h3>
              <p>{program?.benefit_description ?? 'Beras 5 kg, minyak goreng 1 L, gula pasir 1 kg, dan sarden/protein.'}</p>
              <strong>Lihat rincian <ArrowRight size={14}/></strong>
            </div>
          </Link>
        </section>

        {/* Status Pengajuan Warga */}
        <section className="citizen-section citizen-status-section" aria-labelledby="citizen-status-title">
          <div className="citizen-section-heading">
            <h2 id="citizen-status-title">Status Layanan Anda</h2>
            <Link to={session ? '/warga/status' : '/masuk'}>Lihat Detail <ArrowRight size={15}/></Link>
          </div>
          <Link className="citizen-status-card" to={session ? next : '/masuk'}>
            <span className="citizen-status-icon">
              {latest ? <ClipboardList size={24}/> : <HeartHandshake size={24}/>}
            </span>
            <span className="citizen-status-copy">
              <strong>{latest ? latest.full_name : session ? 'Belum ada pengajuan aktif' : 'Masuk untuk melihat status'}</strong>
              <small>{latest ? statusText[latest.status] : session ? 'Mulai pendaftaran warga' : 'Pantau pendaftaran dan verifikasi Anda'}</small>
            </span>
            {latest ? (
              <span className={`citizen-status-badge ${latest.status}`}>{statusText[latest.status]}</span>
            ) : (
              <ArrowRight size={18} className="citizen-status-arrow"/>
            )}
          </Link>
        </section>

        {!hasNotice ? (
          <p className="citizen-notice">Pendaftaran warga dibuka setelah pemberitahuan privasi tersedia.</p>
        ) : null}
      </div>
    </div>
  );
}
