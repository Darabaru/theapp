import React, { useEffect, useState } from 'react';
import {
  FileText,
  Phone,
  ShieldCheck,
  Download,
  CheckCircle2,
  Scale,
  Copy,
  ClipboardCheck,
} from 'lucide-react';
import { useGreenToast } from './GreenToastContext';
import { greenService } from './greenService';

interface ChecklistItem {
  id: string;
  label: string;
  sub: string;
}

interface AdvocateCard {
  id: string;
  name: string;
  barId: string;
  territory: string;
  phone: string;
  specialty: string;
}

const COMPLIANCE_CHECKLIST: ChecklistItem[] = [
  {
    id: 'chk-1',
    label: 'Persetujuan Warga UU PDP (No. 27/2022)',
    sub: 'Kader telah meminta persetujuan lisan/tertulis sebelum mencatat NIK & nomor WhatsApp.',
  },
  {
    id: 'chk-2',
    label: 'Kemasan Sembako Bebas Atribut Kampanye Dini',
    sub: 'Paket Warung Mitra memakai label baksos sosial resmi sesuai koridor Bawaslu/Gakkumdu.',
  },
  {
    id: 'chk-3',
    label: 'Validasi QR Token Penebusan Beras',
    sub: 'Penukaran paket sembako diverifikasi melalui scan QR dinamis tanpa pencatatan manual ganda.',
  },
  {
    id: 'chk-4',
    label: 'Briefing Kode Etik Anti-Provokasi Relawan',
    sub: 'Korlap memverifikasi skrip komunikasi santun dan netral saat berinteraksi dengan majelis taklim.',
  },
  {
    id: 'chk-5',
    label: 'Jalur Pelaporan Insiden & Foto Bukti SHA-256',
    sub: 'Relawan menyimpan nomor siaga Tim Advokasi Hukum Komisi III DPR RI untuk eskalasi cepat.',
  },
];

const DEFAULT_ADVOCATES: AdvocateCard[] = [
  {
    id: 'ADV-1',
    name: 'Reza Pratama, S.H., M.H.',
    barId: 'PERADI Kab. Tangerang',
    territory: 'Kabupaten Tangerang (Pasar Kemis, Cikupa, Balaraja)',
    phone: '0811-9988-5544',
    specialty: 'Pidana Pemilu & Advokasi Buruh',
  },
  {
    id: 'ADV-2',
    name: 'Hendra Wijaya, S.H.',
    barId: 'PERADI Kota Tangerang',
    territory: 'Kota Tangerang (Cipondoh, Pinang, Karang Tengah)',
    phone: '0812-8844-1122',
    specialty: 'Sengketa APK & Panwaslu',
  },
  {
    id: 'ADV-3',
    name: 'Siti Rahmawati, S.H., M.Kn.',
    barId: 'PERADI Tangerang Selatan',
    territory: 'Kota Tangerang Selatan (Pondok Aren, Ciputat, Pamulang)',
    phone: '0813-7755-9900',
    specialty: 'Advokasi Warga Gratis Komisi III',
  },
];

const STORAGE_CHECKLIST_KEY = 'green_os_sop_compliance_checks_v1';

