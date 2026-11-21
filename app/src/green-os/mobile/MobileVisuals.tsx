import React, { useState, useRef } from 'react';
import {
  MOBILE_KECAMATANS,
  MobileKecamatan,
  MobileKelurahan,
  PartySeatData,
  VELOCITY_DAYS,
  RivalProfile,
  PKB_RADAR_SCORES,
  TOKOH_CONSTELLATION,
  TokohNode,
} from './mobileData';

// ============================================================================
// 1. LUXURY DUAL-RING EMERALD & GOLD TELEMETRY GAUGE
//    Apple-Style Multi-Modal:
//    - Tap Center: Flips between 3 Readout Modes (% Kuota / Suara Sah / Defisit)
//    - Drag/Dial Ring (Digital Crown) or Tap Horizon: Scrubs Timeline 2026 -> 2029
// ============================================================================
const RING_HORIZONS = [
  { id: 'live', label: 'Live 2026', votePct: 68.4, fieldPct: 82.1, votes: 97640, target: 142800 },
  { id: '2027', label: 'Q2 2027', votePct: 78.5, fieldPct: 88.4, votes: 112100, target: 142800 },
  { id: '2028', label: 'Q4 2028', votePct: 90.2, fieldPct: 94.6, votes: 128800, target: 142800 },
  { id: '2029', label: 'Pemilu 2029', votePct: 100.0, fieldPct: 99.2, votes: 148200, target: 142800 },
];

