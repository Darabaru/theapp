import React, { useState, useEffect } from 'react';
import {
  ShieldAlert,
  Target,
  AlertTriangle,
  Info,
  ChevronRight,
  TrendingDown,
  CheckCircle2,
  BarChart3,
  Crosshair,
  TrendingUp,
  Layers,
  Activity,
  Zap,
  ArrowUpRight,
  Radio,
  Plus,
  Send,
  Calendar,
  MapPin,
  Clock,
  Eye,
  Flame,
  X,
  Filter
} from 'lucide-react';
import { Pagination } from './Pagination';
import { useGreenToast } from './GreenToastContext';

interface RivalProfile {
  id: string;
  name: string;
  party: string;
  shortParty: string;
  partyColor: string;
  seatRank2024: number;
  divisor2024: number;
  effectiveVotes2024: number;
  totalPartyVotes2024: number;
  vulnerabilityScore: number; // 0 - 1
  isPrimaryTarget: boolean;
  strongholdArea: string;
  vulnerabilityNotes: string;
  counterDoctrine: string;
  sliceDistribution: { segment: string; share: number; color: string }[];
}

export type ActivityType =
  | 'BAGI_SEMBAKO'
  | 'KONSOLIDASI_ORMAS'
  | 'SOWAN_TOKOH'
  | 'PENGGALANGAN_BURUH'
  | 'TURNAMEN_PEMUDA'
  | 'LOGISTIK_AMUNISI';

export interface ReconReport {
  id: string;
  rivalId: string;
  rivalName: string;
  partyShort: string;
  timestamp: string;
  activityType: ActivityType;
  cityName: string;
  kecamatanName: string;
  threatLevel: 'KRITIS' | 'SEDANG' | 'RENDAH';
  estimatedHeadcount: number;
  reportedBy: string;
  description: string;
  counterInstruction: string;
}

const STORAGE_RECON_KEY = 'green_os_rival_recon_feed_v1';

const defaultReconReports: ReconReport[] = [
  {
    id: 'RCN-001',
    rivalId: 'RIV-PDIP-2',
    rivalName: 'Marinus Gea, S.E., M.Ak.',
    partyShort: 'PDIP',
    timestamp: 'Hari ini, 14:20 WIB',
    activityType: 'BAGI_SEMBAKO',
    cityName: 'Kabupaten Tangerang',
    kecamatanName: 'Pasar Kemis',
    threatLevel: 'KRITIS',
    estimatedHeadcount: 1500,
    reportedBy: 'Kader Lapangan Posyandu Desa Sindang Asih',
    description: 'Kubu Marinus Gea menurunkan 1.500 paket beras 5kg dan minyak murah di permukiman buruh Pasar Kemis untuk mengantisipasi penetrasi Warung DaraBaru.',
    counterInstruction: 'Aktivasi voucher sembako digital gratis di 6 Warung Mitra DaraBaru terdekat & perintahkan Fatayat NU gelar pengajian akbar tandingan.',
  },
  {
    id: 'RCN-002',
    rivalId: 'RIV-NASDEM-1',
    rivalName: 'Dr. H. Wahidin Halim, M.Si.',
    partyShort: 'NasDem',
    timestamp: 'Hari ini, 10:15 WIB',
    activityType: 'KONSOLIDASI_ORMAS',
    cityName: 'Kota Tangerang',
    kecamatanName: 'Pinang',
    threatLevel: 'SEDANG',
    estimatedHeadcount: 450,
    reportedBy: 'Simpul Intelijen Pemuda KNPI Pinang',
    description: 'Wahidin Halim mengumpulkan 40 tokoh Betawi dan pengurus ormas lokal di kediamannya, menjanjikan insentif sekretariat bersama untuk membendung pengaruh Moh. Rano Alfath.',
    counterInstruction: 'Bung Ilham Ramadhan (DPD KNPI) adakan konsolidasi pemuda tandingan di Cipondoh dan perkuat branding advokasi hukum Komisi III DPR RI.',
  },
  {
    id: 'RCN-003',
    rivalId: 'RIV-PDIP-2',
    rivalName: 'Marinus Gea, S.E., M.Ak.',
    partyShort: 'PDIP',
    timestamp: 'Kemarin, 16:45 WIB',
    activityType: 'PENGGALANGAN_BURUH',
    cityName: 'Kabupaten Tangerang',
    kecamatanName: 'Cikupa',
    threatLevel: 'KRITIS',
    estimatedHeadcount: 800,
    reportedBy: 'Koor Serikat Pekerja SPPB Unit Kawasan Otonom',
    description: 'Tim Marinus mencoba melobi pimpinan mandor pabrik Cikupa dengan komitmen bantuan dana taktis pasca pemecatan buruh.',
    counterInstruction: 'Adv. Reza Pratama (LBH Keadilan Buruh Komisi III) buka Posko Konsultasi Hukum Ketenagakerjaan Gratis di pintu gerbang utama pabrik.',
  },
  {
    id: 'RCN-004',
    rivalId: 'RIV-GOLKAR-1',
    rivalName: 'Hj. Airin Rachmi Diany, S.H., M.H.',
    partyShort: 'GOLKAR',
    timestamp: '17 Nov 2026, 09:30 WIB',
    activityType: 'SOWAN_TOKOH',
    cityName: 'Kota Tangerang Selatan',
    kecamatanName: 'Serpong',
    threatLevel: 'RENDAH',
    estimatedHeadcount: 350,
    reportedBy: 'Relawan Mitra DaraBaru Pamulang',
    description: 'Konsolidasi rutin pengajian Badan Kontak Majelis Taklim (BKMT) Tangsel. Tidak ada indikasi agresi ke kantong suara PKB Kabupaten Tangerang.',
    counterInstruction: 'Pertahankan pakta non-agresi di Tangsel. Alirkan rekomendasi Split-Ticket (DPR RI ke Moh. Rano Alfath).',
  },
];