export const SopHelpView: React.FC = () => {
  const { showToast } = useGreenToast();
  const [expandedSop, setExpandedSop] = useState<Record<string, boolean>>({
    sop1: false,
    sop2: false,
    sop3: false,
  });

  const [checkedIds, setCheckedIds] = useState<Record<string, boolean>>(() => {
    try {
      const saved = localStorage.getItem(STORAGE_CHECKLIST_KEY);
      return saved ? JSON.parse(saved) : { 'chk-1': true, 'chk-2': true, 'chk-3': true };
    } catch {
      return { 'chk-1': true, 'chk-2': true, 'chk-3': true };
    }
  });

  const [advocates, setAdvocates] = useState<AdvocateCard[]>(DEFAULT_ADVOCATES);

  useEffect(() => {
    try {
      localStorage.setItem(STORAGE_CHECKLIST_KEY, JSON.stringify(checkedIds));
    } catch {}
  }, [checkedIds]);

  useEffect(() => {
    let active = true;
    const hydrate = async () => {
      const rows = await greenService.fetchLegalAdvocates();
      if (!active || !rows || rows.length === 0) return;
      const mapped: AdvocateCard[] = rows.map((r, i) => ({
        id: r.advocate_id,
        name: r.full_name,
        barId: r.bar_association,
        territory: r.assigned_territory,
        phone: DEFAULT_ADVOCATES[i]?.phone || '0811-9988-5544',
        specialty: r.specialization.replace(/_/g, ' ').toLowerCase(),
      }));
      setAdvocates(mapped);
    };
    void hydrate();
    return () => {
      active = false;
    };
  }, []);

  const toggleSop = (key: string) => {
    setExpandedSop((prev) => ({ ...prev, [key]: !prev[key] }));
  };

  const toggleChecklist = (id: string) => {
    setCheckedIds((prev) => ({ ...prev, [id]: !prev[id] }));
  };

  const handleCopyText = async (text: string, title: string, msg: string) => {
    try {
      if (navigator.clipboard) {
        await navigator.clipboard.writeText(text);
      }
      showToast(msg, 'success', title);
    } catch {
      showToast(msg, 'info', title);
    }
  };

  const completedCount = COMPLIANCE_CHECKLIST.filter((c) => checkedIds[c.id]).length;
  const pct = Math.round((completedCount / COMPLIANCE_CHECKLIST.length) * 100);
  const ringR = 30;
  const ringC = 2 * Math.PI * ringR;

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
            className="mint-btn-secondary no-print"
            onClick={() => window.print()}
          >
            <Download size={14} />
            <span>Unduh / Cetak Panduan PDF</span>
          </button>
        </div>

        <div style={{ display: 'flex', flexDirection: 'column', gap: '0.85rem' }}>
          {/* SOP 1 */}
          <div style={{ background: '#F8FAF9', border: '1px solid var(--mint-border)', borderRadius: '14px', padding: '1rem 1.25rem' }}>
            <div
              style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', cursor: 'pointer', gap: '0.5rem', flexWrap: 'wrap' }}
              onClick={() => toggleSop('sop1')}
            >
              <h4 style={{ margin: 0, color: '#0A5C36', display: 'flex', alignItems: 'center', gap: '0.5rem', fontSize: '0.95rem' }}>
                <FileText size={17} /> SOP 1: Pendaftaran NIK KK Warga &amp; Kepatuhan UU PDP
              </h4>
              <button type="button" className="mint-btn-secondary no-print" style={{ fontSize: '0.75rem', padding: '0.25rem 0.65rem' }}>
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
                    className="mint-btn-primary no-print"
                    onClick={() =>
                      void handleCopyText(
                        'Saya menyetujui pencatatan data keluarga secara terenkripsi oleh Relawan DaraBaru untuk program subsidi Warung Mitra sesuai UU PDP No. 27/2022.',
                        'Form Persetujuan Warga',
                        'Templat formulir persetujuan UU PDP disalin ke clipboard kader.'
                      )
                    }
                    style={{ fontSize: '0.725rem', padding: '0.35rem 0.75rem' }}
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
              style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', cursor: 'pointer', gap: '0.5rem', flexWrap: 'wrap' }}
              onClick={() => toggleSop('sop2')}
            >
              <h4 style={{ margin: 0, color: '#0A5C36', display: 'flex', alignItems: 'center', gap: '0.5rem', fontSize: '0.95rem' }}>
                <ShieldCheck size={17} /> SOP 2: Penyaluran Paket Sembako Warung Mitra
              </h4>
              <button type="button" className="mint-btn-secondary no-print" style={{ fontSize: '0.75rem', padding: '0.25rem 0.65rem' }}>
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
                    className="mint-btn-primary no-print"
                    onClick={() =>
                      showToast(
                        'Alur validasi QR Warung Mitra aktif: Scan QR -> Verifikasi KK -> Setelmen H+1.',
                        'info',
                        'Validasi Kupon QR'
                      )
                    }
                    style={{ fontSize: '0.725rem', padding: '0.35rem 0.75rem' }}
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
              style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', cursor: 'pointer', gap: '0.5rem', flexWrap: 'wrap' }}
              onClick={() => toggleSop('sop3')}
            >
              <h4 style={{ margin: 0, color: '#0A5C36', display: 'flex', alignItems: 'center', gap: '0.5rem', fontSize: '0.95rem' }}>
                <Phone size={17} /> Hotline Darurat Advokasi Hukum Tim Komisi III
              </h4>
              <button type="button" className="mint-btn-secondary no-print" style={{ fontSize: '0.75rem', padding: '0.25rem 0.65rem' }}>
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
                    className="mint-btn-primary no-print"
                    onClick={() =>
                      void handleCopyText(
                        '0811-9988-5544',
                        'Hotline Hukum Siaga 24 Jam',
                        'Nomor Hotline Desk Hukum Komisi III (0811-9988-5544) berhasil disalin.'
                      )
                    }
                    style={{ fontSize: '0.725rem', padding: '0.35rem 0.75rem' }}
                  >
                    Salin Kontak Darurat ➔
                  </button>
                </div>
              </div>
            )}
          </div>
        </div>
      </div>

      {/* Bottom 2-Column Interactive Compliance Checklist + Advocate Directory */}
      <div className="analytics-charts-grid">
        {/* Left: Checklist Kepatuhan Lapangan Interaktif */}
        <div className="sim-table-card" style={{ padding: '1.35rem' }}>
          <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', gap: '0.75rem' }}>
            <div>
              <div style={{ display: 'flex', alignItems: 'center', gap: '0.45rem' }}>
                <ClipboardCheck size={17} color="#0A5C36" />
                <h3 className="sim-table-title" style={{ margin: 0 }}>
                  Checklist Kepatuhan Lapangan
                </h3>
              </div>
              <p className="sim-table-sub" style={{ margin: '0.2rem 0 0' }}>
                Verifikasi kesiapan posko kelurahan sebelum terjun ke lapangan.
              </p>
            </div>

            <div style={{ position: 'relative', width: '74px', height: '74px', flexShrink: 0 }}>
              <svg viewBox="0 0 74 74" width="74" height="74">
                <circle cx="37" cy="37" r={ringR} fill="none" stroke="#E2E8F0" strokeWidth="7" />
                <circle
                  cx="37"
                  cy="37"
                  r={ringR}
                  fill="none"
                  stroke="#0A5C36"
                  strokeWidth="7"
                  strokeDasharray={ringC}
                  strokeDashoffset={ringC * (1 - pct / 100)}
                  strokeLinecap="round"
                  transform="rotate(-90 37 37)"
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
                  color: '#0A5C36',
                }}
              >
                {completedCount}/{COMPLIANCE_CHECKLIST.length}
              </div>
            </div>
          </div>

          <div style={{ display: 'flex', flexDirection: 'column', gap: '0.55rem' }}>
            {COMPLIANCE_CHECKLIST.map((item) => {
              const checked = !!checkedIds[item.id];
              return (
                <button
                  key={item.id}
                  type="button"
                  onClick={() => toggleChecklist(item.id)}
                  style={{
                    width: '100%',
                    textAlign: 'left',
                    display: 'flex',
                    alignItems: 'flex-start',
                    gap: '0.7rem',
                    padding: '0.7rem 0.85rem',
                    borderRadius: '12px',
                    background: checked ? '#ECFDF5' : '#F8FAF9',
                    border: checked ? '1px solid rgba(10, 92, 54, 0.28)' : '1px solid var(--mint-border)',
                    cursor: 'pointer',
                  }}
                >
                  <CheckCircle2
                    size={18}
                    color={checked ? '#0A5C36' : '#94A3B8'}
                    style={{ flexShrink: 0, marginTop: '2px' }}
                  />
                  <div>
                    <div style={{ fontSize: '0.82rem', fontWeight: 700, color: '#0F172A' }}>{item.label}</div>
                    <div style={{ fontSize: '0.74rem', color: '#64748B', marginTop: '2px', lineHeight: 1.4 }}>
                      {item.sub}
                    </div>
                  </div>
                </button>
              );
            })}
          </div>
        </div>

        {/* Right: Direktori Advokasi Hukum Komisi III */}
        <div className="sim-table-card" style={{ padding: '1.35rem' }}>
          <div>
            <div style={{ display: 'flex', alignItems: 'center', gap: '0.45rem' }}>
              <Scale size={17} color="#0A5C36" />
              <h3 className="sim-table-title" style={{ margin: 0 }}>
                Direktori Advokasi Hukum Komisi III
              </h3>
            </div>
            <p className="sim-table-sub" style={{ margin: '0.2rem 0 0' }}>
              Tim advokat siaga Dapil Banten III untuk pendampingan Gakkumdu &amp; warga.
            </p>
          </div>

          <div style={{ display: 'flex', flexDirection: 'column', gap: '0.75rem' }}>
            {advocates.map((adv) => (
              <div
                key={adv.id}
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
                <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', gap: '0.5rem', flexWrap: 'wrap' }}>
                  <span style={{ fontSize: '0.85rem', fontWeight: 700, color: '#0F172A' }}>{adv.name}</span>
                  <span
                    className="status-pill seat-one"
                    style={{ textTransform: 'none', fontSize: '0.675rem' }}
                  >
                    Siaga 24 Jam
                  </span>
                </div>
                <div style={{ fontSize: '0.74rem', color: '#0A5C36', fontWeight: 600 }}>{adv.barId}</div>
                <div style={{ fontSize: '0.74rem', color: '#64748B' }}>{adv.territory}</div>
                <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginTop: '0.25rem', paddingTop: '0.45rem', borderTop: '1px dashed #E2E8F0' }}>
                  <span className="num-mono bold" style={{ fontSize: '0.8rem', color: '#0F172A' }}>
                    {adv.phone}
                  </span>
                  <button
                    type="button"
                    className="mint-btn-secondary no-print"
                    style={{ fontSize: '0.72rem', padding: '0.25rem 0.6rem' }}
                    onClick={() =>
                      void handleCopyText(
                        `${adv.name} (${adv.phone})`,
                        'Kontak Advokat Disalin',
                        `Nomor ${adv.name} (${adv.phone}) disalin ke clipboard.`
                      )
                    }
                  >
                    <Copy size={12} />
                    <span>Salin Kontak</span>
                  </button>
                </div>
              </div>
            ))}
          </div>
        </div>
      </div>
    </div>
  );
};