export const LuxuryDualDialGauge: React.FC<{
  votePct: number;
  fieldPct: number;
  lockedVotesLabel: string;
}> = () => {
  const [centerMode, setCenterMode] = useState<0 | 1 | 2>(0);
  const [horizonIdx, setHorizonIdx] = useState<number>(0);
  const [dialPctOverride, setDialPctOverride] = useState<number | null>(null);
  const [isDialingRing, setIsDialingRing] = useState<boolean>(false);
  const svgRef = useRef<SVGSVGElement | null>(null);

  const activeHorizon = RING_HORIZONS[horizonIdx] || RING_HORIZONS[0];
  const currentVotePct = dialPctOverride !== null ? dialPctOverride : activeHorizon.votePct;
  const currentFieldPct =
    dialPctOverride !== null
      ? Math.min(99.8, Math.max(55, Number((dialPctOverride * 1.08).toFixed(1))))
      : activeHorizon.fieldPct;
  const currentVotes =
    dialPctOverride !== null
      ? Math.round((dialPctOverride / 100) * activeHorizon.target)
      : activeHorizon.votes;
  const deltaVotes = currentVotes - activeHorizon.target;

  const outerR = 76;
  const innerR = 59;
  const outerC = 2 * Math.PI * outerR;
  const innerC = 2 * Math.PI * innerR;
  const outerOffset = outerC - (Math.min(100, currentVotePct) / 100) * outerC;
  const innerOffset = innerC - (Math.min(100, currentFieldPct) / 100) * innerC;

  // Digital Crown Knob position at the tip of the outer arc (-90 deg start)
  const knobAngleRad = ((-90 + (Math.min(100, currentVotePct) / 100) * 360) * Math.PI) / 180;
  const knobX = 105 + outerR * Math.cos(knobAngleRad);
  const knobY = 105 + outerR * Math.sin(knobAngleRad);

  const updateAngleFromPointer = (clientX: number, clientY: number) => {
    const svg = svgRef.current;
    if (!svg) return;
    const rect = svg.getBoundingClientRect();
    const cx = rect.left + rect.width / 2;
    const cy = rect.top + rect.height / 2;
    const dx = clientX - cx;
    const dy = clientY - cy;
    const dist = Math.hypot(dx, dy);
    // Only dial if pointer is on the outer ring band (not tapping center)
    if (dist < rect.width * 0.23) return;
    let deg = (Math.atan2(dy, dx) * 180) / Math.PI + 90;
    if (deg < 0) deg += 360;
    const pct = Math.min(100, Math.max(48, Number(((deg / 360) * 100).toFixed(1))));
    setDialPctOverride(pct);
    if (pct >= 96) setHorizonIdx(3);
    else if (pct >= 85) setHorizonIdx(2);
    else if (pct >= 74) setHorizonIdx(1);
    else setHorizonIdx(0);
  };

  // 36 micro calibration ticks around the bezel
  const ticks = Array.from({ length: 36 }, (_, i) => {
    const angle = (i * 10 * Math.PI) / 180;
    const isMajor = i % 3 === 0;
    const r1 = isMajor ? 89 : 91;
    const r2 = 95;
    return {
      x1: 105 + r1 * Math.cos(angle),
      y1: 105 + r1 * Math.sin(angle),
      x2: 105 + r2 * Math.cos(angle),
      y2: 105 + r2 * Math.sin(angle),
      isMajor,
    };
  });

  const centerHeadline =
    centerMode === 0
      ? `${currentVotePct.toFixed(1)}%`
      : centerMode === 1
      ? `${(currentVotes / 1000).toFixed(1)}k`
      : deltaVotes >= 0
      ? `+${(deltaVotes / 1000).toFixed(1)}k`
      : `${(deltaVotes / 1000).toFixed(1)}k`;

  const centerKicker =
    centerMode === 0
      ? 'Kuota Kursi 1'
      : centerMode === 1
      ? 'Suara Terkunci'
      : deltaVotes >= 0
      ? 'Surplus Mandat'
      : 'Defisit Target';

  const centerSub =
    centerMode === 0
      ? `${currentVotes.toLocaleString('id-ID')} / 142.800`
      : centerMode === 1
      ? 'Sainte-Laguë ÷1 Aman'
      : deltaVotes >= 0
      ? 'Kursi #1 Terkunci Penuh'
      : 'Laju +142 NIK/hari';

  return (
    <div style={{ display: 'flex', flexDirection: 'column', alignItems: 'center', width: '100%' }}>
      <div style={{ position: 'relative', width: '214px', height: '214px', touchAction: 'none' }}>
        <svg
          ref={svgRef}
          viewBox="0 0 210 210"
          style={{ width: '100%', height: '100%', overflow: 'visible', cursor: isDialingRing ? 'grabbing' : 'grab' }}
          onPointerDown={(e) => {
            setIsDialingRing(true);
            updateAngleFromPointer(e.clientX, e.clientY);
          }}
          onPointerMove={(e) => {
            if (!isDialingRing) return;
            updateAngleFromPointer(e.clientX, e.clientY);
          }}
          onPointerUp={() => setIsDialingRing(false)}
          onPointerLeave={() => setIsDialingRing(false)}
        >
          <defs>
            <linearGradient id="mobDialOuterGrad" x1="0%" y1="0%" x2="100%" y2="100%">
              <stop offset="0%" stopColor="#F2C96B" />
              <stop offset="55%" stopColor="#34D399" />
              <stop offset="100%" stopColor="#10B981" />
            </linearGradient>
            <linearGradient id="mobDialInnerGrad" x1="0%" y1="0%" x2="100%" y2="100%">
              <stop offset="0%" stopColor="#A7F3D0" />
              <stop offset="100%" stopColor="#34D399" />
            </linearGradient>
            <filter id="mobGaugeGlow" x="-20%" y="-20%" width="140%" height="140%">
              <feDropShadow dx="0" dy="0" stdDeviation="4" floodColor="#10B981" floodOpacity="0.55" />
            </filter>
          </defs>

          {/* Calibration bezel ticks */}
          {ticks.map((t, idx) => (
            <line
              key={idx}
              x1={t.x1}
              y1={t.y1}
              x2={t.x2}
              y2={t.y2}
              stroke={t.isMajor ? 'rgba(242, 201, 107, 0.5)' : 'rgba(255, 255, 255, 0.16)'}
              strokeWidth={t.isMajor ? '1.5' : '1'}
              strokeLinecap="round"
            />
          ))}

          {/* Outer Track */}
          <circle cx="105" cy="105" r={outerR} fill="none" stroke="rgba(255,255,255,0.12)" strokeWidth="11" />
          <circle
            cx="105"
            cy="105"
            r={outerR}
            fill="none"
            stroke="url(#mobDialOuterGrad)"
            strokeWidth="11"
            strokeDasharray={outerC}
            strokeDashoffset={outerOffset}
            strokeLinecap="round"
            transform="rotate(-90 105 105)"
            filter="url(#mobGaugeGlow)"
            style={{ transition: isDialingRing ? 'none' : 'stroke-dashoffset 0.55s cubic-bezier(0.16, 1, 0.3, 1)' }}
          />

          {/* Inner Track */}
          <circle cx="105" cy="105" r={innerR} fill="none" stroke="rgba(255,255,255,0.08)" strokeWidth="7" />
          <circle
            cx="105"
            cy="105"
            r={innerR}
            fill="none"
            stroke="url(#mobDialInnerGrad)"
            strokeWidth="7"
            strokeDasharray={innerC}
            strokeDashoffset={innerOffset}
            strokeLinecap="round"
            transform="rotate(-90 105 105)"
            style={{ transition: isDialingRing ? 'none' : 'stroke-dashoffset 0.65s cubic-bezier(0.16, 1, 0.3, 1)' }}
          />

          {/* Digital Crown Interactive Knob on Outer Ring */}
          <circle
            cx={knobX}
            cy={knobY}
            r={isDialingRing ? '8' : '6.5'}
            fill="#F2C96B"
            stroke="#032014"
            strokeWidth="2.2"
          />
        </svg>

        {/* Interactive Center Tap Button (Flips 3 Modes!) */}
        <button
          type="button"
          className="mob-gauge-center-btn"
          onClick={() => setCenterMode((prev) => ((prev + 1) % 3) as 0 | 1 | 2)}
          title="Ketuk untuk mengganti mode metrik (Persentase / Suara / Defisit)"
          style={{
            position: 'absolute',
            top: '50%',
            left: '50%',
            transform: 'translate(-50%, -50%)',
            width: '102px',
            height: '102px',
            borderRadius: '50%',
            border: '1px solid rgba(255,255,255,0.12)',
            background: 'rgba(3, 32, 20, 0.48)',
            backdropFilter: 'blur(8px)',
            display: 'flex',
            flexDirection: 'column',
            alignItems: 'center',
            justifyContent: 'center',
            textAlign: 'center',
            cursor: 'pointer',
            padding: '4px',
            color: '#FFFFFF',
            transition: 'transform 0.16s ease, background 0.2s ease',
          }}
        >
          <span style={{ fontSize: '0.58rem', fontWeight: 700, color: '#FDE68A', letterSpacing: '0.03em' }}>
            {centerKicker}
          </span>
          <span
            style={{
              fontSize: '1.48rem',
              fontWeight: 800,
              color: '#FFFFFF',
              fontFamily: 'var(--mob-font-mono)',
              lineHeight: 1.12,
              margin: '1px 0',
            }}
          >
            {centerHeadline}
          </span>
          <span style={{ fontSize: '0.56rem', fontWeight: 700, color: '#A7F3D0', fontFamily: 'var(--mob-font-mono)' }}>
            {centerSub}
          </span>
          <span style={{ fontSize: '0.5rem', color: 'rgba(253, 230, 138, 0.85)', marginTop: '3px', fontWeight: 700 }}>
            Ketuk · Mode {centerMode + 1}/3
          </span>
        </button>
      </div>

      {/* Digital Crown Horizon Pills (Tap or Rotate Ring) */}
      <div style={{ display: 'flex', gap: '5px', justifyContent: 'center', marginTop: '0.25rem', flexWrap: 'wrap' }}>
        {RING_HORIZONS.map((h, i) => {
          const isAct = horizonIdx === i && dialPctOverride === null;
          return (
            <button
              key={h.id}
              type="button"
              onClick={() => {
                setDialPctOverride(null);
                setHorizonIdx(i);
              }}
              style={{
                border: isAct ? '1px solid #F2C96B' : '1px solid rgba(255,255,255,0.16)',
                background: isAct ? 'rgba(242, 201, 107, 0.22)' : 'rgba(255,255,255,0.07)',
                color: isAct ? '#FDE68A' : '#D1FAE5',
                borderRadius: '9999px',
                padding: '3px 9px',
                fontSize: '0.64rem',
                fontWeight: 700,
                cursor: 'pointer',
              }}
            >
              {h.label}
            </button>
          );
        })}
      </div>
    </div>
  );
};

