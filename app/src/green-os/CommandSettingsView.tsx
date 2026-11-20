import React, { useEffect, useState } from 'react';
import { Save, Database, Sliders, RotateCcw, Shield } from 'lucide-react';
import { useGreenToast } from './GreenToastContext';
import { client } from '../supabaseClient';
import { greenService } from './greenService';
import type { GreenMasterRole } from './types';

interface GreenOsSettings {
  targetVotes: string;
  seat10Threshold: string;
  dailyNikTarget: string;
}

interface CommandSettingsViewProps {
  isLiveSynced?: boolean;
  userEmail?: string;
  activeRole?: string;
  onRoleChange?: (roleCode: string) => void;
}

const DEFAULT_ROLES: GreenMasterRole[] = [
  {
    role_code: 'KOMANDAN_UTAMA',
    role_name: 'Komandan Utama / Caleg DPR RI',
    tier_level: 0,
    can_view_unmasked_nik: true,
    can_export_data: true,
    can_edit_algorithms: true,
    can_disburse_budget: true,
    can_verify_c1: true,
    description: 'Akses penuh seluruh modul strategi, Sainte-Laguë, keuangan, dan pengawasan Hari-H.',
  },
  {
    role_code: 'KORLAP_KECAMATAN',
    role_name: 'Koordinator Lapangan Kecamatan',
    tier_level: 3,
    can_view_unmasked_nik: false,
    can_export_data: true,
    can_edit_algorithms: false,
    can_disburse_budget: false,
    can_verify_c1: true,
    description: 'Mengelola Peta Wilayah, Data KK Pemilih, Warung Mitra, dan Kawal Suara TPS wilayahnya.',
  },
  {
    role_code: 'KASIR_WARUNG',
    role_name: 'Operator & Kasir Warung Mitra',
    tier_level: 5,
    can_view_unmasked_nik: false,
    can_export_data: false,
    can_edit_algorithms: false,
    can_disburse_budget: false,
    can_verify_c1: false,
    description: 'Fokus pada Pemindai QR Kupon Sembako dan pemantauan stok beras warung.',
  },
  {
    role_code: 'SAKSI_TPS',
    role_name: 'Saksi Resmi TPS & Audit C1',
    tier_level: 6,
    can_view_unmasked_nik: false,
    can_export_data: false,
    can_edit_algorithms: false,
    can_disburse_budget: false,
    can_verify_c1: true,
    description: 'Akses khusus input foto & suara C1-Plano serta pemantauan selisih PPK.',
  },
];

const DEFAULT_SETTINGS: GreenOsSettings = {
  targetVotes: '540000',
  seat10Threshold: '178334',
  dailyNikTarget: '120',
};

const STORAGE_KEY = 'green_os_settings';

