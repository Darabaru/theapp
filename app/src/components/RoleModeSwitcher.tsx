import React from 'react';
import type { Session } from '@supabase/supabase-js';
import { Home, Stethoscope, ArrowLeftRight, Gift } from 'lucide-react';

type Mode = 'warga' | 'kader' | 'staff' | 'donatur';

export interface RoleModeSwitcherProps {
  session: Session | null;
  currentPortal: Mode | 'hub';
  isKader: boolean;
  isAdmin?: boolean;
  compact?: boolean;
  iconOnly?: boolean;
}

export function buildCrossPortalUrl(
  targetMode: Mode,
  _session: Session | null
): string {
  if (typeof window === 'undefined') return '/';
  const host = window.location.hostname.toLowerCase();
  const isDarabaruOnline = host.endsWith('darabaru.online');

  const targetPath = '/masuk?ganti=1';

  if (!isDarabaruOnline) {
    try {
      sessionStorage.setItem('darabaru_portal_override', targetMode);
    } catch (_) {}
    return targetPath;
  }

  const targetHost =
    targetMode === 'warga'
      ? 'https://warga.darabaru.online'
      : targetMode === 'kader'
      ? 'https://kader.darabaru.online'
      : targetMode === 'donatur'
      ? 'https://donatur.darabaru.online'
      : 'https://staff.darabaru.online';

  return `${targetHost}${targetPath}`;
}

