import React, { useEffect, useState } from 'react';
import { Pagination } from './Pagination';
import { useGreenToast } from './GreenToastContext';
import { client } from '../supabaseClient';
import { greenService } from './greenService';
import {
  Store,
  Search
} from 'lucide-react';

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
  const [currentPage, setCurrentPage] = useState<number>(1);
  const [selectedWarung, setSelectedWarung] = useState<WarungData | null>(null);
  const [warungs, setWarungs] = useState<WarungData[]>(DEFAULT_WARUNGS);
  const pageSize = 4;

  useEffect(() => {
    setCurrentPage(1);
  }, [search]);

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

        const mapped: WarungData[] = rows.map((r) => ({
          id: r.warung_id,
          name: r.warung_name,
          ownerName: r.owner_name,
          phone: 'Terverifikasi',
          kelurahan: r.kelurahan_id,
          kecamatan: r.address_detail || 'Dapil Banten III',
          city: 'Tangerang Raya',
          monthlyQuota: r.monthly_quota || 200,
          redeemedCount: r.distributed_vouchers_count || 0,
          stockBerasKg: Math.max(25, (r.monthly_quota - r.distributed_vouchers_count) * 5),
          status: r.monthly_quota - r.distributed_vouchers_count < 15 ? 'MENUNGGU_RESTOCK' : 'AKTIF',
        }));
        setWarungs(mapped);
      } catch {
        // Preserve baseline dataset
      }
    };
    void hydrate();
    return () => {
      active = false;
    };
  }, []);

  const filtered = warungs.filter(
    (w) =>
      !search ||
      w.name.toLowerCase().includes(search.toLowerCase()) ||
      w.kelurahan.toLowerCase().includes(search.toLowerCase()) ||
      w.kecamatan.toLowerCase().includes(search.toLowerCase())
  );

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

          <div style={{ display: 'flex', gap: '0.75rem' }}>
            <span className="mint-key-badge" style={{ padding: '0.4rem 0.8rem', fontSize: '0.8rem' }}>
              628 Warung Mitra Aktif
            </span>
          </div>
        </div>

        {/* 4 Metrik Box Warung */}
        <div style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fit, minmax(200px, 1fr))', gap: '1rem' }}>
          <div style={{ background: '#F8FAF9', border: '1px solid var(--mint-border)', borderRadius: '12px', padding: '1rem' }}>
            <span style={{ fontSize: '0.75rem', color: '#64748B', fontWeight: 600 }}>Total Warung Aktif</span>
            <div style={{ fontSize: '1.4rem', fontWeight: 700, fontFamily: 'var(--mint-font-mono)', color: '#0A5C36', marginTop: '0.2rem' }}>
              628 Warung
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

        {/* Visual Sebaran Kuota Sembako */}
        <div style={{ marginTop: '0.85rem', display: 'flex', flexDirection: 'column', gap: '0.35rem' }}>
          <div style={{ display: 'flex', justifyContent: 'space-between', fontSize: '0.725rem', color: '#64748B' }}>
            <span>Realisasi Penyaluran Sembako: <strong>18.420 Ditebus (86.4%)</strong> · <strong>2.900 Sisa Kuota (13.6%)</strong></span>
            <span style={{ fontWeight: 700, color: '#0A5C36' }}>21.320 Total Kuota Bulanan</span>
          </div>
          <div style={{ display: 'flex', height: '8px', borderRadius: '9999px', overflow: 'hidden', background: '#E2E8F0', gap: '2px' }}>
            <div style={{ width: '86.4%', background: '#0A5C36' }} title="Sudah Ditebus (86.4%)" />
            <div style={{ width: '13.6%', background: '#10B981' }} title="Sisa Kuota (13.6%)" />
          </div>
        </div>
      </div>

      {/* 2. Table Controls & List */}
      <div className="sim-table-card">
        <div className="sim-table-header">
          <div className="mint-table-search" style={{ width: '280px' }}>
            <Search size={14} color="#94A3B8" />
            <input
              type="text"
              placeholder="Cari warung, pemilik, kelurahan..."
              value={search}
              onChange={(e) => setSearch(e.target.value)}
            />
          </div>

          <span style={{ fontSize: '0.8rem', color: '#64748B' }}>
            Menampilkan <strong>{filtered.length}</strong> Titik Warung Sampel
          </span>
        </div>

        <div className="mint-table-scroll">
        <table className="sim-data-table">
          <thead>
            <tr>
              <th>Nama Warung & Pemilik</th>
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
                  Tidak ada warung mitra yang cocok dengan kata kunci.{' '}
                  <button
                    type="button"
                    onClick={() => setSearch('')}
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
                    Reset Pencarian
                  </button>
                </td>
              </tr>
            ) : (
              filtered.slice((currentPage - 1) * pageSize, currentPage * pageSize).map((w) => {
                const percent = Math.round((w.redeemedCount / w.monthlyQuota) * 100);
                return (
                  <tr
                    key={w.id}
                    style={{ cursor: 'pointer' }}
                    onClick={() => setSelectedWarung(w)}
                    title="Klik untuk melihat rincian stok & audit penebusan"
                  >
                    <td>
                      <div style={{ fontWeight: 700, color: 'var(--mint-text-main)' }}>
                        {w.name}
                      </div>
                      <div style={{ fontSize: '0.75rem', color: 'var(--mint-text-muted)' }}>
                        Pemilik: {w.ownerName} · {w.phone}
                      </div>
                    </td>
                    <td>
                      <div style={{ fontSize: '0.825rem', fontWeight: 500 }}>
                        Kel. {w.kelurahan}
                      </div>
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
                          <div style={{ width: `${percent}%`, height: '100%', background: '#0A5C36' }} />
                        </div>
                      </div>
                    </td>
                    <td style={{ textAlign: 'center' }}>
                      <span className="num-mono bold">{w.stockBerasKg} Kg</span>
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
                {selectedWarung.redeemedCount} / {selectedWarung.monthlyQuota} Paket ({Math.round((selectedWarung.redeemedCount / selectedWarung.monthlyQuota) * 100)}%)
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
                onClick={() =>
                  showToast(
                    `Jadwal pengiriman 500 Kg beras dikirim ke Gudang Curug untuk ${selectedWarung.name}.`,
                    'success',
                    'Restock Logistik Terjadwal'
                  )
                }
                style={{ fontSize: '0.775rem', padding: '0.4rem 0.85rem' }}
              >
                Kirim Restock 500 Kg ➔
              </button>
            </div>
          </div>
        </div>
      )}
    </div>
  );
};
