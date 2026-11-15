import {useIdentityOptions} from './identity-options';
import {useEffect, useRef, useState, type FormEvent, type ReactNode} from 'react';
import {Link} from 'react-router-dom';
import type {Session, SupabaseClient} from '@supabase/supabase-js';
import {
  ArrowRight, Award, Camera, CheckCircle2, ChevronLeft, ChevronRight,
  ClipboardCheck, FileText, Files, Gift, Image as ImageIcon,
  Lock, LogOut, Mail, MapPin, MessageSquare, Phone, QrCode,
  ShieldCheck, Stethoscope, Trash2, User, UserRound, AlertCircle, Info
} from 'lucide-react';
import {buildCrossPortalUrl} from './components/RoleModeSwitcher';
import './AccountProfile.css';

type Registration = {
  id: string;
  owner_user_id: string;
  full_name: string;
  person_type: 'adult' | 'child';
  guardian_name: string | null;
  contact_phone: string;
  visit_address: string;
  area_code: string;
  status: 'pending' | 'assigned' | 'needs_correction' | 'verified';
  decision_note: string | null;
  identity_confirmed_at: string | null;
  created_at: string;
};

type Claim = {
  id: string;
  citizen_user_id: string;
  program_id: string;
  status: string;
  created_at: string;
  eligibility_reason: string | null;
};

type Program = {
  id: string;
  title: string;
  benefit_description: string;
  status: string;
  total_quota: number;
  reserved_quota: number;
  fulfilled_quota: number;
  target_audience?: 'warga' | 'kader';
  claim_scope?: 'per_user' | 'per_household';
};

type Props = {
  session: Session | null;
  client: SupabaseClient | null;
  refresh: () => Promise<void>;
  friendlyError: (err: unknown) => string;
  initialView?: ActiveView;
  registrations?: Registration[];
  claims?: Claim[];
  programs?: Program[];
  statusComponent?: ReactNode;
  qrComponent?: ReactNode;
  isKader?: boolean;
  isAdmin?: boolean;
  currentPortal?: string;
};

type ActiveView = 'menu' | 'profile' | 'identity' | 'security' | 'status' | 'claims' | 'qr' | 'certificate';
type SecurityStep = 'password' | 'otp';

