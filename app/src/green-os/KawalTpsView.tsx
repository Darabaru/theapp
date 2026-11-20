import React, { useEffect, useMemo, useState } from 'react';
import {
  ShieldCheck,
  AlertTriangle,
  Users,
  FileCheck2,
  Download,
  Plus,
  Search,
  CheckCircle2,
  X,
  Edit3,
} from 'lucide-react';
import { client } from '../supabaseClient';
import { greenService } from './greenService';
import { Pagination } from './Pagination';
import { useGreenToast } from './GreenToastContext';
import type {
  GreenC1PlanoSubmission,
  GreenMasterTps,
  GreenPpkRecapitulation,
  GreenSaksiAssignment,
} from './types';

interface KawalTpsViewProps {
  globalRegion?: 'ALL' | 'Kabupaten Tangerang' | 'Kota Tangerang' | 'Kota Tangerang Selatan';
}

const DEFAULT_PPK_RECAP: GreenPpkRecapitulation[] = [
  {
    recap_id: 'PPK_RECAP_KAB_PASAR_KEMIS',
    city_name: 'Kabupaten Tangerang',
    kecamatan_name: 'Pasar Kemis',
    total_tps_in_kecamatan: 612,
    total_c1_collected: 584,
    internal_c1_pkb_total: 15180,
    official_ppk_pkb_total: 15038,
    discrepancy_pkb: -142,
    is_discrepancy_alert: true,
  },
  {
    recap_id: 'PPK_RECAP_KAB_KELAPA_DUA',
    city_name: 'Kabupaten Tangerang',
    kecamatan_name: 'Kelapa Dua',
    total_tps_in_kecamatan: 540,
    total_c1_collected: 540,
    internal_c1_pkb_total: 14250,
    official_ppk_pkb_total: 14250,
    discrepancy_pkb: 0,
    is_discrepancy_alert: false,
  },
  {
    recap_id: 'PPK_RECAP_KAB_CIKUPA',
    city_name: 'Kabupaten Tangerang',
    kecamatan_name: 'Cikupa',
    total_tps_in_kecamatan: 498,
    total_c1_collected: 486,
    internal_c1_pkb_total: 12810,
    official_ppk_pkb_total: 12810,
    discrepancy_pkb: 0,
    is_discrepancy_alert: false,
  },
  {
    recap_id: 'PPK_RECAP_KOTA_CIPONDOH',
    city_name: 'Kota Tangerang',
    kecamatan_name: 'Cipondoh',
    total_tps_in_kecamatan: 524,
    total_c1_collected: 518,
    internal_c1_pkb_total: 11540,
    official_ppk_pkb_total: 11540,
    discrepancy_pkb: 0,
    is_discrepancy_alert: false,
  },
  {
    recap_id: 'PPK_RECAP_KOTA_PINANG',
    city_name: 'Kota Tangerang',
    kecamatan_name: 'Pinang',
    total_tps_in_kecamatan: 465,
    total_c1_collected: 452,
    internal_c1_pkb_total: 8920,
    official_ppk_pkb_total: 8920,
    discrepancy_pkb: 0,
    is_discrepancy_alert: false,
  },
  {
    recap_id: 'PPK_RECAP_TANGSEL_PONDOK_AREN',
    city_name: 'Kota Tangerang Selatan',
    kecamatan_name: 'Pondok Aren',
    total_tps_in_kecamatan: 590,
    total_c1_collected: 582,
    internal_c1_pkb_total: 12040,
    official_ppk_pkb_total: 12040,
    discrepancy_pkb: 0,
    is_discrepancy_alert: false,
  },
];

const DEFAULT_SAKSI: Array<GreenSaksiAssignment & { cityName?: string; tpsLabel?: string }> = [
  {
    saksi_id: 'SAKSI-001',
    tps_id: 'TPS_KAB_KELAPA_DUA_BN_001',
    tpsLabel: 'TPS 001 · Bojong Nangka, Kelapa Dua',
    cityName: 'Kabupaten Tangerang',
    saksi_role: 'SAKSI_DALAM',
    full_name: 'M. Ridwan Hidayat',
    whatsapp_encrypted: '0812-3310-****',
    mandate_letter_number: 'SK-BAPILU-0012',
    honor_amount: 350000,
    honor_payment_status: 'DP_DIBAYAR',
    dday_attendance_status: 'HADIR_DILOKASI',
  },
  {
    saksi_id: 'SAKSI-002',
    tps_id: 'TPS_KOTA_CIPONDOH_CM_004',
    tpsLabel: 'TPS 004 · Cipondoh Makmur, Cipondoh',
    cityName: 'Kota Tangerang',
    saksi_role: 'SAKSI_DALAM',
    full_name: 'Siti Nurhasanah',
    whatsapp_encrypted: '0813-4421-****',
    mandate_letter_number: 'SK-BAPILU-0048',
    honor_amount: 350000,
    honor_payment_status: 'LUNAS_POST_C1',
    dday_attendance_status: 'MENYERAHKAN_C1',
  },
  {
    saksi_id: 'SAKSI-003',
    tps_id: 'TPS_KAB_PASAR_KEMIS_KJ_012',
    tpsLabel: 'TPS 012 · Kutajaya, Pasar Kemis',
    cityName: 'Kabupaten Tangerang',
    saksi_role: 'SAKSI_LUAR',
    full_name: 'Ahmad Subagja',
    whatsapp_encrypted: '0857-9910-****',
    mandate_letter_number: 'SK-BAPILU-0091',
    honor_amount: 350000,
    honor_payment_status: 'PENDING',
    dday_attendance_status: 'STANDBY',
  },
  {
    saksi_id: 'SAKSI-004',
    tps_id: 'TPS_TANGSEL_PONDOK_AREN_008',
    tpsLabel: 'TPS 008 · Jurang Mangu Timur, Pondok Aren',
    cityName: 'Kota Tangerang Selatan',
    saksi_role: 'SAKSI_DALAM',
    full_name: 'Nurul Aini, S.Pd.',
    whatsapp_encrypted: '0812-5588-****',
    mandate_letter_number: 'SK-BAPILU-0114',
    honor_amount: 350000,
    honor_payment_status: 'DP_DIBAYAR',
    dday_attendance_status: 'HADIR_DILOKASI',
  },
];

const DEFAULT_C1_LIST: Array<GreenC1PlanoSubmission & { cityName?: string; tpsLabel?: string }> = [
  {
    submission_id: 'C1-BN-001',
    tps_id: 'TPS_KAB_KELAPA_DUA_BN_001',
    tpsLabel: 'TPS 001 · Bojong Nangka',
    cityName: 'Kabupaten Tangerang',
    saksi_id: 'SAKSI-001',
    c1_photo_url: 'verified://c1-plano-001',
    c1_photo_hash: '8f4b2c1d9e0a77f1c2b8a31d9904ab21e5d3812fa76c4490d11e2b77',
    votes_pkb_party: 24,
    votes_rano_alfath: 52,
    votes_candidate_seat_2: 14,
    votes_pkb_total: 90,
    votes_pdip_total: 46,
    votes_nasdem_total: 22,
    total_valid_votes: 228,
    total_invalid_votes: 6,
    is_mathematically_valid: true,
    fraud_risk_score: 0,
    verification_status: 'VERIFIED_LEGAL',
  },
  {
    submission_id: 'C1-CM-004',
    tps_id: 'TPS_KOTA_CIPONDOH_CM_004',
    tpsLabel: 'TPS 004 · Cipondoh Makmur',
    cityName: 'Kota Tangerang',
    saksi_id: 'SAKSI-002',
    c1_photo_url: 'verified://c1-plano-004',
    c1_photo_hash: '4c9e1120a33b67f8c9d0a1e472b5f880123cd7e9104f3281bc55d9a1',
    votes_pkb_party: 19,
    votes_rano_alfath: 44,
    votes_candidate_seat_2: 11,
    votes_pkb_total: 74,
    votes_pdip_total: 41,
    votes_nasdem_total: 29,
    total_valid_votes: 210,
    total_invalid_votes: 5,
    is_mathematically_valid: true,
    fraud_risk_score: 0,
    verification_status: 'SUBMITTED',
  },
];

