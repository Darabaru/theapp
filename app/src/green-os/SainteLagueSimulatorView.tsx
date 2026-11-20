import React, { useEffect, useState, useMemo } from 'react';
import { greenService } from './greenService';
import {
  TrendingUp,
  AlertTriangle,
  CheckCircle2,
  Calculator,
  RefreshCw,
  Info,
  BarChart3,
  ArrowUpRight,
  Target
} from 'lucide-react';

interface SimulationParty {
  id: string;
  name: string;
  shortName: string;
  candidate: string;
  baseVotes2024: number;
  currentVotes: number;
  color: string;
  isPKB?: boolean;
}

export const SainteLagueSimulatorView: React.FC = () => {
  // Simulasi proyeksi suara PKB 2029 (Default: 312.450, Target: 540.000, Basis 2024: 286.556)
  const [pkbSimulatedVotes, setPkbSimulatedVotes] = useState<number>(312450);
  const [targetVotesSetting, setTargetVotesSetting] = useState<number>(540000);
  const [showAllSeats, setShowAllSeats] = useState<boolean>(false);
  const [showDoktrinDetails, setShowDoktrinDetails] = useState<boolean>(false);

  // Non-blocking authenticated Supabase hydration for target votes
  useEffect(() => {
    let active = true;
    const hydrate = async () => {
      const cfg = await greenService.fetchCommandSettings();
      if (active && cfg && cfg.target_votes_total >= 400000) {
        setTargetVotesSetting(cfg.target_votes_total);
      }
    };
    void hydrate();
    return () => {
      active = false;
    };
  }, []);

  // Baseline perolehan suara resmi KPU DPR RI Dapil Banten III Pemilu 2024
  const baselineParties: SimulationParty[] = useMemo(
    () => [
      {
        id: 'golkar',
        name: 'Partai Golkar',
        shortName: 'Golkar',
        candidate: 'Airin Rachmi Diany & Andi Achmad Dara',
        baseVotes2024: 639064,
        currentVotes: 639064,
        color: '#D97706',
      },
      {
        id: 'pdip',
        name: 'PDI Perjuangan',
        shortName: 'PDIP',
        candidate: 'H. Rano Karno & Marinus Gea',
        baseVotes2024: 535004,
        currentVotes: 535004,
        color: '#DC2626',
      },
      {
        id: 'pks',
        name: 'Partai Keadilan Sejahtera',
        shortName: 'PKS',
        candidate: 'Habib Idrus Salim Aljufri',
        baseVotes2024: 419898,
        currentVotes: 419898,
        color: '#EA580C',
      },
      {
        id: 'gerindra',
        name: 'Partai Gerindra',
        shortName: 'Gerindra',
        candidate: 'Prof. Sufmi Dasco Ahmad',
        baseVotes2024: 364440,
        currentVotes: 364440,
        color: '#B91C1C',
      },
      {
        id: 'pkb',
        name: 'Partai Kebangkitan Bangsa',
        shortName: 'PKB',
        candidate: 'Moh. Rano Alfath (Kursi 1) & Kursi 2',
        baseVotes2024: 286556,
        currentVotes: pkbSimulatedVotes,
        color: '#0A5C36',
        isPKB: true,
      },
      {
        id: 'pan',
        name: 'Partai Amanat Nasional',
        shortName: 'PAN',
        candidate: 'Okta Kumala Dewi',
        baseVotes2024: 267138,
        currentVotes: 267138,
        color: '#0284C7',
      },
      {
        id: 'demokrat',
        name: 'Partai Demokrat',
        shortName: 'Demokrat',
        candidate: 'H. Zulfikar Hamonangan',
        baseVotes2024: 237876,
        currentVotes: 237876,
        color: '#2563EB',
      },
      {
        id: 'nasdem',
        name: 'Partai NasDem',
        shortName: 'NasDem',
        candidate: 'Dr. H. Wahidin Halim',
        baseVotes2024: 231754,
        currentVotes: 231754,
        color: '#1E3A8A',
      },
      {
        id: 'psi',
        name: 'Partai Solidaritas Indonesia',
        shortName: 'PSI',
        candidate: 'Caleg Unggulan PSI',
        baseVotes2024: 142100,
        currentVotes: 142100,
        color: '#E11D48',
      },
    ],
    [pkbSimulatedVotes]
  );

  // Logika Pembagian 10 Kursi DPR RI (Sainte-Laguë Divisors: 1, 3, 5, 7, ...)
  const allocatedSeats = useMemo(() => {
    type QuotientEntry = {
      partyId: string;
      partyName: string;
      partyShortName: string;
      color: string;
      isPKB?: boolean;
      divisor: number;
      effectiveVotes: number;
      seatOrderInParty: number;
    };

    const quotients: QuotientEntry[] = [];

    baselineParties.forEach((party) => {
      [1, 3, 5].forEach((divisor, idx) => {
        quotients.push({
          partyId: party.id,
          partyName: party.name,
          partyShortName: party.shortName,
          color: party.color,
          isPKB: party.isPKB,
          divisor,
          effectiveVotes: Math.round(party.currentVotes / divisor),
          seatOrderInParty: idx + 1,
        });
      });
    });

    quotients.sort((a, b) => b.effectiveVotes - a.effectiveVotes);

    return quotients.slice(0, 10).map((seat, index) => ({
      ...seat,
      overallRank: index + 1,
    }));
  }, [baselineParties]);

  // Kursi ke-10 (Threshold pembagi terakhir untuk lolos)
  const thresholdSeat = allocatedSeats[9];
  const thresholdVotes = thresholdSeat ? thresholdSeat.effectiveVotes : 178334;

  // Kursi yang diraih PKB
  const pkbSeats = allocatedSeats.filter((s) => s.isPKB);
  const pkbSeat1 = pkbSeats.find((s) => s.seatOrderInParty === 1);
  const pkbSeat2 = pkbSeats.find((s) => s.seatOrderInParty === 2);

  // Nilai pembagi Kursi ke-2 PKB
  const pkbSeat2Effective = Math.round(pkbSimulatedVotes / 3);
  const isSeat2Secured = pkbSeat2 !== undefined;
  const deficitToSeat10 = isSeat2Secured ? 0 : Math.max(0, thresholdVotes * 3 - pkbSimulatedVotes + 3);

  // Radial Speedometer 38 ticks calculation (same aesthetic as Overview dashboard)
  const renderMiniGaugeTicks = () => {
    const totalTicks = 32;
    const ratio = Math.min(1, Math.max(0, pkbSeat2Effective / thresholdVotes));
    const filledTicks = Math.round(totalTicks * ratio);
    const radius = 55;
    const cx = 75;
    const cy = 70;
    const ticks = [];

    for (let i = 0; i < totalTicks; i++) {
      const angleDeg = 180 - (i / (totalTicks - 1)) * 180;
      const angleRad = (angleDeg * Math.PI) / 180;

      const x1 = cx + (radius - 7) * Math.cos(angleRad);
      const y1 = cy - (radius - 7) * Math.sin(angleRad);
      const x2 = cx + radius * Math.cos(angleRad);
      const y2 = cy - radius * Math.sin(angleRad);

      const isFilled = i < filledTicks;

      ticks.push(
        <line
          key={i}
          x1={x1}
          y1={y1}
          x2={x2}
          y2={y2}
          stroke={isFilled ? '#0A5C36' : '#E2E8F0'}
          strokeWidth="2.5"
          strokeLinecap="round"
        />
      );
    }
    return ticks;
  };

  return (
    <div className="sainte-simulator-wrapper">
      {/* ====================================================================
          1. HEADER KONTROL SIMULASI KEKUATAN SUARA
          ==================================================================== */}
      <div className="sim-header-card">
        <div className="sim-header-top">
          <div>
            <div className="sim-kicker">
              <span>Sistem Pembagian Kursi DPR RI · Dapil Banten III</span>
            </div>
            <h2 className="sim-title">Kekuatan Suara &amp; Alokasi 10 Kursi DPR RI</h2>
            <p className="sim-subtitle">
              Simulasi perolehan suara sah, kalkulasi pembagian kursi resmi, dan strategi penguncian kursi ke-2 PKB (Moh. Rano Alfath).
            </p>
          </div>

          <button
            className="sim-reset-btn"
            onClick={() => setPkbSimulatedVotes(312450)}
            title="Reset ke perolehan riil saat ini"
          >
            <RefreshCw size={14} />
            <span>Reset Data Riil (312k)</span>
          </button>
        </div>

        {/* Interactive Slider & Number Input */}
        <div className="sim-control-box">
          <div className="sim-slider-row">
            <div className="sim-slider-labels">
              <span className="sim-label">Proyeksi Suara Sah PKB:</span>
              <div className="sim-val-display">
                <span className="sim-mono-big">{pkbSimulatedVotes.toLocaleString('id-ID')}</span>
                <span className="sim-unit">Suara Sah</span>
              </div>
            </div>

            <input
              type="range"
              min="240000"
              max="600000"
              step="2500"
              value={pkbSimulatedVotes}
              onChange={(e) => setPkbSimulatedVotes(Number(e.target.value))}
              className="sim-range-input"
            />

            <div className="sim-slider-ticks">
              <span>2024 Basis: 286.556</span>
              <span>Posisi Saat Ini: 312.450</span>
              <span className="tick-target">Target 2 Kursi: 540.000</span>
              <span>Maks: 600.000</span>
            </div>
          </div>

          {/* Quick Preset Buttons */}
          <div className="sim-presets">
            <button
              className={`sim-preset-btn ${pkbSimulatedVotes === 286556 ? 'active' : ''}`}
              onClick={() => setPkbSimulatedVotes(286556)}
            >
              Hasil 2024 (286.556)
            </button>
            <button
              className={`sim-preset-btn ${pkbSimulatedVotes === 312450 ? 'active' : ''}`}
              onClick={() => setPkbSimulatedVotes(312450)}
            >
              Suara Terkunci Hari Ini (312.450)
            </button>
            <button
              className={`sim-preset-btn ${pkbSimulatedVotes === 540000 ? 'active' : ''}`}
              onClick={() => setPkbSimulatedVotes(540000)}
            >
              Target 2029: 540.000 (Target 2 Kursi)
            </button>
          </div>
        </div>

        {/* Status Callout Bar */}
        <div className={`sim-status-banner ${isSeat2Secured ? 'secured' : 'deficit'}`}>
          <div className="sim-status-left">
            {isSeat2Secured ? (
              <CheckCircle2 size={20} color="#0A5C36" />
            ) : (
              <AlertTriangle size={20} color="#DC2626" />
            )}
            <div>
              <div className="sim-status-title">
                {isSeat2Secured
                  ? `Status: 2 Kursi DPR RI Terkunci (Kursi 1: #${pkbSeat1?.overallRank}, Kursi 2: #${pkbSeat2?.overallRank})`
                  : `Status: Kursi ke-2 Belum Terkunci (Defisit: ${deficitToSeat10.toLocaleString('id-ID')} Suara Sah)`}
              </div>
              <div className="sim-status-desc">
                {isSeat2Secured
                  ? `Nilai pembagi kursi ke-2 PKB (${pkbSeat2Effective.toLocaleString('id-ID')}) telah melampaui ambang batas kursi ke-10 (${thresholdVotes.toLocaleString('id-ID')}).`
                  : `Dibutuhkan minimal ${(thresholdVotes * 3 + 1).toLocaleString('id-ID')} total suara sah PKB agar suara pembagi kursi ke-2 melampaui kursi ke-10.`}
              </div>
            </div>
          </div>

          <div className="sim-status-metric">
            <span className="metric-label">Nilai Pembagi PKB Kursi 2 (V/3)</span>
            <span className="metric-num">{pkbSeat2Effective.toLocaleString('id-ID')}</span>
          </div>
        </div>

        {/* Dual KPI Overview-Style Cards (Visual Sparklines & Radial Arc) */}
        <div style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fit, minmax(300px, 1fr))', gap: '1rem', marginTop: '1rem' }}>
          {/* Card 1: Sparkline Trend Suara Sah */}
          <div className="mint-kpi-card" style={{ background: '#F8FAF9' }}>
            <div className="mint-kpi-header">
              <div className="mint-kpi-title-wrap">
                <CheckCircle2 size={16} color="#0A5C36" />
                <span>Akumulasi Suara Sah PKB</span>
              </div>
              <span className="mint-badge-growth up">
                <ArrowUpRight size={13} /> {(((pkbSimulatedVotes - 286556) / 286556) * 100).toFixed(1)}% vs 2024
              </span>
            </div>

            <div className="mint-kpi-content" style={{ marginTop: '0.5rem' }}>
              <div>
                <div className="mint-kpi-number" style={{ fontSize: '1.45rem' }}>
                  {pkbSimulatedVotes.toLocaleString('id-ID')}
                </div>
                <span className="mint-kpi-subtext">
                  Basis KPU 2024: <strong>286.556</strong> · Target 2029: <strong>540.000</strong>
                </span>
              </div>

              {/* Sparkline Bars in Derivative Greens */}
              <div className="mint-sparkline-bars">
                {[35, 45, 52, 60, 68, 75, 88, 100].map((h, i) => (
                  <div
                    key={i}
                    className="mint-spark-bar"
                    style={{
                      height: `${h}%`,
                      background: i >= 6 ? '#0A5C36' : i >= 4 ? '#10B981' : '#A7F3D0',
                    }}
                  />
                ))}
              </div>
            </div>
          </div>

          {/* Card 2: Speedometer Radial Arc for Kursi 2 Security */}
          <div className="mint-kpi-card" style={{ background: '#F8FAF9' }}>
            <div className="mint-kpi-header">
              <div className="mint-kpi-title-wrap">
                <Target size={16} color="#0A5C36" />
                <span>Rasio Ketahanan Kursi ke-2</span>
              </div>
              <span
                className="status-pill"
                style={{
                  background: isSeat2Secured ? '#E8F5EE' : '#FEF2F2',
                  color: isSeat2Secured ? '#0A5C36' : '#DC2626',
                  fontSize: '0.675rem',
                  fontWeight: 800,
                  textTransform: 'none',
                }}
              >
                {isSeat2Secured ? 'Aman' : 'Defisit'}
              </span>
            </div>

            <div style={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between', marginTop: '0.25rem' }}>
              <div>
                <div className="num-mono bold" style={{ fontSize: '1.45rem', color: isSeat2Secured ? '#0A5C36' : '#DC2626' }}>
                  {((pkbSeat2Effective / thresholdVotes) * 100).toFixed(1)}%
                </div>
                <span className="mint-kpi-subtext">
                  Pembagi PKB: <strong>{pkbSeat2Effective.toLocaleString('id-ID')}</strong> / Ambang: <strong>{thresholdVotes.toLocaleString('id-ID')}</strong>
                </span>
              </div>

              {/* Mini Radial Speedometer SVG (32 ticks) */}
              <svg width="120" height="75" viewBox="15 15 120 70" style={{ overflow: 'visible' }}>
                {renderMiniGaugeTicks()}
                <text x="75" y="68" textAnchor="middle" fontSize="10" fontWeight="800" fill="#0A5C36" className="num-mono">
                  {isSeat2Secured ? 'Aman' : 'Kejar'}
                </text>
              </svg>
            </div>
          </div>
        </div>
      </div>

      {/* ====================================================================
          2. GRAFIK BATANG 10 KURSI (CLEAN SVG WATERFALL - NO TEXT OVERLAP)
          ==================================================================== */}
      <div className="sim-table-card" style={{ padding: '1.5rem' }}>
        <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'flex-start', marginBottom: '1.25rem' }}>
          <div>
            <div style={{ display: 'flex', alignItems: 'center', gap: '0.5rem' }}>
              <BarChart3 size={18} color="#0A5C36" />
              <h3 className="sim-table-title" style={{ margin: 0 }}>
                Grafik Alokasi 10 Kursi DPR RI Banten III
              </h3>
            </div>
            <p className="sim-table-sub" style={{ margin: '0.25rem 0 0' }}>
              Visualisasi kekuatan pembagi 10 kursi DPR RI secara dinamis mengikuti target perolehan suara PKB
            </p>
          </div>

          <div style={{ display: 'flex', gap: '1rem', alignItems: 'center', fontSize: '0.75rem', color: '#475569' }}>
            <div style={{ display: 'flex', alignItems: 'center', gap: '0.35rem' }}>
              <div style={{ width: '12px', height: '12px', borderRadius: '3px', background: 'linear-gradient(180deg, #10B981 0%, #0A5C36 100%)' }} />
              <span>Kursi PKB (#1 &amp; #2)</span>
            </div>
            <div style={{ display: 'flex', alignItems: 'center', gap: '0.35rem' }}>
              <div style={{ width: '12px', height: '12px', borderRadius: '3px', background: '#94A3B8' }} />
              <span>Kursi Partai Lain</span>
            </div>
            <div style={{ display: 'flex', alignItems: 'center', gap: '0.35rem' }}>
              <span style={{ color: '#0A5C36', fontWeight: 800 }}>
                Ambang Kursi 10: {thresholdVotes.toLocaleString('id-ID')}
              </span>
            </div>
          </div>
        </div>

        {/* Clean SVG Waterfall Container */}
        <div style={{ background: '#F8FAF9', borderRadius: '14px', border: '1px solid var(--mint-border)', padding: '1.25rem', overflowX: 'auto' }}>
          <svg viewBox="0 0 880 230" style={{ width: '100%', minWidth: '720px', height: '230px', overflow: 'visible' }}>
            <defs>
              <linearGradient id="pkbBarGrad" x1="0" y1="0" x2="0" y2="1">
                <stop offset="0%" stopColor="#10B981" />
                <stop offset="100%" stopColor="#0A5C36" />
              </linearGradient>
              <linearGradient id="otherBarGrad" x1="0" y1="0" x2="0" y2="1">
                <stop offset="0%" stopColor="#CBD5E1" />
                <stop offset="100%" stopColor="#94A3B8" />
              </linearGradient>
            </defs>

            {/* Threshold Line & Bars Scaled Dynamically */}
            {(() => {
              const maxBarVotes = Math.max(660000, ...allocatedSeats.map((s) => s.effectiveVotes));
              const yThreshold = 180 - (thresholdVotes / maxBarVotes) * 145;
              return (
                <>
                  <g>
                    <line
                      x1="25"
                      y1={yThreshold}
                      x2="865"
                      y2={yThreshold}
                      stroke="#0A5C36"
                      strokeWidth="1.5"
                      strokeDasharray="5 4"
                      opacity="0.8"
                    />
                    <rect
                      x="18"
                      y={yThreshold - 10}
                      width="90"
                      height="20"
                      rx="5"
                      fill="#0A5C36"
                    />
                    <text
                      x="63"
                      y={yThreshold + 3}
                      fill="#FFFFFF"
                      fontSize="8.5"
                      fontWeight="700"
                      textAnchor="middle"
                    >
                      Ambang: {(thresholdVotes / 1000).toFixed(0)}k
                    </text>
                  </g>

                  {allocatedSeats.map((seat, idx) => {
                    const barHeight = Math.max(18, (seat.effectiveVotes / maxBarVotes) * 145);
                    const xPos = 118 + idx * 74;
                    const yPos = 180 - barHeight;
                    const isPkb = seat.isPKB;
                    const isPkbSeat2 = isPkb && seat.seatOrderInParty === 2;

                    return (
                      <g key={idx} style={{ cursor: 'pointer' }}>
                        <text
                          x={xPos + 24}
                          y={yPos - 6}
                          textAnchor="middle"
                          fontSize="10"
                          fontWeight="700"
                          fill={isPkb ? '#0A5C36' : '#64748B'}
                          className="num-mono"
                        >
                          {(seat.effectiveVotes / 1000).toFixed(0)}k
                        </text>

                        <rect
                          x={xPos}
                          y={yPos}
                          width="48"
                          height={barHeight}
                          rx="6"
                          fill={isPkb ? 'url(#pkbBarGrad)' : 'url(#otherBarGrad)'}
                          style={{
                            filter: isPkb ? 'drop-shadow(0 4px 12px rgba(16, 185, 129, 0.35))' : 'none',
                            transition: 'all 0.3s ease',
                          }}
                        />

                        <text
                          x={xPos + 24}
                          y={172}
                          textAnchor="middle"
                          fontSize="9"
                          fontWeight="700"
                          fill="#FFFFFF"
                        >
                          ÷{seat.divisor}
                        </text>

                        <text
                          x={xPos + 24}
                          y={196}
                          textAnchor="middle"
                          fontSize="10"
                          fontWeight="700"
                          fill={isPkb ? '#0A5C36' : '#1E293B'}
                        >
                          #{seat.overallRank} {seat.partyShortName}
                        </text>
                        <text
                          x={xPos + 24}
                          y={210}
                          textAnchor="middle"
                          fontSize="8.5"
                          fill={isPkbSeat2 ? '#0A5C36' : '#94A3B8'}
                          fontWeight={isPkbSeat2 ? '700' : '400'}
                        >
                          {isPkbSeat2 ? '★ Kursi 2' : `Kursi ${seat.seatOrderInParty}`}
                        </text>
                      </g>
                    );
                  })}
                </>
              );
            })()}
          </svg>
        </div>
      </div>

      {/* ====================================================================
          3. TABEL ALOKASI 10 KURSI RESMI
          ==================================================================== */}
      <div className="sim-table-card">
        <div className="sim-table-header">
          <div>
            <h3 className="sim-table-title">Tabel Alokasi 10 Kursi DPR RI Dapil Banten III</h3>
            <p className="sim-table-sub">
              Urutan berdasarkan perolehan suara pembagi tertinggi secara berurutan
            </p>
          </div>
          <div className="sim-table-badge">
            <span>Ambang Kursi ke-10: <strong>{thresholdVotes.toLocaleString('id-ID')}</strong></span>
          </div>
        </div>

        <div className="mint-table-scroll">
        <table className="sim-data-table">
          <thead>
            <tr>
              <th style={{ width: '60px' }}>Rank</th>
              <th>Partai Politik</th>
              <th>Alokasi Kursi Partai</th>
              <th>Pembagi</th>
              <th style={{ textAlign: 'right' }}>Total Suara Partai</th>
              <th style={{ textAlign: 'right' }}>Suara Pembagi Efektif</th>
              <th style={{ textAlign: 'center' }}>Status Kursi</th>
            </tr>
          </thead>
          <tbody>
            {(showAllSeats ? allocatedSeats : allocatedSeats.slice(0, 5)).map((seat) => {
              const isPkb = seat.isPKB;
              const isPkbSeat2 = isPkb && seat.seatOrderInParty === 2;

              return (
                <tr
                  key={`${seat.partyId}-${seat.seatOrderInParty}`}
                  className={`${isPkb ? 'pkb-row' : ''} ${isPkbSeat2 ? 'pkb-seat2-row' : ''}`}
                >
                  <td>
                    <span className={`rank-badge ${seat.overallRank <= 3 ? 'top' : ''}`}>
                      #{seat.overallRank}
                    </span>
                  </td>
                  <td>
                    <div className="party-cell">
                      <span className="party-dot" style={{ backgroundColor: seat.color }} />
                      <span className="party-name">{seat.partyName}</span>
                    </div>
                  </td>
                  <td>
                    <span className="seat-order-tag">
                      Kursi ke-{seat.seatOrderInParty}
                    </span>
                  </td>
                  <td>
                    <span className="divisor-tag">÷ {seat.divisor}</span>
                  </td>
                  <td style={{ textAlign: 'right' }}>
                    <span className="num-mono">
                      {(baselineParties.find((p) => p.id === seat.partyId)?.currentVotes || 0).toLocaleString('id-ID')}
                    </span>
                  </td>
                  <td style={{ textAlign: 'right' }}>
                    <span className="num-mono bold" style={{ color: isPkb ? '#0A5C36' : 'inherit' }}>
                      {seat.effectiveVotes.toLocaleString('id-ID')}
                    </span>
                  </td>
                  <td style={{ textAlign: 'center' }}>
                    {isPkb ? (
                      <span className={`status-pill ${isPkbSeat2 ? 'seat-two' : 'seat-one'}`}>
                        {isPkbSeat2 ? '★ Kursi ke-2 Aman' : '✓ Kursi ke-1 Aman'}
                      </span>
                    ) : (
                      <span className="status-pill regular">Teralokasi</span>
                    )}
                  </td>
                </tr>
              );
            })}
          </tbody>
        </table>
        </div>

        <div style={{ display: 'flex', justifyContent: 'center', padding: '0.85rem', borderTop: '1px solid var(--mint-border)', background: 'var(--mint-bg-subtle)' }}>
          <button
            className="mint-btn-secondary"
            onClick={() => setShowAllSeats(!showAllSeats)}
            style={{ fontSize: '0.8rem', padding: '0.45rem 1.15rem' }}
          >
            <span>{showAllSeats ? 'Tampilkan Lebih Ringkas (5 Kursi Teratas) ▲' : `Lihat Seluruh 10 Kursi Alokasi (${allocatedSeats.length}) ▼`}</span>
          </button>
        </div>
      </div>

      {/* 4. Strategi Target Suara Harian & Doktrin Lapangan (Collapsible Container) */}
      <div style={{ marginTop: '1.25rem' }}>
        <div
          style={{
            background: '#FFFFFF',
            border: '1px solid var(--mint-border)',
            borderRadius: '16px',
            padding: '1.1rem 1.4rem',
            boxShadow: 'var(--mint-shadow-card)',
            display: 'flex',
            alignItems: 'center',
            justifyContent: 'space-between',
            flexWrap: 'wrap',
            gap: '1rem',
          }}
        >
          <div style={{ display: 'flex', alignItems: 'center', gap: '0.85rem' }}>
            <div
              style={{
                width: '38px',
                height: '38px',
                borderRadius: '10px',
                background: '#E8F5EE',
                display: 'flex',
                alignItems: 'center',
                justifyContent: 'center',
                flexShrink: 0,
              }}
            >
              <Calculator size={18} color="#0A5C36" />
            </div>
            <div>
              <div style={{ fontSize: '0.95rem', fontWeight: 800, color: 'var(--mint-text-main)' }}>
                Target Kuota Harian &amp; Doktrin Eliminasi Kursi 10
              </div>
              <div style={{ fontSize: '0.775rem', color: 'var(--mint-text-muted)', marginTop: '2px' }}>
                Defisit Bersih: <strong style={{ color: '#0A5C36' }}>{Math.max(0, targetVotesSetting - pkbSimulatedVotes).toLocaleString('id-ID')} Suara</strong> ·
                Wajib: <strong style={{ color: '#0A5C36' }}>{Math.ceil(Math.max(0, targetVotesSetting - pkbSimulatedVotes) / 782)} NIK KK / Hari</strong> ·
                Ambang Geser: <strong>&gt; 178.334</strong>
              </div>
            </div>
          </div>

          <button
            className="mint-btn-secondary"
            onClick={() => setShowDoktrinDetails(!showDoktrinDetails)}
            style={{ fontSize: '0.8rem', padding: '0.45rem 1rem' }}
          >
            <span>{showDoktrinDetails ? 'Tutup Rincian Doktrin ▲' : 'Buka Rincian Kalkulasi & Doktrin ▼'}</span>
          </button>
        </div>

        {showDoktrinDetails && (
          <div style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fit, minmax(320px, 1fr))', gap: '1.25rem', marginTop: '1rem', animation: 'mintFadeInUp 0.3s ease both' }}>
            {/* Card 1: Kalkulasi Kuota Lapangan */}
            <div style={{ background: '#FFFFFF', border: '1px solid var(--mint-border)', borderRadius: '20px', padding: '1.5rem', boxShadow: 'var(--mint-shadow-card)', display: 'flex', flexDirection: 'column', gap: '1rem' }}>
              <div style={{ display: 'flex', alignItems: 'center', gap: '0.6rem' }}>
                <div style={{ width: '36px', height: '36px', borderRadius: '10px', background: '#E8F5EE', display: 'flex', alignItems: 'center', justifyContent: 'center' }}>
                  <Calculator size={18} color="#0A5C36" />
                </div>
                <div>
                  <h4 style={{ margin: 0, fontSize: '1rem', color: 'var(--mint-text-main)', fontWeight: 800 }}>
                    Kalkulasi Kuota Harian (Target 2 Kursi)
                  </h4>
                  <span style={{ fontSize: '0.75rem', color: 'var(--mint-text-muted)' }}>
                    Target Eksekutif: 540.000 Suara Sah Banten III
                  </span>
                </div>
              </div>

              <div style={{ display: 'flex', flexDirection: 'column', gap: '0.75rem' }}>
                <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', padding: '0.6rem 0.85rem', background: '#F8FAF9', borderRadius: '10px', border: '1px solid var(--mint-border)' }}>
                  <span style={{ fontSize: '0.8rem', color: '#64748B' }}>Defisit Bersih Wajib Ditutup:</span>
                  <span className="num-mono bold" style={{ fontSize: '0.95rem', color: '#0A5C36' }}>
                    {Math.max(0, 540000 - pkbSimulatedVotes).toLocaleString('id-ID')} Suara
                  </span>
                </div>

                <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', padding: '0.6rem 0.85rem', background: '#F8FAF9', borderRadius: '10px', border: '1px solid var(--mint-border)' }}>
                  <span style={{ fontSize: '0.8rem', color: '#64748B' }}>Sisa Waktu Menuju Pemilu:</span>
                  <span className="num-mono bold" style={{ fontSize: '0.95rem', color: '#1E293B' }}>
                    782 Hari (Fase 1 Infiltrasi)
                  </span>
                </div>

                <div style={{ background: '#E8F5EE', border: '1px solid rgba(10, 92, 54, 0.25)', borderRadius: '12px', padding: '1rem', display: 'flex', justifyContent: 'space-between', alignItems: 'center' }}>
                  <div>
                    <span style={{ fontSize: '0.725rem', fontWeight: 800, color: '#0A5C36', letterSpacing: '0.02em' }}>
                      Kuota Wajib Akuisisi Harian
                    </span>
                    <div style={{ fontSize: '1.45rem', fontWeight: 900, color: '#064E3B', fontFamily: 'var(--mint-font-mono)', marginTop: '0.2rem' }}>
                      {Math.ceil(Math.max(0, 540000 - pkbSimulatedVotes) / 782)} NIK KK / Hari
                    </div>
                  </div>
                  <span className="status-pill" style={{ background: '#0A5C36', color: '#FFF', fontSize: '0.7rem' }}>
                    Target Realistis
                  </span>
                </div>
              </div>

              <p style={{ margin: 0, fontSize: '0.725rem', color: '#64748B', lineHeight: 1.45 }}>
                *Setiap 1 Kepala Keluarga (KK) tertutup via Warung Mitra bernilai rata-rata <strong>2.8 suara sah</strong> (Household Clustering).
              </p>
            </div>

            {/* Card 2: Doktrin Titik Crossover Kursi ke-10 */}
            <div style={{ background: '#FFFFFF', border: '1px solid var(--mint-border)', borderRadius: '20px', padding: '1.5rem', boxShadow: 'var(--mint-shadow-card)', display: 'flex', flexDirection: 'column', gap: '1rem' }}>
              <div style={{ display: 'flex', alignItems: 'center', gap: '0.6rem' }}>
                <div style={{ width: '36px', height: '36px', borderRadius: '10px', background: '#EFF6FF', display: 'flex', alignItems: 'center', justifyContent: 'center' }}>
                  <Info size={18} color="#2563EB" />
                </div>
                <div>
                  <h4 style={{ margin: 0, fontSize: '1rem', color: 'var(--mint-text-main)', fontWeight: 800 }}>
                    Doktrin Titik Crossover Kursi ke-10
                  </h4>
                  <span style={{ fontSize: '0.75rem', color: 'var(--mint-text-muted)' }}>
                    Target Penggusuran Ambang Terbawah (Marinus Gea / PDI-P)
                  </span>
                </div>
              </div>

              <p style={{ margin: 0, fontSize: '0.825rem', color: '#334155', lineHeight: 1.55 }}>
                Kursi ke-10 DPR RI Dapil Banten III Pemilu 2024 diamankan oleh PDI-P (Kursi ke-2) dengan angka pembagi <strong>178.334 suara</strong>. Untuk merebut kursi tersebut secara matematis, total perolehan PKB harus melampaui <strong>535.002 suara sah</strong>:
              </p>

              <div style={{ background: '#064E3B', borderRadius: '12px', padding: '1rem', border: '1px solid rgba(16, 185, 129, 0.4)' }}>
                <div style={{ fontSize: '0.725rem', color: '#A7F3D0', fontWeight: 700, letterSpacing: '0.02em', marginBottom: '0.35rem' }}>
                  Formula Eliminasi Kursi 10:
                </div>
                <div style={{ fontFamily: 'var(--mint-font-mono)', fontSize: '0.875rem', fontWeight: 800, color: '#34D399', lineHeight: 1.4 }}>
                  V_PKB ÷ 3 = 540.000 ÷ 3 = 180.000 &gt; 178.334
                </div>
                <div style={{ fontSize: '0.725rem', color: '#D1FAE5', marginTop: '0.4rem' }}>
                  ➔ Status: Kursi ke-10 PDI-P resmi tergeser ke PKB Kursi ke-2.
                </div>
              </div>
            </div>
          </div>
        )}
      </div>
    </div>
  );
};
