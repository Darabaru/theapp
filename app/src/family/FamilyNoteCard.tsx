import { useEffect, useState } from 'react';
import type { SupabaseClient } from '@supabase/supabase-js';
import { Edit3, Archive, Clock } from 'lucide-react';
import type { FamilyNote, FamilyNoteElement } from './types';
import {
  getFamilyNoteElements,
  getAuthenticatedMediaUrl,
  releaseAuthenticatedMediaUrl
} from './familyApi';
import { ImageLightboxModal } from './ImageLightboxModal';

interface FamilyNoteCardProps {
  client: SupabaseClient;
  note: FamilyNote;
  index: number;
  onEdit: (note: FamilyNote) => void;
  onArchive: (note: FamilyNote) => void;
  style?: React.CSSProperties;
  className?: string;
  isDragging?: boolean;
}

// 6 Fun Fridge Magnets
const FRIDGE_MAGNETS = [
  { emoji: '🍓', color: '#fee2e2', border: '#fca5a5' },
  { emoji: '🥑', color: '#dcfce7', border: '#86efac' },
  { emoji: '⭐', color: '#fef3c7', border: '#fcd34d' },
  { emoji: '🍩', color: '#fce7f3', border: '#f472b6' },
  { emoji: '🍊', color: '#ffedd5', border: '#fdba74' },
  { emoji: '❤️', color: '#ffe4e6', border: '#fda4af' }
];

// Playful stable rotation angles (repeating pattern, zero jitter)
const ROTATIONS = [-1.8, 1.6, -1.2, 2.0, -1.5, 1.2];

export function FamilyNoteCard({
  client,
  note,
  index,
  onEdit,
  onArchive,
  style,
  className = '',
  isDragging = false
}: FamilyNoteCardProps) {
  const [elements, setElements] = useState<FamilyNoteElement[]>([]);
  const [imageUrls, setImageUrls] = useState<Record<string, string>>({});
  const [showLightbox, setShowLightbox] = useState(false);

  useEffect(() => {
    if (note.id.startsWith('preview-')) return;
    let active = true;
    const fetchElements = async () => {
      try {
        const els = await getFamilyNoteElements(client, note.id);
        if (active) {
          setElements(els);
          for (const el of els) {
            if (el.kind === 'image' && el.media_path) {
              try {
                const url = await getAuthenticatedMediaUrl(client, el.media_path);
                if (active) {
                  setImageUrls((prev) => ({ ...prev, [el.media_path!]: url }));
                }
              } catch (_) {}
            }
          }
        }
      } catch (_) {}
    };

    fetchElements();

    return () => {
      active = false;
      for (const el of elements) {
        if (el.kind === 'image' && el.media_path) {
          releaseAuthenticatedMediaUrl(el.media_path);
        }
      }
    };
  }, [client, note.id, note.content_revision]);

  // Expiration label
  const getExpirationLabel = () => {
    if (!note.expires_at) return 'Permanen';
    const exp = new Date(note.expires_at);
    const now = new Date();
    const diffHours = Math.round((exp.getTime() - now.getTime()) / (1000 * 60 * 60));
    if (diffHours < 24) return `Sisa ${Math.max(1, diffHours)} jam`;
    const diffDays = Math.round(diffHours / 24);
    return `Sisa ${diffDays} hari`;
  };

  // Detect smart sticker category
  const getCategorySticker = () => {
    const text = (note.title + ' ' + note.body).toLowerCase();
    if (text.includes('belanja') || text.includes('pasar') || text.includes('sayur') || text.includes('telur')) {
      return { label: 'Belanja', icon: '🛒', bg: '#fef08a', color: '#854d0e' };
    }
    if (text.includes('posyandu') || text.includes('balita') || text.includes('anak') || text.includes('kms')) {
      return { label: 'Posyandu', icon: '👶', bg: '#bbf7d0', color: '#166534' };
    }
    if (text.includes('makan') || text.includes('masak') || text.includes('resep') || text.includes('menu')) {
      return { label: 'Makan Bareng', icon: '🍲', bg: '#fed7aa', color: '#9a3412' };
    }
    if (text.includes('ingat') || text.includes('penting') || text.includes('arisan') || text.includes('rapat')) {
      return { label: 'Penting', icon: '📌', bg: '#bae6fd', color: '#075985' };
    }
    return { label: 'Catatan', icon: '✨', bg: '#f1f5f9', color: '#334155' };
  };

  const sticker = getCategorySticker();
  const magnet = FRIDGE_MAGNETS[index % FRIDGE_MAGNETS.length];
  const rot = note.rotation !== undefined && note.rotation !== 0 ? note.rotation : ROTATIONS[index % ROTATIONS.length];

  const imageElement = elements.find((el) => el.kind === 'image' && el.media_path);

  return (
    <article
      className={`fun-sticky-note color-${note.color} ${isDragging ? 'is-dragging' : ''} ${className}`}
      style={{
        transform: `rotate(${rot}deg)`,
        ...style
      }}
    >
      {/* 3D Cute Fridge Magnet at the Top */}
      <div
        className="fridge-magnet-button"
        style={{
          background: magnet.color,
          borderColor: magnet.border
        }}
        title={`Magnet Kulkas ${magnet.emoji}`}
      >
        <span className="magnet-emoji">{magnet.emoji}</span>
      </div>

      {/* Header: Sticker badge & Actions */}
      <div className="fun-note-head">
        <span
          className="fun-note-sticker"
          style={{ background: sticker.bg, color: sticker.color }}
        >
          <span style={{ marginRight: '3px' }}>{sticker.icon}</span>
          <span>{sticker.label}</span>
        </span>

        <div className="fun-note-actions">
          <button
            type="button"
            className="fun-action-btn"
            onPointerDown={(e) => e.stopPropagation()}
            onClick={(e) => {
              e.stopPropagation();
              onEdit(note);
            }}
            title="Edit catatan"
          >
            <Edit3 size={13} />
          </button>
          <button
            type="button"
            className="fun-action-btn"
            onPointerDown={(e) => e.stopPropagation()}
            onClick={(e) => {
              e.stopPropagation();
              onArchive(note);
            }}
            title="Pindahkan ke arsip"
          >
            <Archive size={13} />
          </button>
        </div>
      </div>

      {/* Title */}
      <h3 className="fun-note-title">{note.title || 'Catatan Kulkas'}</h3>

      {/* Image if present (Click to zoom) */}
      {imageElement && imageElement.media_path && imageUrls[imageElement.media_path] && (
        <div
          className="note-photo-thumbnail-box"
          onClick={(e) => {
            e.stopPropagation();
            setShowLightbox(true);
          }}
          title="Klik untuk melihat foto lebih besar"
        >
          <img
            src={imageUrls[imageElement.media_path]}
            alt="Foto catatan"
            className="fun-note-photo"
          />
          <span className="photo-zoom-badge">🔍 Zoom</span>
        </div>
      )}

      {showLightbox && imageElement && imageElement.media_path && imageUrls[imageElement.media_path] && (
        <ImageLightboxModal
          src={imageUrls[imageElement.media_path]}
          alt={note.title}
          onClose={() => setShowLightbox(false)}
        />
      )}

      {/* Body Content */}
      <p className="fun-note-body">{note.body}</p>

      {/* Footer: Expiration */}
      <div className="fun-note-footer">
        <span className="fun-time-pill">
          <Clock size={11} />
          <span>{getExpirationLabel()}</span>
        </span>
      </div>

      {/* Tactile paper fold corner at bottom-right */}
      <div className="paper-corner-curl" aria-hidden="true" />
    </article>
  );
}
