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
} from 'lucide-react';
import { client } from '../supabaseClient';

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
          'radial-gradient(circle at top right, rgba(16, 185, 129, 0.14), transparent 45%), linear-gradient(155deg, #F3F6F4 0%, #E8F5EE 100%)',
        fontFamily: "'Plus Jakarta Sans', system-ui, -apple-system, sans-serif",
        padding: '1.25rem',
        boxSizing: 'border-box',
      }}
    >
      <div
        style={{
          width: '100%',
          maxWidth: '440px',
          background: '#FFFFFF',
          border: '1px solid rgba(10, 92, 54, 0.12)',
          borderRadius: '24px',
          padding: '2rem',
          boxShadow: '0 22px 48px -12px rgba(14, 48, 28, 0.14)',
          display: 'flex',
          flexDirection: 'column',
          gap: '1.35rem',
        }}
      >
        {/* Top Brand Row */}
        <div style={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between', gap: '0.75rem' }}>
          <div style={{ display: 'flex', alignItems: 'center', gap: '0.65rem' }}>
            <div
              style={{
                width: '38px',
                height: '38px',
                borderRadius: '11px',
                background: 'linear-gradient(135deg, #0A5C36 0%, #073D24 100%)',
                color: '#FFFFFF',
                display: 'flex',
                alignItems: 'center',
                justifyContent: 'center',
                boxShadow: '0 4px 12px rgba(10, 92, 54, 0.25)',
              }}
            >
              <Target size={19} />
            </div>
            <div>
              <div style={{ fontSize: '0.95rem', fontWeight: 800, color: '#0F172A', lineHeight: 1.2 }}>
                Green OS · Ruang Komando
              </div>
              <div style={{ fontSize: '0.72rem', color: '#056835', fontWeight: 600 }}>
                Intelijen &amp; Kendali Lapangan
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

        {/* Heading & Subtitle */}
        <div style={{ borderTop: '1px solid rgba(14, 48, 28, 0.07)', paddingTop: '1.1rem' }}>
          <h1 style={{ margin: 0, fontSize: '1.4rem', fontWeight: 800, color: '#0F172A', letterSpacing: '-0.02em' }}>
            Masuk Pusat Komando
          </h1>
          <p style={{ margin: '0.35rem 0 0', fontSize: '0.825rem', color: '#64748B', lineHeight: 1.5 }}>
            Akses Terbatas Tim Inti Dapil Banten III · Moh. Rano Alfath, S.H.
          </p>
        </div>

        {/* Error Alert */}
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

        {/* Auth Form */}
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

        {/* Footer note */}
        <div
          style={{
            borderTop: '1px solid rgba(14, 48, 28, 0.07)',
            paddingTop: '0.9rem',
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
          <span>greenos.darabaru.online</span>
        </div>
      </div>
    </div>
  );
};
