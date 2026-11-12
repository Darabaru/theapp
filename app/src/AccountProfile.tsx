import {useEffect, useRef, useState} from 'react';
import type {Session, SupabaseClient} from '@supabase/supabase-js';
import {
  Camera, Check, CheckCircle2, ChevronRight, Image as ImageIcon,
  Mail, MapPin, Phone, ShieldCheck, Sparkles, Trash2, User, UserRound
} from 'lucide-react';
import './AccountProfile.css';

type Props = {
  session: Session | null;
  client: SupabaseClient | null;
  refresh: () => Promise<void>;
  friendlyError: (err: unknown) => string;
};

const STATUS_PRESETS = [
  '🩺 Kader Posyandu Aktif',
  '👶 Pendamping Balita & Ibu Hamil',
  '🏡 Melayani Warga Cipondoh Indah',
  '✨ Siap melayani warga di Posyandu',
  '💬 Hubungi via WhatsApp untuk konsultasi',
  'Ada'
];

export function AccountProfile({session, client, refresh, friendlyError}: Props) {
  const metadata = session?.user.user_metadata || {};
  const [displayName, setDisplayName] = useState<string>(metadata.display_name || '');
  const [phone, setPhone] = useState<string>(metadata.phone_number || metadata.phone || '');
  const [about, setAbout] = useState<string>(metadata.about || '🩺 Kader Posyandu Kasih Ibu RW 07');
  const [avatarUrl, setAvatarUrl] = useState<string>(metadata.avatar_url || '');
  const [busy, setBusy] = useState<boolean>(false);
  const [toast, setToast] = useState<string>('');

  const fileInputRef = useRef<HTMLInputElement>(null);
  const cameraInputRef = useRef<HTMLInputElement>(null);

  useEffect(() => {
    if (session?.user.user_metadata) {
      const meta = session.user.user_metadata;
      if (meta.display_name) setDisplayName(meta.display_name);
      if (meta.phone_number || meta.phone) setPhone(meta.phone_number || meta.phone);
      if (meta.about) setAbout(meta.about);
      if (meta.avatar_url) setAvatarUrl(meta.avatar_url);
    }
  }, [session]);

  // Compress photo via HTML Canvas to lightweight base64 (< 60KB)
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
        const MAX_DIM = 360;
        let width = img.width;
        let height = img.height;

        if (width > height) {
          if (width > MAX_DIM) {
            height *= MAX_DIM / width;
            width = MAX_DIM;
          }
        } else {
          if (height > MAX_DIM) {
            width *= MAX_DIM / height;
            height = MAX_DIM;
          }
        }

        canvas.width = width;
        canvas.height = height;
        const ctx = canvas.getContext('2d');
        if (ctx) {
          ctx.drawImage(img, 0, 0, width, height);
          const compressed = canvas.toDataURL('image/jpeg', 0.82);
          setAvatarUrl(compressed);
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
    if (!client) return;
    setBusy(true);
    setToast('');
    try {
      // 1. Update Supabase Auth user_metadata
      const {error: authErr} = await client.auth.updateUser({
        data: {
          display_name: displayName.trim(),
          phone_number: phone.trim(),
          about: about.trim(),
          avatar_url: avatarUrl || null
        }
      });
      if (authErr) throw authErr;

      // 2. Sync to posyandu_kader_members & household_members
      await client.rpc('update_my_profile', {
        p_display_name: displayName.trim(),
        p_phone: phone.trim(),
        p_about: about.trim(),
        p_avatar_url: avatarUrl || null
      });

      await refresh();
      setToast('Profil WhatsApp dan foto akun Anda berhasil diperbarui!');
      setTimeout(() => setToast(''), 4000);
    } catch (err) {
      alert(friendlyError(err));
    } finally {
      setBusy(false);
    }
  };

  const removeAvatar = () => {
    setAvatarUrl('');
  };

  // Get user initials for placeholder
  const getInitials = () => {
    const name = displayName.trim() || session?.user.email || 'Kader';
    const parts = name.split(/\s+/);
    if (parts.length >= 2) {
      return (parts[0][0] + parts[1][0]).toUpperCase();
    }
    return name.slice(0, 2).toUpperCase();
  };

  return (
    <div className="wa-profile-card">
      {toast ? (
        <div className="wa-toast">
          <CheckCircle2 size={18} />
          <span>{toast}</span>
        </div>
      ) : null}

      <form onSubmit={handleSaveProfile}>
        {/* WhatsApp Avatar with Camera Button */}
        <div className="wa-avatar-container">
          <div
            className="wa-avatar-wrapper"
            onClick={() => fileInputRef.current?.click()}
            title="Klik untuk mengubah foto profil"
          >
            {avatarUrl ? (
              <img src={avatarUrl} alt="Foto Profil" className="wa-avatar-img" />
            ) : (
              <div className="wa-avatar-placeholder">{getInitials()}</div>
            )}
            <div className="wa-avatar-camera-btn">
              <Camera size={18} />
            </div>
          </div>

          <div className="wa-avatar-hint">
            Ketuk foto untuk mengganti foto profil WhatsApp Anda.
          </div>

          <div className="wa-avatar-actions">
            <button
              type="button"
              className="wa-avatar-action-btn"
              onClick={() => cameraInputRef.current?.click()}
            >
              <Camera size={13} /> Kamera
            </button>
            <button
              type="button"
              className="wa-avatar-action-btn"
              onClick={() => fileInputRef.current?.click()}
            >
              <ImageIcon size={13} /> Galeri
            </button>
            {avatarUrl ? (
              <button
                type="button"
                className="wa-avatar-action-btn danger"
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
        <div className="wa-form-section">
          {/* Field 1: Nama Lengkap */}
          <div className="wa-field-group">
            <label className="wa-field-header">
              <UserRound size={15} /> Nama Lengkap Anda
            </label>
            <div className="wa-input-container">
              <User size={18} className="wa-input-icon" />
              <input
                type="text"
                required
                className="wa-text-input"
                value={displayName}
                onChange={(e) => setDisplayName(e.target.value)}
                placeholder="Contoh: Astree Susanti / Ruslan"
              />
            </div>
            <p className="wa-field-help">
              Nama ini akan ditampilkan pada laporan posyandu, daftar kader, dan dilihat oleh warga.
            </p>
          </div>

          {/* Field 2: Nomor WhatsApp */}
          <div className="wa-field-group">
            <label className="wa-field-header">
              <Phone size={15} /> Nomor Telepon / WhatsApp
            </label>
            <div className="wa-input-container">
              <Phone size={18} className="wa-input-icon" />
              <input
                type="tel"
                required
                className="wa-text-input"
                value={phone}
                onChange={(e) => setPhone(e.target.value)}
                placeholder="082137060105"
              />
            </div>
            <p className="wa-field-help">
              Nomor aktif WhatsApp Anda untuk koordinasi posyandu dan notifikasi layanan.
            </p>
          </div>

          {/* Field 3: Info / Status (Bio WhatsApp) */}
          <div className="wa-field-group">
            <label className="wa-field-header">
              <Sparkles size={15} /> Info / Status WhatsApp
            </label>
            <div className="wa-input-container">
              <Sparkles size={18} className="wa-input-icon" />
              <input
                type="text"
                maxLength={100}
                className="wa-text-input"
                value={about}
                onChange={(e) => setAbout(e.target.value)}
                placeholder="Status singkat Anda…"
              />
            </div>
            <div className="wa-status-chips">
              {STATUS_PRESETS.map((preset) => (
                <button
                  key={preset}
                  type="button"
                  className={`wa-chip ${about === preset ? 'active' : ''}`}
                  onClick={() => setAbout(preset)}
                >
                  {preset}
                </button>
              ))}
            </div>
          </div>

          {/* Field 4: Wilayah Penugasan Posyandu */}
          <div className="wa-org-badge">
            <div className="wa-org-header">
              <span className="wa-org-title">
                <MapPin size={14} /> Posyandu &amp; Wilayah Tugas
              </span>
              <span className="wa-org-tag">Kader Resmi</span>
            </div>
            <strong>Posyandu Kasih Ibu RW 07</strong>
            <p>Kelurahan Cipondoh Indah · Kecamatan Cipondoh · Kota Tangerang</p>
          </div>

          {/* Field 5: Email Terdaftar */}
          <div className="wa-field-group">
            <label className="wa-field-header">
              <Mail size={15} /> Email Akun Terdaftar
            </label>
            <div className="wa-input-container">
              <Mail size={18} className="wa-input-icon" />
              <input
                type="email"
                readOnly
                disabled
                className="wa-text-input"
                value={session?.user.email || ''}
                style={{background: '#f8fafc', color: '#64748b'}}
              />
            </div>
            <p className="wa-field-help">Email akun login Anda di DaraBaru.</p>
          </div>

          <button type="submit" className="wa-save-btn" disabled={busy}>
            {busy ? 'Menyimpan Profil…' : 'Simpan Profil & Foto WhatsApp'}
          </button>
        </div>
      </form>
    </div>
  );
}
