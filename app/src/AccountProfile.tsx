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

const STATUS_PRESETS = [
  'Kader Posyandu Aktif',
  'Pendamping Balita & Ibu Hamil',
  'Petugas Lapangan Cipondoh Indah',
  'Siap Melayani Warga di Posyandu',
  'Konsultasi Kesehatan & ILP',
  'Aktif Bertugas'
];

export function AccountProfile({session, client, refresh, friendlyError}: Props) {
  const metadata = session?.user.user_metadata || {};
  const localAvatar = session ? localStorage.getItem('darabaru_avatar_' + session.user.id) : null;
  const [displayName, setDisplayName] = useState<string>(metadata.display_name || '');
  const [phone, setPhone] = useState<string>(metadata.phone_number || metadata.phone || '');
  const [about, setAbout] = useState<string>(metadata.about || 'Kader Posyandu Kasih Ibu RW 07');
  const [avatarUrl, setAvatarUrl] = useState<string>(localAvatar || (metadata.avatar_url && !metadata.avatar_url.startsWith('data:') ? metadata.avatar_url : ''));
  const [avatarBlob, setAvatarBlob] = useState<Blob | null>(null);
  const [avatarSizeKb, setAvatarSizeKb] = useState<number | null>(null);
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
      const local = localStorage.getItem('darabaru_avatar_' + session.user.id);
      if (local) {
        setAvatarUrl(local);
      } else if (meta.avatar_url) {
        setAvatarUrl(meta.avatar_url);
      }
    }
  }, [session]);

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

      // 1. Update Supabase Auth user_metadata with safe URL (no oversized base64)
      const safeUrlForMeta = finalAvatarUrl && !finalAvatarUrl.startsWith('data:') ? finalAvatarUrl : null;
      const {error: authErr} = await client.auth.updateUser({
        data: {
          display_name: displayName.trim(),
          phone_number: phone.trim(),
          about: about.trim(),
          avatar_url: safeUrlForMeta
        }
      });
      if (authErr) throw authErr;

      // 2. Sync to posyandu_kader_members & household_members
      await client.rpc('update_my_profile', {
        p_display_name: displayName.trim(),
        p_phone: phone.trim(),
        p_about: about.trim(),
        p_avatar_url: safeUrlForMeta || finalAvatarUrl || null
      });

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
    const name = displayName.trim() || session?.user.email || 'Kader';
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
              Nama ini akan ditampilkan pada laporan posyandu dan dapat dilihat oleh rekan kader maupun warga.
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
              Nomor aktif WhatsApp Anda untuk koordinasi posyandu dan komunikasi layanan warga.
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
            <div className="profile-chips-wrap">
              {STATUS_PRESETS.map((preset) => (
                <button
                  key={preset}
                  type="button"
                  className={`profile-chip-btn ${about === preset ? 'active' : ''}`}
                  onClick={() => setAbout(preset)}
                >
                  {preset}
                </button>
              ))}
            </div>
          </div>

          {/* Field 4: Wilayah Penugasan Posyandu */}
          <div className="profile-posyandu-dock">
            <div className="profile-posyandu-dock-top">
              <span className="profile-posyandu-tag">Kader Resmi</span>
            </div>
            <strong>Posyandu Kasih Ibu RW 07</strong>
            <p>Kelurahan Cipondoh Indah · Kecamatan Cipondoh · Kota Tangerang</p>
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

          <button type="submit" className="profile-submit-btn" disabled={busy}>
            {busy ? 'Menyimpan Profil…' : 'Simpan Perubahan Profil'}
          </button>
        </div>
      </form>
    </div>
  );
}
