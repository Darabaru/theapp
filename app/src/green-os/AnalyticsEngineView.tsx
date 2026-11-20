import React, { useState } from 'react';
import { Cpu, Layers, SlidersHorizontal, TrendingUp, PieChart } from 'lucide-react';

interface RetentionPoint {
  day: number;
  label: string;
  milestone: string;
  darabaru: number;
  conventional: number;
}

const RETENTION_POINTS: RetentionPoint[] = [
  {
    day: 1,
    label: 'Hari 1',
    milestone: 'Penebusan Sembako Warung Mitra',
    darabaru: 94,
    conventional: 82,
  },
  {
    day: 3,
    label: 'Hari 3',
    milestone: 'Kontak Kader & Verifikasi KK',
    darabaru: 92,
    conventional: 58,
  },
  {
    day: 7,
    label: 'Hari 7',
    milestone: 'Follow-up WhatsApp Khidmah',
    darabaru: 91,
    conventional: 34,
  },
  {
    day: 10,
    label: 'Hari 10',
    milestone: 'Penguatan Simpul Majelis',
    darabaru: 89,
    conventional: 22,
  },
  {
    day: 14,
    label: 'Hari 14',
    milestone: 'Kunjungan Posyandu & Silaturahmi',
    darabaru: 88,
    conventional: 18,
  },
];

interface TandemSlice {
  id: string;
  region: string;
  dapilNote: string;
  votes: number;
  pct: number;
  color: string;
}

const TANDEM_SLICES: TandemSlice[] = [
  {
    id: 'kab',
    region: 'Kabupaten Tangerang',
    dapilNote: 'Dapil Banten B (Kelapa Dua, Curug, Pasar Kemis)',
    votes: 16800,
    pct: 43.6,
    color: '#0A5C36',
  },
  {
    id: 'kota',
    region: 'Kota Tangerang',
    dapilNote: 'Dapil Banten C (Cipondoh, Pinang, Karang Tengah)',
    votes: 12900,
    pct: 33.5,
    color: '#10B981',
  },
  {
    id: 'tangsel',
    region: 'Kota Tangerang Selatan',
    dapilNote: 'Dapil Banten D (Pondok Aren, Ciputat, Pamulang)',
    votes: 8800,
    pct: 22.9,
    color: '#6EE7B7',
  },
];

function formatMiliar(rupiah: number): string {
  const m = rupiah / 1_000_000_000;
  return `Rp ${m.toFixed(1).replace('.', ',')} Miliar`;
}