export const RivalIntelligenceView: React.FC = () => {
  const { showToast } = useGreenToast();
  const [selectedRivalId, setSelectedRivalId] = useState<string>('RIV-PDIP-2');
  const [activeTabMode, setActiveTabMode] = useState<'recon' | 'horizon' | 'scatter'>('recon');
  const [expandedReconIds, setExpandedReconIds] = useState<Record<string, boolean>>({});
  const [currentPage, setCurrentPage] = useState<number>(1);
  const pageSize = 5;

  useEffect(() => {
    setCurrentPage(1);
  }, [activeTabMode]);

  const toggleExpand = (id: string) => {
    setExpandedReconIds((prev) => ({ ...prev, [id]: !prev[id] }));
  };

  // Recon Reports Persistence State
  const [reconReports, setReconReports] = useState<ReconReport[]>(() => {
    try {
      const saved = localStorage.getItem(STORAGE_RECON_KEY);
      return saved ? JSON.parse(saved) : defaultReconReports;
    } catch {
      return defaultReconReports;
    }
  });

  useEffect(() => {
    try {
      localStorage.setItem(STORAGE_RECON_KEY, JSON.stringify(reconReports));
    } catch (e) {
      console.error('Failed to save recon feed:', e);
    }
  }, [reconReports]);

  // Modal State for New Recon Report
  const [showAddReconModal, setShowAddReconModal] = useState<boolean>(false);
  const [newReconRival, setNewReconRival] = useState<string>('Marinus Gea, S.E., M.Ak. (PDIP)');
  const [newReconType, setNewReconType] = useState<ActivityType>('BAGI_SEMBAKO');
  const [newReconCity, setNewReconCity] = useState<string>('Kabupaten Tangerang');
  const [newReconKecamatan, setNewReconKecamatan] = useState<string>('Pasar Kemis');
  const [newReconThreat, setNewReconThreat] = useState<'KRITIS' | 'SEDANG' | 'RENDAH'>('KRITIS');
  const [newReconHeadcount, setNewReconHeadcount] = useState<number>(1000);
  const [newReconReporter, setNewReconReporter] = useState<string>('Relawan Lapangan Kecamatan');
  const [newReconDesc, setNewReconDesc] = useState<string>('');
  const [newReconCounter, setNewReconCounter] = useState<string>('');

  const [filterThreat, setFilterThreat] = useState<string>('ALL');

  const targetQuotaPKB2 = 180000; // Target Sainte-Laguë Kursi ke-2 PKB (540.000 / 3)

  const rivals: RivalProfile[] = [
    {
      id: 'RIV-PDIP-2',
      name: 'Marinus Gea, S.E., M.Ak.',
      party: 'PDI Perjuangan',
      shortParty: 'PDIP #2',
      partyColor: '#DC2626',
      seatRank2024: 10,
      divisor2024: 3,
      effectiveVotes2024: 178334,
      totalPartyVotes2024: 288756,
      vulnerabilityScore: 0.94,
      isPrimaryTarget: true,
      strongholdArea: 'Perumahan Minoritas & Buruh Pabrik Pasar Kemis / Cikupa',
      vulnerabilityNotes: 'Kursi ke-10 adalah ambang terendah lolos ke Senayan (178.334). Terjadi friksi internal tajam dengan kubu pendukung Rano Karno pasca Pilkada.',
      counterDoctrine: 'Infiltrasi kantong pemilih buruh melalui Program Sembako Warung DaraBaru & penetrasi majelis taklim di radius kawasan industri Cikupa/Pasar Kemis.',
      sliceDistribution: [
        { segment: 'Buruh Industri', share: 45, color: '#0A5C36' },
        { segment: 'Warga Non-Muslim', share: 30, color: '#10B981' },
        { segment: 'Simpatisan PDIP', share: 25, color: '#6EE7B7' },
      ],
    },
    {
      id: 'RIV-NASDEM-1',
      name: 'Dr. H. Wahidin Halim, M.Si.',
      party: 'Partai NasDem',
      shortParty: 'NASDEM #1',
      partyColor: '#1E3A8A',
      seatRank2024: 7,
      divisor2024: 1,
      effectiveVotes2024: 183189,
      totalPartyVotes2024: 183189,
      vulnerabilityScore: 0.88,
      isPrimaryTarget: true,
      strongholdArea: 'Kota Tangerang (Pinang, Cipondoh, Karang Tengah)',
      vulnerabilityNotes: 'Basis suara murni personal figur WH yang menua. Struktur DPD NasDem Kabupaten Tangerang dan Tangsel tidak memiliki mesin kader teritorial aktif.',
      counterDoctrine: 'Penguasaan simpul KNPI & Karang Taruna Kota Tangerang. Komparasi elektoral Moh. Rano Alfath sebagai tokoh muda progresif Komisi III DPR RI.',
      sliceDistribution: [
        { segment: 'Loyalis Personal WH', share: 55, color: '#0A5C36' },
        { segment: 'Kultural Betawi Tangerang', share: 30, color: '#10B981' },
        { segment: 'Pemilih Swasta', share: 15, color: '#A7F3D0' },
      ],
    },
    {
      id: 'RIV-PAN-1',
      name: 'Okta Kumala Dewi, S.E., M.Ak.',
      party: 'Partai Amanat Nasional',
      shortParty: 'PAN #1',
      partyColor: '#0284C7',
      seatRank2024: 8,
      divisor2024: 1,
      effectiveVotes2024: 165234,
      totalPartyVotes2024: 165234,
      vulnerabilityScore: 0.72,
      isPrimaryTarget: false,
      strongholdArea: 'Kecamatan Kelapa Dua & Wilayah Urban Tangerang',
      vulnerabilityNotes: 'Perolehan suara 2024 terbantu momentum Pilpres. Struktur pengurus ranting di 29 kecamatan Kabupaten Tangerang sangat tipis.',
      counterDoctrine: 'Tarik pemilih kelas menengah rasional lewat isu kepastian hukum dan advokasi UMKM di Tangerang Raya.',
      sliceDistribution: [
        { segment: 'Urban Moderat', share: 50, color: '#0A5C36' },
        { segment: 'Kader PAN Muhammadiyah', share: 30, color: '#10B981' },
        { segment: 'Swing Voters', share: 20, color: '#D1FAE5' },
      ],
    },
    {
      id: 'RIV-DEMOKRAT-1',
      name: 'H. Zulfikar Hamonangan, S.H.',
      party: 'Partai Demokrat',
      shortParty: 'DEMOKRAT #1',
      partyColor: '#2563EB',
      seatRank2024: 6,
      divisor2024: 1,
      effectiveVotes2024: 195421,
      totalPartyVotes2024: 195421,
      vulnerabilityScore: 0.58,
      isPrimaryTarget: false,
      strongholdArea: 'Kabupaten Tangerang (Balaraja, Jayanti, Cisoka)',
      vulnerabilityNotes: 'Jejaring simpatisan tradisional kuat di wilayah pelosok barat Kabupaten Tangerang, namun rentan terhadap program padat karya.',
      counterDoctrine: 'Gunakan jejaring Kultural NU dan Posyandu DaraBaru untuk membendung ekspansi relawan di kantong pedesaan.',
      sliceDistribution: [
        { segment: 'Massa Tradisional', share: 60, color: '#0A5C36' },
        { segment: 'Jaringan Ormas Lokal', share: 25, color: '#10B981' },
        { segment: 'Pemilih Mengambang', share: 15, color: '#E8F5EE' },
      ],
    },
    {
      id: 'RIV-GERINDRA-1',
      name: 'Prof. Dr. Ir. Sufmi Dasco Ahmad, S.H., M.H.',
      party: 'Partai Gerindra',
      shortParty: 'GERINDRA #1',
      partyColor: '#B91C1C',
      seatRank2024: 4,
      divisor2024: 1,
      effectiveVotes2024: 203204,
      totalPartyVotes2024: 203204,
      vulnerabilityScore: 0.30,
      isPrimaryTarget: false,
      strongholdArea: 'Kabupaten Tangerang & Tangsel (Jaringan Prabowo)',
      vulnerabilityNotes: 'Memiliki dukungan penuh infrastruktur koalisi nasional. Sangat sulit digeser secara frontal.',
      counterDoctrine: 'Hindari gesekan terbuka. Jalankan strategi simbiotik: Split-ticket (Pilpres/DPRD Gerindra, DPR RI Moh. Rano Alfath).',
      sliceDistribution: [
        { segment: 'Loyalis Gerindra/Prabowo', share: 65, color: '#064E3B' },
        { segment: 'Jaringan Tokoh Formal', share: 25, color: '#0A5C36' },
        { segment: 'Pemilih Umum', share: 10, color: '#34D399' },
      ],
    },
    {
      id: 'RIV-PKS-1',
      name: 'Habib Idrus Salim Aljufri, Lc., M.B.A.',
      party: 'Partai Keadilan Sejahtera',
      shortParty: 'PKS #1',
      partyColor: '#EA580C',
      seatRank2024: 3,
      divisor2024: 1,
      effectiveVotes2024: 211237,
      totalPartyVotes2024: 211237,
      vulnerabilityScore: 0.35,
      isPrimaryTarget: false,
      strongholdArea: 'Kompleks Menengah Muslim Pamulang, Ciputat & Kelapa Dua',
      vulnerabilityNotes: 'Kader militan berdisiplin tinggi berbasis usrah/halaqah. Basis solid dan tidak terpengaruh sembako.',
      counterDoctrine: 'Sasar segmen muhibbin habaib kultural melalui sowan sesepuh NU & Rabithah Alawiyah.',
      sliceDistribution: [
        { segment: 'Kader Inti Kaderisasi', share: 70, color: '#064E3B' },
        { segment: 'Simpatisan Muslim Kota', share: 20, color: '#10B981' },
        { segment: 'Swing Voters', share: 10, color: '#6EE7B7' },
      ],
    },
    {
      id: 'RIV-PDIP-1',
      name: 'H. Rano Karno, S.I.P.',
      party: 'PDI Perjuangan',
      shortParty: 'PDIP #1',
      partyColor: '#DC2626',
      seatRank2024: 2,
      divisor2024: 1,
      effectiveVotes2024: 288756,
      totalPartyVotes2024: 288756,
      vulnerabilityScore: 0.40,
      isPrimaryTarget: false,
      strongholdArea: 'Kultur Betawi Tangerang Raya & Kaum Urban',
      vulnerabilityNotes: 'Popularitas figur luar biasa tinggi ("Si Doel"). Suara terkonsentrasi di figur, bukan caleg kedua.',
      counterDoctrine: 'Biarkan suara nomor 1 mengalir ke Rano Karno, tetapi cegah limpahan sisa suara agar tidak menyelamatkan Marinus Gea (kursi 2).',
      sliceDistribution: [
        { segment: 'Penggemar Si Doel', share: 60, color: '#064E3B' },
        { segment: 'Kader Banteng Militan', share: 30, color: '#0A5C36' },
        { segment: 'Pemilih Minoritas', share: 10, color: '#34D399' },
      ],
    },
    {
      id: 'RIV-GOLKAR-1',
      name: 'Hj. Airin Rachmi Diany, S.H., M.H.',
      party: 'Partai Golkar',
      shortParty: 'GOLKAR #1',
      partyColor: '#D97706',
      seatRank2024: 1,
      divisor2024: 1,
      effectiveVotes2024: 302878,
      totalPartyVotes2024: 302878,
      vulnerabilityScore: 0.22,
      isPrimaryTarget: false,
      strongholdArea: 'Kota Tangerang Selatan (Jaringan Birokrasi & Tokoh)',
      vulnerabilityNotes: 'Peraih suara terbanyak Dapil Banten III 2024. Benteng di Tangsel sangat mengakar.',
      counterDoctrine: 'Konsolidasikan Kabupaten Tangerang & Kota Tangerang untuk menyeimbangkan hegemoni Tangsel.',
      sliceDistribution: [
        { segment: 'Birokrasi & Relawan Tangsel', share: 65, color: '#064E3B' },
        { segment: 'Pengusaha & Majelis Taklim', share: 25, color: '#0A5C36' },
        { segment: 'Keluarga Besar', share: 10, color: '#34D399' },
      ],
    },
  ];

  const selectedRival = rivals.find((r) => r.id === selectedRivalId) || rivals[0];

  // Helper calculation for SVG Horizon Bar Chart
  const minVote = 140000;
  const maxVote = 320000;
  const getBarWidthPct = (val: number) => {
    return Math.max(8, Math.min(100, ((val - minVote) / (maxVote - minVote)) * 100));
  };
  const targetThresholdPct = ((targetQuotaPKB2 - minVote) / (maxVote - minVote)) * 100;

  // Handle Form Submission for New Recon Report
  const handleAddRecon = (e: React.FormEvent) => {
    e.preventDefault();
    if (!newReconDesc.trim()) return;

    const partyShort = newReconRival.includes('PDIP')
      ? 'PDIP'
      : newReconRival.includes('NasDem')
      ? 'NasDem'
      : newReconRival.includes('GOLKAR')
      ? 'GOLKAR'
      : 'OPOSISI';

    const newReport: ReconReport = {
      id: `RCN-${Date.now().toString().slice(-4)}`,
      rivalId: 'CUSTOM-RIV',
      rivalName: newReconRival,
      partyShort,
      timestamp: 'Baru saja',
      activityType: newReconType,
      cityName: newReconCity,
      kecamatanName: newReconKecamatan,
      threatLevel: newReconThreat,
      estimatedHeadcount: Number(newReconHeadcount) || 500,
      reportedBy: newReconReporter || 'Tim Khusus Intelijen Banten III',
      description: newReconDesc,
      counterInstruction:
        newReconCounter ||
        'Segera konsolidasikan simpul kader terdekat dan turunkan bantuan sosial/hukum tandingan dari posko Green OS.',
    };

    setReconReports([newReport, ...reconReports]);
    setShowAddReconModal(false);
    setNewReconDesc('');
    setNewReconCounter('');
  };

  const filteredRecon = reconReports.filter((r) => {
    if (filterThreat === 'ALL') return true;
    return r.threatLevel === filterThreat;
  });

  return (
    <div className="sainte-simulator-wrapper">
      {/* ====================================================================
          1. HEADER WITH INTELLIGENCE BRIEF & QUICK METRICS
          ==================================================================== */}
      <div className="sim-header-card">
        <div className="sim-header-top">
          <div>
            <div className="sim-kicker">
              <span>Intelijen Elektoral &amp; Peringatan Dini · Dapil Banten III</span>
            </div>
            <h2 className="sim-title">Pemetaan Caleg Lawan &amp; Radar Manuver Oposisi</h2>
            <p className="sim-subtitle">
              Pusat pemantauan pergerakan lapangan caleg rival, peringatan dini manuver logistik, dan strategi penggusuran kursi lawan (Moh. Rano Alfath).
            </p>
          </div>

          <div style={{ display: 'flex', alignItems: 'center', gap: '0.6rem', flexWrap: 'wrap' }}>
            <button
              onClick={() => setActiveTabMode('recon')}
              className={`mint-btn-${activeTabMode === 'recon' ? 'primary' : 'secondary'}`}
              style={{
                fontSize: '0.8rem',
                padding: '0.45rem 0.85rem',
                display: 'flex',
                alignItems: 'center',
                gap: '0.4rem',
                background: activeTabMode === 'recon' ? '#0A5C36' : undefined,
                color: activeTabMode === 'recon' ? '#FFFFFF' : undefined,
              }}
            >
              <Radio size={15} color={activeTabMode === 'recon' ? '#34D399' : '#0A5C36'} />
              <span>Radar Manuver (Live Feed)</span>
              <span
                style={{
                  width: '8px',
                  height: '8px',
                  borderRadius: '50%',
                  background: '#EF4444',
                  boxShadow: '0 0 6px #EF4444',
                }}
              />
            </button>

            <button
              onClick={() => setActiveTabMode('horizon')}
              className={`mint-btn-${activeTabMode === 'horizon' ? 'primary' : 'secondary'}`}
              style={{ fontSize: '0.8rem', padding: '0.45rem 0.85rem' }}
            >
              <BarChart3 size={15} />
              <span>Horizon Pembagi</span>
            </button>

            <button
              onClick={() => setActiveTabMode('scatter')}
              className={`mint-btn-${activeTabMode === 'scatter' ? 'primary' : 'secondary'}`}
              style={{ fontSize: '0.8rem', padding: '0.45rem 0.85rem' }}
            >
              <Crosshair size={15} />
              <span>Kuadran Sasaran</span>
            </button>
          </div>
        </div>

        {/* 4 Metric Threat & Intelligence Gauges (10X Upgrade) */}
        <div style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fit, minmax(220px, 1fr))', gap: '1rem', marginTop: '0.75rem' }}>
          {/* Status Ancaman Terkini */}
          <div style={{ background: '#FEF2F2', border: '1px solid rgba(239, 68, 68, 0.25)', borderRadius: '12px', padding: '1rem' }}>
            <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center' }}>
              <span style={{ fontSize: '0.75rem', fontWeight: 700, color: '#B91C1C' }}>Status Ancaman</span>
              <span className="status-pill" style={{ background: '#DC2626', color: '#FFF', fontSize: '0.625rem', textTransform: 'none' }}>
                Siaga 1 Aktif
              </span>
            </div>
            <div style={{ fontSize: '1.25rem', fontWeight: 800, color: '#7F1D1D', marginTop: '0.35rem' }}>
              Kab. Tangerang
            </div>
            <span style={{ fontSize: '0.725rem', color: '#991B1B' }}>
              Marinus Gea (PDIP) gencar bagi sembako di Pasar Kemis &amp; Cikupa
            </span>
          </div>

          {/* Laporan Intel Masuk */}
          <div style={{ background: '#F8FAF9', border: '1px solid var(--mint-border)', borderRadius: '12px', padding: '1rem' }}>
            <span style={{ fontSize: '0.75rem', color: '#64748B', fontWeight: 600 }}>Manuver Terekam (24 Jam)</span>
            <div style={{ fontSize: '1.35rem', fontWeight: 800, fontFamily: 'var(--mint-font-mono)', color: '#0A5C36', marginTop: '0.35rem' }}>
              {reconReports.length} Laporan Lapangan
            </div>
            <span style={{ fontSize: '0.725rem', color: '#0A5C36' }}>
              {reconReports.filter((r) => r.threatLevel === 'KRITIS').length} Kritis ·{' '}
              {reconReports.filter((r) => r.threatLevel === 'SEDANG').length} Sedang
            </span>
          </div>

          {/* Target Kursi Rampasan Utama */}
          <div style={{ background: '#F8FAF9', border: '1px solid var(--mint-border)', borderRadius: '12px', padding: '1rem' }}>
            <span style={{ fontSize: '0.75rem', color: '#64748B', fontWeight: 600 }}>Sasaran Kursi Utama</span>
            <div style={{ fontSize: '1.35rem', fontWeight: 800, fontFamily: 'var(--mint-font-mono)', color: '#0A5C36', marginTop: '0.35rem' }}>
              Kursi #10 (PDIP)
            </div>
            <span style={{ fontSize: '0.725rem', color: '#64748B' }}>
              Ambang 178.334 · Defisit PKB tinggal <strong>+1.667</strong>
            </span>
          </div>

          {/* Quick Action Button to Report Rival Recon */}
          <div
            onClick={() => setShowAddReconModal(true)}
            style={{
              background: 'linear-gradient(135deg, #0A5C36 0%, #064E3B 100%)',
              borderRadius: '12px',
              padding: '1rem',
              display: 'flex',
              flexDirection: 'column',
              justifyContent: 'center',
              cursor: 'pointer',
              color: '#FFFFFF',
              boxShadow: '0 4px 14px rgba(10, 92, 54, 0.25)',
              transition: 'transform 0.15s ease',
            }}
          >
            <div style={{ display: 'flex', alignItems: 'center', gap: '0.5rem' }}>
              <Plus size={16} color="#34D399" />
              <span style={{ fontSize: '0.85rem', fontWeight: 800 }}>Input Laporan Manuver</span>
            </div>
            <span style={{ fontSize: '0.725rem', color: '#A7F3D0', marginTop: '0.3rem' }}>
              Catat pergerakan, bagi sembako, atau lobi lawan secara real-time ➔
            </span>
          </div>
        </div>
      </div>

      {/* ====================================================================
          2. VIEW MODE 1: LIVE RECON FEED & TERRITORIAL HEATMAP (10X LIVE WIRE)
          ==================================================================== */}
      {activeTabMode === 'recon' && (
        <>
          {/* Territorial Threat Intensity Radar (SVG Area & Heat Bars) */}
          <div className="sim-table-card" style={{ padding: '1.5rem' }}>
            <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'flex-start', marginBottom: '1.25rem' }}>
              <div>
                <div style={{ display: 'flex', alignItems: 'center', gap: '0.5rem' }}>
                  <Flame size={18} color="#DC2626" />
                  <h3 className="sim-table-title" style={{ margin: 0 }}>
                    Radar Intensitas Gesekan &amp; Ancaman Teritorial (3 Wilayah Banten III)
                  </h3>
                </div>
                <p className="sim-table-sub" style={{ margin: '0.25rem 0 0' }}>
                  Analisis kuantitatif titik panas pergerakan lawan terhadap kantong suara Moh. Rano Alfath
                </p>
              </div>

              {/* Filter Threat Level */}
              <div style={{ display: 'flex', gap: '0.4rem', alignItems: 'center' }}>
                <span style={{ fontSize: '0.75rem', color: '#64748B', marginRight: '0.2rem' }}>Filter Ancaman:</span>
                {['ALL', 'KRITIS', 'SEDANG', 'RENDAH'].map((lvl) => (
                  <button
                    key={lvl}
                    onClick={() => setFilterThreat(lvl)}
                    style={{
                      background: filterThreat === lvl ? '#0A5C36' : '#F1F5F9',
                      color: filterThreat === lvl ? '#FFFFFF' : '#475569',
                      border: 'none',
                      borderRadius: '6px',
                      padding: '0.25rem 0.6rem',
                      fontSize: '0.7rem',
                      fontWeight: 700,
                      cursor: 'pointer',
                    }}
                  >
                    {lvl}
                  </button>
                ))}
              </div>
            </div>

            {/* 3 Regional Battleground Cards in Derivative Greens */}
            <div style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fit, minmax(260px, 1fr))', gap: '1rem', marginBottom: '1.25rem' }}>
              {/* Region 1: Kabupaten Tangerang */}
              <div style={{ background: '#FFF1F2', border: '1.5px solid #F43F5E', borderRadius: '14px', padding: '1.1rem' }}>
                <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center' }}>
                  <span style={{ fontSize: '0.75rem', fontWeight: 800, color: '#BE123C' }}>Kabupaten Tangerang</span>
                  <span className="status-pill" style={{ background: '#E11D48', color: '#FFF', fontSize: '0.625rem', textTransform: 'none' }}>
                    Zona Merah Aktif
                  </span>
                </div>
                <div style={{ fontSize: '1.1rem', fontWeight: 800, color: '#1E293B', marginTop: '0.35rem' }}>
                  Pasar Kemis, Cikupa, Balaraja
                </div>
                <div style={{ margin: '0.5rem 0' }}>
                  <div style={{ display: 'flex', justifyContent: 'space-between', fontSize: '0.7rem', color: '#BE123C', fontWeight: 700 }}>
                    <span>Intensitas Manuver Marinus Gea:</span>
                    <span>88% (Sangat Agresif)</span>
                  </div>
                  <div style={{ height: '6px', background: '#FFE4E6', borderRadius: '3px', marginTop: '0.2rem', overflow: 'hidden' }}>
                    <div style={{ width: '88%', height: '100%', background: '#E11D48' }} />
                  </div>
                </div>
                <p style={{ fontSize: '0.75rem', color: '#881337', margin: 0 }}>
                  Lawan membidik buruh pabrik lewat bansos. <strong>Konter:</strong> Turunkan paket Warung Mitra DaraBaru &amp; tim LBH.
                </p>
              </div>

              {/* Region 2: Kota Tangerang */}
              <div style={{ background: '#F8FAF9', border: '1px solid var(--mint-border)', borderRadius: '14px', padding: '1.1rem' }}>
                <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center' }}>
                  <span style={{ fontSize: '0.75rem', fontWeight: 800, color: '#0A5C36' }}>Kota Tangerang</span>
                  <span className="status-pill" style={{ background: '#0A5C36', color: '#FFF', fontSize: '0.625rem', textTransform: 'none' }}>
                    Benteng Pemuda KNPI
                  </span>
                </div>
                <div style={{ fontSize: '1.1rem', fontWeight: 800, color: '#1E293B', marginTop: '0.35rem' }}>
                  Pinang, Cipondoh, Karang Tengah
                </div>
                <div style={{ margin: '0.5rem 0' }}>
                  <div style={{ display: 'flex', justifyContent: 'space-between', fontSize: '0.7rem', color: '#0A5C36', fontWeight: 700 }}>
                    <span>Intensitas Manuver Wahidin Halim:</span>
                    <span>65% (Sedang)</span>
                  </div>
                  <div style={{ height: '6px', background: '#E2E8F0', borderRadius: '3px', marginTop: '0.2rem', overflow: 'hidden' }}>
                    <div style={{ width: '65%', height: '100%', background: '#0A5C36' }} />
                  </div>
                </div>
                <p style={{ fontSize: '0.75rem', color: '#166534', margin: 0 }}>
                  WH mendekati ormas kultural. <strong>Konter:</strong> Konsolidasi total DPD KNPI bersama Moh. Rano Alfath.
                </p>
              </div>

              {/* Region 3: Tangsel */}
              <div style={{ background: '#F8FAF9', border: '1px solid var(--mint-border)', borderRadius: '14px', padding: '1.1rem' }}>
                <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center' }}>
                  <span style={{ fontSize: '0.75rem', fontWeight: 800, color: '#0F766E' }}>Kota Tangerang Selatan</span>
                  <span className="status-pill regular" style={{ fontSize: '0.625rem', textTransform: 'none' }}>
                    Zona Netral / Stabil
                  </span>
                </div>
                <div style={{ fontSize: '1.1rem', fontWeight: 800, color: '#1E293B', marginTop: '0.35rem' }}>
                  Pamulang, Serpong, Ciputat
                </div>
                <div style={{ margin: '0.5rem 0' }}>
                  <div style={{ display: 'flex', justifyContent: 'space-between', fontSize: '0.7rem', color: '#0F766E', fontWeight: 700 }}>
                    <span>Intensitas Manuver Golkar / PKS:</span>
                    <span>32% (Rendah / Rutin)</span>
                  </div>
                  <div style={{ height: '6px', background: '#E2E8F0', borderRadius: '3px', marginTop: '0.2rem', overflow: 'hidden' }}>
                    <div style={{ width: '32%', height: '100%', background: '#0F766E' }} />
                  </div>
                </div>
                <p style={{ fontSize: '0.75rem', color: '#475569', margin: 0 }}>
                  Aktivitas pengajian majelis taklim rutin. <strong>Konter:</strong> Amankan pemilih split-ticket non-partisipan.
                </p>
              </div>
            </div>

            {/* Live Wire Feed List */}
            <div style={{ display: 'flex', flexDirection: 'column', gap: '0.85rem' }}>
              <div style={{ fontSize: '0.85rem', fontWeight: 800, color: 'var(--mint-text-main)', display: 'flex', alignItems: 'center', gap: '0.4rem' }}>
                <Activity size={16} color="#0A5C36" />
                <span>Log Aktivitas &amp; Peringatan Dini Manuver Lapangan ({filteredRecon.length} Kejadian):</span>
              </div>

              {filteredRecon.map((item) => (
                <div
                  key={item.id}
                  style={{
                    background: '#FFFFFF',
                    border:
                      item.threatLevel === 'KRITIS'
                        ? '1.5px solid rgba(220, 38, 38, 0.4)'
                        : '1px solid var(--mint-border)',
                    borderRadius: '14px',
                    padding: '1.1rem 1.25rem',
                    boxShadow: 'var(--mint-shadow-card)',
                    display: 'flex',
                    flexDirection: 'column',
                    gap: '0.65rem',
                  }}
                >
                  {/* Top Bar of Feed Item */}
                  <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', flexWrap: 'wrap', gap: '0.5rem' }}>
                    <div style={{ display: 'flex', alignItems: 'center', gap: '0.5rem' }}>
                      <span
                        className="status-pill"
                        style={{
                          background:
                            item.threatLevel === 'KRITIS'
                              ? '#FEE2E2'
                              : item.threatLevel === 'SEDANG'
                              ? '#FEF3C7'
                              : '#E8F5EE',
                          color:
                            item.threatLevel === 'KRITIS'
                              ? '#B91C1C'
                              : item.threatLevel === 'SEDANG'
                              ? '#92400E'
                              : '#0A5C36',
                          fontWeight: 800,
                          fontSize: '0.675rem',
                          textTransform: 'none',
                        }}
                      >
                        {item.threatLevel === 'KRITIS' ? '⚡ Ancaman Kritis' : item.threatLevel === 'SEDANG' ? 'Sedang' : 'Rendah'}
                      </span>

                      <span
                        style={{
                          fontSize: '0.7rem',
                          fontWeight: 700,
                          color: '#0A5C36',
                          background: '#E8F5EE',
                          padding: '0.2rem 0.5rem',
                          borderRadius: '6px',
                        }}
                      >
                        {item.activityType.replace(/_/g, ' ')}
                      </span>

                      <span style={{ fontSize: '0.8rem', fontWeight: 800, color: '#0F172A' }}>
                        {item.rivalName} ({item.partyShort})
                      </span>
                    </div>

                    <div style={{ display: 'flex', alignItems: 'center', gap: '0.75rem', fontSize: '0.75rem', color: '#64748B' }}>
                      <span style={{ display: 'flex', alignItems: 'center', gap: '0.25rem' }}>
                        <MapPin size={13} color="#0A5C36" />
                        {item.cityName} ({item.kecamatanName})
                      </span>
                      <span style={{ display: 'flex', alignItems: 'center', gap: '0.25rem' }}>
                        <Clock size={13} />
                        {item.timestamp}
                      </span>
                    </div>
                  </div>

                  {/* Brief Teaser & Click-to-Expand Action */}
                  <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', gap: '0.75rem' }}>
                    <div style={{ fontSize: '0.825rem', color: '#334155', fontWeight: 500, overflow: 'hidden', textOverflow: 'ellipsis', whiteSpace: 'nowrap', flex: 1 }}>
                      {item.description}
                    </div>
                    <button
                      onClick={() => toggleExpand(item.id)}
                      style={{
                        background: '#F1F5F9',
                        border: 'none',
                        borderRadius: '6px',
                        padding: '0.3rem 0.65rem',
                        color: '#0A5C36',
                        fontSize: '0.75rem',
                        fontWeight: 700,
                        cursor: 'pointer',
                        display: 'inline-flex',
                        alignItems: 'center',
                        gap: '0.25rem',
                        whiteSpace: 'nowrap',
                        flexShrink: 0,
                      }}
                    >
                      <span>{expandedReconIds[item.id] ? 'Tutup Rincian ▲' : 'Lihat Kronologi & Aksi ▼'}</span>
                    </button>
                  </div>

                  {/* Expanded Detail Box: Only shown when clicked */}
                  {expandedReconIds[item.id] && (
                    <div style={{ display: 'flex', flexDirection: 'column', gap: '0.65rem', borderTop: '1px dashed #E2E8F0', paddingTop: '0.65rem', marginTop: '0.25rem' }}>
                      <div style={{ fontSize: '0.85rem', color: '#1E293B', lineHeight: 1.5 }}>
                        {item.description}
                      </div>

                      {/* Operational Details & Counter Action Box */}
                      <div
                        style={{
                          background: '#F0FDF4',
                          borderLeft: '3px solid #0A5C36',
                          borderRadius: '0 8px 8px 0',
                          padding: '0.65rem 0.9rem',
                          display: 'flex',
                          justifyContent: 'space-between',
                          alignItems: 'center',
                          flexWrap: 'wrap',
                          gap: '0.5rem',
                        }}
                      >
                        <div style={{ flex: 1 }}>
                          <div style={{ fontSize: '0.725rem', fontWeight: 800, color: '#064E3B', display: 'flex', alignItems: 'center', gap: '0.3rem' }}>
                            <Zap size={13} color="#0A5C36" />
                            <span>Rekomendasi Instruksi Konter Green OS:</span>
                          </div>
                          <div style={{ fontSize: '0.8rem', color: '#064E3B', marginTop: '0.2rem' }}>
                            {item.counterInstruction}
                          </div>
                        </div>

                        <div style={{ display: 'flex', alignItems: 'center', gap: '0.6rem' }}>
                          <span style={{ fontSize: '0.725rem', color: '#64748B' }}>
                            Massa Terlibat: <strong className="num-mono" style={{ color: '#0A5C36' }}>±{item.estimatedHeadcount.toLocaleString('id-ID')} Org</strong>
                          </span>
                          <button
                            type="button"
                            onClick={() =>
                              showToast(
                                `Instruksi konter dikirim ke Koordinator Dapil Kecamatan ${item.kecamatanName}.`,
                                'success',
                                'Instruksi Terkirim'
                              )
                            }
                            className="mint-btn-primary"
                            style={{ fontSize: '0.725rem', padding: '0.35rem 0.7rem' }}
                          >
                            <Send size={12} />
                            <span>Kirim Instruksi</span>
                          </button>
                        </div>
                      </div>

                      {/* Reporter tag */}
                      <div style={{ fontSize: '0.7rem', color: '#94A3B8', display: 'flex', justifyContent: 'space-between' }}>
                        <span>Sumber Intelijen: {item.reportedBy}</span>
                        <span>ID Laporan: {item.id}</span>
                      </div>
                    </div>
                  )}
                </div>
              ))}
            </div>
          </div>
        </>
      )}

      {/* ====================================================================
          3. VIEW MODE 2: HORIZON SAINTE-LAGUË BAR CHART
          ==================================================================== */}
      {activeTabMode === 'horizon' && (
        <div className="sim-table-card" style={{ padding: '1.5rem' }}>
          <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'flex-start', marginBottom: '1.25rem' }}>
            <div>
              <div style={{ display: 'flex', alignItems: 'center', gap: '0.5rem' }}>
                <BarChart3 size={18} color="#0A5C36" />
                <h3 className="sim-table-title" style={{ margin: 0 }}>
                  Visualisasi Horizon Pembagi Sainte-Laguë &amp; Garis Gusur Kursi 10
                </h3>
              </div>
              <p className="sim-table-sub" style={{ margin: '0.25rem 0 0' }}>
                Perbandingan kekuatan pembagi 8 Caleg rival terhadap garis ambang kursi ke-2 PKB (180.000 suara).
              </p>
            </div>

            {/* Legend */}
            <div style={{ display: 'flex', gap: '1rem', alignItems: 'center', fontSize: '0.75rem', color: '#475569' }}>
              <div style={{ display: 'flex', alignItems: 'center', gap: '0.35rem' }}>
                <div style={{ width: '12px', height: '12px', borderRadius: '3px', background: 'linear-gradient(90deg, #0A5C36, #10B981)' }} />
                <span>Target PKB Kursi 2 (180k)</span>
              </div>
              <div style={{ display: 'flex', alignItems: 'center', gap: '0.35rem' }}>
                <div style={{ width: '12px', height: '12px', borderRadius: '3px', background: '#DC2626' }} />
                <span>Tergusur (Di Bawah Garis)</span>
              </div>
              <div style={{ display: 'flex', alignItems: 'center', gap: '0.35rem' }}>
                <div style={{ width: '12px', height: '12px', borderRadius: '3px', background: '#0F766E' }} />
                <span>Kursi Aman Lawan</span>
              </div>
            </div>
          </div>

          {/* SVG / Canvas Horizon Visual Container */}
          <div style={{ position: 'relative', background: '#F8FAF9', borderRadius: '14px', padding: '1.25rem 1.5rem', border: '1px solid var(--mint-border)' }}>
            {/* Vertical Threshold Cutoff Line: Target PKB Kursi 2 (180.000) */}
            <div
              style={{
                position: 'absolute',
                top: '12px',
                bottom: '36px',
                left: `calc(190px + (100% - 210px) * ${targetThresholdPct / 100})`,
                width: '2px',
                background: '#0A5C36',
                borderLeft: '2px dashed #0A5C36',
                zIndex: 5,
                pointerEvents: 'none',
              }}
            >
              <div
                style={{
                  position: 'absolute',
                  top: '-10px',
                  left: '50%',
                  transform: 'translateX(-50%)',
                  background: '#0A5C36',
                  color: '#FFFFFF',
                  padding: '0.2rem 0.55rem',
                  borderRadius: '10px',
                  fontSize: '0.675rem',
                  fontWeight: 800,
                  whiteSpace: 'nowrap',
                  boxShadow: '0 2px 8px rgba(10, 92, 54, 0.3)',
                }}
              >
                ★ Ambang Gusur PKB: 180.000
              </div>
            </div>

            {/* List of Horizontal Contender Bars */}
            <div style={{ display: 'flex', flexDirection: 'column', gap: '0.85rem' }}>
              {/* PKB Benchmarks First */}
              <div
                style={{
                  display: 'flex',
                  alignItems: 'center',
                  background: 'rgba(16, 185, 129, 0.08)',
                  padding: '0.45rem 0.65rem',
                  borderRadius: '10px',
                  border: '1px solid rgba(16, 185, 129, 0.3)',
                }}
              >
                <div style={{ width: '175px', flexShrink: 0 }}>
                  <div style={{ fontWeight: 800, color: '#064E3B', fontSize: '0.825rem' }}>
                    PKB (Target Kursi 2)
                  </div>
                  <div style={{ fontSize: '0.675rem', color: '#047857' }}>
                    Pembagi ÷ 3 (540k / 3)
                  </div>
                </div>

                <div style={{ flex: 1, position: 'relative', height: '24px', display: 'flex', alignItems: 'center' }}>
                  <div
                    style={{
                      height: '100%',
                      width: `${targetThresholdPct}%`,
                      background: 'linear-gradient(90deg, #0A5C36 0%, #10B981 100%)',
                      borderRadius: '6px',
                      display: 'flex',
                      alignItems: 'center',
                      justifyContent: 'flex-end',
                      paddingRight: '8px',
                      color: '#FFF',
                      fontSize: '0.75rem',
                      fontWeight: 800,
                      boxShadow: '0 2px 8px rgba(16, 185, 129, 0.35)',
                    }}
                  >
                    180.000
                  </div>
                </div>
              </div>

              {/* Rival Bars */}
              {rivals.map((r) => {
                const isOvertaken = r.effectiveVotes2024 < targetQuotaPKB2;
                const isSelected = selectedRivalId === r.id;
                const barWidth = getBarWidthPct(r.effectiveVotes2024);

                return (
                  <div
                    key={r.id}
                    onClick={() => setSelectedRivalId(r.id)}
                    style={{
                      display: 'flex',
                      alignItems: 'center',
                      cursor: 'pointer',
                      padding: '0.35rem 0.65rem',
                      borderRadius: '10px',
                      background: isSelected ? '#FFFFFF' : 'transparent',
                      border: isSelected ? '1px solid #0A5C36' : '1px solid transparent',
                      boxShadow: isSelected ? '0 2px 8px rgba(10, 92, 54, 0.12)' : 'none',
                      transition: 'all 0.15s ease',
                    }}
                  >
                    {/* Name & Party */}
                    <div style={{ width: '175px', flexShrink: 0 }}>
                      <div style={{ fontWeight: 700, color: 'var(--mint-text-main)', fontSize: '0.8rem', whiteSpace: 'nowrap', overflow: 'hidden', textOverflow: 'ellipsis' }}>
                        #{r.seatRank2024} {r.name.split(',')[0]}
                      </div>
                      <div style={{ fontSize: '0.675rem', color: 'var(--mint-text-muted)' }}>
                        {r.shortParty} · ÷{r.divisor2024}
                      </div>
                    </div>

                    {/* Bar track */}
                    <div style={{ flex: 1, position: 'relative', height: '22px', display: 'flex', alignItems: 'center' }}>
                      <div
                        style={{
                          height: '100%',
                          width: `${barWidth}%`,
                          background: isOvertaken
                            ? 'linear-gradient(90deg, #DC2626 0%, #EF4444 100%)'
                            : r.isPrimaryTarget
                            ? 'linear-gradient(90deg, #1E3A8A 0%, #3B82F6 100%)'
                            : 'linear-gradient(90deg, #0F766E 0%, #14B8A6 100%)',
                          borderRadius: '6px',
                          display: 'flex',
                          alignItems: 'center',
                          justifyContent: 'flex-end',
                          paddingRight: '8px',
                          color: '#FFF',
                          fontSize: '0.725rem',
                          fontWeight: 700,
                          transition: 'width 0.4s ease',
                        }}
                      >
                        {r.effectiveVotes2024.toLocaleString('id-ID')}
                      </div>

                      {/* Status Tag on Right */}
                      <span
                        style={{
                          marginLeft: '10px',
                          fontSize: '0.675rem',
                          fontWeight: 700,
                          color: isOvertaken ? '#DC2626' : r.isPrimaryTarget ? '#0A5C36' : '#64748B',
                        }}
                      >
                        {isOvertaken
                          ? `Tergusur (-${(targetQuotaPKB2 - r.effectiveVotes2024).toLocaleString('id-ID')})`
                          : r.isPrimaryTarget
                          ? `Defisit Tipis (+${(r.effectiveVotes2024 - targetQuotaPKB2).toLocaleString('id-ID')})`
                          : `Aman (+${(r.effectiveVotes2024 - targetQuotaPKB2).toLocaleString('id-ID')})`}
                      </span>
                    </div>
                  </div>
                );
              })}
            </div>

            {/* X-Axis Scale Labels */}
            <div
              style={{
                display: 'flex',
                justifyContent: 'space-between',
                marginTop: '1.25rem',
                paddingLeft: '175px',
                fontSize: '0.675rem',
                color: '#94A3B8',
                borderTop: '1px solid #E2E8F0',
                paddingTop: '0.5rem',
              }}
            >
              <span>140.000</span>
              <span>180.000 (Ambang Kursi 10)</span>
              <span>220.000</span>
              <span>260.000</span>
              <span>300.000+ Suara</span>
            </div>
          </div>
        </div>
      )}

      {/* ====================================================================
          4. VIEW MODE 3: 2D SCATTER & VULNERABILITY MATRIX
          ==================================================================== */}
      {activeTabMode === 'scatter' && (
        <div className="sim-table-card" style={{ padding: '1.5rem' }}>
          <div style={{ marginBottom: '1rem' }}>
            <div style={{ display: 'flex', alignItems: 'center', gap: '0.5rem' }}>
              <Crosshair size={18} color="#0A5C36" />
              <h3 className="sim-table-title" style={{ margin: 0 }}>
                Matriks Kuadran Kerentanan vs Suara Efektif (Battleground 2029)
              </h3>
            </div>
            <p className="sim-table-sub" style={{ margin: '0.25rem 0 0' }}>
              Memetakan Caleg Lawan berdasarkan volume suara (Sumbu X) dan tingkat kerentanan infiltrasi (Sumbu Y).
            </p>
          </div>

          <div style={{ position: 'relative', width: '100%', height: '320px', background: '#F8FAF9', borderRadius: '14px', border: '1px solid var(--mint-border)', padding: '1.5rem' }}>
            <div
              style={{
                position: 'absolute',
                left: '60px',
                top: '20px',
                width: 'calc(50% - 30px)',
                height: 'calc(50% - 20px)',
                background: 'rgba(239, 68, 68, 0.06)',
                border: '1.5px dashed rgba(220, 38, 38, 0.4)',
                borderRadius: '8px',
                pointerEvents: 'none',
              }}
            >
              <div style={{ padding: '0.5rem', fontSize: '0.675rem', fontWeight: 800, color: '#B91C1C' }}>
                ZONA TARGET INFILTRASI PKB (Rentang 160k - 190k, Kerentanan &gt; 70%)
              </div>
            </div>

            <div
              style={{
                position: 'absolute',
                right: '20px',
                bottom: '40px',
                width: 'calc(50% - 30px)',
                height: 'calc(50% - 20px)',
                background: 'rgba(10, 92, 54, 0.04)',
                border: '1px solid rgba(10, 92, 54, 0.15)',
                borderRadius: '8px',
                pointerEvents: 'none',
              }}
            >
              <div style={{ padding: '0.5rem', fontSize: '0.675rem', fontWeight: 700, color: '#0A5C36', textAlign: 'right' }}>
                BENTENG SOLID LAWAN (Suara &gt; 200k, Kerentanan Rendah)
              </div>
            </div>

            <svg width="100%" height="100%" style={{ overflow: 'visible' }}>
              <line x1="60" y1="260" x2="100%" y2="260" stroke="#CBD5E1" strokeWidth="1.5" />
              <line x1="60" y1="20" x2="60" y2="260" stroke="#CBD5E1" strokeWidth="1.5" />
              <line x1="60" y1="140" x2="100%" y2="140" stroke="#E2E8F0" strokeDasharray="4 4" />
              <line x1="50%" y1="20" x2="50%" y2="260" stroke="#E2E8F0" strokeDasharray="4 4" />

              {rivals.map((r) => {
                const xPct = 60 + ((r.effectiveVotes2024 - 150000) / (310000 - 150000)) * 580;
                const yPos = 260 - r.vulnerabilityScore * 230;
                const isSelected = selectedRivalId === r.id;

                return (
                  <g
                    key={r.id}
                    onClick={() => setSelectedRivalId(r.id)}
                    style={{ cursor: 'pointer' }}
                  >
                    <circle
                      cx={xPct}
                      cy={yPos}
                      r={isSelected ? 14 : r.isPrimaryTarget ? 11 : 8}
                      fill={r.isPrimaryTarget ? '#DC2626' : isSelected ? '#0A5C36' : '#64748B'}
                      stroke="#FFFFFF"
                      strokeWidth="2.5"
                      style={{ filter: isSelected ? 'drop-shadow(0 0 8px rgba(10, 92, 54, 0.5))' : 'none' }}
                    />
                    <text
                      x={xPct}
                      y={yPos - 12}
                      textAnchor="middle"
                      fontSize="10"
                      fontWeight="700"
                      fill={r.isPrimaryTarget ? '#B91C1C' : '#1E293B'}
                    >
                      {r.shortParty}
                    </text>
                  </g>
                );
              })}
            </svg>
          </div>
        </div>
      )}

      {/* ====================================================================
          5. INTERACTIVE ATTACK DOCTRINE INSPECTOR (SELECTED CANDIDATE)
          ==================================================================== */}
      {selectedRival && (
        <div
          style={{
            background: '#FFFFFF',
            border: '1px solid var(--mint-border)',
            borderRadius: '20px',
            padding: '1.5rem',
            boxShadow: 'var(--mint-shadow-card)',
            display: 'flex',
            flexDirection: 'column',
            gap: '1.25rem',
          }}
        >
          <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'flex-start' }}>
            <div style={{ display: 'flex', alignItems: 'center', gap: '0.85rem' }}>
              <div
                style={{
                  width: '44px',
                  height: '44px',
                  borderRadius: '12px',
                  background: selectedRival.isPrimaryTarget ? '#FEE2E2' : '#E8F5EE',
                  display: 'flex',
                  alignItems: 'center',
                  justifyContent: 'center',
                }}
              >
                <Target size={22} color={selectedRival.isPrimaryTarget ? '#DC2626' : '#0A5C36'} />
              </div>
              <div>
                <div style={{ display: 'flex', alignItems: 'center', gap: '0.6rem' }}>
                  <h3 style={{ margin: 0, fontSize: '1.2rem', color: 'var(--mint-text-main)' }}>
                    {selectedRival.name}
                  </h3>
                  <span
                    className="status-pill"
                    style={{
                      background: selectedRival.isPrimaryTarget ? '#DC2626' : '#0A5C36',
                      color: '#FFF',
                      fontSize: '0.7rem',
                    }}
                  >
                    {selectedRival.isPrimaryTarget ? 'TARGET SASARAN UTAMA' : 'MONITORING TAKTIS'}
                  </span>
                </div>
                <p style={{ margin: '0.25rem 0 0', fontSize: '0.825rem', color: 'var(--mint-text-muted)' }}>
                  {selectedRival.party} · Kursi #{selectedRival.seatRank2024} (Pembagi ÷{selectedRival.divisor2024} = {selectedRival.effectiveVotes2024.toLocaleString('id-ID')} Suara)
                </p>
              </div>
            </div>

            <div style={{ textAlign: 'right' }}>
              <span style={{ fontSize: '0.7rem', color: '#64748B', display: 'block' }}>Skor Kerentanan Kursi:</span>
              <span className="num-mono bold" style={{ fontSize: '1.4rem', color: selectedRival.vulnerabilityScore > 0.7 ? '#DC2626' : '#0A5C36' }}>
                {(selectedRival.vulnerabilityScore * 100).toFixed(0)}%
              </span>
            </div>
          </div>

          <div style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fit, minmax(280px, 1fr))', gap: '1rem' }}>
            <div style={{ background: '#F8FAF9', padding: '1rem', borderRadius: '12px', border: '1px solid var(--mint-border)' }}>
              <div style={{ fontSize: '0.75rem', fontWeight: 800, color: '#0A5C36', marginBottom: '0.4rem' }}>
                BENTENG &amp; ANATOMI BASIS
              </div>
              <div style={{ fontSize: '0.85rem', fontWeight: 700, color: '#1E293B', marginBottom: '0.35rem' }}>
                {selectedRival.strongholdArea}
              </div>
              <p style={{ fontSize: '0.8rem', color: '#475569', margin: 0, lineHeight: 1.45 }}>
                {selectedRival.vulnerabilityNotes}
              </p>
            </div>

            <div style={{ background: '#F8FAF9', padding: '1rem', borderRadius: '12px', border: '1px solid var(--mint-border)' }}>
              <div style={{ fontSize: '0.75rem', fontWeight: 800, color: '#0A5C36', marginBottom: '0.5rem' }}>
                STRUKTUR SEGMENTASI ELEKTORAL
              </div>

              <div style={{ display: 'flex', height: '14px', borderRadius: '6px', overflow: 'hidden', marginBottom: '0.75rem' }}>
                {selectedRival.sliceDistribution.map((slice, idx) => (
                  <div
                    key={idx}
                    style={{
                      width: `${slice.share}%`,
                      background: slice.color,
                      height: '100%',
                    }}
                    title={`${slice.segment}: ${slice.share}%`}
                  />
                ))}
              </div>

              <div style={{ display: 'flex', flexDirection: 'column', gap: '0.35rem' }}>
                {selectedRival.sliceDistribution.map((slice, idx) => (
                  <div key={idx} style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', fontSize: '0.75rem' }}>
                    <div style={{ display: 'flex', alignItems: 'center', gap: '0.4rem' }}>
                      <div style={{ width: '8px', height: '8px', borderRadius: '2px', background: slice.color }} />
                      <span style={{ color: '#334155' }}>{slice.segment}</span>
                    </div>
                    <span className="num-mono bold" style={{ color: '#0A5C36' }}>{slice.share}%</span>
                  </div>
                ))}
              </div>
            </div>

            <div style={{ background: '#F0FDF4', padding: '1rem', borderRadius: '12px', border: '1px solid rgba(16, 185, 129, 0.3)' }}>
              <div style={{ display: 'flex', alignItems: 'center', gap: '0.4rem', color: '#064E3B', fontSize: '0.75rem', fontWeight: 800, marginBottom: '0.4rem' }}>
                <Zap size={14} color="#0A5C36" />
                <span>DOKTRIN OPERASI GREEN OS</span>
              </div>
              <p style={{ fontSize: '0.8rem', color: '#064E3B', margin: 0, lineHeight: 1.5, fontWeight: 500 }}>
                {selectedRival.counterDoctrine}
              </p>
            </div>
          </div>
        </div>
      )}

      {/* ====================================================================
          6. TABEL MATRIKS PROFIL & PAGINASI ANTI-SLOP
          ==================================================================== */}
      <div className="sim-table-card">
        <div className="sim-table-header">
          <div>
            <h3 className="sim-table-title">Matriks Data 8 Caleg Terpilih &amp; Potensi Overtake</h3>
            <p className="sim-table-sub">Data komparatif riil KPU 2024 dan simulasi penggusuran kursi ke-10 untuk Pemilu 2029</p>
          </div>
          <span className="num-mono" style={{ fontSize: '0.8rem', color: 'var(--mint-text-muted)' }}>
            Total <strong>{rivals.length}</strong> Caleg Dipetakan
          </span>
        </div>

        <table className="sim-data-table">
          <thead>
            <tr>
              <th>Partai &amp; Nama Caleg</th>
              <th style={{ textAlign: 'center' }}>Kursi #</th>
              <th>Pembagi</th>
              <th style={{ textAlign: 'right' }}>Suara Pembagi</th>
              <th style={{ textAlign: 'center' }}>Kerentanan</th>
              <th>Benteng Utama</th>
              <th style={{ textAlign: 'center' }}>Status Target</th>
            </tr>
          </thead>
          <tbody>
            {rivals.slice((currentPage - 1) * pageSize, currentPage * pageSize).map((r) => {
              const isSelected = selectedRivalId === r.id;
              return (
                <tr
                  key={r.id}
                  style={{
                    cursor: 'pointer',
                    background: isSelected ? 'rgba(10, 92, 54, 0.04)' : undefined,
                  }}
                  onClick={() => setSelectedRivalId(r.id)}
                >
                  <td>
                    <div style={{ display: 'flex', alignItems: 'center', gap: '0.6rem' }}>
                      <span className="party-dot" style={{ backgroundColor: r.partyColor }} />
                      <div>
                        <div style={{ fontWeight: 700, color: 'var(--mint-text-main)' }}>
                          {r.name}
                        </div>
                        <div style={{ fontSize: '0.725rem', color: 'var(--mint-text-muted)' }}>
                          {r.party}
                        </div>
                      </div>
                    </div>
                  </td>
                  <td style={{ textAlign: 'center' }}>
                    <span className="num-mono bold">#{r.seatRank2024}</span>
                  </td>
                  <td>
                    <span className="divisor-tag">÷ {r.divisor2024}</span>
                  </td>
                  <td style={{ textAlign: 'right' }}>
                    <span className="num-mono bold" style={{ color: r.effectiveVotes2024 < targetQuotaPKB2 ? '#DC2626' : '#0A5C36' }}>
                      {r.effectiveVotes2024.toLocaleString('id-ID')}
                    </span>
                  </td>
                  <td style={{ textAlign: 'center' }}>
                    <span
                      className="num-mono bold"
                      style={{
                        color: r.vulnerabilityScore >= 0.75 ? '#DC2626' : '#0A5C36',
                      }}
                    >
                      {(r.vulnerabilityScore * 100).toFixed(0)}%
                    </span>
                  </td>
                  <td>
                    <span style={{ fontSize: '0.785rem', color: '#475569' }}>{r.strongholdArea}</span>
                  </td>
                  <td style={{ textAlign: 'center' }}>
                    {r.isPrimaryTarget ? (
                      <span
                        className="status-pill"
                        style={{ background: '#FEE2E2', color: '#B91C1C', fontWeight: 800, textTransform: 'none' }}
                      >
                        Target Utama
                      </span>
                    ) : (
                      <span className="status-pill regular" style={{ textTransform: 'none' }}>Dipantau</span>
                    )}
                  </td>
                </tr>
              );
            })}
          </tbody>
        </table>

        {/* Anti-Slop Pagination */}
        <Pagination
          currentPage={currentPage}
          totalItems={rivals.length}
          pageSize={pageSize}
          onPageChange={setCurrentPage}
          itemLabel="Caleg Rival"
        />
      </div>

      {/* ====================================================================
          7. MODAL: INPUT LAPORAN INTELIJEN MANUVER LAWAN (FIELD RECON)
          ==================================================================== */}
      {showAddReconModal && (
        <div
          style={{
            position: 'fixed',
            inset: 0,
            background: 'rgba(15, 23, 42, 0.45)',
            backdropFilter: 'blur(4px)',
            display: 'flex',
            alignItems: 'center',
            justifyContent: 'center',
            zIndex: 9999,
            padding: '1rem',
          }}
        >
          <div
            style={{
              background: '#FFFFFF',
              borderRadius: '20px',
              maxWidth: '560px',
              width: '100%',
              padding: '1.75rem',
              boxShadow: '0 20px 40px rgba(0, 0, 0, 0.15)',
              display: 'flex',
              flexDirection: 'column',
              gap: '1.25rem',
            }}
          >
            <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center' }}>
              <div style={{ display: 'flex', alignItems: 'center', gap: '0.5rem' }}>
                <Radio size={18} color="#0A5C36" />
                <h3 style={{ margin: 0, fontSize: '1.15rem', color: 'var(--mint-text-main)' }}>
                  Input Laporan Manuver Lawan (Field Recon)
                </h3>
              </div>
              <button
                onClick={() => setShowAddReconModal(false)}
                style={{ background: 'transparent', border: 'none', cursor: 'pointer', color: '#94A3B8' }}
              >
                <X size={18} />
              </button>
            </div>

            <form onSubmit={handleAddRecon} style={{ display: 'flex', flexDirection: 'column', gap: '1rem' }}>
              <div>
                <label style={{ display: 'block', fontSize: '0.8rem', fontWeight: 700, marginBottom: '0.35rem' }}>
                  Caleg / Partai Lawan
                </label>
                <select
                  value={newReconRival}
                  onChange={(e) => setNewReconRival(e.target.value)}
                  className="mint-search-input"
                  style={{ width: '100%' }}
                >
                  <option value="Marinus Gea, S.E., M.Ak. (PDIP)">Marinus Gea, S.E., M.Ak. (PDIP Kursi 10)</option>
                  <option value="Dr. H. Wahidin Halim, M.Si. (NasDem)">Dr. H. Wahidin Halim, M.Si. (NasDem Kursi 7)</option>
                  <option value="Hj. Airin Rachmi Diany, S.H. (GOLKAR)">Hj. Airin Rachmi Diany, S.H. (GOLKAR Kursi 1)</option>
                  <option value="Habib Idrus Salim Aljufri (PKS)">Habib Idrus Salim Aljufri (PKS Kursi 3)</option>
                  <option value="Okta Kumala Dewi, S.E. (PAN)">Okta Kumala Dewi, S.E. (PAN Kursi 8)</option>
                  <option value="H. Zulfikar Hamonangan, S.H. (Demokrat)">H. Zulfikar Hamonangan, S.H. (Demokrat Kursi 6)</option>
                  <option value="Kubu Oposisi / Caleg Lain">Kubu Oposisi / Caleg Lain</option>
                </select>
              </div>

              <div style={{ display: 'grid', gridTemplateColumns: '1fr 1fr', gap: '0.75rem' }}>
                <div>
                  <label style={{ display: 'block', fontSize: '0.8rem', fontWeight: 700, marginBottom: '0.35rem' }}>
                    Jenis Manuver Lapangan
                  </label>
                  <select
                    value={newReconType}
                    onChange={(e) => setNewReconType(e.target.value as ActivityType)}
                    className="mint-search-input"
                    style={{ width: '100%' }}
                  >
                    <option value="BAGI_SEMBAKO">Bagi-Bagi Sembako Murah</option>
                    <option value="PENGGALANGAN_BURUH">Penggalangan Serikat Buruh</option>
                    <option value="KONSOLIDASI_ORMAS">Konsolidasi Ormas / Tokoh</option>
                    <option value="SOWAN_TOKOH">Sowan Kiai / Majelis Taklim</option>
                    <option value="TURNAMEN_PEMUDA">Turnamen Pemuda / E-Sports</option>
                    <option value="LOGISTIK_AMUNISI">Penyebaran Logistik APK / Uang</option>
                  </select>
                </div>

                <div>
                  <label style={{ display: 'block', fontSize: '0.8rem', fontWeight: 700, marginBottom: '0.35rem' }}>
                    Tingkat Ancaman
                  </label>
                  <select
                    value={newReconThreat}
                    onChange={(e) => setNewReconThreat(e.target.value as 'KRITIS' | 'SEDANG' | 'RENDAH')}
                    className="mint-search-input"
                    style={{ width: '100%' }}
                  >
                    <option value="KRITIS">KRITIS (Menyerang Basis Inti PKB)</option>
                    <option value="SEDANG">SEDANG (Manuver di Wilayah Swing)</option>
                    <option value="RENDAH">RENDAH (Aktivitas Internal Rutin)</option>
                  </select>
                </div>
              </div>

              <div style={{ display: 'grid', gridTemplateColumns: '1fr 1fr', gap: '0.75rem' }}>
                <div>
                  <label style={{ display: 'block', fontSize: '0.8rem', fontWeight: 700, marginBottom: '0.35rem' }}>
                    Kabupaten / Kota
                  </label>
                  <select
                    value={newReconCity}
                    onChange={(e) => setNewReconCity(e.target.value)}
                    className="mint-search-input"
                    style={{ width: '100%' }}
                  >
                    <option value="Kabupaten Tangerang">Kabupaten Tangerang</option>
                    <option value="Kota Tangerang">Kota Tangerang</option>
                    <option value="Kota Tangerang Selatan">Kota Tangerang Selatan</option>
                  </select>
                </div>

                <div>
                  <label style={{ display: 'block', fontSize: '0.8rem', fontWeight: 700, marginBottom: '0.35rem' }}>
                    Kecamatan / Kelurahan
                  </label>
                  <input
                    type="text"
                    required
                    placeholder="Contoh: Pasar Kemis / Sindang Sari"
                    value={newReconKecamatan}
                    onChange={(e) => setNewReconKecamatan(e.target.value)}
                    className="mint-search-input"
                    style={{ width: '100%' }}
                  />
                </div>
              </div>

              <div>
                <label style={{ display: 'block', fontSize: '0.8rem', fontWeight: 700, marginBottom: '0.35rem' }}>
                  Deskripsi Temuan Lapangan
                </label>
                <textarea
                  required
                  rows={3}
                  placeholder="Detail apa yang dilakukan kubu lawan, berapa kuota sembako/dana, siapa tokoh yang diajak..."
                  value={newReconDesc}
                  onChange={(e) => setNewReconDesc(e.target.value)}
                  className="mint-search-input"
                  style={{ width: '100%', borderRadius: '10px', resize: 'vertical' }}
                />
              </div>

              <div>
                <label style={{ display: 'block', fontSize: '0.8rem', fontWeight: 700, marginBottom: '0.35rem' }}>
                  Rekomendasi Respons Konter (Green OS)
                </label>
                <input
                  type="text"
                  placeholder="Contoh: Terjunkan paket kupon warung atau buka konsultasi hukum LBH"
                  value={newReconCounter}
                  onChange={(e) => setNewReconCounter(e.target.value)}
                  className="mint-search-input"
                  style={{ width: '100%' }}
                />
              </div>

              <div style={{ display: 'flex', justifyContent: 'flex-end', gap: '0.75rem', marginTop: '0.5rem' }}>
                <button
                  type="button"
                  onClick={() => setShowAddReconModal(false)}
                  className="mint-btn-secondary"
                >
                  Batal
                </button>
                <button type="submit" className="mint-btn-primary">
                  Simpan &amp; Siarkan Radar
                </button>
              </div>
            </form>
          </div>
        </div>
      )}
    </div>
  );
};
