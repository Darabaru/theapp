import { useState, useEffect } from 'react';
import type { SupabaseClient } from '@supabase/supabase-js';
import {
  X,
  Search,
  Archive,
  RotateCcw,
  Navigation,
  Clock,
  Sparkles
} from 'lucide-react';
import type { FamilyNote } from './types';
import {
  listFamilyNotes,
  setFamilyNoteArchived,
  parseFamilyError
} from './familyApi';

interface FamilyNotesDrawerProps {
  client: SupabaseClient;
  activeNotes: FamilyNote[];
  isOpen: boolean;
  onClose: () => void;
  onLocateNote: (note: FamilyNote) => void;
  onRefresh: () => Promise<void>;
  onError: (msg: string) => void;
}

export function FamilyNotesDrawer({
  client,
  activeNotes,
  isOpen,
  onClose,
  onLocateNote,
  onRefresh,
  onError
}: FamilyNotesDrawerProps) {
  const [tab, setTab] = useState<'active' | 'archived'>('active');
  const [searchQuery, setSearchQuery] = useState('');
  const [archivedNotes, setArchivedNotes] = useState<FamilyNote[]>([]);
  const [loadingArchived, setLoadingArchived] = useState(false);
  const [busyNoteId, setBusyNoteId] = useState<string | null>(null);

  // Restore duration modal
  const [restoringNote, setRestoringNote] = useState<FamilyNote | null>(null);
  const [restoreDays, setRestoreDays] = useState<'permanent' | '1' | '3' | '7' | '30'>('7');

  useEffect(() => {
    if (!isOpen || tab !== 'archived') return;
    let isMounted = true;
    setLoadingArchived(true);
    listFamilyNotes(client, true, 50)
      .then((notes) => {
        if (isMounted) setArchivedNotes(notes);
      })
      .catch((err) => {
        if (isMounted) onError(parseFamilyError(err, 'Gagal memuat arsip note'));
      })
      .finally(() => {
        if (isMounted) setLoadingArchived(false);
      });

    return () => {
      isMounted = false;
    };
  }, [client, isOpen, tab, onError]);

  if (!isOpen) return null;

  const filteredActive = activeNotes.filter((n) => {
    const q = searchQuery.toLowerCase();
    return n.title.toLowerCase().includes(q) || n.body.toLowerCase().includes(q);
  });

  const filteredArchived = archivedNotes.filter((n) => {
    const q = searchQuery.toLowerCase();
    return n.title.toLowerCase().includes(q) || n.body.toLowerCase().includes(q);
  });

  const handleArchive = async (note: FamilyNote) => {
    try {
      setBusyNoteId(note.id);
      await setFamilyNoteArchived(client, note.id, true);
      await onRefresh();
    } catch (err) {
      onError(parseFamilyError(err, 'Gagal mengarsipkan note'));
    } finally {
      setBusyNoteId(null);
    }
  };

  const confirmRestore = async () => {
    if (!restoringNote) return;
    try {
      setBusyNoteId(restoringNote.id);
      const days = restoreDays === 'permanent' ? null : (Number(restoreDays) as 1 | 3 | 7 | 30);
      await setFamilyNoteArchived(client, restoringNote.id, false, days);
      setRestoringNote(null);
      await onRefresh();
      // Reload archived list
      const notes = await listFamilyNotes(client, true, 50);
      setArchivedNotes(notes);
    } catch (err) {
      onError(parseFamilyError(err, 'Gagal memulihkan note'));
    } finally {
      setBusyNoteId(null);
    }
  };

  return (
    <div className="family-modal-overlay" onClick={onClose}>
      <div
        className="family-modal-box"
        style={{ maxWidth: '560px', height: '80vh' }}
        onClick={(e) => e.stopPropagation()}
      >
        <div className="modal-header-bar">
          <div style={{ display: 'flex', alignItems: 'center', gap: '0.5rem' }}>
            <Sparkles size={18} className="text-blue-600" />
            <h3>Daftar &amp; Arsip Catatan</h3>
          </div>
          <button type="button" className="modal-close-btn" onClick={onClose} title="Tutup">
            <X size={18} />
          </button>
        </div>

        {/* Tab & Search */}
        <div style={{ padding: '1rem 1.5rem 0.5rem', display: 'flex', flexDirection: 'column', gap: '0.75rem' }}>
          <div className="family-view-toggle">
            <button
              type="button"
              className={`family-tab-btn ${tab === 'active' ? 'active' : ''}`}
              onClick={() => setTab('active')}
            >
              Note Aktif ({activeNotes.length})
            </button>
            <button
              type="button"
              className={`family-tab-btn ${tab === 'archived' ? 'active' : ''}`}
              onClick={() => setTab('archived')}
            >
              Arsip Catatan
            </button>
          </div>

          <div style={{ position: 'relative' }}>
            <Search
              size={16}
              style={{ position: 'absolute', left: 10, top: '50%', transform: 'translateY(-50%)', color: '#94a3b8' }}
            />
            <input
              type="text"
              className="form-input"
              style={{ paddingLeft: '2rem' }}
              placeholder="Cari catatan keluarga..."
              value={searchQuery}
              onChange={(e) => setSearchQuery(e.target.value)}
            />
          </div>
        </div>

        {/* List Content */}
        <div style={{ flex: 1, overflowY: 'auto', padding: '0.75rem 1.5rem 1.5rem' }}>
          {tab === 'active' ? (
            filteredActive.length === 0 ? (
              <div className="agenda-empty">
                <span>{searchQuery ? 'Tidak ada catatan yang sesuai pencarian.' : 'Belum ada catatan aktif di papan.'}</span>
              </div>
            ) : (
              <div style={{ display: 'flex', flexDirection: 'column', gap: '0.75rem' }}>
                {filteredActive.map((note) => (
                  <div
                    key={note.id}
                    className="agenda-item"
                    style={{ borderLeft: `6px solid var(--note-border, #cbd5e1)` }}
                  >
                    <div style={{ flex: 1, minWidth: 0 }}>
                      <h4 className="agenda-title">{note.title || 'Catatan'}</h4>
                      <p className="agenda-desc text-xs text-slate-600 line-clamp-2 mt-1">{note.body}</p>
                      <span style={{ fontSize: '0.72rem', color: '#94a3b8', display: 'flex', alignItems: 'center', gap: 4, marginTop: 4 }}>
                        <Clock size={11} /> Koordinat: ({note.x}, {note.y})
                      </span>
                    </div>

                    <div style={{ display: 'flex', alignItems: 'center', gap: '0.4rem' }}>
                      <button
                        type="button"
                        className="cal-action-btn"
                        onClick={() => {
                          onLocateNote(note);
                          onClose();
                        }}
                        title="Arahkan kamera ke note ini di papan"
                      >
                        <Navigation size={13} />
                        <span>Temukan</span>
                      </button>
                      <button
                        type="button"
                        className="note-action-btn"
                        style={{ padding: '6px', color: '#64748b' }}
                        disabled={busyNoteId === note.id}
                        onClick={() => handleArchive(note)}
                        title="Arsipkan"
                      >
                        <Archive size={15} />
                      </button>
                    </div>
                  </div>
                ))}
              </div>
            )
          ) : loadingArchived ? (
            <div className="agenda-empty">Memuat arsip…</div>
          ) : filteredArchived.length === 0 ? (
            <div className="agenda-empty">
              <span>{searchQuery ? 'Tidak ada arsip yang cocok.' : 'Belum ada catatan di arsip.'}</span>
            </div>
          ) : (
            <div style={{ display: 'flex', flexDirection: 'column', gap: '0.75rem' }}>
              {filteredArchived.map((note) => (
                <div key={note.id} className="agenda-item">
                  <div style={{ flex: 1, minWidth: 0 }}>
                    <h4 className="agenda-title">{note.title || 'Catatan'}</h4>
                    <p className="agenda-desc text-xs text-slate-600 line-clamp-2 mt-1">{note.body}</p>
                    <span style={{ fontSize: '0.72rem', color: '#94a3b8', marginTop: 4, display: 'block' }}>
                      Diarsipkan pada {new Date(note.archived_at || note.updated_at).toLocaleDateString('id-ID')}
                    </span>
                  </div>

                  <button
                    type="button"
                    className="cal-action-btn"
                    disabled={busyNoteId === note.id}
                    onClick={() => setRestoringNote(note)}
                  >
                    <RotateCcw size={13} />
                    <span>Pulihkan</span>
                  </button>
                </div>
              ))}
            </div>
          )}
        </div>

        {/* Restore duration dialog prompt */}
        {restoringNote && (
          <div className="family-modal-overlay" style={{ zIndex: 11000 }} onClick={() => setRestoringNote(null)}>
            <div className="family-modal-box" style={{ maxWidth: '400px' }} onClick={(e) => e.stopPropagation()}>
              <div className="modal-header-bar">
                <h3>Pulihkan Catatan</h3>
                <button type="button" className="modal-close-btn" onClick={() => setRestoringNote(null)}>
                  <X size={18} />
                </button>
              </div>
              <div className="modal-body-form">
                <p style={{ fontSize: '0.88rem', color: '#334155', margin: 0 }}>
                  Pilih masa tampil baru untuk catatan <strong>"{restoringNote.title || 'Catatan'}"</strong>:
                </p>
                <div className="form-group">
                  <select
                    className="form-select"
                    value={restoreDays}
                    onChange={(e) => setRestoreDays(e.target.value as any)}
                  >
                    <option value="permanent">Selalu Tampil (Permanen)</option>
                    <option value="1">1 Hari dari sekarang</option>
                    <option value="3">3 Hari dari sekarang</option>
                    <option value="7">7 Hari dari sekarang</option>
                    <option value="30">30 Hari dari sekarang</option>
                  </select>
                </div>
                <div style={{ display: 'flex', justifyContent: 'flex-end', gap: '0.5rem' }}>
                  <button type="button" className="board-btn-secondary" onClick={() => setRestoringNote(null)}>
                    Batal
                  </button>
                  <button type="button" className="board-btn-primary" onClick={confirmRestore}>
                    Pulihkan ke Papan
                  </button>
                </div>
              </div>
            </div>
          </div>
        )}
      </div>
    </div>
  );
}