export const AnalyticsEngineView: React.FC = () => {
  const [targetVotes, setTargetVotes] = useState<number>(540000);
  const [activeDayIndex, setActiveDayIndex] = useState<number>(4);
  const [hoveredTandemId, setHoveredTandemId] = useState<string | null>(null);
  const [showTimeline, setShowTimeline] = useState<boolean>(false);
  const [showTandem, setShowTandem] = useState<boolean>(false);

  // Calculator math
  const darabaruCpv = 52400;
  const conventionalCpv = 150000;
  const darabaruCost = targetVotes * darabaruCpv;
  const conventionalCost = targetVotes * conventionalCpv;
  const savings = conventionalCost - darabaruCost;
  const efficiencyPct = ((savings / conventionalCost) * 100).toFixed(1).replace('.', ',');
  const maxScaleCost = 600000 * conventionalCpv;
  const darabaruBarPct = Math.max(6, (darabaruCost / maxScaleCost) * 100);
  const conventionalBarPct = Math.max(12, (conventionalCost / maxScaleCost) * 100);

  // Retention curve coordinate mapping inside viewBox="0 0 600 240"
  const chartLeft = 58;
  const chartRight = 562;
  const chartTop = 26;
  const chartBottom = 192;
  const getX = (day: number) => chartLeft + ((day - 1) / 13) * (chartRight - chartLeft);
  const getY = (pct: number) => chartBottom - (pct / 100) * (chartBottom - chartTop);

  const buildSmoothPath = (pts: { x: number; y: number }[]) => {
    if (pts.length === 0) return '';
    let d = `M ${pts[0].x} ${pts[0].y}`;
    for (let i = 0; i < pts.length - 1; i++) {
      const p0 = pts[i];
      const p1 = pts[i + 1];
      const cx = (p0.x + p1.x) / 2;
      d += ` C ${cx} ${p0.y}, ${cx} ${p1.y}, ${p1.x} ${p1.y}`;
    }
    return d;
  };

  const darabaruCoords = RETENTION_POINTS.map((p) => ({ x: getX(p.day), y: getY(p.darabaru) }));
  const convCoords = RETENTION_POINTS.map((p) => ({ x: getX(p.day), y: getY(p.conventional) }));
  const darabaruPath = buildSmoothPath(darabaruCoords);
  const convPath = buildSmoothPath(convCoords);
  const darabaruArea = `${darabaruPath} L ${darabaruCoords[darabaruCoords.length - 1].x} ${chartBottom} L ${darabaruCoords[0].x} ${chartBottom} Z`;
  const activePoint = RETENTION_POINTS[activeDayIndex] || RETENTION_POINTS[4];

  // Donut chart geometry inside viewBox="0 0 220 220"
  const donutRadius = 74;
  const donutCircumference = 2 * Math.PI * donutRadius;
  const totalTandem = TANDEM_SLICES.reduce((acc, s) => acc + s.votes, 0);
  let cumulativePct = 0;
  const activeTandemSlice = hoveredTandemId
    ? TANDEM_SLICES.find((s) => s.id === hoveredTandemId) || null
    : null;

  return (
    <div className="sainte-simulator-wrapper">
      {/* 1. HEADER & 3 CORE KPI STRIP */}
      <div className="sim-header-card">
        <div className="sim-header-top">
          <div>
            <div className="sim-kicker">Analitik Prediktif &amp; Optimasi Biaya Kampanye</div>
            <h2 className="sim-title">Analisis Efisiensi Biaya (CPV) &amp; Siklus Kognitif</h2>
            <p className="sim-subtitle">
              Perbandingan interaktif Cost Per Vote, retensi kognitif pemilih 14 hari, dan kontribusi suara tandem DPRD Dapil Banten III.
            </p>
          </div>
        </div>

        <div style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fit, minmax(230px, 1fr))', gap: '1rem' }}>
          <div style={{ background: '#E8F5EE', border: '1px solid rgba(10, 92, 54, 0.2)', borderRadius: '14px', padding: '1rem 1.15rem' }}>
            <span style={{ fontSize: '0.75rem', fontWeight: 700, color: '#0A5C36' }}>Cost Per Vote DaraBaru (Riil)</span>
            <div style={{ fontSize: '1.65rem', fontWeight: 800, fontFamily: 'var(--mint-font-mono)', color: '#073D24', marginTop: '0.2rem' }}>
              Rp 52.400 <span style={{ fontSize: '0.78rem', fontWeight: 600 }}>/ Suara</span>
            </div>
            <span style={{ fontSize: '0.75rem', color: '#166534' }}>
              Hemat 65,1% vs konvensional · Rasio KK 1 : 2,82
            </span>
          </div>

          <div style={{ background: '#F8FAF9', border: '1px solid var(--mint-border)', borderRadius: '14px', padding: '1rem 1.15rem' }}>
            <span style={{ fontSize: '0.75rem', fontWeight: 700, color: '#64748B' }}>Siklus Retensi Kognitif</span>
            <div style={{ fontSize: '1.65rem', fontWeight: 800, fontFamily: 'var(--mint-font-mono)', color: '#0A5C36', marginTop: '0.2rem' }}>
              14 Hari <span style={{ fontSize: '0.78rem', fontWeight: 600 }}>Terjaga</span>
            </div>
            <span style={{ fontSize: '0.75rem', color: '#64748B' }}>
              Sentuhan berulang mempertahankan P_vote &gt; 85%
            </span>
          </div>

          <div style={{ background: '#F8FAF9', border: '1px solid var(--mint-border)', borderRadius: '14px', padding: '1rem 1.15rem' }}>
            <span style={{ fontSize: '0.75rem', fontWeight: 700, color: '#64748B' }}>Kontribusi Tandem DPRD</span>
            <div style={{ fontSize: '1.65rem', fontWeight: 800, fontFamily: 'var(--mint-font-mono)', color: '#0A5C36', marginTop: '0.2rem' }}>
              +38.500 <span style={{ fontSize: '0.78rem', fontWeight: 600 }}>Suara</span>
            </div>
            <span style={{ fontSize: '0.75rem', color: '#64748B' }}>
              Efek kohesi caleg DPRD Kab/Kota &amp; Provinsi
            </span>
          </div>
        </div>
      </div>

      {/* 2. MODULE 1: KALKULATOR & PERBANDINGAN CPV & PENGHEMATAN ANGGARAN */}
      <div className="sim-table-card" style={{ padding: '1.4rem 1.5rem' }}>
        <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'flex-start', flexWrap: 'wrap', gap: '1rem' }}>
          <div>
            <div style={{ display: 'flex', alignItems: 'center', gap: '0.5rem' }}>
              <SlidersHorizontal size={17} color="#0A5C36" />
              <h3 className="sim-table-title" style={{ margin: 0 }}>
                Kalkulator Perbandingan CPV &amp; Penghematan Anggaran
              </h3>
            </div>
            <p className="sim-table-sub" style={{ margin: '0.2rem 0 0' }}>
              Geser target perolehan suara sah untuk membandingkan kebutuhan biaya DaraBaru (Rp 52.400) vs metode konvensional (Rp 150.000).
            </p>
          </div>

          <div className="sim-presets">
            {[
              { label: '250k Suara', val: 250000 },
              { label: '400k Suara', val: 400000 },
              { label: '540k (Target)', val: 540000 },
            ].map((p) => (
              <button
                key={p.val}
                type="button"
                className={`sim-preset-btn ${targetVotes === p.val ? 'active' : ''}`}
                onClick={() => setTargetVotes(p.val)}
              >
                {p.label}
              </button>
            ))}
          </div>
        </div>

        {/* Interactive Slider Control */}
        <div className="sim-control-box" style={{ padding: '1rem 1.2rem' }}>
          <div className="sim-slider-labels">
            <span className="sim-label">Simulasi Target Suara Sah Terkunci</span>
            <div className="sim-val-display">
              <span className="sim-mono-big" style={{ fontSize: '1.45rem' }}>
                {targetVotes.toLocaleString('id-ID')}
              </span>
              <span className="sim-unit">Suara</span>
            </div>
          </div>

          <input
            type="range"
            aria-label="Simulasi Target Suara Sah"
            min={100000}
            max={600000}
            step={10000}
            value={targetVotes}
            onChange={(e) => setTargetVotes(Number(e.target.value))}
            className="sim-range-input"
          />

          <div className="sim-slider-ticks">
            <span>100.000</span>
            <span>300.000</span>
            <span className="tick-target">540.000 (Target 2 Kursi)</span>
            <span>600.000</span>
          </div>
        </div>

        {/* Side-by-Side Comparison Bars + Emerald Savings Highlight */}
        <div style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fit, minmax(290px, 1fr))', gap: '1.15rem', alignItems: 'center' }}>
          <div style={{ display: 'flex', flexDirection: 'column', gap: '0.9rem' }}>
            {/* Bar 1: DaraBaru */}
            <div style={{ display: 'flex', flexDirection: 'column', gap: '0.35rem' }}>
              <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'baseline', gap: '0.5rem' }}>
                <span style={{ fontSize: '0.8rem', fontWeight: 700, color: '#064E3B' }}>
                  Ekosistem DaraBaru (Rp 52.400 / suara)
                </span>
                <span className="num-mono bold" style={{ color: '#0A5C36', fontSize: '0.9rem' }}>
                  {formatMiliar(darabaruCost)}
                </span>
              </div>
              <div style={{ height: '24px', background: '#F1F5F9', borderRadius: '8px', overflow: 'hidden', padding: '2px' }}>
                <div
                  style={{
                    width: `${darabaruBarPct}%`,
                    height: '100%',
                    borderRadius: '6px',
                    background: 'linear-gradient(90deg, #0A5C36 0%, #10B981 100%)',
                    transition: 'width 0.25s ease',
                  }}
                />
              </div>
            </div>

            {/* Bar 2: Konvensional */}
            <div style={{ display: 'flex', flexDirection: 'column', gap: '0.35rem' }}>
              <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'baseline', gap: '0.5rem' }}>
                <span style={{ fontSize: '0.8rem', fontWeight: 700, color: '#9F1239' }}>
                  Kampanye Konvensional (Rp 150.000 / suara)
                </span>
                <span className="num-mono bold" style={{ color: '#BE123C', fontSize: '0.9rem' }}>
                  {formatMiliar(conventionalCost)}
                </span>
              </div>
              <div style={{ height: '24px', background: '#F1F5F9', borderRadius: '8px', overflow: 'hidden', padding: '2px' }}>
                <div
                  style={{
                    width: `${conventionalBarPct}%`,
                    height: '100%',
                    borderRadius: '6px',
                    background: 'linear-gradient(90deg, #E11D48 0%, #FB7185 100%)',
                    transition: 'width 0.25s ease',
                  }}
                />
              </div>
            </div>
          </div>

          {/* Savings Highlight Card */}
          <div
            style={{
              background: 'linear-gradient(135deg, #E8F5EE 0%, #D1FAE5 100%)',
              border: '1px solid rgba(10, 92, 54, 0.22)',
              borderRadius: '16px',
              padding: '1.15rem 1.25rem',
              display: 'flex',
              flexDirection: 'column',
              gap: '0.35rem',
            }}
          >
            <span style={{ fontSize: '0.75rem', fontWeight: 700, color: '#065F46' }}>
              Potensi Penghematan Anggaran Terstruktur
            </span>
            <div style={{ fontSize: '1.45rem', fontWeight: 800, fontFamily: 'var(--mint-font-mono)', color: '#073D24' }}>
              Hemat {formatMiliar(savings)}
            </div>
            <div style={{ fontSize: '0.8rem', fontWeight: 700, color: '#0A5C36' }}>
              Efisiensi Biaya {efficiencyPct}% untuk {targetVotes.toLocaleString('id-ID')} suara sah
            </div>
            <p style={{ margin: '0.2rem 0 0', fontSize: '0.74rem', color: '#166534', lineHeight: 1.45 }}>
              Anggaran dialokasikan menjadi aset Warung Mitra &amp; Posyandu berulang, bukan belanja transaksional satu kali.
            </p>
          </div>
        </div>
      </div>

      {/* 3. MODULE 2 & 3: 2-COLUMN CHARTS ROW */}
      <div className="analytics-charts-grid">
        {/* LEFT: KURVA RETENSI KOGNITIF 14 HARI (SVG LINE/AREA CHART) */}
        <div className="sim-table-card" style={{ padding: '1.35rem' }}>
          <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'flex-start', flexWrap: 'wrap', gap: '0.6rem' }}>
            <div>
              <div style={{ display: 'flex', alignItems: 'center', gap: '0.45rem' }}>
                <TrendingUp size={17} color="#0A5C36" />
                <h3 className="sim-table-title" style={{ margin: 0 }}>
                  Kurva Retensi Kognitif 14 Hari
                </h3>
              </div>
              <p className="sim-table-sub" style={{ margin: '0.2rem 0 0' }}>
                Perbandingan daya ingat &amp; loyalitas pemilih antara sentuhan berlapis DaraBaru dan pola satu kali.
              </p>
            </div>

            <div style={{ display: 'flex', gap: '0.75rem', fontSize: '0.72rem', color: '#475569' }}>
              <span style={{ display: 'inline-flex', alignItems: 'center', gap: '4px' }}>
                <span style={{ width: '10px', height: '3px', background: '#0A5C36', borderRadius: '2px' }} /> DaraBaru
              </span>
              <span style={{ display: 'inline-flex', alignItems: 'center', gap: '4px' }}>
                <span style={{ width: '10px', height: '2px', borderTop: '2px dashed #DC2626' }} /> Konvensional
              </span>
            </div>
          </div>

          <div
            style={{
              background: '#F8FAF9',
              borderRadius: '14px',
              border: '1px solid var(--mint-border)',
              padding: '0.75rem',
            }}
          >
            <svg viewBox="0 0 600 240" style={{ width: '100%', height: 'auto', display: 'block' }}>
              <defs>
                <linearGradient id="darabaruRetentionFill" x1="0" y1="0" x2="0" y2="1">
                  <stop offset="0%" stopColor="#10B981" stopOpacity="0.28" />
                  <stop offset="100%" stopColor="#10B981" stopOpacity="0.02" />
                </linearGradient>
              </defs>

              {/* Horizontal Grid Lines */}
              {[20, 40, 60, 80, 100].map((val) => {
                const y = getY(val);
                return (
                  <g key={val}>
                    <line x1={chartLeft} y1={y} x2={chartRight} y2={y} stroke="#E2E8F0" strokeWidth="1" />
                    <text x={chartLeft - 10} y={y + 3} textAnchor="end" fontSize="10" fill="#94A3B8" fontFamily="monospace">
                      {val}%
                    </text>
                  </g>
                );
              })}

              {/* 85% Safe Retention Threshold */}
              <line
                x1={chartLeft}
                y1={getY(85)}
                x2={chartRight}
                y2={getY(85)}
                stroke="#059669"
                strokeWidth="1.2"
                strokeDasharray="4 4"
              />
              <text x={chartRight - 4} y={getY(85) + 14} textAnchor="end" fontSize="9.5" fontWeight="700" fill="#056835">
                Ambang Aman P_vote 85%
              </text>

              {/* DaraBaru Area & Curve */}
              <path d={darabaruArea} fill="url(#darabaruRetentionFill)" />
              <path d={darabaruPath} fill="none" stroke="#0A5C36" strokeWidth="3" strokeLinecap="round" />

              {/* Conventional Decay Curve */}
              <path d={convPath} fill="none" stroke="#DC2626" strokeWidth="2.4" strokeDasharray="6 4" strokeLinecap="round" />

              {/* Interactive Milestone Dots */}
              {RETENTION_POINTS.map((pt, idx) => {
                const px = getX(pt.day);
                const yD = getY(pt.darabaru);
                const yC = getY(pt.conventional);
                const isSelected = activeDayIndex === idx;

                return (
                  <g
                    key={pt.day}
                    style={{ cursor: 'pointer' }}
                    onMouseEnter={() => setActiveDayIndex(idx)}
                    onClick={() => setActiveDayIndex(idx)}
                  >
                    {isSelected && (
                      <line
                        x1={px}
                        y1={chartTop}
                        x2={px}
                        y2={chartBottom}
                        stroke="rgba(10, 92, 54, 0.25)"
                        strokeWidth="1.5"
                      />
                    )}
                    <circle
                      cx={px}
                      cy={yC}
                      r={isSelected ? 5.5 : 4}
                      fill="#FFFFFF"
                      stroke="#DC2626"
                      strokeWidth="2.2"
                    />
                    <circle
                      cx={px}
                      cy={yD}
                      r={isSelected ? 7 : 5}
                      fill={isSelected ? '#0A5C36' : '#FFFFFF'}
                      stroke="#0A5C36"
                      strokeWidth="2.5"
                    />
                    <text
                      x={px}
                      y={chartBottom + 20}
                      textAnchor="middle"
                      fontSize="10.5"
                      fontWeight={isSelected ? '700' : '500'}
                      fill={isSelected ? '#0A5C36' : '#64748B'}
                    >
                      {pt.label}
                    </text>
                  </g>
                );
              })}
            </svg>

            {/* Active Milestone Readout */}
            <div
              style={{
                marginTop: '0.5rem',
                background: '#FFFFFF',
                border: '1px solid var(--mint-border)',
                borderRadius: '10px',
                padding: '0.6rem 0.85rem',
                display: 'flex',
                justifyContent: 'space-between',
                alignItems: 'center',
                flexWrap: 'wrap',
                gap: '0.5rem',
                fontSize: '0.78rem',
              }}
            >
              <div>
                <strong style={{ color: '#0A5C36' }}>{activePoint.label}</strong> · {activePoint.milestone}
              </div>
              <div className="num-mono bold" style={{ color: '#0F172A' }}>
                DaraBaru <span style={{ color: '#0A5C36' }}>{activePoint.darabaru}%</span> vs Konvensional{' '}
                <span style={{ color: '#DC2626' }}>{activePoint.conventional}%</span> (Selisih +
                {activePoint.darabaru - activePoint.conventional}%)
              </div>
            </div>
          </div>

          {/* Collapsible Protocol Details */}
          <div className="tactical-sub-card" style={{ padding: '0.85rem 1rem' }}>
            <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', gap: '0.5rem' }}>
              <div style={{ display: 'flex', alignItems: 'center', gap: '0.45rem', fontWeight: 700, fontSize: '0.84rem', color: '#0F172A' }}>
                <Cpu size={15} color="#0A5C36" />
                <span>Detail Protokol Retensi Kognitif</span>
              </div>
              <button
                type="button"
                className="mint-btn-secondary"
                onClick={() => setShowTimeline((v) => !v)}
                style={{ fontSize: '0.74rem', padding: '0.28rem 0.65rem' }}
              >
                {showTimeline ? 'Tutup Rincian ▲' : 'Buka Rincian ▼'}
              </button>
            </div>

            {showTimeline && (
              <div style={{ display: 'flex', flexDirection: 'column', gap: '0.45rem', marginTop: '0.75rem' }}>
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
                  <span className="val-mono bold">Kunjungan Meja Timbang &amp; Posyandu Kader</span>
                </div>
                <div className="tactical-stat-row highlight">
                  <span className="label">Hasil Kognitif:</span>
                  <span className="val-mono bold green">Retensi Loyalitas P_vote &gt; 85%</span>
                </div>
              </div>
            )}
          </div>
        </div>

        {/* RIGHT: DIAGRAM KONTRIBUSI TANDEM DPRD (SVG DONUT CHART) */}
        <div className="sim-table-card" style={{ padding: '1.35rem' }}>
          <div>
            <div style={{ display: 'flex', alignItems: 'center', gap: '0.45rem' }}>
              <PieChart size={17} color="#0A5C36" />
              <h3 className="sim-table-title" style={{ margin: 0 }}>
                Diagram Kontribusi Tandem DPRD
              </h3>
            </div>
            <p className="sim-table-sub" style={{ margin: '0.2rem 0 0' }}>
              Distribusi +38.500 suara tambahan hasil sinergi tandem DPRD &amp; DPR RI.
            </p>
          </div>

          <div
            style={{
              background: '#F8FAF9',
              borderRadius: '14px',
              border: '1px solid var(--mint-border)',
              padding: '1rem',
              display: 'flex',
              flexDirection: 'column',
              alignItems: 'center',
              gap: '0.9rem',
            }}
          >
            {/* Donut SVG */}
            <div style={{ position: 'relative', width: '196px', height: '196px' }}>
              <svg viewBox="0 0 220 220" width="196" height="196">
                <circle cx="110" cy="110" r={donutRadius} fill="none" stroke="#E2E8F0" strokeWidth="26" />
                {TANDEM_SLICES.map((slice) => {
                  const segmentFraction = slice.votes / totalTandem;
                  const segmentLength = donutCircumference * segmentFraction;
                  const dashOffset = donutCircumference * (0.25 - cumulativePct);
                  cumulativePct += segmentFraction;
                  const isHovered = hoveredTandemId === slice.id;

                  return (
                    <circle
                      key={slice.id}
                      cx="110"
                      cy="110"
                      r={donutRadius}
                      fill="none"
                      stroke={slice.color}
                      strokeWidth={isHovered ? 31 : 26}
                      strokeDasharray={`${segmentLength - 2} ${donutCircumference}`}
                      strokeDashoffset={dashOffset}
                      style={{ cursor: 'pointer', transition: 'stroke-width 0.18s ease' }}
                      onMouseEnter={() => setHoveredTandemId(slice.id)}
                      onMouseLeave={() => setHoveredTandemId(null)}
                    />
                  );
                })}
              </svg>

              {/* Center Hole Readout */}
              <div
                style={{
                  position: 'absolute',
                  inset: 0,
                  display: 'flex',
                  flexDirection: 'column',
                  alignItems: 'center',
                  justifyContent: 'center',
                  textAlign: 'center',
                  pointerEvents: 'none',
                  padding: '0 1rem',
                }}
              >
                <span style={{ fontSize: '0.7rem', fontWeight: 600, color: '#64748B' }}>
                  {activeTandemSlice ? activeTandemSlice.region.replace('Kota ', '') : 'Suara Tandem'}
                </span>
                <span className="num-mono bold" style={{ fontSize: '1.35rem', color: '#0A5C36', lineHeight: 1.15 }}>
                  +{(activeTandemSlice ? activeTandemSlice.votes : totalTandem).toLocaleString('id-ID')}
                </span>
                {activeTandemSlice && (
                  <span style={{ fontSize: '0.7rem', fontWeight: 700, color: '#056835' }}>
                    {activeTandemSlice.pct.toFixed(1).replace('.', ',')}% porsi
                  </span>
                )}
              </div>
            </div>

            {/* Legend Breakdown Rows */}
            <div style={{ width: '100%', display: 'flex', flexDirection: 'column', gap: '0.45rem' }}>
              {TANDEM_SLICES.map((slice) => {
                const isHovered = hoveredTandemId === slice.id;
                return (
                  <div
                    key={slice.id}
                    onMouseEnter={() => setHoveredTandemId(slice.id)}
                    onMouseLeave={() => setHoveredTandemId(null)}
                    style={{
                      display: 'flex',
                      justifyContent: 'space-between',
                      alignItems: 'center',
                      padding: '0.45rem 0.65rem',
                      borderRadius: '10px',
                      background: isHovered ? '#E8F5EE' : '#FFFFFF',
                      border: isHovered ? '1px solid rgba(10, 92, 54, 0.25)' : '1px solid var(--mint-border)',
                      cursor: 'pointer',
                      fontSize: '0.78rem',
                      transition: 'all 0.15s ease',
                    }}
                  >
                    <div style={{ display: 'flex', alignItems: 'center', gap: '0.45rem' }}>
                      <span style={{ width: '10px', height: '10px', borderRadius: '3px', background: slice.color, flexShrink: 0 }} />
                      <span style={{ fontWeight: 600, color: '#0F172A' }}>{slice.region}</span>
                    </div>
                    <div style={{ display: 'flex', alignItems: 'center', gap: '0.5rem' }}>
                      <span className="num-mono bold" style={{ color: '#0A5C36' }}>
                        +{slice.votes.toLocaleString('id-ID')}
                      </span>
                      <span style={{ fontSize: '0.7rem', color: '#64748B' }}>
                        ({slice.pct.toFixed(1).replace('.', ',')}%)
                      </span>
                    </div>
                  </div>
                );
              })}
            </div>
          </div>

          {/* Collapsible Tandem Detail Accordion */}
          <div className="tactical-sub-card" style={{ padding: '0.85rem 1rem' }}>
            <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', gap: '0.5rem' }}>
              <div style={{ display: 'flex', alignItems: 'center', gap: '0.45rem', fontWeight: 700, fontSize: '0.84rem', color: '#0F172A' }}>
                <Layers size={15} color="#0A5C36" />
                <span>Detail Sinergi Tandem DPRD</span>
              </div>
              <button
                type="button"
                className="mint-btn-secondary"
                onClick={() => setShowTandem((v) => !v)}
                style={{ fontSize: '0.74rem', padding: '0.28rem 0.65rem' }}
              >
                {showTandem ? 'Tutup Rincian ▲' : 'Buka Rincian ▼'}
              </button>
            </div>

            {showTandem && (
              <div style={{ display: 'flex', flexDirection: 'column', gap: '0.45rem', marginTop: '0.75rem' }}>
                {TANDEM_SLICES.map((slice) => (
                  <div key={slice.id} className="tactical-stat-row">
                    <span className="label">{slice.region}:</span>
                    <span className="val-mono">{slice.dapilNote}</span>
                  </div>
                ))}
                <div className="tactical-stat-row highlight">
                  <span className="label">Total Sinergi Tandem:</span>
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