// ============================================================================
// 2. INTERACTIVE 7-DAY VELOCITY WAVE AREA CHART
// ============================================================================
export const VelocityAreaChart: React.FC = () => {
  const [selectedIdx, setSelectedIdx] = useState<number>(VELOCITY_DAYS.length - 1);
  const w = 320;
  const h = 110;
  const padX = 16;
  const maxVal = 160;
  const minVal = 70;

  const points = VELOCITY_DAYS.map((d, i) => {
    const x = padX + (i / (VELOCITY_DAYS.length - 1)) * (w - padX * 2);
    const y = h - 18 - ((d.nik - minVal) / (maxVal - minVal)) * (h - 36);
    return { x, y, ...d, idx: i };
  });

  // Smooth cubic bezier curve
  const buildSmoothPath = (pts: typeof points) => {
    if (pts.length === 0) return '';
    let d = `M ${pts[0].x},${pts[0].y}`;
    for (let i = 0; i < pts.length - 1; i++) {
      const p0 = pts[i];
      const p1 = pts[i + 1];
      const cx = (p0.x + p1.x) / 2;
      d += ` C ${cx},${p0.y} ${cx},${p1.y} ${p1.x},${p1.y}`;
    }
    return d;
  };

  const linePath = buildSmoothPath(points);
  const areaPath = `${linePath} L ${points[points.length - 1].x},${h} L ${points[0].x},${h} Z`;
  const activeDay = points[selectedIdx] || points[points.length - 1];

  return (
    <div>
      {/* Highlight Badge */}
      <div
        style={{
          display: 'flex',
          alignItems: 'center',
          justifyContent: 'space-between',
          background: 'rgba(10, 92, 54, 0.06)',
          border: '1px solid rgba(10, 92, 54, 0.14)',
          borderRadius: '14px',
          padding: '0.5rem 0.75rem',
          marginBottom: '0.65rem',
        }}
      >
        <div>
          <div style={{ fontSize: '0.66rem', color: '#64748B', fontWeight: 700 }}>
            {activeDay.day}, {activeDay.date}
          </div>
          <div style={{ fontSize: '0.95rem', fontWeight: 800, color: '#042A1B', fontFamily: 'var(--mob-font-mono)' }}>
            +{activeDay.nik} NIK Terkunci
          </div>
        </div>
        <div style={{ display: 'flex', gap: '8px', fontSize: '0.68rem', fontWeight: 700, color: '#0A5C36', fontFamily: 'var(--mob-font-mono)' }}>
          <span>Pos: {activeDay.posyandu}</span>
          <span>Wrg: {activeDay.warung}</span>
          <span>NU: {activeDay.nu}</span>
        </div>
      </div>

      {/* SVG Wave Canvas */}
      <div style={{ height: '112px', width: '100%' }}>
        <svg viewBox={`0 0 ${w} ${h}`} style={{ width: '100%', height: '100%', overflow: 'visible' }}>
          <defs>
            <linearGradient id="mobVelAreaGrad" x1="0" y1="0" x2="0" y2="1">
              <stop offset="0%" stopColor="#10B981" stopOpacity="0.42" />
              <stop offset="100%" stopColor="#10B981" stopOpacity="0.01" />
            </linearGradient>
          </defs>

          {/* Target threshold dashed line (120/hari) */}
          <line
            x1={padX}
            y1={h - 18 - ((120 - minVal) / (maxVal - minVal)) * (h - 36)}
            x2={w - padX}
            y2={h - 18 - ((120 - minVal) / (maxVal - minVal)) * (h - 36)}
            stroke="rgba(217, 119, 6, 0.45)"
            strokeWidth="1"
            strokeDasharray="4 4"
          />

          <path d={areaPath} fill="url(#mobVelAreaGrad)" />
          <path d={linePath} fill="none" stroke="#0A5C36" strokeWidth="2.8" strokeLinecap="round" />

          {points.map((pt) => {
            const isSel = pt.idx === selectedIdx;
            return (
              <g key={pt.day} onClick={() => setSelectedIdx(pt.idx)} style={{ cursor: 'pointer' }}>
                <circle cx={pt.x} cy={pt.y} r="14" fill="transparent" />
                {isSel && (
                  <circle cx={pt.x} cy={pt.y} r="9" fill="rgba(16, 185, 129, 0.22)" />
                )}
                <circle
                  cx={pt.x}
                  cy={pt.y}
                  r={isSel ? '5.2' : '3.6'}
                  fill={isSel ? '#F2C96B' : '#FFFFFF'}
                  stroke="#042A1B"
                  strokeWidth={isSel ? '2.4' : '2'}
                />
              </g>
            );
          })}
        </svg>
      </div>

      {/* Day Pills */}
      <div style={{ display: 'flex', justifyContent: 'space-between', marginTop: '4px' }}>
        {points.map((pt) => {
          const isSel = pt.idx === selectedIdx;
          return (
            <button
              key={pt.day}
              type="button"
              onClick={() => setSelectedIdx(pt.idx)}
              style={{
                border: 'none',
                background: isSel ? '#042A1B' : 'transparent',
                color: isSel ? '#FDE68A' : '#64748B',
                borderRadius: '8px',
                padding: '2px 7px',
                fontSize: '0.66rem',
                fontWeight: isSel ? 800 : 600,
                cursor: 'pointer',
              }}
            >
              {pt.day}
            </button>
          );
        })}
      </div>
    </div>
  );
};

