import React, { useEffect, useState } from 'react';
import { Pagination } from './Pagination';
import { useGreenToast } from './GreenToastContext';
import { client } from '../supabaseClient';
import { greenService } from './greenService';
import { Store, Search, Download, Plus, X, PackageCheck, MapPin } from 'lucide-react';

interface WarungData {
  id: string;
  name: string;
  ownerName: string;
  phone: string;
  kelurahan: string;
  kecamatan: string;
  city: string;
  monthlyQuota: number;
  redeemedCount: number;
  stockBerasKg: number;
  status: 'AKTIF' | 'MENUNGGU_RESTOCK';
}

const DEFAULT_WARUNGS: WarungData[] = [
  {
    id: 'WRG-001',
    name: 'Warung Berkah Bu Maryam',
    ownerName: 'Ibu Maryam',
    phone: '0812-9844-****',
    kelurahan: 'Bojong Nangka',
    kecamatan: 'Kelapa Dua',
    city: 'Kabupaten Tangerang',
    monthlyQuota: 300,
    redeemedCount: 248,
    stockBerasKg: 260,
    status: 'AKTIF',
  },
  {
    id: 'WRG-002',
    name: 'Toko Kelontong Madura Pak Haji',
    ownerName: 'H. Moh. Hasan',
    phone: '0813-8871-****',
    kelurahan: 'Cipondoh Makmur',
    kecamatan: 'Cipondoh',
    city: 'Kota Tangerang',
    monthlyQuota: 250,
    redeemedCount: 215,
    stockBerasKg: 175,
    status: 'AKTIF',
  },
  {
    id: 'WRG-003',
    name: 'Warung Barokah Sembako',
    ownerName: 'Ibu Hj. Halimah',
    phone: '0857-1234-****',
    kelurahan: 'Jurang Mangu Timur',
    kecamatan: 'Pondok Aren',
    city: 'Kota Tangerang Selatan',
    monthlyQuota: 200,
    redeemedCount: 194,
    stockBerasKg: 30,
    status: 'MENUNGGU_RESTOCK',
  },
  {
    id: 'WRG-004',
    name: 'Warung Bu Dewi Kuta Bumi',
    ownerName: 'Ibu Dewi Sartika',
    phone: '0812-7711-****',
    kelurahan: 'Kuta Bumi',
    kecamatan: 'Pasar Kemis',
    city: 'Kabupaten Tangerang',
    monthlyQuota: 350,
    redeemedCount: 290,
    stockBerasKg: 300,
    status: 'AKTIF',
  },
  {
    id: 'WRG-005',
    name: 'Toko Sembako Mawar',
    ownerName: 'Pak Syarif',
    phone: '0878-9922-****',
    kelurahan: 'Pamulang Barat',
    kecamatan: 'Pamulang',
    city: 'Kota Tangerang Selatan',
    monthlyQuota: 200,
    redeemedCount: 160,
    stockBerasKg: 200,
    status: 'AKTIF',
  },
];

