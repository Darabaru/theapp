import {useState, useEffect} from 'react';
import {
  ArrowRight, Bell, Building2, Calendar, CheckCircle2, ChevronRight, ClipboardList, Clock, 
  Gift, HeartHandshake, Home, MapPin, QrCode, ShieldCheck, ShoppingBasket, Sparkles, Ticket, Users
} from 'lucide-react';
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

// Mock Tangerang Banner Ads
const TANGERANG_BANNER_SLIDES = [
  {
    id: 'slide-1',
    badge: 'KOTA TANGERANG • LAYANAN WARGA',
    title: 'Cek Gizi Balita & Jadwal Posyandu Tangerang',
    description: 'Pemeriksaan rutin setiap bulan di posyandu terdekat di lingkungan Anda.',
    image: '/assets/community-clean.png',
    link: '/warga/status',
  },
  {
    id: 'slide-2',
    badge: 'PROGRAM KELURAHAN • TANGERANG BERSIH',
    title: 'Gotong Royong Lingkungan Bebas Jentik & Sampah',
    description: 'Mari jaga kebersihan selokan dan lingkungan demi kesehatan keluarga kita.',
    image: '/assets/delivery-clean.png',
    link: '/warga/status',
  },
  {
    id: 'slide-3',
    badge: 'SOLIDARITAS WARGA • DARABARU',
    title: 'Satu Pintu Bantuan & Kepedulian Bersama',
    description: 'Menghubungkan warga, kader posyandu, dan sponsor peduli Tangerang.',
    image: '/assets/sembako-banner.png',
    link: '/warga/program',
  },
];

// Mock Program Donatur
const DUMMY_DONOR_PROGRAMS = [
  {
    id: 'donor-1',
    sponsorName: 'H. Andi Pratama, S.E.',
    sponsorRole: 'Caleg DPR-RI Dapil Tangerang Raya',
    title: 'Paket Sembako Berkah Merah Putih',
    items: 'Beras Premium 5kg, Minyak Goreng 2L, Gula 1kg, Teh Celup',
    remainingQuota: 320,
    totalQuota: 500,
    quizSeconds: 30,
    expiryDays: 21,
    image: '/assets/program-groceries.png',
  },
  {
    id: 'donor-2',
    sponsorName: 'CSR PT Tangerang Sejahtera Abadi',
    sponsorRole: 'Sponsor Korporat & Peduli Gizi',
    title: 'Nutrisi Sehat Balita & Ibu Hamil KEK',
    items: 'Susu Formula Pertumbuhan, Biskuit Balita, Telur Ayam 1kg, Multivitamin',
    remainingQuota: 145,
    totalQuota: 300,
    quizSeconds: 30,
    expiryDays: 21,
    image: '/assets/community-clean.png',
  },
];