// ============================================================================
// 3. ZERO-GAP CONTIGUOUS GIS MAP OF TANGERANG RAYA + KELURAHAN DRILLDOWN
// ============================================================================
const SUBDISTRICT_PARCELS = [
  { path: 'M 36,42 Q 130,26 226,38 L 234,134 L 44,142 Q 30,92 36,42 Z', cx: 132, cy: 86 },
  { path: 'M 226,38 Q 332,24 418,46 Q 430,96 420,148 L 234,134 Z', cx: 326, cy: 88 },
  { path: 'M 44,142 L 234,134 L 222,226 Q 126,238 40,218 Q 34,180 44,142 Z', cx: 136, cy: 184 },
  { path: 'M 234,134 L 420,148 Q 428,192 414,226 Q 318,242 222,226 Z', cx: 324, cy: 184 },
];

export const TangerangMobileGisMap: React.FC<{
  cityFilter: string;
  metricMode: 'quota' | 'opportunity' | 'warung';
  selectedKecamatan: MobileKecamatan | null;
  selectedKelurahan: MobileKelurahan | null;
  onSelectKecamatan: (kec: MobileKecamatan) => void;
  onSelectKelurahan: (kel: MobileKelurahan) => void;
  onPeekKecamatan?: (kec: MobileKecamatan) => void;
}> = ({
  cityFilter,
  metricMode,
  selectedKecamatan,
  selectedKelurahan,
  onSelectKecamatan,
  onSelectKelurahan,
  onPeekKecamatan,
}) => {
  const holdTimerRef = useRef<ReturnType<typeof setTimeout> | null>(null);
  const didHoldRef = useRef<boolean>(false);
  const zonePalette = (zone: 'HIJAU' | 'KUNING' | 'MERAH', isSelected: boolean) => {
    if (isSelected) {
      return { fill: '#0A5C36', text: '#FFFFFF', subText: '#D1FAE5', stroke: '#032014' };
    }
    if (zone === 'HIJAU') {
      return { fill: '#DCFCE7', text: '#064E3B', subText: '#047857', stroke: '#FFFFFF' };
    }
    if (zone === 'KUNING') {
      return { fill: '#FEF3C7', text: '#78350F', subText: '#B45309', stroke: '#FFFFFF' };
    }
    return { fill: '#FEE2E2', text: '#7F1D1D', subText: '#B91C1C', stroke: '#FFFFFF' };
  };

  // --- SUB-DISTRICT KELURAHAN CONTIGUOUS PARCEL DRILLDOWN ---
  if (selectedKecamatan) {
    return (
      <div
        style={{
          position: 'relative',
          background: 'linear-gradient(165deg, #F3F8F5 0%, #E9F3EE 100%)',
          borderRadius: '20px',
          border: '1px solid rgba(10, 92, 54, 0.16)',
          overflow: 'hidden',
        }}
      >
        <svg viewBox="0 0 460 270" style={{ width: '100%', height: 'auto', display: 'block' }}>
          <defs>
            <pattern id="mobSubGrid" width="20" height="20" patternUnits="userSpaceOnUse">
              <circle cx="2" cy="2" r="0.8" fill="#64748B" opacity="0.25" />
            </pattern>
            <filter id="mobSubShadow" x="-6%" y="-6%" width="112%" height="112%">
              <feDropShadow dx="0" dy="2" stdDeviation="2.5" floodColor="#042A1B" floodOpacity="0.1" />
            </filter>
          </defs>

          <rect width="460" height="270" fill="url(#mobSubGrid)" />

          {/* Contiguous Administrative Boundary Halo */}
          <path
            d="M 36,42 Q 130,26 226,38 Q 332,24 418,46 Q 430,96 420,148 Q 428,192 414,226 Q 318,242 222,226 Q 126,238 40,218 Q 34,180 44,142 Q 30,92 36,42 Z"
            fill="none"
            stroke="#94A3B8"
            strokeWidth="2.5"
            strokeDasharray="5 4"
            opacity="0.55"
          />

          {/* Sungai Cisadane waterway */}
          <path
            d="M 65,18 C 125,75 185,112 234,134 C 285,158 315,205 342,258"
            fill="none"
            stroke="#93C5FD"
            strokeWidth="4.5"
            strokeLinecap="round"
            opacity="0.65"
          />
          <path
            d="M 65,18 C 125,75 185,112 234,134 C 285,158 315,205 342,258"
            fill="none"
            stroke="#2563EB"
            strokeWidth="1.2"
            strokeDasharray="4 4"
            opacity="0.7"
          />

          {/* Arterial Corridor Line */}
          <path
            d="M 24,142 Q 230,126 442,148"
            fill="none"
            stroke="#64748B"
            strokeWidth="1.4"
            strokeDasharray="4 3"
            opacity="0.45"
          />

          {/* Contiguous 4 Kelurahan Parcels */}
          <g filter="url(#mobSubShadow)">
            {selectedKecamatan.kelurahans.slice(0, 4).map((kel, idx) => {
              const p = SUBDISTRICT_PARCELS[idx];
              const isSel = selectedKelurahan?.id === kel.id;
              const pal = zonePalette(kel.zone, isSel);
              return (
                <g
                  key={kel.id}
                  onClick={() => onSelectKelurahan(kel)}
                  style={{ cursor: 'pointer' }}
                >
                  <path
                    d={p.path}
                    fill={pal.fill}
                    stroke={pal.stroke}
                    strokeWidth={isSel ? '2.8' : '1.8'}
                    strokeLinejoin="round"
                    style={{ transition: 'fill 0.2s ease' }}
                  />
                  <text
                    x={p.cx}
                    y={p.cy - 14}
                    textAnchor="middle"
                    fill={pal.text}
                    fontSize="10.5"
                    fontWeight="800"
                    pointerEvents="none"
                  >
                    {kel.name}
                  </text>
                  <text
                    x={p.cx}
                    y={p.cy + 4}
                    textAnchor="middle"
                    fill={pal.text}
                    fontSize="13.5"
                    fontWeight="800"
                    fontFamily="var(--mob-font-mono)"
                    pointerEvents="none"
                  >
                    {kel.quota.toLocaleString('id-ID')}
                  </text>
                  <text
                    x={p.cx}
                    y={p.cy + 19}
                    textAnchor="middle"
                    fill={pal.subText}
                    fontSize="7.6"
                    fontWeight="700"
                    pointerEvents="none"
                  >
                    {kel.tps} TPS · {kel.warung} Warung · {kel.opportunity}%
                  </text>
                </g>
              );
            })}
          </g>

          {/* Scale Bar & Compass Rose */}
          <g transform="translate(335, 250)">
            <rect x="-8" y="-11" width="114" height="17" rx="6" fill="rgba(255,255,255,0.9)" stroke="rgba(10,92,54,0.2)" strokeWidth="0.8" />
            <line x1="0" y1="0" x2="96" y2="0" stroke="#0F172A" strokeWidth="1.4" />
            <line x1="0" y1="-3" x2="0" y2="3" stroke="#0F172A" strokeWidth="1.4" />
            <line x1="48" y1="-2.5" x2="48" y2="2.5" stroke="#0F172A" strokeWidth="1.1" />
            <line x1="96" y1="-3" x2="96" y2="3" stroke="#0F172A" strokeWidth="1.4" />
            <text x="0" y="-4.5" textAnchor="middle" fill="#475569" fontSize="6" fontWeight="700">0</text>
            <text x="48" y="-4.5" textAnchor="middle" fill="#475569" fontSize="6" fontWeight="700">500 m</text>
            <text x="96" y="-4.5" textAnchor="middle" fill="#475569" fontSize="6" fontWeight="700">1 km</text>
          </g>

          <g transform="translate(432, 34)">
            <circle cx="0" cy="0" r="12" fill="#FFFFFF" stroke="rgba(10,92,54,0.3)" strokeWidth="1" />
            <path d="M 0,-8 L 2.5,-1 L -2.5,-1 Z" fill="#0A5C36" />
            <path d="M 0,8 L 2.5,1 L -2.5,1 Z" fill="#CBD5E1" />
            <text x="0" y="-10" textAnchor="middle" fill="#0A5C36" fontSize="6" fontWeight="800">U</text>
          </g>

          <text x="20" y="254" fill="#64748B" fontSize="7" fontWeight="600">
            WGS 84 · Peta Kelurahan {selectedKecamatan.name}
          </text>
        </svg>
      </div>
    );
  }

  // --- MACRO CONTIGUOUS 15-CLUSTER TANGERANG RAYA MAP ---
  return (
    <div
      style={{
        position: 'relative',
        background: 'linear-gradient(165deg, #F3F8F5 0%, #E8F2ED 100%)',
        borderRadius: '20px',
        border: '1px solid rgba(10, 92, 54, 0.14)',
        overflow: 'hidden',
      }}
    >
      <svg viewBox="0 0 470 290" style={{ width: '100%', height: 'auto', display: 'block' }}>
        <defs>
          <linearGradient id="mobSeaGrad" x1="0" y1="0" x2="0" y2="1">
            <stop offset="0%" stopColor="#BAE6FD" stopOpacity="0.88" />
            <stop offset="100%" stopColor="#E0F2FE" stopOpacity="0.25" />
          </linearGradient>
          <linearGradient id="mobRiverGrad" x1="0" y1="0" x2="1" y2="1">
            <stop offset="0%" stopColor="#3B82F6" stopOpacity="0.65" />
            <stop offset="100%" stopColor="#60A5FA" stopOpacity="0.45" />
          </linearGradient>
          <pattern id="mobCartoGrid" width="22" height="22" patternUnits="userSpaceOnUse">
            <circle cx="2" cy="2" r="0.8" fill="#64748B" opacity="0.25" />
          </pattern>
          <filter id="mobPolyShadow" x="-6%" y="-6%" width="112%" height="112%">
            <feDropShadow dx="0" dy="1.5" stdDeviation="2" floodColor="#042A1B" floodOpacity="0.08" />
          </filter>
        </defs>

        <rect width="470" height="290" fill="url(#mobCartoGrid)" />

        {/* Organic Laut Jawa Coastline */}
        <path
          d="M 0,0 L 470,0 L 470,56 C 390,46 310,36 235,34 C 160,34 80,48 0,62 Z"
          fill="url(#mobSeaGrad)"
        />
        <text x="200" y="21" textAnchor="middle" fill="#0369A1" fontSize="8" fontWeight="800" letterSpacing="0.06em" opacity="0.85">
          ~ Laut Jawa · Pesisir Pantura Tangerang ~
        </text>

        {/* Contiguous Gap-Free Polygon Layer */}
        <g filter="url(#mobPolyShadow)">
          {MOBILE_KECAMATANS.map((node) => {
            const matchesCity = cityFilter === 'ALL' || node.city === cityFilter;
            const pal = zonePalette(node.zone, false);
            const displayMetric =
              metricMode === 'quota'
                ? node.quotaLabel
                : metricMode === 'opportunity'
                ? `${node.opportunity}%`
                : `${node.warung} Wrg`;

            return (
              <g
                key={node.id}
                onPointerDown={() => {
                  didHoldRef.current = false;
                  if (holdTimerRef.current) clearTimeout(holdTimerRef.current);
                  holdTimerRef.current = setTimeout(() => {
                    didHoldRef.current = true;
                    if (onPeekKecamatan) onPeekKecamatan(node);
                  }, 380);
                }}
                onPointerUp={() => {
                  if (holdTimerRef.current) clearTimeout(holdTimerRef.current);
                }}
                onPointerLeave={() => {
                  if (holdTimerRef.current) clearTimeout(holdTimerRef.current);
                }}
                onContextMenu={(e) => {
                  e.preventDefault();
                  if (onPeekKecamatan) onPeekKecamatan(node);
                }}
                onClick={() => {
                  if (didHoldRef.current) {
                    didHoldRef.current = false;
                    return;
                  }
                  onSelectKecamatan(node);
                }}
                style={{
                  cursor: 'pointer',
                  opacity: matchesCity ? 1 : 0.25,
                  transition: 'opacity 0.2s ease',
                }}
              >
                <path
                  d={node.path}
                  fill={pal.fill}
                  stroke="#FFFFFF"
                  strokeWidth="1.6"
                  strokeLinejoin="round"
                />
                {node.priorityPulse && matchesCity && (
                  <circle
                    cx={node.cx + 22}
                    cy={node.cy - 14}
                    r="3.2"
                    fill="#0A5C36"
                    stroke="#FFFFFF"
                    strokeWidth="1"
                    pointerEvents="none"
                  />
                )}
                <text
                  x={node.cx}
                  y={node.cy - 2}
                  textAnchor="middle"
                  fill={pal.text}
                  fontSize="9.8"
                  fontWeight="800"
                  fontFamily="var(--mob-font-mono)"
                  pointerEvents="none"
                >
                  {displayMetric}
                </text>
                <text
                  x={node.cx}
                  y={node.cy + 10}
                  textAnchor="middle"
                  fill={pal.subText}
                  fontSize="6.7"
                  fontWeight="700"
                  pointerEvents="none"
                >
                  {node.name}
                </text>
              </g>
            );
          })}
        </g>

        {/* Sungai Cisadane overlay river corridor */}
        <path
          d="M 228,36 C 234,76 266,112 268,150 C 266,192 258,236 272,276"
          fill="none"
          stroke="url(#mobRiverGrad)"
          strokeWidth="3.2"
          strokeLinecap="round"
          pointerEvents="none"
        />

        {/* Soekarno-Hatta Airport CGK pure text/vector badge */}
        <g transform="translate(394, 52)" pointerEvents="none">
          <rect x="-24" y="-9" width="48" height="16" rx="5" fill="rgba(255,255,255,0.92)" stroke="rgba(10,92,54,0.28)" strokeWidth="0.8" />
          <text x="0" y="2" textAnchor="middle" fill="#0A5C36" fontSize="6.8" fontWeight="800" fontFamily="var(--mob-font-mono)">
            CGK HUB
          </text>
        </g>

        {/* Vector Compass Rose */}
        <g transform="translate(442, 260)" opacity="0.85">
          <circle cx="0" cy="0" r="12" fill="#FFFFFF" stroke="rgba(10,92,54,0.3)" strokeWidth="1" />
          <path d="M 0,-8 L 2.5,-1 L -2.5,-1 Z" fill="#0A5C36" />
          <path d="M 0,8 L 2.5,1 L -2.5,1 Z" fill="#CBD5E1" />
          <text x="0" y="-10" textAnchor="middle" fill="#0A5C36" fontSize="6" fontWeight="800">U</text>
        </g>

        <text x="20" y="280" fill="#64748B" fontSize="6.8" fontWeight="600">
          Ketuk poligon kecamatan untuk drilldown kelurahan · Hijau = Prioritas Serang
        </text>
      </svg>
    </div>
  );
};

