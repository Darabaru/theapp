import React, { useState } from 'react';
import {
  BarChart3,
  TrendingDown,
  TrendingUp,
  Cpu,
  Layers,
  ArrowUpRight,
  ChevronDown,
  ChevronUp,
  Zap,
  CheckCircle2
} from 'lucide-react';

export const AnalyticsEngineView: React.FC = () => {
  const [showTimeline, setShowTimeline] = useState<boolean>(false);
  const [showTandem, setShowTandem] = useState<boolean>(false);

  return (
    <div className="sainte-simulator-wrapper">
      {/* 1. Header Ringkasan Analytics */}
      <div className="sim-header-card">
        <div className="sim-header-top">
          <div>
            <div className="sim-kicker">Analitik Prediktif &amp; Optimasi Biaya Kampanye</div>
            <h2 className="sim-title">Analisis Efisiensi Biaya (CPV) &amp; Siklus Kognitif</h2>
            <p className="sim-subtitle">
              Model Rekayasa Biaya Pemilu 2029: Membandingkan Cost Per Vote Konvensional vs Ekosistem DaraBaru
            </p>
          </div>
        </div>

        {/* 3 Core Metrik Box */}
        <div style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fit, minmax(240px, 1fr))', gap: '1rem' }}>
          <div style={{ background: '#E8F5EE', border: '1px solid rgba(10, 92, 54, 0.2)', borderRadius: '12px', padding: '1.1rem' }}>
            <span style={{ fontSize: '0.75rem', fontWeight: 700, color: '#0A5C36' }}>Cost Per Vote DaraBaru (Riil)</span>
            <div style={{ fontSize: '1.75rem', fontWeight: 700, fontFamily: 'var(--mint-font-mono)', color: '#073D24', marginTop: '0.2rem' }}>
              Rp 52.400 <span style={{ fontSize: '0.8rem', fontWeight: 500 }}>/ Suara</span>
            </div>
            <span style={{ fontSize: '0.75rem', color: '#166534' }}>Hemat 65% dibanding metode amplop konvensional</span>
          </div>

          <div style={{ background: '#FEF2F2', border: '1px solid rgba(220, 38, 38, 0.2)', borderRadius: '12px', padding: '1.1rem' }}>
            <span style={{ fontSize: '0.75rem', fontWeight: 700, color: '#991B1B' }}>Biaya Konvensional (Pemilu 2024)</span>
            <div style={{ fontSize: '1.75rem', fontWeight: 700, fontFamily: 'var(--mint-font-mono)', color: '#7F1D1D', marginTop: '0.2rem' }}>
              Rp 150.000 <span style={{ fontSize: '0.8rem', fontWeight: 500 }}>/ Suara</span>
            </div>
            <span style={{ fontSize: '0.75rem', color: '#991B1B' }}>Serangan fajar tanpa loyalitas ikatan keluarga</span>
          </div>

          <div style={{ background: '#F8FAF9', border: '1px solid var(--mint-border)', borderRadius: '12px', padding: '1.1rem' }}>
            <span style={{ fontSize: '0.75rem', fontWeight: 700, color: '#64748B' }}>Rasio Pengganda Keluarga (Household Multiplier)</span>
            <div style={{ fontSize: '1.75rem', fontWeight: 700, fontFamily: 'var(--mint-font-mono)', color: '#0A5C36', marginTop: '0.2rem' }}>
              1 : 2.82
            </div>
            <span style={{ fontSize: '0.75rem', color: '#64748B' }}>1 Paket Sembako Ibu = Mengunci Suara Suami &amp; Anak</span>
          </div>
        </div>
      </div>

      {/* 2. Analytical Deep-Dive Cards (Collapsible with buttons) */}
      <div className="sim-tactical-grid">
        {/* Card 1: 14-Day Cognitive Exposure */}
        <div className="tactical-sub-card">
          <div className="tactical-card-head" style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center' }}>
            <div style={{ display: 'flex', alignItems: 'center', gap: '0.5rem' }}>
              <Cpu size={16} />
              <span>Protokol Siklus Kognitif 14 Hari</span>
            </div>
            <button
              className="mint-btn-secondary"
              onClick={() => setShowTimeline(!showTimeline)}
              style={{ fontSize: '0.75rem', padding: '0.25rem 0.65rem' }}
            >
              <span>{showTimeline ? 'Tutup Rincian ▲' : 'Buka Rincian ▼'}</span>
            </button>
          </div>
          <div className="tactical-card-body">
            <p className="doctrine-text">
              Psikologi pemilih membuktikan sentimen positif sembako memiliki masa paruh waktu kognitif 14 hari. Retensi loyalitas: <strong>P_vote &gt; 85%</strong>.
            </p>
            {showTimeline && (
              <div style={{ display: 'flex', flexDirection: 'column', gap: '0.5rem', marginTop: '0.65rem', animation: 'mintFadeInUp 0.25s ease both' }}>
                <div className="tactical-stat-row">
                  <span className="label">Hari 1 - 3:</span>
                  <span className="val-mono bold">Penebusan Sembako Warung Mitra</span>
                </div>
                <div className="tactical-stat-row">
                  <span className="label">Hari 7:</span>
                  <span className="val-mono bold">WhatsApp Blast Resiprositas Khidmah</span>
                </div>
                <div className="tactical-stat-row">
                  <span className="label">Hari 14:</span>
                  <span className="val-mono bold">Kunjungan Meja Timbang / Posyandu Kader</span>
                </div>
                <div className="tactical-stat-row highlight">
                  <span className="label">Hasil Kognitif:</span>
                  <span className="val-mono bold green">Retensi Loyalitas P_vote &gt; 85%</span>
                </div>
              </div>
            )}
          </div>
        </div>

        {/* Card 2: Split-Ticket Tandem Pairing */}
        <div className="tactical-sub-card">
          <div className="tactical-card-head" style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center' }}>
            <div style={{ display: 'flex', alignItems: 'center', gap: '0.5rem' }}>
              <Layers size={16} />
              <span>Sinergi Tandem Caleg (DPR RI x DPRD)</span>
            </div>
            <button
              className="mint-btn-secondary"
              onClick={() => setShowTandem(!showTandem)}
              style={{ fontSize: '0.75rem', padding: '0.25rem 0.65rem' }}
            >
              <span>{showTandem ? 'Tutup Rincian ▲' : 'Buka Rincian ▼'}</span>
            </button>
          </div>
          <div className="tactical-card-body">
            <p className="doctrine-text">
              Sinergi perolehan suara Moh. Rano Alfath (DPR RI) dengan caleg DPRD Provinsi Banten dan DPRD Kota/Kabupaten. Efisiensi: <strong>+38.500 Suara Tambahan Bersama</strong>.
            </p>
            {showTandem && (
              <div style={{ display: 'flex', flexDirection: 'column', gap: '0.5rem', marginTop: '0.65rem', animation: 'mintFadeInUp 0.25s ease both' }}>
                <div className="tactical-stat-row">
                  <span className="label">Tandem DPRD Banten B:</span>
                  <span className="val-mono">Kabupaten Tangerang A (Kelapa Dua, Curug)</span>
                </div>
                <div className="tactical-stat-row">
                  <span className="label">Tandem DPRD Banten C:</span>
                  <span className="val-mono">Kota Tangerang (Cipondoh, Pinang)</span>
                </div>
                <div className="tactical-stat-row">
                  <span className="label">Tandem DPRD Banten D:</span>
                  <span className="val-mono">Kota Tangerang Selatan (Pondok Aren, Ciputat)</span>
                </div>
                <div className="tactical-stat-row highlight">
                  <span className="label">Efisiensi Tandem:</span>
                  <span className="val-mono bold green">+38.500 Suara Tambahan Bersama</span>
                </div>
              </div>
            )}
          </div>
        </div>
      </div>
    </div>
  );
};
