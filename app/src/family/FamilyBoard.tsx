import React, { useState, useRef, useEffect, useCallback } from 'react';
import type { SupabaseClient } from '@supabase/supabase-js';
import {
  Plus,
  ZoomIn,
  ZoomOut,
  RotateCcw,
  Shuffle,
  Grid,
  List,
  Sparkles,
  Smile,
  Maximize2,
  Minimize2
} from 'lucide-react';
import type { FamilyNote } from './types';
import { FamilyNoteCard } from './FamilyNoteCard';
import { moveFamilyNote } from './familyApi';

interface FamilyBoardProps {
  client: SupabaseClient;
  notes: FamilyNote[];
  onOpenCreateNote: () => void;
  onOpenNotesDrawer: () => void;
  onEditNote: (note: FamilyNote) => void;
  onArchiveNote: (note: FamilyNote) => void;
  onRefresh: () => Promise<void>;
  onError: (msg: string) => void;
  locatedNote: FamilyNote | null;
  onClearLocatedNote: () => void;
}

interface NotePosition {
  x: number;
  y: number;
  rotation: number;
  layer: number;
}

const CANVAS_WIDTH = 760;
const CANVAS_HEIGHT = 640;
const NOTE_WIDTH = 220;

// Curated stable layout slots for initial / organized view
const DEFAULT_GRID_SLOTS = [
  { x: 20, y: 25, rotation: -1.8 },
  { x: 265, y: 35, rotation: 2.2 },
  { x: 510, y: 25, rotation: -1.2 },
  { x: 30, y: 275, rotation: 1.5 },
  { x: 275, y: 285, rotation: -2.0 },
  { x: 520, y: 280, rotation: 1.2 }
];

