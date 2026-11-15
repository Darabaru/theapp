import React, { useEffect, useState, useRef, useCallback } from 'react';
import { Link } from 'react-router-dom';
import type { Session, SupabaseClient } from '@supabase/supabase-js';
import {
  ArrowLeft,
  Home,
  Users,
  Plus,
  CheckCircle2,
  AlertCircle,
  X,
  Sparkles,
  LayoutGrid,
  ShieldCheck
} from 'lucide-react';
import type {
  HouseholdData,
  FamilyMember,
  FamilyRequestItem,
  FamilySpace,
  FamilyNote
} from './family/types';
import {
  getFamilySpace,
  setFamilyNoteArchived,
  parseFamilyError
} from './family/familyApi';
import { FamilyCalendar } from './family/FamilyCalendar';
import { FamilyBoard } from './family/FamilyBoard';
import { FamilyFeed } from './family/FamilyFeed';
import { FamilyLockedFeatures } from './family/FamilyLockedFeatures';
import { FamilyAdministrativeSection } from './family/FamilyAdministrativeSection';
import { FamilyNoteEditorModal } from './family/FamilyNoteEditorModal';
import { FamilyNotesDrawer } from './family/FamilyNotesDrawer';
import './CitizenFamily.css';
import './family/FamilySpace.css';

interface CitizenFamilyProps {
  session: Session | null;
  client: SupabaseClient | null;
  friendlyError: (err: unknown) => string;
}