// ============================================================================
// 4. INTERACTIVE 10-SEAT PARLIAMENTARY SAINTE-LAGUË ARC
// ============================================================================
export const ParliamentSeatArc: React.FC<{
  seats: PartySeatData[];
  selectedSeatNo: number;
  onSelectSeat: (seat: PartySeatData) => void;
}> = ({ seats, selectedSeatNo, onSelectSeat }) => {
  const cx = 140;
  const cy = 128;
  const r = 92;
  const pkbSeatCount = seats.filter((s) => s.isOurs).length;

  return (
    <div style={{ display: 'flex', flexDirection: 'column', alignItems: 'center' }}>
      <svg viewBox="0 0 280 150" style={{ width: '270px', height: '146px', overflow: 'visible' }}>
        {/* Background Arc Track */}
        <path
          d={`M ${cx - r},${cy} A ${r},${r} 0 0,1 ${cx + r},${cy}`}
          fill="none"
          stroke="rgba(10, 92, 54, 0.1)"
          strokeWidth="22"
          strokeLinecap="round"
        />

        {/* Individual 10 Seats arranged along the 180-deg semicircle */}
        {seats.map((seat, idx) => {
          const angle = Math.PI - (idx / 9) * Math.PI; // Pi (left) -> 0 (right)
          const x = cx + r * Math.cos(angle);
          const y = cy - r * Math.sin(angle);
          const isSel = seat.seatNo === selectedSeatNo;
          return (
            <g
              key={seat.id}
              onClick={() => onSelectSeat(seat)}
              style={{ cursor: 'pointer' }}
            >
              {seat.isOurs && (
                <circle
                  cx={x}
                  cy={y}
                  r={isSel ? '15' : '12'}
                  fill="rgba(242, 201, 107, 0.35)"
                />
              )}
              <circle
                cx={x}
                cy={y}
                r={isSel ? '10.5' : '8.2'}
                fill={seat.color}
                stroke={seat.isOurs ? '#F2C96B' : '#FFFFFF'}
                strokeWidth={seat.isOurs || isSel ? '2.5' : '1.5'}
                style={{ transition: 'all 0.2s ease' }}
              />
              <text
                x={x}
                y={y + 3}
                textAnchor="middle"
                fill="#FFFFFF"
                fontSize="7"
                fontWeight="800"
                fontFamily="var(--mob-font-mono)"
                pointerEvents="none"
              >
                {seat.seatNo}
              </text>
            </g>
          );
        })}

        {/* Central KPI Callout */}
        <text x={cx} y={cy - 24} textAnchor="middle" fill="#042A1B" fontSize="15" fontWeight="900" fontFamily="var(--mob-font-mono)">
          {pkbSeatCount} Kursi PKB
        </text>
        <text x={cx} y={cy - 8} textAnchor="middle" fill="#059669" fontSize="8" fontWeight="700">
          {pkbSeatCount >= 2 ? 'Kunci Kursi 1 + Potensi Kursi 2' : 'Kursi ke-1 Terkunci Aman'}
        </text>
      </svg>
    </div>
  );
};

