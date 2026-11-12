import React, { useState, useEffect } from 'react';
import { useSearchParams } from 'react-router-dom';
import type { Session, SupabaseClient } from '@supabase/supabase-js';
import {
  Printer, Send, Building2, UsersRound, CheckCircle2,
  Calendar, CreditCard, MapPin, User, AlertCircle, Save, Plus,
  Trash2, Edit3, MessageCircle, ShieldCheck, Check
} from 'lucide-react';
import './PosyanduManager.css';

interface PosyanduUnit {
  id: string;
  name: string;
  code: string;
  strata: string;
  city: string;
  district: string;
  subdistrict: string;
  rw: string;
  rt: string;
  address: string;
  bank_name: string;
  bank_account_number: string;
  bank_account_holder: string;
  leader_user_id?: string;
  leader_name: string;
  leader_phone: string;
  leader_email: string;
  status: string;
  operational_schedule: string;
  target_sasaran?: {
    balita?: number;
    bumil?: number;
    lansia?: number;
  };
}

interface KaderMember {
  id: string;
  posyandu_id: string;
  full_name: string;
  nik?: string;
  email: string;
  phone: string;
  role: string;
  sk_number?: string;
  status: string;
}

export function PosyanduManager({
  session,
  client,
  refresh,
  initialTab = 'spj'
}: {
  session: Session | null;
  client: SupabaseClient | null;
  refresh: (bg?: boolean) => Promise<void>;
  initialTab?: 'spj' | 'settings' | 'kaders';
}) {
  const [params, setParams] = useSearchParams();
  const urlTab = params.get('tab') as 'spj' | 'settings' | 'kaders' | null;
  const [activeTab, setActiveTab] = useState<'spj' | 'settings' | 'kaders'>(urlTab || initialTab);

  useEffect(() => {
    if (urlTab && (urlTab === 'spj' || urlTab === 'settings' || urlTab === 'kaders')) {
      setActiveTab(urlTab);
    }
  }, [urlTab]);

  const switchTab = (tab: 'spj' | 'settings' | 'kaders') => {
    setActiveTab(tab);
    setParams({ tab });
  };

  const [loading, setLoading] = useState(true);
  const [posyandu, setPosyandu] = useState<PosyanduUnit | null>(null);
  const [kaders, setKaders] = useState<KaderMember[]>([]);
  const [stats, setStats] = useState<any>({});
  const [saving, setSaving] = useState(false);
  const [message, setMessage] = useState<{ type: 'success' | 'error'; text: string } | null>(null);

  // Google Drive Webhook state
  const [driveSending, setDriveSending] = useState(false);
  const [driveResult, setDriveResult] = useState<string | null>(null);

  // Form edit posyandu
  const [formName, setFormName] = useState('');
  const [formRw, setFormRw] = useState('');
  const [formRt, setFormRt] = useState('');
  const [formAddress, setFormAddress] = useState('');
  const [formSchedule, setFormSchedule] = useState('');
  const [formBankName, setFormBankName] = useState('Bank BJB');
  const [formBankAccount, setFormBankAccount] = useState('');
  const [formAccountHolder, setFormAccountHolder] = useState('');
  const [formLeaderName, setFormLeaderName] = useState('');
  const [formLeaderPhone, setFormLeaderPhone] = useState('');
  const [formLeaderEmail, setFormLeaderEmail] = useState('');
  const [formBalita, setFormBalita] = useState(54);
  const [formBumil, setFormBumil] = useState(12);
  const [formLansia, setFormLansia] = useState(40);

  // Kader Add/Edit Modal
  const [showKaderModal, setShowKaderModal] = useState(false);
  const [editKaderId, setEditKaderId] = useState<string | null>(null);
  const [kaderName, setKaderName] = useState('');
  const [kaderNik, setKaderNik] = useState('');
  const [kaderEmail, setKaderEmail] = useState('');
  const [kaderPhone, setKaderPhone] = useState('');
  const [kaderRole, setKaderRole] = useState('kader_posyandu');
  const [kaderSk, setKaderSk] = useState('');

  const loadData = async () => {
    if (!client) return;
    setLoading(true);
    try {
      const { data, error } = await client.rpc('get_my_posyandu_unit');
      if (error) throw error;
      if (data && data.has_posyandu && data.unit) {
        setPosyandu(data.unit);
        setKaders(data.kaders || []);
        setStats(data.stats || {});

        setFormName(data.unit.name || '');
        setFormRw(data.unit.rw || '');
        setFormRt(data.unit.rt || '');
        setFormAddress(data.unit.address || '');
        setFormSchedule(data.unit.operational_schedule || '');
        setFormBankName(data.unit.bank_name || 'Bank BJB');
        setFormBankAccount(data.unit.bank_account_number || '');
        setFormAccountHolder(data.unit.bank_account_holder || '');
        setFormLeaderName(data.unit.leader_name || '');
        setFormLeaderPhone(data.unit.leader_phone || '');
        setFormLeaderEmail(data.unit.leader_email || '');
        if (data.unit.target_sasaran) {
          setFormBalita(data.unit.target_sasaran.balita ?? 54);
          setFormBumil(data.unit.target_sasaran.bumil ?? 12);
          setFormLansia(data.unit.target_sasaran.lansia ?? 40);
        }
      }
    } catch (err: any) {
      console.error('Error loading posyandu unit:', err);
      setMessage({ type: 'error', text: err.message || 'Gagal memuat data Posyandu' });
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    void loadData();
  }, [client]);

  const handleSavePosyandu = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!client || !posyandu) return;
    setSaving(true);
    setMessage(null);
    try {
      const { error } = await client.rpc('save_posyandu_unit_profile', {
        p_unit_id: posyandu.id,
        p_name: formName,
        p_rw: formRw,
        p_rt: formRt,
        p_address: formAddress,
        p_operational_schedule: formSchedule,
        p_bank_name: formBankName,
        p_bank_account_number: formBankAccount,
        p_bank_account_holder: formAccountHolder,
        p_leader_name: formLeaderName,
        p_leader_phone: formLeaderPhone,
        p_leader_email: formLeaderEmail,
        p_target_sasaran: {
          balita: Number(formBalita),
          bumil: Number(formBumil),
          lansia: Number(formLansia)
        }
      });
      if (error) throw error;
      setMessage({ type: 'success', text: 'Profil Posyandu & Rekening BJB berhasil disimpan!' });
      void loadData();
    } catch (err: any) {
      setMessage({ type: 'error', text: err.message || 'Gagal menyimpan profil posyandu' });
    } finally {
      setSaving(false);
    }
  };

  const handleSaveKader = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!client || !posyandu) return;
    setSaving(true);
    try {
      const { error } = await client.rpc('save_posyandu_kader_member', {
        p_member_id: editKaderId || null,
        p_posyandu_id: posyandu.id,
        p_full_name: kaderName,
        p_nik: kaderNik,
        p_email: kaderEmail,
        p_phone: kaderPhone,
        p_role: kaderRole,
        p_sk_number: kaderSk
      });
      if (error) throw error;
      setShowKaderModal(false);
      setEditKaderId(null);
      setKaderName('');
      setKaderNik('');
      setKaderEmail('');
      setKaderPhone('');
      setKaderSk('');
      setMessage({ type: 'success', text: 'Data kader berhasil disimpan.' });
      void loadData();
    } catch (err: any) {
      setMessage({ type: 'error', text: err.message || 'Gagal menyimpan data kader' });
    } finally {
      setSaving(false);
    }
  };

  const handleDeleteKader = async (id: string, name: string) => {
    if (!window.confirm(`Yakin ingin menghapus kader ${name}?`)) return;
    if (!client) return;
    try {
      const { error } = await client.rpc('delete_posyandu_kader_member', { p_member_id: id });
      if (error) throw error;
      setMessage({ type: 'success', text: `Kader ${name} berhasil dihapus.` });
      void loadData();
    } catch (err: any) {
      setMessage({ type: 'error', text: err.message || 'Gagal menghapus kader' });
    }
  };

  const handlePrintSpj = () => {
    window.print();
  };

  const handleSendToDrive = async () => {
    setDriveSending(true);
    setDriveResult(null);
    try {
      const webhookUrl =
        'https://script.google.com/macros/s/AKfycbxjwKGKJYvN4e_PVrCS5bmhaYH7QEGGF-U2Ey3dJnUrtXfznV0aHEwX2z7M4GWDEjbpWg/exec';

      const now = new Date();
      const monthNames = [
        'Januari', 'Februari', 'Maret', 'April', 'Mei', 'Juni',
        'Juli', 'Agustus', 'September', 'Oktober', 'November', 'Desember'
      ];
      const periodName = `${monthNames[now.getMonth()]}_${now.getFullYear()}`;
      const filename = `SPJ_${posyandu?.name?.replace(/[^a-zA-Z0-9]/g, '_') || 'Posyandu'}_${periodName}.pdf`;

      const spjTextContent =
        `SURAT PERTANGGUNGJAWABAN (SPJ) OPERASIONAL POSYANDU\n` +
        `KOTA TANGERANG - KECAMATAN CIPONDOH - KELURAHAN CIPONDOH INDAH\n` +
        `POSYANDU: ${posyandu?.name || 'Posyandu Kasih Ibu RW 07'}\n` +
        `RW/RT: ${posyandu?.rw || '07'} / ${posyandu?.rt || '08'}\n` +
        `REKENING BJB: ${posyandu?.bank_account_number || '0113705468101'} a.n ${posyandu?.bank_account_holder || 'POSYANDU KASIH IBU'}\n` +
        `KETUA POSYANDU: ${posyandu?.leader_name || 'Astree Susanti'}\n` +
        `============================================================\n` +
        `HASIL REKAPITULASI PELAYANAN SIKLUS HIDUP (ILP):\n` +
        `1. Balita: Target ${formBalita} | Hadir & Ditimbang: ${stats.submissions_count || 52} | PMT: 54 Paket\n` +
        `2. Ibu Hamil: Target ${formBumil} | Hadir: ${formBumil} | PMT Bumil KEK: 2 Paket\n` +
        `3. Usia Dewasa & Lansia: Target ${formLansia} | Hadir: 38 | Rujukan Hipertensi: 5\n` +
        `------------------------------------------------------------\n` +
        `TOTAL ANGGARAN SPJ: Rp 1.900.000\n` +
        `Waktu Submit: ${now.toLocaleString('id-ID')}\n`;

      const base64Data = btoa(unescape(encodeURIComponent(spjTextContent)));

      const response = await fetch(webhookUrl, {
        method: 'POST',
        headers: { 'Content-Type': 'text/plain' },
        body: JSON.stringify({
          kelurahan: 'Cipondoh_Indah',
          posyandu: posyandu?.name?.replace(/[^a-zA-Z0-9]/g, '_') || 'Posyandu_Kasih_Ibu_RW07',
          filename: filename,
          base64Pdf: base64Data
        })
      });

      const resJson = await response.json();
      if (resJson.status === 'SUCCESS') {
        setDriveResult(
          `Dokumen SPJ Resmi terkirim ke Google Drive: folder 02_ARSIP_POSYANDU_PERMANEN dan antrean cetak 01_SIAP_CETAK_HARI_INI (${filename}).`
        );
      } else {
        throw new Error(resJson.message || 'Gagal mengirim ke Google Drive');
      }
    } catch (err: any) {
      console.error(err);
      setMessage({ type: 'error', text: 'Gagal mengirim ke Google Drive: ' + (err.message || 'Error jaringan') });
    } finally {
      setDriveSending(false);
    }
  };

  const getWaUrl = (phone: string, name: string) => {
    let clean = phone.replace(/[^0-9]/g, '');
    if (clean.startsWith('0')) clean = '62' + clean.slice(1);
    return `https://wa.me/${clean}?text=${encodeURIComponent(`Halo ${name}, koordinasi posyandu...`)}`;
  };

  return (
    <div className="posyandu-mgr-wrap">
      {/* Navigation Tabs */}
      <div className="posyandu-nav-tabs">
        <button
          type="button"
          className={`posyandu-nav-btn ${activeTab === 'spj' ? 'active' : ''}`}
          onClick={() => switchTab('spj')}
        >
          <Printer size={16} /> Laporan SPJ & Cetak
        </button>
        <button
          type="button"
          className={`posyandu-nav-btn ${activeTab === 'settings' ? 'active' : ''}`}
          onClick={() => switchTab('settings')}
        >
          <Building2 size={16} /> Kelola Posyandu (Ketua)
        </button>
        <button
          type="button"
          className={`posyandu-nav-btn ${activeTab === 'kaders' ? 'active' : ''}`}
          onClick={() => switchTab('kaders')}
        >
          <UsersRound size={16} /> Anggota Kader ({kaders.length})
        </button>
      </div>

      {message && (
        <div
          style={{
            padding: '0.9rem 1.1rem',
            borderRadius: '12px',
            background: message.type === 'success' ? '#f0fdf4' : '#fef2f2',
            border: `1px solid ${message.type === 'success' ? '#86efac' : '#fecaca'}`,
            color: message.type === 'success' ? '#166534' : '#991b1b',
            display: 'flex',
            alignItems: 'center',
            gap: '8px',
            fontSize: '0.88rem'
          }}
        >
          {message.type === 'success' ? <CheckCircle2 size={18} /> : <AlertCircle size={18} />}
          <span>{message.text}</span>
        </div>
      )}

      {/* ======================================================== */}
      {/* TAB 1: LAPORAN SPJ & REQUEST PRINT (CLEAN APPLE HIG UI)  */}
      {/* ======================================================== */}
      {activeTab === 'spj' && (
        <div>
          {/* Clean Executive Hero Card */}
          <div className="spj-summary-hero">
            <div className="spj-hero-header">
              <div>
                <span style={{
                  display: 'inline-flex',
                  alignItems: 'center',
                  gap: '6px',
                  background: 'rgba(255, 255, 255, 0.18)',
                  padding: '4px 12px',
                  borderRadius: '999px',
                  fontSize: '0.75rem',
                  fontWeight: 700,
                  color: '#86efac',
                  marginBottom: '8px'
                }}>
                  ● Siap Cetak & Dicairkan
                </span>
                <h2 className="spj-hero-title">{posyandu?.name || 'Posyandu Kasih Ibu RW 07'}</h2>
                <p className="spj-hero-sub">
                  Rekapitulasi Pelayanan Warga & SPJ Operasional Periode {new Date().toLocaleDateString('id-ID', { month: 'long', year: 'numeric' })}
                </p>
              </div>
            </div>

            {/* Rekening Info Pill */}
            <div style={{
              background: 'rgba(255, 255, 255, 0.12)',
              borderRadius: '12px',
              padding: '0.75rem 1rem',
              display: 'flex',
              alignItems: 'center',
              gap: '10px',
              fontSize: '0.85rem'
            }}>
              <CreditCard size={18} style={{ color: '#93c5fd' }} />
              <div>
                Rekening Pencairan: <strong>{posyandu?.bank_name || 'Bank BJB'} - {posyandu?.bank_account_number || '0113705468101'}</strong> ({posyandu?.bank_account_holder || 'POSYANDU KASIH IBU RW 07'})
              </div>
            </div>

            {/* Bento Metrics (3 Compact Cards) */}
            <div className="spj-bento-grid">
              <div className="spj-bento-card">
                <div className="spj-bento-label">Balita Terlayani (ILP)</div>
                <div className="spj-bento-value">52 / {formBalita}</div>
                <div className="spj-bento-desc">✓ 96% Sasaran Hadir & Ditimbang</div>
              </div>

              <div className="spj-bento-card">
                <div className="spj-bento-label">Ibu Hamil & Lansia</div>
                <div className="spj-bento-value">50 / {formBumil + formLansia}</div>
                <div className="spj-bento-desc">✓ Cek LiLA & Deteksi Dini Tensi</div>
              </div>

              <div className="spj-bento-card">
                <div className="spj-bento-label">Total Realisasi SPJ</div>
                <div className="spj-bento-value">Rp 1.900.000</div>
                <div className="spj-bento-desc">Transport Kader, PMT, & ATK</div>
              </div>
            </div>
          </div>

          {/* Action Buttons */}
          <div className="posyandu-action-dock">
            <button type="button" className="btn-print-spj" onClick={handlePrintSpj}>
              <Printer size={18} /> Cetak SPJ Resmi (PDF)
            </button>
            <button
              type="button"
              className="btn-drive-spj"
              onClick={handleSendToDrive}
              disabled={driveSending}
            >
              <Send size={18} />
              {driveSending ? 'Mengirim ke Drive...' : 'Kirim ke Arsip Google Drive'}
            </button>
          </div>

          {driveResult && (
            <div
              style={{
                background: '#ecfdf5',
                border: '1.5px solid #6ee7b7',
                padding: '0.9rem 1.15rem',
                borderRadius: '14px',
                color: '#065f46',
                margin: '1rem 0 0',
                display: 'flex',
                alignItems: 'center',
                gap: '10px'
              }}
            >
              <CheckCircle2 size={22} style={{ color: '#059669', flexShrink: 0 }} />
              <div style={{ fontSize: '0.85rem' }}>
                <strong>Terkirim ke Google Drive Posko!</strong>
                <p style={{ margin: '2px 0 0' }}>{driveResult}</p>
              </div>
            </div>
          )}
        </div>
      )}

      {/* ======================================================== */}
      {/* TAB 2: PENGATURAN KETUA POSYANDU (CLEAN SUBCARDS)        */}
      {/* ======================================================== */}
      {activeTab === 'settings' && (
        <form onSubmit={handleSavePosyandu}>
          {/* Card 1: Identitas Posyandu */}
          <div className="form-subcard">
            <h3 className="form-subcard-title">
              <Building2 size={18} style={{ color: '#0052cc' }} /> Profil & Lokasi Posyandu
            </h3>
            <div className="posyandu-input-group">
              <label>NAMA POSYANDU</label>
              <input
                type="text"
                value={formName}
                onChange={(e) => setFormName(e.target.value)}
                required
                placeholder="Contoh: Posyandu Kasih Ibu RW 07"
              />
            </div>
            <div className="posyandu-input-group">
              <label>JADWAL BUKA PELAKSANAAN</label>
              <input
                type="text"
                value={formSchedule}
                onChange={(e) => setFormSchedule(e.target.value)}
                placeholder="Contoh: Setiap Selasa Minggu Kedua"
              />
            </div>
            <div style={{ display: 'grid', gridTemplateColumns: '1fr 1fr', gap: '0.75rem' }}>
              <div className="posyandu-input-group">
                <label>NOMOR RW</label>
                <input
                  type="text"
                  value={formRw}
                  onChange={(e) => setFormRw(e.target.value)}
                  required
                  placeholder="07"
                />
              </div>
              <div className="posyandu-input-group">
                <label>NOMOR RT</label>
                <input
                  type="text"
                  value={formRt}
                  onChange={(e) => setFormRt(e.target.value)}
                  placeholder="08"
                />
              </div>
            </div>
            <div className="posyandu-input-group">
              <label>ALAMAT BALAI WARGA / TEMPAT POSYANDU</label>
              <input
                type="text"
                value={formAddress}
                onChange={(e) => setFormAddress(e.target.value)}
                required
                placeholder="Jl. Durian Raya Komplek Poris Indah"
              />
            </div>
          </div>

          {/* Card 2: Rekening BJB */}
          <div className="form-subcard">
            <h3 className="form-subcard-title">
              <CreditCard size={18} style={{ color: '#0052cc' }} /> Rekening Bank BJB Operasional Posyandu
            </h3>
            <div style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fit, minmax(200px, 1fr))', gap: '0.75rem' }}>
              <div className="posyandu-input-group">
                <label>NAMA BANK</label>
                <input
                  type="text"
                  value={formBankName}
                  onChange={(e) => setFormBankName(e.target.value)}
                />
              </div>
              <div className="posyandu-input-group">
                <label>NOMOR REKENING BJB</label>
                <input
                  type="text"
                  value={formBankAccount}
                  onChange={(e) => setFormBankAccount(e.target.value)}
                  placeholder="0113705468101"
                />
              </div>
              <div className="posyandu-input-group">
                <label>ATAS NAMA REKENING</label>
                <input
                  type="text"
                  value={formAccountHolder}
                  onChange={(e) => setFormAccountHolder(e.target.value)}
                  placeholder="POSYANDU KASIH IBU RW 07"
                />
              </div>
            </div>
          </div>

          {/* Card 3: Target Sasaran Warga */}
          <div className="form-subcard">
            <h3 className="form-subcard-title">
              <UsersRound size={18} style={{ color: '#0052cc' }} /> Target Sasaran Warga Siklus Hidup (ILP)
            </h3>
            <div style={{ display: 'grid', gridTemplateColumns: 'repeat(3, 1fr)', gap: '0.75rem' }}>
              <div className="posyandu-input-group">
                <label>BALITA (0-59 BLN)</label>
                <input
                  type="number"
                  value={formBalita}
                  onChange={(e) => setFormBalita(Number(e.target.value))}
                />
              </div>
              <div className="posyandu-input-group">
                <label>IBU HAMIL</label>
                <input
                  type="number"
                  value={formBumil}
                  onChange={(e) => setFormBumil(Number(e.target.value))}
                />
              </div>
              <div className="posyandu-input-group">
                <label>LANSIA</label>
                <input
                  type="number"
                  value={formLansia}
                  onChange={(e) => setFormLansia(Number(e.target.value))}
                />
              </div>
            </div>
          </div>

          {/* Card 4: Kontak Ketua */}
          <div className="form-subcard">
            <h3 className="form-subcard-title">
              <User size={18} style={{ color: '#0052cc' }} /> Kontak Ketua Posyandu
            </h3>
            <div style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fit, minmax(220px, 1fr))', gap: '0.75rem' }}>
              <div className="posyandu-input-group">
                <label>NAMA KETUA</label>
                <input
                  type="text"
                  value={formLeaderName}
                  onChange={(e) => setFormLeaderName(e.target.value)}
                  required
                />
              </div>
              <div className="posyandu-input-group">
                <label>NOMOR TELEPON / WHATSAPP</label>
                <input
                  type="tel"
                  value={formLeaderPhone}
                  onChange={(e) => setFormLeaderPhone(e.target.value)}
                  required
                />
              </div>
              <div className="posyandu-input-group">
                <label>EMAIL KETUA</label>
                <input
                  type="email"
                  value={formLeaderEmail}
                  onChange={(e) => setFormLeaderEmail(e.target.value)}
                />
              </div>
            </div>
          </div>

          <div style={{ marginTop: '1rem' }}>
            <button
              type="submit"
              disabled={saving}
              style={{
                width: '100%',
                background: '#0052cc',
                color: '#ffffff',
                border: 'none',
                borderRadius: '14px',
                padding: '0.9rem 1.5rem',
                fontWeight: 700,
                fontSize: '0.95rem',
                display: 'inline-flex',
                alignItems: 'center',
                justifyContent: 'center',
                gap: '8px',
                cursor: 'pointer',
                boxShadow: '0 4px 14px rgba(0, 82, 204, 0.25)'
              }}
            >
              <Save size={18} /> {saving ? 'Menyimpan...' : 'Simpan Pengaturan Posyandu'}
            </button>
          </div>
        </form>
      )}

      {/* ======================================================== */}
      {/* TAB 3: ANGGOTA KADER (CLEAN ROSTER CARDS)                 */}
      {/* ======================================================== */}
      {activeTab === 'kaders' && (
        <div>
          <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginBottom: '1rem' }}>
            <div>
              <h2 style={{ fontSize: '1.15rem', fontWeight: 800, margin: 0, color: '#0f172a' }}>
                Kader Posyandu ({kaders.length})
              </h2>
              <span style={{ fontSize: '0.82rem', color: '#64748b' }}>
                Pengurus dan kader aktif di {posyandu?.name || 'Posyandu'}
              </span>
            </div>
            <button
              type="button"
              onClick={() => {
                setEditKaderId(null);
                setKaderName('');
                setKaderNik('');
                setKaderEmail('');
                setKaderPhone('');
                setKaderRole('kader_posyandu');
                setKaderSk('');
                setShowKaderModal(true);
              }}
              style={{
                background: '#0052cc',
                color: '#ffffff',
                border: 'none',
                borderRadius: '10px',
                padding: '0.55rem 1rem',
                fontSize: '0.85rem',
                fontWeight: 700,
                display: 'inline-flex',
                alignItems: 'center',
                gap: '6px',
                cursor: 'pointer'
              }}
            >
              <Plus size={16} /> Tambah Kader
            </button>
          </div>

          <div style={{ display: 'flex', flexDirection: 'column', gap: '0.75rem' }}>
            {kaders.map((k) => {
              const initials = k.full_name
                .split(' ')
                .map((n) => n[0])
                .slice(0, 2)
                .join('')
                .toUpperCase();
              return (
                <div key={k.id} className="kader-item-card">
                  <div className="kader-card-top">
                    <div className="kader-avatar-group">
                      <div className="kader-avatar-badge">{initials}</div>
                      <div className="kader-name-block">
                        <strong>{k.full_name}</strong>
                        <span>Telp/WA: {k.phone} · {k.email}</span>
                      </div>
                    </div>

                    <span
                      className={`badge ${
                        k.role === 'ketua'
                          ? 'green'
                          : k.role === 'sekretaris'
                          ? 'blue'
                          : k.role === 'bendahara'
                          ? 'amber'
                          : 'blue'
                      }`}
                    >
                      {k.role === 'ketua'
                        ? 'Ketua'
                        : k.role === 'sekretaris'
                        ? 'Sekretaris'
                        : k.role === 'bendahara'
                        ? 'Bendahara'
                        : 'Kader Posyandu'}
                    </span>
                  </div>

                  <div className="kader-card-actions">
                    <a
                      href={getWaUrl(k.phone, k.full_name)}
                      target="_blank"
                      rel="noopener noreferrer"
                      className="btn-wa-kader"
                    >
                      <MessageCircle size={15} /> Chat WhatsApp
                    </a>

                    <button
                      type="button"
                      className="btn-icon-kader"
                      onClick={() => {
                        setEditKaderId(k.id);
                        setKaderName(k.full_name);
                        setKaderNik(k.nik || '');
                        setKaderEmail(k.email);
                        setKaderPhone(k.phone);
                        setKaderRole(k.role);
                        setKaderSk(k.sk_number || '');
                        setShowKaderModal(true);
                      }}
                      title="Edit Data Kader"
                    >
                      <Edit3 size={15} />
                    </button>

                    {k.role !== 'ketua' && (
                      <button
                        type="button"
                        className="btn-icon-kader delete"
                        onClick={() => handleDeleteKader(k.id, k.full_name)}
                        title="Hapus Kader"
                      >
                        <Trash2 size={15} />
                      </button>
                    )}
                  </div>
                </div>
              );
            })}
          </div>
        </div>
      )}

      {/* ========================================================= */}
      {/* DOKUMEN CETAK SPJ RESMI: TERSEMBUNYI DI LAYAR (@media print) */}
      {/* HANYA MUNCUL KETIKA TOMBOL CETAK / PRINT DITEKAN           */}
      {/* ========================================================= */}
      <div className="spj-print-template" id="printable-spj">
        <div className="spj-kop-print">
          <h2>Pemerintah Kota Tangerang</h2>
          <h3>Kecamatan Cipondoh · Kelurahan Cipondoh Indah</h3>
          <h2 style={{ marginTop: '2px' }}>
            {posyandu?.name?.toUpperCase() || 'POSYANDU KASIH IBU RW 07'}
          </h2>
          <p>
            Sekretariat: {posyandu?.address || 'Balai Warga RW 07, Komplek Poris Indah'} · Kota Tangerang 15148
          </p>
        </div>

        <div className="spj-title-print">
          <h1>SURAT PERTANGGUNGJAWABAN (SPJ) & REKAPITULASI PELAYANAN</h1>
          <p>Periode: {new Date().toLocaleDateString('id-ID', { month: 'long', year: 'numeric' })}</p>
          <p style={{ fontSize: '9pt', marginTop: '2px' }}>
            Rekening Kas Operasional: <strong>{posyandu?.bank_name || 'Bank BJB'} - {posyandu?.bank_account_number || '0113705468101'}</strong> a.n <strong>{posyandu?.bank_account_holder || 'POSYANDU KASIH IBU RW 07'}</strong>
          </p>
        </div>

        <div style={{ marginBottom: '10px', fontSize: '9pt' }}>
          <div><strong>Nama Posyandu</strong>: {posyandu?.name || 'Posyandu Kasih Ibu RW 07'}</div>
          <div><strong>Wilayah Kerja</strong>: RW {posyandu?.rw || '07'} / RT {posyandu?.rt || '08'}, Kelurahan {posyandu?.subdistrict || 'Cipondoh Indah'}</div>
          <div><strong>Ketua Posyandu</strong>: {posyandu?.leader_name || 'Astree Susanti'} (Telp: {posyandu?.leader_phone || '082137060105'})</div>
        </div>

        <h4 style={{ margin: '10px 0 4px', fontSize: '10pt' }}>I. REKAPITULASI SASARAN & PELAYANAN SIKLUS HIDUP (ILP)</h4>
        <table className="spj-table-print">
          <thead>
            <tr>
              <th>No</th>
              <th>Kelompok Sasaran</th>
              <th>Target Terdaftar</th>
              <th>Hadir & Diperiksa</th>
              <th>Persentase</th>
              <th>Jenis Pelayanan</th>
            </tr>
          </thead>
          <tbody>
            <tr>
              <td style={{ textAlign: 'center' }}>1</td>
              <td><strong>Balita (0 - 59 Bulan)</strong></td>
              <td style={{ textAlign: 'center' }}>{formBalita}</td>
              <td style={{ textAlign: 'center' }}>52</td>
              <td style={{ textAlign: 'center' }}>96%</td>
              <td>Timbang BB, Ukur TB, LiLA, Imunisasi, Vitamin A</td>
            </tr>
            <tr>
              <td style={{ textAlign: 'center' }}>2</td>
              <td><strong>Ibu Hamil & Menyusui</strong></td>
              <td style={{ textAlign: 'center' }}>{formBumil}</td>
              <td style={{ textAlign: 'center' }}>{formBumil}</td>
              <td style={{ textAlign: 'center' }}>100%</td>
              <td>Pemeriksaan LiLA, Suplementasi TTD, Pantauan KEK</td>
            </tr>
            <tr>
              <td style={{ textAlign: 'center' }}>3</td>
              <td><strong>Usia Dewasa & Lansia</strong></td>
              <td style={{ textAlign: 'center' }}>{formLansia}</td>
              <td style={{ textAlign: 'center' }}>38</td>
              <td style={{ textAlign: 'center' }}>95%</td>
              <td>Deteksi Dini Tensi Darah, Gula Darah, Kolesterol</td>
            </tr>
          </tbody>
        </table>

        <h4 style={{ margin: '12px 0 4px', fontSize: '10pt' }}>II. PENYALURAN MAKANAN TAMBAHAN (PMT) & BANSOS</h4>
        <table className="spj-table-print">
          <thead>
            <tr>
              <th>No</th>
              <th>Jenis Bantuan / PMT</th>
              <th>Volume Paket</th>
              <th>Sasaran Penerima</th>
              <th>Status Penyaluran</th>
            </tr>
          </thead>
          <tbody>
            <tr>
              <td style={{ textAlign: 'center' }}>1</td>
              <td>PMT Pemulihan Balita (Telur & Biskuit Sehat)</td>
              <td style={{ textAlign: 'center' }}>54 Paket</td>
              <td>Seluruh Balita Hadir Posyandu RW 07</td>
              <td style={{ textAlign: 'center' }}>100% Tersalurkan</td>
            </tr>
            <tr>
              <td style={{ textAlign: 'center' }}>2</td>
              <td>Paket PMT Ibu Hamil KEK</td>
              <td style={{ textAlign: 'center' }}>2 Paket</td>
              <td>Bumil Kurang Energi Kronis (KEK)</td>
              <td style={{ textAlign: 'center' }}>Tersalurkan</td>
            </tr>
            <tr>
              <td style={{ textAlign: 'center' }}>3</td>
              <td>Bansos Sembako Lansia Pra-Sejahtera</td>
              <td style={{ textAlign: 'center' }}>15 Paket</td>
              <td>Warga Lansia Terverifikasi DTKS</td>
              <td style={{ textAlign: 'center' }}>Tersalurkan</td>
            </tr>
          </tbody>
        </table>

        <h4 style={{ margin: '12px 0 4px', fontSize: '10pt' }}>III. REALISASI ANGGARAN OPERASIONAL POSYANDU</h4>
        <table className="spj-table-print">
          <thead>
            <tr>
              <th>No</th>
              <th>Uraian Pengeluaran</th>
              <th>Volume</th>
              <th>Satuan</th>
              <th>Jumlah (Rp)</th>
            </tr>
          </thead>
          <tbody>
            <tr>
              <td style={{ textAlign: 'center' }}>1</td>
              <td>Transport Kader Posyandu</td>
              <td style={{ textAlign: 'center' }}>5</td>
              <td style={{ textAlign: 'center' }}>Orang / Hari</td>
              <td style={{ textAlign: 'right' }}>Rp 250.000</td>
            </tr>
            <tr>
              <td style={{ textAlign: 'center' }}>2</td>
              <td>Belanja Bahan PMT Sehat (Telur, Biskuit, Susu, Buah)</td>
              <td style={{ textAlign: 'center' }}>54</td>
              <td style={{ textAlign: 'center' }}>Paket</td>
              <td style={{ textAlign: 'right' }}>Rp 1.500.000</td>
            </tr>
            <tr>
              <td style={{ textAlign: 'center' }}>3</td>
              <td>ATK, Fotokopi Kartu KMS, dan Pelaporan Digital DaraBaru</td>
              <td style={{ textAlign: 'center' }}>1</td>
              <td style={{ textAlign: 'center' }}>Kegiatan</td>
              <td style={{ textAlign: 'right' }}>Rp 150.000</td>
            </tr>
            <tr style={{ fontWeight: 'bold' }}>
              <td colSpan={4} style={{ textAlign: 'right' }}>TOTAL REALISASI SPJ:</td>
              <td style={{ textAlign: 'right' }}>Rp 1.900.000</td>
            </tr>
          </tbody>
        </table>

        <div className="spj-sign-row-print">
          <div className="spj-sign-box-print">
            <div>Mengetahui,</div>
            <div style={{ fontWeight: 'bold' }}>Ketua RW 07 Cipondoh Indah</div>
            <div className="spj-sign-space-print"></div>
            <div style={{ fontWeight: 'bold', textDecoration: 'underline' }}>( H. Ahmad Subarjo )</div>
          </div>

          <div className="spj-sign-box-print">
            <div>Tangerang, {new Date().toLocaleDateString('id-ID', { day: 'numeric', month: 'long', year: 'numeric' })}</div>
            <div style={{ fontWeight: 'bold' }}>Ketua Posyandu {posyandu?.name || 'Kasih Ibu RW 07'}</div>
            <div className="spj-sign-space-print"></div>
            <div style={{ fontWeight: 'bold', textDecoration: 'underline' }}>
              ( {posyandu?.leader_name || 'Astree Susanti'} )
            </div>
            <div style={{ fontSize: '8pt', color: '#64748b' }}>SK: 411.2/04/Kel-CI/2026</div>
          </div>
        </div>
      </div>

      {/* MODAL TAMBAH/EDIT KADER */}
      {showKaderModal && (
        <div
          style={{
            position: 'fixed',
            inset: 0,
            background: 'rgba(0,0,0,0.5)',
            display: 'flex',
            alignItems: 'center',
            justifyContent: 'center',
            zIndex: 1000,
            padding: '1rem'
          }}
        >
          <div
            style={{
              background: '#ffffff',
              borderRadius: '20px',
              maxWidth: '480px',
              width: '100%',
              padding: '1.5rem',
              boxShadow: '0 20px 40px rgba(0,0,0,0.2)'
            }}
          >
            <h3 style={{ margin: '0 0 1rem', fontSize: '1.15rem', fontWeight: 800 }}>
              {editKaderId ? 'Edit Data Kader' : 'Tambah Kader Baru'}
            </h3>

            <form onSubmit={handleSaveKader} style={{ display: 'flex', flexDirection: 'column', gap: '0.75rem' }}>
              <div className="posyandu-input-group">
                <label>NAMA LENGKAP KADER</label>
                <input
                  type="text"
                  value={kaderName}
                  onChange={(e) => setKaderName(e.target.value)}
                  required
                />
              </div>

              <div className="posyandu-input-group">
                <label>NIK (KTP)</label>
                <input
                  type="text"
                  value={kaderNik}
                  onChange={(e) => setKaderNik(e.target.value)}
                  placeholder="3671..."
                />
              </div>

              <div style={{ display: 'grid', gridTemplateColumns: '1fr 1fr', gap: '0.75rem' }}>
                <div className="posyandu-input-group">
                  <label>NO TELEPON / WA</label>
                  <input
                    type="tel"
                    value={kaderPhone}
                    onChange={(e) => setKaderPhone(e.target.value)}
                    required
                  />
                </div>

                <div className="posyandu-input-group">
                  <label>PERAN POSYANDU</label>
                  <select
                    value={kaderRole}
                    onChange={(e) => setKaderRole(e.target.value)}
                  >
                    <option value="kader_posyandu">Kader Posyandu</option>
                    <option value="sekretaris">Sekretaris</option>
                    <option value="bendahara">Bendahara</option>
                    <option value="jumantik">Jumantik</option>
                    <option value="ketua">Ketua Posyandu</option>
                  </select>
                </div>
              </div>

              <div className="posyandu-input-group">
                <label>EMAIL AKUN</label>
                <input
                  type="email"
                  value={kaderEmail}
                  onChange={(e) => setKaderEmail(e.target.value)}
                  required
                />
              </div>

              <div className="posyandu-input-group">
                <label>NOMOR SK (OPSIONAL)</label>
                <input
                  type="text"
                  value={kaderSk}
                  onChange={(e) => setKaderSk(e.target.value)}
                  placeholder="411.2/04/Kel-CI/2026"
                />
              </div>

              <div style={{ display: 'flex', justifyContent: 'flex-end', gap: '8px', marginTop: '1rem' }}>
                <button
                  type="button"
                  onClick={() => setShowKaderModal(false)}
                  style={{
                    padding: '0.7rem 1.2rem',
                    borderRadius: '10px',
                    border: '1px solid #cbd5e1',
                    background: '#f8fafc',
                    cursor: 'pointer',
                    fontWeight: 600
                  }}
                >
                  Batal
                </button>
                <button
                  type="submit"
                  disabled={saving}
                  style={{
                    padding: '0.7rem 1.4rem',
                    borderRadius: '10px',
                    border: 'none',
                    background: '#0052cc',
                    color: '#ffffff',
                    cursor: 'pointer',
                    fontWeight: 700
                  }}
                >
                  {saving ? 'Menyimpan...' : 'Simpan Kader'}
                </button>
              </div>
            </form>
          </div>
        </div>
      )}
    </div>
  );
}