export function FamilyBoard({
  client,
  notes,
  onOpenCreateNote,
  onOpenNotesDrawer,
  onEditNote,
  onArchiveNote,
  locatedNote,
  onClearLocatedNote
}: FamilyBoardProps) {
  const [zoom, setZoom] = useState<number>(1);
  const [pan, setPan] = useState<{ x: number; y: number }>({ x: 0, y: 0 });
  const [positions, setPositions] = useState<Record<string, NotePosition>>({});
  const [draggingId, setDraggingId] = useState<string | null>(null);
  const [isPanning, setIsPanning] = useState(false);
  const [isFullscreen, setIsFullscreen] = useState(false);
  const [isAnimating, setIsAnimating] = useState(false);

  const containerRef = useRef<HTMLDivElement>(null);
  const maxLayerRef = useRef(10);
  const zoomRef = useRef(zoom);
  zoomRef.current = zoom;
  const panRef = useRef(pan);
  panRef.current = pan;

  const touchPinchRef = useRef<{
    startDist: number;
    startZoom: number;
    originX: number;
    originY: number;
    canvasPointX: number;
    canvasPointY: number;
  } | null>(null);

  // References for drag / pan gestures
  const gestureRef = useRef<{
    startX: number;
    startY: number;
    startPanX: number;
    startPanY: number;
    startNoteX: number;
    startNoteY: number;
    moved: boolean;
    activeTouchDistance?: number;
  }>({
    startX: 0,
    startY: 0,
    startPanX: 0,
    startPanY: 0,
    startNoteX: 0,
    startNoteY: 0,
    moved: false
  });

  // Initialize note positions
  useEffect(() => {
    setPositions((prev) => {
      const updated = { ...prev };
      let changed = false;

      notes.forEach((note, index) => {
        if (!updated[note.id]) {
          changed = true;
          // If note has saved coords other than (0,0), use them; otherwise use slot
          const slot = DEFAULT_GRID_SLOTS[index % DEFAULT_GRID_SLOTS.length];
          const hasCustomCoords = (note.x > 0 || note.y > 0) && note.x < CANVAS_WIDTH && note.y < CANVAS_HEIGHT;

          updated[note.id] = {
            x: hasCustomCoords ? note.x : slot.x,
            y: hasCustomCoords ? note.y : slot.y,
            rotation: note.rotation || slot.rotation,
            layer: note.layer || index + 1
          };
          if (updated[note.id].layer > maxLayerRef.current) {
            maxLayerRef.current = updated[note.id].layer;
          }
        }
      });

      return changed ? updated : prev;
    });
  }, [notes]);

  // Center on located note if triggered from drawer
  useEffect(() => {
    if (!locatedNote || !containerRef.current) return;
    const pos = positions[locatedNote.id];
    if (pos) {
      const container = containerRef.current;
      const targetPanX = Math.round(container.clientWidth / 2 - (pos.x + NOTE_WIDTH / 2) * zoom);
      const targetPanY = Math.round(container.clientHeight / 2 - (pos.y + 110) * zoom);
      setPan({ x: targetPanX, y: targetPanY });
      onClearLocatedNote();
    }
  }, [locatedNote, positions, zoom, onClearLocatedNote]);

  // Zoom controls
  const handleZoomIn = () => {
    setZoom((z) => Math.min(1.6, +(z + 0.15).toFixed(2)));
  };

  const handleZoomOut = () => {
    setZoom((z) => Math.max(0.45, +(z - 0.15).toFixed(2)));
  };

  const handleResetView = () => {
    setIsAnimating(true);
    setZoom(1);
    setPan({ x: 0, y: 0 });
    setTimeout(() => setIsAnimating(false), 300);
  };

  // Tempel Acak (Random Scatter & Magnet Stick)
  const handleRandomScatter = () => {
    setIsAnimating(true);
    const newPositions: Record<string, NotePosition> = {};
    const margin = 20;
    const maxX = Math.max(260, CANVAS_WIDTH - NOTE_WIDTH - margin);
    const maxY = Math.max(260, CANVAS_HEIGHT - 240 - margin);

    notes.forEach((note, idx) => {
      // Calculate random playful coordinate with organic rotation
      const randX = Math.round(margin + Math.random() * (maxX - margin));
      const randY = Math.round(margin + Math.random() * (maxY - margin));
      const randRot = +(Math.random() * 8 - 4).toFixed(1); // -4deg to +4deg
      const nextLayer = ++maxLayerRef.current;

      newPositions[note.id] = {
        x: randX,
        y: randY,
        rotation: randRot,
        layer: nextLayer
      };

      // Persist to Supabase if not preview mock
      if (!note.id.startsWith('preview-')) {
        moveFamilyNote(client, {
          id: note.id,
          x: randX,
          y: randY,
          width: NOTE_WIDTH,
          height: 220,
          rotation: Math.round(randRot),
          layer: nextLayer
        }).catch(() => {});
      }
    });

    setPositions((prev) => ({ ...prev, ...newPositions }));
    setTimeout(() => setIsAnimating(false), 350);
  };

  // Rapikan (Organized Grid Alignment)
  const handleOrganizeGrid = () => {
    setIsAnimating(true);
    const newPositions: Record<string, NotePosition> = {};

    notes.forEach((note, idx) => {
      const col = idx % 3;
      const row = Math.floor(idx / 3);
      const gridX = 20 + col * (NOTE_WIDTH + 24);
      const gridY = 25 + row * 250;
      const nextLayer = ++maxLayerRef.current;

      newPositions[note.id] = {
        x: gridX,
        y: gridY,
        rotation: 0,
        layer: nextLayer
      };

      if (!note.id.startsWith('preview-')) {
        moveFamilyNote(client, {
          id: note.id,
          x: gridX,
          y: gridY,
          width: NOTE_WIDTH,
          height: 220,
          rotation: 0,
          layer: nextLayer
        }).catch(() => {});
      }
    });

    setPositions((prev) => ({ ...prev, ...newPositions }));
    setTimeout(() => setIsAnimating(false), 350);
  };

  // Canvas Panning via pointer
  const handleCanvasPointerDown = (e: React.PointerEvent<HTMLDivElement>) => {
    if (e.button !== 0 && e.pointerType === 'mouse') return;
    if (e.pointerType === 'touch' && !e.isPrimary) return;
    if (touchPinchRef.current) return;

    // Only pan if target is canvas background or viewport
    const target = e.target as HTMLElement;
    if (target.closest('.canvas-note-wrapper') || target.closest('button')) {
      return;
    }

    const container = containerRef.current;
    if (container) {
      container.setPointerCapture(e.pointerId);
    }

    gestureRef.current = {
      startX: e.clientX,
      startY: e.clientY,
      startPanX: pan.x,
      startPanY: pan.y,
      startNoteX: 0,
      startNoteY: 0,
      moved: false
    };
    setIsPanning(true);
  };

  const handleCanvasPointerMove = (e: React.PointerEvent<HTMLDivElement>) => {
    if (!isPanning) return;
    const dx = e.clientX - gestureRef.current.startX;
    const dy = e.clientY - gestureRef.current.startY;

    if (Math.abs(dx) > 3 || Math.abs(dy) > 3) {
      gestureRef.current.moved = true;
    }

    setPan({
      x: gestureRef.current.startPanX + dx,
      y: gestureRef.current.startPanY + dy
    });
  };

  const handleCanvasPointerUp = (e: React.PointerEvent<HTMLDivElement>) => {
    if (!isPanning) return;
    const container = containerRef.current;
    if (container && container.hasPointerCapture(e.pointerId)) {
      container.releasePointerCapture(e.pointerId);
    }
    setIsPanning(false);
  };

  // Note Dragging (Tempel & Geser)
  const handleNotePointerDown = (noteId: string, e: React.PointerEvent<HTMLDivElement>) => {
    if (e.button !== 0 && e.pointerType === 'mouse') return;
    if (e.pointerType === 'touch' && !e.isPrimary) return;
    if (touchPinchRef.current) return;

    // Don't drag if clicking buttons inside note
    const target = e.target as HTMLElement;
    if (target.closest('button')) return;

    e.stopPropagation();
    const currentPos = positions[noteId] || { x: 0, y: 0, rotation: 0, layer: 1 };
    const nextLayer = ++maxLayerRef.current;

    // Bring note to front immediately
    setPositions((prev) => ({
      ...prev,
      [noteId]: {
        ...currentPos,
        layer: nextLayer
      }
    }));

    (e.currentTarget as HTMLElement).setPointerCapture(e.pointerId);

    gestureRef.current = {
      startX: e.clientX,
      startY: e.clientY,
      startPanX: 0,
      startPanY: 0,
      startNoteX: currentPos.x,
      startNoteY: currentPos.y,
      moved: false
    };

    setDraggingId(noteId);
  };

  const handleNotePointerMove = (noteId: string, e: React.PointerEvent<HTMLDivElement>) => {
    if (draggingId !== noteId) return;

    const dx = (e.clientX - gestureRef.current.startX) / zoom;
    const dy = (e.clientY - gestureRef.current.startY) / zoom;

    if (Math.abs(dx) > 4 || Math.abs(dy) > 4) {
      gestureRef.current.moved = true;
    }

    // Keep within reasonable board bounds
    const newX = Math.round(gestureRef.current.startNoteX + dx);
    const newY = Math.round(gestureRef.current.startNoteY + dy);

    setPositions((prev) => {
      const current = prev[noteId];
      if (!current) return prev;
      return {
        ...prev,
        [noteId]: {
          ...current,
          x: newX,
          y: newY
        }
      };
    });
  };

  const handleNotePointerUp = (noteId: string, e: React.PointerEvent<HTMLDivElement>) => {
    if (draggingId !== noteId) return;

    const el = e.currentTarget as HTMLElement;
    if (el.hasPointerCapture(e.pointerId)) {
      el.releasePointerCapture(e.pointerId);
    }

    const pos = positions[noteId];
    setDraggingId(null);

    // If moved, save position to backend
    if (gestureRef.current.moved && pos) {
      const note = notes.find((n) => n.id === noteId);
      if (note && !note.id.startsWith('preview-')) {
        moveFamilyNote(client, {
          id: note.id,
          x: Math.max(0, Math.min(CANVAS_WIDTH - 120, pos.x)),
          y: Math.max(0, Math.min(CANVAS_HEIGHT - 120, pos.y)),
          width: NOTE_WIDTH,
          height: 220,
          rotation: Math.round(pos.rotation),
          layer: pos.layer
        }).catch(() => {});
      }
    }
  };

  // Wheel Zoom inside canvas
  const handleWheel = useCallback((e: WheelEvent) => {
    e.preventDefault();
    const zoomFactor = e.deltaY < 0 ? 0.08 : -0.08;
    setZoom((z) => Math.max(0.40, Math.min(2.0, +(z + zoomFactor).toFixed(2))));
  }, []);

  // Multi-touch pinch-to-zoom & two-finger pan (Pinch pakai jari)
  useEffect(() => {
    const el = containerRef.current;
    if (!el) return;

    el.addEventListener('wheel', handleWheel, { passive: false });

    const handleTouchStart = (e: TouchEvent) => {
      if (e.touches.length === 2) {
        // Multi-touch detected: start pinch gesture
        e.preventDefault();
        const t1 = e.touches[0];
        const t2 = e.touches[1];
        const dist = Math.hypot(t2.clientX - t1.clientX, t2.clientY - t1.clientY);
        const rect = el.getBoundingClientRect();
        const originX = (t1.clientX + t2.clientX) / 2 - rect.left;
        const originY = (t1.clientY + t2.clientY) / 2 - rect.top;
        const currentZoom = zoomRef.current;
        const currentPan = panRef.current;

        touchPinchRef.current = {
          startDist: dist,
          startZoom: currentZoom,
          originX,
          originY,
          canvasPointX: (originX - currentPan.x) / currentZoom,
          canvasPointY: (originY - currentPan.y) / currentZoom
        };

        // Reset any single-finger drag
        setDraggingId(null);
        setIsPanning(false);
      }
    };

    const handleTouchMove = (e: TouchEvent) => {
      if (e.touches.length === 2 && touchPinchRef.current) {
        e.preventDefault();
        const t1 = e.touches[0];
        const t2 = e.touches[1];
        const dist = Math.hypot(t2.clientX - t1.clientX, t2.clientY - t1.clientY);
        if (touchPinchRef.current.startDist <= 0) return;

        const scaleFactor = dist / touchPinchRef.current.startDist;
        const nextZoom = Math.max(0.40, Math.min(2.0, +(touchPinchRef.current.startZoom * scaleFactor).toFixed(3)));

        const rect = el.getBoundingClientRect();
        const newOriginX = (t1.clientX + t2.clientX) / 2 - rect.left;
        const newOriginY = (t1.clientY + t2.clientY) / 2 - rect.top;

        const newPanX = Math.round(newOriginX - touchPinchRef.current.canvasPointX * nextZoom);
        const newPanY = Math.round(newOriginY - touchPinchRef.current.canvasPointY * nextZoom);

        setZoom(nextZoom);
        setPan({ x: newPanX, y: newPanY });
      }
    };

    const handleTouchEnd = (e: TouchEvent) => {
      if (e.touches.length < 2) {
        touchPinchRef.current = null;
      }
    };

    el.addEventListener('touchstart', handleTouchStart, { passive: false });
    el.addEventListener('touchmove', handleTouchMove, { passive: false });
    el.addEventListener('touchend', handleTouchEnd, { passive: false });
    el.addEventListener('touchcancel', handleTouchEnd, { passive: false });

    return () => {
      el.removeEventListener('wheel', handleWheel);
      el.removeEventListener('touchstart', handleTouchStart);
      el.removeEventListener('touchmove', handleTouchMove);
      el.removeEventListener('touchend', handleTouchEnd);
      el.removeEventListener('touchcancel', handleTouchEnd);
    };
  }, [handleWheel]);

  return (
    <section
      className={`family-fridge-board-frame ${isFullscreen ? 'board-fullscreen' : ''}`}
      aria-label="Papan Kulkas Interaktif"
    >
      {/* 1. Header Toolbar: Gojek-Style with Fun Fridge Identity */}
      <div className="fridge-board-header">
        <div className="fridge-header-brand">
          <div className="fridge-badge-icon" title="Papan Kulkas Bersama">
            <span>🧊</span>
          </div>
          <div>
            <div className="fridge-header-title-row">
              <h2 className="fridge-header-title">Papan Kulkas Keluarga</h2>
              <span className="fridge-count-tag">{notes.length} Note</span>
            </div>
            <p className="fridge-header-sub">Bisa di-zoom, geser &amp; tempel bebas</p>
          </div>
        </div>

        <div className="fridge-header-primary-actions">
          <button
            type="button"
            className="fridge-btn-new-note"
            onClick={onOpenCreateNote}
            title="Tempel catatan kulkas baru"
          >
            <Plus size={16} />
            <span>+ Buat Note</span>
          </button>
          <button
            type="button"
            className="fridge-btn-drawer"
            onClick={onOpenNotesDrawer}
            title="Buka daftar lengkap catatan"
          >
            <List size={15} />
            <span className="hide-on-mobile">Daftar</span>
          </button>
        </div>
      </div>

      {/* 2. Interactive Tool Strip (Zoom In/Out, Random Scatter, Organize) */}
      <div className="fridge-toolbar-strip">
        {/* Zoom Controls */}
        <div className="fridge-zoom-group">
          <button
            type="button"
            className="fridge-tool-btn"
            onClick={handleZoomOut}
            title="Zoom Out (Perkecil papan)"
            disabled={zoom <= 0.45}
          >
            <ZoomOut size={15} />
          </button>
          <button
            type="button"
            className="fridge-zoom-pill"
            onClick={handleResetView}
            title="Reset Zoom ke 100%"
          >
            <span>{Math.round(zoom * 100)}%</span>
            <RotateCcw size={11} className="zoom-reset-icon" />
          </button>
          <button
            type="button"
            className="fridge-tool-btn"
            onClick={handleZoomIn}
            title="Zoom In (Perbesar papan)"
            disabled={zoom >= 1.6}
          >
            <ZoomIn size={15} />
          </button>
        </div>

        {/* Playful Actions: Tempel Random & Rapikan */}
        <div className="fridge-action-group">
          <button
            type="button"
            className="fridge-tool-action-btn fun-scatter"
            onClick={handleRandomScatter}
            title="Tempel acak di papan kulkas secara organik"
          >
            <Shuffle size={14} />
            <span>Tempel Random</span>
          </button>
          <button
            type="button"
            className="fridge-tool-action-btn"
            onClick={handleOrganizeGrid}
            title="Rapikan catatan dalam susunan rapi"
          >
            <Grid size={14} />
            <span>Rapikan</span>
          </button>
          <button
            type="button"
            className="fridge-tool-btn"
            onClick={() => setIsFullscreen((prev) => !prev)}
            title={isFullscreen ? 'Perkecil tampilan' : 'Tampilan layar penuh'}
          >
            {isFullscreen ? <Minimize2 size={15} /> : <Maximize2 size={15} />}
          </button>
        </div>
      </div>

      {/* 3. The Fridge Door Canvas Viewport */}
      <div
        ref={containerRef}
        className={`fridge-canvas-viewport ${isPanning ? 'is-panning' : ''}`}
        onPointerDown={handleCanvasPointerDown}
        onPointerMove={handleCanvasPointerMove}
        onPointerUp={handleCanvasPointerUp}
        onPointerCancel={handleCanvasPointerUp}
      >
        {/* Transformable Canvas Surface */}
        <div
          className={`fridge-surface-plane ${isAnimating ? 'is-animating' : ''}`}
          style={{
            width: `${CANVAS_WIDTH}px`,
            height: `${CANVAS_HEIGHT}px`,
            transform: `translate3d(${pan.x}px, ${pan.y}px, 0) scale(${zoom})`,
            transformOrigin: '0 0'
          }}
        >
          {/* Notes positioned on the canvas */}
          {notes.map((note, idx) => {
            const pos = positions[note.id] || {
              x: 20 + (idx % 3) * (NOTE_WIDTH + 24),
              y: 25 + Math.floor(idx / 3) * 250,
              rotation: 0,
              layer: idx + 1
            };
            const isDragging = draggingId === note.id;

            return (
              <div
                key={note.id}
                className={`canvas-note-wrapper ${isDragging ? 'is-dragging-card' : ''}`}
                style={{
                  position: 'absolute',
                  left: `${pos.x}px`,
                  top: `${pos.y}px`,
                  width: `${NOTE_WIDTH}px`,
                  zIndex: isDragging ? 9999 : pos.layer,
                  transform: `rotate(${pos.rotation}deg)`
                }}
                onPointerDown={(e) => handleNotePointerDown(note.id, e)}
                onPointerMove={(e) => handleNotePointerMove(note.id, e)}
                onPointerUp={(e) => handleNotePointerUp(note.id, e)}
                onPointerCancel={(e) => handleNotePointerUp(note.id, e)}
              >
                <FamilyNoteCard
                  client={client}
                  note={note}
                  index={idx}
                  onEdit={onEditNote}
                  onArchive={onArchiveNote}
                  isDragging={isDragging}
                />
              </div>
            );
          })}

          {/* Empty slot on canvas: "+ Tempel Note Baru" */}
          <div
            className="canvas-note-wrapper"
            style={{
              position: 'absolute',
              left: `${notes.length > 0 ? (positions[notes[notes.length - 1]?.id]?.x || 20) + (NOTE_WIDTH + 20) : 20}px`,
              top: `${notes.length > 0 ? (positions[notes[notes.length - 1]?.id]?.y || 25) : 25}px`,
              width: `${NOTE_WIDTH}px`,
              zIndex: 1
            }}
          >
            <button
              type="button"
              className="fun-new-note-slot canvas-slot"
              onClick={onOpenCreateNote}
              title="Tempel catatan kulkas baru"
            >
              <div className="fun-slot-magnet">
                <span>🧲</span>
              </div>
              <div className="fun-slot-icon-box">
                <Smile size={24} className="text-amber-500" />
              </div>
              <span className="fun-slot-label">Tempel Pesan Baru</span>
              <span className="fun-slot-sub">Ketik pesan, coret jari, atau foto</span>
            </button>
          </div>
        </div>

        {/* Bottom Floating Hint Overlay */}
        <div className="fridge-canvas-hint">
          <span>🖐️ Cubit 2 jari untuk zoom in/out · Geser &amp; tempel bebas</span>
        </div>
      </div>
    </section>
  );
}