// ============================================================================
// 5. 6-AXIS COMPETITOR INTELLIGENCE RADAR (DARK EMERALD GLASS CANVAS)
// ============================================================================
export const CompetitorRadarSvg: React.FC<{ rival: RivalProfile }> = ({ rival }) => {
  const cx = 140;
  const cy = 118;
  const maxR = 76;
  const axes = ['Logistik', 'Kultural', 'Posyandu', 'Milenial', 'Saksi', 'Elektabil.'];

  const polygonPoints = (scores: number[]) =>
    scores
      .map((val, i) => {
        const angle = -Math.PI / 2 + (i * 2 * Math.PI) / 6;
        const r = (val / 100) * maxR;
        return `${cx + r * Math.cos(angle)},${cy + r * Math.sin(angle)}`;
      })
      .join(' ');

  return (
    <svg viewBox="0 0 280 238" style={{ width: '100%', maxWidth: '300px', height: 'auto', display: 'block', margin: '0 auto' }}>
      {/* Concentric Hex Rings */}
      {[25, 50, 75, 100].map((lvl) => (
        <polygon
          key={lvl}
          points={polygonPoints([lvl, lvl, lvl, lvl, lvl, lvl])}
          fill="none"
          stroke="rgba(255, 255, 255, 0.14)"
          strokeWidth="1"
        />
      ))}

      {/* Axis Spoke Lines & Labels */}
      {axes.map((label, i) => {
        const angle = -Math.PI / 2 + (i * 2 * Math.PI) / 6;
        const xEnd = cx + maxR * Math.cos(angle);
        const yEnd = cy + maxR * Math.sin(angle);
        const xLbl = cx + (maxR + 18) * Math.cos(angle);
        const yLbl = cy + (maxR + 14) * Math.sin(angle) + 3;
        return (
          <g key={label}>
            <line x1={cx} y1={cy} x2={xEnd} y2={yEnd} stroke="rgba(255,255,255,0.16)" strokeWidth="1" />
            <text
              x={xLbl}
              y={yLbl}
              textAnchor="middle"
              fill="#A7F3D0"
              fontSize="8.2"
              fontWeight="700"
            >
              {label}
            </text>
          </g>
        );
      })}

      {/* Rival Polygon Overlay */}
      <polygon
        points={polygonPoints(rival.radar)}
        fill={rival.color}
        fillOpacity="0.22"
        stroke={rival.color}
        strokeWidth="2"
        style={{ transition: 'all 0.35s cubic-bezier(0.16, 1, 0.3, 1)' }}
      />

      {/* PKB Dominant Emerald Polygon */}
      <polygon
        points={polygonPoints(PKB_RADAR_SCORES)}
        fill="#10B981"
        fillOpacity="0.34"
        stroke="#34D399"
        strokeWidth="2.4"
      />
    </svg>
  );
};