export function AccountProfile({
  session,
  client,
  refresh,
  friendlyError,
  initialView = 'menu',
  registrations = [],
  claims = [],
  programs = [],
  statusComponent,
  qrComponent,
  isKader = false,
  isAdmin = false,
  currentPortal = 'warga'
}: Props) {
  const metadata = session?.user.user_metadata || {};
  const localAvatar = session ? localStorage.getItem('darabaru_avatar_' + session.user.id) : null;
  const options = useIdentityOptions(client);

  const [view, setView] = useState<ActiveView>(initialView);
  const [toast, setToast] = useState<string>('');

  // 1. Profil Dasar State
  const [displayName, setDisplayName] = useState<string>(metadata.display_name || '');
  const [phone, setPhone] = useState<string>(metadata.phone_number || metadata.phone || '');
  const [about, setAbout] = useState<string>(metadata.about || '');
  const [avatarUrl, setAvatarUrl] = useState<string>(localAvatar || (metadata.avatar_url && !metadata.avatar_url.startsWith('data:') ? metadata.avatar_url : ''));
  const [avatarBlob, setAvatarBlob] = useState<Blob | null>(null);
  const [avatarSizeKb, setAvatarSizeKb] = useState<number | null>(null);

  // 2. Data Identitas Kependudukan (Dukcapil)
  const [identityLoaded, setIdentityLoaded] = useState(false);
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

  // Berkas & Persetujuan
  const [ktpPhotoUrl, setKtpPhotoUrl] = useState<string>(metadata.ktp_photo_url || '');
  const [dataConsent, setDataConsent] = useState<boolean>(false);

  // 3. Keamanan & Kata Sandi
  const [securityStep, setSecurityStep] = useState<SecurityStep>('password');
  const [newPassword, setNewPassword] = useState('');
  const [confirmPassword, setConfirmPassword] = useState('');
  const [otpCode, setOtpCode] = useState('');
  const [resendSeconds, setResendSeconds] = useState(0);

  // Loading & Error States
  const [busy, setBusy] = useState<boolean>(false);
  const [errorMessage, setErrorMessage] = useState<string>('');

  const fileInputRef = useRef<HTMLInputElement>(null);
  const cameraInputRef = useRef<HTMLInputElement>(null);
  const ktpFileInputRef = useRef<HTMLInputElement>(null);
  const ktpCameraInputRef = useRef<HTMLInputElement>(null);

  // Sync session metadata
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

  // Resend OTP countdown timer
  useEffect(() => {
    if (resendSeconds <= 0) return;
    const timer = window.setTimeout(() => setResendSeconds(s => s - 1), 1000);
    return () => window.clearTimeout(timer);
  }, [resendSeconds]);

  // Lazy load Dukcapil identity on mount or when opening identity/menu
  useEffect(() => {
    let active = true;
    if (client && session && !identityLoaded) {
      client.rpc('get_my_identity').then(({data, error}) => {
        if (!active || error) return;
        setIdentityLoaded(true);
        setNik(data?.nik ?? '');
        setKkNumber(data?.kk_number ?? '');
        setBirthPlace(data?.birth_place ?? '');
        setBirthDate(data?.birth_date ?? '');
        setGender(data?.gender ?? '');
        setReligion(data?.religion ?? '');
        setBloodType(data?.blood_type ?? '');
        setMaritalStatus(data?.marital_status ?? '');
        setOccupation(data?.occupation ?? '');
        setAddressKtp(data?.address_ktp ?? '');
      });
    }
    return () => { active = false; };
  }, [client, session, identityLoaded]);

  // WhatsApp Link Helper
  const getWaLink = (raw: string) => {
    let clean = raw.replace(/\D/g, '');
    if (clean.startsWith('0')) {
      clean = '62' + clean.slice(1);
    } else if (!clean.startsWith('62') && clean.length > 8) {
      clean = '62' + clean;
    }
    return `https://wa.me/${clean}`;
  };

  // Image Processing for Avatar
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
        const cropSize = Math.min(img.width, img.height);
        const sx = (img.width - cropSize) / 2;
        const sy = (img.height - cropSize) / 2;
        const TARGET_SIZE = 640;
        canvas.width = TARGET_SIZE;
        canvas.height = TARGET_SIZE;
        const ctx = canvas.getContext('2d');
        if (ctx) {
          ctx.imageSmoothingEnabled = true;
          ctx.imageSmoothingQuality = 'high';
          ctx.drawImage(img, sx, sy, cropSize, cropSize, 0, 0, TARGET_SIZE, TARGET_SIZE);
          let quality = 0.85;
          let compressed = canvas.toDataURL('image/jpeg', quality);
          let bytes = Math.round((compressed.length * 3) / 4);
          while (bytes > 290 * 1024 && quality > 0.35) {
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

  const removeAvatar = () => {
    setAvatarUrl('');
    setAvatarSizeKb(null);
    setAvatarBlob(null);
    if (session) {
      try { localStorage.removeItem('darabaru_avatar_' + session.user.id); } catch (_) {}
    }
  };

  const getInitials = () => {
    const name = displayName.trim() || session?.user.email || 'Warga';
    const parts = name.split(/\s+/);
    if (parts.length >= 2) {
      return (parts[0][0] + parts[1][0]).toUpperCase();
    }
    return name.slice(0, 2).toUpperCase();
  };

  // SAVE 1: Profil Akun
  const handleSaveProfile = async (e: FormEvent) => {
    e.preventDefault();
    if (!client || !session) return;
    setBusy(true);
    setErrorMessage('');
    try {
      let finalAvatarUrl = avatarUrl;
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
        }
      }

      if (finalAvatarUrl) {
        try { localStorage.setItem('darabaru_avatar_' + session.user.id, finalAvatarUrl); } catch (_) {}
      }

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

      const {error: profileError} = await client.rpc('update_my_profile', {
        p_display_name: displayName.trim(),
        p_phone: phone.trim(),
        p_about: about.trim(),
        p_avatar_url: safeUrlForMeta || finalAvatarUrl || null
      });
      if (profileError) throw profileError;

      await client.auth.refreshSession();
      await refresh();
      setToast('Profil berhasil disimpan!');
      setTimeout(() => setToast(''), 3500);
      setView('menu');
    } catch (err) {
      setErrorMessage(friendlyError(err));
    } finally {
      setBusy(false);
    }
  };

  // SAVE 2: Data Kependudukan Sesuai KTP
  const handleSaveIdentity = async (e: FormEvent) => {
    e.preventDefault();
    if (!client || !session) return;
    if (nik.trim().length !== 16 || !/^\d{16}$/.test(nik.trim())) {
      setErrorMessage('Nomor Induk Kependudukan (NIK) wajib diisi tepat 16 digit angka!');
      return;
    }
    if (!dataConsent) {
      setErrorMessage('Mohon centang persetujuan penyerahan data untuk melanjutkan.');
      return;
    }

    setBusy(true);
    setErrorMessage('');
    try {
      const {error: identityError} = await client.rpc('save_my_identity', {
        p_data: {
          nik: nik.trim(),
          kk_number: kkNumber.trim(),
          birth_place: birthPlace.trim(),
          birth_date: birthDate,
          gender,
          religion,
          blood_type: bloodType,
          marital_status: maritalStatus,
          occupation: occupation.trim(),
          address_ktp: addressKtp.trim()
        }
      });
      if (identityError) throw identityError;

      if (ktpPhotoUrl) {
        await client.auth.updateUser({
          data: { ktp_photo_url: ktpPhotoUrl }
        });
      }

      await refresh();
      window.dispatchEvent(new Event('identity-updated'));
      setToast('Data kependudukan berhasil disimpan!');
      setTimeout(() => setToast(''), 3500);
      setView('menu');
    } catch (err) {
      setErrorMessage(friendlyError(err));
    } finally {
      setBusy(false);
    }
  };

  // SECURITY 1: Kirim OTP setelah input password 2x
  const handleRequestPasswordOtp = async (e: FormEvent) => {
    e.preventDefault();
    if (!client || !session?.user.email) return;
    if (newPassword.length < 10) {
      setErrorMessage('Kata sandi baru minimal 10 karakter!');
      return;
    }
    if (newPassword !== confirmPassword) {
      setErrorMessage('Konfirmasi kata sandi tidak cocok. Harap periksa kembali.');
      return;
    }

    setBusy(true);
    setErrorMessage('');
    try {
      const email = session.user.email;
      const { error } = await client.auth.signInWithOtp({
        email,
        options: { shouldCreateUser: false }
      });
      if (error) {
        const { error: resetErr } = await client.auth.resetPasswordForEmail(email);
        if (resetErr) throw resetErr;
      }
      setSecurityStep('otp');
      setResendSeconds(60);
    } catch (err) {
      setErrorMessage(friendlyError(err));
    } finally {
      setBusy(false);
    }
  };

  // Resend OTP
  const handleResendOtp = async () => {
    if (!client || !session?.user.email || resendSeconds > 0) return;
    setBusy(true);
    setErrorMessage('');
    try {
      const email = session.user.email;
      const { error } = await client.auth.signInWithOtp({
        email,
        options: { shouldCreateUser: false }
      });
      if (error) throw error;
      setResendSeconds(60);
      setToast('Kode OTP baru telah dikirimkan ke email.');
      setTimeout(() => setToast(''), 3000);
    } catch (err) {
      setErrorMessage(friendlyError(err));
    } finally {
      setBusy(false);
    }
  };

  // SECURITY 2: Verifikasi OTP, ganti kata sandi, logout otomatis
  const handleVerifyOtpAndChangePassword = async (e: FormEvent) => {
    e.preventDefault();
    if (!client || !session?.user.email) return;
    if (otpCode.trim().length !== 6) {
      setErrorMessage('Masukkan 6 digit kode OTP verifikasi!');
      return;
    }

    setBusy(true);
    setErrorMessage('');
    try {
      const email = session.user.email;
      let verifyOk = false;
      const { error: otpErr } = await client.auth.verifyOtp({
        email,
        token: otpCode.trim(),
        type: 'email'
      });

      if (!otpErr) {
        verifyOk = true;
      } else {
        const { error: recErr } = await client.auth.verifyOtp({
          email,
          token: otpCode.trim(),
          type: 'recovery'
        });
        if (!recErr) verifyOk = true;
      }

      if (!verifyOk) {
        throw new Error('Kode OTP salah atau kedaluwarsa. Periksa email Anda.');
      }

      const { error: updateErr } = await client.auth.updateUser({
        password: newPassword
      });
      if (updateErr) throw updateErr;

      // Otomatis logout & redirect login ulang
      await client.auth.signOut();
      window.location.href = '/masuk?sukses=kata_sandi_diperbarui';
    } catch (err) {
      setErrorMessage(friendlyError(err));
    } finally {
      setBusy(false);
    }
  };

  // Logout handler
  const handleLogout = async () => {
    if (!client) return;
    if (window.confirm('Apakah Anda yakin ingin keluar dari akun?')) {
      await client.auth.signOut();
      window.location.href = '/masuk';
    }
  };

  const handleSwitchToKader = () => {
    if (!session) return;
    const targetMode = currentPortal === 'kader' ? 'warga' : 'kader';
    const url = buildCrossPortalUrl(targetMode as any, session);
    window.location.href = url;
  };

  const hasAssigned = registrations.some(r => r.status === 'assigned' && !r.identity_confirmed_at);

  return (
    <div className="account-hub">
      {toast ? (
        <div className="account-toast-alert">
          <CheckCircle2 size={18} />
          <span>{toast}</span>
        </div>
      ) : null}

      {/* =========================================================================
          VIEW 1: MENU UTAMA
          ========================================================================= */}
      {view === 'menu' && (
        <div className="account-menu-view">
          {/* HEADER PROFIL: Clickable Top Card with Integrated Role Switch (Gojek-Style) */}
          <div className="account-user-card-container">
            <button
              type="button"
              className="account-user-card account-user-card-clickable"
              onClick={() => { setErrorMessage(''); setView('profile'); }}
            >
              <div className="account-avatar-wrap">
                {avatarUrl ? (
                  <img src={avatarUrl} alt="Avatar" className="account-avatar-img" />
                ) : (
                  <div className="account-avatar-placeholder">{getInitials()}</div>
                )}
              </div>
              <div className="account-user-info">
                <h2>{displayName || 'Warga DaraBaru'}</h2>
                <span className="account-user-phone-sub">{phone || 'Atur nomor WhatsApp & profil'}</span>
                <div className="account-badge-row">
                  <span className="account-user-badge">
                    {currentPortal === 'kader' ? 'Kader Aktif' : 'Warga Terdaftar'}
                  </span>
                  {isKader && (
                    <span className="account-role-tag">
                      <Stethoscope size={11} strokeWidth={2.4}/> 2-Role
                    </span>
                  )}
                </div>
              </div>
              <ChevronRight size={18} className="account-row-chevron" />
            </button>

            {/* Gambar 1 & Gambar 2 Integration: Role Switch Strip (Gojek Driver / Mode Switch) */}
            {isKader && (
              <div
                className="account-kader-switch-row"
                role="button"
                tabIndex={0}
                onClick={handleSwitchToKader}
                onKeyDown={(e) => { if (e.key === 'Enter' || e.key === ' ') handleSwitchToKader(); }}
                aria-label={currentPortal === 'kader' ? "Beralih ke Akun Warga" : "Beralih ke Portal Kader Lapangan"}
              >
                <div className="kader-switch-row-left">
                  <div className="kader-switch-icon-box">
                    <Stethoscope size={17} strokeWidth={2.3} />
                  </div>
                  <div className="kader-switch-row-text">
                    <strong>
                      {currentPortal === 'kader' ? 'Kembali ke Akun Warga' : 'Beralih ke Mode Kader'}
                    </strong>
                    <small>
                      {currentPortal === 'kader' ? 'Lihat layanan & bantuan warga' : 'Akses tugas verifikasi & Posyandu'}
                    </small>
                  </div>
                </div>
                <span className="kader-switch-arrow-pill">
                  <span>{currentPortal === 'kader' ? 'Buka Warga' : 'Buka Kader'}</span>
                  <ChevronRight size={13} strokeWidth={2.5} />
                </span>
              </div>
            )}
          </div>

          {/* CARD 1: INFORMASI DETAIL (Email & Alamat Domisili KTP) */}
          <div className="account-grouped-card">
            <div className="account-group-row static">
              <div className="account-icon-box">
                <Mail size={17} strokeWidth={1.8} />
              </div>
              <div className="account-row-content">
                <span className="account-row-label">Email Akun Terdaftar</span>
                <strong className="account-row-value">{session?.user.email}</strong>
              </div>
            </div>

            <div className="account-inset-divider" />

            <button
              type="button"
              className="account-group-row"
              onClick={() => { setErrorMessage(''); setView('identity'); }}
            >
              <div className="account-icon-box">
                <MapPin size={17} strokeWidth={1.8} />
              </div>
              <div className="account-row-content">
                <span className="account-row-label">Alamat Domisili KTP</span>
                <strong className="account-row-value">
                  {addressKtp ? (addressKtp.length > 30 ? addressKtp.slice(0, 30) + '...' : addressKtp) : 'Atur alamat KTP'}
                </strong>
              </div>
              <ChevronRight size={16} className="account-row-chevron" />
            </button>
          </div>

          {/* SECTION 2: DOKUMEN KEPENDUDUKAN & QR (3 Kartu Horizontal) */}
          <div className="account-section-header">
            <span>DOKUMEN SAYA</span>
          </div>
          <div className="account-doc-grid">
            <button
              type="button"
              className="account-doc-card"
              onClick={() => { setErrorMessage(''); setView('identity'); }}
            >
              <div className="account-doc-icon-wrap">
                <FileText size={20} strokeWidth={1.8} />
              </div>
              <strong className="account-doc-title">e-KTP (NIK)</strong>
              <span className="account-doc-sub">
                {nik ? (nik.slice(0, 4) + '******' + nik.slice(12)) : 'Belum diisi'}
              </span>
            </button>

            <button
              type="button"
              className="account-doc-card"
              onClick={() => { setErrorMessage(''); setView('certificate'); }}
            >
              <div className="account-doc-icon-wrap">
                <Award size={20} strokeWidth={1.8} />
              </div>
              <strong className="account-doc-title">E-Certificate</strong>
              <span className="account-doc-sub">
                Belum ada
              </span>
            </button>

            <button
              type="button"
              className="account-doc-card highlight"
              onClick={() => { setErrorMessage(''); setView('qr'); }}
            >
              <div className="account-doc-icon-wrap">
                <QrCode size={20} strokeWidth={1.8} />
              </div>
              <strong className="account-doc-title">QR Verifikasi</strong>
              <span className="account-doc-sub">
                {hasAssigned ? 'Siap Ditunjukkan' : 'Belum Aktif'}
              </span>
            </button>
          </div>

          {/* SECTION 3: LAYANAN & AKTIVITAS */}
          <div className="account-section-header">
            <span>LAYANAN &amp; AKTIVITAS</span>
          </div>
          <div className="account-grouped-card">
            <button
              type="button"
              className="account-group-row"
              onClick={() => { setErrorMessage(''); setView('status'); }}
            >
              <div className="account-icon-box">
                <ClipboardCheck size={17} strokeWidth={1.8} />
              </div>
              <div className="account-row-content">
                <strong className="account-row-title">Status Pendaftaran Warga</strong>
                <span className="account-row-desc">Pantau status verifikasi dan jadwal kader</span>
              </div>
              <ChevronRight size={16} className="account-row-chevron" />
            </button>

            <div className="account-inset-divider" />

            <button
              type="button"
              className="account-group-row"
              onClick={() => { setErrorMessage(''); setView('claims'); }}
            >
              <div className="account-icon-box">
                <Gift size={17} strokeWidth={1.8} />
              </div>
              <div className="account-row-content">
                <strong className="account-row-title">Riwayat Klaim Bantuan</strong>
                <span className="account-row-desc">Daftar pengajuan sembako dan bantuan program</span>
              </div>
              <ChevronRight size={16} className="account-row-chevron" />
            </button>
          </div>

          {/* SECTION 4: KEAMANAN & PENGATURAN AKUN */}
          <div className="account-section-header">
            <span>KEAMANAN &amp; AKUN</span>
          </div>
          <div className="account-grouped-card">
            <button
              type="button"
              className="account-group-row"
              onClick={() => {
                setErrorMessage('');
                setSecurityStep('password');
                setNewPassword('');
                setConfirmPassword('');
                setOtpCode('');
                setView('security');
              }}
            >
              <div className="account-icon-box">
                <Lock size={17} strokeWidth={1.8} />
              </div>
              <div className="account-row-content">
                <strong className="account-row-title">Kata Sandi Akun</strong>
                <span className="account-row-desc">Perbarui kata sandi dengan verifikasi OTP</span>
              </div>
              <ChevronRight size={16} className="account-row-chevron" />
            </button>

            <div className="account-inset-divider" />

            <Link to="/privasi" className="account-group-row">
              <div className="account-icon-box">
                <ShieldCheck size={17} strokeWidth={1.8} />
              </div>
              <div className="account-row-content">
                <strong className="account-row-title">Kebijakan Privasi Data</strong>
                <span className="account-row-desc">Pemberitahuan privasi data warga</span>
              </div>
              <ChevronRight size={16} className="account-row-chevron" />
            </Link>

            <div className="account-inset-divider" />

            <button
              type="button"
              className="account-group-row danger"
              onClick={handleLogout}
            >
              <div className="account-icon-box danger">
                <LogOut size={17} strokeWidth={1.8} />
              </div>
              <div className="account-row-content">
                <strong className="account-row-title danger-text">Keluar Akun</strong>
                <span className="account-row-desc">Akhiri sesi di perangkat ini</span>
              </div>
              <ChevronRight size={16} className="account-row-chevron" />
            </button>
          </div>
        </div>
      )}

      {/* =========================================================================
          VIEW 2: SUBVIEW KELOLA PROFIL
          ========================================================================= */}
      {view === 'profile' && (
        <div className="account-subview">
          <div className="account-subview-header">
            <button
              type="button"
              className="account-clean-back-btn"
              onClick={() => { setErrorMessage(''); setView('menu'); }}
              aria-label="Kembali"
              title="Kembali"
            >
              <ChevronLeft size={22} strokeWidth={2.2} />
            </button>
            <h3>Kelola Profil</h3>
          </div>

          {errorMessage ? (
            <div className="account-error-alert">
              <AlertCircle size={16} />
              <span>{errorMessage}</span>
            </div>
          ) : null}

          <form onSubmit={handleSaveProfile} className="account-form">
            <div className="account-avatar-edit-box">
              <div
                className="account-avatar-large-wrap"
                onClick={() => fileInputRef.current?.click()}
                title="Ganti foto profil"
              >
                {avatarUrl ? (
                  <img src={avatarUrl} alt="Foto Profil" className="account-avatar-large-img" />
                ) : (
                  <div className="account-avatar-large-placeholder">{getInitials()}</div>
                )}
                <div className="account-camera-badge">
                  <Camera size={14} />
                </div>
              </div>

              <div className="account-avatar-btn-row">
                <button
                  type="button"
                  className="account-mini-btn"
                  onClick={() => cameraInputRef.current?.click()}
                >
                  <Camera size={13} /> Kamera
                </button>
                <button
                  type="button"
                  className="account-mini-btn"
                  onClick={() => fileInputRef.current?.click()}
                >
                  <ImageIcon size={13} /> Galeri
                </button>
                {avatarUrl ? (
                  <button
                    type="button"
                    className="account-mini-btn danger"
                    onClick={removeAvatar}
                  >
                    <Trash2 size={13} /> Hapus
                  </button>
                ) : null}
              </div>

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

            <div className="account-field">
              <label>Nama Lengkap</label>
              <input
                type="text"
                required
                className="account-input"
                value={displayName}
                onChange={(e) => setDisplayName(e.target.value)}
                placeholder="Nama Anda"
              />
            </div>

            <div className="account-field">
              <label>Nomor WhatsApp</label>
              <div className="account-phone-row">
                <input
                  type="tel"
                  required
                  className="account-input"
                  value={phone}
                  onChange={(e) => setPhone(e.target.value)}
                  placeholder="08xxxxxxxxxx"
                />
                {phone.trim().length >= 8 ? (
                  <a
                    href={getWaLink(phone)}
                    target="_blank"
                    rel="noopener noreferrer"
                    className="account-wa-btn"
                  >
                    <MessageSquare size={15} /> Chat WA
                  </a>
                ) : null}
              </div>
            </div>

            <div className="account-field">
              <label>Info &amp; Bio Profil</label>
              <input
                type="text"
                maxLength={100}
                className="account-input"
                value={about}
                onChange={(e) => setAbout(e.target.value)}
                placeholder="Status singkat profil Anda..."
              />
            </div>

            <button type="submit" className="account-submit-btn" disabled={busy}>
              {busy ? 'Menyimpan...' : 'Simpan Perubahan'}
            </button>
          </form>
        </div>
      )}

      {/* =========================================================================
          VIEW 3: SUBVIEW DATA KEPENDUDUKAN (KTP & KK)
          ========================================================================= */}
      {view === 'identity' && (
        <div className="account-subview">
          <div className="account-subview-header">
            <button
              type="button"
              className="account-clean-back-btn"
              onClick={() => { setErrorMessage(''); setView('menu'); }}
              aria-label="Kembali"
              title="Kembali"
            >
              <ChevronLeft size={22} strokeWidth={2.2} />
            </button>
            <h3>Data Kependudukan (KTP &amp; KK)</h3>
          </div>

          {errorMessage ? (
            <div className="account-error-alert">
              <AlertCircle size={16} />
              <span>{errorMessage}</span>
            </div>
          ) : null}

          <form onSubmit={handleSaveIdentity} className="account-form">
            <div className="account-field">
              <label>Nomor Induk Kependudukan (NIK 16 Digit)</label>
              <input
                type="text"
                required
                pattern="[0-9]{16}"
                maxLength={16}
                className="account-input"
                value={nik}
                onChange={(e) => setNik(e.target.value)}
                placeholder="16 digit NIK"
              />
            </div>

            <div className="account-field">
              <label>Nomor Kartu Keluarga (No. KK 16 Digit)</label>
              <input
                type="text"
                required
                pattern="[0-9]{16}"
                maxLength={16}
                className="account-input"
                value={kkNumber}
                onChange={(e) => setKkNumber(e.target.value)}
                placeholder="16 digit nomor KK"
              />
            </div>

            <div className="account-grid-2">
              <div className="account-field">
                <label>Tempat Lahir</label>
                <input
                  type="text"
                  required
                  className="account-input"
                  value={birthPlace}
                  onChange={(e) => setBirthPlace(e.target.value)}
                  placeholder="Kota kelahiran"
                />
              </div>
              <div className="account-field">
                <label>Tanggal Lahir</label>
                <input
                  type="date"
                  required
                  className="account-input"
                  value={birthDate}
                  onChange={(e) => setBirthDate(e.target.value)}
                />
              </div>
            </div>

            <div className="account-grid-2">
              <div className="account-field">
                <label>Jenis Kelamin</label>
                <select
                  className="account-input"
                  value={gender}
                  onChange={(e) => setGender(e.target.value)}
                >
                  <option value="">Pilih</option>
                  {options.filter(o => o.category === 'gender').map(o => (
                    <option key={o.code} value={o.code}>{o.label}</option>
                  ))}
                </select>
              </div>
              <div className="account-field">
                <label>Golongan Darah</label>
                <select
                  className="account-input"
                  value={bloodType}
                  onChange={(e) => setBloodType(e.target.value)}
                >
                  <option value="">Pilih</option>
                  {options.filter(o => o.category === 'blood').map(o => (
                    <option key={o.code} value={o.code}>{o.label}</option>
                  ))}
                </select>
              </div>
            </div>

            <div className="account-grid-2">
              <div className="account-field">
                <label>Agama</label>
                <select
                  className="account-input"
                  value={religion}
                  onChange={(e) => setReligion(e.target.value)}
                >
                  <option value="">Pilih</option>
                  {options.filter(o => o.category === 'religion').map(o => (
                    <option key={o.code} value={o.code}>{o.label}</option>
                  ))}
                </select>
              </div>
              <div className="account-field">
                <label>Status Perkawinan</label>
                <select
                  className="account-input"
                  value={maritalStatus}
                  onChange={(e) => setMaritalStatus(e.target.value)}
                >
                  <option value="">Pilih</option>
                  {options.filter(o => o.category === 'marital').map(o => (
                    <option key={o.code} value={o.code}>{o.label}</option>
                  ))}
                </select>
              </div>
            </div>

            <div className="account-field">
              <label>Pekerjaan</label>
              <input
                type="text"
                className="account-input"
                value={occupation}
                onChange={(e) => setOccupation(e.target.value)}
                placeholder="Pekerjaan saat ini"
              />
            </div>

            <div className="account-field">
              <label>Alamat Lengkap Sesuai KTP</label>
              <input
                type="text"
                required
                className="account-input"
                value={addressKtp}
                onChange={(e) => setAddressKtp(e.target.value)}
                placeholder="Alamat domisili KTP"
              />
            </div>

            {/* UNGGAH BERKAS */}
            <div className="account-upload-box">
              <span className="account-upload-title">Unggah Berkas</span>
              <div className="account-upload-btn-row">
                <button
                  type="button"
                  className="account-action-pill"
                  onClick={() => ktpCameraInputRef.current?.click()}
                >
                  <Camera size={14} /> Buka Kamera
                </button>
                <button
                  type="button"
                  className="account-action-pill"
                  onClick={() => ktpFileInputRef.current?.click()}
                >
                  <ImageIcon size={14} /> Pilih dari Galeri
                </button>
              </div>

              {ktpPhotoUrl && (
                <div className="account-preview-wrap">
                  <img src={ktpPhotoUrl} alt="Berkas KTP" className="account-preview-img" />
                  <span className="account-preview-tag">Berkas Terlampir</span>
                </div>
              )}

              <input
                ref={ktpFileInputRef}
                type="file"
                accept="image/*"
                style={{display: 'none'}}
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
                style={{display: 'none'}}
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

            {/* CHECKBOX PERSETUJUAN */}
            <div className="account-consent-row">
              <label className="account-consent-label">
                <input
                  type="checkbox"
                  required
                  className="account-checkbox"
                  checked={dataConsent}
                  onChange={(e) => setDataConsent(e.target.checked)}
                />
                <span>Saya menyetujui penyerahan data profil di atas untuk verifikasi layanan warga &amp; Posyandu.</span>
              </label>
            </div>

            <button type="submit" className="account-submit-btn" disabled={busy}>
              {busy ? 'Menyimpan Data...' : 'Simpan Data Kependudukan'}
            </button>
          </form>
        </div>
      )}

      {/* =========================================================================
          VIEW 4: SUBVIEW KEAMANAN & KATA SANDI (Slide OTP)
          ========================================================================= */}
      {view === 'security' && (
        <div className="account-subview">
          <div className="account-subview-header">
            <button
              type="button"
              className="account-clean-back-btn"
              onClick={() => { setErrorMessage(''); setView('menu'); }}
              aria-label="Kembali"
              title="Kembali"
            >
              <ChevronLeft size={22} strokeWidth={2.2} />
            </button>
            <h3>Kata Sandi &amp; Keamanan</h3>
          </div>

          {errorMessage ? (
            <div className="account-error-alert">
              <AlertCircle size={16} />
              <span>{errorMessage}</span>
            </div>
          ) : null}

          {securityStep === 'password' && (
            <form onSubmit={handleRequestPasswordOtp} className="account-form">
              <p className="account-step-info">
                Masukkan kata sandi baru Anda. Kode OTP verifikasi akan dikirimkan ke email terdaftar untuk mengonfirmasi perubahan.
              </p>

              <div className="account-field">
                <label>Kata Sandi Baru</label>
                <input
                  type="password"
                  required
                  minLength={10}
                  className="account-input"
                  value={newPassword}
                  onChange={(e) => setNewPassword(e.target.value)}
                  placeholder="Minimal 10 karakter"
                />
              </div>

              <div className="account-field">
                <label>Ulangi Kata Sandi Baru</label>
                <input
                  type="password"
                  required
                  minLength={10}
                  className="account-input"
                  value={confirmPassword}
                  onChange={(e) => setConfirmPassword(e.target.value)}
                  placeholder="Ketik ulang kata sandi baru"
                />
              </div>

              <button type="submit" className="account-submit-btn" disabled={busy}>
                {busy ? 'Mengirim OTP...' : 'Lanjut & Kirim OTP ke Email'} <ArrowRight size={16} />
              </button>
            </form>
          )}

          {securityStep === 'otp' && (
            <form onSubmit={handleVerifyOtpAndChangePassword} className="account-form account-otp-slide-in">
              <p className="account-step-info">
                Kode verifikasi OTP 6 digit telah dikirimkan ke: <strong>{session?.user.email}</strong>.
              </p>

              <div className="account-field">
                <label>Kode OTP (6 Digit)</label>
                <input
                  type="text"
                  required
                  inputMode="numeric"
                  pattern="[0-9]{6}"
                  maxLength={6}
                  className="account-input account-otp-input"
                  value={otpCode}
                  onChange={(e) => setOtpCode(e.target.value.replace(/\D/g, ''))}
                  placeholder="123456"
                />
              </div>

              <div className="account-resend-row">
                <button
                  type="button"
                  className="account-text-btn"
                  disabled={busy || resendSeconds > 0}
                  onClick={handleResendOtp}
                >
                  {resendSeconds > 0 ? `Kirim ulang OTP dalam ${resendSeconds}s` : 'Kirim Ulang OTP'}
                </button>
              </div>

              <button type="submit" className="account-submit-btn" disabled={busy || otpCode.length !== 6}>
                {busy ? 'Memverifikasi...' : 'Verifikasi & Perbarui Kata Sandi'}
              </button>
            </form>
          )}
        </div>
      )}

      {/* =========================================================================
          VIEW 5: SUBVIEW STATUS PENDAFTARAN WARGA
          ========================================================================= */}
      {view === 'status' && (
        <div className="account-subview">
          <div className="account-subview-header">
            <button
              type="button"
              className="account-clean-back-btn"
              onClick={() => { setErrorMessage(''); setView('menu'); }}
              aria-label="Kembali"
              title="Kembali"
            >
              <ChevronLeft size={22} strokeWidth={2.2} />
            </button>
            <h3>Status Pendaftaran Warga</h3>
          </div>
          {statusComponent}
        </div>
      )}

      {/* =========================================================================
          VIEW 6: SUBVIEW KODE QR VERIFIKASI
          ========================================================================= */}
      {view === 'qr' && (
        <div className="account-subview">
          <div className="account-subview-header">
            <button
              type="button"
              className="account-clean-back-btn"
              onClick={() => { setErrorMessage(''); setView('menu'); }}
              aria-label="Kembali"
              title="Kembali"
            >
              <ChevronLeft size={22} strokeWidth={2.2} />
            </button>
            <h3>Kode QR Verifikasi</h3>
          </div>
          {qrComponent}
        </div>
      )}

      {/* =========================================================================
          VIEW 7: SUBVIEW RIWAYAT KLAIM BANTUAN
          ========================================================================= */}
      {view === 'claims' && (
        <div className="account-subview">
          <div className="account-subview-header">
            <button
              type="button"
              className="account-clean-back-btn"
              onClick={() => { setErrorMessage(''); setView('menu'); }}
              aria-label="Kembali"
              title="Kembali"
            >
              <ChevronLeft size={22} strokeWidth={2.2} />
            </button>
            <h3>Riwayat Klaim Bantuan</h3>
          </div>

          {claims.length > 0 ? (
            <div className="case-list">
              {claims.map(claim => {
                const prog = programs.find(p => p.id === claim.program_id);
                return (
                  <div className="surface status-card" key={claim.id}>
                    <div>
                      <span className="eyebrow">KLAIM BANTUAN</span>
                      <h2>{prog?.title ?? 'Program'}</h2>
                      <p>Diajukan pada {new Date(claim.created_at).toLocaleDateString('id-ID')}</p>
                    </div>
                    <span className="badge blue">{claim.status}</span>
                    {claim.eligibility_reason ? (
                      <div className="status-note"><Info size={16}/>{claim.eligibility_reason}</div>
                    ) : null}
                  </div>
                );
              })}
            </div>
          ) : (
            <div className="warga-claim-empty-compact">
              <p>Belum ada riwayat klaim bantuan aktif. <Link to="/warga/program">Lihat program</Link></p>
            </div>
          )}
        </div>
      )}

      {/* =========================================================================
          VIEW 8: SUBVIEW E-CERTIFICATE
          ========================================================================= */}
      {view === 'certificate' && (
        <div className="account-subview">
          <div className="account-subview-header">
            <button
              type="button"
              className="account-clean-back-btn"
              onClick={() => { setErrorMessage(''); setView('menu'); }}
              aria-label="Kembali"
              title="Kembali"
            >
              <ChevronLeft size={22} strokeWidth={2.2} />
            </button>
            <h3>E-Certificate</h3>
          </div>

          <div className="account-empty-card">
            <div className="account-empty-icon">
              <Award size={32} strokeWidth={1.8} />
            </div>
            <h4>Belum Ada E-Certificate</h4>
            <p>
              Setiap aktivitas posyandu, verifikasi data warga, atau keikutsertaan program bantuan yang Anda selesaikan akan menerbitkan e-certificate resmi digital di sini.
            </p>
          </div>
        </div>
      )}
    </div>
  );
}
