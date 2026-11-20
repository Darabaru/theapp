import React, { useState, useEffect } from 'react';
import {
  Target,
  BarChart3,
  Crosshair,
  Activity,
  Zap,
  Radio,
  Plus,
  Send,
  MapPin,
  Clock,
  Flame,
  X,
  ChevronRight,
} from 'lucide-react';
import { Pagination } from './Pagination';
import { useGreenToast } from './GreenToastContext';
import { client } from '../supabaseClient';
import { greenService } from './greenService';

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
  machineStrength: number; // 0 - 1 (X-axis: kekuatan mesin partai)
  basePressure: number; // 0 - 1 (Y-axis: tekanan ke basis PKB)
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

const ACTIVITY_LABELS: Record<string, string> = {
  BAGI_SEMBAKO: 'Bagi Sembako',
  KONSOLIDASI_ORMAS: 'Konsolidasi Ormas',
  SOWAN_TOKOH: 'Sowan Tokoh',
  PENGGALANGAN_BURUH: 'Penggalangan Buruh',
  TURNAMEN_PEMUDA: 'Turnamen Pemuda',
  LOGISTIK_AMUNISI: 'Logistik & APK',
  BANNER_SERANGAN: 'Banner Serangan',
};

function formatActivityType(kind: string): string {
  if (ACTIVITY_LABELS[kind]) return ACTIVITY_LABELS[kind];
  return kind
    .toLowerCase()
    .split('_')
    .map((w) => (w ? w[0].toUpperCase() + w.slice(1) : ''))
    .join(' ');
}

function formatThreatLabel(level: string): string {
  if (level === 'KRITIS') return 'Kritis';
  if (level === 'SEDANG') return 'Sedang';
  if (level === 'RENDAH') return 'Rendah';
  return 'Semua';
}

const DEFAULT_RECON_REPORTS: ReconReport[] = [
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
    description:
      'Kubu Marinus Gea menurunkan 1.500 paket beras 5kg dan minyak murah di permukiman buruh Pasar Kemis untuk mengantisipasi penetrasi Warung DaraBaru.',
    counterInstruction:
      'Aktivasi voucher sembako digital gratis di 6 Warung Mitra DaraBaru terdekat & perintahkan Fatayat NU gelar pengajian akbar tandingan.',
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
    description:
      'Wahidin Halim mengumpulkan 40 tokoh Betawi dan pengurus ormas lokal di kediamannya, menjanjikan insentif sekretariat bersama untuk membendung pengaruh Moh. Rano Alfath.',
    counterInstruction:
      'Bung Ilham Ramadhan (DPD KNPI) adakan konsolidasi pemuda tandingan di Cipondoh dan perkuat branding advokasi hukum Komisi III DPR RI.',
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
    description:
      'Tim Marinus mencoba melobi pimpinan mandor pabrik Cikupa dengan komitmen bantuan dana taktis pasca pemecatan buruh.',
    counterInstruction:
      'Adv. Reza Pratama (LBH Keadilan Buruh Komisi III) buka Posko Konsultasi Hukum Ketenagakerjaan Gratis di pintu gerbang utama pabrik.',
  },
  {
    id: 'RCN-004',
    rivalId: 'RIV-GOLKAR-1',
    rivalName: 'Hj. Airin Rachmi Diany, S.H., M.H.',
    partyShort: 'Golkar',
    timestamp: '17 Nov 2026, 09:30 WIB',
    activityType: 'SOWAN_TOKOH',
    cityName: 'Kota Tangerang Selatan',
    kecamatanName: 'Serpong',
    threatLevel: 'RENDAH',
    estimatedHeadcount: 350,
    reportedBy: 'Relawan Mitra DaraBaru Pamulang',
    description:
      'Konsolidasi rutin pengajian Badan Kontak Majelis Taklim (BKMT) Tangsel. Tidak ada indikasi agresi ke kantong suara PKB Kabupaten Tangerang.',
    counterInstruction:
      'Pertahankan pakta non-agresi di Tangsel. Alirkan rekomendasi Split-Ticket (DPR RI ke Moh. Rano Alfath).',
  },
];

const DEFAULT_RIVALS: RivalProfile[] = [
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
    machineStrength: 0.42,
    basePressure: 0.88,
    isPrimaryTarget: true,
    strongholdArea: 'Perumahan Minoritas & Buruh Pabrik Pasar Kemis / Cikupa',
    vulnerabilityNotes:
      'Kursi ke-10 adalah ambang terendah lolos ke Senayan (178.334). Terjadi friksi internal tajam dengan kubu pendukung Rano Karno pasca Pilkada.',
    counterDoctrine:
      'Infiltrasi kantong pemilih buruh melalui Program Sembako Warung DaraBaru & penetrasi majelis taklim di radius kawasan industri Cikupa/Pasar Kemis.',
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
    shortParty: 'NasDem #1',
    partyColor: '#1E3A8A',
    seatRank2024: 7,
    divisor2024: 1,
    effectiveVotes2024: 183189,
    totalPartyVotes2024: 183189,
    vulnerabilityScore: 0.88,
    machineStrength: 0.34,
    basePressure: 0.72,
    isPrimaryTarget: true,
    strongholdArea: 'Kota Tangerang (Pinang, Cipondoh, Karang Tengah)',
    vulnerabilityNotes:
      'Basis suara murni personal figur WH yang menua. Struktur DPD NasDem Kabupaten Tangerang dan Tangsel tidak memiliki mesin kader teritorial aktif.',
    counterDoctrine:
      'Penguasaan simpul KNPI & Karang Taruna Kota Tangerang. Komparasi elektoral Moh. Rano Alfath sebagai tokoh muda progresif Komisi III DPR RI.',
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
    machineStrength: 0.36,
    basePressure: 0.56,
    isPrimaryTarget: false,
    strongholdArea: 'Kecamatan Kelapa Dua & Wilayah Urban Tangerang',
    vulnerabilityNotes:
      'Perolehan suara 2024 terbantu momentum Pilpres. Struktur pengurus ranting di 29 kecamatan Kabupaten Tangerang sangat tipis.',
    counterDoctrine:
      'Tarik pemilih kelas menengah rasional lewat isu kepastian hukum dan advokasi UMKM di Tangerang Raya.',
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
    shortParty: 'Demokrat #1',
    partyColor: '#2563EB',
    seatRank2024: 6,
    divisor2024: 1,
    effectiveVotes2024: 195421,
    totalPartyVotes2024: 195421,
    vulnerabilityScore: 0.58,
    machineStrength: 0.54,
    basePressure: 0.62,
    isPrimaryTarget: false,
    strongholdArea: 'Kabupaten Tangerang (Balaraja, Jayanti, Cisoka)',
    vulnerabilityNotes:
      'Jejaring simpatisan tradisional kuat di wilayah pelosok barat Kabupaten Tangerang, namun rentan terhadap program padat karya.',
    counterDoctrine:
      'Gunakan jejaring Kultural NU dan Posyandu DaraBaru untuk membendung ekspansi relawan di kantong pedesaan.',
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
    shortParty: 'Gerindra #1',
    partyColor: '#B91C1C',
    seatRank2024: 4,
    divisor2024: 1,
    effectiveVotes2024: 203204,
    totalPartyVotes2024: 203204,
    vulnerabilityScore: 0.3,
    machineStrength: 0.72,
    basePressure: 0.25,
    isPrimaryTarget: false,
    strongholdArea: 'Kabupaten Tangerang & Tangsel (Jaringan Prabowo)',
    vulnerabilityNotes:
      'Memiliki dukungan penuh infrastruktur koalisi nasional. Sangat sulit digeser secara frontal.',
    counterDoctrine:
      'Hindari gesekan terbuka. Jalankan strategi simbiotik: Split-ticket (Pilpres/DPRD Gerindra, DPR RI Moh. Rano Alfath).',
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
    machineStrength: 0.66,
    basePressure: 0.44,
    isPrimaryTarget: false,
    strongholdArea: 'Kompleks Menengah Muslim Pamulang, Ciputat & Kelapa Dua',
    vulnerabilityNotes:
      'Kader militan berdisiplin tinggi berbasis usrah/halaqah. Basis solid dan tidak terpengaruh sembako.',
    counterDoctrine:
      'Sasar segmen muhibbin habaib kultural melalui sowan sesepuh NU & Rabithah Alawiyah.',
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
    partyColor: '#E11D48',
    seatRank2024: 2,
    divisor2024: 1,
    effectiveVotes2024: 288756,
    totalPartyVotes2024: 288756,
    vulnerabilityScore: 0.4,
    machineStrength: 0.88,
    basePressure: 0.48,
    isPrimaryTarget: false,
    strongholdArea: 'Kultur Betawi Tangerang Raya & Kaum Urban',
    vulnerabilityNotes:
      'Popularitas figur luar biasa tinggi ("Si Doel"). Suara terkonsentrasi di figur, bukan caleg kedua.',
    counterDoctrine:
      'Biarkan suara nomor 1 mengalir ke Rano Karno, tetapi cegah limpahan sisa suara agar tidak menyelamatkan Marinus Gea (kursi 2).',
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
    shortParty: 'Golkar #1',
    partyColor: '#D97706',
    seatRank2024: 1,
    divisor2024: 1,
    effectiveVotes2024: 302878,
    totalPartyVotes2024: 302878,
    vulnerabilityScore: 0.22,
    machineStrength: 0.92,
    basePressure: 0.18,
    isPrimaryTarget: false,
    strongholdArea: 'Kota Tangerang Selatan (Jaringan Birokrasi & Tokoh)',
    vulnerabilityNotes:
      'Peraih suara terbanyak Dapil Banten III 2024. Benteng di Tangsel sangat mengakar.',
    counterDoctrine:
      'Konsolidasikan Kabupaten Tangerang & Kota Tangerang untuk menyeimbangkan hegemoni Tangsel.',
    sliceDistribution: [
      { segment: 'Birokrasi & Relawan Tangsel', share: 65, color: '#064E3B' },
      { segment: 'Pengusaha & Majelis Taklim', share: 25, color: '#0A5C36' },
      { segment: 'Keluarga Besar', share: 10, color: '#34D399' },
    ],
  },
];

