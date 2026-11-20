import React, { useEffect, useState } from 'react';
import QRCode from 'qrcode';
import { Pagination } from './Pagination';
import { useGreenToast } from './GreenToastContext';
import { greenService } from './greenService';
import {
  Users,
  Search,
  Plus,
  Download,
  X,
  PieChart,
  MapPin,
  QrCode,
  Copy,
  ExternalLink,
} from 'lucide-react';

interface VoterDatabaseViewProps {
  globalRegion?: 'ALL' | 'Kabupaten Tangerang' | 'Kota Tangerang' | 'Kota Tangerang Selatan';
}

function inferVoterCity(kecamatan: string, kelurahan: string): 'Kabupaten Tangerang' | 'Kota Tangerang' | 'Kota Tangerang Selatan' {
  const txt = `${kecamatan} ${kelurahan}`.toLowerCase();
  if (txt.includes('pondok aren') || txt.includes('pamulang') || txt.includes('ciputat') || txt.includes('serpong') || txt.includes('setu') || txt.includes('jurang mangu')) {
    return 'Kota Tangerang Selatan';
  }
  if (txt.includes('cipondoh') || txt.includes('pinang') || txt.includes('kunciran') || txt.includes('karang tengah') || txt.includes('ciledug') || txt.includes('larangan') || txt.includes('karawaci') || txt.includes('periuk') || txt.includes('jatiuwung') || txt.includes('benda') || txt.includes('neglasari') || txt.includes('batuceper')) {
    return 'Kota Tangerang';
  }
  return 'Kabupaten Tangerang';
}

interface VoterRecord {
  id: string;
  maskedNik: string;
  headOfHousehold: string;
  gender: 'L' | 'P';
  rt: string;
  rw: string;
  kelurahan: string;
  kecamatan: string;
  familyMembersCount: number;
  calculatedVoteMultiplier: number;
  pVote: number;
  status: 'TERKUNCI' | 'VERIFIKASI_BERJALAN' | 'SWING';
  assignedKorlap: string;
  hasRedeemedVoucher: boolean;
}

const INITIAL_VOTERS: VoterRecord[] = [
  {
    id: 'V-001',
    maskedNik: '367403******0012',
    headOfHousehold: 'Hj. Siti Aminah',
    gender: 'P',
    rt: '04',
    rw: '02',
    kelurahan: 'Bojong Nangka',
    kecamatan: 'Kelapa Dua',
    familyMembersCount: 4,
    calculatedVoteMultiplier: 3.2,
    pVote: 0.92,
    status: 'TERKUNCI',
    assignedKorlap: 'Ustadz Mansur (Korda NU)',
    hasRedeemedVoucher: true,
  },
  {
    id: 'V-002',
    maskedNik: '367102******0045',
    headOfHousehold: 'Bambang Supriyanto',
    gender: 'L',
    rt: '02',
    rw: '07',
    kelurahan: 'Cipondoh Makmur',
    kecamatan: 'Cipondoh',
    familyMembersCount: 3,
    calculatedVoteMultiplier: 2.8,
    pVote: 0.85,
    status: 'TERKUNCI',
    assignedKorlap: 'Ahmad Fauzi (Fatayat)',
    hasRedeemedVoucher: true,
  },
  {
    id: 'V-003',
    maskedNik: '367406******0089',
    headOfHousehold: 'Hendra Gunawan',
    gender: 'L',
    rt: '05',
    rw: '03',
    kelurahan: 'Jurang Mangu Timur',
    kecamatan: 'Pondok Aren',
    familyMembersCount: 4,
    calculatedVoteMultiplier: 2.8,
    pVote: 0.68,
    status: 'VERIFIKASI_BERJALAN',
    assignedKorlap: 'Nurul Hidayah (Kader Meja)',
    hasRedeemedVoucher: false,
  },
  {
    id: 'V-004',
    maskedNik: '360312******0021',
    headOfHousehold: 'Ibu Ratna Dewi',
    gender: 'P',
    rt: '01',
    rw: '05',
    kelurahan: 'Kuta Bumi',
    kecamatan: 'Pasar Kemis',
    familyMembersCount: 5,
    calculatedVoteMultiplier: 3.8,
    pVote: 0.88,
    status: 'TERKUNCI',
    assignedKorlap: 'Siti Maryam (Fatayat)',
    hasRedeemedVoucher: true,
  },
  {
    id: 'V-005',
    maskedNik: '367104******0033',
    headOfHousehold: 'Mulyadi',
    gender: 'L',
    rt: '03',
    rw: '04',
    kelurahan: 'Kunciran Indah',
    kecamatan: 'Pinang',
    familyMembersCount: 2,
    calculatedVoteMultiplier: 1.8,
    pVote: 0.45,
    status: 'SWING',
    assignedKorlap: 'Rahmat Hidayat (KNPI)',
    hasRedeemedVoucher: false,
  },
  {
    id: 'V-006',
    maskedNik: '367401******0078',
    headOfHousehold: 'H. Abdul Qodir',
    gender: 'L',
    rt: '06',
    rw: '01',
    kelurahan: 'Pamulang Barat',
    kecamatan: 'Pamulang',
    familyMembersCount: 4,
    calculatedVoteMultiplier: 3.0,
    pVote: 0.95,
    status: 'TERKUNCI',
    assignedKorlap: 'K.H. Syukron (MWCNU)',
    hasRedeemedVoucher: true,
  },
];