export function CitizenFamily({ session, client, friendlyError }: CitizenFamilyProps) {
  const [loading, setLoading] = useState(true);
  const [message, setMessage] = useState('');
  const [errorMessage, setErrorMessage] = useState('');

  // Household state
  const [household, setHousehold] = useState<HouseholdData | null>(null);
  const [members, setMembers] = useState<FamilyMember[]>([]);
  const [requests, setRequests] = useState<FamilyRequestItem[]>([]);
  const [activeTab, setActiveTab] = useState<'space' | 'admin'>('space');

  // Modals for empty state
  const [showHouseModal, setShowHouseModal] = useState(false);
  const [showJoinModal, setShowJoinModal] = useState(false);
  const [joinCode, setJoinCode] = useState('');
  const [busy, setBusy] = useState(false);

  // Form states for creating new house
  const [kkNumber, setKkNumber] = useState('');
  const [headName, setHeadName] = useState('');
  const [headNik, setHeadNik] = useState('');
  const [addressStreet, setAddressStreet] = useState('');
  const [rt, setRt] = useState('');
  const [rw, setRw] = useState('');
  const [subdistrict, setSubdistrict] = useState('');
  const [city, setCity] = useState('');
  const [district, setDistrict] = useState('');
  const [contactPhone, setContactPhone] = useState('');

  // Family Space state
  const [familySpace, setFamilySpace] = useState<FamilySpace | null>(null);
  const [showNoteEditor, setShowNoteEditor] = useState(false);
  const [editingNote, setEditingNote] = useState<FamilyNote | null>(null);
  const [showNotesDrawer, setShowNotesDrawer] = useState(false);
  const [locatedNote, setLocatedNote] = useState<FamilyNote | null>(null);

  const isMountedRef = useRef(true);

  // Fetch household foundation data
  const fetchHouseholdAndSpace = useCallback(
    async (isPolling = false) => {
      // Local preview fallback on port 6100 if no active session
      if (!session) {
        if (typeof window !== 'undefined' && window.location.port === '6100') {
          const now = new Date();
          const mockSpace: FamilySpace = {
            household_id: 'preview-home-001',
            board: { width: 4000, height: 4000 },
            notes: [
              {
                id: 'preview-note-1',
                household_id: 'preview-home-001',
                created_by: null,
                title: 'Titip Belanja Sore',
                body: 'Tolong belikan sayur bayam, telur 1 kg, dan buah pisang ya.',
                color: 'yellow',
                x: 0,
                y: 0,
                width: 240,
                height: 240,
                rotation: 0,
                layer: 1,
                content_revision: 1,
                expires_at: new Date(Date.now() + 86400000 * 3).toISOString(),
                archived_at: null,
                created_at: now.toISOString(),
                updated_at: now.toISOString()
              },
              {
                id: 'preview-note-2',
                household_id: 'preview-home-001',
                created_by: null,
                title: 'Jadwal Posyandu Balita',
                body: 'Hari Rabu jam 09:00 WIB di Posyandu Melati. Jangan lupa bawa KMS Rayyan!',
                color: 'mint',
                x: 0,
                y: 0,
                width: 240,
                height: 240,
                rotation: 0,
                layer: 2,
                content_revision: 1,
                expires_at: new Date(Date.now() + 86400000 * 7).toISOString(),
                archived_at: null,
                created_at: now.toISOString(),
                updated_at: now.toISOString()
              },
              {
                id: 'preview-note-3',
                household_id: 'preview-home-001',
                created_by: null,
                title: 'Makan Malam Bersama',
                body: 'Hari Sabtu kumpul keluarga di rumah kakek jam 18:30 WIB.',
                color: 'pink',
                x: 0,
                y: 0,
                width: 240,
                height: 240,
                rotation: 0,
                layer: 3,
                content_revision: 1,
                expires_at: null,
                archived_at: null,
                created_at: now.toISOString(),
                updated_at: now.toISOString()
              }
            ],
            events: [
              {
                id: 'preview-event-1',
                household_id: 'preview-home-001',
                created_by: null,
                title: 'Kumpul Warga RT 05',
                details: 'Pembahasan persiapan kerja bakti akhir bulan',
                location: 'Balai Warga RT 05',
                starts_at: new Date(now.getFullYear(), now.getMonth(), now.getDate(), 19, 30).toISOString(),
                ends_at: new Date(now.getFullYear(), now.getMonth(), now.getDate(), 21, 0).toISOString(),
                reminder_minutes: 30,
                revision: 1,
                cancelled_at: null,
                created_at: now.toISOString(),
                updated_at: now.toISOString()
              }
            ],
            features: [
              {
                code: 'makan_bareng',
                title: 'Makan Bareng',
                description: 'Rencanakan menu dan usulkan ide masakan bersama keluarga. Hadir di tahap berikutnya.',
                status: 'locked'
              }
            ]
          };

          const mockHouse: HouseholdData = {
            id: 'preview-home-001',
            is_owner: true,
            kk_number: '3671042001090001',
            household_code: 'HOUSE-PREVIEW',
            head_name: 'Budi Santoso',
            head_nik: '3671041508850001',
            address_street: 'Jl. Melati Indah No. 12',
            rt: '04',
            rw: '07',
            subdistrict: 'Cipondoh Indah',
            district: 'Cipondoh',
            city: 'Kota Tangerang',
            house_landmark: 'Pagar cat biru dekat pos ronda',
            contact_phone: '081299887766',
            status: 'verified_by_kader'
          };

          const mockMembers: FamilyMember[] = [
            {
              id: 'm1',
              household_id: 'preview-home-001',
              nik: '3671041508850001',
              full_name: 'Budi Santoso',
              relationship: 'kepala_keluarga',
              gender: 'L',
              birth_place: 'Tangerang',
              birth_date: '1985-08-15',
              blood_type: 'O',
              bpjs_number: '0001234567890',
              is_pregnant: false,
              is_disability: false,
              qr_token: 'QR-BUDI-3671041508850001'
            },
            {
              id: 'm2',
              household_id: 'preview-home-001',
              nik: '3671045209880002',
              full_name: 'Siti Aminah',
              relationship: 'istri',
              gender: 'P',
              birth_place: 'Jakarta',
              birth_date: '1988-09-12',
              blood_type: 'A',
              bpjs_number: '0001234567891',
              is_pregnant: false,
              is_disability: false,
              qr_token: 'QR-SITI-3671045209880002'
            },
            {
              id: 'm3',
              household_id: 'preview-home-001',
              nik: '3671041005230003',
              full_name: 'Rayyan Al-Fatih',
              relationship: 'anak',
              gender: 'L',
              birth_place: 'Tangerang',
              birth_date: '2023-05-10',
              blood_type: 'O',
              bpjs_number: null,
              is_pregnant: false,
              is_disability: false,
              qr_token: 'QR-RAYYAN-3671041005230003'
            }
          ];

          if (isMountedRef.current) {
            setHousehold(mockHouse);
            setMembers(mockMembers);
            setFamilySpace(mockSpace);
            setLoading(false);
          }
          return;
        }
        return;
      }

      if (!client) return;
      if (!isPolling) setLoading(true);

      try {
        const { data: houseData, error: houseErr } = await client.rpc('get_my_household');
        if (houseErr) throw houseErr;

        const inbox = await client.rpc('family_requests');
        if (inbox.error) throw inbox.error;
        if (isMountedRef.current) {
          setRequests(inbox.data ?? []);
        }

        if (houseData && houseData.has_household) {
          if (isMountedRef.current) {
            setHousehold(houseData.household);
            setMembers(houseData.members || []);
          }

          try {
            const space = await getFamilySpace(client);
            if (isMountedRef.current) {
              setFamilySpace(space);
            }
          } catch (spaceErr) {
            console.warn('Ruang keluarga space notice:', spaceErr);
          }
        } else {
          if (isMountedRef.current) {
            setHousehold(null);
            setMembers([]);
            setFamilySpace(null);
          }
        }
      } catch (err) {
        if (!isPolling && isMountedRef.current) {
          setErrorMessage(friendlyError(err));
        }
      } finally {
        if (!isPolling && isMountedRef.current) {
          setLoading(false);
        }
      }
    },
    [client, session, friendlyError]
  );

  useEffect(() => {
    isMountedRef.current = true;
    void fetchHouseholdAndSpace(false);

    const interval = setInterval(() => {
      if (document.visibilityState === 'visible') {
        void fetchHouseholdAndSpace(true);
      }
    }, 8000);

    return () => {
      isMountedRef.current = false;
      clearInterval(interval);
    };
  }, [fetchHouseholdAndSpace]);

  // House creation from empty state
  const handleSaveHouse = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!client) return;
    setBusy(true);
    try {
      const { error } = await client.rpc('save_household_address', {
        p_kk_number: kkNumber.trim(),
        p_head_name: headName.trim(),
        p_head_nik: headNik.trim(),
        p_address_street: addressStreet.trim(),
        p_city: city.trim(),
        p_rt: rt.trim(),
        p_rw: rw.trim(),
        p_subdistrict: subdistrict.trim(),
        p_district: district.trim(),
        p_house_landmark: '',
        p_contact_phone: contactPhone.trim(),
        p_posyandu_id: null
      });
      if (error) throw error;
      setShowHouseModal(false);
      setMessage('Rumah & Kartu Keluarga berhasil dibuat! Selamat datang di Ruang Keluarga.');
      window.dispatchEvent(new Event('identity-updated'));
      await fetchHouseholdAndSpace(false);
    } catch (err) {
      setErrorMessage(friendlyError(err));
    } finally {
      setBusy(false);
    }
  };

  const handleJoinHouse = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!client) return;
    setBusy(true);
    try {
      const { error } = await client.rpc('join_household_by_code', {
        p_code: joinCode.trim()
      });
      if (error) throw error;
      setShowJoinModal(false);
      setMessage('Permintaan bergabung telah dikirim. Menunggu persetujuan kepala keluarga.');
      await fetchHouseholdAndSpace(false);
    } catch (err) {
      setErrorMessage(friendlyError(err));
    } finally {
      setBusy(false);
    }
  };

  if (loading) {
    return (
      <div className="family-space-container" style={{ padding: '3rem 1rem', textAlign: 'center' }}>
        <div className="family-spinner" style={{ margin: '0 auto' }} />
        <p style={{ marginTop: '1rem', color: '#64748b', fontSize: '0.88rem' }}>
          Menyiapkan Ruang Keluarga…
        </p>
      </div>
    );
  }

  return (
    <div className="family-space-container">
      {/* 1. Gojek-Style Top Profile Card */}
      {household && (
        <section className="family-profile-card">
          <div className="family-profile-top">
            <div className="family-profile-title-block">
              <span className="family-profile-badge">
                <Sparkles size={11} /> Ruang Privat Keluarga
              </span>
              <h1 className="family-profile-name">Rumah {household.head_name}</h1>
              <p className="family-profile-subtitle">
                Catatan kulkas, jadwal agenda, dan kabar hangat untuk keluarga serumah.
              </p>
            </div>
          </div>

          {/* Gojek Category Pill Chips */}
          <div className="family-category-chips">
            <button
              type="button"
              className={`family-category-chip ${activeTab === 'space' ? 'active' : ''}`}
              onClick={() => setActiveTab('space')}
            >
              <LayoutGrid size={14} />
              <span>Papan &amp; Agenda</span>
            </button>
            <button
              type="button"
              className={`family-category-chip ${activeTab === 'admin' ? 'active' : ''}`}
              onClick={() => setActiveTab('admin')}
            >
              <Users size={14} />
              <span>Data Rumah &amp; QR ({members.length})</span>
            </button>
          </div>
        </section>
      )}

      {/* Alert Notices */}
      {message && (
        <div className="family-alert" role="status" style={{ margin: '0' }}>
          <CheckCircle2 size={16} />
          <span>{message}</span>
          <button type="button" onClick={() => setMessage('')} className="family-alert-close">
            <X size={13} />
          </button>
        </div>
      )}

      {errorMessage && (
        <div
          className="family-alert"
          role="alert"
          style={{
            margin: '0',
            background: '#fef2f2',
            borderColor: '#fecaca',
            color: '#991b1b'
          }}
        >
          <AlertCircle size={16} />
          <span>{errorMessage}</span>
          <button type="button" onClick={() => setErrorMessage('')} className="family-alert-close">
            <X size={13} />
          </button>
        </div>
      )}

      {/* State A: User does not have a household yet */}
      {!household ? (
        <div style={{ marginTop: '0.5rem' }}>
          {requests.some((r) => r.status === 'pending') && (
            <div
              className="family-card"
              style={{
                marginBottom: '1rem',
                borderLeft: '4px solid #0052cc',
                background: '#eff6ff',
                borderRadius: '16px'
              }}
            >
              <h3 style={{ fontSize: '0.98rem', fontWeight: 800, margin: '0 0 0.35rem', color: '#1e40af' }}>
                Permintaan Bergabung Sedang Menunggu
              </h3>
              <p style={{ fontSize: '0.82rem', color: '#1e3a8a', margin: 0, lineHeight: 1.45 }}>
                Permintaan Anda untuk bergabung dengan keluarga sedang menunggu konfirmasi kepala keluarga.
              </p>
            </div>
          )}

          <div className="family-empty-card" style={{ borderRadius: '20px' }}>
            <div className="family-empty-icon" style={{ background: '#eff6ff', color: '#0052cc' }}>
              <Home size={34} />
            </div>
            <h2 style={{ fontSize: '1.25rem', fontWeight: 800 }}>Selamat Datang di Ruang Keluarga</h2>
            <p style={{ fontSize: '0.85rem' }}>
              Hubungkan akun Anda dengan rumah untuk menikmati catatan kulkas bersama, kalender kegiatan,
              dan QR posyandu anggota keluarga.
            </p>
            <div className="family-empty-actions">
              <button
                type="button"
                className="family-btn-primary"
                onClick={() => setShowHouseModal(true)}
              >
                <Plus size={16} /> Buat Rumah &amp; Kartu Keluarga
              </button>
              <button
                type="button"
                className="family-btn-secondary"
                onClick={() => setShowJoinModal(true)}
              >
                <Users size={16} /> Gabung dengan Kode Rumah
              </button>
            </div>
          </div>
        </div>
      ) : activeTab === 'space' ? (
        /* State B: Ruang Keluarga Gojek-Style Flow */
        <>
          {/* 1. Kalender 7 Hari Capsule */}
          <FamilyCalendar
            client={client!}
            events={familySpace?.events || []}
            onRefresh={() => fetchHouseholdAndSpace(true)}
            onError={(err) => setErrorMessage(err)}
          />

          {/* 2. Catatan Kulkas Bersama (Canvas Interaktif & Tempel Random) */}
          <FamilyBoard
            client={client!}
            notes={familySpace?.notes || []}
            onOpenCreateNote={() => {
              setEditingNote(null);
              setShowNoteEditor(true);
            }}
            onOpenNotesDrawer={() => setShowNotesDrawer(true)}
            onEditNote={(note) => {
              setEditingNote(note);
              setShowNoteEditor(true);
            }}
            onArchiveNote={async (note) => {
              try {
                await setFamilyNoteArchived(client!, note.id, true);
                setMessage('Catatan berhasil dipindahkan ke arsip.');
                await fetchHouseholdAndSpace(true);
              } catch (err) {
                setErrorMessage(parseFamilyError(err));
              }
            }}
            onRefresh={() => fetchHouseholdAndSpace(true)}
            onError={(err) => setErrorMessage(err)}
            locatedNote={locatedNote}
            onClearLocatedNote={() => setLocatedNote(null)}
          />

          {/* 3. Kabar Keluarga Privat */}
          <FamilyFeed
            client={client!}
            householdId={household.id}
            currentUserId={session?.user?.id}
            onError={(err) => setErrorMessage(err)}
          />

          {/* 4. Makan Bareng Card */}
          <FamilyLockedFeatures features={familySpace?.features || []} />
        </>
      ) : (
        /* State C: Data Rumah, Anggota, QR Warga, dan KMS */
        <FamilyAdministrativeSection
          client={client!}
          household={household}
          members={members}
          requests={requests}
          onRefresh={() => fetchHouseholdAndSpace(true)}
          onError={(err) => setErrorMessage(err)}
          onSuccess={(msg) => setMessage(msg)}
          friendlyError={friendlyError}
        />
      )}

      {/* Note Editor Modal */}
      {showNoteEditor && household && (
        <FamilyNoteEditorModal
          client={client!}
          householdId={household.id}
          note={editingNote}
          initialX={0}
          initialY={0}
          onClose={() => setShowNoteEditor(false)}
          onSaved={async () => {
            setMessage('Catatan berhasil disimpan!');
            await fetchHouseholdAndSpace(true);
          }}
          onError={(err) => setErrorMessage(err)}
        />
      )}

      {/* Full Notes & Archive Drawer */}
      {showNotesDrawer && (
        <FamilyNotesDrawer
          client={client!}
          activeNotes={familySpace?.notes || []}
          isOpen={showNotesDrawer}
          onClose={() => setShowNotesDrawer(false)}
          onLocateNote={(note) => {
            setLocatedNote(note);
            setShowNotesDrawer(false);
          }}
          onRefresh={() => fetchHouseholdAndSpace(true)}
          onError={(err) => setErrorMessage(err)}
        />
      )}

      {/* Modal: Buat Rumah */}
      {showHouseModal && (
        <div className="family-modal-overlay" onClick={() => setShowHouseModal(false)}>
          <div className="family-modal-box" onClick={(e) => e.stopPropagation()}>
            <div className="modal-header-bar">
              <h3>Buat Rumah &amp; Kartu Keluarga</h3>
              <button
                type="button"
                className="modal-close-btn"
                onClick={() => setShowHouseModal(false)}
              >
                <X size={18} />
              </button>
            </div>
            <form onSubmit={handleSaveHouse} className="modal-body-form">
              <div className="form-group">
                <label className="form-label">Nomor Kartu Keluarga (KK 16 Digit)</label>
                <input
                  type="text"
                  required
                  pattern="[0-9]{16}"
                  maxLength={16}
                  className="form-input"
                  value={kkNumber}
                  onChange={(e) => setKkNumber(e.target.value.replace(/\D/g, ''))}
                  placeholder="3671042001090001"
                />
              </div>
              <div className="form-group">
                <label className="form-label">Nama Kepala Keluarga</label>
                <input
                  type="text"
                  required
                  className="form-input"
                  value={headName}
                  onChange={(e) => setHeadName(e.target.value)}
                  placeholder="Nama Kepala Keluarga"
                />
              </div>
              <div className="form-group">
                <label className="form-label">NIK Kepala Keluarga (16 Digit)</label>
                <input
                  type="text"
                  required
                  pattern="[0-9]{16}"
                  maxLength={16}
                  className="form-input"
                  value={headNik}
                  onChange={(e) => setHeadNik(e.target.value.replace(/\D/g, ''))}
                  placeholder="367104..."
                />
              </div>
              <div className="form-group">
                <label className="form-label">Alamat Lengkap</label>
                <input
                  type="text"
                  required
                  className="form-input"
                  value={addressStreet}
                  onChange={(e) => setAddressStreet(e.target.value)}
                  placeholder="Nama jalan, gang, nomor rumah"
                />
              </div>
              <div style={{ display: 'grid', gridTemplateColumns: '1fr 1fr', gap: '0.5rem' }}>
                <div className="form-group">
                  <label className="form-label">RT</label>
                  <input
                    type="text"
                    required
                    maxLength={3}
                    className="form-input"
                    value={rt}
                    onChange={(e) => setRt(e.target.value)}
                  />
                </div>
                <div className="form-group">
                  <label className="form-label">RW</label>
                  <input
                    type="text"
                    required
                    maxLength={3}
                    className="form-input"
                    value={rw}
                    onChange={(e) => setRw(e.target.value)}
                  />
                </div>
              </div>
              <div className="form-group">
                <label className="form-label">Nomor WhatsApp Kontak</label>
                <input
                  type="tel"
                  required
                  className="form-input"
                  value={contactPhone}
                  onChange={(e) => setContactPhone(e.target.value)}
                  placeholder="0812..."
                />
              </div>
              <div style={{ display: 'flex', justifyContent: 'flex-end', gap: '0.5rem', marginTop: '0.5rem' }}>
                <button
                  type="button"
                  className="cal-nav-pill-btn"
                  onClick={() => setShowHouseModal(false)}
                >
                  Batal
                </button>
                <button type="submit" className="notes-add-btn" disabled={busy}>
                  {busy ? 'Menyimpan…' : 'Simpan & Buat Ruang Keluarga'}
                </button>
              </div>
            </form>
          </div>
        </div>
      )}

      {/* Modal: Gabung Rumah */}
      {showJoinModal && (
        <div className="family-modal-overlay" onClick={() => setShowJoinModal(false)}>
          <div className="family-modal-box" onClick={(e) => e.stopPropagation()}>
            <div className="modal-header-bar">
              <h3>Gabung ke Rumah Keluarga</h3>
              <button
                type="button"
                className="modal-close-btn"
                onClick={() => setShowJoinModal(false)}
              >
                <X size={18} />
              </button>
            </div>
            <form onSubmit={handleJoinHouse} className="modal-body-form">
              <div className="form-group">
                <label className="form-label">Kode Rumah (Contoh: HOUSE-XXXX)</label>
                <input
                  type="text"
                  required
                  className="form-input"
                  value={joinCode}
                  onChange={(e) => setJoinCode(e.target.value.toUpperCase())}
                  placeholder="HOUSE-..."
                  style={{ letterSpacing: '1px', fontWeight: 700 }}
                />
              </div>
              <div style={{ display: 'flex', justifyContent: 'flex-end', gap: '0.5rem', marginTop: '0.5rem' }}>
                <button
                  type="button"
                  className="cal-nav-pill-btn"
                  onClick={() => setShowJoinModal(false)}
                >
                  Batal
                </button>
                <button
                  type="submit"
                  className="notes-add-btn"
                  disabled={busy || !joinCode.trim()}
                >
                  {busy ? 'Mengirim…' : 'Minta Bergabung'}
                </button>
              </div>
            </form>
          </div>
        </div>
      )}
    </div>
  );
}
