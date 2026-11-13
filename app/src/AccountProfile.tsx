import {useIdentityOptions} from './identity-options';
import {useEffect, useRef, useState} from 'react';
import type {Session, SupabaseClient} from '@supabase/supabase-js';
import {
  Camera, Check, CheckCircle2, ChevronRight, Image as ImageIcon,
  Mail, MapPin, MessageSquare, Phone, ShieldCheck, Sparkles, Trash2, User, UserRound
} from 'lucide-react';
import './AccountProfile.css';

type Props = {
  session: Session | null;
  client: SupabaseClient | null;
  refresh: () => Promise<void>;
  friendlyError: (err: unknown) => string;
};


export function AccountProfile({session, client, refresh, friendlyError}: Props) {
  const metadata = session?.user.user_metadata || {};
  const localAvatar = session ? localStorage.getItem('darabaru_avatar_' + session.user.id) : null;
  const options = useIdentityOptions(client);
  const [displayName, setDisplayName] = useState<string>(metadata.display_name || '');
  const [phone, setPhone] = useState<string>(metadata.phone_number || metadata.phone || '');
  const [about, setAbout] = useState<string>(metadata.about || '');
  
  // Data Profil KTP Standar Dukcapil
  const [nik, setNik] = useState<string>('');
  const [kkNumber, setKkNumber] = useState<string>('');
  const [birthPlace, setBirthPlace] = useState<string>('');
  const [birthDate, setBirthDate] = useState<string>('');
  const [gender, setGender] = useState<string>('');
  const [religion, setReligion] = useState<string>('');
  const [bloodType, setBloodType] = useState<string>('');
  const [maritalStatus, setMaritalStatus] = useState<string>('');
  const [occupation, setOccupation] = useState<string>('');
  const [addressKtp, setAddressKtp] = useState<string>('');

  // File Upload KTP & Consent states
  const [ktpPhotoUrl, setKtpPhotoUrl] = useState<string>(metadata.ktp_photo_url || '');
  const [showKtpUpload, setShowKtpUpload] = useState<boolean>(false);
  const [dataConsent, setDataConsent] = useState<boolean>(false);
  const ktpFileInputRef = useRef<HTMLInputElement>(null);
  const ktpCameraInputRef = useRef<HTMLInputElement>(null);

  // Helper untuk menghitung kelengkapan data (Persentase)
  // Field yang dihitung: nik (WAJIB), kkNumber, birthPlace, birthDate, gender, religion, bloodType, maritalStatus, occupation, addressKtp
  const calculateCompleteness = () => {
    let filledCount = 0;
    const totalFields = 10;
    if (nik.trim().length === 16) filledCount++;
    if (kkNumber.trim().length >= 10) filledCount++;
    if (birthPlace.trim().length > 0) filledCount++;
    if (birthDate.trim().length > 0) filledCount++;
    if (gender) filledCount++;
    if (religion) filledCount++;
    if (bloodType && bloodType !== 'tidak_tahu') filledCount++;
    if (maritalStatus) filledCount++;
    if (occupation.trim().length > 0) filledCount++;
    if (addressKtp.trim().length > 5) filledCount++;
    return Math.round((filledCount / totalFields) * 100);
  };

  const completenessPercentage = calculateCompleteness();
  const isDataCompleteEnough = completenessPercentage >= 80;

  const [avatarUrl, setAvatarUrl] = useState<string>(localAvatar || (metadata.avatar_url && !metadata.avatar_url.startsWith('data:') ? metadata.avatar_url : ''));
  const [avatarBlob, setAvatarBlob] = useState<Blob | null>(null);
  const [avatarSizeKb, setAvatarSizeKb] = useState<number | null>(null);
  const [busy, setBusy] = useState<boolean>(false);
  const [identityReady,setIdentityReady]=useState(false);
  const [toast, setToast] = useState<string>('');

  const fileInputRef = useRef<HTMLInputElement>(null);
  const cameraInputRef = useRef<HTMLInputElement>(null);

  useEffect(() => {
    if (session?.user.user_metadata) {
      const meta = session.user.user_metadata;
      if (meta.display_name) setDisplayName(meta.display_name);
      if (meta.phone_number || meta.phone) setPhone(meta.phone_number || meta.phone);
      if (meta.about) setAbout(meta.about);
      const local = localStorage.getItem('darabaru_avatar_' + session.user.id);
      if (local) {
        setAvatarUrl(local);
      } else if (meta.avatar_url) {
        setAvatarUrl(meta.avatar_url);
      }
    }
  }, [session]);

  useEffect(()=>{
    let active=true;
    if(client && session) void client.rpc('get_my_identity').then(({data,error})=>{
      if(!active)return;
      if(error){setToast('Identitas gagal dimuat. Muat ulang sebelum menyimpan.');return;}
      setIdentityReady(true);
      setNik(data?.nik??'');setKkNumber(data?.kk_number??'');setBirthPlace(data?.birth_place??'');setBirthDate(data?.birth_date??'');
      setGender(data?.gender??'');setReligion(data?.religion??'');setBloodType(data?.blood_type??'');
      setMaritalStatus(data?.marital_status??'');setOccupation(data?.occupation??'');setAddressKtp(data?.address_ktp??'');
    });
    return ()=>{active=false};
  },[client,session?.user.id]);

  // Clean phone number to WhatsApp link format (628...)
  const getWaLink = (raw: string) => {
    let clean = raw.replace(/\D/g, '');
    if (clean.startsWith('0')) {
      clean = '62' + clean.slice(1);
    } else if (!clean.startsWith('62') && clean.length > 8) {
      clean = '62' + clean;
    }
    return `https://wa.me/${clean}`;
  };

  // Compress photo via HTML Canvas with 1:1 auto-crop and guaranteed < 500 KB (jernih & tajam)
  const processImageFile = (file: File) => {
    if (!file.type.startsWith('image/')) {
      alert('Mohon pilih file gambar yang valid.');
      return;
    }
    const reader = new FileReader();
    reader.onload = (e) => {
      const img = new Image();
      img.onload = () => {
        const canvas = document.createElement('canvas');

        // 1:1 Square Auto-Crop (Center Crop)
        const cropSize = Math.min(img.width, img.height);
        const sx = (img.width - cropSize) / 2;
        const sy = (img.height - cropSize) / 2;

        // Target 720x720 square resolution (crisp on high-DPI screens)
        const TARGET_SIZE = 720;
        canvas.width = TARGET_SIZE;
        canvas.height = TARGET_SIZE;

        const ctx = canvas.getContext('2d');
        if (ctx) {
          ctx.imageSmoothingEnabled = true;
          ctx.imageSmoothingQuality = 'high';
          ctx.drawImage(img, sx, sy, cropSize, cropSize, 0, 0, TARGET_SIZE, TARGET_SIZE);

          // Progressive compression to ensure strictly < 500 KB while remaining crisp and sharp
          let quality = 0.88;
          let compressed = canvas.toDataURL('image/jpeg', quality);
          let bytes = Math.round((compressed.length * 3) / 4);

          while (bytes > 480 * 1024 && quality > 0.45) {
            quality -= 0.05;
            compressed = canvas.toDataURL('image/jpeg', quality);
            bytes = Math.round((compressed.length * 3) / 4);
          }

          setAvatarUrl(compressed);
          setAvatarSizeKb(Math.round(bytes / 1024));

          canvas.toBlob((blob) => {
            if (blob) setAvatarBlob(blob);
          }, 'image/jpeg', quality);
        }
      };
      img.src = e.target?.result as string;
    };
    reader.readAsDataURL(file);
  };

  const handleFileChange = (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (file) processImageFile(file);
  };

  const handleSaveProfile = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!client || !session) return;

    // 1. Validasi WAJIB NIK 16 digit
    if (nik.trim().length !== 16 || !/^\d{16}$/.test(nik.trim())) {
      alert('Nomor Induk Kependudukan (NIK) wajib diisi tepat 16 digit angka!');
      return;
    }

    // 2. Validasi Persetujuan Penyerahan Data Diri
    if (!dataConsent) {
      alert('Mohon centang persetujuan penyerahan data diri untuk melanjutkan.');
      return;
    }

    // 3. Aturan Foto Berkas:
    // Jika kelengkapan < 80% dan belum ada foto KTP, buka tombol upload foto dan minta warga foto berkas
    const completeness = calculateCompleteness();
    if (completeness < 80 && !ktpPhotoUrl) {
      setShowKtpUpload(true);
      alert('Data profil belum lengkap (di bawah 80%). Mohon unggah foto fisik e-KTP Anda untuk verifikasi identitas alternatif.');
      return;
    }

    setBusy(true);
    setToast('');
    try {
      let finalAvatarUrl = avatarUrl;

      // Upload to Supabase Storage if a new blob was generated
      if (avatarBlob) {
        const filePath = `${session.user.id}/avatar_${Date.now()}.jpg`;
        const { error: uploadErr } = await client.storage
          .from('avatars')
          .upload(filePath, avatarBlob, {
            contentType: 'image/jpeg',
            upsert: true
          });

        if (!uploadErr) {
          const { data: pubData } = client.storage.from('avatars').getPublicUrl(filePath);
          finalAvatarUrl = `${pubData.publicUrl}?t=${Date.now()}`;
          setAvatarUrl(finalAvatarUrl);
        } else {
          console.warn('Storage upload error, falling back to local:', uploadErr);
        }
      }

      if (finalAvatarUrl) {
        try { localStorage.setItem('darabaru_avatar_' + session.user.id, finalAvatarUrl); } catch (_) {}
      }

      const {error: identityError}=await client.rpc('save_my_identity',{p_data:{
        nik:nik.trim(),kk_number:kkNumber.trim(),birth_place:birthPlace.trim(),birth_date:birthDate,
        gender,religion,blood_type:bloodType,marital_status:maritalStatus,occupation:occupation.trim(),address_ktp:addressKtp.trim()
      }});
      if(identityError) throw identityError;
      // 1. Update Supabase Auth user_metadata with safe URL (no oversized base64)
      const safeUrlForMeta = finalAvatarUrl && !finalAvatarUrl.startsWith('data:') ? finalAvatarUrl : null;
      const {error: authErr} = await client.auth.updateUser({
        data: {
          display_name: displayName.trim(),
          phone_number: phone.trim(),
          about: about.trim(),
          avatar_url: safeUrlForMeta,

        }
      });
      if (authErr) throw authErr;

      // 2. Sync to posyandu_kader_members & household_members
      const {error: profileError} = await client.rpc('update_my_profile', {
        p_display_name: displayName.trim(),
        p_phone: phone.trim(),
        p_about: about.trim(),
        p_avatar_url: safeUrlForMeta || finalAvatarUrl || null
      });

      if(profileError) throw profileError;
      // Refresh session & data so header and dashboard avatars update immediately!
      await client.auth.refreshSession();
      await refresh();
      setToast('Foto profil & data profil berhasil disimpan!');
      setTimeout(() => setToast(''), 4000);
    } catch (err) {
      alert(friendlyError(err));
    } finally {
      setBusy(false);
    }
  };

  const removeAvatar = () => {
    setAvatarUrl('');
    setAvatarSizeKb(null);
    setAvatarBlob(null);
    if (session) {
      try { localStorage.removeItem('darabaru_avatar_' + session.user.id); } catch (_) {}
    }
  };

  // Get user initials for placeholder
  const getInitials = () => {
    const name = displayName.trim() || session?.user.email || 'Warga';
    const parts = name.split(/\s+/);
    if (parts.length >= 2) {
      return (parts[0][0] + parts[1][0]).toUpperCase();
    }
    return name.slice(0, 2).toUpperCase();
  };

  return (
    <div className="profile-settings-card">
      {toast ? (
        <div className="profile-toast-alert">
          <CheckCircle2 size={18} />
          <span>{toast}</span>
        </div>
      ) : null}

      <form onSubmit={handleSaveProfile}>
        {/* Avatar with Camera Button */}
        <div className="profile-avatar-container">
          <div
            className="profile-avatar-wrapper"
            onClick={() => fileInputRef.current?.click()}
            title="Klik untuk mengubah foto profil"
          >
            {avatarUrl ? (
              <img src={avatarUrl} alt="Foto Profil" className="profile-avatar-img" />
            ) : (
              <div className="profile-avatar-placeholder">{getInitials()}</div>
            )}
            <div className="profile-avatar-camera-btn">
              <Camera size={16} />
            </div>
          </div>

          <div className="profile-avatar-hint">
            {avatarSizeKb ? (
              <span style={{display: 'inline-flex', alignItems: 'center', gap: '5px', color: '#16a34a', fontWeight: 600}}>
                <Check size={14} /> Terkrop 1:1 otomatis · {avatarSizeKb} KB (&lt; 500 KB Jernih)
              </span>
            ) : (
              'Ketuk foto untuk upload (Otomatis dipotong 1:1 & dikompres < 500 KB jernih).'
            )}
          </div>

          <div className="profile-avatar-actions">
            <button
              type="button"
              className="profile-avatar-pill-btn"
              onClick={() => cameraInputRef.current?.click()}
            >
              <Camera size={13} /> Kamera
            </button>
            <button
              type="button"
              className="profile-avatar-pill-btn"
              onClick={() => fileInputRef.current?.click()}
            >
              <ImageIcon size={13} /> Galeri
            </button>
            {avatarUrl ? (
              <button
                type="button"
                className="profile-avatar-pill-btn danger"
                onClick={removeAvatar}
              >
                <Trash2 size={13} /> Hapus
              </button>
            ) : null}
          </div>

          {/* Hidden file inputs */}
          <input
            ref={fileInputRef}
            type="file"
            accept="image/*"
            style={{display: 'none'}}
            onChange={handleFileChange}
          />
          <input
            ref={cameraInputRef}
            type="file"
            accept="image/*"
            capture="user"
            style={{display: 'none'}}
            onChange={handleFileChange}
          />
        </div>

        {/* Profile Fields */}
        <div className="profile-form-body">
          {/* Field 1: Nama Lengkap */}
          <div className="profile-field">
            <label className="profile-label">
              Nama Lengkap
            </label>
            <input
              type="text"
              required
              className="profile-input"
              value={displayName}
              onChange={(e) => setDisplayName(e.target.value)}
              placeholder="Contoh: Astree Susanti / Ruslan"
            />
            <p className="profile-help-text">
              Nama yang ditampilkan di akun Anda.
            </p>
          </div>

          {/* Field 2: Nomor Telepon / WhatsApp */}
          <div className="profile-field">
            <label className="profile-label">
              Nomor Telepon / WhatsApp
            </label>
            <div className="profile-phone-row">
              <input
                type="tel"
                required
                className="profile-input"
                value={phone}
                onChange={(e) => setPhone(e.target.value)}
                placeholder="082137060105"
              />
              {phone.trim().length >= 8 ? (
                <a
                  href={getWaLink(phone)}
                  target="_blank"
                  rel="noopener noreferrer"
                  className="profile-wa-chat-btn"
                  title="Buka Chat WhatsApp ke nomor ini"
                >
                  <MessageSquare size={16} />
                  <span>Chat WhatsApp</span>
                </a>
              ) : null}
            </div>
            <p className="profile-help-text">
              Nomor WhatsApp untuk menghubungi Anda mengenai layanan warga.
            </p>
          </div>

          {/* Field 3: Info & Bio Profil */}
          <div className="profile-field">
            <label className="profile-label">
              Info &amp; Bio Profil
            </label>
            <input
              type="text"
              maxLength={100}
              className="profile-input"
              value={about}
              onChange={(e) => setAbout(e.target.value)}
              placeholder="Status singkat profil Anda…"
            />

          </div>

          {/* SECTION: DATA IDENTITAS SESUAI KTP (DUKCAPIL STANDARD) */}
          <div className="ktp-section-divider">
            <div className="ktp-section-header">
              <h3><ShieldCheck size={20} style={{ color: '#0052cc' }} /> Data Identitas Sesuai KTP</h3>
              <span className="badge-ktp">STANDAR DUKCAPIL</span>
            </div>

            {/* 1. NIK (Full Container) */}
            <div className="profile-field">
              <label className="profile-label">Nomor Induk Kependudukan (NIK 16 Digit)</label>
              <input
                type="text"
                required
                pattern="[0-9]{16}"
                maxLength={16}
                className="profile-input"
                value={nik}
                onChange={(e) => setNik(e.target.value)}
                placeholder="16 digit NIK"
              />
              <p className="profile-help-text">Nomor 16 digit tertera pada e-KTP fisik Anda.</p>
            </div>

            {/* 2. No. KK (Full Container) */}
            <div className="profile-field">
              <label className="profile-label">Nomor Kartu Keluarga (No. KK 16 Digit)</label>
              <input
                type="text"
                required
                pattern="[0-9]{16}"
                maxLength={16}
                className="profile-input"
                value={kkNumber}
                onChange={(e) => setKkNumber(e.target.value)}
                placeholder="16 digit nomor KK"
              />
              <p className="profile-help-text">Nomor Kartu Keluarga domisili tempat tinggal.</p>
            </div>

            {/* 3. Tempat Lahir (Full Container) */}
            <div className="profile-field">
              <label className="profile-label">Tempat Lahir</label>
              <input
                type="text"
                required
                className="profile-input"
                value={birthPlace}
                onChange={(e) => setBirthPlace(e.target.value)}
                placeholder="Contoh: Kota Tangerang / Jakarta"
              />
            </div>

            {/* 4. Tanggal Lahir (Full Container) */}
            <div className="profile-field">
              <label className="profile-label">Tanggal Lahir</label>
              <input
                type="date"
                required
                className="profile-input"
                value={birthDate}
                onChange={(e) => setBirthDate(e.target.value)}
              />
            </div>

            {/* 5. Data Singkat: Jenis Kelamin & Golongan Darah (2 Kolom Rapi) */}
            <div className="profile-grid-two">
              <div className="profile-field">
                <label className="profile-label">Jenis Kelamin</label>
                <select className="profile-input" value={gender} onChange={(e) => setGender(e.target.value as 'L' | 'P')}>
                  <option value="">Pilih</option>
                  {options.filter(o=>o.category==="gender").map(o=><option key={o.code} value={o.code}>{o.label}</option>)}
                </select>
              </div>
              <div className="profile-field">
                <label className="profile-label">Golongan Darah</label>
                <select className="profile-input" value={bloodType} onChange={(e) => setBloodType(e.target.value)}>
                  <option value="">Pilih</option>
                  {options.filter(o=>o.category==="blood").map(o=><option key={o.code} value={o.code}>{o.label}</option>)}
                </select>
              </div>
            </div>

            {/* 6. Agama (Full Container) */}
            <div className="profile-field">
              <label className="profile-label">Agama</label>
              <select className="profile-input" value={religion} onChange={(e) => setReligion(e.target.value)}>
                <option value="">Pilih</option>
                  {options.filter(o=>o.category==="religion").map(o=><option key={o.code} value={o.code}>{o.label}</option>)}
                </select>
            </div>

            {/* 7. Status Perkawinan (Full Container) */}
            <div className="profile-field">
              <label className="profile-label">Status Perkawinan</label>
              <select className="profile-input" value={maritalStatus} onChange={(e) => setMaritalStatus(e.target.value)}>
                <option value="">Pilih</option>
                  {options.filter(o=>o.category==="marital").map(o=><option key={o.code} value={o.code}>{o.label}</option>)}
                </select>
            </div>

            <div className="profile-field">
              <label className="profile-label">Pekerjaan</label>
              <input
                type="text"
                className="profile-input"
                value={occupation}
                onChange={(e) => setOccupation(e.target.value)}
                placeholder="Contoh: Mengurus Rumah Tangga / Karyawan Swasta"
              />
            </div>

            <div className="profile-field">
              <label className="profile-label">Alamat Lengkap Sesuai KTP</label>
              <input
                type="text"
                required
                className="profile-input"
                value={addressKtp}
                onChange={(e) => setAddressKtp(e.target.value)}
                placeholder="Alamat sesuai KTP"
              />
            </div>
          </div>

          {/* Field 5: Email Terdaftar */}
          <div className="profile-field">
            <label className="profile-label">
              Email Akun Terdaftar
            </label>
            <input
              type="email"
              readOnly
              disabled
              className="profile-input"
              value={session?.user.email || ''}
            />
            <p className="profile-help-text">Email akun yang digunakan untuk masuk ke DaraBaru.</p>
          </div>

          {/* KONDISIONAL: FOTO BERKAS KTP (Hanya Muncul Jika Data Tidak Lengkap < 80% & Pencet Tombol) */}
          {(!isDataCompleteEnough || showKtpUpload) && (
            <div className="ktp-upload-card">
              <div className="ktp-upload-head">
                <Camera size={18} />
                <span>Unggah Foto Fisik KTP (Verifikasi Berkas Alternatif)</span>
              </div>
              <p>
                Sebagian data profil Anda belum lengkap ({completenessPercentage}% terisi). Silakan lampirkan foto fisik e-KTP yang jelas untuk verifikasi identitas resmi.
              </p>

              <div className="ktp-upload-btn-row">
                <button
                  type="button"
                  className="ktp-upload-action-btn"
                  onClick={() => ktpCameraInputRef.current?.click()}
                >
                  <Camera size={15} /> Buka Kamera
                </button>
                <button
                  type="button"
                  className="ktp-upload-action-btn"
                  onClick={() => ktpFileInputRef.current?.click()}
                >
                  <ImageIcon size={15} /> Pilih dari Galeri
                </button>
              </div>

              {ktpPhotoUrl && (
                <div className="ktp-preview-box">
                  <img src={ktpPhotoUrl} alt="Foto KTP" className="ktp-preview-img" />
                  <span className="ktp-preview-badge">KTP Terlampir</span>
                </div>
              )}

              <input
                ref={ktpFileInputRef}
                type="file"
                accept="image/*"
                style={{ display: 'none' }}
                onChange={(e) => {
                  const file = e.target.files?.[0];
                  if (file) {
                    const reader = new FileReader();
                    reader.onload = (ev) => setKtpPhotoUrl(ev.target?.result as string);
                    reader.readAsDataURL(file);
                  }
                }}
              />
              <input
                ref={ktpCameraInputRef}
                type="file"
                accept="image/*"
                capture="environment"
                style={{ display: 'none' }}
                onChange={(e) => {
                  const file = e.target.files?.[0];
                  if (file) {
                    const reader = new FileReader();
                    reader.onload = (ev) => setKtpPhotoUrl(ev.target?.result as string);
                    reader.readAsDataURL(file);
                  }
                }}
              />
            </div>
          )}

          {/* CHECKBOX: PERSETUJUAN PENYERAHAN DATA DIRI (UU PDP NO. 27/2022) */}
          <div className="consent-checkbox-card">
            <label className="consent-label">
              <input
                type="checkbox"
                required
                className="consent-checkbox"
                checked={dataConsent}
                onChange={(e) => setDataConsent(e.target.checked)}
              />
              <span className="consent-text">
                Saya menyatakan dengan sadar dan menyetujui penyerahan data diri di atas kepada <strong>DaraBaru</strong> dan pihak kelurahan/faskes terkait untuk keperluan verifikasi identitas, layanan Posyandu, serta bantuan sosial sesuai ketentuan <strong>UU Perlindungan Data Pribadi (UU PDP No. 27/2022)</strong>.
              </span>
            </label>
          </div>

          <button type="submit" className="profile-submit-btn" disabled={busy || !identityReady}>
            {busy ? 'Menyimpan Profil…' : 'Simpan Perubahan Profil'}
          </button>
        </div>
      </form>
    </div>
  );
}
