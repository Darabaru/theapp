import React, { useEffect, useMemo, useState } from 'react';
import {
  Cpu,
  Layers,
  SlidersHorizontal,
  TrendingUp,
  PieChart,
  Download,
  Printer,
  Copy,
  MapPin,
  MessageSquare,
  PackageCheck,
} from 'lucide-react';
import { client } from '../supabaseClient';
import { greenService } from './greenService';
import { useGreenToast } from './GreenToastContext';
import type {
  GreenCanvassingScript,
  GreenMasterWarehouse,
  GreenTerritoryIssue,
} from './types';

interface AnalyticsEngineViewProps {
  globalRegion?: 'ALL' | 'Kabupaten Tangerang' | 'Kota Tangerang' | 'Kota Tangerang Selatan';
}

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

const DEFAULT_WAREHOUSES: GreenMasterWarehouse[] = [
  {
    warehouse_id: 'GUD-CURUG',
    warehouse_name: 'Gudang Utama Curug',
    city_name: 'Kabupaten Tangerang',
    address_detail: 'Jl. Raya Curug Km 4, Kab. Tangerang',
    manager_name: 'H. Sudrajat',
    capacity_tonnage: 55,
    current_occupancy_tonnage: 42.5,
    is_active: true,
  },
  {
    warehouse_id: 'GUD-CIPONDOH',
    warehouse_name: 'Gudang Penyangga Cipondoh',
    city_name: 'Kota Tangerang',
    address_detail: 'Jl. KH Hasyim Ashari, Cipondoh',
    manager_name: 'Ahmad Fauzi',
    capacity_tonnage: 40,
    current_occupancy_tonnage: 28.0,
    is_active: true,
  },
];

const DEFAULT_ISSUES: GreenTerritoryIssue[] = [
  {
    issue_id: 'ISU_PANGAN_URBAN',
    issue_category: 'Biaya Hidup & Pangan',
    issue_title: 'Kenaikan Harga Beras & Minyak Pemukiman Padat',
    core_problem_description:
      'Ibu rumah tangga di Cipondoh, Kelapa Dua, dan Pamulang terdampak fluktuasi harga pangan harian.',
    rano_alfath_solution_narrative:
      'Program Warung Mitra DaraBaru menghadirkan tebus murah sembako rutin tiap 14 hari langsung melalui warung tetangga.',
    recommended_action: 'Voucher Sembako Subsidi',
  },
  {
    issue_id: 'ISU_IJAZAH_TAHAN',
    issue_category: 'Pendidikan & Hukum',
    issue_title: 'Ijazah Lulusan SMK Tertahan Tunggakan',
    core_problem_description:
      'Pencari kerja muda di Pasar Kemis dan Cikupa kesulitan melamar kerja karena ijazah tertahan biaya administrasi.',
    rano_alfath_solution_narrative:
      'Pendampingan mediasi hukum gratis oleh Tim Advokasi Komisi III Moh. Rano Alfath untuk pelepasan ijazah.',
    recommended_action: 'Mediasi Hukum Pendidikan',
  },
  {
    issue_id: 'ISU_KARTU_SEHAT',
    issue_category: 'Kesehatan Keluarga',
    issue_title: 'Akses Gizi Balita & Cek Kesehatan Posyandu',
    core_problem_description:
      'Keluarga pra-sejahtera di pelosok Pantura Tangerang membutuhkan dukungan paket gizi rutin ibu & balita.',
    rano_alfath_solution_narrative:
      'Penguatan kader meja timbang Posyandu binaan beserta distribusi paket nutrisi keluarga terdata UU PDP.',
    recommended_action: 'Paket Nutrisi Posyandu',
  },
];