export const WarungMitraView: React.FC = () => {
  const { showToast } = useGreenToast();
  const [search, setSearch] = useState<string>('');
  const [onlyRestockAlert, setOnlyRestockAlert] = useState<boolean>(false);
  const [currentPage, setCurrentPage] = useState<number>(1);
  const [selectedWarung, setSelectedWarung] = useState<WarungData | null>(null);
  const [warungs, setWarungs] = useState<WarungData[]>(DEFAULT_WARUNGS);
  const [showAddModal, setShowAddModal] = useState<boolean>(false);
  const [formName, setFormName] = useState('');
  const [formOwner, setFormOwner] = useState('');
  const [formKel, setFormKel] = useState('Bojong Nangka');
  const [formCity, setFormCity] = useState('Kabupaten Tangerang');
  const [formQuota, setFormQuota] = useState('250');
  const pageSize = 4;

  useEffect(() => {
    setCurrentPage(1);
  }, [search, onlyRestockAlert]);

  // Non-blocking authenticated Supabase hydration
  useEffect(() => {
    let active = true;
    const hydrate = async () => {
      if (!client) return;
      try {
        const { data } = await client.auth.getSession();
        if (!data?.session || !active) return;
        const rows = await greenService.fetchWarungMitra();
        if (!active || !rows || rows.length === 0) return;

        const mapped: WarungData[] = rows.map((r) => {
          const remaining = Math.max(0, (r.monthly_quota || 250) - (r.distributed_vouchers_count || 0));
          const stockKg = Math.max(25, remaining * 2);
          return {
            id: r.warung_id,
            name: r.warung_name,
            ownerName: r.owner_name,
            phone: 'Terverifikasi',
            kelurahan: r.kelurahan_id.split('_').slice(-2).join(' '),
            kecamatan: r.address_detail || 'Dapil Banten III',
            city: r.kelurahan_id.startsWith('KOTA_')
              ? 'Kota Tangerang'
              : r.kelurahan_id.startsWith('TANGSEL_')
              ? 'Kota Tangerang Selatan'
              : 'Kabupaten Tangerang',
            monthlyQuota: r.monthly_quota || 250,
            redeemedCount: r.distributed_vouchers_count || 0,
            stockBerasKg: stockKg,
            status: stockKg < 50 ? 'MENUNGGU_RESTOCK' : 'AKTIF',
          };
        });

        setWarungs((prev) => {
          const existing = new Set(prev.map((w) => w.name.toLowerCase()));
          const additions = mapped.filter((m) => !existing.has(m.name.toLowerCase()));
          return additions.length > 0 ? [...additions, ...prev] : prev;
        });
      } catch {
        // Preserve baseline dataset
      }
    };
    void hydrate();
    return () => {
      active = false;
    };
  }, []);

  const filtered = warungs.filter((w) => {
    if (onlyRestockAlert && w.stockBerasKg >= 50 && w.status !== 'MENUNGGU_RESTOCK') {
      return false;
    }
    if (
      search &&
      !w.name.toLowerCase().includes(search.toLowerCase()) &&
      !w.kelurahan.toLowerCase().includes(search.toLowerCase()) &&
      !w.kecamatan.toLowerCase().includes(search.toLowerCase())
    ) {
      return false;
    }
    return true;
  });

  const restockNeedList = warungs.filter((w) => w.stockBerasKg < 50 || w.status === 'MENUNGGU_RESTOCK');
  const ringRadius = 38;
  const ringCircumference = 2 * Math.PI * ringRadius;
  const realizationPct = 86.4;

  const handleExportWarungCsv = () => {
    const header = 'ID,Nama Warung,Pemilik,Kelurahan,Kecamatan,Kota/Kabupaten,Kuota Bulanan,Ditebus,Sisa Beras (Kg),Status\n';
    const body = filtered
      .map(
        (w) =>
          `"${w.id}","${w.name}","${w.ownerName}","${w.kelurahan}","${w.kecamatan}","${w.city}",${w.monthlyQuota},${w.redeemedCount},${w.stockBerasKg},"${w.status === 'AKTIF' ? 'Aktif' : 'Perlu Restock'}"`
      )
      .join('\n');
    const blob = new Blob([`\uFEFF${header}${body}`], { type: 'text/csv;charset=utf-8;' });
    const url = URL.createObjectURL(blob);
    const a = document.createElement('a');
    a.href = url;
    a.download = 'green-os-warung-mitra.csv';
    a.click();
    URL.revokeObjectURL(url);
    showToast(`Data ${filtered.length} titik Warung Mitra diekspor ke CSV.`, 'success', 'Export Selesai');
  };

  const handleRestockWarung = async (target: WarungData) => {
    const updated: WarungData = {
      ...target,
      stockBerasKg: target.stockBerasKg + 500,
      monthlyQuota: target.monthlyQuota + 100,
      status: 'AKTIF',
    };
    setWarungs((prev) => prev.map((w) => (w.id === target.id ? updated : w)));
    setSelectedWarung(updated);

    const res = await greenService.upsertWarungMitra({
      warungId: updated.id,
      warungName: updated.name,
      ownerName: updated.ownerName,
      addressDetail: `Kel. ${updated.kelurahan}, Kec. ${updated.kecamatan}`,
      kelurahanName: updated.kelurahan,
      cityName: updated.city,
      monthlyQuota: updated.monthlyQuota,
      distributedVouchersCount: updated.redeemedCount,
    });

    showToast(
      res.persisted
        ? `Restock +500 Kg untuk ${target.name} tersimpan ke Supabase PostgreSQL.`
        : `Jadwal pengiriman 500 Kg beras dikirim ke Gudang Curug untuk ${target.name}.`,
      'success',
      'Restock Logistik Terjadwal'
    );
  };

  const handleCreateWarung = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!formName.trim() || !formOwner.trim()) {
      showToast('Nama warung dan pemilik wajib diisi.', 'warning');
      return;
    }
    const quota = Math.max(50, Number(formQuota) || 250);
    const created: WarungData = {
      id: `WRG-${Date.now().toString().slice(-4)}`,
      name: formName.trim(),
      ownerName: formOwner.trim(),
      phone: '0812-****-baru',
      kelurahan: formKel.trim() || 'Bojong Nangka',
      kecamatan: formKel.trim() || 'Kelapa Dua',
      city: formCity,
      monthlyQuota: quota,
      redeemedCount: 0,
      stockBerasKg: 500,
      status: 'AKTIF',
    };
    setWarungs((prev) => [created, ...prev]);
    setSelectedWarung(created);
    setShowAddModal(false);

    const res = await greenService.upsertWarungMitra({
      warungId: created.id,
      warungName: created.name,
      ownerName: created.ownerName,
      addressDetail: `Kel. ${created.kelurahan}, ${created.city}`,
      kelurahanName: created.kelurahan,
      cityName: created.city,
      monthlyQuota: quota,
      distributedVouchersCount: 0,
    });

    setFormName('');
    setFormOwner('');
    showToast(
      res.persisted
        ? `${created.name} terdaftar ke jaringan Warung Mitra Supabase.`
        : `${created.name} berhasil ditambahkan ke jaringan Warung Mitra.`,
      'success',
      'Warung Mitra Aktif'
    );
  };

  return (
    <div className="sainte-simulator-wrapper">
      {/* 1. Header Ringkasan Warung Mitra */}
      <div className="sim-header-card">
        <div className="sim-header-top">
          <div>
            <div className="sim-kicker">Ekosistem Logistik Rakyat · Dapil Banten III</div>
            <h2 className="sim-title">Jaringan Warung Warga &amp; Titik Sembako</h2>
            <p className="sim-subtitle">
              Titik distribusi bantuan dan program sembako keluarga binaan Moh. Rano Alfath di 104 kelurahan.
            </p>
          </div>

          <div style={{ display: 'flex', gap: '0.6rem', flexWrap: 'wrap', alignItems: 'center' }}>
            <button
              type="button"
              className="mint-btn-secondary"
              onClick={handleExportWarungCsv}
              style={{ fontSize: '0.8rem', padding: '0.45rem 0.85rem' }}
            >
              <Download size={14} />
              <span>Export CSV</span>
            </button>
            <button
              type="button"
              className="mint-btn-primary"
              onClick={() => setShowAddModal(true)}
              style={{ fontSize: '0.8rem', padding: '0.45rem 0.9rem' }}
            >
              <Plus size={15} />
              <span>Daftarkan Warung</span>
            </button>
          </div>
        </div>

        {/* 4 Metrik Box Warung */}
        <div style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fit, minmax(200px, 1fr))', gap: '1rem' }}>
          <div style={{ background: '#F8FAF9', border: '1px solid var(--mint-border)', borderRadius: '12px', padding: '1rem' }}>
            <span style={{ fontSize: '0.75rem', color: '#64748B', fontWeight: 600 }}>Total Warung Aktif</span>
            <div style={{ fontSize: '1.4rem', fontWeight: 700, fontFamily: 'var(--mint-font-mono)', color: '#0A5C36', marginTop: '0.2rem' }}>
              {623 + warungs.length} Warung
            </div>
            <span style={{ fontSize: '0.75rem', color: '#056835' }}>Tersebar di 104 Kelurahan</span>
          </div>

          <div style={{ background: '#F8FAF9', border: '1px solid var(--mint-border)', borderRadius: '12px', padding: '1rem' }}>
            <span style={{ fontSize: '0.75rem', color: '#64748B', fontWeight: 600 }}>Kupon Tersalur Bulan Ini</span>
            <div style={{ fontSize: '1.4rem', fontWeight: 700, fontFamily: 'var(--mint-font-mono)', color: '#0A5C36', marginTop: '0.2rem' }}>
              18.420 Kupon
            </div>
            <span style={{ fontSize: '0.75rem', color: '#64748B' }}>Paket Beras 5 Kg &amp; Minyak</span>
          </div>

          <div style={{ background: '#F8FAF9', border: '1px solid var(--mint-border)', borderRadius: '12px', padding: '1rem' }}>
            <span style={{ fontSize: '0.75rem', color: '#64748B', fontWeight: 600 }}>Stok Gudang Utama (Curug)</span>
            <div style={{ fontSize: '1.4rem', fontWeight: 700, fontFamily: 'var(--mint-font-mono)', color: '#0A5C36', marginTop: '0.2rem' }}>
              42.5 Ton
            </div>
            <span style={{ fontSize: '0.75rem', color: '#056835' }}>Buffer 14 Hari Aman</span>
          </div>

          <div style={{ background: '#F8FAF9', border: '1px solid var(--mint-border)', borderRadius: '12px', padding: '1rem' }}>
            <span style={{ fontSize: '0.75rem', color: '#64748B', fontWeight: 600 }}>Setelmen Warung (H+1)</span>
            <div style={{ fontSize: '1.4rem', fontWeight: 700, fontFamily: 'var(--mint-font-mono)', color: '#0A5C36', marginTop: '0.2rem' }}>
              100% Lancar
            </div>
            <span style={{ fontSize: '0.75rem', color: '#64748B' }}>Reimbursement via QRIS</span>
          </div>
        </div>
      </div>

      {/* 1.5 Visual Logistics Strip */}
      <div className="analytics-charts-grid">
        <div className="sim-table-card" style={{ padding: '1.15rem 1.35rem', gap: '0.85rem' }}>
          <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center' }}>
            <div style={{ display: 'flex', alignItems: 'center', gap: '0.45rem' }}>
              <MapPin size={16} color="#0A5C36" />
              <h3 className="sim-table-title" style={{ margin: 0, fontSize: '0.95rem' }}>
                Realisasi Kupon per Wilayah
              </h3>
            </div>
            <span style={{ fontSize: '0.72rem', color: '#64748B' }}>21.320 Kuota Bulanan</span>
          </div>

          <div style={{ display: 'flex', flexDirection: 'column', gap: '0.65rem' }}>
            {[
              { name: 'Kabupaten Tangerang', pct: 88, redeemed: '9.420 / 10.700 Paket', color: '#0A5C36' },
              { name: 'Kota Tangerang', pct: 86, redeemed: '5.580 / 6.490 Paket', color: '#10B981' },
              { name: 'Kota Tangerang Selatan', pct: 82, redeemed: '3.420 / 4.130 Paket', color: '#0F766E' },
            ].map((reg) => (
              <div key={reg.name} style={{ display: 'flex', flexDirection: 'column', gap: '4px' }}>
                <div style={{ display: 'flex', justifyContent: 'space-between', fontSize: '0.78rem' }}>
                  <span style={{ fontWeight: 600, color: '#0F172A' }}>{reg.name}</span>
                  <span className="num-mono bold" style={{ color: '#0A5C36' }}>
                    {reg.pct}% · {reg.redeemed}
                  </span>
                </div>
                <div style={{ height: '8px', background: '#E2E8F0', borderRadius: '9999px', overflow: 'hidden' }}>
                  <div style={{ width: `${reg.pct}%`, height: '100%', background: reg.color, borderRadius: '9999px' }} />
                </div>
              </div>
            ))}
          </div>
        </div>

        <div className="sim-table-card" style={{ padding: '1.15rem 1.35rem', gap: '0.85rem' }}>
          <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center' }}>
            <div style={{ display: 'flex', alignItems: 'center', gap: '0.45rem' }}>
              <PackageCheck size={16} color="#0A5C36" />
              <h3 className="sim-table-title" style={{ margin: 0, fontSize: '0.95rem' }}>
                Kesehatan Stok Beras &amp; Alert Restock
              </h3>
            </div>
            <button
              type="button"
              onClick={() => setOnlyRestockAlert((v) => !v)}
              style={{
                border: 'none',
                borderRadius: '8px',
                padding: '0.25rem 0.65rem',
                fontSize: '0.72rem',
                fontWeight: 700,
                cursor: 'pointer',
                background: onlyRestockAlert
                  ? '#DC2626'
                  : restockNeedList.length > 0
                  ? '#FEF3C7'
                  : '#E8F5EE',
                color: onlyRestockAlert
                  ? '#FFFFFF'
                  : restockNeedList.length > 0
                  ? '#B45309'
                  : '#0A5C36',
              }}
            >
              {restockNeedList.length} Perlu Restock
            </button>
          </div>

          <div style={{ display: 'flex', alignItems: 'center', gap: '1.15rem', flexWrap: 'wrap' }}>
            <div style={{ position: 'relative', width: '96px', height: '96px', flexShrink: 0 }}>
              <svg viewBox="0 0 96 96" width="96" height="96">
                <circle cx="48" cy="48" r={ringRadius} fill="none" stroke="#E2E8F0" strokeWidth="10" />
                <circle
                  cx="48"
                  cy="48"
                  r={ringRadius}
                  fill="none"
                  stroke="#0A5C36"
                  strokeWidth="10"
                  strokeDasharray={ringCircumference}
                  strokeDashoffset={ringCircumference * (1 - realizationPct / 100)}
                  strokeLinecap="round"
                  transform="rotate(-90 48 48)"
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
                <span className="num-mono bold" style={{ fontSize: '0.95rem', color: '#0A5C36' }}>
                  {realizationPct.toString().replace('.', ',')}%
                </span>
                <span style={{ fontSize: '0.58rem', color: '#64748B' }}>Tersalur</span>
              </div>
            </div>

            <div style={{ flex: 1, minWidth: '170px', display: 'flex', flexDirection: 'column', gap: '0.45rem' }}>
              <div style={{ fontSize: '0.8rem', color: '#334155', lineHeight: 1.45 }}>
                {restockNeedList.length > 0
                  ? `${restockNeedList.length} titik warung memiliki stok beras < 50 Kg (${restockNeedList[0].name}).`
                  : 'Seluruh titik warung binaan memiliki cadangan beras aman > 50 Kg.'}
              </div>
              {restockNeedList.length > 0 && (
                <button
                  type="button"
                  className="mint-btn-secondary"
                  style={{ fontSize: '0.74rem', padding: '0.32rem 0.7rem', alignSelf: 'flex-start' }}
                  onClick={() => setSelectedWarung(restockNeedList[0])}
                >
                  Proses Restock Sekarang ➔
                </button>
              )}
            </div>
          </div>
        </div>
      </div>

      {/* 2. Table Controls & List */}
      <div className="sim-table-card">
        <div className="sim-table-header">
          <div style={{ display: 'flex', gap: '0.6rem', alignItems: 'center', flexWrap: 'wrap' }}>
            <div className="mint-table-search" style={{ width: '280px' }}>
              <Search size={14} color="#94A3B8" />
              <input
                type="text"
                placeholder="Cari warung, pemilik, kelurahan..."
                value={search}
                onChange={(e) => setSearch(e.target.value)}
              />
            </div>

            {onlyRestockAlert && (
              <button
                type="button"
                className="mint-btn-secondary"
                onClick={() => setOnlyRestockAlert(false)}
                style={{ fontSize: '0.75rem', padding: '0.38rem 0.75rem' }}
              >
                Tampilkan Semua Warung ✕
              </button>
            )}
          </div>

          <span style={{ fontSize: '0.8rem', color: '#64748B' }}>
            Menampilkan <strong>{filtered.length}</strong> Titik Warung Sampel
          </span>
        </div>

        <div className="mint-table-scroll">
          <table className="sim-data-table">
            <thead>
              <tr>
                <th>Nama Warung &amp; Pemilik</th>
                <th>Lokasi (Kelurahan / Kecamatan)</th>
                <th style={{ textAlign: 'center' }}>Kuota Bulanan</th>
                <th style={{ textAlign: 'center' }}>Kupon Ditebus</th>
                <th style={{ textAlign: 'center' }}>Sisa Beras</th>
                <th style={{ textAlign: 'center' }}>Status</th>
              </tr>
            </thead>
            <tbody>
              {filtered.length === 0 ? (
                <tr>
                  <td colSpan={6} style={{ textAlign: 'center', padding: '2rem', color: '#64748B' }}>
                    Tidak ada warung mitra yang cocok dengan filter ini.{' '}
                    <button
                      type="button"
                      onClick={() => {
                        setSearch('');
                        setOnlyRestockAlert(false);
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
                filtered.slice((currentPage - 1) * pageSize, currentPage * pageSize).map((w) => {
                  const percent = Math.round((w.redeemedCount / Math.max(1, w.monthlyQuota)) * 100);
                  return (
                    <tr
                      key={w.id}
                      style={{ cursor: 'pointer' }}
                      onClick={() => setSelectedWarung(w)}
                      title="Klik untuk melihat rincian stok & audit penebusan"
                    >
                      <td>
                        <div style={{ fontWeight: 700, color: 'var(--mint-text-main)' }}>{w.name}</div>
                        <div style={{ fontSize: '0.75rem', color: 'var(--mint-text-muted)' }}>
                          Pemilik: {w.ownerName} · {w.phone}
                        </div>
                      </td>
                      <td>
                        <div style={{ fontSize: '0.825rem', fontWeight: 500 }}>Kel. {w.kelurahan}</div>
                        <div style={{ fontSize: '0.725rem', color: 'var(--mint-text-muted)' }}>
                          Kec. {w.kecamatan}, {w.city}
                        </div>
                      </td>
                      <td style={{ textAlign: 'center' }}>
                        <span className="num-mono">{w.monthlyQuota} Paket</span>
                      </td>
                      <td style={{ textAlign: 'center' }}>
                        <div style={{ display: 'flex', flexDirection: 'column', alignItems: 'center', gap: '2px' }}>
                          <span className="num-mono bold" style={{ color: '#0A5C36' }}>
                            {w.redeemedCount} ({percent}%)
                          </span>
                          <div style={{ width: '60px', height: '4px', background: '#E2E8F0', borderRadius: '9999px', overflow: 'hidden' }}>
                            <div style={{ width: `${Math.min(100, percent)}%`, height: '100%', background: '#0A5C36' }} />
                          </div>
                        </div>
                      </td>
                      <td style={{ textAlign: 'center' }}>
                        <span className="num-mono bold" style={{ color: w.stockBerasKg < 50 ? '#DC2626' : '#0F172A' }}>
                          {w.stockBerasKg} Kg
                        </span>
                      </td>
                      <td style={{ textAlign: 'center' }}>
                        <span
                          className="status-pill"
                          style={{
                            background: w.status === 'AKTIF' ? '#E8F5EE' : '#FEF3C7',
                            color: w.status === 'AKTIF' ? '#0A5C36' : '#B45309',
                            textTransform: 'none',
                          }}
                        >
                          {w.status === 'AKTIF' ? '✓ Aktif' : 'Restock'}
                        </span>
                      </td>
                    </tr>
                  );
                })
              )}
            </tbody>
          </table>
        </div>

        <Pagination
          currentPage={currentPage}
          totalItems={filtered.length}
          pageSize={pageSize}
          onPageChange={setCurrentPage}
          itemLabel="Titik Warung Mitra"
        />
      </div>

      {/* 3. Detail Drawer Box if Warung clicked */}
      {selectedWarung && (
        <div style={{ background: '#FFFFFF', border: '1px solid var(--mint-border)', borderRadius: '20px', padding: '1.25rem 1.5rem', display: 'flex', flexDirection: 'column', gap: '0.85rem', boxShadow: 'var(--mint-shadow-card)', animation: 'mintFadeInUp 0.3s ease both' }}>
          <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center' }}>
            <div style={{ display: 'flex', alignItems: 'center', gap: '0.6rem', flexWrap: 'wrap' }}>
              <Store size={18} color="#0A5C36" />
              <span style={{ fontWeight: 800, fontSize: '1rem', color: 'var(--mint-text-main)' }}>
                Rincian Logistik Warung: {selectedWarung.name}
              </span>
              <span
                className="status-pill"
                style={{
                  background: selectedWarung.status === 'AKTIF' ? '#E8F5EE' : '#FEF3C7',
                  color: selectedWarung.status === 'AKTIF' ? '#0A5C36' : '#B45309',
                  fontSize: '0.7rem',
                  textTransform: 'none',
                }}
              >
                {selectedWarung.status === 'AKTIF' ? '✓ Stok Siap' : 'Perlu Restock'}
              </span>
            </div>
            <button
              type="button"
              onClick={() => setSelectedWarung(null)}
              style={{ background: 'transparent', border: 'none', cursor: 'pointer', fontSize: '0.8rem', color: '#64748B', fontWeight: 600 }}
            >
              ✕ Tutup Rincian
            </button>
          </div>

          <div style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fit, minmax(200px, 1fr))', gap: '0.75rem', background: '#F8FAF9', borderRadius: '12px', padding: '0.85rem 1rem', border: '1px solid var(--mint-border)' }}>
            <div>
              <span style={{ fontSize: '0.7rem', color: '#64748B', fontWeight: 600 }}>Pemilik &amp; Kontak</span>
              <div style={{ fontWeight: 700, fontSize: '0.9rem', color: '#0F172A' }}>
                {selectedWarung.ownerName} ({selectedWarung.phone})
              </div>
            </div>
            <div>
              <span style={{ fontSize: '0.7rem', color: '#64748B', fontWeight: 600 }}>Lokasi Kelurahan</span>
              <div style={{ fontWeight: 700, fontSize: '0.9rem', color: '#0F172A' }}>
                Kel. {selectedWarung.kelurahan}, {selectedWarung.city}
              </div>
            </div>
            <div>
              <span style={{ fontSize: '0.7rem', color: '#64748B', fontWeight: 600 }}>Sisa Stok Beras</span>
              <div style={{ fontWeight: 800, fontSize: '1rem', color: selectedWarung.stockBerasKg < 50 ? '#DC2626' : '#0A5C36', fontFamily: 'var(--mint-font-mono)' }}>
                {selectedWarung.stockBerasKg} Kg
              </div>
            </div>
            <div>
              <span style={{ fontSize: '0.7rem', color: '#64748B', fontWeight: 600 }}>Realisasi Penebusan</span>
              <div style={{ fontWeight: 800, fontSize: '1rem', color: '#0A5C36', fontFamily: 'var(--mint-font-mono)' }}>
                {selectedWarung.redeemedCount} / {selectedWarung.monthlyQuota} Paket ({Math.round((selectedWarung.redeemedCount / Math.max(1, selectedWarung.monthlyQuota)) * 100)}%)
              </div>
            </div>
          </div>

          <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', flexWrap: 'wrap', gap: '0.75rem', borderTop: '1px solid var(--mint-border)', paddingTop: '0.75rem' }}>
            <span style={{ fontSize: '0.8rem', color: '#64748B' }}>
              Pengiriman Logistik: Dipasok dari Gudang Curug (Buffer 14 Hari Aman).
            </span>
            <div style={{ display: 'flex', gap: '0.5rem' }}>
              <button
                type="button"
                className="mint-btn-primary"
                onClick={() => void handleRestockWarung(selectedWarung)}
                style={{ fontSize: '0.775rem', padding: '0.4rem 0.85rem' }}
              >
                Kirim Restock 500 Kg ➔
              </button>
            </div>
          </div>
        </div>
      )}

      {/* Modal Daftarkan Warung Baru */}
      {showAddModal && (
        <div className="mint-modal-backdrop" onClick={() => setShowAddModal(false)}>
          <div className="mint-modal-card" onClick={(e) => e.stopPropagation()}>
            <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center' }}>
              <div>
                <div className="sim-kicker" style={{ marginBottom: '0.15rem' }}>Ekspansi Jaringan Sembako</div>
                <h3 style={{ margin: 0, fontSize: '1.1rem', color: '#0F172A' }}>Daftarkan Warung Mitra Baru</h3>
              </div>
              <button
                type="button"
                onClick={() => setShowAddModal(false)}
                style={{ border: 'none', background: '#F1F5F9', borderRadius: '8px', padding: '6px', cursor: 'pointer', color: '#475569' }}
              >
                <X size={16} />
              </button>
            </div>

            <form onSubmit={handleCreateWarung} style={{ display: 'flex', flexDirection: 'column', gap: '0.75rem' }}>
              <div>
                <label style={{ fontSize: '0.75rem', fontWeight: 600, color: '#475569', display: 'block', marginBottom: '4px' }}>
                  Nama Warung / Toko
                </label>
                <input
                  className="mint-form-input"
                  value={formName}
                  onChange={(e) => setFormName(e.target.value)}
                  placeholder="Contoh: Warung Sembako Amanah"
                  required
                />
              </div>
              <div style={{ display: 'grid', gridTemplateColumns: '2fr 1fr', gap: '0.75rem' }}>
                <div>
                  <label style={{ fontSize: '0.75rem', fontWeight: 600, color: '#475569', display: 'block', marginBottom: '4px' }}>
                    Nama Pemilik
                  </label>
                  <input
                    className="mint-form-input"
                    value={formOwner}
                    onChange={(e) => setFormOwner(e.target.value)}
                    placeholder="Contoh: Ibu Rahmawati"
                    required
                  />
                </div>
                <div>
                  <label style={{ fontSize: '0.75rem', fontWeight: 600, color: '#475569', display: 'block', marginBottom: '4px' }}>
                    Kuota / Bulan
                  </label>
                  <input
                    type="number"
                    min={50}
                    max={2000}
                    className="mint-form-input"
                    value={formQuota}
                    onChange={(e) => setFormQuota(e.target.value)}
                  />
                </div>
              </div>
              <div style={{ display: 'grid', gridTemplateColumns: '1fr 1fr', gap: '0.75rem' }}>
                <div>
                  <label style={{ fontSize: '0.75rem', fontWeight: 600, color: '#475569', display: 'block', marginBottom: '4px' }}>
                    Kelurahan Basis
                  </label>
                  <input className="mint-form-input" value={formKel} onChange={(e) => setFormKel(e.target.value)} />
                </div>
                <div>
                  <label style={{ fontSize: '0.75rem', fontWeight: 600, color: '#475569', display: 'block', marginBottom: '4px' }}>
                    Kota / Kabupaten
                  </label>
                  <select className="mint-form-input" value={formCity} onChange={(e) => setFormCity(e.target.value)}>
                    <option value="Kabupaten Tangerang">Kabupaten Tangerang</option>
                    <option value="Kota Tangerang">Kota Tangerang</option>
                    <option value="Kota Tangerang Selatan">Kota Tangerang Selatan</option>
                  </select>
                </div>
              </div>
              <div style={{ display: 'flex', justifyContent: 'flex-end', gap: '0.6rem', marginTop: '0.35rem' }}>
                <button type="button" className="mint-btn-secondary" onClick={() => setShowAddModal(false)}>
                  Batal
                </button>
                <button type="submit" className="mint-btn-primary">
                  Simpan Warung Mitra
                </button>
              </div>
            </form>
          </div>
        </div>
      )}
    </div>
  );
};
