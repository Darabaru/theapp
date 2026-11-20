import React, { useState, useEffect } from 'react';
import { greenService } from './greenService';
import { Truck, Scale, HeartHandshake, Compass, AlertTriangle, ShieldCheck } from 'lucide-react';
import type {
  GreenMasterWarehouse,
  GreenElectionIncident,
  GreenCulturalInfluencer,
  GreenTerritoryIssue
} from './types';

export const ForecastingAnd10xModules: React.FC = () => {
  const [warehouses, setWarehouses] = useState<GreenMasterWarehouse[]>(() => greenService.getWarehouses());
  const [incidents, setIncidents] = useState<GreenElectionIncident[]>(() => greenService.getIncidents());
  const [influencers, setInfluencers] = useState<GreenCulturalInfluencer[]>(() => greenService.getCulturalInfluencers());
  const [issues, setIssues] = useState<GreenTerritoryIssue[]>(() => greenService.getTerritoryIssues());

  // Asynchronous Fetch directly from Supabase PostgreSQL Database Tables
  useEffect(() => {
    let isMounted = true;
    async function loadDatabaseModules() {
      try {
        const [wh, inc, inf, iss] = await Promise.all([
          greenService.fetchWarehouses(),
          greenService.fetchIncidents(),
          greenService.fetchCulturalInfluencers(),
          greenService.fetchTerritoryIssues()
        ]);
        if (isMounted) {
          if (wh && wh.length > 0) setWarehouses(wh);
          if (inc && inc.length > 0) setIncidents(inc);
          if (inf && inf.length > 0) setInfluencers(inf);
          if (iss && iss.length > 0) setIssues(iss);
        }
      } catch (e) {
        console.error('[ForecastingModules] Failed loading live database modules:', e);
      }
    }
    loadDatabaseModules();
    return () => {
      isMounted = false;
    };
  }, []);

  return (
    <div className="forecasting-10x-container">
      {/* 1. FORECASTING ITEM 1: SUPPLY CHAIN & INVENTORY WAREHOUSES */}
      <div className="green-card">
        <div className="card-header">
          <div className="header-title">
            <Truck className="icon-green" size={22} />
            <div>
              <h3>Supply Chain & Buffer Stock Logistik Sembako</h3>
              <span className="subtitle">
                Monitoring 3 Gudang Hub Utama Penyangga 500 Warung Mitra UMKM (Kota, Kab, Tangsel)
              </span>
            </div>
          </div>
          <span className="badge-status status-on_track">Supply Chain Aman</span>
        </div>

        <div className="warehouse-grid">
          {warehouses.map(wh => {
            const pct = Math.round((wh.current_occupancy_tonnage / wh.capacity_tonnage) * 100);
            return (
              <div key={wh.warehouse_id} className="wh-card">
                <div className="wh-card-top">
                  <h4>{wh.warehouse_name}</h4>
                  <span className="city-tag">{wh.city_name}</span>
                </div>
                <p className="wh-address">{wh.address_detail}</p>
                <div className="wh-capacity">
                  <div className="cap-label">
                    <span>Stok Beras & Minyak: {wh.current_occupancy_tonnage} Ton</span>
                    <strong>{pct}% Kapasitas</strong>
                  </div>
                  <div className="mini-bar-track">
                    <div
                      className="mini-bar-fill bar-green"
                      style={{ width: `${pct}%` }}
                    />
                  </div>
                </div>
                <small className="manager-info">Kepala Gudang: {wh.manager_name}</small>
              </div>
            );
          })}
        </div>
      </div>

      {/* 2. FORECASTING ITEM 2: GAKKUMDU & EMERGENCY INCIDENT HOTLINE */}
      <div className="green-card">
        <div className="card-header">
          <div className="header-title">
            <Scale className="icon-red" size={22} />
            <div>
              <h3>Emergency Incident & Gakkumdu Legal Hotline</h3>
              <span className="subtitle">
                Deteksi Serangan Fajar Rival, Perusakan APK & Pengawalan Bawaslu Komisi III
              </span>
            </div>
          </div>
          <span className="badge-status status-deficit_warning">Advokasi Siaga</span>
        </div>

        <div className="incidents-list">
          {incidents.map(inc => (
            <div key={inc.incident_id} className="incident-item">
              <div className="inc-badge-row">
                <span className={`severity-pill sev-${inc.threat_severity.toLowerCase()}`}>
                  {inc.threat_severity}
                </span>
                <span className="bawaslu-status">
                  <ShieldCheck size={14} /> Status: {inc.bawaslu_report_status}
                </span>
              </div>
              <h4>{inc.incident_type.replace(/_/g, ' ')}</h4>
              <p className="inc-desc">{inc.description}</p>
              <div className="inc-meta">
                <span>Terduga: <strong>{inc.suspect_party} ({inc.suspect_candidate_name})</strong></span>
                <span>Advokat Pendamping: <strong>Fathurrahman, S.H., M.H.</strong></span>
              </div>
            </div>
          ))}
        </div>
      </div>

      {/* 3. 10X FACTOR #3 & #4: KULTURAL NU & HYPER-LOCAL ISSUES */}
      <div className="two-col-grid">
        {/* Kultural NU */}
        <div className="green-card">
          <div className="card-header">
            <div className="header-title">
              <HeartHandshake className="icon-gold" size={20} />
              <div>
                <h3>Simpul Kultural Kyai & Majelis NU</h3>
                <span className="subtitle">Afinitas Jaringan Fatayat & Ponpes Pantura</span>
              </div>
            </div>
          </div>

          <div className="influencer-stack">
            {influencers.map(inf => (
              <div key={inf.influencer_id} className="inf-card">
                <div>
                  <strong>{inf.title_honorific} {inf.full_name}</strong>
                  <span className="inf-type">{inf.institution_name} ({inf.influencer_type.replace(/_/g, ' ')})</span>
                </div>
                <div className="inf-reach">
                  <span>Jangkauan Jemaah:</span>
                  <strong>{inf.estimated_followers_reach.toLocaleString()} Santri</strong>
                </div>
              </div>
            ))}
          </div>
        </div>

        {/* Hyper-Local Issues */}
        <div className="green-card">
          <div className="card-header">
            <div className="header-title">
              <Compass className="icon-green" size={20} />
              <div>
                <h3>Hyper-Local Issue Matrix</h3>
                <span className="subtitle">Narasi Solutif Moh. Rano Alfath per Wilayah</span>
              </div>
            </div>
          </div>

          <div className="issue-stack">
            {issues.map(iss => (
              <div key={iss.issue_id} className="issue-card">
                <span className="cat-pill">{iss.issue_category.replace(/_/g, ' ')}</span>
                <h4>{iss.issue_title}</h4>
                <p className="problem-p">{iss.core_problem_description}</p>
                <div className="solution-p">
                  <strong>Doktrin Solusi:</strong>
                  <p>{iss.rano_alfath_solution_narrative}</p>
                </div>
              </div>
            ))}
          </div>
        </div>
      </div>
    </div>
  );
};