// ============================================================================
// 6. INTERACTIVE TOKOH CONSTELLATION GRAPH
// ============================================================================
export const TokohConstellationSvg: React.FC<{
  selectedNodeId: string;
  onSelectNode: (node: TokohNode) => void;
}> = ({ selectedNodeId, onSelectNode }) => {
  const cx = 180;
  const cy = 136;

  return (
    <svg viewBox="0 0 360 272" style={{ width: '100%', height: 'auto', display: 'block' }}>
      <defs>
        <radialGradient id="mobCenterHalo" cx="50%" cy="50%" r="50%">
          <stop offset="0%" stopColor="#F2C96B" stopOpacity="0.45" />
          <stop offset="100%" stopColor="#10B981" stopOpacity="0" />
        </radialGradient>
      </defs>

      <circle cx={cx} cy={cy} r="64" fill="url(#mobCenterHalo)" />

      {/* Connecting luminous Bezier Filaments */}
      {TOKOH_CONSTELLATION.map((node) => {
        const isSel = node.id === selectedNodeId;
        const ctrlX = (cx + node.x) / 2;
        const ctrlY = (cy + node.y) / 2 - 14;
        return (
          <path
            key={`edge-${node.id}`}
            d={`M ${cx},${cy} Q ${ctrlX},${ctrlY} ${node.x},${node.y}`}
            fill="none"
            stroke={isSel ? '#F2C96B' : 'rgba(167, 243, 208, 0.35)'}
            strokeWidth={isSel ? '2.4' : '1.4'}
            strokeDasharray={isSel ? undefined : '4 3'}
            style={{ transition: 'all 0.25s ease' }}
          />
        );
      })}

      {/* Cluster Nodes */}
      {TOKOH_CONSTELLATION.map((node) => {
        const isSel = node.id === selectedNodeId;
        return (
          <g key={node.id} onClick={() => onSelectNode(node)} style={{ cursor: 'pointer' }}>
            {isSel && (
              <circle cx={node.x} cy={node.y} r={node.radius + 7} fill="rgba(242, 201, 107, 0.22)" />
            )}
            <circle
              cx={node.x}
              cy={node.y}
              r={node.radius}
              fill={isSel ? '#F2C96B' : 'rgba(6, 78, 59, 0.92)'}
              stroke={isSel ? '#FFFFFF' : node.color}
              strokeWidth={isSel ? '2.5' : '2'}
              style={{ transition: 'all 0.2s ease' }}
            />
            <text
              x={node.x}
              y={node.y + 3}
              textAnchor="middle"
              fill={isSel ? '#042A1B' : '#FFFFFF'}
              fontSize="10"
              fontWeight="800"
              fontFamily="var(--mob-font-mono)"
              pointerEvents="none"
            >
              {node.count}
            </text>
            <text
              x={node.x}
              y={node.y + node.radius + 12}
              textAnchor="middle"
              fill={isSel ? '#FDE68A' : '#D1FAE5'}
              fontSize="8"
              fontWeight="700"
              pointerEvents="none"
            >
              {node.label}
            </text>
          </g>
        );
      })}

      {/* Center Hub Node: H. Rano Alfath */}
      <circle cx={cx} cy={cy} r="28" fill="#032014" stroke="#F2C96B" strokeWidth="2.5" />
      <text x={cx} y={cy - 2} textAnchor="middle" fill="#FDE68A" fontSize="8.5" fontWeight="800">
        Rano Alfath
      </text>
      <text x={cx} y={cy + 9} textAnchor="middle" fill="#A7F3D0" fontSize="6.8" fontWeight="700">
        Hub Banten III
      </text>
    </svg>
  );
};