const DEFAULT_SCRIPTS: GreenCanvassingScript[] = [
  {
    script_id: 'SCR_EMAK_POSYANDU',
    target_segment: 'EMAK_EMAK_POSYANDU',
    opening_hook:
      'Permisi Ibu, kami dari relawan Warung Berkah binaan Bang Moh. Rano Alfath. Kami membawa kartu subsidi sembako rumah tangga Rp 15.000 per paket.',
    key_selling_points:
      'Program rutin setiap 14 hari lewat warung milik tetangga sendiri, dilengkapi layanan bantuan hukum warga Komisi III.',
    counter_objection_argument:
      'Jika ditanya "Apakah ini kampanye amplop?": Jelaskan bahwa ini program gotong royong UMKM warung warga dan pemberdayaan keluarga berkelanjutan.',
    closing_call_to_action: 'Minta izin mencatat KK & nomor WhatsApp untuk aktivasi kupon QR resmi.',
    conversion_success_rate: 72.5,
  },
  {
    script_id: 'SCR_KULTURAL_NU',
    target_segment: 'KULTURAL_NU',
    opening_hook:
      'Assalamu alaikum Bapak/Ibu & para pengasuh majelis, kami bersilaturahmi menyambung khidmah jam’iyah Aswaja An-Nahdliyyah di Tangerang Raya.',
    key_selling_points:
      'PKB bersama Moh. Rano Alfath mengawal keberlangsungan pesantren, perhatian guru ngaji, serta advokasi keadilan hukum masyarakat.',
    counter_objection_argument:
      'Jika warga ragu terhadap komitmen wakil rakyat: Sampaikan rekam jejak nyata Bang Rano Alfath di Komisi III DPR RI yang mendampingi langsung warga Banten III.',
    closing_call_to_action: 'Mohon doa restu & bergabung menjadi simpul penggerak TPS lingkungan.',
    conversion_success_rate: 84.0,
  },
];

function formatSegmentLabel(segment: string): string {
  const s = (segment || '').toUpperCase();
  if (s.includes('POSYANDU')) return 'Ibu Rumah Tangga & Posyandu';
  if (s.includes('NU')) return 'Tokoh & Kultural NU';
  if (s.includes('GEN_Z')) return 'Pemilih Pemula & Pemuda';
  return 'Warga & Komunitas Umum';
}

const PRESERVE_ACRONYMS = new Set([
  'PSN', 'III', 'PKB', 'DPR', 'RI', 'DPRD', 'TPS', 'PPK', 'NU', 'UMKM', 'QR', 'UU', 'PDP', 'IKM', 'KTP', 'KK',
]);

function formatReadableTag(raw: string): string {
  return (raw || '')
    .replace(/_/g, ' ')
    .split(/\s+/)
    .filter(Boolean)
    .map((word) => {
      const up = word.toUpperCase();
      if (PRESERVE_ACRONYMS.has(up)) return up;
      return word.charAt(0).toUpperCase() + word.slice(1).toLowerCase();
    })
    .join(' ');
}