export function CitizenHome({session,client,programs,registrations,hasNotice,isKader=false,isAdmin=false}:Props){
  const program=programs.find(item=>item.status==='published' && (item.target_audience ?? 'warga') === 'warga');
  const latest=registrations[0];
  const remaining=program?Math.max(0,program.total_quota-program.reserved_quota-program.fulfilled_quota):0;
  const name=typeof session?.user.user_metadata?.display_name==='string'
    ? session.user.user_metadata.display_name.trim().split(/\s+/)[0] : '';
  const next=latest?.status==='needs_correction'?`/warga/daftar?case=${latest.id}`:'/warga/status';

  // Banner Carousel State
  const [activeSlide, setActiveSlide] = useState(0);

  useEffect(() => {
    const timer = setInterval(() => {
      setActiveSlide((prev) => (prev + 1) % TANGERANG_BANNER_SLIDES.length);
    }, 5000);
    return () => clearInterval(timer);
  }, []);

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
      {/* 1. Hero Banner Iklan Geser (Tangerang Themed Carousel) */}
      <section className="citizen-hero-slider" aria-label="Informasi dan iklan layanan warga">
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

        {/* Carousel Slide Track */}
        <div className="citizen-carousel-viewport">
          {TANGERANG_BANNER_SLIDES.map((slide, idx) => (
            <div 
              key={slide.id} 
              className={`citizen-slide-item ${activeSlide === idx ? 'active' : ''}`}
              style={{
                backgroundImage: `linear-gradient(90deg, rgba(8, 57, 135, 0.94) 0%, rgba(7, 80, 174, 0.82) 55%, rgba(6, 79, 165, 0.5) 100%), url(${slide.image})`
              }}
            >
              <div className="citizen-slide-content">
                <span className="citizen-slide-badge">{slide.badge}</span>
                <h2>{slide.title}</h2>
                <p>{slide.description}</p>
                <Link to={slide.link} className="citizen-slide-cta">
                  Lihat Selengkapnya <ChevronRight size={14}/>
                </Link>
              </div>
            </div>
          ))}
        </div>

        {/* Carousel Indicator Dots */}
        <div className="citizen-slider-dots">
          {TANGERANG_BANNER_SLIDES.map((_, idx) => (
            <button
              key={idx}
              type="button"
              className={`citizen-slider-dot ${activeSlide === idx ? 'active' : ''}`}
              onClick={() => setActiveSlide(idx)}
              aria-label={`Buka slide ${idx + 1}`}
            />
          ))}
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
            <div className="citizen-onboarding-actions">
              <Link to="/warga/daftar" className="citizen-onboarding-btn primary">
                <ShieldCheck size={16}/> 1. Isi Identitas Warga <ArrowRight size={14}/>
              </Link>
              <Link to="/warga/keluarga" className="citizen-onboarding-btn secondary">
                <Home size={16}/> 2. Isi Kartu Keluarga &amp; NIK <ArrowRight size={14}/>
              </Link>
            </div>
          </section>
        ) : null}

        {/* 2. Menu Layanan Cepat (1 Baris Slide Horizontal) */}
        <section className="citizen-actions-scroll-wrapper" aria-label="Layanan cepat">
          <div className="citizen-actions-scroll">
            <Link to="/warga/program" className="citizen-action-slide-btn">
              <div className="citizen-action-icon-wrap">
                <ShoppingBasket size={22}/>
              </div>
              <span>Program Bantuan</span>
            </Link>
            <Link to={session ? '/warga/keluarga' : '/masuk'} className="citizen-action-slide-btn">
              <div className="citizen-action-icon-wrap">
                <Home size={22}/>
              </div>
              <span>Rumah &amp; KK</span>
            </Link>
            <Link to={session ? '/warga/qr' : '/masuk?lanjut=/warga/qr'} className="citizen-action-slide-btn">
              <div className="citizen-action-icon-wrap qr-highlight">
                <QrCode size={22}/>
              </div>
              <span>Pindai / QR</span>
            </Link>
            <Link to={session ? '/warga/status' : '/masuk'} className="citizen-action-slide-btn">
              <div className="citizen-action-icon-wrap">
                <ShieldCheck size={22}/>
              </div>
              <span>Status Layanan</span>
            </Link>
            <Link to="/warga/donasi" className="citizen-action-slide-btn">
              <div className="citizen-action-icon-wrap donor-highlight">
                <HeartHandshake size={22}/>
              </div>
              <span>Bantuan Donatur</span>
            </Link>
            <Link to={session ? '/warga/status' : '/masuk'} className="citizen-action-slide-btn">
              <div className="citizen-action-icon-wrap">
                <Building2 size={22}/>
              </div>
              <span>Cek Posyandu</span>
            </Link>
          </div>
        </section>

        {/* 3. Kartu Aksi "Voucher Anda" (Urgent Action Card - Posisi Emas di Atas) */}
        <section className="citizen-section" aria-label="Voucher Aktif Anda">
          <Link className="citizen-active-voucher-card" to={session ? '/warga/qr' : '/masuk'}>
            <div className="voucher-card-left">
              <div className="voucher-ticket-badge">
                <Ticket size={14}/>
                <span>1 VOUCHER SIAP AMBIL</span>
              </div>
              <h3>Paket Sembako Sejahtera Warga</h3>
              <p>Beras 5kg, Minyak 2L, Gula 1kg • Berlaku di Posyandu RW 04</p>
              <div className="voucher-card-expiry">
                <Clock size={12}/> Sisa masa berlaku: <strong>18 Hari Lagi</strong>
              </div>
            </div>
            <div className="voucher-card-right">
              <span className="voucher-cta-pill">
                Buka QR <ArrowRight size={13}/>
              </span>
            </div>
          </Link>
        </section>

        {/* 4. Seksi Program Donatur & Sponsor (Interaktif dengan Kuis & Kuota) */}
        <section className="citizen-section" aria-labelledby="donor-section-heading">
          <div className="citizen-section-heading">
            <div>
              <h2 id="donor-section-heading">Bantuan Donatur &amp; Sponsor</h2>
              <small className="citizen-section-sub">Pelajari visi program, ikuti kuis 30 detik, dan klaim kuota</small>
            </div>
            <Link to="/warga/donasi">Lihat Semua <ArrowRight size={15}/></Link>
          </div>

          <div className="citizen-donor-cards-grid">
            {DUMMY_DONOR_PROGRAMS.map((dp) => (
              <div key={dp.id} className="citizen-donor-card">
                <div className="donor-card-header">
                  <div className="donor-sponsor-info">
                    <span className="donor-badge">{dp.sponsorRole}</span>
                    <strong className="donor-name">{dp.sponsorName}</strong>
                  </div>
                  <span className="donor-quiz-tag">
                    <Sparkles size={12}/> Kuis {dp.quizSeconds}s
                  </span>
                </div>
                
                <div className="donor-card-body">
                  <h4>{dp.title}</h4>
                  <p>{dp.items}</p>
                </div>

                <div className="donor-card-footer">
                  <div className="donor-quota-pill">
                    Tersisa <strong>{dp.remainingQuota}</strong> / {dp.totalQuota} kuota
                  </div>
                  <Link to="/warga/donasi" className="donor-claim-btn">
                    Ikuti Program <ArrowRight size={13}/>
                  </Link>
                </div>
              </div>
            ))}
          </div>
        </section>

        {/* 5. Seksi Program Resmi Pemerintah / Pemda (Simpel & Elegan) */}
        <section className="citizen-section" aria-labelledby="gov-program-title">
          <div className="citizen-section-heading">
            <div>
              <h2 id="gov-program-title">Layanan &amp; Program Pemda</h2>
              <small className="citizen-section-sub">Program ketahanan pangan &amp; SPM resmi pemerintah daerah</small>
            </div>
            <Link to="/warga/program">Lihat Semua <ArrowRight size={15}/></Link>
          </div>
          
          <Link className="citizen-gov-feature" to="/warga/program">
            <img src="/assets/program-groceries.png" width="1448" height="1024" loading="lazy" alt="Bantuan pangan Pemda"/>
            <div className="gov-feature-content">
              <span className="gov-feature-badge">PROGRAM RESMI PEMDA</span>
              <h3>{program?.title ?? 'Bantuan Pangan Pokok Keluarga (SPM)'}</h3>
              <p>{program?.benefit_description ?? 'Beras fortifikasi 5 kg, telur ayam, dan minyak goreng bersubsidi.'}</p>
              <strong className="gov-feature-cta">Rincian Persyaratan <ArrowRight size={14}/></strong>
            </div>
          </Link>
        </section>

        {/* Keanggotaan & Notifikasi Posyandu (Jika Ada) */}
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
                        <Clock size={13}/> {[u.is_open_now ? 'Buka' : 'Tutup', Array.isArray(u.open_days) ? u.open_days.join(', ') : u.open_days, u.open_time && u.close_time ? `${u.open_time} – ${u.close_time} WIB` : 'Jam belum diisi'].filter(Boolean).join(' • ')}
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
