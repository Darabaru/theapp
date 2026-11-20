import React, { useState } from 'react';
import { FileText, Phone, ShieldCheck, Download } from 'lucide-react';
import { useGreenToast } from './GreenToastContext';

export const SopHelpView: React.FC = () => {
  const { showToast } = useGreenToast();
  const [expandedSop, setExpandedSop] = useState<Record<string, boolean>>({
    sop1: false,
    sop2: false,
    sop3: false,
  });

  const toggleSop = (key: string) => {
    setExpandedSop((prev) => ({ ...prev, [key]: !prev[key] }));
  };

  return (
    <div className="sainte-simulator-wrapper">
      <div className="sim-header-card">
        <div className="sim-header-top">
          <div>
            <div className="sim-kicker">Panduan Operasional &amp; Kepatuhan Hukum</div>
            <h2 className="sim-title">SOP Relawan, Korlap &amp; Kepatuhan Hukum Pemilu</h2>
            <p className="sim-subtitle">
              Pedoman Standar Operasional Lapangan (Anti-Gakkumdu) &amp; Advokasi Hukum Komisi III DPR RI
            </p>
          </div>
          <button
            type="button"
            className="mint-btn-secondary"
            onClick={() =>
              showToast(
                'Panduan Hukum Pemilu 2029 & SOP Korlap sedang disiapkan untuk diunduh.',
                'info',
                'Unduh Buku Panduan'
              )
            }
          >
            <Download size={14} />
            <span>Unduh Buku Panduan PDF</span>
          </button>
        </div>

        <div style={{ display: 'flex', flexDirection: 'column', gap: '0.85rem' }}>
          {/* SOP 1 */}
          <div style={{ background: '#F8FAF9', border: '1px solid var(--mint-border)', borderRadius: '14px', padding: '1rem 1.25rem' }}>
            <div
              style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', cursor: 'pointer' }}
              onClick={() => toggleSop('sop1')}
            >
              <h4 style={{ margin: 0, color: '#0A5C36', display: 'flex', alignItems: 'center', gap: '0.5rem', fontSize: '0.95rem' }}>
                <FileText size={17} /> SOP 1: Pendaftaran NIK KK Warga &amp; Kepatuhan UU PDP
              </h4>
              <button type="button" className="mint-btn-secondary" style={{ fontSize: '0.75rem', padding: '0.25rem 0.65rem' }}>
                <span>{expandedSop.sop1 ? 'Tutup Rincian ▲' : 'Buka Panduan ▼'}</span>
              </button>
            </div>
            {expandedSop.sop1 && (
              <div style={{ marginTop: '0.85rem', paddingTop: '0.85rem', borderTop: '1px solid var(--mint-border)', animation: 'mintFadeInUp 0.25s ease both' }}>
                <p style={{ fontSize: '0.825rem', color: '#475569', lineHeight: 1.55, margin: 0 }}>
                  Wajib meminta persetujuan lisan/tertulis warga sesuai <strong>UU No. 27/2022 tentang Perlindungan Data Pribadi</strong>. Jangan pernah memotret KTP fisik secara sembarangan di luar aplikasi resmi DaraBaru. Seluruh data dienkripsi dengan standar hash SHA-256 tingkat perbankan.
                </p>
                <div style={{ marginTop: '0.65rem', display: 'flex', gap: '0.5rem' }}>
                  <button
                    type="button"
                    className="mint-btn-primary"
                    onClick={() =>
                      showToast('Templat formulir persetujuan UU PDP disalin ke clipboard kader.', 'success', 'Form Persetujuan Warga')
                    }
                    style={{ fontSize: '0.725rem', padding: '0.3rem 0.7rem' }}
                  >
                    Form Persetujuan Warga ➔
                  </button>
                </div>
              </div>
            )}
          </div>

          {/* SOP 2 */}
          <div style={{ background: '#F8FAF9', border: '1px solid var(--mint-border)', borderRadius: '14px', padding: '1rem 1.25rem' }}>
            <div
              style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', cursor: 'pointer' }}
              onClick={() => toggleSop('sop2')}
            >
              <h4 style={{ margin: 0, color: '#0A5C36', display: 'flex', alignItems: 'center', gap: '0.5rem', fontSize: '0.95rem' }}>
                <ShieldCheck size={17} /> SOP 2: Penyaluran Paket Sembako Warung Mitra
              </h4>
              <button type="button" className="mint-btn-secondary" style={{ fontSize: '0.75rem', padding: '0.25rem 0.65rem' }}>
                <span>{expandedSop.sop2 ? 'Tutup Rincian ▲' : 'Buka Panduan ▼'}</span>
              </button>
            </div>
            {expandedSop.sop2 && (
              <div style={{ marginTop: '0.85rem', paddingTop: '0.85rem', borderTop: '1px solid var(--mint-border)', animation: 'mintFadeInUp 0.25s ease both' }}>
                <p style={{ fontSize: '0.825rem', color: '#475569', lineHeight: 1.55, margin: 0 }}>
                  Penyaluran beras dan sembako melalui Warung Mitra adalah program pemberdayaan ekonomi mikro dan bantuan sosial kemasyarakatan resmi. <strong>Dilarang keras menempelkan atribut kampanye</strong> di dalam kemasan beras sebelum masa kampanye KPU dibuka untuk menghindari pasal sengketa Gakkumdu.
                </p>
                <div style={{ marginTop: '0.65rem', display: 'flex', gap: '0.5rem' }}>
                  <button
                    type="button"
                    className="mint-btn-primary"
                    onClick={() =>
                      showToast('Alur validasi QR Warung Mitra aktif: Scan QR -> Verifikasi KK -> Setelmen H+1.', 'info', 'Validasi Kupon QR')
                    }
                    style={{ fontSize: '0.725rem', padding: '0.3rem 0.7rem' }}
                  >
                    Alur Validasi Kupon QR ➔
                  </button>
                </div>
              </div>
            )}
          </div>

          {/* SOP 3 */}
          <div style={{ background: '#F8FAF9', border: '1px solid var(--mint-border)', borderRadius: '14px', padding: '1rem 1.25rem' }}>
            <div
              style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', cursor: 'pointer' }}
              onClick={() => toggleSop('sop3')}
            >
              <h4 style={{ margin: 0, color: '#0A5C36', display: 'flex', alignItems: 'center', gap: '0.5rem', fontSize: '0.95rem' }}>
                <Phone size={17} /> Hotline Darurat Advokasi Hukum Tim Komisi III
              </h4>
              <button type="button" className="mint-btn-secondary" style={{ fontSize: '0.75rem', padding: '0.25rem 0.65rem' }}>
                <span>{expandedSop.sop3 ? 'Tutup Rincian ▲' : 'Buka Panduan ▼'}</span>
              </button>
            </div>
            {expandedSop.sop3 && (
              <div style={{ marginTop: '0.85rem', paddingTop: '0.85rem', borderTop: '1px solid var(--mint-border)', animation: 'mintFadeInUp 0.25s ease both' }}>
                <p style={{ fontSize: '0.825rem', color: '#475569', lineHeight: 1.55, margin: 0 }}>
                  Jika kader/korlap mengalami intimidasi di lapangan dari oknum aparat atau tim lawan, segera hubungi Desk Advokasi Hukum Moh. Rano Alfath di nomor darurat siaga 24 jam: <strong>0811-9988-5544</strong>. Pendampingan advokat resmi disediakan gratis.
                </p>
                <div style={{ marginTop: '0.65rem', display: 'flex', gap: '0.5rem' }}>
                  <button
                    type="button"
                    className="mint-btn-primary"
                    onClick={() =>
                      showToast(
                        'Tiket pendampingan siaga diteruskan ke Desk Bantuan Hukum Komisi III (0811-9988-5544).',
                        'warning',
                        'Hotline Hukum Siaga 24 Jam'
                      )
                    }
                    style={{ fontSize: '0.725rem', padding: '0.3rem 0.7rem' }}
                  >
                    Hubungi Desk Hukum Sekarang ➔
                  </button>
                </div>
              </div>
            )}
          </div>
        </div>
      </div>
    </div>
  );
};
