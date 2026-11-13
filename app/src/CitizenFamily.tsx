import {useEffect, useState} from 'react';
import {Link} from 'react-router-dom';
import type {Session, SupabaseClient} from '@supabase/supabase-js';
import {
  ArrowLeft, Baby, Check, CheckCircle2, ChevronRight, Copy, ExternalLink,
  Heart, Home, Info, Plus, QrCode, ShieldCheck, Sparkles, User, UserPlus, Users, X
} from 'lucide-react';
import './CitizenFamily.css';

type Household = {
  id: string;
  kk_number: string;
  household_code: string;
  head_name: string;
  head_nik: string;
  address_street: string;
  rt: string;
  rw: string;
  subdistrict: string;
  district: string;
  city: string;
  house_landmark: string;
  contact_phone: string;
  status: string;
  posyandu?: {
    id: string;
    name: string;
    code: string;
    rw: string;
    rt: string;
    address: string;
    leader_name: string;
    leader_phone: string;
    operational_schedule: string;
  };
};

type Member = {
  id: string;
  household_id: string;
  nik: string;
  full_name: string;
  relationship: string;
  gender: 'L' | 'P';
  birth_place: string | null;
  birth_date: string;
  blood_type: string | null;
  bpjs_number: string | null;
  is_pregnant: boolean;
  is_disability: boolean;
  qr_token: string;
};

type Props = {
  session: Session | null;
  client: SupabaseClient | null;
  friendlyError: (err: unknown) => string;
};