const REGIONAL_PRESSURE_RINGS = [
  {
    city: 'Kab. Tangerang',
    pct: 88,
    color: '#E11D48',
    track: '#FFE4E6',
    caption: 'Sembako & lobi buruh',
    toneLabel: 'Tinggi',
  },
  {
    city: 'Kota Tangerang',
    pct: 65,
    color: '#D97706',
    track: '#FEF3C7',
    caption: 'Konsolidasi tokoh',
    toneLabel: 'Sedang',
  },
  {
    city: 'Kota Tangsel',
    pct: 32,
    color: '#0A5C36',
    track: '#D1FAE5',
    caption: 'Pengajian rutin stabil',
    toneLabel: 'Rendah',
  },
];

interface RivalIntelligenceViewProps {
  globalRegion?: 'ALL' | 'Kabupaten Tangerang' | 'Kota Tangerang' | 'Kota Tangerang Selatan';
}

export const RivalIntelligenceView: React.FC<RivalIntelligenceViewProps> = ({
  globalRegion = 'ALL',
}) => {
  const { showToast } = useGreenToast();
  const [rivals, setRivals] = useState<RivalProfile[]>(DEFAULT_RIVALS);
  const [selectedRivalId, setSelectedRivalId] = useState<string>('RIV-PDIP-2');
  const [isInspectorOpen, setIsInspectorOpen] = useState<boolean>(false);
  const [hoveredBubbleId, setHoveredBubbleId] = useState<string | null>(null);
  const [activeTabMode, setActiveTabMode] = useState<'visual' | 'recon'>('visual');
  const [expandedReconIds, setExpandedReconIds] = useState<Record<string, boolean>>({});
  const [currentPage, setCurrentPage] = useState<number>(1);
  const pageSize = 5;

  const [reconReports, setReconReports] = useState<ReconReport[]>(() => {
    try {
      const saved = localStorage.getItem(STORAGE_RECON_KEY);
      return saved ? JSON.parse(saved) : DEFAULT_RECON_REPORTS;
    } catch {
      return DEFAULT_RECON_REPORTS;
    }
  });

  useEffect(() => {
    try {
      localStorage.setItem(STORAGE_RECON_KEY, JSON.stringify(reconReports));
    } catch (e) {
      console.error('Failed to save recon feed:', e);
    }
  }, [reconReports]);

  // Non-blocking authenticated Supabase hydration
  useEffect(() => {
    let active = true;
    const hydrateFromSupabase = async () => {
      if (!client) return;
      try {
        const { data } = await client.auth.getSession();
        if (!data?.session || !active) return;
        const [rows, incidents] = await Promise.all([
          greenService.fetchCompetitors(),
          greenService.fetchIncidents(),
        ]);
        if (!active) return;
        if (rows && rows.length > 0) {
          setRivals((prev) =>
            prev.map((baseline) => {
              const match = rows.find(
                (r) =>
                  r.competitor_id === baseline.id ||
                  r.name.toLowerCase().includes(baseline.name.split(',')[0].toLowerCase())
              );
              if (!match) return baseline;
              return {
                ...baseline,
                effectiveVotes2024: match.effective_sainte_lague_votes || baseline.effectiveVotes2024,
                totalPartyVotes2024: match.party_votes_2024 || baseline.totalPartyVotes2024,
                seatRank2024: match.seat_rank_2024 || baseline.seatRank2024,
                divisor2024: match.seat_divisor_sainte_lague || baseline.divisor2024,
                vulnerabilityScore: match.vulnerability_score ?? baseline.vulnerabilityScore,
                strongholdArea: match.primary_stronghold || baseline.strongholdArea,
                vulnerabilityNotes: match.weakness_notes || baseline.vulnerabilityNotes,
                counterDoctrine: match.counter_doctrine || baseline.counterDoctrine,
              };
            })
          );
        }
        if (incidents && incidents.length > 0) {
          const mapActivityType = (raw: string): ActivityType => {
            if (raw.includes('SEMBAKO')) return 'BAGI_SEMBAKO';
            if (raw.includes('ORMAS') || raw.includes('BANNER') || raw.includes('KAMPANYE')) return 'KONSOLIDASI_ORMAS';
            if (raw.includes('TOKOH')) return 'SOWAN_TOKOH';
            if (raw.includes('BURUH')) return 'PENGGALANGAN_BURUH';
            if (raw.includes('PEMUDA')) return 'TURNAMEN_PEMUDA';
            return 'LOGISTIK_AMUNISI';
          };
          const mappedIncidents: ReconReport[] = incidents.map((inc) => {
            const threatLevel: ReconReport['threatLevel'] =
              inc.threat_severity === 'DARURAT_NASIONAL' || inc.threat_severity === 'TINGGI'
                ? 'KRITIS'
                : inc.threat_severity === 'SEDANG'
                ? 'SEDANG'
                : 'RENDAH';
            const dt = inc.incident_timestamp ? new Date(inc.incident_timestamp) : null;
            const timestamp =
              dt && !Number.isNaN(dt.getTime())
                ? dt.toLocaleDateString('id-ID', { day: '2-digit', month: 'short' })
                : 'Tercatat DB';
            return {
              id: inc.incident_id,
              rivalId: 'DB-INCIDENT',
              rivalName: inc.suspect_candidate_name || `${inc.suspect_party || 'Lawan'} Lapangan`,
              partyShort: inc.suspect_party || 'Lawan',
              timestamp,
              activityType: mapActivityType((inc.incident_type || '').toUpperCase()),
              cityName: 'Tangerang Raya',
              kecamatanName: (inc.kelurahan_id || 'Wilayah Pantauan').replace(/^KEL-/, '').replace(/-/g, ' '),
              threatLevel,
              estimatedHeadcount: 450,
              reportedBy: `Database Intelijen (${inc.bawaslu_report_status.replace(/_/g, ' ')})`,
              description: inc.description,
              counterInstruction:
                'Validasi dengan Korlap & Advokasi Komisi III sesuai status Gakkumdu.',
            };
          });
          setReconReports((prev) => {
            const existingIds = new Set(prev.map((r) => r.id));
            const uniqueNew = mappedIncidents.filter((item) => !existingIds.has(item.id));
            return uniqueNew.length > 0 ? [...uniqueNew, ...prev] : prev;
          });
        }
      } catch {
        // Keep Dapil Banten III baseline gracefully
      }
    };
    void hydrateFromSupabase();
    return () => {
      active = false;
    };
  }, []);

  // Close drawer on Escape
  useEffect(() => {
    const onKeyDown = (e: KeyboardEvent) => {
      if (e.key === 'Escape' && isInspectorOpen) {
        setIsInspectorOpen(false);
      }
    };
    window.addEventListener('keydown', onKeyDown);
    return () => window.removeEventListener('keydown', onKeyDown);
  }, [isInspectorOpen]);

  useEffect(() => {
    setCurrentPage(1);
  }, [activeTabMode]);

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

  const targetQuotaPKB2 = 180000;
  const selectedRival = rivals.find((r) => r.id === selectedRivalId) || rivals[0];

  const openInspector = (rivalId: string) => {
    setSelectedRivalId(rivalId);
    setIsInspectorOpen(true);
  };

  const toggleExpand = (id: string) => {
    setExpandedReconIds((prev) => ({ ...prev, [id]: !prev[id] }));
  };

  const minVote = 140000;
  const maxVote = 320000;
  const getBarWidthPct = (val: number) => {
    return Math.max(8, Math.min(100, ((val - minVote) / (maxVote - minVote)) * 100));
  };
  const targetThresholdPct = ((targetQuotaPKB2 - minVote) / (maxVote - minVote)) * 100;

  const handleAddRecon = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!newReconDesc.trim()) return;

    const partyShort = newReconRival.includes('PDIP')
      ? 'PDIP'
      : newReconRival.includes('NasDem')
      ? 'NasDem'
      : newReconRival.includes('Golkar')
      ? 'Golkar'
      : 'Oposisi';

    let syncedToDb = false;
    try {
      const res = await greenService.insertElectionIncident({
        activityType: newReconType,
        suspectParty: partyShort,
        suspectCandidate: newReconRival,
        cityName: newReconCity,
        kecamatanName: newReconKecamatan,
        threatLevel: newReconThreat,
        description: newReconDesc.trim(),
      });
      syncedToDb = Boolean(res.persisted);
    } catch {
      syncedToDb = false;
    }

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
      description: newReconDesc.trim(),
      counterInstruction:
        newReconCounter.trim() ||
        'Segera konsolidasikan simpul kader terdekat dan turunkan bantuan sosial/hukum tandingan dari posko Green OS.',
    };

    setReconReports([newReport, ...reconReports]);
    setShowAddReconModal(false);
    setNewReconDesc('');
    setNewReconCounter('');
    setNewReconHeadcount(1000);
    setNewReconReporter('Relawan Lapangan Kecamatan');
    showToast(
      syncedToDb
        ? 'Laporan manuver lawan tercatat ke PostgreSQL Supabase & Radar.'
        : 'Laporan manuver lawan ditambahkan ke Radar Manuver.',
      'success',
      'Radar Diperbarui'
    );
  };

  const filteredRecon = reconReports.filter((r) => {
    if (
      globalRegion !== 'ALL' &&
      !r.cityName.toLowerCase().includes(globalRegion.toLowerCase().replace('kota ', '')) &&
      r.cityName !== 'Tangerang Raya'
    ) {
      return false;
    }
    if (filterThreat === 'ALL') return true;
    return r.threatLevel === filterThreat;
  });

  // Ring geometry helper (SVG r=24, circumference ~ 150.8)
  const ringRadius = 24;
  const ringCircumference = 2 * Math.PI * ringRadius;

  return (
    <div className="sainte-simulator-wrapper">
      {/* ====================================================================
          1. HEADER RINGKASAN + KONTROL TAB (VISUAL FIRST DEFAULT)
          ==================================================================== */}
      <div className="sim-header-card">
        <div className="sim-header-top">
          <div>
            <div className="sim-kicker">
              <span>Intelijen Kompetitor · Dapil Banten III</span>
            </div>
            <h2 className="sim-title">Pemetaan Lawan &amp; Visualisasi Perebutan Kursi</h2>
            <p className="sim-subtitle">
              Grafik perbandingan pembagi Sainte-Laguë, intensitas wilayah, dan kuadran sasaran kursi ke-2 PKB. Klik grafik untuk membedah profil lawan.
            </p>
          </div>

          <div style={{ display: 'flex', alignItems: 'center', gap: '0.55rem', flexWrap: 'wrap' }}>
            <button
              type="button"
              onClick={() => setActiveTabMode('visual')}
              className={`mint-btn-${activeTabMode === 'visual' ? 'primary' : 'secondary'}`}
              style={{ fontSize: '0.8rem', padding: '0.45rem 0.9rem' }}
            >
              <BarChart3 size={15} />
              <span>Ringkasan Visual</span>
            </button>

            <button
              type="button"
              onClick={() => setActiveTabMode('recon')}
              className={`mint-btn-${activeTabMode === 'recon' ? 'primary' : 'secondary'}`}
              style={{ fontSize: '0.8rem', padding: '0.45rem 0.9rem' }}
            >
              <Radio size={15} color={activeTabMode === 'recon' ? '#34D399' : '#0A5C36'} />
              <span>Radar Manuver ({reconReports.length})</span>
            </button>

            <button
              type="button"
              onClick={() => setShowAddReconModal(true)}
              className="mint-btn-secondary"
              style={{
                fontSize: '0.8rem',
                padding: '0.45rem 0.9rem',
                borderColor: 'rgba(10, 92, 54, 0.25)',
                color: '#0A5C36',
              }}
            >
              <Plus size={14} />
              <span>Lapor Manuver</span>
            </button>
          </div>
        </div>

        {/* Compact 3 KPI Strips */}
        <div style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fit, minmax(220px, 1fr))', gap: '0.85rem' }}>
          <div
            onClick={() => openInspector('RIV-PDIP-2')}
            style={{
              background: '#FEF2F2',
              border: '1px solid rgba(239, 68, 68, 0.22)',
              borderRadius: '12px',
              padding: '0.85rem 1rem',
              cursor: 'pointer',
            }}
          >
            <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center' }}>
              <span style={{ fontSize: '0.75rem', fontWeight: 700, color: '#B91C1C' }}>Target Kursi Rampasan #10</span>
              <span className="status-pill" style={{ background: '#DC2626', color: '#FFF', fontSize: '0.675rem', textTransform: 'none' }}>
                Kerentanan 94%
              </span>
            </div>
            <div style={{ fontSize: '1.15rem', fontWeight: 800, color: '#7F1D1D', marginTop: '0.25rem' }}>
              Marinus Gea (PDIP #2)
            </div>
            <span style={{ fontSize: '0.725rem', color: '#991B1B' }}>
              Pembagi 178.334 · Klik untuk buka strategi konter
            </span>
          </div>

          <div
            onClick={() => openInspector('RIV-NASDEM-1')}
            style={{
              background: '#F8FAF9',
              border: '1px solid var(--mint-border)',
              borderRadius: '12px',
              padding: '0.85rem 1rem',
              cursor: 'pointer',
            }}
          >
            <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center' }}>
              <span style={{ fontSize: '0.75rem', fontWeight: 700, color: '#64748B' }}>Ambang Gusur PKB Kursi ke-2</span>
              <span className="status-pill seat-one" style={{ textTransform: 'none', fontSize: '0.675rem' }}>
                ÷3 · 180.000
              </span>
            </div>
            <div style={{ fontSize: '1.15rem', fontWeight: 800, fontFamily: 'var(--mint-font-mono)', color: '#0A5C36', marginTop: '0.25rem' }}>
              Selisih +1.666 Suara
            </div>
            <span style={{ fontSize: '0.725rem', color: '#64748B' }}>
              Wahidin Halim (NasDem) · Kota Tangerang
            </span>
          </div>

          <div
            onClick={() => setActiveTabMode('recon')}
            style={{
              background: '#F8FAF9',
              border: '1px solid var(--mint-border)',
              borderRadius: '12px',
              padding: '0.85rem 1rem',
              cursor: 'pointer',
            }}
          >
            <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center' }}>
              <span style={{ fontSize: '0.75rem', fontWeight: 700, color: '#64748B' }}>Peringatan Manuver Aktif</span>
              <span className="status-pill regular" style={{ textTransform: 'none', fontSize: '0.675rem' }}>
                24 Jam Terakhir
              </span>
            </div>
            <div style={{ fontSize: '1.15rem', fontWeight: 800, fontFamily: 'var(--mint-font-mono)', color: '#0A5C36', marginTop: '0.25rem' }}>
              {reconReports.length} Laporan Intel
            </div>
            <span style={{ fontSize: '0.725rem', color: '#0A5C36' }}>
              {reconReports.filter((r) => r.threatLevel === 'KRITIS').length} Kritis ·{' '}
              {reconReports.filter((r) => r.threatLevel === 'SEDANG').length} Sedang
            </span>
          </div>
        </div>
      </div>

      {/* ====================================================================
          2. VIEW MODE DEFAULT: VISUAL-FIRST COCKPIT (ABOVE THE FOLD)
          ==================================================================== */}
      {activeTabMode === 'visual' && (
        <>
          <div className="rival-visual-grid">
            {/* LEFT CARD: HORIZON PEMBAGI SAINTE-LAGUË BAR CHART */}
            <div className="sim-table-card" style={{ padding: '1.35rem' }}>
              <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'flex-start', gap: '0.75rem', flexWrap: 'wrap' }}>
                <div>
                  <div style={{ display: 'flex', alignItems: 'center', gap: '0.45rem' }}>
                    <BarChart3 size={17} color="#0A5C36" />
                    <h3 className="sim-table-title" style={{ margin: 0 }}>
                      Horizon Pembagi Sainte-Laguë
                    </h3>
                  </div>
                  <p className="sim-table-sub" style={{ margin: '0.2rem 0 0' }}>
                    Garis putus hijau menandai ambang 180.000 suara untuk mengunci kursi ke-2 PKB. Klik baris untuk detail.
                  </p>
                </div>

                <div style={{ display: 'flex', gap: '0.65rem', fontSize: '0.7rem', color: '#475569', flexWrap: 'wrap' }}>
                  <span style={{ display: 'inline-flex', alignItems: 'center', gap: '4px' }}>
                    <span style={{ width: '9px', height: '9px', borderRadius: '3px', background: '#0A5C36' }} /> Target PKB
                  </span>
                  <span style={{ display: 'inline-flex', alignItems: 'center', gap: '4px' }}>
                    <span style={{ width: '9px', height: '9px', borderRadius: '3px', background: '#DC2626' }} /> Rentan Digusur
                  </span>
                  <span style={{ display: 'inline-flex', alignItems: 'center', gap: '4px' }}>
                    <span style={{ width: '9px', height: '9px', borderRadius: '3px', background: '#0F766E' }} /> Aman Lawan
                  </span>
                </div>
              </div>

              <div
                style={{
                  position: 'relative',
                  background: '#F8FAF9',
                  borderRadius: '14px',
                  padding: '1.15rem 1rem 0.9rem',
                  border: '1px solid var(--mint-border)',
                  overflow: 'hidden',
                }}
              >
                {/* Reference Line at 180.000 */}
                <div
                  style={{
                    position: 'absolute',
                    top: '8px',
                    bottom: '28px',
                    left: `calc(173px + (100% - 272px) * ${targetThresholdPct / 100})`,
                    borderLeft: '2px dashed #0A5C36',
                    zIndex: 4,
                    pointerEvents: 'none',
                  }}
                >
                  <div
                    style={{
                      position: 'absolute',
                      top: '-2px',
                      left: '6px',
                      background: '#0A5C36',
                      color: '#FFFFFF',
                      padding: '0.12rem 0.5rem',
                      borderRadius: '6px',
                      fontSize: '0.64rem',
                      fontWeight: 700,
                      whiteSpace: 'nowrap',
                    }}
                  >
                    Ambang 180.000
                  </div>
                </div>

                <div style={{ display: 'flex', flexDirection: 'column', gap: '0.5rem', marginTop: '1.25rem' }}>
                  {/* PKB Target Row */}
                  <div
                    style={{
                      display: 'flex',
                      alignItems: 'center',
                      gap: '10px',
                      background: 'rgba(16, 185, 129, 0.1)',
                      padding: '0.38rem 0.55rem',
                      borderRadius: '9px',
                      border: '1px solid rgba(10, 92, 54, 0.2)',
                    }}
                  >
                    <div style={{ width: '138px', flexShrink: 0 }}>
                      <div style={{ fontWeight: 700, color: '#064E3B', fontSize: '0.775rem' }}>PKB · Kursi ke-2</div>
                      <div style={{ fontSize: '0.65rem', color: '#056835' }}>2 Kursi · ÷3 (540k)</div>
                    </div>
                    <div style={{ flex: 1, height: '20px', display: 'flex', alignItems: 'center' }}>
                      <div
                        style={{
                          height: '100%',
                          width: `${targetThresholdPct}%`,
                          background: 'linear-gradient(90deg, #0A5C36 0%, #10B981 100%)',
                          borderRadius: '5px',
                        }}
                      />
                    </div>
                    <span
                      className="num-mono bold"
                      style={{ width: '66px', flexShrink: 0, textAlign: 'right', fontSize: '0.73rem', color: '#0A5C36' }}
                    >
                      180.000
                    </span>
                  </div>

                  {/* Rival Bars */}
                  {rivals.map((r) => {
                    const isOvertaken = r.effectiveVotes2024 < targetQuotaPKB2;
                    const isSelected = isInspectorOpen && selectedRivalId === r.id;
                    const barWidth = getBarWidthPct(r.effectiveVotes2024);

                    return (
                      <button
                        key={r.id}
                        type="button"
                        onClick={() => openInspector(r.id)}
                        style={{
                          display: 'flex',
                          alignItems: 'center',
                          gap: '10px',
                          width: '100%',
                          textAlign: 'left',
                          cursor: 'pointer',
                          padding: '0.32rem 0.55rem',
                          borderRadius: '9px',
                          background: isSelected ? '#FFFFFF' : 'transparent',
                          border: isSelected ? '1px solid #0A5C36' : '1px solid transparent',
                          boxShadow: isSelected ? '0 2px 8px rgba(10, 92, 54, 0.1)' : 'none',
                          transition: 'all 0.15s ease',
                        }}
                      >
                        <div style={{ width: '138px', flexShrink: 0 }}>
                          <div
                            style={{
                              fontWeight: 700,
                              color: '#0F172A',
                              fontSize: '0.76rem',
                              whiteSpace: 'nowrap',
                              overflow: 'hidden',
                              textOverflow: 'ellipsis',
                            }}
                          >
                            #{r.seatRank2024} {r.name.split(',')[0]}
                          </div>
                          <div style={{ fontSize: '0.64rem', color: '#64748B' }}>
                            {r.shortParty} · {r.id === 'RIV-PDIP-2' ? '2 Kursi' : '1 Kursi'}
                          </div>
                        </div>

                        <div style={{ flex: 1, height: '19px', display: 'flex', alignItems: 'center' }}>
                          <div
                            style={{
                              height: '100%',
                              width: `${barWidth}%`,
                              background: isOvertaken
                                ? 'linear-gradient(90deg, #DC2626 0%, #EF4444 100%)'
                                : r.isPrimaryTarget
                                ? 'linear-gradient(90deg, #1E3A8A 0%, #3B82F6 100%)'
                                : 'linear-gradient(90deg, #0F766E 0%, #14B8A6 100%)',
                              borderRadius: '5px',
                            }}
                          />
                        </div>
                        <span
                          className="num-mono bold"
                          style={{
                            width: '66px',
                            flexShrink: 0,
                            textAlign: 'right',
                            fontSize: '0.72rem',
                            color: isOvertaken ? '#B91C1C' : '#0F172A',
                          }}
                        >
                          {r.effectiveVotes2024.toLocaleString('id-ID')}
                        </span>
                      </button>
                    );
                  })}
                </div>

                {/* X-Axis Labels */}
                <div
                  style={{
                    display: 'flex',
                    justifyContent: 'space-between',
                    marginTop: '0.75rem',
                    paddingLeft: '148px',
                    fontSize: '0.65rem',
                    color: '#94A3B8',
                    borderTop: '1px solid #E2E8F0',
                    paddingTop: '0.45rem',
                    fontFamily: 'var(--mint-font-mono)',
                  }}
                >
                  <span>140k</span>
                  <span style={{ color: '#0A5C36', fontWeight: 700 }}>180k</span>
                  <span>240k</span>
                  <span>300k+</span>
                </div>
              </div>
            </div>

            {/* RIGHT COLUMN: 2 COMPACT STACKED VISUAL CARDS */}
            <div style={{ display: 'flex', flexDirection: 'column', gap: '1rem' }}>
              {/* Top Card: Intensitas Tekanan Wilayah (3 Radial Donut Rings) */}
              <div className="sim-table-card" style={{ padding: '1.15rem 1.25rem', gap: '0.85rem' }}>
                <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center' }}>
                  <div style={{ display: 'flex', alignItems: 'center', gap: '0.45rem' }}>
                    <Flame size={16} color="#DC2626" />
                    <h3 className="sim-table-title" style={{ margin: 0, fontSize: '0.95rem' }}>
                      Intensitas Tekanan Wilayah
                    </h3>
                  </div>
                  <span style={{ fontSize: '0.7rem', color: '#64748B', fontWeight: 600 }}>3 Wilayah Dapil</span>
                </div>

                <div style={{ display: 'grid', gridTemplateColumns: 'repeat(3, minmax(0, 1fr))', gap: '0.6rem' }}>
                  {REGIONAL_PRESSURE_RINGS.map((reg) => {
                    const offset = ringCircumference * (1 - reg.pct / 100);
                    return (
                      <div
                        key={reg.city}
                        onClick={() => setActiveTabMode('recon')}
                        style={{
                          background: '#F8FAF9',
                          border: '1px solid var(--mint-border)',
                          borderRadius: '12px',
                          padding: '0.65rem 0.5rem',
                          display: 'flex',
                          flexDirection: 'column',
                          alignItems: 'center',
                          textAlign: 'center',
                          gap: '0.35rem',
                          cursor: 'pointer',
                        }}
                      >
                        <div style={{ position: 'relative', width: '60px', height: '60px' }}>
                          <svg width="60" height="60" viewBox="0 0 60 60">
                            <circle
                              cx="30"
                              cy="30"
                              r={ringRadius}
                              fill="none"
                              stroke={reg.track}
                              strokeWidth="6"
                            />
                            <circle
                              cx="30"
                              cy="30"
                              r={ringRadius}
                              fill="none"
                              stroke={reg.color}
                              strokeWidth="6"
                              strokeDasharray={ringCircumference}
                              strokeDashoffset={offset}
                              strokeLinecap="round"
                              transform="rotate(-90 30 30)"
                            />
                          </svg>
                          <div
                            style={{
                              position: 'absolute',
                              inset: 0,
                              display: 'flex',
                              alignItems: 'center',
                              justifyContent: 'center',
                              fontSize: '0.75rem',
                              fontWeight: 800,
                              fontFamily: 'var(--mint-font-mono)',
                              color: reg.color,
                            }}
                          >
                            {reg.pct}%
                          </div>
                        </div>
                        <div style={{ fontSize: '0.725rem', fontWeight: 700, color: '#0F172A', lineHeight: 1.2 }}>
                          {reg.city}
                        </div>
                        <div style={{ fontSize: '0.65rem', color: '#64748B', lineHeight: 1.2 }}>
                          {reg.caption}
                        </div>
                      </div>
                    );
                  })}
                </div>
              </div>

              {/* Bottom Card: Peta Kuadran Risiko & Pertahanan (SVG 2D Bubble Chart) */}
              <div className="sim-table-card" style={{ padding: '1.15rem 1.25rem', gap: '0.75rem', flex: 1 }}>
                <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center' }}>
                  <div style={{ display: 'flex', alignItems: 'center', gap: '0.45rem' }}>
                    <Crosshair size={16} color="#0A5C36" />
                    <h3 className="sim-table-title" style={{ margin: 0, fontSize: '0.95rem' }}>
                      Peta Kuadran Risiko &amp; Pertahanan
                    </h3>
                  </div>
                  <span style={{ fontSize: '0.68rem', color: '#64748B' }}>Klik gelembung untuk detail</span>
                </div>

                <div
                  style={{
                    background: '#F8FAF9',
                    borderRadius: '12px',
                    border: '1px solid var(--mint-border)',
                    padding: '0.5rem',
                  }}
                >
                  <svg viewBox="0 0 460 250" style={{ width: '100%', height: 'auto', display: 'block' }}>
                    {/* Quadrant Shading */}
                    <rect x="44" y="14" width="198" height="98" rx="6" fill="rgba(220, 38, 38, 0.06)" />
                    <rect x="242" y="112" width="198" height="98" rx="6" fill="rgba(10, 92, 54, 0.05)" />

                    {/* Axes & Center Crosshairs */}
                    <line x1="44" y1="210" x2="440" y2="210" stroke="#CBD5E1" strokeWidth="1.2" />
                    <line x1="44" y1="14" x2="44" y2="210" stroke="#CBD5E1" strokeWidth="1.2" />
                    <line x1="44" y1="112" x2="440" y2="112" stroke="#CBD5E1" strokeDasharray="4 4" strokeWidth="1" />
                    <line x1="242" y1="14" x2="242" y2="210" stroke="#CBD5E1" strokeDasharray="4 4" strokeWidth="1" />

                    {/* Quadrant Corner Guide Labels */}
                    <text x="54" y="30" fill="#B91C1C" fontSize="9.5" fontWeight="700">
                      Zona Serang
                    </text>
                    <text x="432" y="30" textAnchor="end" fill="#B45309" fontSize="9.5" fontWeight="700">
                      Prioritas Bertahan
                    </text>
                    <text x="54" y="200" fill="#64748B" fontSize="9.5" fontWeight="600">
                      Pantau Pasif
                    </text>
                    <text x="432" y="200" textAnchor="end" fill="#0A5C36" fontSize="9.5" fontWeight="700">
                      Benteng Rival
                    </text>

                    {/* Axis Titles */}
                    <text x="242" y="236" textAnchor="middle" fill="#64748B" fontSize="9.5" fontWeight="600">
                      Kekuatan Mesin Partai →
                    </text>
                    <text
                      x="16"
                      y="112"
                      textAnchor="middle"
                      fill="#64748B"
                      fontSize="9.5"
                      fontWeight="600"
                      transform="rotate(-90 16 112)"
                    >
                      Tekanan Basis PKB →
                    </text>

                    {/* Bubbles */}
                    {rivals.map((r) => {
                      const cx = 64 + r.machineStrength * 350;
                      const cy = 196 - r.basePressure * 165;
                      const radius = 8 + (r.totalPartyVotes2024 / 310000) * 11;
                      const isActive = isInspectorOpen && selectedRivalId === r.id;
                      const isHovered = hoveredBubbleId === r.id;
                      const placeBelow = r.id === 'RIV-PAN-1' || r.id === 'RIV-GERINDRA-1';
                      const dx = r.id === 'RIV-NASDEM-1' ? -24 : r.id === 'RIV-PDIP-2' ? 20 : 0;
                      const rectY = placeBelow ? cy + radius + 3 : cy - radius - 17;
                      const textY = placeBelow ? cy + radius + 12.5 : cy - radius - 7.5;

                      return (
                        <g
                          key={r.id}
                          style={{ cursor: 'pointer' }}
                          onClick={() => openInspector(r.id)}
                          onMouseEnter={() => setHoveredBubbleId(r.id)}
                          onMouseLeave={() => setHoveredBubbleId(null)}
                        >
                          {(isActive || isHovered) && (
                            <circle
                              cx={cx}
                              cy={cy}
                              r={radius + 5}
                              fill={r.isPrimaryTarget ? 'rgba(220,38,38,0.18)' : 'rgba(10,92,54,0.18)'}
                            />
                          )}
                          <circle
                            cx={cx}
                            cy={cy}
                            r={radius}
                            fill={r.isPrimaryTarget ? '#DC2626' : r.partyColor}
                            fillOpacity={isActive || isHovered ? 1 : 0.86}
                            stroke="#FFFFFF"
                            strokeWidth="2"
                          />
                          <rect
                            x={cx - 32 + dx}
                            y={rectY}
                            width="64"
                            height="14"
                            rx="4"
                            fill="rgba(255,255,255,0.94)"
                            stroke="rgba(14,48,28,0.14)"
                            strokeWidth="0.7"
                          />
                          <text
                            x={cx + dx}
                            y={textY}
                            textAnchor="middle"
                            fontSize="8.5"
                            fontWeight="700"
                            fill={r.isPrimaryTarget ? '#B91C1C' : '#0F172A'}
                          >
                            {r.shortParty}
                          </text>
                        </g>
                      );
                    })}
                  </svg>
                </div>
              </div>
            </div>
          </div>

          {/* COMPACT TABLE BELOW VISUAL COCKPIT */}
          <div className="sim-table-card">
            <div className="sim-table-header">
              <div>
                <h3 className="sim-table-title">Ringkasan Partai Kompetitor</h3>
                <p className="sim-table-sub">
                  Data pembanding pemenang Pemilu 2024 Dapil Banten III. Klik baris atau tombol Detail untuk membuka strategi konter.
                </p>
              </div>
              <span className="num-mono" style={{ fontSize: '0.8rem', color: 'var(--mint-text-muted)' }}>
                Total <strong>{rivals.length}</strong> Caleg Dipetakan
              </span>
            </div>

            <div className="mint-table-scroll">
              <table className="sim-data-table">
                <thead>
                  <tr>
                    <th>Partai &amp; Nama Caleg</th>
                    <th style={{ textAlign: 'right' }}>Suara 2024</th>
                    <th style={{ textAlign: 'center' }}>Kursi</th>
                    <th style={{ textAlign: 'right' }}>Pembagi Kritis</th>
                    <th style={{ textAlign: 'center' }}>Status Taktis</th>
                    <th style={{ textAlign: 'center' }}>Aksi</th>
                  </tr>
                </thead>
                <tbody>
                  {rivals.slice((currentPage - 1) * pageSize, currentPage * pageSize).map((r) => {
                    const isSelected = isInspectorOpen && selectedRivalId === r.id;
                    return (
                      <tr
                        key={r.id}
                        style={{
                          cursor: 'pointer',
                          background: isSelected ? 'rgba(10, 92, 54, 0.05)' : undefined,
                        }}
                        onClick={() => openInspector(r.id)}
                      >
                        <td>
                          <div style={{ display: 'flex', alignItems: 'center', gap: '0.6rem' }}>
                            <span className="party-dot" style={{ backgroundColor: r.partyColor }} />
                            <div>
                              <div style={{ fontWeight: 700, color: 'var(--mint-text-main)' }}>{r.name}</div>
                              <div style={{ fontSize: '0.725rem', color: 'var(--mint-text-muted)' }}>
                                {r.party} · Kursi #{r.seatRank2024}
                              </div>
                            </div>
                          </div>
                        </td>
                        <td style={{ textAlign: 'right' }}>
                          <span className="num-mono">{r.totalPartyVotes2024.toLocaleString('id-ID')}</span>
                        </td>
                        <td style={{ textAlign: 'center' }}>
                          <span className="seat-order-tag">{r.id === 'RIV-PDIP-2' ? '2 Kursi' : '1 Kursi'}</span>
                        </td>
                        <td style={{ textAlign: 'right' }}>
                          <span
                            className="num-mono bold"
                            style={{ color: r.effectiveVotes2024 < targetQuotaPKB2 ? '#DC2626' : '#0A5C36' }}
                          >
                            ÷{r.divisor2024} · {r.effectiveVotes2024.toLocaleString('id-ID')}
                          </span>
                        </td>
                        <td style={{ textAlign: 'center' }}>
                          {r.isPrimaryTarget ? (
                            <span
                              className="status-pill"
                              style={{ background: '#FEE2E2', color: '#B91C1C', fontWeight: 700, textTransform: 'none' }}
                            >
                              Target Utama
                            </span>
                          ) : (
                            <span className="status-pill regular" style={{ textTransform: 'none' }}>
                              Dipantau
                            </span>
                          )}
                        </td>
                        <td style={{ textAlign: 'center' }}>
                          <button
                            type="button"
                            onClick={(e) => {
                              e.stopPropagation();
                              openInspector(r.id);
                            }}
                            style={{
                              background: '#E8F5EE',
                              border: 'none',
                              borderRadius: '8px',
                              padding: '0.3rem 0.65rem',
                              color: '#0A5C36',
                              fontWeight: 700,
                              fontSize: '0.75rem',
                              cursor: 'pointer',
                              display: 'inline-flex',
                              alignItems: 'center',
                              gap: '3px',
                            }}
                          >
                            <span>Detail</span>
                            <ChevronRight size={13} />
                          </button>
                        </td>
                      </tr>
                    );
                  })}
                </tbody>
              </table>
            </div>

            <Pagination
              currentPage={currentPage}
              totalItems={rivals.length}
              pageSize={pageSize}
              onPageChange={setCurrentPage}
              itemLabel="Caleg Rival"
            />
          </div>
        </>
      )}

      {/* ====================================================================
          3. SECONDARY TAB: RADAR MANUVER (COMPACT 1-LINE EXPANDABLE ROWS)
          ==================================================================== */}
      {activeTabMode === 'recon' && (
        <div className="sim-table-card" style={{ padding: '1.35rem' }}>
          <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', flexWrap: 'wrap', gap: '0.75rem' }}>
            <div>
              <div style={{ display: 'flex', alignItems: 'center', gap: '0.45rem' }}>
                <Activity size={17} color="#0A5C36" />
                <h3 className="sim-table-title" style={{ margin: 0 }}>
                  Live Feed Manuver Lapangan
                </h3>
              </div>
              <p className="sim-table-sub" style={{ margin: '0.2rem 0 0' }}>
                Klik baris kejadian untuk melihat kronologi dan instruksi konter cepat.
              </p>
            </div>

            {/* Title Case Threat Filter Pills */}
            <div style={{ display: 'flex', gap: '0.35rem', alignItems: 'center', flexWrap: 'wrap' }}>
              {[
                { id: 'ALL', label: 'Semua' },
                { id: 'KRITIS', label: 'Kritis' },
                { id: 'SEDANG', label: 'Sedang' },
                { id: 'RENDAH', label: 'Rendah' },
              ].map((lvl) => (
                <button
                  key={lvl.id}
                  type="button"
                  onClick={() => setFilterThreat(lvl.id)}
                  style={{
                    background: filterThreat === lvl.id ? '#0A5C36' : '#F1F5F9',
                    color: filterThreat === lvl.id ? '#FFFFFF' : '#475569',
                    border: 'none',
                    borderRadius: '8px',
                    padding: '0.32rem 0.7rem',
                    fontSize: '0.74rem',
                    fontWeight: 700,
                    cursor: 'pointer',
                  }}
                >
                  {lvl.label}
                </button>
              ))}
            </div>
          </div>

          <div style={{ display: 'flex', flexDirection: 'column', gap: '0.55rem' }}>
            {filteredRecon.map((item) => {
              const isExpanded = !!expandedReconIds[item.id];
              return (
                <div
                  key={item.id}
                  style={{
                    background: '#FFFFFF',
                    border:
                      item.threatLevel === 'KRITIS'
                        ? '1px solid rgba(220, 38, 38, 0.35)'
                        : '1px solid var(--mint-border)',
                    borderRadius: '12px',
                    overflow: 'hidden',
                  }}
                >
                  {/* Compact 1-Line Clickable Header Row */}
                  <button
                    type="button"
                    onClick={() => toggleExpand(item.id)}
                    style={{
                      width: '100%',
                      border: 'none',
                      background: isExpanded ? '#F8FAF9' : '#FFFFFF',
                      padding: '0.75rem 1rem',
                      display: 'flex',
                      alignItems: 'center',
                      justifyContent: 'space-between',
                      gap: '0.75rem',
                      cursor: 'pointer',
                      textAlign: 'left',
                      flexWrap: 'wrap',
                    }}
                  >
                    <div style={{ display: 'flex', alignItems: 'center', gap: '0.55rem', flexWrap: 'wrap', minWidth: 0 }}>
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
                          fontWeight: 700,
                          fontSize: '0.7rem',
                          textTransform: 'none',
                        }}
                      >
                        {formatThreatLabel(item.threatLevel)}
                      </span>

                      <span
                        style={{
                          fontSize: '0.72rem',
                          fontWeight: 600,
                          color: '#0A5C36',
                          background: '#E8F5EE',
                          padding: '0.18rem 0.5rem',
                          borderRadius: '6px',
                        }}
                      >
                        {formatActivityType(item.activityType)}
                      </span>

                      <span style={{ fontSize: '0.825rem', fontWeight: 700, color: '#0F172A' }}>
                        {item.rivalName.split(',')[0]} ({item.partyShort})
                      </span>

                      <span style={{ fontSize: '0.76rem', color: '#64748B', display: 'inline-flex', alignItems: 'center', gap: '3px' }}>
                        <MapPin size={12} color="#0A5C36" />
                        {item.kecamatanName}, {item.cityName}
                      </span>
                    </div>

                    <div style={{ display: 'flex', alignItems: 'center', gap: '0.65rem', fontSize: '0.74rem', color: '#64748B' }}>
                      <span style={{ display: 'inline-flex', alignItems: 'center', gap: '3px' }}>
                        <Clock size={12} />
                        {item.timestamp}
                      </span>
                      <span style={{ color: '#0A5C36', fontWeight: 700 }}>
                        {isExpanded ? 'Tutup ▲' : 'Rincian ▼'}
                      </span>
                    </div>
                  </button>

                  {isExpanded && (
                    <div
                      style={{
                        borderTop: '1px dashed #E2E8F0',
                        padding: '0.85rem 1rem',
                        background: '#FFFFFF',
                        display: 'flex',
                        flexDirection: 'column',
                        gap: '0.65rem',
                      }}
                    >
                      <div style={{ fontSize: '0.825rem', color: '#1E293B', lineHeight: 1.5 }}>
                        {item.description}
                      </div>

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
                          gap: '0.6rem',
                        }}
                      >
                        <div style={{ flex: 1, minWidth: '220px' }}>
                          <div
                            style={{
                              fontSize: '0.73rem',
                              fontWeight: 700,
                              color: '#064E3B',
                              display: 'flex',
                              alignItems: 'center',
                              gap: '0.3rem',
                            }}
                          >
                            <Zap size={13} color="#0A5C36" />
                            <span>Rekomendasi Instruksi Konter Green OS</span>
                          </div>
                          <div style={{ fontSize: '0.8rem', color: '#064E3B', marginTop: '0.2rem' }}>
                            {item.counterInstruction}
                          </div>
                        </div>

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
                          style={{ fontSize: '0.74rem', padding: '0.38rem 0.75rem' }}
                        >
                          <Send size={12} />
                          <span>Kirim Instruksi</span>
                        </button>
                      </div>

                      <div style={{ fontSize: '0.7rem', color: '#94A3B8', display: 'flex', justifyContent: 'space-between', flexWrap: 'wrap', gap: '0.5rem' }}>
                        <span>Sumber Intelijen: {item.reportedBy}</span>
                        <span>Massa: ±{item.estimatedHeadcount.toLocaleString('id-ID')} Org · {item.id}</span>
                      </div>
                    </div>
                  )}
                </div>
              );
            })}
          </div>
        </div>
      )}

      {/* ====================================================================
          4. SLIDE-OVER RIVAL INSPECTOR DRAWER (OPENED ON CLICK ONLY)
          ==================================================================== */}
      {isInspectorOpen && selectedRival && (
        <div className="mint-drawer-backdrop" onClick={() => setIsInspectorOpen(false)}>
          <div
            className="mint-ai-drawer"
            style={{ maxWidth: '560px' }}
            onClick={(e) => e.stopPropagation()}
          >
            {/* Drawer Header */}
            <div
              style={{
                padding: '1.15rem 1.35rem',
                borderBottom: '1px solid var(--mint-border)',
                display: 'flex',
                justifyContent: 'space-between',
                alignItems: 'flex-start',
                gap: '0.75rem',
                background: '#F8FAF9',
              }}
            >
              <div style={{ display: 'flex', alignItems: 'center', gap: '0.75rem' }}>
                <div
                  style={{
                    width: '40px',
                    height: '40px',
                    borderRadius: '11px',
                    background: selectedRival.isPrimaryTarget ? '#FEE2E2' : '#E8F5EE',
                    display: 'flex',
                    alignItems: 'center',
                    justifyContent: 'center',
                    flexShrink: 0,
                  }}
                >
                  <Target size={20} color={selectedRival.isPrimaryTarget ? '#DC2626' : '#0A5C36'} />
                </div>
                <div>
                  <div style={{ display: 'flex', alignItems: 'center', gap: '0.5rem', flexWrap: 'wrap' }}>
                    <h3 style={{ margin: 0, fontSize: '1.05rem', color: '#0F172A' }}>{selectedRival.name}</h3>
                    <span
                      className="status-pill"
                      style={{
                        background: selectedRival.isPrimaryTarget ? '#DC2626' : '#0A5C36',
                        color: '#FFF',
                        fontSize: '0.675rem',
                        textTransform: 'none',
                      }}
                    >
                      {selectedRival.isPrimaryTarget ? 'Target Sasaran Utama' : 'Monitoring Taktis'}
                    </span>
                  </div>
                  <div style={{ fontSize: '0.78rem', color: '#64748B', marginTop: '2px' }}>
                    {selectedRival.party} · Kursi #{selectedRival.seatRank2024} (Pembagi ÷{selectedRival.divisor2024} ={' '}
                    {selectedRival.effectiveVotes2024.toLocaleString('id-ID')})
                  </div>
                </div>
              </div>

              <button
                type="button"
                aria-label="Tutup panel detail lawan"
                onClick={() => setIsInspectorOpen(false)}
                style={{
                  border: 'none',
                  background: '#E2E8F0',
                  borderRadius: '8px',
                  padding: '6px',
                  cursor: 'pointer',
                  color: '#334155',
                  flexShrink: 0,
                }}
              >
                <X size={16} />
              </button>
            </div>

            {/* Drawer Body */}
            <div style={{ flex: 1, overflowY: 'auto', padding: '1.25rem 1.35rem', display: 'flex', flexDirection: 'column', gap: '1rem' }}>
              {/* Vulnerability Summary Strip */}
              <div
                style={{
                  display: 'flex',
                  alignItems: 'center',
                  justifyContent: 'space-between',
                  background: '#F8FAF9',
                  border: '1px solid var(--mint-border)',
                  borderRadius: '12px',
                  padding: '0.85rem 1rem',
                }}
              >
                <div>
                  <div style={{ fontSize: '0.75rem', color: '#64748B', fontWeight: 600 }}>Skor Kerentanan Kursi</div>
                  <div style={{ fontSize: '0.8rem', color: '#0F172A', marginTop: '2px' }}>
                    Total Suara Partai 2024: <strong className="num-mono">{selectedRival.totalPartyVotes2024.toLocaleString('id-ID')}</strong>
                  </div>
                </div>
                <span
                  className="num-mono bold"
                  style={{ fontSize: '1.45rem', color: selectedRival.vulnerabilityScore >= 0.7 ? '#DC2626' : '#0A5C36' }}
                >
                  {(selectedRival.vulnerabilityScore * 100).toFixed(0)}%
                </span>
              </div>

              {/* Benteng & Anatomi Basis */}
              <div style={{ background: '#F8FAF9', padding: '1rem', borderRadius: '12px', border: '1px solid var(--mint-border)' }}>
                <div style={{ fontSize: '0.76rem', fontWeight: 700, color: '#0A5C36', marginBottom: '0.35rem' }}>
                  Benteng &amp; Anatomi Basis
                </div>
                <div style={{ fontSize: '0.85rem', fontWeight: 700, color: '#1E293B', marginBottom: '0.35rem' }}>
                  {selectedRival.strongholdArea}
                </div>
                <p style={{ fontSize: '0.8rem', color: '#475569', margin: 0, lineHeight: 1.5 }}>
                  {selectedRival.vulnerabilityNotes}
                </p>
              </div>

              {/* Struktur Segmentasi Elektoral */}
              <div style={{ background: '#F8FAF9', padding: '1rem', borderRadius: '12px', border: '1px solid var(--mint-border)' }}>
                <div style={{ fontSize: '0.76rem', fontWeight: 700, color: '#0A5C36', marginBottom: '0.55rem' }}>
                  Struktur Segmentasi Elektoral
                </div>

                <div style={{ display: 'flex', height: '14px', borderRadius: '6px', overflow: 'hidden', marginBottom: '0.75rem' }}>
                  {selectedRival.sliceDistribution.map((slice, idx) => (
                    <div
                      key={idx}
                      style={{ width: `${slice.share}%`, background: slice.color, height: '100%' }}
                      title={`${slice.segment}: ${slice.share}%`}
                    />
                  ))}
                </div>

                <div style={{ display: 'flex', flexDirection: 'column', gap: '0.4rem' }}>
                  {selectedRival.sliceDistribution.map((slice, idx) => (
                    <div key={idx} style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', fontSize: '0.78rem' }}>
                      <div style={{ display: 'flex', alignItems: 'center', gap: '0.45rem' }}>
                        <span style={{ width: '9px', height: '9px', borderRadius: '2px', background: slice.color }} />
                        <span style={{ color: '#334155' }}>{slice.segment}</span>
                      </div>
                      <span className="num-mono bold" style={{ color: '#0A5C36' }}>
                        {slice.share}%
                      </span>
                    </div>
                  ))}
                </div>
              </div>

              {/* Doktrin Operasi Green OS */}
              <div style={{ background: '#F0FDF4', padding: '1rem', borderRadius: '12px', border: '1px solid rgba(16, 185, 129, 0.3)' }}>
                <div style={{ display: 'flex', alignItems: 'center', gap: '0.4rem', color: '#064E3B', fontSize: '0.76rem', fontWeight: 700, marginBottom: '0.4rem' }}>
                  <Zap size={14} color="#0A5C36" />
                  <span>Doktrin Operasi Green OS</span>
                </div>
                <p style={{ fontSize: '0.82rem', color: '#064E3B', margin: 0, lineHeight: 1.55, fontWeight: 500 }}>
                  {selectedRival.counterDoctrine}
                </p>
              </div>
            </div>

            {/* Drawer Footer */}
            <div
              style={{
                padding: '0.9rem 1.35rem',
                borderTop: '1px solid var(--mint-border)',
                display: 'flex',
                justifyContent: 'space-between',
                alignItems: 'center',
                gap: '0.6rem',
                background: '#FFFFFF',
              }}
            >
              <button
                type="button"
                className="mint-btn-secondary"
                onClick={() => setIsInspectorOpen(false)}
                style={{ fontSize: '0.8rem' }}
              >
                Tutup
              </button>
              <button
                type="button"
                className="mint-btn-primary"
                style={{ fontSize: '0.8rem' }}
                onClick={() => {
                  showToast(
                    `Brief doktrin konter untuk ${selectedRival.shortParty} dikirim ke Korlap wilayah sasaran.`,
                    'success',
                    'Doktrin Disiarkan'
                  );
                  setIsInspectorOpen(false);
                }}
              >
                <Send size={14} />
                <span>Terapkan Strategi ke Korlap</span>
              </button>
            </div>
          </div>
        </div>
      )}

      {/* ====================================================================
          5. MODAL: INPUT LAPORAN INTELIJEN MANUVER LAWAN (FIELD RECON)
          ==================================================================== */}
      {showAddReconModal && (
        <div className="mint-modal-backdrop" onClick={() => setShowAddReconModal(false)}>
          <div className="mint-modal-card" style={{ maxWidth: '560px' }} onClick={(e) => e.stopPropagation()}>
            <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center' }}>
              <div style={{ display: 'flex', alignItems: 'center', gap: '0.5rem' }}>
                <Radio size={18} color="#0A5C36" />
                <h3 style={{ margin: 0, fontSize: '1.1rem', color: 'var(--mint-text-main)' }}>
                  Input Laporan Manuver Lawan
                </h3>
              </div>
              <button
                type="button"
                onClick={() => setShowAddReconModal(false)}
                style={{ background: 'transparent', border: 'none', cursor: 'pointer', color: '#94A3B8' }}
              >
                <X size={18} />
              </button>
            </div>

            <form onSubmit={handleAddRecon} style={{ display: 'flex', flexDirection: 'column', gap: '0.9rem' }}>
              <div>
                <label style={{ display: 'block', fontSize: '0.78rem', fontWeight: 700, marginBottom: '0.3rem' }}>
                  Caleg / Partai Lawan
                </label>
                <select
                  value={newReconRival}
                  onChange={(e) => setNewReconRival(e.target.value)}
                  className="mint-form-input"
                >
                  <option value="Marinus Gea, S.E., M.Ak. (PDIP)">Marinus Gea, S.E., M.Ak. (PDIP Kursi 10)</option>
                  <option value="Dr. H. Wahidin Halim, M.Si. (NasDem)">Dr. H. Wahidin Halim, M.Si. (NasDem Kursi 7)</option>
                  <option value="Hj. Airin Rachmi Diany, S.H. (Golkar)">Hj. Airin Rachmi Diany, S.H. (Golkar Kursi 1)</option>
                  <option value="Habib Idrus Salim Aljufri (PKS)">Habib Idrus Salim Aljufri (PKS Kursi 3)</option>
                  <option value="Okta Kumala Dewi, S.E. (PAN)">Okta Kumala Dewi, S.E. (PAN Kursi 8)</option>
                  <option value="H. Zulfikar Hamonangan, S.H. (Demokrat)">H. Zulfikar Hamonangan, S.H. (Demokrat Kursi 6)</option>
                  <option value="Kubu Oposisi / Caleg Lain">Kubu Oposisi / Caleg Lain</option>
                </select>
              </div>

              <div style={{ display: 'grid', gridTemplateColumns: '1fr 1fr', gap: '0.75rem' }}>
                <div>
                  <label style={{ display: 'block', fontSize: '0.78rem', fontWeight: 700, marginBottom: '0.3rem' }}>
                    Jenis Manuver Lapangan
                  </label>
                  <select
                    value={newReconType}
                    onChange={(e) => setNewReconType(e.target.value as ActivityType)}
                    className="mint-form-input"
                  >
                    <option value="BAGI_SEMBAKO">Bagi-Bagi Sembako Murah</option>
                    <option value="PENGGALANGAN_BURUH">Penggalangan Serikat Buruh</option>
                    <option value="KONSOLIDASI_ORMAS">Konsolidasi Ormas / Tokoh</option>
                    <option value="SOWAN_TOKOH">Sowan Kiai / Majelis Taklim</option>
                    <option value="TURNAMEN_PEMUDA">Turnamen Pemuda / Olahraga</option>
                    <option value="LOGISTIK_AMUNISI">Penyebaran Logistik &amp; APK</option>
                  </select>
                </div>

                <div>
                  <label style={{ display: 'block', fontSize: '0.78rem', fontWeight: 700, marginBottom: '0.3rem' }}>
                    Tingkat Ancaman
                  </label>
                  <select
                    value={newReconThreat}
                    onChange={(e) => setNewReconThreat(e.target.value as 'KRITIS' | 'SEDANG' | 'RENDAH')}
                    className="mint-form-input"
                  >
                    <option value="KRITIS">Kritis (Menyerang Basis Inti PKB)</option>
                    <option value="SEDANG">Sedang (Manuver di Wilayah Swing)</option>
                    <option value="RENDAH">Rendah (Aktivitas Internal Rutin)</option>
                  </select>
                </div>
              </div>

              <div style={{ display: 'grid', gridTemplateColumns: '1fr 1fr', gap: '0.75rem' }}>
                <div>
                  <label style={{ display: 'block', fontSize: '0.78rem', fontWeight: 700, marginBottom: '0.3rem' }}>
                    Kabupaten / Kota
                  </label>
                  <select
                    value={newReconCity}
                    onChange={(e) => setNewReconCity(e.target.value)}
                    className="mint-form-input"
                  >
                    <option value="Kabupaten Tangerang">Kabupaten Tangerang</option>
                    <option value="Kota Tangerang">Kota Tangerang</option>
                    <option value="Kota Tangerang Selatan">Kota Tangerang Selatan</option>
                  </select>
                </div>

                <div>
                  <label style={{ display: 'block', fontSize: '0.78rem', fontWeight: 700, marginBottom: '0.3rem' }}>
                    Kecamatan / Kelurahan
                  </label>
                  <input
                    type="text"
                    required
                    placeholder="Contoh: Pasar Kemis / Sindang Sari"
                    value={newReconKecamatan}
                    onChange={(e) => setNewReconKecamatan(e.target.value)}
                    className="mint-form-input"
                  />
                </div>
              </div>

              <div>
                <label style={{ display: 'block', fontSize: '0.78rem', fontWeight: 700, marginBottom: '0.3rem' }}>
                  Deskripsi Temuan Lapangan
                </label>
                <textarea
                  required
                  rows={3}
                  placeholder="Detail manuver lawan, estimasi paket, atau tokoh yang terlibat..."
                  value={newReconDesc}
                  onChange={(e) => setNewReconDesc(e.target.value)}
                  className="mint-form-input"
                  style={{ resize: 'vertical' }}
                />
              </div>

              <div>
                <label style={{ display: 'block', fontSize: '0.78rem', fontWeight: 700, marginBottom: '0.3rem' }}>
                  Rekomendasi Respons Konter (Green OS)
                </label>
                <input
                  type="text"
                  placeholder="Contoh: Aktivasi paket kupon warung atau posko LBH"
                  value={newReconCounter}
                  onChange={(e) => setNewReconCounter(e.target.value)}
                  className="mint-form-input"
                />
              </div>

              <div style={{ display: 'flex', justifyContent: 'flex-end', gap: '0.6rem', marginTop: '0.25rem' }}>
                <button type="button" onClick={() => setShowAddReconModal(false)} className="mint-btn-secondary">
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