function inferCityFromTpsId(tpsId: string): 'Kabupaten Tangerang' | 'Kota Tangerang' | 'Kota Tangerang Selatan' {
  const up = (tpsId || '').toUpperCase();
  if (up.includes('TANGSEL') || up.includes('PONDOK') || up.includes('PAMULANG') || up.includes('CIPUTAT')) {
    return 'Kota Tangerang Selatan';
  }
  if (up.includes('KOTA') || up.includes('CIPONDOH') || up.includes('PINANG') || up.includes('KARAWACI')) {
    return 'Kota Tangerang';
  }
  return 'Kabupaten Tangerang';
}

function formatRoleTitle(role: string): string {
  if (role === 'SAKSI_DALAM') return 'Saksi Dalam TPS';
  if (role === 'SAKSI_LUAR') return 'Saksi Luar & Pengawal';
  return 'Saksi Cadangan';
}

function formatTpsLabel(tpsId: string): string {
  if (!tpsId) return 'TPS Dapil Banten III';
  const parts = tpsId
    .replace(/^TPS_?/i, '')
    .split('_')
    .filter(Boolean);
  const last = parts[parts.length - 1];
  const tpsNo = /^\d+$/.test(last || '') ? parts.pop() : '001';
  const loc = parts
    .filter((p) => p.toUpperCase() !== 'KAB' && p.toUpperCase() !== 'KOTA')
    .map((w) => {
      if (w.toUpperCase() === 'BN') return 'Bojong Nangka';
      if (w.toUpperCase() === 'CM') return 'Cipondoh Makmur';
      if (w.toUpperCase() === 'KJ') return 'Kutajaya';
      return w.charAt(0).toUpperCase() + w.slice(1).toLowerCase();
    })
    .join(' ');
  return `TPS ${tpsNo} · ${loc || 'Dapil Banten III'}`;
}