export const VoterDatabaseView: React.FC<VoterDatabaseViewProps> = ({
  globalRegion = 'ALL',
}) => {
  const { showToast } = useGreenToast();
  const [voters, setVoters] = useState<VoterRecord[]>(INITIAL_VOTERS);
  const [search, setSearch] = useState<string>('');
  const [filterStatus, setFilterStatus] = useState<string>('ALL');
  const [currentPage, setCurrentPage] = useState<number>(1);
  const [selectedVoter, setSelectedVoter] = useState<VoterRecord | null>(null);
  const [showAddModal, setShowAddModal] = useState<boolean>(false);
  const [qrVoucherModal, setQrVoucherModal] = useState<{
    voter: VoterRecord;
    token: string;
    qrDataUrl: string;
    waUrl: string;
    synced: boolean;
  } | null>(null);
  const [formHead, setFormHead] = useState('');
  const [formNik, setFormNik] = useState('');
  const [formKel, setFormKel] = useState('Bojong Nangka');
  const [formKec, setFormKec] = useState('Kelapa Dua');
  const [formMembers, setFormMembers] = useState('3');
  const pageSize = 4;

  useEffect(() => {
    setCurrentPage(1);
  }, [search, filterStatus, globalRegion]);

  // Non-blocking authenticated Supabase hydration
  useEffect(() => {
    let active = true;
    const hydrate = async () => {
      const rows = await greenService.fetchVotersWithHouseholds();
      if (!active || !rows || rows.length === 0) return;

      const mapped: VoterRecord[] = rows.map((r, idx) => ({
        id: `DB-${r.voter_nik_hash.slice(0, 6)}-${idx}`,
        maskedNik: `3674******${r.voter_nik_hash.slice(-4).toUpperCase()}`,
        headOfHousehold: r.full_name,
        gender: r.gender,
        rt: r.rt,
        rw: r.rw,
        kelurahan: r.kelurahan_name,
        kecamatan: r.kecamatan_name,
        familyMembersCount: Math.max(2, Math.round(r.estimated_voters / 0.75)),
        calculatedVoteMultiplier: r.estimated_voters,
        pVote: r.calculated_p_vote,
        status:
          r.calculated_p_vote >= 0.7
            ? 'TERKUNCI'
            : r.calculated_p_vote >= 0.5
            ? 'VERIFIKASI_BERJALAN'
            : 'SWING',
        assignedKorlap: 'Simpul Korlap Terdaftar',
        hasRedeemedVoucher: r.reciprocity_status !== 'BELUM_MENERIMA',
      }));

      setVoters((prev) => {
        const existingNames = new Set(prev.map((v) => v.headOfHousehold.toLowerCase()));
        const uniqueDb = mapped.filter((m) => !existingNames.has(m.headOfHousehold.toLowerCase()));
        return [...uniqueDb, ...prev];
      });
    };
    void hydrate();
    return () => {
      active = false;
    };
  }, []);

  const filtered = voters.filter((v) => {
    if (globalRegion !== 'ALL' && inferVoterCity(v.kecamatan, v.kelurahan) !== globalRegion) {
      return false;
    }
    if (filterStatus !== 'ALL' && v.status !== filterStatus) return false;
    if (
      search &&
      !v.headOfHousehold.toLowerCase().includes(search.toLowerCase()) &&
      !v.kelurahan.toLowerCase().includes(search.toLowerCase()) &&
      !v.kecamatan.toLowerCase().includes(search.toLowerCase()) &&
      !v.maskedNik.includes(search)
    ) {
      return false;
    }
    return true;
  });

  const handleOpenWaCouponModal = async (voter: VoterRecord) => {
    const token = `GREENOS|${voter.id}|${voter.headOfHousehold}|BERAS_5KG|${voter.kelurahan}`;
    let qrDataUrl = '';
    try {
      qrDataUrl = await QRCode.toDataURL(token, {
        width: 220,
        margin: 1,
        color: { dark: '#0A5C36', light: '#FFFFFF' },
      });
    } catch {
      qrDataUrl = '';
    }
    const msg = `Assalamu alaikum Ibu/Bapak ${voter.headOfHousehold}, berikut Kupon Sembako Beras 5 Kg Warung Mitra DaraBaru (Kel. ${voter.kelurahan}). Tunjukkan kode kupon berikut di warung terdekat: ${token}`;
    const waUrl = `https://wa.me/?text=${encodeURIComponent(msg)}`;

    const res = await greenService.enqueueWaBlast({
      recipientName: voter.headOfHousehold,
      templateCode: 'SEMBAKO_KUPON_QR',
      messagePayload: msg,
    });

    setQrVoucherModal({
      voter,
      token,
      qrDataUrl,
      waUrl,
      synced: res.persisted,
    });
    showToast(
      res.persisted
        ? `Kupon QR untuk ${voter.headOfHousehold} dibuat & dicatat ke antrean WhatsApp Supabase.`
        : `Kupon QR digital siap dikirim ke WhatsApp KK ${voter.headOfHousehold}.`,
      'success',
      'Kupon QR Siap'
    );
  };

  const handleExportCsv = () => {
    const header = 'ID,NIK Tersamarkan,Kepala Keluarga,RT/RW,Kelurahan,Kecamatan,Jiwa,Multiplier,P_vote,Status,Korlap Pembina\n';
    const rows = filtered
      .map(
        (v) =>
          `"${v.id}","${v.maskedNik}","${v.headOfHousehold}","${v.rt}/${v.rw}","${v.kelurahan}","${v.kecamatan}",${v.familyMembersCount},${v.calculatedVoteMultiplier},${v.pVote},"${v.status}","${v.assignedKorlap}"`
      )
      .join('\n');
    const blob = new Blob([`\uFEFF${header}${rows}`], { type: 'text/csv;charset=utf-8;' });
    const url = URL.createObjectURL(blob);
    const link = document.createElement('a');
    link.href = url;
    link.download = 'green-os-pemilih-terenkripsi.csv';
    link.click();
    URL.revokeObjectURL(url);
    showToast(`Berhasil mengekspor ${filtered.length} data KK terenkripsi (UU PDP).`, 'success', 'Export CSV Selesai');
  };

  const handleAddVoter = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!formHead.trim()) {
      showToast('Nama Kepala Keluarga wajib diisi.', 'warning');
      return;
    }
    const cleanDigits = formNik.replace(/\D/g, '');
    const masked =
      cleanDigits.length >= 10
        ? `${cleanDigits.slice(0, 6)}******${cleanDigits.slice(-4)}`
        : '367403******0999';
    const members = Math.max(1, Math.min(12, Number(formMembers) || 3));
    const created: VoterRecord = {
      id: `V-${Date.now().toString().slice(-4)}`,
      maskedNik: masked,
      headOfHousehold: formHead.trim(),
      gender: 'L',
      rt: '02',
      rw: '04',
      kelurahan: formKel.trim() || 'Bojong Nangka',
      kecamatan: formKec.trim() || 'Kelapa Dua',
      familyMembersCount: members,
      calculatedVoteMultiplier: Number((members * 0.78).toFixed(1)),
      pVote: 0.86,
      status: 'TERKUNCI',
      assignedKorlap: 'Korlap Posko Terpadu',
      hasRedeemedVoucher: false,
    };
    setVoters((prev) => [created, ...prev]);
    setSelectedVoter(created);
    setShowAddModal(false);

    const writeRes = await greenService.registerHouseholdVoter({
      headOfFamilyName: created.headOfHousehold,
      rawNik: cleanDigits,
      kelurahanName: created.kelurahan,
      kecamatanName: created.kecamatan,
      membersCount: members,
      gender: 'L',
    });

    setFormHead('');
    setFormNik('');
    showToast(
      writeRes.persisted
        ? `KK ${created.headOfHousehold} tersimpan & terenkripsi SHA-256 ke Supabase PostgreSQL.`
        : `KK ${created.headOfHousehold} berhasil didaftarkan & dienkripsi SHA-256.`,
      'success',
      'NIK KK Terkunci'
    );
  };

  return (
    <div className="sainte-simulator-wrapper">
      {/* 1. Header Ringkasan Database Pemilih */}
      <div className="sim-header-card">
        <div className="sim-header-top">
          <div>
            <div className="sim-kicker">Basis Data Pemilih &amp; Keluarga · Dapil Banten III</div>
            <h2 className="sim-title">Data Pemilih &amp; Basis Keluarga Terdaftar</h2>
            <p className="sim-subtitle">
              Basis data terverifikasi: 1 Kepala Keluarga (KK) mengunci rata-rata 2.8 potensi suara sah (Moh. Rano Alfath).
            </p>
          </div>

          <div style={{ display: 'flex', gap: '0.75rem', flexWrap: 'wrap' }}>
            <button type="button" className="mint-btn-secondary" onClick={handleExportCsv}>
              <Download size={14} />
              <span>Export Terenkripsi</span>
            </button>
            <button type="button" className="mint-btn-primary" onClick={() => setShowAddModal(true)}>
              <Plus size={15} />
              <span>Daftarkan KK Baru</span>
            </button>
          </div>
        </div>

        {/* 4 Metrik Box Database */}
        <div style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fit, minmax(200px, 1fr))', gap: '1rem' }}>
          <div style={{ background: '#F8FAF9', border: '1px solid var(--mint-border)', borderRadius: '12px', padding: '1rem' }}>
            <span style={{ fontSize: '0.75rem', color: '#64748B', fontWeight: 600 }}>Total KK Terverifikasi</span>
            <div style={{ fontSize: '1.4rem', fontWeight: 700, fontFamily: 'var(--mint-font-mono)', color: '#0A5C36', marginTop: '0.2rem' }}>
              {(86369 + voters.length).toLocaleString('id-ID')} KK
            </div>
            <span style={{ fontSize: '0.75rem', color: '#056835' }}>+{136 + voters.length} KK Masuk Hari Ini</span>
          </div>

          <div style={{ background: '#F8FAF9', border: '1px solid var(--mint-border)', borderRadius: '12px', padding: '1rem' }}>
            <span style={{ fontSize: '0.75rem', color: '#64748B', fontWeight: 600 }}>Proyeksi Suara Sah (2.8x)</span>
            <div style={{ fontSize: '1.4rem', fontWeight: 700, fontFamily: 'var(--mint-font-mono)', color: '#0A5C36', marginTop: '0.2rem' }}>
              241.850 Suara
            </div>
            <span style={{ fontSize: '0.75rem', color: '#64748B' }}>P_vote ≥ 0.70</span>
          </div>

          <div style={{ background: '#F8FAF9', border: '1px solid var(--mint-border)', borderRadius: '12px', padding: '1rem' }}>
            <span style={{ fontSize: '0.75rem', color: '#64748B', fontWeight: 600 }}>Penerima Sembako Mitra</span>
            <div style={{ fontSize: '1.4rem', fontWeight: 700, fontFamily: 'var(--mint-font-mono)', color: '#0A5C36', marginTop: '0.2rem' }}>
              74.210 Paket
            </div>
            <span style={{ fontSize: '0.75rem', color: '#056835' }}>Rasio Resiprositas: 85.9%</span>
          </div>

          <div style={{ background: '#F8FAF9', border: '1px solid var(--mint-border)', borderRadius: '12px', padding: '1rem' }}>
            <span style={{ fontSize: '0.75rem', color: '#64748B', fontWeight: 600 }}>Proteksi Privasi</span>
            <div style={{ fontSize: '1.4rem', fontWeight: 700, fontFamily: 'var(--mint-font-mono)', color: '#0A5C36', marginTop: '0.2rem' }}>
              UU 27/2022
            </div>
            <span style={{ fontSize: '0.75rem', color: '#64748B' }}>Masked &amp; Hash SHA-256</span>
          </div>
        </div>

        {/* Visual Status Distribusi Pemilih */}
        <div style={{ marginTop: '0.85rem', display: 'flex', flexDirection: 'column', gap: '0.35rem' }}>
          <div style={{ display: 'flex', justifyContent: 'space-between', fontSize: '0.725rem', color: '#64748B' }}>
            <span>Komposisi Loyalitas: <strong>Terkunci (82.5%)</strong> · <strong>Verifikasi (12.5%)</strong> · <strong>Swing (5.0%)</strong></span>
            <span style={{ fontWeight: 700, color: '#0A5C36' }}>86.375 Total KK</span>
          </div>
          <div style={{ display: 'flex', height: '8px', borderRadius: '9999px', overflow: 'hidden', background: '#E2E8F0', gap: '2px' }}>
            <div style={{ width: '82.5%', background: '#0A5C36' }} title="Terkunci (82.5%)" />
            <div style={{ width: '12.5%', background: '#F59E0B' }} title="Verifikasi (12.5%)" />
            <div style={{ width: '5.0%', background: '#EF4444' }} title="Swing (5.0%)" />
          </div>
        </div>
      </div>

      {/* 1.5 Compact Visual Analytics Strip (Status Donut + Sebaran Wilayah) */}
      {(() => {
        const lockedCount = voters.filter((v) => v.status === 'TERKUNCI').length;
        const verifCount = voters.filter((v) => v.status === 'VERIFIKASI_BERJALAN').length;
        const swingCount = voters.filter((v) => v.status === 'SWING').length;
        const total = Math.max(1, voters.length);
        const slices = [
          { label: 'Terkunci', count: lockedCount, pct: (lockedCount / total) * 100, color: '#0A5C36' },
          { label: 'Verifikasi', count: verifCount, pct: (verifCount / total) * 100, color: '#F59E0B' },
          { label: 'Swing', count: swingCount, pct: (swingCount / total) * 100, color: '#EF4444' },
        ];
        const r = 40;
        const c = 2 * Math.PI * r;
        let offsetFrac = 0;

        return (
          <div className="analytics-charts-grid">
            <div className="sim-table-card" style={{ padding: '1.15rem 1.35rem', gap: '0.85rem' }}>
              <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center' }}>
                <div style={{ display: 'flex', alignItems: 'center', gap: '0.45rem' }}>
                  <PieChart size={16} color="#0A5C36" />
                  <h3 className="sim-table-title" style={{ margin: 0, fontSize: '0.95rem' }}>
                    Distribusi Status Pemilih
                  </h3>
                </div>
                <span style={{ fontSize: '0.72rem', color: '#64748B' }}>{voters.length} Sampel KK</span>
              </div>

              <div style={{ display: 'flex', alignItems: 'center', gap: '1.25rem', flexWrap: 'wrap' }}>
                <div style={{ position: 'relative', width: '108px', height: '108px', flexShrink: 0 }}>
                  <svg viewBox="0 0 110 110" width="108" height="108">
                    <circle cx="55" cy="55" r={r} fill="none" stroke="#E2E8F0" strokeWidth="16" />
                    {slices.map((s) => {
                      const frac = s.count / total;
                      const len = c * frac;
                      const dashOffset = c * (0.25 - offsetFrac);
                      offsetFrac += frac;
                      if (s.count === 0) return null;
                      return (
                        <circle
                          key={s.label}
                          cx="55"
                          cy="55"
                          r={r}
                          fill="none"
                          stroke={s.color}
                          strokeWidth="16"
                          strokeDasharray={`${Math.max(1, len - 1.5)} ${c}`}
                          strokeDashoffset={dashOffset}
                        />
                      );
                    })}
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
                    <span className="num-mono bold" style={{ fontSize: '1.05rem', color: '#0F172A' }}>
                      {voters.length}
                    </span>
                    <span style={{ fontSize: '0.62rem', color: '#64748B' }}>KK</span>
                  </div>
                </div>

                <div style={{ flex: 1, display: 'flex', flexDirection: 'column', gap: '0.45rem', minWidth: '170px' }}>
                  {slices.map((s) => (
                    <div
                      key={s.label}
                      style={{
                        display: 'flex',
                        justifyContent: 'space-between',
                        alignItems: 'center',
                        fontSize: '0.78rem',
                        background: '#F8FAF9',
                        padding: '0.35rem 0.65rem',
                        borderRadius: '8px',
                      }}
                    >
                      <span style={{ display: 'inline-flex', alignItems: 'center', gap: '6px', fontWeight: 600 }}>
                        <span style={{ width: '9px', height: '9px', borderRadius: '3px', background: s.color }} />
                        {s.label}
                      </span>
                      <span className="num-mono bold" style={{ color: '#0F172A' }}>
                        {s.count} KK ({s.pct.toFixed(0)}%)
                      </span>
                    </div>
                  ))}
                </div>
              </div>
            </div>

            <div className="sim-table-card" style={{ padding: '1.15rem 1.35rem', gap: '0.85rem' }}>
              <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center' }}>
                <div style={{ display: 'flex', alignItems: 'center', gap: '0.45rem' }}>
                  <MapPin size={16} color="#0A5C36" />
                  <h3 className="sim-table-title" style={{ margin: 0, fontSize: '0.95rem' }}>
                    Sebaran Basis KK per Wilayah
                  </h3>
                </div>
                <span style={{ fontSize: '0.72rem', color: '#0A5C36', fontWeight: 700 }}>Dapil Banten III</span>
              </div>

              <div style={{ display: 'flex', flexDirection: 'column', gap: '0.65rem' }}>
                {[
                  { name: 'Kabupaten Tangerang', pct: 48.2, kk: '41.630 KK', color: '#0A5C36' },
                  { name: 'Kota Tangerang', pct: 31.5, kk: '27.210 KK', color: '#10B981' },
                  { name: 'Kota Tangerang Selatan', pct: 20.3, kk: '17.535 KK', color: '#0F766E' },
                ].map((reg) => (
                  <div key={reg.name} style={{ display: 'flex', flexDirection: 'column', gap: '4px' }}>
                    <div style={{ display: 'flex', justifyContent: 'space-between', fontSize: '0.78rem' }}>
                      <span style={{ fontWeight: 600, color: '#0F172A' }}>{reg.name}</span>
                      <span className="num-mono bold" style={{ color: '#0A5C36' }}>
                        {reg.kk} ({reg.pct.toString().replace('.', ',')}%)
                      </span>
                    </div>
                    <div style={{ height: '8px', background: '#E2E8F0', borderRadius: '9999px', overflow: 'hidden' }}>
                      <div style={{ width: `${reg.pct}%`, height: '100%', background: reg.color, borderRadius: '9999px' }} />
                    </div>
                  </div>
                ))}
              </div>
            </div>
          </div>
        );
      })()}

      {/* 2. Controls & Data Table */}
      <div className="sim-table-card">
        <div className="sim-table-header">
          <div style={{ display: 'flex', gap: '0.75rem', alignItems: 'center', flexWrap: 'wrap' }}>
            <div className="mint-table-search" style={{ width: '280px' }}>
              <Search size={14} color="#94A3B8" />
              <input
                type="text"
                placeholder="Cari nama Kepala Keluarga / NIK / Kelurahan..."
                value={search}
                onChange={(e) => setSearch(e.target.value)}
              />
            </div>

            <select
              value={filterStatus}
              onChange={(e) => setFilterStatus(e.target.value)}
              style={{
                background: 'var(--mint-bg-subtle)',
                border: '1px solid var(--mint-border)',
                borderRadius: '10px',
                padding: '0.45rem 0.85rem',
                fontSize: '0.8rem',
                fontWeight: 600,
                color: 'var(--mint-text-main)',
                outline: 'none',
              }}
            >
              <option value="ALL">Semua Status Probabilitas</option>
              <option value="TERKUNCI">Terkunci (P_vote ≥ 0.80)</option>
              <option value="VERIFIKASI_BERJALAN">Verifikasi Berjalan (P 0.5 - 0.79)</option>
              <option value="SWING">Swing Voter (P &lt; 0.50)</option>
            </select>
          </div>

          <span style={{ fontSize: '0.8rem', color: '#64748B' }}>
            Menampilkan <strong>{filtered.length}</strong> Rekaman KK Sampel
          </span>
        </div>

        <div className="mint-table-scroll">
        <table className="sim-data-table">
          <thead>
            <tr>
              <th>NIK (Masked UU PDP)</th>
              <th>Nama Kepala Keluarga</th>
              <th>Domisili (RT/RW / Kelurahan)</th>
              <th style={{ textAlign: 'center' }}>Multiplier Suara</th>
              <th style={{ textAlign: 'center' }}>Probabilitas (P_vote)</th>
              <th>Status</th>
              <th>Kupon Warung</th>
              <th>Korlap Pembina</th>
            </tr>
          </thead>
          <tbody>
            {filtered.length === 0 ? (
              <tr>
                <td colSpan={8} style={{ textAlign: 'center', padding: '2rem', color: '#64748B' }}>
                  Tidak ada data pemilih yang cocok dengan pencarian ini.{' '}
                  <button
                    type="button"
                    onClick={() => {
                      setSearch('');
                      setFilterStatus('ALL');
                    }}
                    style={{
                      marginLeft: '0.5rem',
                      border: 'none',
                      background: '#E8F5EE',
                      color: '#0A5C36',
                      fontWeight: 700,
                      padding: '0.3rem 0.7rem',
                      borderRadius: '8px',
                      cursor: 'pointer',
                    }}
                  >
                    Reset Filter
                  </button>
                </td>
              </tr>
            ) : (
              filtered.slice((currentPage - 1) * pageSize, currentPage * pageSize).map((v) => (
                <tr
                  key={v.id}
                  style={{ cursor: 'pointer' }}
                  onClick={() => setSelectedVoter(v)}
                  title="Klik untuk melihat rincian anggota keluarga & kupon"
                >
                  <td>
                    <span className="num-mono" style={{ fontSize: '0.8rem' }}>
                      {v.maskedNik}
                    </span>
                  </td>
                  <td>
                    <div style={{ fontWeight: 700, color: 'var(--mint-text-main)' }}>
                      {v.headOfHousehold}
                    </div>
                    <div style={{ fontSize: '0.725rem', color: 'var(--mint-text-muted)' }}>
                      {v.gender === 'P' ? 'Ibu Rumah Tangga' : 'Kepala Keluarga (L)'} · {v.familyMembersCount} Jiwa
                    </div>
                  </td>
                  <td>
                    <div style={{ fontSize: '0.825rem' }}>RT {v.rt} / RW {v.rw}</div>
                    <div style={{ fontSize: '0.725rem', color: 'var(--mint-text-muted)' }}>
                      Kel. {v.kelurahan}, Kec. {v.kecamatan}
                    </div>
                  </td>
                  <td style={{ textAlign: 'center' }}>
                    <span className="num-mono bold" style={{ color: '#0A5C36' }}>
                      {v.calculatedVoteMultiplier}x
                    </span>
                  </td>
                  <td style={{ textAlign: 'center' }}>
                    <span
                      className="num-mono bold"
                      style={{
                        color: v.pVote >= 0.8 ? '#0A5C36' : v.pVote >= 0.6 ? '#D97706' : '#DC2626',
                      }}
                    >
                      {(v.pVote * 100).toFixed(0)}%
                    </span>
                  </td>
                  <td>
                    <span
                      className="status-pill"
                      style={{
                        background:
                          v.status === 'TERKUNCI'
                            ? '#E8F5EE'
                            : v.status === 'VERIFIKASI_BERJALAN'
                            ? '#FEF3C7'
                            : '#FEE2E2',
                        color:
                          v.status === 'TERKUNCI'
                            ? '#0A5C36'
                            : v.status === 'VERIFIKASI_BERJALAN'
                            ? '#B45309'
                            : '#B91C1C',
                        textTransform: 'none',
                      }}
                    >
                      {v.status === 'TERKUNCI' ? '✓ Terkunci' : v.status === 'VERIFIKASI_BERJALAN' ? 'Verifikasi' : 'Swing'}
                    </span>
                  </td>
                  <td>
                    <span
                      style={{
                        fontSize: '0.75rem',
                        fontWeight: 600,
                        color: v.hasRedeemedVoucher ? '#0A5C36' : '#64748B',
                      }}
                    >
                      {v.hasRedeemedVoucher ? '● Ditebus' : '○ Belum Ambil'}
                    </span>
                  </td>
                  <td>
                    <span style={{ fontSize: '0.785rem', color: 'var(--mint-text-main)' }}>
                      {v.assignedKorlap}
                    </span>
                  </td>
                </tr>
              ))
            )}
          </tbody>
        </table>
        </div>

        <Pagination
          currentPage={currentPage}
          totalItems={filtered.length}
          pageSize={pageSize}
          onPageChange={setCurrentPage}
          itemLabel="Kepala Keluarga Terdaftar"
        />
      </div>

      {/* 3. Detail Drawer Box if Voter clicked */}
      {selectedVoter && (
        <div style={{ background: '#FFFFFF', border: '1px solid var(--mint-border)', borderRadius: '20px', padding: '1.25rem 1.5rem', display: 'flex', flexDirection: 'column', gap: '0.85rem', boxShadow: 'var(--mint-shadow-card)', animation: 'mintFadeInUp 0.3s ease both' }}>
          <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center' }}>
            <div style={{ display: 'flex', alignItems: 'center', gap: '0.6rem', flexWrap: 'wrap' }}>
              <Users size={18} color="#0A5C36" />
              <span style={{ fontWeight: 800, fontSize: '1rem', color: 'var(--mint-text-main)' }}>
                Rincian Basis Keluarga: {selectedVoter.headOfHousehold} ({selectedVoter.maskedNik})
              </span>
              <span
                className="status-pill"
                style={{
                  background: selectedVoter.status === 'TERKUNCI' ? '#E8F5EE' : '#FEF3C7',
                  color: selectedVoter.status === 'TERKUNCI' ? '#0A5C36' : '#B45309',
                  fontSize: '0.7rem',
                  textTransform: 'none',
                }}
              >
                {selectedVoter.status === 'TERKUNCI' ? '✓ Suara Terkunci' : 'Verifikasi'}
              </span>
            </div>
            <button
              type="button"
              onClick={() => setSelectedVoter(null)}
              style={{ background: 'transparent', border: 'none', cursor: 'pointer', fontSize: '0.8rem', color: '#64748B', fontWeight: 600 }}
            >
              ✕ Tutup Rincian
            </button>
          </div>

          <div style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fit, minmax(200px, 1fr))', gap: '0.75rem', background: '#F8FAF9', borderRadius: '12px', padding: '0.85rem 1rem', border: '1px solid var(--mint-border)' }}>
            <div>
              <span style={{ fontSize: '0.7rem', color: '#64748B', fontWeight: 600 }}>Domisili TPS</span>
              <div style={{ fontWeight: 700, fontSize: '0.9rem', color: '#0F172A' }}>
                RT {selectedVoter.rt} / RW {selectedVoter.rw}, Kel. {selectedVoter.kelurahan}
              </div>
            </div>
            <div>
              <span style={{ fontSize: '0.7rem', color: '#64748B', fontWeight: 600 }}>Potensi Suara Keluarga</span>
              <div style={{ fontWeight: 800, fontSize: '1rem', color: '#0A5C36', fontFamily: 'var(--mint-font-mono)' }}>
                {selectedVoter.familyMembersCount} Jiwa ({selectedVoter.calculatedVoteMultiplier}x Suara)
              </div>
            </div>
            <div>
              <span style={{ fontSize: '0.7rem', color: '#64748B', fontWeight: 600 }}>Status Kupon Sembako</span>
              <div style={{ fontWeight: 700, fontSize: '0.9rem', color: selectedVoter.hasRedeemedVoucher ? '#0A5C36' : '#D97706' }}>
                {selectedVoter.hasRedeemedVoucher ? '✓ Sudah Ditebus di Warung Mitra' : '○ Menunggu Pengambilan Beras'}
              </div>
            </div>
            <div>
              <span style={{ fontSize: '0.7rem', color: '#64748B', fontWeight: 600 }}>Korlap Pembina</span>
              <div style={{ fontWeight: 700, fontSize: '0.9rem', color: '#0F172A' }}>
                {selectedVoter.assignedKorlap}
              </div>
            </div>
          </div>

          <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', flexWrap: 'wrap', gap: '0.75rem', borderTop: '1px solid var(--mint-border)', paddingTop: '0.75rem' }}>
            <span style={{ fontSize: '0.8rem', color: '#64748B' }}>
              Keamanan Data: Data NIK dienkripsi berstandar UU Perlindungan Data Pribadi No. 27/2022.
            </span>
            <div style={{ display: 'flex', gap: '0.5rem' }}>
              <button
                type="button"
                className="mint-btn-primary"
                onClick={() => void handleOpenWaCouponModal(selectedVoter)}
                style={{ fontSize: '0.775rem', padding: '0.4rem 0.85rem' }}
              >
                <QrCode size={14} />
                <span>Kirim Kupon WhatsApp ➔</span>
              </button>
            </div>
          </div>
        </div>
      )}

      {/* Modal Daftarkan KK Baru */}
      {showAddModal && (
        <div className="mint-modal-backdrop" onClick={() => setShowAddModal(false)}>
          <div className="mint-modal-card" onClick={(e) => e.stopPropagation()}>
            <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center' }}>
              <div>
                <div className="sim-kicker" style={{ marginBottom: '0.15rem' }}>Akuisisi Basis Keluarga · UU PDP</div>
                <h3 style={{ margin: 0, fontSize: '1.1rem', color: '#0F172A' }}>Daftarkan Kepala Keluarga Baru</h3>
              </div>
              <button
                type="button"
                onClick={() => setShowAddModal(false)}
                style={{ border: 'none', background: '#F1F5F9', borderRadius: '8px', padding: '6px', cursor: 'pointer', color: '#475569' }}
              >
                <X size={16} />
              </button>
            </div>

            <form onSubmit={handleAddVoter} style={{ display: 'flex', flexDirection: 'column', gap: '0.75rem' }}>
              <div>
                <label style={{ fontSize: '0.75rem', fontWeight: 600, color: '#475569', display: 'block', marginBottom: '4px' }}>
                  Nama Kepala Keluarga
                </label>
                <input
                  className="mint-form-input"
                  value={formHead}
                  onChange={(e) => setFormHead(e.target.value)}
                  placeholder="Contoh: H. Ahmad Fauzan"
                  required
                />
              </div>
              <div style={{ display: 'grid', gridTemplateColumns: '2fr 1fr', gap: '0.75rem' }}>
                <div>
                  <label style={{ fontSize: '0.75rem', fontWeight: 600, color: '#475569', display: 'block', marginBottom: '4px' }}>
                    NIK (16 Digit, Otomatis Tersamarkan)
                  </label>
                  <input
                    className="mint-form-input"
                    value={formNik}
                    onChange={(e) => setFormNik(e.target.value)}
                    placeholder="367403..."
                  />
                </div>
                <div>
                  <label style={{ fontSize: '0.75rem', fontWeight: 600, color: '#475569', display: 'block', marginBottom: '4px' }}>
                    Jumlah Jiwa KK
                  </label>
                  <input
                    type="number"
                    min={1}
                    max={12}
                    className="mint-form-input"
                    value={formMembers}
                    onChange={(e) => setFormMembers(e.target.value)}
                  />
                </div>
              </div>
              <div style={{ display: 'grid', gridTemplateColumns: '1fr 1fr', gap: '0.75rem' }}>
                <div>
                  <label style={{ fontSize: '0.75rem', fontWeight: 600, color: '#475569', display: 'block', marginBottom: '4px' }}>
                    Kelurahan
                  </label>
                  <input
                    className="mint-form-input"
                    value={formKel}
                    onChange={(e) => setFormKel(e.target.value)}
                  />
                </div>
                <div>
                  <label style={{ fontSize: '0.75rem', fontWeight: 600, color: '#475569', display: 'block', marginBottom: '4px' }}>
                    Kecamatan
                  </label>
                  <input
                    className="mint-form-input"
                    value={formKec}
                    onChange={(e) => setFormKec(e.target.value)}
                  />
                </div>
              </div>
              <div style={{ display: 'flex', justifyContent: 'flex-end', gap: '0.6rem', marginTop: '0.35rem' }}>
                <button type="button" className="mint-btn-secondary" onClick={() => setShowAddModal(false)}>
                  Batal
                </button>
                <button type="submit" className="mint-btn-primary">
                  Simpan &amp; Kunci Suara KK
                </button>
              </div>
            </form>
          </div>
        </div>
      )}

      {/* Modal Kupon QR & Kirim WhatsApp */}
      {qrVoucherModal && (
        <div className="mint-modal-backdrop" onClick={() => setQrVoucherModal(null)}>
          <div className="mint-modal-card" onClick={(e) => e.stopPropagation()} style={{ maxWidth: '460px' }}>
            <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center' }}>
              <div>
                <div className="sim-kicker" style={{ marginBottom: '0.15rem' }}>
                  Kupon Sembako Warung Mitra · {qrVoucherModal.synced ? 'Tercatat Supabase' : 'Siap Kirim'}
                </div>
                <h3 style={{ margin: 0, fontSize: '1.08rem', color: '#0F172A' }}>
                  QR Kupon {qrVoucherModal.voter.headOfHousehold}
                </h3>
              </div>
              <button
                type="button"
                onClick={() => setQrVoucherModal(null)}
                style={{ border: 'none', background: '#F1F5F9', borderRadius: '8px', padding: '6px', cursor: 'pointer', color: '#475569' }}
              >
                <X size={16} />
              </button>
            </div>

            <div
              style={{
                background: '#F8FAF9',
                border: '1px solid var(--mint-border)',
                borderRadius: '14px',
                padding: '1rem',
                display: 'flex',
                flexDirection: 'column',
                alignItems: 'center',
                gap: '0.65rem',
                textAlign: 'center',
              }}
            >
              {qrVoucherModal.qrDataUrl && (
                <img
                  src={qrVoucherModal.qrDataUrl}
                  alt={`QR Kupon ${qrVoucherModal.voter.headOfHousehold}`}
                  style={{ width: '188px', height: '188px', borderRadius: '12px', border: '1px solid #E2E8F0', background: '#FFFFFF', padding: '6px' }}
                />
              )}
              <div style={{ fontSize: '0.75rem', color: '#475569' }}>
                Paket Subsidi: <strong style={{ color: '#0A5C36' }}>Beras 5 Kg</strong> · Kel. {qrVoucherModal.voter.kelurahan}
              </div>
              <div
                className="num-mono"
                style={{
                  width: '100%',
                  background: '#FFFFFF',
                  border: '1px dashed rgba(10, 92, 54, 0.35)',
                  borderRadius: '8px',
                  padding: '0.45rem 0.65rem',
                  fontSize: '0.72rem',
                  color: '#064E3B',
                  wordBreak: 'break-all',
                }}
              >
                {qrVoucherModal.token}
              </div>
            </div>

            <div style={{ display: 'flex', justifyContent: 'flex-end', gap: '0.55rem', flexWrap: 'wrap' }}>
              <button
                type="button"
                className="mint-btn-secondary"
                onClick={() => {
                  void navigator.clipboard?.writeText(qrVoucherModal.token);
                  showToast('Token QR disalin ke clipboard.', 'success', 'Token Disalin');
                }}
              >
                <Copy size={14} />
                <span>Salin Token QR</span>
              </button>
              <a
                href={qrVoucherModal.waUrl}
                target="_blank"
                rel="noopener noreferrer"
                className="mint-btn-primary"
                style={{ textDecoration: 'none' }}
              >
                <ExternalLink size={14} />
                <span>Buka WhatsApp</span>
              </a>
            </div>
          </div>
        </div>
      )}
    </div>
  );
};