export function CitizenFamily({session, client, friendlyError}: Props) {
  const [loading, setLoading] = useState(true);
  const [household, setHousehold] = useState<Household | null>(null);
  const [members, setMembers] = useState<Member[]>([]);
  const [copied, setCopied] = useState(false);
  const [showMemberModal, setShowMemberModal] = useState(false);
  const [showHouseModal, setShowHouseModal] = useState(false);
  const [showJoinModal, setShowJoinModal] = useState(false);
  const [selectedQrMember, setSelectedQrMember] = useState<Member | null>(null);
  const [qrDataUrl, setQrDataUrl] = useState('');
  const [message, setMessage] = useState('');
  const [busy, setBusy] = useState(false);

  // Form states - House
  const [kkNumber, setKkNumber] = useState('');
  const [headName, setHeadName] = useState('');
  const [headNik, setHeadNik] = useState('');
  const [addressStreet, setAddressStreet] = useState('');
  const [rt, setRt] = useState('08');
  const [rw, setRw] = useState('07');
  const [subdistrict, setSubdistrict] = useState('Cipondoh Indah');
  const [district, setDistrict] = useState('Cipondoh');
  const [landmark, setLandmark] = useState('');
  const [contactPhone, setContactPhone] = useState('');
  const [joinCode, setJoinCode] = useState('');

  // Form states - Member
  const [memberNik, setMemberNik] = useState('');
  const [memberName, setMemberName] = useState('');
  const [memberRelation, setMemberRelation] = useState('anak');
  const [memberGender, setMemberGender] = useState<'L' | 'P'>('L');
  const [memberBirthDate, setMemberBirthDate] = useState('2024-06-15');
  const [memberBlood, setMemberBlood] = useState('tidak_tahu');
  const [memberBpjs, setMemberBpjs] = useState('');
  const [memberPregnant, setMemberPregnant] = useState(false);

  const fetchHousehold = async () => {
    if (!client || !session) return;
    setLoading(true);
    try {
      const {data, error} = await client.rpc('get_my_household');
      if (error) throw error;
      if (data && data.has_household) {
        setHousehold(data.household);
        setMembers(data.members || []);
        // Populate form if existing
        setKkNumber(data.household.kk_number || '');
        setHeadName(data.household.head_name || '');
        setHeadNik(data.household.head_nik || '');
        setAddressStreet(data.household.address_street || '');
        setRt(data.household.rt || '08');
        setRw(data.household.rw || '07');
        setSubdistrict(data.household.subdistrict || 'Cipondoh Indah');
        setDistrict(data.household.district || 'Cipondoh');
        setLandmark(data.household.house_landmark || '');
        setContactPhone(data.household.contact_phone || '');
      } else {
        setHousehold(null);
        setMembers([]);
      }
    } catch (err) {
      console.error(err);
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    void fetchHousehold();
  }, [client, session]);

  const copyCode = (code: string) => {
    navigator.clipboard.writeText(code);
    setCopied(true);
    setTimeout(() => setCopied(false), 2000);
  };

  const openQrModal = async (member: Member) => {
    setSelectedQrMember(member);
    try {
      const QRCode = (await import('qrcode')).default;
      const url = await QRCode.toDataURL(member.qr_token, {
        width: 320,
        margin: 2,
        color: {dark: '#0f172a', light: '#ffffff'}
      });
      setQrDataUrl(url);
    } catch (err) {
      console.error(err);
    }
  };

  const handleSaveHouse = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!client) return;
    setBusy(true);
    setMessage('');
    try {
      const {data, error} = await client.rpc('save_household', {
        p_kk_number: kkNumber.trim(),
        p_head_name: headName.trim(),
        p_head_nik: headNik.trim(),
        p_address_street: addressStreet.trim(),
        p_rt: rt.trim(),
        p_rw: rw.trim(),
        p_subdistrict: subdistrict.trim(),
        p_district: district.trim(),
        p_house_landmark: landmark.trim(),
        p_contact_phone: contactPhone.trim(),
        p_posyandu_id: null
      });
      if (error) throw error;
      setShowHouseModal(false);
      setMessage('Data Kartu Keluarga dan Rumah berhasil disimpan.');
      await fetchHousehold();
    } catch (err) {
      setMessage(friendlyError(err));
    } finally {
      setBusy(false);
    }
  };

  const handleJoinHouse = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!client) return;
    setBusy(true);
    setMessage('');
    try {
      const {data, error} = await client.rpc('join_household_by_code', {
        p_code: joinCode.trim()
      });
      if (error) throw error;
      setShowJoinModal(false);
      setMessage(`Berhasil terhubung ke Rumah ${data.head_name}!`);
      await fetchHousehold();
    } catch (err) {
      setMessage(friendlyError(err));
    } finally {
      setBusy(false);
    }
  };

  const handleAddMember = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!client || !household) return;
    setBusy(true);
    setMessage('');
    try {
      const {data, error} = await client.rpc('save_household_member', {
        p_household_id: household.id,
        p_nik: memberNik.trim(),
        p_full_name: memberName.trim(),
        p_relationship: memberRelation,
        p_gender: memberGender,
        p_birth_date: memberBirthDate,
        p_blood_type: memberBlood,
        p_bpjs_number: memberBpjs.trim() || null,
        p_is_pregnant: memberPregnant,
        p_is_disability: false
      });
      if (error) throw error;
      setShowMemberModal(false);
      // Reset form
      setMemberNik('');
      setMemberName('');
      setMemberRelation('anak');
      setMemberBpjs('');
      setMemberPregnant(false);
      setMessage('Anggota keluarga berhasil didaftarkan!');
      await fetchHousehold();
    } catch (err) {
      setMessage(friendlyError(err));
    } finally {
      setBusy(false);
    }
  };

  const getAgeLabel = (birthDate: string) => {
    const birth = new Date(birthDate);
    const now = new Date();
    const months = (now.getFullYear() - birth.getFullYear()) * 12 + (now.getMonth() - birth.getMonth());
    if (months < 24) return `${months} Bulan`;
    const years = Math.floor(months / 12);
    const remMonths = months % 12;
    return remMonths > 0 ? `${years} Thn ${remMonths} Bln` : `${years} Tahun`;
  };

  const getRelationLabel = (rel: string) => {
    switch (rel) {
      case 'kepala_keluarga': return 'Kepala Keluarga';
      case 'istri': return 'Istri';
      case 'suami': return 'Suami';
      case 'anak': return 'Anak';
      case 'orang_tua': return 'Orang Tua / Lansia';
      default: return 'Keluarga';
    }
  };

  if (loading) {
    return (
      <div className="family-page">
        <div className="family-loading">
          <div className="family-spinner" />
          <p>Memuat profil keluarga dan QR Posyandu…</p>
        </div>
      </div>
    );
  }

  return (
    <div className="family-page">
      {/* Top Header */}
      <header className="family-header">
        <Link to="/warga" className="family-back-btn">
          <ArrowLeft size={18} />
          <span>Kembali ke Beranda</span>
        </Link>
        <div className="family-header-content">
          <span className="family-kicker">KARTU KELUARGA &amp; RUMAH</span>
          <h1>Profil Keluarga &amp; QR Posyandu</h1>
          <p>Satu akun untuk seluruh anggota rumah. Tunjukkan QR saat Posyandu tanpa antre Meja 1 manual.</p>
        </div>
      </header>

      {message ? (
        <div className="family-alert">
          <CheckCircle2 size={18} />
          <span>{message}</span>
          <button type="button" onClick={() => setMessage('')} className="family-alert-close">
            <X size={14} />
          </button>
        </div>
      ) : null}

      {!household ? (
        /* Empty State: Haven't created household yet */
        <div className="family-empty-card">
          <div className="family-empty-icon">
            <Home size={40} />
          </div>
          <h2>Buat atau Gabung ke Rumah Keluarga</h2>
          <p>
            Daftarkan Nomor Kartu Keluarga (KK) dan alamat rumah Anda, atau masukkan Kode Rumah jika ada anggota keluarga lain yang sudah mendaftarkan rumah ini di DaraBaru.
          </p>
          <div className="family-empty-actions">
            <button type="button" className="family-btn-primary" onClick={() => setShowHouseModal(true)}>
              <Plus size={18} /> Buat Rumah &amp; Kartu Keluarga
            </button>
            <button type="button" className="family-btn-secondary" onClick={() => setShowJoinModal(true)}>
              <Users size={18} /> Gabung dengan Kode Rumah
            </button>
          </div>
        </div>
      ) : (
        /* Household Profile & Members */
        <div className="family-grid">
          {/* Main Household Card */}
          <section className="family-card house-overview">
            <div className="house-header-row">
              <div className="house-title-block">
                <span className="house-badge">
                  <ShieldCheck size={14} /> {household.status === 'verified_by_kader' ? 'Terverifikasi Posyandu' : 'Aktif'}
                </span>
                <h2>{household.head_name}</h2>
                <p className="house-kk-number">No. KK: <strong>{household.kk_number || '–'}</strong></p>
              </div>
              <button type="button" className="house-edit-btn" onClick={() => setShowHouseModal(true)}>
                Ubah Alamat
              </button>
            </div>

            <div className="house-detail-list">
              <div className="house-detail-item">
                <span className="label">Alamat Lengkap</span>
                <strong className="value">{household.address_street}</strong>
              </div>
              <div className="house-detail-row">
                <div className="house-detail-item">
                  <span className="label">RT / RW</span>
                  <strong className="value">RT {household.rt} / RW {household.rw}</strong>
                </div>
                <div className="house-detail-item">
                  <span className="label">Kelurahan</span>
                  <strong className="value">{household.subdistrict}</strong>
                </div>
                <div className="house-detail-item">
                  <span className="label">Kecamatan</span>
                  <strong className="value">{household.district}</strong>
                </div>
              </div>
              {household.house_landmark ? (
                <div className="house-detail-item">
                  <span className="label">Patokan Rumah</span>
                  <strong className="value">{household.house_landmark}</strong>
                </div>
              ) : null}
            </div>

            {/* Sync Household Code Banner */}
            <div className="house-sync-dock">
              <div className="sync-info">
                <span className="sync-title">
                  <Sparkles size={14} /> Kode Sinkronisasi Rumah
                </span>
                <span className="sync-code">{household.household_code}</span>
                <p>Bagikan kode ini kepada istri/suami/anak yang download DaraBaru agar langsung bergabung ke rumah ini.</p>
              </div>
              <button
                type="button"
                className={`sync-copy-btn ${copied ? 'copied' : ''}`}
                onClick={() => copyCode(household.household_code)}
              >
                {copied ? <Check size={16} /> : <Copy size={16} />}
                <span>{copied ? 'Tersalin' : 'Salin Kode'}</span>
              </button>
            </div>

            {/* Posyandu Domisili */}
            <div className="house-posyandu-info">
              <span className="posyandu-label">Posyandu Binaan Wilayah</span>
              <strong>{household.posyandu?.name || 'Posyandu Kasih Ibu RW 07'}</strong>
              <p>Jadwal Buka: {household.posyandu?.operational_schedule || 'Setiap Selasa Minggu Kedua'}</p>
            </div>
          </section>

          {/* Members List Section */}
          <section className="family-members-section">
            <div className="section-title-row">
              <div>
                <h2>Anggota Keluarga ({members.length})</h2>
                <p>Ketuk anggota untuk menampilkan QR kehadiran Posyandu. QR ini tidak dipakai untuk verifikasi identitas atau mengambil bantuan.</p>
              </div>
              <button type="button" className="family-btn-primary add-member-btn" onClick={() => setShowMemberModal(true)}>
                <UserPlus size={16} /> Tambah Anggota
              </button>
            </div>

            <div className="members-stack">
              {members.map((member) => (
                <div key={member.id} className="member-card">
                  <div className="member-avatar">
                    {member.relationship === 'anak' ? (
                      <Baby size={24} />
                    ) : (
                      <User size={24} />
                    )}
                  </div>
                  <div className="member-info">
                    <div className="member-name-row">
                      <strong>{member.full_name}</strong>
                      <span className={`member-tag ${member.relationship}`}>
                        {getRelationLabel(member.relationship)}
                      </span>
                      {member.is_pregnant ? <span className="member-tag bumil">Hamil</span> : null}
                    </div>
                    <div className="member-meta">
                      <span>NIK: {member.nik}</span>
                      <span>·</span>
                      <span>Usia: {getAgeLabel(member.birth_date)}</span>
                      {member.bpjs_number ? (
                        <>
                          <span>·</span>
                          <span>BPJS: {member.bpjs_number}</span>
                        </>
                      ) : null}
                    </div>
                  </div>
                  <button
                    type="button"
                    className="member-qr-btn"
                    onClick={() => void openQrModal(member)}
                    title="Tampilkan QR Posyandu"
                  >
                    <QrCode size={18} />
                    <span>QR Posyandu</span>
                  </button>
                </div>
              ))}
            </div>
          </section>
        </div>
      )}

      {/* MODAL 1: QR CODE DISPLAY */}
      {selectedQrMember ? (
        <div className="family-modal-overlay" onClick={() => setSelectedQrMember(null)}>
          <div className="family-modal-content qr-modal" onClick={(e) => e.stopPropagation()}>
            <button type="button" className="modal-close" onClick={() => setSelectedQrMember(null)}>
              <X size={20} />
            </button>
            <div className="qr-modal-head">
              <span className="badge-ilp">KARTU DIGITAL POSYANDU</span>
              <h2>{selectedQrMember.full_name}</h2>
              <p>NIK: {selectedQrMember.nik} · {getRelationLabel(selectedQrMember.relationship)}</p>
            </div>

            <div className="qr-code-box">
              {qrDataUrl ? (
                <img src={qrDataUrl} alt="QR Code Warga Posyandu" className="qr-image" />
              ) : (
                <div className="qr-loading">Membuat QR…</div>
              )}
            </div>

            <div className="qr-token-pill">
              <code>{selectedQrMember.qr_token}</code>
            </div>

            <div className="qr-instructions">
              <Info size={16} />
              <p>Tunjukkan QR ini ke Kader saat tiba di Posyandu. Data anak/warga akan langsung terisi otomatis tanpa perlu kertas antrean Meja 1.</p>
            </div>
          </div>
        </div>
      ) : null}

      {/* MODAL 2: EDIT / CREATE HOUSEHOLD */}
      {showHouseModal ? (
        <div className="family-modal-overlay" onClick={() => setShowHouseModal(false)}>
          <div className="family-modal-content" onClick={(e) => e.stopPropagation()}>
            <button type="button" className="modal-close" onClick={() => setShowHouseModal(false)}>
              <X size={20} />
            </button>
            <div className="modal-head">
              <h2>Data Rumah &amp; Kartu Keluarga</h2>
              <p>Masukkan identitas kepala keluarga dan alamat domisili untuk verifikasi.</p>
            </div>
            <form onSubmit={handleSaveHouse} className="family-form">
              <label>
                Nomor Kartu Keluarga (KK 16 Digit)
                <input
                  type="text"
                  required
                  pattern="[0-9]{16}"
                  maxLength={16}
                  value={kkNumber}
                  onChange={(e) => setKkNumber(e.target.value.replace(/\D/g, ''))}
                  placeholder="Contoh: 3671042001090001"
                />
              </label>
              <div className="form-two-col">
                <label>
                  Nama Kepala Keluarga
                  <input
                    type="text"
                    required
                    value={headName}
                    onChange={(e) => setHeadName(e.target.value)}
                    placeholder="Nama Kepala Keluarga"
                  />
                </label>
                <label>
                  NIK Kepala Keluarga (16 Digit)
                  <input
                    type="text"
                    required
                    pattern="[0-9]{16}"
                    maxLength={16}
                    value={headNik}
                    onChange={(e) => setHeadNik(e.target.value.replace(/\D/g, ''))}
                    placeholder="367104..."
                  />
                </label>
              </div>
              <label>
                Alamat Lengkap (Jalan, Gang, Blok, No Rumah)
                <input
                  type="text"
                  required
                  value={addressStreet}
                  onChange={(e) => setAddressStreet(e.target.value)}
                  placeholder="Jl. Durian Raya Blok C No. 12"
                />
              </label>
              <div className="form-four-col">
                <label>
                  RT
                  <input type="text" required maxLength={3} value={rt} onChange={(e) => setRt(e.target.value)} />
                </label>
                <label>
                  RW
                  <input type="text" required maxLength={3} value={rw} onChange={(e) => setRw(e.target.value)} />
                </label>
                <label>
                  Kelurahan
                  <input type="text" required value={subdistrict} onChange={(e) => setSubdistrict(e.target.value)} />
                </label>
                <label>
                  Kecamatan
                  <input type="text" required value={district} onChange={(e) => setDistrict(e.target.value)} />
                </label>
              </div>
              <label>
                Patokan Rumah (Landmark)
                <input
                  type="text"
                  value={landmark}
                  onChange={(e) => setLandmark(e.target.value)}
                  placeholder="Contoh: Depan taman RT 08, pagar warna hijau"
                />
              </label>
              <label>
                Nomor WhatsApp Kontak
                <input
                  type="tel"
                  required
                  value={contactPhone}
                  onChange={(e) => setContactPhone(e.target.value)}
                  placeholder="081298765432"
                />
              </label>
              <div className="modal-actions">
                <button type="button" className="family-btn-secondary" onClick={() => setShowHouseModal(false)}>
                  Batal
                </button>
                <button type="submit" className="family-btn-primary" disabled={busy}>
                  {busy ? 'Menyimpan…' : 'Simpan Data Rumah'}
                </button>
              </div>
            </form>
          </div>
        </div>
      ) : null}

      {/* MODAL 3: JOIN VIA HOUSE CODE */}
      {showJoinModal ? (
        <div className="family-modal-overlay" onClick={() => setShowJoinModal(false)}>
          <div className="family-modal-content" onClick={(e) => e.stopPropagation()}>
            <button type="button" className="modal-close" onClick={() => setShowJoinModal(false)}>
              <X size={20} />
            </button>
            <div className="modal-head">
              <h2>Gabung ke Rumah Keluarga</h2>
              <p>Masukkan kode rumah yang dibagikan oleh kepala keluarga Anda.</p>
            </div>
            <form onSubmit={handleJoinHouse} className="family-form">
              <label>
                Kode Rumah (Contoh: HOUSE-CIPONDOH07)
                <input
                  type="text"
                  required
                  value={joinCode}
                  onChange={(e) => setJoinCode(e.target.value.toUpperCase())}
                  placeholder="HOUSE-..."
                  style={{letterSpacing: '1px', fontWeight: 600}}
                />
              </label>
              <div className="modal-actions">
                <button type="button" className="family-btn-secondary" onClick={() => setShowJoinModal(false)}>
                  Batal
                </button>
                <button type="submit" className="family-btn-primary" disabled={busy || !joinCode}>
                  {busy ? 'Menghubungkan…' : 'Hubungkan Akun ke Rumah'}
                </button>
              </div>
            </form>
          </div>
        </div>
      ) : null}

      {/* MODAL 4: ADD FAMILY MEMBER */}
      {showMemberModal ? (
        <div className="family-modal-overlay" onClick={() => setShowMemberModal(false)}>
          <div className="family-modal-content" onClick={(e) => e.stopPropagation()}>
            <button type="button" className="modal-close" onClick={() => setShowMemberModal(false)}>
              <X size={20} />
            </button>
            <div className="modal-head">
              <h2>Tambah Anggota Keluarga</h2>
              <p>Daftarkan anak balita, istri/suami, atau orang tua untuk Posyandu.</p>
            </div>
            <form onSubmit={handleAddMember} className="family-form">
              <label>
                Nama Lengkap Sesuai KK / Akta
                <input
                  type="text"
                  required
                  value={memberName}
                  onChange={(e) => setMemberName(e.target.value)}
                  placeholder="Contoh: Muhammad Rayyan Al-Fatih"
                />
              </label>
              <div className="form-two-col">
                <label>
                  NIK Anggota (16 Digit)
                  <input
                    type="text"
                    required
                    pattern="[0-9]{16}"
                    maxLength={16}
                    value={memberNik}
                    onChange={(e) => setMemberNik(e.target.value.replace(/\D/g, ''))}
                    placeholder="367104..."
                  />
                </label>
                <label>
                  Hubungan dalam Keluarga
                  <select
                    value={memberRelation}
                    onChange={(e) => setMemberRelation(e.target.value)}
                  >
                    <option value="anak">Anak (Balita / Remaja)</option>
                    <option value="istri">Istri</option>
                    <option value="suami">Suami</option>
                    <option value="orang_tua">Orang Tua / Lansia</option>
                    <option value="famili_lain">Famili Lain</option>
                  </select>
                </label>
              </div>
              <div className="form-two-col">
                <label>
                  Jenis Kelamin
                  <select
                    value={memberGender}
                    onChange={(e) => setMemberGender(e.target.value as 'L' | 'P')}
                  >
                    <option value="L">Laki-laki (L)</option>
                    <option value="P">Perempuan (P)</option>
                  </select>
                </label>
                <label>
                  Tanggal Lahir
                  <input
                    type="date"
                    required
                    value={memberBirthDate}
                    onChange={(e) => setMemberBirthDate(e.target.value)}
                  />
                </label>
              </div>
              <div className="form-two-col">
                <label>
                  Golongan Darah
                  <select value={memberBlood} onChange={(e) => setMemberBlood(e.target.value)}>
                    <option value="tidak_tahu">Tidak Tahu</option>
                    <option value="A">A</option>
                    <option value="B">B</option>
                    <option value="AB">AB</option>
                    <option value="O">O</option>
                  </select>
                </label>
                <label>
                  Nomor BPJS / KIS (Opsional)
                  <input
                    type="text"
                    value={memberBpjs}
                    onChange={(e) => setMemberBpjs(e.target.value)}
                    placeholder="000123..."
                  />
                </label>
              </div>
              {memberGender === 'P' && memberRelation !== 'orang_tua' ? (
                <label className="checkbox-row">
                  <input
                    type="checkbox"
                    checked={memberPregnant}
                    onChange={(e) => setMemberPregnant(e.target.checked)}
                  />
                  <span>Sedang Hamil / Masa Nifas (Pemeriksaan Ibu Hamil)</span>
                </label>
              ) : null}
              <div className="modal-actions">
                <button type="button" className="family-btn-secondary" onClick={() => setShowMemberModal(false)}>
                  Batal
                </button>
                <button type="submit" className="family-btn-primary" disabled={busy}>
                  {busy ? 'Mendaftarkan…' : 'Daftarkan Anggota & Buat QR'}
                </button>
              </div>
            </form>
          </div>
        </div>
      ) : null}
    </div>
  );
}