export const AnalyticsEngineView: React.FC<AnalyticsEngineViewProps> = ({
  globalRegion = 'ALL',
}) => {
  const { showToast } = useGreenToast();
  const [targetVotes, setTargetVotes] = useState<number>(540000);
  const [warungSharePct, setWarungSharePct] = useState<number>(65);
  const [activeDayIndex, setActiveDayIndex] = useState<number>(4);
  const [hoveredTandemId, setHoveredTandemId] = useState<string | null>(null);
  const [showTimeline, setShowTimeline] = useState<boolean>(false);
  const [showTandem, setShowTandem] = useState<boolean>(false);
  const [issueFilter, setIssueFilter] = useState<string>('Semua');

  const [tandemSlices, setTandemSlices] = useState<TandemSlice[]>(TANDEM_SLICES);
  const [warehouses, setWarehouses] = useState<GreenMasterWarehouse[]>(DEFAULT_WAREHOUSES);
  const [issues, setIssues] = useState<GreenTerritoryIssue[]>(DEFAULT_ISSUES);
  const [scripts, setScripts] = useState<GreenCanvassingScript[]>(DEFAULT_SCRIPTS);
  const [isDbSynced, setIsDbSynced] = useState<boolean>(false);

  useEffect(() => {
    let active = true;
    const hydrateAnalytics = async () => {
      if (!client) return;
      try {
        const { data } = await client.auth.getSession();
        if (!data?.session || !active) return;

        const [cfgRes, tandemRes, whRes, issueRes, scriptRes] = await Promise.allSettled([
          greenService.fetchCommandSettings(),
          greenService.fetchSplitTicketTandems(),
          greenService.fetchWarehouses(),
          greenService.fetchTerritoryIssues(),
          greenService.fetchCanvassingScripts(),
        ]);
        if (!active) return;
        setIsDbSynced(true);

        if (cfgRes.status === 'fulfilled' && cfgRes.value?.target_votes_total) {
          setTargetVotes(cfgRes.value.target_votes_total);
        }

        if (tandemRes.status === 'fulfilled' && tandemRes.value.length > 0) {
          const buckets = { kab: 0, kota: 0, tangsel: 0 };
          tandemRes.value.forEach((t) => {
            const area = (t.district_electoral_area || '').toLowerCase();
            const val = Number(t.verified_pledged_votes || 0);
            if (area.includes('tangsel') || area.includes('selatan')) {
              buckets.tangsel += val;
            } else if (area.includes('kota') || area.includes('cipondoh')) {
              buckets.kota += val;
            } else {
              buckets.kab += val;
            }
          });
          const sum = buckets.kab + buckets.kota + buckets.tangsel;
          if (sum > 0) {
            setTandemSlices([
              { ...TANDEM_SLICES[0], votes: buckets.kab || TANDEM_SLICES[0].votes, pct: Number(((buckets.kab / sum) * 100).toFixed(1)) },
              { ...TANDEM_SLICES[1], votes: buckets.kota || TANDEM_SLICES[1].votes, pct: Number(((buckets.kota / sum) * 100).toFixed(1)) },
              { ...TANDEM_SLICES[2], votes: buckets.tangsel || TANDEM_SLICES[2].votes, pct: Number(((buckets.tangsel / sum) * 100).toFixed(1)) },
            ]);
          }
        }

        if (whRes.status === 'fulfilled' && whRes.value.length > 0) {
          setWarehouses(whRes.value);
        }
        if (issueRes.status === 'fulfilled' && issueRes.value.length > 0) {
          setIssues(issueRes.value);
        }
        if (scriptRes.status === 'fulfilled' && scriptRes.value.length > 0) {
          setScripts(scriptRes.value);
        }
      } catch {
        // Retain Dapil Banten III analytical baseline gracefully
      }
    };
    void hydrateAnalytics();
    return () => {
      active = false;
    };
  }, []);

  // Multi-variable CPV & logistics math
  const darabaruCpv = Math.round(52400 - (warungSharePct - 65) * 180);
  const conventionalCpv = 150000;
  const darabaruCost = targetVotes * darabaruCpv;
  const conventionalCost = targetVotes * conventionalCpv;
  const savings = conventionalCost - darabaruCost;
  const efficiencyPct = ((savings / conventionalCost) * 100).toFixed(1).replace('.', ',');
  const maxScaleCost = 600000 * conventionalCpv;
  const darabaruBarPct = Math.max(6, (darabaruCost / maxScaleCost) * 100);
  const conventionalBarPct = Math.max(12, (conventionalCost / maxScaleCost) * 100);

  const warungVotes = Math.round(targetVotes * (warungSharePct / 100));
  const estHouseholdsWarung = Math.round(warungVotes / 2.82);
  const monthlyRiceTons = Number((((estHouseholdsWarung / 12) * 5) / 1000).toFixed(1));
  const monthlyCashMiliar = Number((darabaruCost / 18 / 1_000_000_000).toFixed(2));
  const warehouseCapacityTons = warehouses.reduce((acc, w) => acc + Number(w.capacity_tonnage || 0), 0);
  const warehouseCurrentTons = warehouses.reduce((acc, w) => acc + Number(w.current_occupancy_tonnage || 0), 0);

  const totalTandem = tandemSlices.reduce((acc, s) => acc + s.votes, 0);
  const issueCategories = useMemo(
    () => ['Semua', ...Array.from(new Set(issues.map((i) => formatReadableTag(i.issue_category))))],
    [issues]
  );
  const visibleIssues = useMemo(
    () =>
      issues.filter(
        (i) => issueFilter === 'Semua' || formatReadableTag(i.issue_category) === issueFilter
      ),
    [issues, issueFilter]
  );

  const handleExportAnalytics = () => {
    const rows = [
      'Metrik,Nilai',
      `"Target Suara Sah PKB",${targetVotes}`,
      `"Proporsi Kanal Warung Mitra",${warungSharePct}%`,
      `"Cost Per Vote DaraBaru",Rp ${darabaruCpv}`,
      `"Estimasi Total Biaya DaraBaru","${formatMiliar(darabaruCost)}"`,
      `"Estimasi Biaya Konvensional","${formatMiliar(conventionalCost)}"`,
      `"Penghematan Anggaran","${formatMiliar(savings)}"`,
      `"Kebutuhan Beras Bulanan",${monthlyRiceTons} Ton`,
      `"Stok Gudang Tersedia",${warehouseCurrentTons.toFixed(1)} / ${warehouseCapacityTons.toFixed(1)} Ton`,
      '',
      'Wilayah Tandem DPRD,Estimasi Suara,Porsi',
      ...tandemSlices.map((s) => `"${s.region}",${s.votes},${s.pct}%`),
    ];
    const blob = new Blob([`\uFEFF${rows.join('\n')}`], { type: 'text/csv;charset=utf-8;' });
    const url = URL.createObjectURL(blob);
    const a = document.createElement('a');
    a.href = url;
    a.download = 'green-os-analisis-elektoral.csv';
    a.click();
    URL.revokeObjectURL(url);
    showToast('Laporan analitik CPV & logistik diekspor ke CSV.', 'success', 'Export CSV Selesai');
  };

  const handleCopyScript = async (scr: GreenCanvassingScript) => {
    const text = `[Skrip ${formatSegmentLabel(scr.target_segment)}]\nPembuka: ${scr.opening_hook}\nKeunggulan: ${scr.key_selling_points}\nJawab Keraguan: ${scr.counter_objection_argument}\nPenutup: ${scr.closing_call_to_action}`;
    try {
      await navigator.clipboard.writeText(text);
    } catch {
      // Clipboard fallback silently ignored in headless
    }
    showToast(
      `Skrip "${formatSegmentLabel(scr.target_segment)}" disalin ke clipboard kader.`,
      'success',
      'Skrip Disalin'
    );
  };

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
  let cumulativePct = 0;
  const regionMatchedSlice =
    globalRegion !== 'ALL'
      ? tandemSlices.find((s) => s.region.toLowerCase() === globalRegion.toLowerCase()) || null
      : null;
  const activeTandemSlice = hoveredTandemId
    ? tandemSlices.find((s) => s.id === hoveredTandemId) || null
    : regionMatchedSlice;

  return (
    <div className="sainte-simulator-wrapper">
      {/* 1. HEADER & 3 CORE KPI STRIP */}
      <div className="sim-header-card">
        <div className="sim-header-top">
          <div>
            <div style={{ display: 'flex', alignItems: 'center', gap: '0.5rem', flexWrap: 'wrap' }}>
              <span className="sim-kicker">Analitik Prediktif &amp; Optimasi Biaya Kampanye</span>
              {globalRegion !== 'ALL' && (
                <span
                  style={{
                    fontSize: '0.7rem',
                    fontWeight: 700,
                    background: '#E8F5EE',
                    color: '#0A5C36',
                    borderRadius: '9999px',
                    padding: '2px 9px',
                  }}
                >
                  Fokus Wilayah: {globalRegion}
                </span>
              )}
              {isDbSynced && (
                <span
                  style={{
                    fontSize: '0.68rem',
                    fontWeight: 700,
                    background: '#F0FDF4',
                    color: '#166534',
                    border: '1px solid #BBF7D0',
                    borderRadius: '9999px',
                    padding: '2px 8px',
                  }}
                >
                  Terhubung Data Live
                </span>
              )}
            </div>
            <h2 className="sim-title">Analisis Efisiensi Biaya (CPV) &amp; Siklus Kognitif</h2>
            <p className="sim-subtitle">
              Perbandingan interaktif Cost Per Vote, retensi kognitif 14 hari, kebutuhan stok gudang, serta matriks isu &amp; skrip kader Dapil Banten III.
            </p>
          </div>

          <div className="no-print" style={{ display: 'flex', gap: '0.5rem', flexWrap: 'wrap' }}>
            <button type="button" className="mint-btn-secondary" onClick={handleExportAnalytics}>
              <Download size={14} />
              <span>Export CSV</span>
            </button>
            <button type="button" className="mint-btn-secondary" onClick={() => window.print()}>
              <Printer size={14} />
              <span>Cetak PDF</span>
            </button>
          </div>
        </div>

        <div style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fit, minmax(230px, 1fr))', gap: '1rem' }}>
          <div style={{ background: '#E8F5EE', border: '1px solid rgba(10, 92, 54, 0.2)', borderRadius: '14px', padding: '1rem 1.15rem' }}>
            <span style={{ fontSize: '0.75rem', fontWeight: 700, color: '#0A5C36' }}>Cost Per Vote DaraBaru (Dinamis)</span>
            <div style={{ fontSize: '1.65rem', fontWeight: 800, fontFamily: 'var(--mint-font-mono)', color: '#073D24', marginTop: '0.2rem' }}>
              Rp {darabaruCpv.toLocaleString('id-ID')} <span style={{ fontSize: '0.78rem', fontWeight: 600 }}>/ Suara</span>
            </div>
            <span style={{ fontSize: '0.75rem', color: '#166534' }}>
              Hemat {efficiencyPct}% vs konvensional · Rasio KK 1 : 2,82
            </span>
          </div>

          <div style={{ background: '#F8FAF9', border: '1px solid var(--mint-border)', borderRadius: '14px', padding: '1rem 1.15rem' }}>
            <span style={{ fontSize: '0.75rem', fontWeight: 700, color: '#64748B' }}>Kapasitas Gudang &amp; Kebutuhan Beras</span>
            <div style={{ fontSize: '1.65rem', fontWeight: 800, fontFamily: 'var(--mint-font-mono)', color: '#0A5C36', marginTop: '0.2rem' }}>
              {warehouseCurrentTons.toFixed(1)} <span style={{ fontSize: '0.78rem', fontWeight: 600 }}>/ {warehouseCapacityTons.toFixed(0)} Ton</span>
            </div>
            <span style={{ fontSize: '0.75rem', color: '#64748B' }}>
              Estimasi serapan {monthlyRiceTons} Ton beras/bulan
            </span>
          </div>

          <div style={{ background: '#F8FAF9', border: '1px solid var(--mint-border)', borderRadius: '14px', padding: '1rem 1.15rem' }}>
            <span style={{ fontSize: '0.75rem', fontWeight: 700, color: '#64748B' }}>Kontribusi Tandem DPRD</span>
            <div style={{ fontSize: '1.65rem', fontWeight: 800, fontFamily: 'var(--mint-font-mono)', color: '#0A5C36', marginTop: '0.2rem' }}>
              +{totalTandem.toLocaleString('id-ID')} <span style={{ fontSize: '0.78rem', fontWeight: 600 }}>Suara</span>
            </div>
            <span style={{ fontSize: '0.75rem', color: '#64748B' }}>
              Efek kohesi caleg DPRD Kab/Kota &amp; Provinsi
            </span>
          </div>
        </div>
      </div>

      {/* 2. MODULE 1: KALKULATOR & PERBANDINGAN CPV & SKENARIO LOGISTIK */}
      <div className="sim-table-card" style={{ padding: '1.4rem 1.5rem' }}>
        <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'flex-start', flexWrap: 'wrap', gap: '1rem' }}>
          <div>
            <div style={{ display: 'flex', alignItems: 'center', gap: '0.5rem' }}>
              <SlidersHorizontal size={17} color="#0A5C36" />
              <h3 className="sim-table-title" style={{ margin: 0 }}>
                Kalkulator Perbandingan CPV &amp; Simulasi Kanal Warung
              </h3>
            </div>
            <p className="sim-table-sub" style={{ margin: '0.2rem 0 0' }}>
              Sesuaikan target suara sah dan proporsi kanal Warung Mitra untuk menghitung biaya riil &amp; tonase beras bulanan.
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

        {/* Interactive Dual Slider Control */}
        <div style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fit, minmax(290px, 1fr))', gap: '1rem' }}>
          <div className="sim-control-box" style={{ padding: '1rem 1.2rem' }}>
            <div className="sim-slider-labels">
              <span className="sim-label">Simulasi Target Suara Sah Terkunci</span>
              <div className="sim-val-display">
                <span className="sim-mono-big" style={{ fontSize: '1.35rem' }}>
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
              <span className="tick-target">540.000 (2 Kursi)</span>
              <span>600.000</span>
            </div>
          </div>

          <div className="sim-control-box" style={{ padding: '1rem 1.2rem' }}>
            <div className="sim-slider-labels">
              <span className="sim-label">Proporsi Kanal Warung Mitra</span>
              <div className="sim-val-display">
                <span className="sim-mono-big" style={{ fontSize: '1.35rem' }}>
                  {warungSharePct}%
                </span>
                <span className="sim-unit">({100 - warungSharePct}% Posyandu &amp; NU)</span>
              </div>
            </div>

            <input
              type="range"
              aria-label="Proporsi Kanal Warung Mitra"
              min={30}
              max={90}
              step={5}
              value={warungSharePct}
              onChange={(e) => setWarungSharePct(Number(e.target.value))}
              className="sim-range-input"
            />

            <div style={{ display: 'flex', justifyContent: 'space-between', flexWrap: 'wrap', gap: '0.5rem', marginTop: '0.45rem', fontSize: '0.75rem', color: '#475569' }}>
              <span>
                Kebutuhan Beras: <strong className="num-mono" style={{ color: '#0A5C36' }}>{monthlyRiceTons} Ton / Bln</strong>
              </span>
              <span>
                Kas Operasional: <strong className="num-mono" style={{ color: '#0A5C36' }}>Rp {monthlyCashMiliar.toFixed(2).replace('.', ',')} M / Bln</strong>
              </span>
            </div>
          </div>
        </div>

        {/* Side-by-Side Comparison Bars + Emerald Savings Highlight */}
        <div style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fit, minmax(290px, 1fr))', gap: '1.15rem', alignItems: 'center' }}>
          <div style={{ display: 'flex', flexDirection: 'column', gap: '0.9rem' }}>
            {/* Bar 1: DaraBaru */}
            <div style={{ display: 'flex', flexDirection: 'column', gap: '0.35rem' }}>
              <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'baseline', gap: '0.5rem' }}>
                <span style={{ fontSize: '0.8rem', fontWeight: 700, color: '#064E3B' }}>
                  Ekosistem DaraBaru (Rp {darabaruCpv.toLocaleString('id-ID')} / suara)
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
                {tandemSlices.map((slice) => {
                  const segmentFraction = slice.votes / totalTandem;
                  const segmentLength = donutCircumference * segmentFraction;
                  const dashOffset = donutCircumference * (0.25 - cumulativePct);
                  cumulativePct += segmentFraction;
                  const isHovered =
                    hoveredTandemId === slice.id ||
                    (globalRegion !== 'ALL' && slice.region.toLowerCase() === globalRegion.toLowerCase());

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
              {tandemSlices.map((slice) => {
                const isHovered =
                  hoveredTandemId === slice.id ||
                  (globalRegion !== 'ALL' && slice.region.toLowerCase() === globalRegion.toLowerCase());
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
                {tandemSlices.map((slice) => (
                  <div key={slice.id} className="tactical-stat-row">
                    <span className="label">{slice.region}:</span>
                    <span className="val-mono">{slice.dapilNote}</span>
                  </div>
                ))}
                <div className="tactical-stat-row highlight">
                  <span className="label">Total Sinergi Tandem:</span>
                  <span className="val-mono bold green">+{totalTandem.toLocaleString('id-ID')} Suara Tambahan Bersama</span>
                </div>
              </div>
            )}
          </div>
        </div>
      </div>

      {/* 4. MODULE 4: MATRIKS ISU HYPER-LOCAL WILAYAH & PLAYBOOK SKRIP CANVASSING */}
      <div className="analytics-charts-grid">
        {/* LEFT: MATRIKS ISU HYPER-LOCAL */}
        <div className="sim-table-card" style={{ padding: '1.35rem' }}>
          <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'flex-start', flexWrap: 'wrap', gap: '0.6rem' }}>
            <div>
              <div style={{ display: 'flex', alignItems: 'center', gap: '0.45rem' }}>
                <MapPin size={17} color="#0A5C36" />
                <h3 className="sim-table-title" style={{ margin: 0 }}>
                  Matriks Isu Hyper-Local Wilayah
                </h3>
              </div>
              <p className="sim-table-sub" style={{ margin: '0.2rem 0 0' }}>
                Pemetaan persoalan warga &amp; narasi solusi Moh. Rano Alfath untuk kader lapangan.
              </p>
            </div>

            <div style={{ display: 'flex', gap: '0.35rem', flexWrap: 'wrap' }}>
              {issueCategories.map((cat) => (
                <button
                  key={cat}
                  type="button"
                  className={`sim-preset-btn ${issueFilter === cat ? 'active' : ''}`}
                  onClick={() => setIssueFilter(cat)}
                  style={{ fontSize: '0.72rem', padding: '0.26rem 0.65rem' }}
                >
                  {cat}
                </button>
              ))}
            </div>
          </div>

          <div style={{ display: 'flex', flexDirection: 'column', gap: '0.7rem', marginTop: '0.85rem' }}>
            {visibleIssues.map((isu) => (
              <div
                key={isu.issue_id}
                style={{
                  background: '#F8FAF9',
                  border: '1px solid var(--mint-border)',
                  borderRadius: '12px',
                  padding: '0.85rem 1rem',
                  display: 'flex',
                  flexDirection: 'column',
                  gap: '0.35rem',
                }}
              >
                <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'flex-start', gap: '0.5rem', flexWrap: 'wrap' }}>
                  <strong style={{ fontSize: '0.86rem', color: '#0F172A' }}>{isu.issue_title}</strong>
                  <span
                    style={{
                      fontSize: '0.68rem',
                      fontWeight: 700,
                      background: '#E8F5EE',
                      color: '#0A5C36',
                      borderRadius: '9999px',
                      padding: '2px 8px',
                    }}
                  >
                    {formatReadableTag(isu.recommended_action)}
                  </span>
                </div>
                <p style={{ margin: 0, fontSize: '0.76rem', color: '#475569', lineHeight: 1.45 }}>
                  {isu.core_problem_description}
                </p>
                <div
                  style={{
                    fontSize: '0.76rem',
                    color: '#064E3B',
                    background: '#ECFDF5',
                    borderRadius: '8px',
                    padding: '0.45rem 0.65rem',
                    lineHeight: 1.45,
                  }}
                >
                  <strong>Solusi Komando:</strong> {isu.rano_alfath_solution_narrative}
                </div>
              </div>
            ))}
          </div>
        </div>

        {/* RIGHT: PLAYBOOK SKRIP CANVASSING LAPANGAN */}
        <div className="sim-table-card" style={{ padding: '1.35rem' }}>
          <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'flex-start', flexWrap: 'wrap', gap: '0.6rem' }}>
            <div>
              <div style={{ display: 'flex', alignItems: 'center', gap: '0.45rem' }}>
                <MessageSquare size={17} color="#0A5C36" />
                <h3 className="sim-table-title" style={{ margin: 0 }}>
                  Playbook Skrip Canvassing Lapangan
                </h3>
              </div>
              <p className="sim-table-sub" style={{ margin: '0.2rem 0 0' }}>
                Panduan komunikasi door-to-door berbasis segmen &amp; tingkat konversi suara sah.
              </p>
            </div>
            <span
              style={{
                display: 'inline-flex',
                alignItems: 'center',
                gap: '4px',
                fontSize: '0.72rem',
                fontWeight: 700,
                color: '#0A5C36',
                background: '#E8F5EE',
                borderRadius: '9999px',
                padding: '0.25rem 0.65rem',
              }}
            >
              <PackageCheck size={13} /> {warehouses.length} Gudang Aktif
            </span>
          </div>

          <div style={{ display: 'flex', flexDirection: 'column', gap: '0.75rem', marginTop: '0.85rem' }}>
            {scripts.map((scr) => (
              <div
                key={scr.script_id}
                style={{
                  background: '#F8FAF9',
                  border: '1px solid var(--mint-border)',
                  borderRadius: '12px',
                  padding: '0.9rem 1rem',
                  display: 'flex',
                  flexDirection: 'column',
                  gap: '0.45rem',
                }}
              >
                <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', gap: '0.5rem', flexWrap: 'wrap' }}>
                  <strong style={{ fontSize: '0.86rem', color: '#0F172A' }}>
                    {formatSegmentLabel(scr.target_segment)}
                  </strong>
                  <div style={{ display: 'flex', alignItems: 'center', gap: '0.4rem' }}>
                    <span
                      className="num-mono bold"
                      style={{
                        fontSize: '0.72rem',
                        color: '#0A5C36',
                        background: '#D1FAE5',
                        borderRadius: '9999px',
                        padding: '2px 8px',
                      }}
                    >
                      Konversi {Number(scr.conversion_success_rate).toFixed(0)}%
                    </span>
                    <button
                      type="button"
                      className="mint-btn-secondary no-print"
                      onClick={() => void handleCopyScript(scr)}
                      style={{ fontSize: '0.72rem', padding: '0.24rem 0.55rem' }}
                    >
                      <Copy size={12} />
                      <span>Salin Skrip</span>
                    </button>
                  </div>
                </div>

                <div style={{ fontSize: '0.76rem', color: '#334155', lineHeight: 1.45 }}>
                  <strong>Pembuka:</strong> {scr.opening_hook}
                </div>
                <div style={{ fontSize: '0.75rem', color: '#475569', lineHeight: 1.45 }}>
                  <strong>Jawab Keraguan:</strong> {scr.counter_objection_argument}
                </div>
                <div style={{ fontSize: '0.74rem', fontWeight: 600, color: '#0A5C36' }}>
                  Target Penutup: {scr.closing_call_to_action}
                </div>
              </div>
            ))}
          </div>
        </div>
      </div>
    </div>
  );
};
