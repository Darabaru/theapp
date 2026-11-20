import React, { useEffect, useState } from 'react';
import { Save, Database, Sliders, RotateCcw } from 'lucide-react';
import { useGreenToast } from './GreenToastContext';
import { client } from '../supabaseClient';
import { greenService } from './greenService';

interface GreenOsSettings {
  targetVotes: string;
  seat10Threshold: string;
  dailyNikTarget: string;
}

interface CommandSettingsViewProps {
  isLiveSynced?: boolean;
  userEmail?: string;
}

const DEFAULT_SETTINGS: GreenOsSettings = {
  targetVotes: '540000',
  seat10Threshold: '178334',
  dailyNikTarget: '120',
};

const STORAGE_KEY = 'green_os_settings';

export const CommandSettingsView: React.FC<CommandSettingsViewProps> = ({
  isLiveSynced = false,
  userEmail,
}) => {
  const { showToast } = useGreenToast();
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
        const dbRow = await greenService.fetchCommandSettings();
        if (!active || !dbRow) return;
        setSettings((prev) => ({
          targetVotes: dbRow.target_votes_total ? String(dbRow.target_votes_total) : prev.targetVotes,
          seat10Threshold: dbRow.threshold_seat_10_target ? String(dbRow.threshold_seat_10_target) : prev.seat10Threshold,
          dailyNikTarget: dbRow.daily_quota_required ? String(Math.max(50, Math.round(dbRow.daily_quota_required / 5))) : prev.dailyNikTarget,
        }));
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
        </div>
      </div>
    </div>
  );
};
