import React, { useState, useEffect } from 'react';
import { greenService } from './greenService';
import { SainteLagueGauge } from './SainteLagueGauge';
import { TerritoryHeatmap } from './TerritoryHeatmap';
import { CompetitorIntelligenceMatrix } from './CompetitorIntelligenceMatrix';
import { ForecastingAnd10xModules } from './ForecastingAnd10xModules';
import { ShieldCheck, Store, Users, FileCheck2, Cpu } from 'lucide-react';
import './green-command.css';

export const GreenCommandDashboard: React.FC = () => {
  const [summary, setSummary] = useState(() => greenService.getExecutiveSummary());
  const [territories, setTerritories] = useState(() => greenService.getTerritories());
  const [competitors, setCompetitors] = useState(() => greenService.getCompetitors());

  // Asynchronous Fetch directly from Supabase PostgreSQL Database Tables
  useEffect(() => {
    let isMounted = true;
    async function loadDatabaseTables() {
      try {
        const [sum, terr, comp] = await Promise.all([
          greenService.fetchExecutiveSummary(),
          greenService.fetchTerritories(),
          greenService.fetchCompetitors()
        ]);
        if (isMounted) {
          if (sum) setSummary(sum);
          if (terr && terr.length > 0) setTerritories(terr);
          if (comp && comp.length > 0) setCompetitors(comp);
        }
      } catch (e) {
        console.error('[WarRoomDashboard] Failed loading live database tables:', e);
      }
    }
    loadDatabaseTables();
    return () => {
      isMounted = false;
    };
  }, []);

  return (
    <div className="green-command-container">
      {/* Header Utama War Room */}
      <header className="green-command-header">
        <div>
          <h1>
            <Cpu size={28} /> GREEN OS · THE COMMAND CENTER
          </h1>
          <p style={{ margin: '0.25rem 0 0', color: '#8b949e', fontSize: '0.9rem' }}>
            Sub-Service Intelijen Elektoral & Analitik Prediktif PKB Dapil Banten III (2029)
          </p>
        </div>
        <div style={{ display: 'flex', gap: '0.75rem', alignItems: 'center' }}>
          <span className="badge-edition">MOH. RANO ALFATH, S.H., M.H.</span>
          <span className="badge-edition">TARGET: 2 KURSI DPR RI</span>
        </div>
      </header>

      {/* Bar Statistik Eksekutif */}
      <div className="executive-stat-bar">
        <div className="exec-stat-card">
          <div className="icon-wrap">
            <Users className="text-green" size={24} />
          </div>
          <div className="stat-info">
            <span className="stat-label">Total Pemilih Terpetakan</span>
            <span className="stat-num">{summary.total_voters_tracked.toLocaleString('id-ID')}</span>
          </div>
        </div>

        <div className="exec-stat-card">
          <div className="icon-wrap">
            <ShieldCheck className="text-blue" size={24} />
          </div>
          <div className="stat-info">
            <span className="stat-label">Suara Terkunci (P ≥ 0.7)</span>
            <span className="stat-num">{summary.committed_voters.toLocaleString('id-ID')}</span>
          </div>
        </div>

        <div className="exec-stat-card">
          <div className="icon-wrap">
            <Store className="text-amber" size={24} />
          </div>
          <div className="stat-info">
            <span className="stat-label">Warung Mitra UMKM</span>
            <span className="stat-num">{summary.active_warung_mitra} Warung</span>
          </div>
        </div>

        <div className="exec-stat-card">
          <div className="icon-wrap">
            <FileCheck2 className="text-green" size={24} />
          </div>
          <div className="stat-info">
            <span className="stat-label">Voucher Sembako Ditebus</span>
            <span className="stat-num">{summary.total_vouchers_redeemed.toLocaleString('id-ID')}</span>
          </div>
        </div>
      </div>

      {/* Modul 1: Sainte-Laguë Quota Deficit Engine */}
      <SainteLagueGauge deficit={summary.sainte_lague} />

      {/* Modul 2: Geotargeting & Territory Opportunity Scoring */}
      <TerritoryHeatmap territories={territories} />

      {/* Modul 3: Competitor Vulnerability & Counter Matrix */}
      <CompetitorIntelligenceMatrix competitors={competitors} />

      {/* Modul 4 & 5: Forecasting Supply Chain, Gakkumdu, Kultural NU & Hyper-Local Issues */}
      <ForecastingAnd10xModules />
    </div>
  );
};
