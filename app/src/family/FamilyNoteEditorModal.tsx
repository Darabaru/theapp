import { useState, useRef, useEffect } from 'react';
import type { SupabaseClient } from '@supabase/supabase-js';
import {
  X,
  Check,
  Image as ImageIcon,
  PenTool,
  Undo2,
  Redo2,
  Eraser,
  Trash2,
  Copy,
  AlertTriangle,
  RotateCcw,
  Clock
} from 'lucide-react';
import { compressImage } from './imageUtils';
import type {
  FamilyNote,
  NoteColor,
  NoteElementInput,
  InkStroke
} from './types';
import {
  saveFamilyNote,
  saveFamilyNoteElements,
  getFamilyNoteElements,
  uploadFamilyMedia,
  parseFamilyError
} from './familyApi';

interface FamilyNoteEditorModalProps {
  client: SupabaseClient;
  householdId: string;
  note: FamilyNote | null; // null if creating new
  initialX?: number;
  initialY?: number;
  onClose: () => void;
  onSaved: () => Promise<void>;
  onError: (msg: string) => void;
}

export function FamilyNoteEditorModal({
  client,
  householdId,
  note,
  initialX = 100,
  initialY = 100,
  onClose,
  onSaved,
  onError
}: FamilyNoteEditorModalProps) {
  const isEditing = !!note;

  // Form states
  const [title, setTitle] = useState(note ? note.title : '');
  const [body, setBody] = useState(note ? note.body : '');
  const [color, setColor] = useState<NoteColor>(note ? note.color : 'yellow');
  const [durationMode, setDurationMode] = useState<'permanent' | '1' | '3' | '7' | '30' | 'custom'>(() => {
    if (!note || !note.expires_at) return 'permanent';
    return 'custom';
  });
  const [customUntilDate, setCustomUntilDate] = useState(() => {
    if (note && note.expires_at) {
      const d = new Date(note.expires_at);
      return d.toISOString().split('T')[0];
    }
    const d = new Date();
    d.setDate(d.getDate() + 14);
    return d.toISOString().split('T')[0];
  });

  // Creative features: Image & Ink
  const [activeTab, setActiveTab] = useState<'basic' | 'creative'>('basic');
  const [imageFile, setImageFile] = useState<File | null>(null);
  const [imagePreviewUrl, setImagePreviewUrl] = useState<string | null>(null);
  const [existingMediaPath, setExistingMediaPath] = useState<string | null>(null);

  // Ink drawing
  const [inkModeActive, setInkModeActive] = useState(false);
  const [inkColor, setInkColor] = useState('#1e293b');
  const [inkWidth, setInkWidth] = useState(4);
  const [isEraser, setIsEraser] = useState(false);
  const [strokes, setStrokes] = useState<InkStroke[]>([]);
  const [strokeHistory, setStrokeHistory] = useState<InkStroke[][]>([]);
  const [historyIndex, setHistoryIndex] = useState(-1);

  const canvasRef = useRef<HTMLCanvasElement>(null);
  const isDrawingRef = useRef(false);
  const currentPointsRef = useRef<Array<[number, number]>>([]);

  // Conflict state
  const [conflictError, setConflictError] = useState<string | null>(null);
  const [busy, setBusy] = useState(false);

  // Color options
  const colorOptions: Array<{ key: NoteColor; label: string; hex: string; bg: string }> = [
    { key: 'yellow', label: 'Kuning', hex: '#fde047', bg: '#fef08a' },
    { key: 'mint', label: 'Mint Hijau', hex: '#86efac', bg: '#bbf7d0' },
    { key: 'pink', label: 'Merah Muda', hex: '#f472b6', bg: '#fbcfe8' },
    { key: 'blue', label: 'Biru Muda', hex: '#7dd3fc', bg: '#bae6fd' },
    { key: 'lavender', label: 'Lavender', hex: '#c4b5fd', bg: '#ddd6fe' },
    { key: 'orange', label: 'Jingga', hex: '#fdba74', bg: '#fed7aa' }
  ];

  // Load existing elements if editing
  useEffect(() => {
    if (!note) return;
    let active = true;
    getFamilyNoteElements(client, note.id)
      .then((els) => {
        if (!active) return;
        for (const el of els) {
          if (el.kind === 'image' && el.media_path) {
            setExistingMediaPath(el.media_path);
          }
          if (el.kind === 'ink' && el.ink_data) {
            setStrokes(el.ink_data);
            setStrokeHistory([el.ink_data]);
            setHistoryIndex(0);
          }
        }
      })
      .catch(() => {});
    return () => {
      active = false;
    };
  }, [client, note]);

  // Redraw ink canvas when strokes change
  useEffect(() => {
    const canvas = canvasRef.current;
    if (!canvas) return;
    const ctx = canvas.getContext('2d');
    if (!ctx) return;

    ctx.clearRect(0, 0, canvas.width, canvas.height);

    for (const stroke of strokes) {
      if (stroke.points.length < 2) continue;
      ctx.beginPath();
      ctx.strokeStyle = stroke.color;
      ctx.lineWidth = (stroke.width / 1000) * canvas.width;
      ctx.lineCap = 'round';
      ctx.lineJoin = 'round';

      const first = stroke.points[0];
      ctx.moveTo((first[0] / 1000) * canvas.width, (first[1] / 1000) * canvas.height);

      for (let i = 1; i < stroke.points.length; i++) {
        const pt = stroke.points[i];
        ctx.lineTo((pt[0] / 1000) * canvas.width, (pt[1] / 1000) * canvas.height);
      }
      ctx.stroke();
    }
  }, [strokes, activeTab]);

  // Pointer drawing events
  const startDrawing = (e: React.PointerEvent<HTMLCanvasElement>) => {
    if (!inkModeActive) return;
    const canvas = canvasRef.current;
    if (!canvas) return;

    canvas.setPointerCapture(e.pointerId);
    isDrawingRef.current = true;
    const rect = canvas.getBoundingClientRect();
    const x = Math.round(((e.clientX - rect.left) / rect.width) * 1000);
    const y = Math.round(((e.clientY - rect.top) / rect.height) * 1000);

    currentPointsRef.current = [[Math.max(0, Math.min(1000, x)), Math.max(0, Math.min(1000, y))]];
  };

  const drawMove = (e: React.PointerEvent<HTMLCanvasElement>) => {
    if (!isDrawingRef.current || !inkModeActive) return;
    const canvas = canvasRef.current;
    if (!canvas) return;

    const rect = canvas.getBoundingClientRect();
    const x = Math.round(((e.clientX - rect.left) / rect.width) * 1000);
    const y = Math.round(((e.clientY - rect.top) / rect.height) * 1000);
    const clampedPoint: [number, number] = [
      Math.max(0, Math.min(1000, x)),
      Math.max(0, Math.min(1000, y))
    ];

    currentPointsRef.current.push(clampedPoint);

    // Live preview stroke
    const ctx = canvas.getContext('2d');
    if (ctx && currentPointsRef.current.length > 1) {
      const pts = currentPointsRef.current;
      ctx.beginPath();
      ctx.strokeStyle = isEraser ? '#ffffff' : inkColor;
      ctx.lineWidth = (inkWidth / 1000) * canvas.width;
      ctx.lineCap = 'round';
      ctx.lineJoin = 'round';
      ctx.moveTo((pts[pts.length - 2][0] / 1000) * canvas.width, (pts[pts.length - 2][1] / 1000) * canvas.height);
      ctx.lineTo((pts[pts.length - 1][0] / 1000) * canvas.width, (pts[pts.length - 1][1] / 1000) * canvas.height);
      ctx.stroke();
    }
  };

  const stopDrawing = (e: React.PointerEvent<HTMLCanvasElement>) => {
    if (!isDrawingRef.current) return;
    isDrawingRef.current = false;
    const canvas = canvasRef.current;
    if (canvas) {
      try {
        canvas.releasePointerCapture(e.pointerId);
      } catch (_) {}
    }

    if (currentPointsRef.current.length > 1) {
      const newStroke: InkStroke = {
        color: isEraser ? '#ffffff' : inkColor,
        width: inkWidth,
        points: [...currentPointsRef.current]
      };
      const updated = [...strokes, newStroke];
      setStrokes(updated);

      const nextHistory = strokeHistory.slice(0, historyIndex + 1);
      nextHistory.push(updated);
      setStrokeHistory(nextHistory);
      setHistoryIndex(nextHistory.length - 1);
    }
    currentPointsRef.current = [];
  };

  const undoInk = () => {
    if (historyIndex > 0) {
      const nextIdx = historyIndex - 1;
      setHistoryIndex(nextIdx);
      setStrokes(strokeHistory[nextIdx]);
    } else if (historyIndex === 0) {
      setHistoryIndex(-1);
      setStrokes([]);
    }
  };

  const redoInk = () => {
    if (historyIndex < strokeHistory.length - 1) {
      const nextIdx = historyIndex + 1;
      setHistoryIndex(nextIdx);
      setStrokes(strokeHistory[nextIdx]);
    }
  };

  const clearInk = () => {
    setStrokes([]);
    const nextHistory = strokeHistory.slice(0, historyIndex + 1);
    nextHistory.push([]);
    setStrokeHistory(nextHistory);
    setHistoryIndex(nextHistory.length - 1);
  };

  // Image square crop handler (1:1)
  const handleImageSelect = (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (!file) return;

    if (!file.type.startsWith('image/')) {
      onError('Berkas yang dipilih harus berupa gambar (JPEG, PNG, atau WebP)');
      return;
    }

    const reader = new FileReader();
    reader.onload = (event) => {
      const img = new Image();
      img.onload = () => {
        // Crop into 1:1 square canvas
        const size = Math.min(img.width, img.height, 800);
        const cropCanvas = document.createElement('canvas');
        cropCanvas.width = size;
        cropCanvas.height = size;
        const ctx = cropCanvas.getContext('2d');
        if (!ctx) return;

        const startX = (img.width - size) / 2;
        const startY = (img.height - size) / 2;
        ctx.drawImage(img, startX, startY, size, size, 0, 0, size, size);

        cropCanvas.toBlob(
          (blob) => {
            if (blob) {
              const croppedFile = new File([blob], 'note-photo.webp', { type: 'image/webp' });
              setImageFile(croppedFile);
              setImagePreviewUrl(URL.createObjectURL(blob));
            }
          },
          'image/webp',
          0.85
        );
      };
      img.src = event.target?.result as string;
    };
    reader.readAsDataURL(file);
  };

  // Form submit
  const handleSave = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!title.trim() && !body.trim() && strokes.length === 0 && !imageFile) {
      onError('Isi minimal judul, teks, gambar, atau coretan catatan');
      return;
    }

    try {
      setBusy(true);
      setConflictError(null);

      // Determine days / until
      let daysParam: 1 | 3 | 7 | 30 | null = null;
      let untilParam: string | null = null;

      if (durationMode === 'permanent') {
        daysParam = null;
        untilParam = null;
      } else if (durationMode === 'custom') {
        untilParam = new Date(`${customUntilDate}T23:59:59+07:00`).toISOString();
      } else {
        daysParam = Number(durationMode) as 1 | 3 | 7 | 30;
      }

      // Step 1: Save base note
      const savedNote = await saveFamilyNote(client, {
        id: note ? note.id : null,
        expectedRevision: note ? note.content_revision : null,
        title: title.trim(),
        body: body.trim(),
        color,
        x: note ? note.x : initialX,
        y: note ? note.y : initialY,
        width: note ? note.width : 240,
        height: note ? note.height : 240,
        rotation: note ? note.rotation : 0,
        days: daysParam,
        until: untilParam
      });

      // Step 2: Upload image & Save note elements if creative assets exist
      const elements: NoteElementInput[] = [];
      let finalImagePath = existingMediaPath;

      if (imageFile) {
        const uuid = crypto.randomUUID();
        const path = `${householdId}/notes/${savedNote.id}/${uuid}.webp`;
        await uploadFamilyMedia(client, path, imageFile, 'image/webp');
        finalImagePath = path;
      }

      // Position title / text element if body is populated
      if (body.trim()) {
        elements.push({
          kind: 'text',
          x: 40,
          y: finalImagePath ? 440 : 40,
          width: 920,
          height: finalImagePath ? 520 : 920,
          rotation: 0,
          text: body.trim()
        });
      }

      if (finalImagePath) {
        elements.push({
          kind: 'image',
          x: 100,
          y: 40,
          width: 380,
          height: 380,
          rotation: 0,
          media_path: finalImagePath
        });
      }

      if (strokes.length > 0) {
        elements.push({
          kind: 'ink',
          x: 0,
          y: 0,
          width: 1000,
          height: 1000,
          rotation: 0,
          ink_data: strokes
        });
      }

      if (elements.length > 0) {
        await saveFamilyNoteElements(
          client,
          savedNote.id,
          savedNote.content_revision,
          elements
        );
      }

      onClose();
      await onSaved();
    } catch (err: any) {
      if (err?.code === '40001' || err?.message?.includes('40001')) {
        setConflictError(
          'Catatan ini baru saja diubah oleh anggota keluarga lain. Anda dapat menyalin draf tulisan Anda di bawah ini agar teks tidak hilang, lalu muat ulang catatan.'
        );
      } else {
        onError(parseFamilyError(err, 'Gagal menyimpan catatan keluarga'));
      }
    } finally {
      setBusy(false);
    }
  };

  const copyDraft = () => {
    const draftText = `Judul: ${title}\nIsi:\n${body}`;
    navigator.clipboard.writeText(draftText);
    alert('Draf berhasil disalin ke clipboard!');
  };

  return (
    <div className="family-modal-overlay" onClick={onClose}>
      <div className="family-modal-box" onClick={(e) => e.stopPropagation()}>
        <div className="modal-header-bar">
          <h3>{isEditing ? 'Ubah Catatan Keluarga' : 'Buat Catatan Baru'}</h3>
          <button type="button" className="modal-close-btn" onClick={onClose} title="Tutup">
            <X size={18} />
          </button>
        </div>

        {conflictError ? (
          <div className="modal-body-form">
            <div className="conflict-box">
              <div style={{ display: 'flex', alignItems: 'center', gap: '6px', fontWeight: 700 }}>
                <AlertTriangle size={16} />
                <span>Terjadi Konflik Penyuntingan Bersama</span>
              </div>
              <p>{conflictError}</p>
              <button
                type="button"
                className="board-btn-secondary"
                onClick={copyDraft}
                style={{ width: '100%', justifyContent: 'center' }}
              >
                <Copy size={14} /> Salin Draf Saya
              </button>
            </div>
            <div style={{ display: 'flex', justifyContent: 'flex-end', gap: '0.5rem' }}>
              <button type="button" className="board-btn-secondary" onClick={onClose}>
                Tutup &amp; Muat Ulang
              </button>
            </div>
          </div>
        ) : (
          <form onSubmit={handleSave} className="modal-body-form">
            {/* Color Selector */}
            <div className="form-group">
              <label className="form-label">Warna Kertas Note</label>
              <div className="color-swatch-group">
                {colorOptions.map((opt) => (
                  <button
                    key={opt.key}
                    type="button"
                    className={`color-swatch-item ${color === opt.key ? 'selected' : ''}`}
                    style={{ background: opt.bg }}
                    onClick={() => setColor(opt.key)}
                    title={opt.label}
                  >
                    {color === opt.key && <Check size={16} color="#0f172a" />}
                  </button>
                ))}
              </div>
            </div>

            {/* Title & Body */}
            <div className="form-group">
              <label className="form-label" htmlFor="note-title-input">
                Judul Catatan
              </label>
              <input
                id="note-title-input"
                type="text"
                maxLength={120}
                className="form-input"
                placeholder="Contoh: Titip belanja, Ingat jemput anak, dll"
                value={title}
                onChange={(e) => setTitle(e.target.value)}
              />
            </div>

            <div className="form-group">
              <label className="form-label" htmlFor="note-body-input">
                Isi Pesan Catatan
              </label>
              <textarea
                id="note-body-input"
                rows={3}
                maxLength={2000}
                className="form-textarea"
                placeholder="Tulis pesan untuk anggota keluarga di rumah..."
                value={body}
                onChange={(e) => setBody(e.target.value)}
              />
            </div>

            {/* Creative Tab Switcher (Modern Segmented Switch) */}
            <div className="modal-segmented-switch">
              <button
                type="button"
                className={`segmented-switch-btn ${activeTab === 'basic' ? 'active' : ''}`}
                onClick={() => setActiveTab('basic')}
              >
                <Clock size={14} />
                <span>Pengaturan Waktu</span>
              </button>
              <button
                type="button"
                className={`segmented-switch-btn ${activeTab === 'creative' ? 'active' : ''}`}
                onClick={() => setActiveTab('creative')}
              >
                <PenTool size={14} />
                <span>Gambar &amp; Coretan Jari</span>
              </button>
            </div>

            {/* Creative Canvas / Image Area */}
            {activeTab === 'creative' && (
              <div style={{ display: 'flex', flexDirection: 'column', gap: '0.75rem' }}>
                {/* 1:1 Photo Upload */}
                <div className="form-group">
                  <label className="form-label">
                    <ImageIcon size={14} style={{ display: 'inline', marginRight: 4 }} />
                    Foto Keluarga (Rasio Persegi 1:1)
                  </label>
                  <input
                    type="file"
                    accept="image/jpeg,image/png,image/webp"
                    onChange={handleImageSelect}
                    style={{ fontSize: '0.85rem' }}
                  />
                  {imagePreviewUrl && (
                    <div style={{ position: 'relative', width: '120px', height: '120px', marginTop: '0.5rem' }}>
                      <img
                        src={imagePreviewUrl}
                        alt="Pratinjau foto 1:1"
                        style={{ width: '100%', height: '100%', objectFit: 'cover', borderRadius: '10px' }}
                      />
                      <button
                        type="button"
                        onClick={() => {
                          setImageFile(null);
                          setImagePreviewUrl(null);
                        }}
                        style={{
                          position: 'absolute',
                          top: -6,
                          right: -6,
                          background: '#ef4444',
                          color: '#fff',
                          border: 'none',
                          borderRadius: '50%',
                          width: '22px',
                          height: '22px',
                          cursor: 'pointer'
                        }}
                      >
                        <X size={12} />
                      </button>
                    </div>
                  )}
                </div>

                {/* Finger Drawing / Canvas */}
                <div className="form-group">
                  <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center' }}>
                    <label className="form-label">Coretan Tangan / Jari</label>
                    <button
                      type="button"
                      className={`ink-tool-btn ${inkModeActive ? 'active' : ''}`}
                      onClick={() => setInkModeActive((prev) => !prev)}
                    >
                      {inkModeActive ? 'Matikan Mode Gambar' : 'Aktifkan Mode Gambar'}
                    </button>
                  </div>

                  <div className="ink-canvas-wrapper" style={{ opacity: inkModeActive ? 1 : 0.85 }}>
                    <canvas
                      ref={canvasRef}
                      width={500}
                      height={240}
                      style={{ width: '100%', height: '100%', cursor: inkModeActive ? 'crosshair' : 'default' }}
                      onPointerDown={startDrawing}
                      onPointerMove={drawMove}
                      onPointerUp={stopDrawing}
                      onPointerCancel={stopDrawing}
                    />
                  </div>

                  {inkModeActive && (
                    <div className="ink-tools-bar">
                      {['#1e293b', '#ef4444', '#2563eb', '#16a34a', '#d97706', '#9333ea'].map((c) => (
                        <button
                          key={c}
                          type="button"
                          className="color-swatch-item"
                          style={{
                            background: c,
                            width: '26px',
                            height: '26px',
                            border: inkColor === c && !isEraser ? '2px solid #000' : 'none'
                          }}
                          onClick={() => {
                            setInkColor(c);
                            setIsEraser(false);
                          }}
                        />
                      ))}
                      <button
                        type="button"
                        className={`ink-tool-btn ${isEraser ? 'active' : ''}`}
                        onClick={() => setIsEraser((prev) => !prev)}
                        title="Penghapus"
                      >
                        <Eraser size={14} />
                      </button>
                      <button
                        type="button"
                        className="ink-tool-btn"
                        onClick={undoInk}
                        disabled={historyIndex < 0}
                        title="Undo"
                      >
                        <Undo2 size={14} />
                      </button>
                      <button
                        type="button"
                        className="ink-tool-btn"
                        onClick={redoInk}
                        disabled={historyIndex >= strokeHistory.length - 1}
                        title="Redo"
                      >
                        <Redo2 size={14} />
                      </button>
                      <button
                        type="button"
                        className="ink-tool-btn"
                        onClick={clearInk}
                        title="Bersihkan Coretan"
                        style={{ color: '#ef4444' }}
                      >
                        <Trash2 size={14} />
                      </button>
                    </div>
                  )}
                </div>
              </div>
            )}

            {/* Expiration Settings */}
            {activeTab === 'basic' && (
              <div className="form-group">
                <label className="form-label">Masa Tampil Note</label>
                <select
                  className="form-select"
                  value={durationMode}
                  onChange={(e) => setDurationMode(e.target.value as any)}
                >
                  <option value="permanent">Selalu Tampil (Permanen)</option>
                  <option value="1">1 Hari dari sekarang</option>
                  <option value="3">3 Hari dari sekarang</option>
                  <option value="7">7 Hari dari sekarang</option>
                  <option value="30">30 Hari dari sekarang</option>
                  <option value="custom">Hingga Tanggal Pilihan</option>
                </select>

                {durationMode === 'custom' && (
                  <div style={{ marginTop: '0.5rem' }}>
                    <input
                      type="date"
                      className="form-input"
                      value={customUntilDate}
                      onChange={(e) => setCustomUntilDate(e.target.value)}
                    />
                  </div>
                )}
                <span style={{ fontSize: '0.75rem', color: '#64748b' }}>
                  Setelah masa tampil habis, catatan akan masuk ke Arsip (tidak dihapus permanen).
                </span>
              </div>
            )}

            {/* Actions (Modern Super-App Buttons) */}
            <div className="modal-action-footer">
              <button type="button" className="modal-btn-cancel" onClick={onClose} disabled={busy}>
                Batal
              </button>
              <button type="submit" className="modal-btn-submit" disabled={busy}>
                {busy ? 'Menyimpan…' : isEditing ? 'Simpan Perubahan' : 'Tempelkan Note'}
              </button>
            </div>
          </form>
        )}
      </div>
    </div>
  );
}