export const CommandSettingsView: React.FC<CommandSettingsViewProps> = ({
  isLiveSynced = false,
  userEmail,
  activeRole = 'KOMANDAN_UTAMA',
  onRoleChange,
}) => {
  const { showToast } = useGreenToast();
  const [roles, setRoles] = useState<GreenMasterRole[]>(DEFAULT_ROLES);
  const [settings, setSettings] = useState<GreenOsSettings>(() => {
    try {
      const saved = localStorage.getItem(STORAGE_KEY);
      if (saved) {
        return { ...DEFAULT_SETTINGS, ...JSON.parse(saved) };
      }
    } catch {}
    return DEFAULT_SETTINGS;
  });

  useEffect(() => {
    let active = true;
    const hydrateSettings = async () => {
      if (!client) return;
      try {
        const { data } = await client.auth.getSession();
        if (!data?.session || !active) return;
        const [dbRow, dbRoles] = await Promise.all([
          greenService.fetchCommandSettings(),
          greenService.fetchMasterRoles(),
        ]);
        if (!active) return;
        if (dbRow) {
          setSettings((prev) => ({
            targetVotes: dbRow.target_votes_total ? String(dbRow.target_votes_total) : prev.targetVotes,
            seat10Threshold: dbRow.threshold_seat_10_target ? String(dbRow.threshold_seat_10_target) : prev.seat10Threshold,
            dailyNikTarget: dbRow.daily_quota_required ? String(Math.max(50, Math.round(dbRow.daily_quota_required / 5))) : prev.dailyNikTarget,
          }));
        }
        if (dbRoles && dbRoles.length > 0) {
          const allowedCodes = new Set(DEFAULT_ROLES.map((r) => r.role_code));
          const merged = DEFAULT_ROLES.map((def) => dbRoles.find((d) => d.role_code === def.role_code) || def);
          const extras = dbRoles.filter((d) => !allowedCodes.has(d.role_code)).slice(0, 2);
          setRoles([...merged, ...extras]);
        }
      } catch {
        // Keep local configuration gracefully
      }
    };
    void hydrateSettings();
    return () => {
      active = false;
    };
  }, []);

  const handleSave = async () => {
    try {
      localStorage.setItem(STORAGE_KEY, JSON.stringify(settings));
      let syncedToDb = false;
      if (client) {
        const { data } = await client.auth.getSession();
        if (data?.session) {
          const res = await greenService.saveCommandSettings({
            targetVotes: Number(settings.targetVotes) || 540000,
            seat10Threshold: Number(settings.seat10Threshold) || 178334,
            dailyNikTarget: Number(settings.dailyNikTarget) || 120,
          });
          syncedToDb = Boolean(res.persisted);
        }
      }
      showToast(
        syncedToDb
          ? 'Parameter sistem komando disimpan ke PostgreSQL Supabase & lokal.'
          : 'Pengaturan sistem komando berhasil disimpan secara lokal.',
        'success',
        'Konfigurasi Tersimpan'
      );
    } catch {
      showToast('Gagal menyimpan ke penyimpanan browser.', 'error');
    }
  };

  const handleReset = () => {
    setSettings(DEFAULT_SETTINGS);
    try {
      localStorage.setItem(STORAGE_KEY, JSON.stringify(DEFAULT_SETTINGS));
    } catch {}
    showToast('Parameter dikembalikan ke nilai acuan resmi Dapil Banten III.', 'info', 'Reset Default');
  };

  return (
    <div className="sainte-simulator-wrapper">
      <div className="sim-header-card">
        <div className="sim-header-top">
          <div>
            <div className="sim-kicker">Konfigurasi &amp; Parameter Sistem</div>
            <h2 className="sim-title">Pengaturan Sistem Komando Green OS</h2>
            <p className="sim-subtitle">
              Konfigurasi parameter target suara, ambang Sainte-Laguë, serta pemantauan koneksi database terpusat.
            </p>
          </div>

          <div style={{ display: 'flex', gap: '0.6rem', flexWrap: 'wrap' }}>
            <button type="button" className="mint-btn-secondary" onClick={handleReset}>
              <RotateCcw size={14} />
              <span>Reset Default</span>
            </button>
            <button type="button" className="mint-btn-primary" onClick={handleSave}>
              <Save size={15} />
              <span>Simpan Perubahan</span>
            </button>
          </div>
        </div>

        <div style={{ display: 'flex', flexDirection: 'column', gap: '1rem', marginTop: '0.5rem' }}>
          <div style={{ background: '#F8FAF9', border: '1px solid var(--mint-border)', borderRadius: '12px', padding: '1.25rem' }}>
            <h4 style={{ margin: '0 0 0.75rem', color: '#0F172A', display: 'flex', alignItems: 'center', gap: '0.5rem' }}>
              <Sliders size={16} /> Parameter Target Sainte-Laguë 2029
            </h4>
            <div style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fit, minmax(220px, 1fr))', gap: '1rem' }}>
              <div>
                <label style={{ fontSize: '0.75rem', fontWeight: 600, color: '#64748B' }}>Target Total Suara Sah PKB</label>
                <input
                  type="number"
                  value={settings.targetVotes}
                  onChange={(e) => setSettings((s) => ({ ...s, targetVotes: e.target.value }))}
                  className="mint-form-input"
                  style={{ marginTop: '0.25rem', fontFamily: 'var(--mint-font-mono)' }}
                />
              </div>
              <div>
                <label style={{ fontSize: '0.75rem', fontWeight: 600, color: '#64748B' }}>Ambang Kursi ke-10 Target (PDIP)</label>
                <input
                  type="number"
                  value={settings.seat10Threshold}
                  onChange={(e) => setSettings((s) => ({ ...s, seat10Threshold: e.target.value }))}
                  className="mint-form-input"
                  style={{ marginTop: '0.25rem', fontFamily: 'var(--mint-font-mono)' }}
                />
              </div>
              <div>
                <label style={{ fontSize: '0.75rem', fontWeight: 600, color: '#64748B' }}>Target Akuisisi NIK / Hari</label>
                <input
                  type="number"
                  value={settings.dailyNikTarget}
                  onChange={(e) => setSettings((s) => ({ ...s, dailyNikTarget: e.target.value }))}
                  className="mint-form-input"
                  style={{ marginTop: '0.25rem', fontFamily: 'var(--mint-font-mono)' }}
                />
              </div>
            </div>
          </div>

          <div style={{ background: '#F8FAF9', border: '1px solid var(--mint-border)', borderRadius: '12px', padding: '1.25rem' }}>
            <h4 style={{ margin: '0 0 0.75rem', color: '#0F172A', display: 'flex', alignItems: 'center', gap: '0.5rem' }}>
              <Database size={16} /> Sinkronisasi Database Supabase PostgreSQL
            </h4>
            <div style={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between', flexWrap: 'wrap', gap: '0.75rem' }}>
              <div>
                <div style={{ fontSize: '0.85rem', fontWeight: 600 }}>Tabel Master Green OS &amp; DaraBaru</div>
                <div style={{ fontSize: '0.75rem', color: '#64748B' }}>
                  Status:{' '}
                  {isLiveSynced
                    ? 'Sinkronisasi langsung dengan PostgreSQL Supabase'
                    : 'Menggunakan Basis Data Terkurasi Dapil Banten III'}
                  {userEmail ? ` · Akun: ${userEmail}` : ''}
                </div>
              </div>
              <span
                className={`status-pill ${isLiveSynced ? 'seat-two' : 'seat-one'}`}
                style={{ textTransform: 'none' }}
              >
                {isLiveSynced ? 'Terkoneksi · Supabase Live' : 'Terkoneksi · Basis Data Banten III'}
              </span>
            </div>
          </div>

          <div style={{ background: '#F8FAF9', border: '1px solid var(--mint-border)', borderRadius: '12px', padding: '1.25rem' }}>
            <h4 style={{ margin: '0 0 0.35rem', color: '#0F172A', display: 'flex', alignItems: 'center', gap: '0.5rem' }}>
              <Shield size={16} color="#0A5C36" /> Kontrol Akses Peran (RBAC) Ruang Komando
            </h4>
            <p style={{ margin: '0 0 0.9rem', fontSize: '0.78rem', color: '#64748B' }}>
              Ubah tampilan peran operator untuk menguji pembatasan menu navigasi lapangan secara instan.
            </p>
            <div style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fit, minmax(220px, 1fr))', gap: '0.75rem' }}>
              {roles.map((r) => {
                const isSelected = activeRole === r.role_code;
                return (
                  <button
                    key={r.role_code}
                    type="button"
                    onClick={() => onRoleChange?.(r.role_code)}
                    style={{
                      textAlign: 'left',
                      background: isSelected ? '#E8F5EE' : '#FFFFFF',
                      border: isSelected ? '1.5px solid #0A5C36' : '1px solid var(--mint-border)',
                      borderRadius: '12px',
                      padding: '0.85rem',
                      cursor: 'pointer',
                      display: 'flex',
                      flexDirection: 'column',
                      gap: '0.3rem',
                    }}
                  >
                    <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', gap: '0.4rem' }}>
                      <strong style={{ fontSize: '0.82rem', color: isSelected ? '#073D24' : '#0F172A' }}>
                        {r.role_name}
                      </strong>
                      {isSelected && (
                        <span
                          style={{
                            fontSize: '0.68rem',
                            fontWeight: 700,
                            background: '#0A5C36',
                            color: '#FFFFFF',
                            borderRadius: '9999px',
                            padding: '2px 7px',
                          }}
                        >
                          Aktif
                        </span>
                      )}
                    </div>
                    <span style={{ fontSize: '0.73rem', color: '#475569', lineHeight: 1.4 }}>{r.description}</span>
                  </button>
                );
              })}
            </div>
          </div>
        </div>
      </div>
    </div>
  );
};