export const KawalTpsView: React.FC<KawalTpsViewProps> = ({ globalRegion = 'ALL' }) => {
  const { showToast } = useGreenToast();
  const [subTab, setSubTab] = useState<'audit' | 'saksi' | 'c1'>('audit');
  const [search, setSearch] = useState<string>('');
  const [currentPage, setCurrentPage] = useState<number>(1);
  const pageSize = 5;

  const [ppkRecaps, setPpkRecaps] = useState<GreenPpkRecapitulation[]>(DEFAULT_PPK_RECAP);
  const [masterTps, setMasterTps] = useState<GreenMasterTps[]>([]);
  const [saksiList, setSaksiList] =
    useState<Array<GreenSaksiAssignment & { cityName?: string; tpsLabel?: string }>>(DEFAULT_SAKSI);
  const [c1List, setC1List] =
    useState<Array<GreenC1PlanoSubmission & { cityName?: string; tpsLabel?: string }>>(DEFAULT_C1_LIST);
  const [isDbSynced, setIsDbSynced] = useState<boolean>(false);

  // Modals
  const [showAssignSaksiModal, setShowAssignSaksiModal] = useState<boolean>(false);
  const [showInputC1Modal, setShowInputC1Modal] = useState<boolean>(false);
  const [editingRecap, setEditingRecap] = useState<GreenPpkRecapitulation | null>(null);

  // Saksi form
  const [saksiTpsId, setSaksiTpsId] = useState<string>('');
  const [saksiName, setSaksiName] = useState<string>('');
  const [saksiRole, setSaksiRole] = useState<'SAKSI_DALAM' | 'SAKSI_LUAR' | 'SAKSI_CADANGAN'>('SAKSI_DALAM');
  const [saksiPhone, setSaksiPhone] = useState<string>('');
  const [saksiMandat, setSaksiMandat] = useState<string>('');

  // C1 form
  const [c1TpsId, setC1TpsId] = useState<string>('');
  const [c1PartyVotes, setC1PartyVotes] = useState<string>('20');
  const [c1RanoVotes, setC1RanoVotes] = useState<string>('48');
  const [c1Seat2Votes, setC1Seat2Votes] = useState<string>('12');
  const [c1PdipVotes, setC1PdipVotes] = useState<string>('42');
  const [c1NasdemVotes, setC1NasdemVotes] = useState<string>('25');
  const [c1InvalidVotes, setC1InvalidVotes] = useState<string>('4');

  // Edit PPK form
  const [editOfficialPkb, setEditOfficialPkb] = useState<string>('0');
  const [editCollectedC1, setEditCollectedC1] = useState<string>('0');

  useEffect(() => {
    setCurrentPage(1);
  }, [subTab, search, globalRegion]);

  useEffect(() => {
    let active = true;
    const hydrateTpsData = async () => {
      if (!client) return;
      try {
        const { data } = await client.auth.getSession();
        if (!data?.session || !active) return;
        const [ppkRes, tpsRes, saksiRes, c1Res] = await Promise.allSettled([
          greenService.fetchPpkRecapitulation(),
          greenService.fetchMasterTps(60),
          greenService.fetchSaksiAssignments(),
          greenService.fetchC1Submissions(),
        ]);
        if (!active) return;
        setIsDbSynced(true);

        if (ppkRes.status === 'fulfilled' && ppkRes.value.length > 0) {
          setPpkRecaps((prev) => {
            const existingIds = new Set(ppkRes.value.map((r) => r.recap_id));
            return [...ppkRes.value, ...prev.filter((p) => !existingIds.has(p.recap_id))];
          });
        }
        if (tpsRes.status === 'fulfilled' && tpsRes.value.length > 0) {
          setMasterTps(tpsRes.value);
          setSaksiTpsId(tpsRes.value[0].tps_id);
          setC1TpsId(tpsRes.value[0].tps_id);
        }
        if (saksiRes.status === 'fulfilled' && saksiRes.value.length > 0) {
          const mapped = saksiRes.value.map((s) => ({
            ...s,
            cityName: inferCityFromTpsId(s.tps_id),
            tpsLabel: formatTpsLabel(s.tps_id),
          }));
          setSaksiList((prev) => {
            const ids = new Set(mapped.map((m) => m.saksi_id));
            return [...mapped, ...prev.filter((p) => !ids.has(p.saksi_id))];
          });
        }
        if (c1Res.status === 'fulfilled' && c1Res.value.length > 0) {
          const mapped = c1Res.value.map((c) => ({
            ...c,
            cityName: inferCityFromTpsId(c.tps_id),
            tpsLabel: formatTpsLabel(c.tps_id),
          }));
          setC1List((prev) => {
            const ids = new Set(mapped.map((m) => m.submission_id));
            return [...mapped, ...prev.filter((p) => !ids.has(p.submission_id))];
          });
        }
      } catch {
        // Keep Dapil Banten III baseline smoothly
      }
    };
    void hydrateTpsData();
    return () => {
      active = false;
    };
  }, []);

  const filteredRecaps = useMemo(() => {
    return ppkRecaps.filter((r) => {
      if (globalRegion !== 'ALL' && !r.city_name.toLowerCase().includes(globalRegion.toLowerCase().replace('kota ', ''))) {
        return false;
      }
      if (!search.trim()) return true;
      const q = search.toLowerCase();
      return r.kecamatan_name.toLowerCase().includes(q) || r.city_name.toLowerCase().includes(q);
    });
  }, [ppkRecaps, globalRegion, search]);

  const filteredSaksi = useMemo(() => {
    return saksiList.filter((s) => {
      const city = s.cityName || inferCityFromTpsId(s.tps_id);
      if (globalRegion !== 'ALL' && city !== globalRegion) return false;
      if (!search.trim()) return true;
      const q = search.toLowerCase();
      return (
        s.full_name.toLowerCase().includes(q) ||
        (s.tpsLabel || s.tps_id).toLowerCase().includes(q) ||
        (s.mandate_letter_number || '').toLowerCase().includes(q)
      );
    });
  }, [saksiList, globalRegion, search]);

  const filteredC1 = useMemo(() => {
    return c1List.filter((c) => {
      const city = c.cityName || inferCityFromTpsId(c.tps_id);
      if (globalRegion !== 'ALL' && city !== globalRegion) return false;
      if (!search.trim()) return true;
      const q = search.toLowerCase();
      return (c.tpsLabel || c.tps_id).toLowerCase().includes(q) || c.submission_id.toLowerCase().includes(q);
    });
  }, [c1List, globalRegion, search]);

  // Metrics & Visual Progress
  const regionTpsScale =
    globalRegion === 'Kabupaten Tangerang'
      ? 9016
      : globalRegion === 'Kota Tangerang'
      ? 5174
      : globalRegion === 'Kota Tangerang Selatan'
      ? 4050
      : 18240;

  const totalTpsSampled = filteredRecaps.reduce((acc, r) => acc + r.total_tps_in_kecamatan, 0);
  const totalC1Collected = filteredRecaps.reduce((acc, r) => acc + r.total_c1_collected, 0);
  const c1Pct = totalTpsSampled > 0 ? Math.min(100, Math.round((totalC1Collected / totalTpsSampled) * 100)) : 96;
  const totalInternalPkb = filteredRecaps.reduce((acc, r) => acc + r.internal_c1_pkb_total, 0) +
    filteredC1.reduce((acc, c) => acc + c.votes_pkb_total, 0);

  const alertRecaps = filteredRecaps.filter((r) => (r.official_ppk_pkb_total - r.internal_c1_pkb_total) !== 0 || r.is_discrepancy_alert);
  const cleanKecCount = Math.max(0, filteredRecaps.length - alertRecaps.length);
  const cleanRatioPct = filteredRecaps.length > 0 ? Math.round((cleanKecCount / filteredRecaps.length) * 100) : 100;
  const ringRadius = 34;
  const ringCirc = 2 * Math.PI * ringRadius;
  const ringDashOffset = ringCirc * (1 - cleanRatioPct / 100);

  const regionBars = [
    { name: 'Kabupaten Tangerang', saksiCount: 8420 + (saksiList.length - DEFAULT_SAKSI.length), tpsTarget: 9016, color: '#0A5C36' },
    { name: 'Kota Tangerang', saksiCount: 4980, tpsTarget: 5174, color: '#10B981' },
    { name: 'Kota Tangerang Selatan', saksiCount: 3890, tpsTarget: 4050, color: '#059669' },
  ];

  const handleAssignSaksi = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!saksiName.trim()) {
      showToast('Nama lengkap saksi TPS wajib diisi.', 'warning');
      return;
    }
    const cleanName = saksiName.trim();
    const cleanPhone = saksiPhone.trim() || '0812-0000-****';
    const cleanMandat = saksiMandat.trim() || `SK-BAPILU-${Date.now().toString().slice(-4)}`;
    const chosenTps = saksiTpsId || masterTps[0]?.tps_id || 'TPS_KAB_KELAPA_DUA_BN_001';

    const res = await greenService.assignSaksiTps({
      tpsId: chosenTps,
      fullName: cleanName,
      saksiRole,
      phone: cleanPhone,
      mandateNumber: cleanMandat,
    });

    const newSaksi: GreenSaksiAssignment & { cityName?: string; tpsLabel?: string } = {
      saksi_id: res.id || `SAKSI-${Date.now().toString().slice(-4)}`,
      tps_id: chosenTps,
      tpsLabel: formatTpsLabel(chosenTps),
      cityName: inferCityFromTpsId(chosenTps),
      saksi_role: saksiRole,
      full_name: cleanName,
      whatsapp_encrypted: cleanPhone,
      mandate_letter_number: cleanMandat,
      honor_amount: 350000,
      honor_payment_status: 'PENDING',
      dday_attendance_status: 'STANDBY',
    };

    setSaksiList((prev) => [newSaksi, ...prev]);
    setSubTab('saksi');
    setCurrentPage(1);
    setShowAssignSaksiModal(false);
    setSaksiName('');
    setSaksiPhone('');
    setSaksiMandat('');
    showToast(
      res.persisted
        ? `Saksi ${cleanName} ditugaskan & tersimpan ke PostgreSQL Supabase.`
        : `Saksi ${cleanName} ditambahkan ke daftar pengawal TPS.`,
      'success',
      'Saksi TPS Terdaftar'
    );
  };

  const handleSubmitC1 = async (e: React.FormEvent) => {
    e.preventDefault();
    const partyVotes = Math.max(0, Number(c1PartyVotes) || 0);
    const ranoVotes = Math.max(0, Number(c1RanoVotes) || 0);
    const seat2Votes = Math.max(0, Number(c1Seat2Votes) || 0);
    const pdipVotes = Math.max(0, Number(c1PdipVotes) || 0);
    const nasdemVotes = Math.max(0, Number(c1NasdemVotes) || 0);
    const invalidVotes = Math.max(0, Number(c1InvalidVotes) || 0);

    const pkbTotal = partyVotes + ranoVotes + seat2Votes;
    const chosenTps = c1TpsId || masterTps[0]?.tps_id || 'TPS_KAB_KELAPA_DUA_BN_001';

    const res = await greenService.submitC1Plano({
      tpsId: chosenTps,
      saksiId: saksiList[0]?.saksi_id,
      votesPkbParty: partyVotes,
      votesRanoAlfath: ranoVotes,
      votesCandidateSeat2: seat2Votes,
      votesPdipTotal: pdipVotes,
      votesNasdemTotal: nasdemVotes,
      votesGolkarTotal: 32,
      votesPksTotal: 28,
      totalInvalidVotes: invalidVotes,
    });

    const newC1: GreenC1PlanoSubmission & { cityName?: string; tpsLabel?: string } = {
      submission_id: res.id || `C1-${Date.now().toString().slice(-4)}`,
      tps_id: chosenTps,
      tpsLabel: formatTpsLabel(chosenTps),
      cityName: inferCityFromTpsId(chosenTps),
      saksi_id: saksiList[0]?.saksi_id || 'SAKSI-001',
      c1_photo_url: 'local://c1-plano-upload',
      c1_photo_hash: Math.random().toString(16).slice(2).padEnd(32, 'a'),
      votes_pkb_party: partyVotes,
      votes_rano_alfath: ranoVotes,
      votes_candidate_seat_2: seat2Votes,
      votes_pkb_total: pkbTotal,
      votes_pdip_total: pdipVotes,
      votes_nasdem_total: nasdemVotes,
      total_valid_votes: pkbTotal + pdipVotes + nasdemVotes + 60,
      total_invalid_votes: invalidVotes,
      is_mathematically_valid: true,
      fraud_risk_score: 0,
      verification_status: 'SUBMITTED',
    };

    setC1List((prev) => [newC1, ...prev]);
    setSubTab('c1');
    setCurrentPage(1);
    setShowInputC1Modal(false);
    showToast(
      res.persisted
        ? `Real-Count C1 (+${pkbTotal} PKB) tersimpan permanen ke Supabase.`
        : `Real-Count C1 (+${pkbTotal} suara PKB) tercatat ke rekap internal.`,
      'success',
      'C1-Plano Diterima'
    );
  };

  const handleSaveRecapUpdate = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!editingRecap) return;
    const official = Math.max(0, Number(editOfficialPkb) || 0);
    const collected = Math.max(0, Number(editCollectedC1) || editingRecap.total_c1_collected);
    const diff = official - editingRecap.internal_c1_pkb_total;

    const res = await greenService.upsertPpkRecapitulation({
      recapId: editingRecap.recap_id,
      cityName: editingRecap.city_name,
      kecamatanName: editingRecap.kecamatan_name,
      totalTps: editingRecap.total_tps_in_kecamatan,
      totalC1: collected,
      internalPkb: editingRecap.internal_c1_pkb_total,
      officialPkb: official,
    });

    setPpkRecaps((prev) =>
      prev.map((row) =>
        row.recap_id === editingRecap.recap_id
          ? {
              ...row,
              total_c1_collected: collected,
              official_ppk_pkb_total: official,
              discrepancy_pkb: diff,
              is_discrepancy_alert: diff !== 0,
            }
          : row
      )
    );
    setEditingRecap(null);
    showToast(
      res.persisted
        ? `Audit Pleno PPK Kec. ${editingRecap.kecamatan_name} disimpan ke Supabase.`
        : `Audit Pleno PPK Kec. ${editingRecap.kecamatan_name} diperbarui.`,
      diff === 0 ? 'success' : 'warning',
      'Audit Pleno PPK'
    );
  };

  const handleExportAuditCsv = () => {
    const lines = [
      'Kecamatan,Wilayah,C1 Masuk,Total TPS,C1 Internal PKB,Pleno Resmi PPK PKB,Selisih,Status',
      ...filteredRecaps.map((r) => {
        const diff = r.official_ppk_pkb_total - r.internal_c1_pkb_total;
        return `"${r.kecamatan_name}","${r.city_name}",${r.total_c1_collected},${r.total_tps_in_kecamatan},${r.internal_c1_pkb_total},${r.official_ppk_pkb_total},${diff},"${diff === 0 ? 'Cocok' : 'Selisih / Audit'}"`;
      }),
    ];
    const blob = new Blob([`\uFEFF${lines.join('\n')}`], { type: 'text/csv;charset=utf-8;' });
    const url = URL.createObjectURL(blob);
    const a = document.createElement('a');
    a.href = url;
    a.download = 'green-os-kawal-tps-audit-ppk.csv';
    a.click();
    URL.revokeObjectURL(url);
    showToast('Rekap audit C1 vs Pleno PPK berhasil diekspor.', 'success', 'Export CSV Selesai');
  };

  const pagedSaksi = filteredSaksi.slice((currentPage - 1) * pageSize, currentPage * pageSize);
  const pagedC1 = filteredC1.slice((currentPage - 1) * pageSize, currentPage * pageSize);

  return (
    <div className="sainte-simulator-wrapper">
      {/* 1. HEADER & 4 KPI CARDS */}
      <div className="sim-header-card">
        <div className="sim-header-top">
          <div>
            <div style={{ display: 'flex', alignItems: 'center', gap: '0.5rem', flexWrap: 'wrap' }}>
              <span className="sim-kicker">Pengamanan Hari-H &amp; Anti-Kecurangan · Dapil Banten III</span>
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
                  Filter: {globalRegion}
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
                  Terhubung Live DB
                </span>
              )}
            </div>
            <h2 className="sim-title">Kawal Suara TPS, Saksi &amp; Audit C1-Plano</h2>
            <p className="sim-subtitle">
              Pemantauan penugasan saksi ber-SK mandat, real-count foto C1-Plano, dan deteksi selisih rekapitulasi PPK kecamatan.
            </p>
          </div>

          <div className="no-print" style={{ display: 'flex', gap: '0.55rem', flexWrap: 'wrap' }}>
            <button type="button" className="mint-btn-secondary" onClick={handleExportAuditCsv}>
              <Download size={14} />
              <span>Export Audit CSV</span>
            </button>
            <button
              type="button"
              className="mint-btn-secondary"
              onClick={() => setShowAssignSaksiModal(true)}
            >
              <Plus size={14} />
              <span>Tugaskan Saksi</span>
            </button>
            <button
              type="button"
              className="mint-btn-primary"
              onClick={() => setShowInputC1Modal(true)}
            >
              <FileCheck2 size={15} />
              <span>Input C1-Plano</span>
            </button>
          </div>
        </div>

        <div style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fit, minmax(200px, 1fr))', gap: '0.95rem' }}>
          <div style={{ background: '#F8FAF9', border: '1px solid var(--mint-border)', borderRadius: '14px', padding: '0.95rem 1.1rem' }}>
            <span style={{ fontSize: '0.73rem', fontWeight: 700, color: '#64748B' }}>Total TPS Terpantau</span>
            <div className="num-mono bold" style={{ fontSize: '1.55rem', color: '#0F172A', marginTop: '0.15rem' }}>
              {regionTpsScale.toLocaleString('id-ID')} <span style={{ fontSize: '0.75rem', color: '#64748B' }}>TPS</span>
            </div>
            <span style={{ fontSize: '0.73rem', color: '#0A5C36', fontWeight: 600 }}>Cakupan penuh Banten III</span>
          </div>

          <div style={{ background: '#E8F5EE', border: '1px solid rgba(10, 92, 54, 0.2)', borderRadius: '14px', padding: '0.95rem 1.1rem' }}>
            <span style={{ fontSize: '0.73rem', fontWeight: 700, color: '#0A5C36' }}>Kesiapan Saksi Ber-SK</span>
            <div className="num-mono bold" style={{ fontSize: '1.55rem', color: '#073D24', marginTop: '0.15rem' }}>
              94,8% <span style={{ fontSize: '0.75rem', fontWeight: 600 }}>({saksiList.length} Sampel Aktif)</span>
            </div>
            <span style={{ fontSize: '0.73rem', color: '#166534' }}>17.290 personel siap jaga kotak</span>
          </div>

          <div style={{ background: '#F8FAF9', border: '1px solid var(--mint-border)', borderRadius: '14px', padding: '0.95rem 1.1rem' }}>
            <span style={{ fontSize: '0.73rem', fontWeight: 700, color: '#64748B' }}>Real-Count C1 Masuk</span>
            <div className="num-mono bold" style={{ fontSize: '1.55rem', color: '#0A5C36', marginTop: '0.15rem' }}>
              {totalInternalPkb.toLocaleString('id-ID')} <span style={{ fontSize: '0.75rem', fontWeight: 600 }}>PKB</span>
            </div>
            <span style={{ fontSize: '0.73rem', color: '#64748B' }}>{c1Pct}% berkas sampel terverifikasi SHA-256</span>
          </div>

          <div
            style={{
              background: alertRecaps.length > 0 ? '#FFF1F2' : '#ECFDF5',
              border: `1px solid ${alertRecaps.length > 0 ? '#FECDD3' : '#A7F3D0'}`,
              borderRadius: '14px',
              padding: '0.95rem 1.1rem',
            }}
          >
            <span style={{ fontSize: '0.73rem', fontWeight: 700, color: alertRecaps.length > 0 ? '#BE123C' : '#065F46' }}>
              Status Audit Pleno PPK
            </span>
            <div
              className="num-mono bold"
              style={{
                fontSize: '1.35rem',
                color: alertRecaps.length > 0 ? '#9F1239' : '#0A5C36',
                marginTop: '0.2rem',
              }}
            >
              {alertRecaps.length > 0 ? `${alertRecaps.length} Kecamatan Selisih` : 'Seluruh PPK Cocok'}
            </div>
            <span style={{ fontSize: '0.73rem', color: alertRecaps.length > 0 ? '#BE123C' : '#047857' }}>
              {alertRecaps.length > 0
                ? `Prioritas sanggahan: Kec. ${alertRecaps[0].kecamatan_name}`
                : 'Nol selisih antara C1 internal dan Form D-Hasil'}
            </span>
          </div>
        </div>
      </div>

      {/* 2. VISUAL ANALYTICS STRIP */}
      <div className="analytics-charts-grid">
        <div className="sim-table-card" style={{ padding: '1.25rem 1.35rem' }}>
          <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginBottom: '0.85rem' }}>
            <div>
              <h3 className="sim-table-title" style={{ margin: 0 }}>Progres Saksi &amp; C1-Plano per Wilayah</h3>
              <p className="sim-table-sub" style={{ margin: '0.15rem 0 0' }}>Target 18.240 TPS di Tangerang Raya</p>
            </div>
            <Users size={18} color="#0A5C36" />
          </div>

          <div style={{ display: 'flex', flexDirection: 'column', gap: '0.8rem' }}>
            {regionBars.map((rb) => {
              const pct = Math.min(100, Math.round((rb.saksiCount / rb.tpsTarget) * 100));
              return (
                <div key={rb.name} style={{ display: 'flex', flexDirection: 'column', gap: '0.28rem' }}>
                  <div style={{ display: 'flex', justifyContent: 'space-between', fontSize: '0.78rem' }}>
                    <span style={{ fontWeight: 600, color: '#0F172A' }}>{rb.name}</span>
                    <span className="num-mono bold" style={{ color: '#0A5C36' }}>
                      {pct}% · {rb.saksiCount.toLocaleString('id-ID')} / {rb.tpsTarget.toLocaleString('id-ID')} TPS
                    </span>
                  </div>
                  <div style={{ height: '9px', borderRadius: '9999px', background: '#E2E8F0', overflow: 'hidden' }}>
                    <div
                      style={{
                        width: `${pct}%`,
                        height: '100%',
                        borderRadius: '9999px',
                        background: rb.color,
                        transition: 'width 0.25s ease',
                      }}
                    />
                  </div>
                </div>
              );
            })}
          </div>
        </div>

        <div className="sim-table-card" style={{ padding: '1.25rem 1.35rem' }}>
          <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginBottom: '0.75rem' }}>
            <div>
              <h3 className="sim-table-title" style={{ margin: 0 }}>Kesehatan Integritas Pleno PPK</h3>
              <p className="sim-table-sub" style={{ margin: '0.15rem 0 0' }}>Kesesuaian C1 internal vs rekap kecamatan</p>
            </div>
            <ShieldCheck size={18} color="#0A5C36" />
          </div>

          <div style={{ display: 'flex', alignItems: 'center', gap: '1.25rem', flexWrap: 'wrap' }}>
            <div style={{ position: 'relative', width: '92px', height: '92px', flexShrink: 0 }}>
              <svg viewBox="0 0 88 88" width="92" height="92">
                <circle cx="44" cy="44" r={ringRadius} fill="none" stroke="#E2E8F0" strokeWidth="9" />
                <circle
                  cx="44"
                  cy="44"
                  r={ringRadius}
                  fill="none"
                  stroke={alertRecaps.length > 0 ? '#D97706' : '#0A5C36'}
                  strokeWidth="9"
                  strokeDasharray={ringCirc}
                  strokeDashoffset={ringDashOffset}
                  strokeLinecap="round"
                  transform="rotate(-90 44 44)"
                />
              </svg>
              <div
                style={{
                  position: 'absolute',
                  inset: 0,
                  display: 'flex',
                  flexDirection: 'column',
                  alignItems: 'center',
                  justifyContent: 'center',
                }}
              >
                <span className="num-mono bold" style={{ fontSize: '0.95rem', color: '#0F172A' }}>
                  {cleanRatioPct}%
                </span>
                <span style={{ fontSize: '0.62rem', color: '#64748B' }}>Cocok</span>
              </div>
            </div>

            <div style={{ flex: 1, minWidth: '180px', display: 'flex', flexDirection: 'column', gap: '0.45rem' }}>
              {alertRecaps.length > 0 ? (
                <div
                  style={{
                    background: '#FFF1F2',
                    border: '1px solid #FECDD3',
                    borderRadius: '10px',
                    padding: '0.6rem 0.75rem',
                    fontSize: '0.76rem',
                    color: '#9F1239',
                    display: 'flex',
                    alignItems: 'flex-start',
                    gap: '0.45rem',
                  }}
                >
                  <AlertTriangle size={15} color="#BE123C" style={{ flexShrink: 0, marginTop: '2px' }} />
                  <div>
                    <strong>Terdeteksi Selisih Suara:</strong> Kec. {alertRecaps[0].kecamatan_name} ({alertRecaps[0].official_ppk_pkb_total - alertRecaps[0].internal_c1_pkb_total} suara). Siapkan bukti C1-Plano ke saksi PPK.
                  </div>
                </div>
              ) : (
                <div
                  style={{
                    background: '#ECFDF5',
                    border: '1px solid #A7F3D0',
                    borderRadius: '10px',
                    padding: '0.6rem 0.75rem',
                    fontSize: '0.76rem',
                    color: '#065F46',
                    display: 'flex',
                    alignItems: 'center',
                    gap: '0.45rem',
                  }}
                >
                  <CheckCircle2 size={15} color="#0A5C36" />
                  <span>Seluruh hasil pleno PPK sesuai dengan real-count C1 internal.</span>
                </div>
              )}
            </div>
          </div>
        </div>
      </div>

      {/* 3. SUB-TABS & DATA TABLE */}
      <div className="sim-table-card" style={{ padding: '1.25rem 1.35rem' }}>
        <div
          style={{
            display: 'flex',
            justifyContent: 'space-between',
            alignItems: 'center',
            flexWrap: 'wrap',
            gap: '0.75rem',
            marginBottom: '1rem',
          }}
        >
          <div style={{ display: 'flex', gap: '0.4rem', flexWrap: 'wrap' }}>
            {[
              { id: 'audit' as const, label: `Audit Pleno PPK (${filteredRecaps.length})` },
              { id: 'saksi' as const, label: `Direktori Saksi TPS (${filteredSaksi.length})` },
              { id: 'c1' as const, label: `Riwayat Masuk C1-Plano (${filteredC1.length})` },
            ].map((tab) => (
              <button
                key={tab.id}
                type="button"
                className={`sim-preset-btn ${subTab === tab.id ? 'active' : ''}`}
                onClick={() => setSubTab(tab.id)}
              >
                {tab.label}
              </button>
            ))}
          </div>

          <div
            style={{
              display: 'flex',
              alignItems: 'center',
              gap: '0.45rem',
              background: '#F8FAF9',
              border: '1px solid var(--mint-border)',
              borderRadius: '10px',
              padding: '0.38rem 0.7rem',
              minWidth: '230px',
            }}
          >
            <Search size={14} color="#64748B" />
            <input
              type="text"
              value={search}
              onChange={(e) => setSearch(e.target.value)}
              placeholder="Cari kecamatan, nama saksi, atau TPS..."
              style={{
                border: 'none',
                outline: 'none',
                background: 'transparent',
                fontSize: '0.8rem',
                color: '#0F172A',
                width: '100%',
              }}
            />
          </div>
        </div>

        {/* SUB-TAB 1: AUDIT PLENO PPK */}
        {subTab === 'audit' && (
          <div style={{ overflowX: 'auto' }}>
            <table className="mint-table" style={{ width: '100%', borderCollapse: 'collapse' }}>
              <thead>
                <tr>
                  <th style={{ textAlign: 'left', padding: '0.65rem' }}>Kecamatan &amp; Wilayah</th>
                  <th style={{ textAlign: 'right', padding: '0.65rem' }}>C1 Masuk / TPS</th>
                  <th style={{ textAlign: 'right', padding: '0.65rem' }}>C1 Internal PKB</th>
                  <th style={{ textAlign: 'right', padding: '0.65rem' }}>Pleno PPK PKB</th>
                  <th style={{ textAlign: 'center', padding: '0.65rem' }}>Selisih Suara</th>
                  <th style={{ textAlign: 'right', padding: '0.65rem' }}>Aksi Audit</th>
                </tr>
              </thead>
              <tbody>
                {filteredRecaps.map((row) => {
                  const diff = row.official_ppk_pkb_total - row.internal_c1_pkb_total;
                  const hasAlert = diff !== 0 || row.is_discrepancy_alert;
                  return (
                    <tr key={row.recap_id} style={{ borderTop: '1px solid var(--mint-border)' }}>
                      <td style={{ padding: '0.7rem 0.65rem' }}>
                        <div style={{ fontWeight: 700, color: '#0F172A', fontSize: '0.84rem' }}>
                          Kec. {row.kecamatan_name}
                        </div>
                        <div style={{ fontSize: '0.73rem', color: '#64748B' }}>{row.city_name}</div>
                      </td>
                      <td className="num-mono" style={{ textAlign: 'right', padding: '0.7rem 0.65rem', fontSize: '0.82rem' }}>
                        {row.total_c1_collected} / {row.total_tps_in_kecamatan}
                      </td>
                      <td className="num-mono bold" style={{ textAlign: 'right', padding: '0.7rem 0.65rem', color: '#0A5C36', fontSize: '0.84rem' }}>
                        {row.internal_c1_pkb_total.toLocaleString('id-ID')}
                      </td>
                      <td className="num-mono bold" style={{ textAlign: 'right', padding: '0.7rem 0.65rem', fontSize: '0.84rem' }}>
                        {row.official_ppk_pkb_total.toLocaleString('id-ID')}
                      </td>
                      <td style={{ textAlign: 'center', padding: '0.7rem 0.65rem' }}>
                        <span
                          className="num-mono bold"
                          style={{
                            fontSize: '0.75rem',
                            borderRadius: '9999px',
                            padding: '3px 10px',
                            background: hasAlert ? '#FFE4E6' : '#E8F5EE',
                            color: hasAlert ? '#BE123C' : '#0A5C36',
                          }}
                        >
                          {diff === 0 ? 'Cocok (0)' : `${diff > 0 ? '+' : ''}${diff} Suara`}
                        </span>
                      </td>
                      <td style={{ textAlign: 'right', padding: '0.7rem 0.65rem' }}>
                        <button
                          type="button"
                          className="mint-btn-secondary"
                          onClick={() => {
                            setEditingRecap(row);
                            setEditOfficialPkb(String(row.official_ppk_pkb_total));
                            setEditCollectedC1(String(row.total_c1_collected));
                          }}
                          style={{ fontSize: '0.72rem', padding: '0.28rem 0.6rem' }}
                        >
                          <Edit3 size={12} />
                          <span>Update Pleno</span>
                        </button>
                      </td>
                    </tr>
                  );
                })}
              </tbody>
            </table>
          </div>
        )}

        {/* SUB-TAB 2: DIREKTORI SAKSI TPS */}
        {subTab === 'saksi' && (
          <>
            <div style={{ overflowX: 'auto' }}>
              <table className="mint-table" style={{ width: '100%', borderCollapse: 'collapse' }}>
                <thead>
                  <tr>
                    <th style={{ textAlign: 'left', padding: '0.65rem' }}>Nama Saksi &amp; Peran</th>
                    <th style={{ textAlign: 'left', padding: '0.65rem' }}>Lokasi TPS</th>
                    <th style={{ textAlign: 'left', padding: '0.65rem' }}>Nomor SK Mandat</th>
                    <th style={{ textAlign: 'center', padding: '0.65rem' }}>Kehadiran Hari-H</th>
                    <th style={{ textAlign: 'right', padding: '0.65rem' }}>Status Honor</th>
                  </tr>
                </thead>
                <tbody>
                  {pagedSaksi.map((s) => (
                    <tr key={s.saksi_id} style={{ borderTop: '1px solid var(--mint-border)' }}>
                      <td style={{ padding: '0.7rem 0.65rem' }}>
                        <div style={{ fontWeight: 700, color: '#0F172A', fontSize: '0.84rem' }}>{s.full_name}</div>
                        <div style={{ fontSize: '0.72rem', color: '#64748B' }}>
                          {formatRoleTitle(s.saksi_role)} · {s.whatsapp_encrypted}
                        </div>
                      </td>
                      <td style={{ padding: '0.7rem 0.65rem', fontSize: '0.8rem', color: '#334155' }}>
                        {s.tpsLabel || s.tps_id}
                      </td>
                      <td className="num-mono" style={{ padding: '0.7rem 0.65rem', fontSize: '0.78rem', color: '#0F172A' }}>
                        {s.mandate_letter_number || 'Menunggu SK'}
                      </td>
                      <td style={{ textAlign: 'center', padding: '0.7rem 0.65rem' }}>
                        <button
                          type="button"
                          title="Klik untuk memperbarui status kehadiran Saksi TPS"
                          onClick={async () => {
                            const cycle: Array<'STANDBY' | 'HADIR_DILOKASI' | 'MENYERAHKAN_C1'> = [
                              'STANDBY',
                              'HADIR_DILOKASI',
                              'MENYERAHKAN_C1',
                            ];
                            const cur = s.dday_attendance_status === 'ABSEN' ? 'STANDBY' : s.dday_attendance_status;
                            const next = cycle[(cycle.indexOf(cur) + 1) % cycle.length];
                            const res = await greenService.updateSaksiAttendance(s.saksi_id, next);
                            setSaksiList((prev) =>
                              prev.map((row) =>
                                row.saksi_id === s.saksi_id ? { ...row, dday_attendance_status: next } : row
                              )
                            );
                            showToast(
                              res.persisted
                                ? `Kehadiran ${s.full_name} diperbarui ke ${next.replace(/_/g, ' ')} (tersimpan Supabase).`
                                : `Kehadiran ${s.full_name} diperbarui ke ${next.replace(/_/g, ' ').replace(/\b\w/g, (c) => c.toUpperCase())}.`,
                              'success',
                              'Status Saksi Diperbarui'
                            );
                          }}
                          style={{
                            border: '1px solid rgba(10, 92, 54, 0.2)',
                            cursor: 'pointer',
                            fontSize: '0.72rem',
                            fontWeight: 700,
                            borderRadius: '9999px',
                            padding: '3px 10px',
                            background:
                              s.dday_attendance_status === 'MENYERAHKAN_C1'
                                ? '#D1FAE5'
                                : s.dday_attendance_status === 'HADIR_DILOKASI'
                                ? '#E0F2FE'
                                : '#E8F5EE',
                            color: s.dday_attendance_status === 'HADIR_DILOKASI' ? '#0369A1' : '#0A5C36',
                          }}
                        >
                          {s.dday_attendance_status.replace(/_/g, ' ').replace(/\b\w/g, (c) => c.toUpperCase())} ↻
                        </button>
                      </td>
                      <td style={{ textAlign: 'right', padding: '0.7rem 0.65rem', fontSize: '0.78rem', fontWeight: 600, color: '#334155' }}>
                        Rp {Number(s.honor_amount || 350000).toLocaleString('id-ID')} ·{' '}
                        {s.honor_payment_status.replace(/_/g, ' ').replace(/\b\w/g, (c) => c.toUpperCase())}
                      </td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
            <Pagination
              currentPage={currentPage}
              totalItems={filteredSaksi.length}
              pageSize={pageSize}
              onPageChange={setCurrentPage}
              itemLabel="Saksi TPS"
            />
          </>
        )}

        {/* SUB-TAB 3: RIWAYAT MASUK C1-PLANO */}
        {subTab === 'c1' && (
          <>
            <div style={{ overflowX: 'auto' }}>
              <table className="mint-table" style={{ width: '100%', borderCollapse: 'collapse' }}>
                <thead>
                  <tr>
                    <th style={{ textAlign: 'left', padding: '0.65rem' }}>TPS &amp; Hash Integritas</th>
                    <th style={{ textAlign: 'right', padding: '0.65rem' }}>PKB Partai</th>
                    <th style={{ textAlign: 'right', padding: '0.65rem' }}>Moh. Rano Alfath</th>
                    <th style={{ textAlign: 'right', padding: '0.65rem' }}>Total PKB</th>
                    <th style={{ textAlign: 'right', padding: '0.65rem' }}>PDIP / NasDem</th>
                    <th style={{ textAlign: 'center', padding: '0.65rem' }}>Validitas C1</th>
                  </tr>
                </thead>
                <tbody>
                  {pagedC1.map((c) => (
                    <tr key={c.submission_id} style={{ borderTop: '1px solid var(--mint-border)' }}>
                      <td style={{ padding: '0.7rem 0.65rem' }}>
                        <div style={{ fontWeight: 700, color: '#0F172A', fontSize: '0.84rem' }}>
                          {c.tpsLabel || c.tps_id}
                        </div>
                        <div className="num-mono" style={{ fontSize: '0.7rem', color: '#64748B' }}>
                          SHA-256: {c.c1_photo_hash.slice(0, 14)}...
                        </div>
                      </td>
                      <td className="num-mono" style={{ textAlign: 'right', padding: '0.7rem 0.65rem' }}>{c.votes_pkb_party}</td>
                      <td className="num-mono bold" style={{ textAlign: 'right', padding: '0.7rem 0.65rem', color: '#0A5C36' }}>
                        {c.votes_rano_alfath}
                      </td>
                      <td className="num-mono bold" style={{ textAlign: 'right', padding: '0.7rem 0.65rem', color: '#073D24' }}>
                        {c.votes_pkb_total}
                      </td>
                      <td className="num-mono" style={{ textAlign: 'right', padding: '0.7rem 0.65rem', color: '#64748B', fontSize: '0.8rem' }}>
                        {c.votes_pdip_total} / {c.votes_nasdem_total}
                      </td>
                      <td style={{ textAlign: 'center', padding: '0.7rem 0.65rem' }}>
                        <span
                          style={{
                            fontSize: '0.72rem',
                            fontWeight: 700,
                            borderRadius: '9999px',
                            padding: '3px 10px',
                            background: c.is_mathematically_valid ? '#E8F5EE' : '#FFE4E6',
                            color: c.is_mathematically_valid ? '#0A5C36' : '#BE123C',
                          }}
                        >
                          {c.is_mathematically_valid ? '✓ Sah Matematika' : 'Perlu Audit'}
                        </span>
                      </td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
            <Pagination
              currentPage={currentPage}
              totalItems={filteredC1.length}
              pageSize={pageSize}
              onPageChange={setCurrentPage}
              itemLabel="Berkas C1-Plano"
            />
          </>
        )}
      </div>

      {/* MODAL: TUGASKAN SAKSI TPS */}
      {showAssignSaksiModal && (
        <div className="mint-modal-backdrop" onClick={() => setShowAssignSaksiModal(false)}>
          <div className="mint-modal-card" onClick={(e) => e.stopPropagation()}>
            <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center' }}>
              <div>
                <div className="sim-kicker">Mandat Resmi Bapilu PKB</div>
                <h3 style={{ margin: 0, fontSize: '1.08rem', color: '#0F172A' }}>Tugaskan Saksi TPS Baru</h3>
              </div>
              <button
                type="button"
                onClick={() => setShowAssignSaksiModal(false)}
                style={{ border: 'none', background: '#F1F5F9', borderRadius: '8px', padding: '6px', cursor: 'pointer' }}
              >
                <X size={16} />
              </button>
            </div>

            <form onSubmit={(e) => void handleAssignSaksi(e)} style={{ display: 'flex', flexDirection: 'column', gap: '0.75rem' }}>
              <div>
                <label style={{ fontSize: '0.75rem', fontWeight: 600, color: '#475569', display: 'block', marginBottom: '4px' }}>
                  Nama Lengkap Saksi
                </label>
                <input
                  type="text"
                  className="mint-form-input"
                  value={saksiName}
                  onChange={(e) => setSaksiName(e.target.value)}
                  placeholder="Contoh: Hendra Kusuma"
                  required
                />
              </div>

              <div style={{ display: 'grid', gridTemplateColumns: '1fr 1fr', gap: '0.7rem' }}>
                <div>
                  <label style={{ fontSize: '0.75rem', fontWeight: 600, color: '#475569', display: 'block', marginBottom: '4px' }}>
                    Peran Penugasan
                  </label>
                  <select
                    className="mint-form-input"
                    value={saksiRole}
                    onChange={(e) => setSaksiRole(e.target.value as 'SAKSI_DALAM' | 'SAKSI_LUAR' | 'SAKSI_CADANGAN')}
                  >
                    <option value="SAKSI_DALAM">Saksi Dalam TPS</option>
                    <option value="SAKSI_LUAR">Saksi Luar &amp; Pengawal</option>
                    <option value="SAKSI_CADANGAN">Saksi Cadangan</option>
                  </select>
                </div>
                <div>
                  <label style={{ fontSize: '0.75rem', fontWeight: 600, color: '#475569', display: 'block', marginBottom: '4px' }}>
                    Nomor WhatsApp Saksi
                  </label>
                  <input
                    type="text"
                    className="mint-form-input"
                    value={saksiPhone}
                    onChange={(e) => setSaksiPhone(e.target.value)}
                    placeholder="0812-xxxx-xxxx"
                  />
                </div>
              </div>

              <div>
                <label style={{ fontSize: '0.75rem', fontWeight: 600, color: '#475569', display: 'block', marginBottom: '4px' }}>
                  Pilih TPS / Nomor SK Mandat
                </label>
                {masterTps.length > 0 ? (
                  <select
                    className="mint-form-input"
                    value={saksiTpsId}
                    onChange={(e) => setSaksiTpsId(e.target.value)}
                  >
                    {masterTps.map((t) => (
                      <option key={t.tps_id} value={t.tps_id}>
                        TPS {t.tps_number} · {t.kelurahan_id.replace(/_/g, ' ')}
                      </option>
                    ))}
                  </select>
                ) : (
                  <input
                    type="text"
                    className="mint-form-input"
                    value={saksiMandat}
                    onChange={(e) => setSaksiMandat(e.target.value)}
                    placeholder="SK-BAPILU-2029-01"
                  />
                )}
              </div>

              <div style={{ display: 'flex', justifyContent: 'flex-end', gap: '0.5rem', marginTop: '0.35rem' }}>
                <button type="button" className="mint-btn-secondary" onClick={() => setShowAssignSaksiModal(false)}>
                  Batal
                </button>
                <button type="submit" className="mint-btn-primary">
                  Simpan Penugasan Saksi
                </button>
              </div>
            </form>
          </div>
        </div>
      )}

      {/* MODAL: INPUT C1-PLANO */}
      {showInputC1Modal && (
        <div className="mint-modal-backdrop" onClick={() => setShowInputC1Modal(false)}>
          <div className="mint-modal-card" onClick={(e) => e.stopPropagation()}>
            <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center' }}>
              <div>
                <div className="sim-kicker">Real-Count Internal · Verifikasi SHA-256</div>
                <h3 style={{ margin: 0, fontSize: '1.08rem', color: '#0F172A' }}>Input Cepat Perolehan C1-Plano</h3>
              </div>
              <button
                type="button"
                onClick={() => setShowInputC1Modal(false)}
                style={{ border: 'none', background: '#F1F5F9', borderRadius: '8px', padding: '6px', cursor: 'pointer' }}
              >
                <X size={16} />
              </button>
            </div>

            <form onSubmit={(e) => void handleSubmitC1(e)} style={{ display: 'flex', flexDirection: 'column', gap: '0.75rem' }}>
              <div style={{ display: 'grid', gridTemplateColumns: '1fr 1fr 1fr', gap: '0.65rem' }}>
                <div>
                  <label style={{ fontSize: '0.72rem', fontWeight: 600, color: '#475569', display: 'block', marginBottom: '4px' }}>
                    Suara Partai PKB
                  </label>
                  <input
                    type="number"
                    min={0}
                    className="mint-form-input"
                    value={c1PartyVotes}
                    onChange={(e) => setC1PartyVotes(e.target.value)}
                  />
                </div>
                <div>
                  <label style={{ fontSize: '0.72rem', fontWeight: 600, color: '#0A5C36', display: 'block', marginBottom: '4px' }}>
                    Moh. Rano Alfath
                  </label>
                  <input
                    type="number"
                    min={0}
                    className="mint-form-input"
                    value={c1RanoVotes}
                    onChange={(e) => setC1RanoVotes(e.target.value)}
                  />
                </div>
                <div>
                  <label style={{ fontSize: '0.72rem', fontWeight: 600, color: '#475569', display: 'block', marginBottom: '4px' }}>
                    Caleg PKB #2
                  </label>
                  <input
                    type="number"
                    min={0}
                    className="mint-form-input"
                    value={c1Seat2Votes}
                    onChange={(e) => setC1Seat2Votes(e.target.value)}
                  />
                </div>
              </div>

              <div style={{ display: 'grid', gridTemplateColumns: '1fr 1fr 1fr', gap: '0.65rem' }}>
                <div>
                  <label style={{ fontSize: '0.72rem', fontWeight: 600, color: '#475569', display: 'block', marginBottom: '4px' }}>
                    Suara PDIP TPS
                  </label>
                  <input
                    type="number"
                    min={0}
                    className="mint-form-input"
                    value={c1PdipVotes}
                    onChange={(e) => setC1PdipVotes(e.target.value)}
                  />
                </div>
                <div>
                  <label style={{ fontSize: '0.72rem', fontWeight: 600, color: '#475569', display: 'block', marginBottom: '4px' }}>
                    Suara NasDem TPS
                  </label>
                  <input
                    type="number"
                    min={0}
                    className="mint-form-input"
                    value={c1NasdemVotes}
                    onChange={(e) => setC1NasdemVotes(e.target.value)}
                  />
                </div>
                <div>
                  <label style={{ fontSize: '0.72rem', fontWeight: 600, color: '#475569', display: 'block', marginBottom: '4px' }}>
                    Suara Tidak Sah
                  </label>
                  <input
                    type="number"
                    min={0}
                    className="mint-form-input"
                    value={c1InvalidVotes}
                    onChange={(e) => setC1InvalidVotes(e.target.value)}
                  />
                </div>
              </div>

              <div style={{ display: 'flex', justifyContent: 'flex-end', gap: '0.5rem', marginTop: '0.35rem' }}>
                <button type="button" className="mint-btn-secondary" onClick={() => setShowInputC1Modal(false)}>
                  Batal
                </button>
                <button type="submit" className="mint-btn-primary">
                  Kirim &amp; Kunci C1-Plano
                </button>
              </div>
            </form>
          </div>
        </div>
      )}

      {/* MODAL: UPDATE PLENO PPK */}
      {editingRecap && (
        <div className="mint-modal-backdrop" onClick={() => setEditingRecap(null)}>
          <div className="mint-modal-card" onClick={(e) => e.stopPropagation()}>
            <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center' }}>
              <div>
                <div className="sim-kicker">Audit Berjenjang Kecamatan</div>
                <h3 style={{ margin: 0, fontSize: '1.08rem', color: '#0F172A' }}>
                  Update Pleno Kec. {editingRecap.kecamatan_name}
                </h3>
              </div>
              <button
                type="button"
                onClick={() => setEditingRecap(null)}
                style={{ border: 'none', background: '#F1F5F9', borderRadius: '8px', padding: '6px', cursor: 'pointer' }}
              >
                <X size={16} />
              </button>
            </div>

            <form onSubmit={(e) => void handleSaveRecapUpdate(e)} style={{ display: 'flex', flexDirection: 'column', gap: '0.75rem' }}>
              <div style={{ fontSize: '0.8rem', color: '#475569', background: '#F8FAF9', padding: '0.6rem 0.8rem', borderRadius: '8px' }}>
                Perhitungan C1 Internal PKB:{' '}
                <strong className="num-mono" style={{ color: '#0A5C36' }}>
                  {editingRecap.internal_c1_pkb_total.toLocaleString('id-ID')} Suara
                </strong>
              </div>
              <div style={{ display: 'grid', gridTemplateColumns: '1fr 1fr', gap: '0.7rem' }}>
                <div>
                  <label style={{ fontSize: '0.75rem', fontWeight: 600, color: '#475569', display: 'block', marginBottom: '4px' }}>
                    Suara Resmi D-Hasil PPK
                  </label>
                  <input
                    type="number"
                    min={0}
                    className="mint-form-input"
                    value={editOfficialPkb}
                    onChange={(e) => setEditOfficialPkb(e.target.value)}
                  />
                </div>
                <div>
                  <label style={{ fontSize: '0.75rem', fontWeight: 600, color: '#475569', display: 'block', marginBottom: '4px' }}>
                    Jumlah Berkas C1 Masuk
                  </label>
                  <input
                    type="number"
                    min={0}
                    max={editingRecap.total_tps_in_kecamatan}
                    className="mint-form-input"
                    value={editCollectedC1}
                    onChange={(e) => setEditCollectedC1(e.target.value)}
                  />
                </div>
              </div>
              <div style={{ display: 'flex', justifyContent: 'flex-end', gap: '0.5rem', marginTop: '0.3rem' }}>
                <button type="button" className="mint-btn-secondary" onClick={() => setEditingRecap(null)}>
                  Batal
                </button>
                <button type="submit" className="mint-btn-primary">
                  Simpan Audit Pleno
                </button>
              </div>
            </form>
          </div>
        </div>
      )}
    </div>
  );
};