// ============================================================================
// 7. 2026-2029 MULTI-SCENARIO TRAJECTORY SVG
// ============================================================================
export const ForecastTrajectorySvg: React.FC<{ activeYear: number }> = ({ activeYear }) => {
  const years = [2026, 2027, 2028, 2029];
  const optimis = [97.6, 128, 158, 185];
  const target = [97.6, 114, 130, 142.8];
  const konservatif = [97.6, 102, 107, 112];

  const toCoords = (vals: number[]) =>
    vals.map((v, i) => ({
      x: 24 + (i / 3) * 260,
      y: 118 - ((v - 85) / 110) * 95,
      val: v,
      year: years[i],
    }));

  const buildPath = (pts: { x: number; y: number }[]) =>
    pts.map((p, i) => `${i === 0 ? 'M' : 'L'} ${p.x},${p.y}`).join(' ');

  const optPts = toCoords(optimis);
  const tgtPts = toCoords(target);
  const konPts = toCoords(konservatif);
  const activeIdx = Math.max(0, years.indexOf(activeYear));

  return (
    <svg viewBox="0 0 308 136" style={{ width: '100%', height: '132px', overflow: 'visible' }}>
      {/* Dashed Guidelines */}
      {[30, 60, 90].map((y) => (
        <line key={y} x1="16" y1={y} x2="292" y2={y} stroke="#E2E8F0" strokeWidth="1" strokeDasharray="3 3" />
      ))}

      <path d={buildPath(konPts)} fill="none" stroke="#94A3B8" strokeWidth="2" strokeDasharray="4 3" />
      <path d={buildPath(tgtPts)} fill="none" stroke="#0A5C36" strokeWidth="3" strokeLinecap="round" />
      <path d={buildPath(optPts)} fill="none" stroke="#D97706" strokeWidth="2.2" strokeLinecap="round" />

      {/* Active Milestone Vertical Marker */}
      <line
        x1={tgtPts[activeIdx].x}
        y1="14"
        x2={tgtPts[activeIdx].x}
        y2="120"
        stroke="rgba(10, 92, 54, 0.28)"
        strokeWidth="1.5"
      />
      <circle cx={tgtPts[activeIdx].x} cy={tgtPts[activeIdx].y} r="5.5" fill="#F2C96B" stroke="#042A1B" strokeWidth="2" />
      <circle cx={optPts[activeIdx].x} cy={optPts[activeIdx].y} r="4" fill="#D97706" stroke="#FFFFFF" strokeWidth="1.5" />

      {years.map((yr, i) => (
        <text
          key={yr}
          x={tgtPts[i].x}
          y="133"
          textAnchor="middle"
          fill={yr === activeYear ? '#042A1B' : '#94A3B8'}
          fontSize="8.5"
          fontWeight={yr === activeYear ? '800' : '600'}
          fontFamily="var(--mob-font-mono)"
        >
          {yr}
        </text>
      ))}
    </svg>
  );
};

// ============================================================================
// 8. EMERALD VOTER ACQUISITION CONVERSION FUNNEL
// ============================================================================
export const VoterFunnelSvg: React.FC = () => {
  const layers = [
    { label: 'Total DPT Banten III', val: '3.42 Juta', w: 280, fill: '#064E3B', textCol: '#A7F3D0' },
    { label: 'Klaster Jangkauan Aktif', val: '480.000 KK', w: 224, fill: '#0A5C36', textCol: '#FFFFFF' },
    { label: 'Terverifikasi Posyandu & Warung', val: '195.400', w: 170, fill: '#10B981', textCol: '#032014' },
    { label: 'Mandat Suara Sah Terkunci', val: '142.800', w: 128, fill: '#F2C96B', textCol: '#032014' },
  ];

  return (
    <div style={{ display: 'flex', flexDirection: 'column', alignItems: 'center', gap: '6px', padding: '4px 0' }}>
      {layers.map((layer) => (
        <div
          key={layer.label}
          style={{
            width: `${layer.w}px`,
            maxWidth: '100%',
            background: layer.fill,
            color: layer.textCol,
            borderRadius: '12px',
            padding: '7px 12px',
            display: 'flex',
            justifyContent: 'space-between',
            alignItems: 'center',
            gap: '6px',
            boxShadow: '0 4px 12px rgba(4, 42, 27, 0.12)',
          }}
        >
          <span style={{ fontSize: '0.68rem', fontWeight: 700, whiteSpace: 'nowrap', overflow: 'hidden', textOverflow: 'ellipsis' }}>
            {layer.label}
          </span>
          <span style={{ fontSize: '0.76rem', fontWeight: 800, fontFamily: 'var(--mob-font-mono)', whiteSpace: 'nowrap' }}>
            {layer.val}
          </span>
        </div>
      ))}
    </div>
  );
};