export function RoleModeSwitcher({
  session,
  currentPortal,
  isKader,
  compact = false,
  iconOnly = false
}: RoleModeSwitcherProps) {
  if (!session || (!compact && !iconOnly)) return null;

  const activeMode =
    currentPortal === 'kader'
      ? 'kader'
      : currentPortal === 'staff'
      ? 'staff'
      : currentPortal === 'donatur'
      ? 'donatur'
      : 'warga';

  const handleSwitch = (target: Mode) => {
    if (target === activeMode) return;
    const url = buildCrossPortalUrl(target, session);
    window.location.href = url;
  };

  if (iconOnly) {
    if (!isKader) {
      const target = activeMode === 'donatur' ? 'warga' : 'donatur';
      const title = target === 'warga' ? 'Beralih ke Portal Warga' : 'Beralih ke Portal Donatur';
      return <button type="button" className="topbar-icon-btn topbar-role-switch-btn" title={title} aria-label={title} onClick={() => handleSwitch(target)}>{target === 'warga' ? <Home size={19}/> : <Gift size={19}/>}</button>;
    }
    const isCurrentlyKader = activeMode === 'kader';
    const targetMode = isCurrentlyKader ? 'warga' : 'kader';
    const title = isCurrentlyKader ? 'Beralih ke Portal Warga' : 'Beralih ke Portal Kader';

    return (
      <button
        type="button"
        className="topbar-icon-btn topbar-role-switch-btn"
        title={title}
        aria-label={title}
        onClick={() => handleSwitch(targetMode)}
      >
        {isCurrentlyKader ? (
          <Home size={19} strokeWidth={2.2} />
        ) : (
          <Stethoscope size={19} strokeWidth={2.2} />
        )}
      </button>
    );
  }

  if (compact) {
    return (
      <div
        role="group"
        aria-label="Beralih antara Akun Warga dan Akun Kader"
        style={{
          display: 'inline-flex',
          alignItems: 'center',
          background: 'rgba(15, 23, 42, 0.25)',
          backdropFilter: 'blur(8px)',
          padding: '3px',
          borderRadius: '999px',
          border: '1px solid rgba(255, 255, 255, 0.28)',
          gap: '3px'
        }}
      >
        <button
          type="button"
          onClick={() => handleSwitch('warga')}
          style={{
            display: 'inline-flex',
            alignItems: 'center',
            gap: '5px',
            padding: '5px 11px',
            borderRadius: '999px',
            border: 'none',
            fontSize: '0.74rem',
            fontWeight: 700,
            cursor: 'pointer',
            background: activeMode === 'warga' ? '#ffffff' : 'transparent',
            color: activeMode === 'warga' ? '#0052cc' : '#ffffff',
            boxShadow:
              activeMode === 'warga'
                ? '0 2px 6px rgba(0, 0, 0, 0.15)'
                : 'none',
            transition: 'all 0.15s ease'
          }}
          title="Buka tampilan Akun Warga (KK, QR Posyandu, Program)"
        >
          <Home size={13} />
          <span>Warga</span>
        </button>

        <button type="button" onClick={() => handleSwitch('donatur')} style={{padding:'5px 11px',border:0,borderRadius:999,cursor:'pointer',background:activeMode==='donatur'?'#fff':'transparent',color:activeMode==='donatur'?'#0052cc':'#fff',fontWeight:700}} title="Buka Portal Donatur"><Gift size={13}/> Donatur</button>

        <button
          type="button"
          onClick={() => handleSwitch('kader')}
          style={{
            display: 'inline-flex',
            alignItems: 'center',
            gap: '5px',
            padding: '5px 11px',
            borderRadius: '999px',
            border: 'none',
            fontSize: '0.74rem',
            fontWeight: 700,
            cursor: 'pointer',
            background: activeMode === 'kader' ? '#22c55e' : 'transparent',
            color: '#ffffff',
            boxShadow:
              activeMode === 'kader'
                ? '0 2px 6px rgba(34, 197, 94, 0.35)'
                : 'none',
            transition: 'all 0.15s ease'
          }}
          title="Buka tampilan Tugas Kader & Posyandu"
        >
          <Stethoscope size={13} />
          <span>Kader</span>
        </button>

        
      </div>
    );
  }

  return (
    <div
      style={{
        background: 'linear-gradient(135deg, #0f172a 0%, #1e3a8a 100%)',
        borderRadius: '18px',
        padding: '0.9rem 1.1rem',
        color: '#ffffff',
        boxShadow: '0 8px 22px rgba(15, 23, 42, 0.14)',
        border: '1px solid rgba(147, 197, 253, 0.25)',
        marginBottom: '1rem'
      }}
    >
      <div
        style={{
          display: 'flex',
          justifyContent: 'space-between',
          alignItems: 'center',
          flexWrap: 'wrap',
          gap: '0.75rem'
        }}
      >
        <div style={{ display: 'flex', alignItems: 'center', gap: '10px' }}>
          <div
            style={{
              width: '36px',
              height: '36px',
              borderRadius: '10px',
              background: 'rgba(255, 255, 255, 0.15)',
              display: 'flex',
              alignItems: 'center',
              justifyContent: 'center',
              color: '#93c5fd',
              flexShrink: 0
            }}
          >
            <ArrowLeftRight size={18} />
          </div>
          <div>
            <div
              style={{
                fontSize: '0.7rem',
                fontWeight: 700,
                textTransform: 'uppercase',
                letterSpacing: '0.04em',
                color: '#93c5fd'
              }}
            >
              Saklar Peran Ganda (Warga &amp; Kader)
            </div>
            <div style={{ fontSize: '0.9rem', fontWeight: 700, color: '#ffffff' }}>
              Mode Aktif:{' '}
              {activeMode === 'kader'
                ? 'Petugas Kader Posyandu'
                : activeMode === 'staff'
                ? 'Admin DaraBaru'
                : 'Akun Pribadi Warga'}
            </div>
          </div>
        </div>

        <div
          role="group"
          aria-label="Pilih Mode Akun"
          style={{
            display: 'inline-flex',
            background: 'rgba(15, 23, 42, 0.45)',
            padding: '4px',
            borderRadius: '12px',
            border: '1px solid rgba(255, 255, 255, 0.18)',
            gap: '4px'
          }}
        >
          <button
            type="button"
            onClick={() => handleSwitch('warga')}
            style={{
              display: 'inline-flex',
              alignItems: 'center',
              gap: '6px',
              padding: '7px 14px',
              borderRadius: '9px',
              border: 'none',
              fontSize: '0.8rem',
              fontWeight: 700,
              cursor: 'pointer',
              background: activeMode === 'warga' ? '#ffffff' : 'transparent',
              color: activeMode === 'warga' ? '#0052cc' : '#cbd5e1',
              boxShadow:
                activeMode === 'warga'
                  ? '0 2px 8px rgba(0, 0, 0, 0.2)'
                  : 'none'
            }}
          >
            <Home size={15} />
            <span>Akun Warga</span>
          </button>

          <button
            type="button"
            onClick={() => handleSwitch('kader')}
            style={{
              display: 'inline-flex',
              alignItems: 'center',
              gap: '6px',
              padding: '7px 14px',
              borderRadius: '9px',
              border: 'none',
              fontSize: '0.8rem',
              fontWeight: 700,
              cursor: 'pointer',
              background: activeMode === 'kader' ? '#16a34a' : 'transparent',
              color: activeMode === 'kader' ? '#ffffff' : '#cbd5e1',
              boxShadow:
                activeMode === 'kader'
                  ? '0 2px 8px rgba(22, 163, 74, 0.35)'
                  : 'none'
            }}
          >
            <Stethoscope size={15} />
            <span>Akun Kader</span>
          </button>

          <button type="button" onClick={() => handleSwitch('donatur')} style={{padding:'7px 14px',border:0,borderRadius:9,cursor:'pointer',background:activeMode==='donatur'?'#fff':'transparent',color:activeMode==='donatur'?'#0052cc':'#cbd5e1',fontWeight:700}}><Gift size={15}/> Portal Donatur</button>

          
        </div>
      </div>
    </div>
  );
}
