import React, { useState } from 'react';
import type { Session } from '@supabase/supabase-js';
import {
  ShieldCheck,
  Lock,
  Mail,
  Eye,
  EyeOff,
  Target,
  ArrowRight,
  AlertCircle,
  MapPin,
  Radio,
} from 'lucide-react';
import { client } from '../supabaseClient';
import logoPkb from '../assets/logo-pkb.png';

interface GreenAuthGateProps {
  session?: Session | null;
  authReady?: boolean;
  children: React.ReactNode;
}

function mapAuthErrorMessage(err: unknown): string {
  const msg = err instanceof Error ? err.message.toLowerCase() : String(err).toLowerCase();
  if (msg.includes('invalid login credentials') || msg.includes('invalid_credentials')) {
    return 'Email atau kata sandi tidak sesuai. Silakan periksa kembali.';
  }
  if (msg.includes('email not confirmed')) {
    return 'Email akun ini belum dikonfirmasi. Silakan periksa kotak masuk Anda.';
  }
  if (msg.includes('too many requests') || msg.includes('rate limit')) {
    return 'Terlalu banyak percobaan masuk. Tunggu beberapa saat lalu coba lagi.';
  }
  if (msg.includes('network') || msg.includes('fetch')) {
    return 'Koneksi ke server autentikasi terganggu. Periksa jaringan internet Anda.';
  }
  return 'Tidak dapat memverifikasi sesi masuk. Silakan coba beberapa saat lagi.';
}

export const GreenAuthGate: React.FC<GreenAuthGateProps> = ({
  session,
  authReady = true,
  children,
}) => {
  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  const [showPassword, setShowPassword] = useState(false);
  const [submitting, setSubmitting] = useState(false);
  const [errorMsg, setErrorMsg] = useState<string | null>(null);

  const isLocalhost =
    typeof window !== 'undefined' && /^(localhost|127\.0\.0\.1)$/i.test(window.location.hostname);
  const forceAuth =
    typeof window !== 'undefined' &&
    new URLSearchParams(window.location.search).get('force_auth') === '1';

  // Local dev bypass unless explicit preview flag ?force_auth=1 is present
  if (isLocalhost && !forceAuth) {
    return <>{children}</>;
  }

  // When authenticated with a real Supabase session, render the dashboard
  if (session) {
    return <>{children}</>;
  }

  // While initial auth state is still resolving on production
  if (!authReady && !forceAuth) {
    return (
      <div
        style={{
          minHeight: '100vh',
          display: 'flex',
          alignItems: 'center',
          justifyContent: 'center',
          background: 'linear-gradient(155deg, #F3F6F4 0%, #E8F5EE 100%)',
          fontFamily: "'Plus Jakarta Sans', system-ui, -apple-system, sans-serif",
          padding: '1.5rem',
        }}
      >
        <div
          style={{
            background: '#FFFFFF',
            border: '1px solid rgba(10, 92, 54, 0.12)',
            borderRadius: '20px',
            padding: '2rem 2.5rem',
            boxShadow: '0 16px 40px -8px rgba(14, 48, 28, 0.1)',
            display: 'flex',
            flexDirection: 'column',
            alignItems: 'center',
            gap: '0.85rem',
            textAlign: 'center',
          }}
        >
          <div
            style={{
              width: '44px',
              height: '44px',
              borderRadius: '12px',
              background: '#0A5C36',
              color: '#FFFFFF',
              display: 'flex',
              alignItems: 'center',
              justifyContent: 'center',
            }}
          >
            <Target size={22} />
          </div>
          <div style={{ fontSize: '0.95rem', fontWeight: 700, color: '#0F172A' }}>
            Memverifikasi sesi komando...
          </div>
          <div style={{ fontSize: '0.78rem', color: '#64748B' }}>
            Menghubungkan ke gerbang autentikasi Green OS
          </div>
        </div>
      </div>
    );
  }

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setErrorMsg(null);

    if (!client) {
      setErrorMsg('Konfigurasi autentikasi belum tersedia.');
      return;
    }

    if (!email.trim() || !password) {
      setErrorMsg('Masukkan email komando dan kata sandi terlebih dahulu.');
      return;
    }

    setSubmitting(true);
    try {
      const { error } = await client.auth.signInWithPassword({
        email: email.trim(),
        password,
      });
      if (error) {
        setErrorMsg(mapAuthErrorMessage(error));
      }
    } catch (err) {
      setErrorMsg(mapAuthErrorMessage(err));
    } finally {
      setSubmitting(false);
    }
  };

  return (
    <div
      style={{
        minHeight: '100vh',
        display: 'flex',
        alignItems: 'center',
        justifyContent: 'center',
        background:
          'radial-gradient(circle at 80% 10%, rgba(16, 185, 129, 0.14), transparent 45%), radial-gradient(circle at 12% 85%, rgba(200, 155, 60, 0.1), transparent 45%), linear-gradient(155deg, #F3F6F4 0%, #E8F5EE 100%)',
        fontFamily: "'Plus Jakarta Sans', system-ui, -apple-system, sans-serif",
        padding: '1.25rem',
        boxSizing: 'border-box',
      }}
    >
      <div className="green-auth-split-shell">
        {/* LEFT PANEL: Sovereign Emerald Editorial Showcase */}
        <aside className="green-auth-editorial-panel">
          {/* Topographic Contour Watermark SVG */}
          <svg
            aria-hidden="true"
            viewBox="0 0 400 400"
            style={{
              position: 'absolute',
              inset: 0,
              width: '100%',
              height: '100%',
              opacity: 0.16,
              pointerEvents: 'none',
            }}
          >
            <circle cx="330" cy="70" r="110" fill="none" stroke="#F2C96B" strokeWidth="1" />
            <circle cx="330" cy="70" r="165" fill="none" stroke="#A7F3D0" strokeWidth="0.9" strokeDasharray="6 5" />
            <circle cx="330" cy="70" r="225" fill="none" stroke="#A7F3D0" strokeWidth="0.7" />
            <circle cx="70" cy="340" r="130" fill="none" stroke="#F2C96B" strokeWidth="0.8" />
          </svg>

          <div style={{ position: 'relative', zIndex: 2, display: 'flex', flexDirection: 'column', gap: '1.35rem' }}>
            {/* Top Emblem Row */}
            <div style={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between', gap: '0.75rem', flexWrap: 'wrap' }}>
              <div style={{ display: 'inline-flex', alignItems: 'center', gap: '0.6rem', background: 'rgba(255,255,255,0.1)', border: '1px solid rgba(255,255,255,0.2)', borderRadius: '9999px', padding: '0.32rem 0.75rem 0.32rem 0.4rem', backdropFilter: 'blur(8px)' }}>
                <div style={{ background: '#FFFFFF', borderRadius: '9999px', padding: '2px 5px', display: 'flex', alignItems: 'center' }}>
                  <img src={logoPkb} alt="PKB" style={{ height: '20px', width: 'auto', display: 'block' }} />
                </div>
                <span style={{ fontSize: '0.74rem', fontWeight: 700, color: '#F2C96B' }}>
                  Dapil Banten III · Komando 2029
                </span>
              </div>
            </div>

            <div>
              <h2
                className="green-display-font"
                style={{
                  margin: 0,
                  fontSize: '1.85rem',
                  fontWeight: 800,
                  lineHeight: 1.15,
                  color: '#FFFFFF',
                }}
              >
                Pusat Intelijen &amp; Kendali Pemenangan
              </h2>
              <p style={{ margin: '0.75rem 0 0', fontSize: '0.84rem', color: 'rgba(220, 252, 231, 0.85)', lineHeight: 1.55 }}>
                Sistem operasi terpadu Moh. Rano Alfath, S.H. (Komisi III DPR RI) meliputi Kabupaten Tangerang, Kota Tangerang, dan Kota Tangerang Selatan.
              </p>
            </div>
          </div>

          {/* Proof Cards */}
          <div style={{ position: 'relative', zIndex: 2, display: 'flex', flexDirection: 'column', gap: '0.6rem' }}>
            {[
              { icon: <MapPin size={15} color="#F2C96B" />, title: '18.240 TPS Terpetakan', sub: 'Prioritas berbasis DPT, afinitas kultural & Warung Mitra' },
              { icon: <ShieldCheck size={15} color="#F2C96B" />, title: 'Enkripsi SHA-256 · Patuh UU PDP', sub: 'Perlindungan ketat data KK & integritas dokumen C1-Plano' },
              { icon: <Radio size={15} color="#F2C96B" />, title: 'Sinkronisasi PostgreSQL & Realtime Live', sub: 'Pantauan langsung pergerakan korlap, kupon & saksi TPS' },
            ].map((item) => (
              <div
                key={item.title}
                style={{
                  background: 'rgba(255, 255, 255, 0.08)',
                  border: '1px solid rgba(255, 255, 255, 0.14)',
                  borderRadius: '14px',
                  padding: '0.68rem 0.9rem',
                  display: 'flex',
                  alignItems: 'flex-start',
                  gap: '0.65rem',
                  backdropFilter: 'blur(6px)',
                }}
              >
                <div style={{ marginTop: '2px', flexShrink: 0 }}>{item.icon}</div>
                <div>
                  <div style={{ fontSize: '0.8rem', fontWeight: 700, color: '#FFFFFF' }}>{item.title}</div>
                  <div style={{ fontSize: '0.71rem', color: 'rgba(209, 250, 229, 0.8)', lineHeight: 1.4 }}>{item.sub}</div>
                </div>
              </div>
            ))}
          </div>
        </aside>

        {/* RIGHT PANEL: Single-Border Form */}
        <div className="green-auth-form-panel">
          <div style={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between', gap: '0.75rem' }}>
            <div style={{ display: 'flex', alignItems: 'center', gap: '0.65rem' }}>
              <div
                style={{
                  width: '36px',
                  height: '36px',
                  borderRadius: '10px',
                  background: 'linear-gradient(135deg, #0A5C36 0%, #073D24 100%)',
                  color: '#FFFFFF',
                  display: 'flex',
                  alignItems: 'center',
                  justifyContent: 'center',
                  boxShadow: '0 4px 12px rgba(10, 92, 54, 0.25)',
                }}
              >
                <Target size={18} />
              </div>
              <div>
                <div style={{ fontSize: '0.95rem', fontWeight: 800, color: '#0F172A', lineHeight: 1.2 }}>
                  Green OS · Ruang Komando
                </div>
                <div style={{ fontSize: '0.72rem', color: '#056835', fontWeight: 600 }}>
                  Portal Tim Inti &amp; Korlap
                </div>
              </div>
            </div>

            <span
              style={{
                display: 'inline-flex',
                alignItems: 'center',
                gap: '4px',
                background: '#E8F5EE',
                color: '#0A5C36',
                borderRadius: '9999px',
                padding: '0.28rem 0.65rem',
                fontSize: '0.7rem',
                fontWeight: 700,
                flexShrink: 0,
              }}
            >
              <ShieldCheck size={13} />
              <span>Terenkripsi</span>
            </span>
          </div>

          <div style={{ borderTop: '1px solid rgba(14, 48, 28, 0.07)', paddingTop: '1rem' }}>
            <h1 className="green-display-font" style={{ margin: 0, fontSize: '1.5rem', fontWeight: 800, color: '#0F172A' }}>
              Masuk Pusat Komando
            </h1>
            <p style={{ margin: '0.3rem 0 0', fontSize: '0.82rem', color: '#64748B', lineHeight: 1.45 }}>
              Gunakan kredensial resmi untuk mengakses data real-time Dapil Banten III.
            </p>
          </div>

          {errorMsg && (
            <div
              role="alert"
              style={{
                display: 'flex',
                alignItems: 'flex-start',
                gap: '0.55rem',
                background: '#FEF2F2',
                border: '1px solid rgba(220, 38, 38, 0.22)',
                color: '#991B1B',
                borderRadius: '12px',
                padding: '0.75rem 0.9rem',
                fontSize: '0.8rem',
                lineHeight: 1.45,
              }}
            >
              <AlertCircle size={16} style={{ flexShrink: 0, marginTop: '1px' }} />
              <span>{errorMsg}</span>
            </div>
          )}

          <form onSubmit={handleSubmit} style={{ display: 'flex', flexDirection: 'column', gap: '1rem' }}>
            <div style={{ display: 'flex', flexDirection: 'column', gap: '0.4rem' }}>
              <label
                htmlFor="green-auth-email"
                style={{ fontSize: '0.78rem', fontWeight: 700, color: '#334155' }}
              >
                Email Komando
              </label>
              <div
                className="green-auth-field"
                style={{
                  display: 'flex',
                  alignItems: 'center',
                  border: '1px solid #CBD5E1',
                  borderRadius: '12px',
                  background: '#F8FAF9',
                  paddingLeft: '0.9rem',
                  paddingRight: '0.35rem',
                }}
              >
                <Mail size={16} color="#64748B" style={{ flexShrink: 0 }} />
                <input
                  id="green-auth-email"
                  type="email"
                  required
                  autoComplete="email"
                  placeholder="nama@darabaru.online"
                  value={email}
                  onChange={(e) => setEmail(e.target.value)}
                  disabled={submitting}
                  style={{
                    flex: 1,
                    minWidth: 0,
                    border: 'none',
                    fontSize: '0.875rem',
                    color: '#0F172A',
                    background: 'transparent',
                    outline: 'none',
                    boxShadow: 'none',
                    margin: 0,
                  }}
                />
              </div>
            </div>

            <div style={{ display: 'flex', flexDirection: 'column', gap: '0.4rem' }}>
              <label
                htmlFor="green-auth-password"
                style={{ fontSize: '0.78rem', fontWeight: 700, color: '#334155' }}
              >
                Kata Sandi
              </label>
              <div
                className="green-auth-field"
                style={{
                  display: 'flex',
                  alignItems: 'center',
                  border: '1px solid #CBD5E1',
                  borderRadius: '12px',
                  background: '#F8FAF9',
                  paddingLeft: '0.9rem',
                  paddingRight: '0.55rem',
                }}
              >
                <Lock size={16} color="#64748B" style={{ flexShrink: 0 }} />
                <input
                  id="green-auth-password"
                  type={showPassword ? 'text' : 'password'}
                  required
                  autoComplete="current-password"
                  placeholder="Masukkan kata sandi komando"
                  value={password}
                  onChange={(e) => setPassword(e.target.value)}
                  disabled={submitting}
                  style={{
                    flex: 1,
                    minWidth: 0,
                    border: 'none',
                    fontSize: '0.875rem',
                    color: '#0F172A',
                    background: 'transparent',
                    outline: 'none',
                    boxShadow: 'none',
                    margin: 0,
                  }}
                />
                <button
                  type="button"
                  aria-label={showPassword ? 'Sembunyikan kata sandi' : 'Lihat kata sandi'}
                  onClick={() => setShowPassword((v) => !v)}
                  style={{
                    border: 'none',
                    background: 'transparent',
                    color: '#64748B',
                    cursor: 'pointer',
                    padding: '0.35rem',
                    display: 'flex',
                    alignItems: 'center',
                    justifyContent: 'center',
                    flexShrink: 0,
                  }}
                >
                  {showPassword ? <EyeOff size={16} /> : <Eye size={16} />}
                </button>
              </div>
            </div>

            <button
              type="submit"
              disabled={submitting}
              style={{
                marginTop: '0.35rem',
                display: 'flex',
                alignItems: 'center',
                justifyContent: 'center',
                gap: '0.55rem',
                width: '100%',
                padding: '0.78rem 1.25rem',
                background: submitting
                  ? '#64748B'
                  : 'linear-gradient(135deg, #073D24 0%, #0A5C36 100%)',
                color: '#FFFFFF',
                border: '1px solid #0A5C36',
                borderRadius: '12px',
                fontSize: '0.88rem',
                fontWeight: 700,
                cursor: submitting ? 'not-allowed' : 'pointer',
                boxShadow: '0 6px 16px rgba(10, 92, 54, 0.22)',
                transition: 'all 0.15s ease',
              }}
            >
              <span>{submitting ? 'Memverifikasi Akses...' : 'Masuk ke Ruang Komando'}</span>
              {!submitting && <ArrowRight size={16} />}
            </button>
          </form>

          <div
            style={{
              borderTop: '1px solid rgba(14, 48, 28, 0.07)',
              paddingTop: '0.85rem',
              display: 'flex',
              justifyContent: 'space-between',
              alignItems: 'center',
              gap: '0.5rem',
              flexWrap: 'wrap',
              fontSize: '0.725rem',
              color: '#64748B',
            }}
          >
            <span>Autentikasi Supabase · Protokol UU PDP</span>
            <span>Pusat Kendali Dapil Banten III</span>
          </div>
        </div>
      </div>
    </div>
  );
};
