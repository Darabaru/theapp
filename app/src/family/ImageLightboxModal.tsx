import React, { useState, useEffect } from 'react';
import { X, ZoomIn, ZoomOut, RotateCcw } from 'lucide-react';

interface ImageLightboxModalProps {
  src: string;
  alt?: string;
  onClose: () => void;
}

export function ImageLightboxModal({ src, alt = 'Foto', onClose }: ImageLightboxModalProps) {
  const [scale, setScale] = useState(1);

  // Close on Escape key
  useEffect(() => {
    const handleKeyDown = (e: KeyboardEvent) => {
      if (e.key === 'Escape') onClose();
    };
    window.addEventListener('keydown', handleKeyDown);
    return () => window.removeEventListener('keydown', handleKeyDown);
  }, [onClose]);

  const zoomIn = (e: React.MouseEvent) => {
    e.stopPropagation();
    setScale((s) => Math.min(3, +(s + 0.25).toFixed(2)));
  };

  const zoomOut = (e: React.MouseEvent) => {
    e.stopPropagation();
    setScale((s) => Math.max(0.6, +(s - 0.25).toFixed(2)));
  };

  const resetZoom = (e: React.MouseEvent) => {
    e.stopPropagation();
    setScale(1);
  };

  return (
    <div className="image-lightbox-overlay" onClick={onClose} role="dialog" aria-modal="true">
      {/* Top Floating Controls */}
      <div className="image-lightbox-toolbar" onClick={(e) => e.stopPropagation()}>
        <button
          type="button"
          className="lightbox-tool-btn"
          onClick={zoomOut}
          disabled={scale <= 0.6}
          title="Zoom Out"
        >
          <ZoomOut size={16} />
        </button>
        <button
          type="button"
          className="lightbox-zoom-pill"
          onClick={resetZoom}
          title="Reset Zoom (100%)"
        >
          <span>{Math.round(scale * 100)}%</span>
          <RotateCcw size={11} style={{ opacity: 0.7 }} />
        </button>
        <button
          type="button"
          className="lightbox-tool-btn"
          onClick={zoomIn}
          disabled={scale >= 3}
          title="Zoom In"
        >
          <ZoomIn size={16} />
        </button>
        <button
          type="button"
          className="lightbox-close-btn"
          onClick={onClose}
          title="Tutup (Esc)"
        >
          <X size={18} />
        </button>
      </div>

      {/* Main Image Preview with smooth CSS zoom */}
      <div className="image-lightbox-stage" onClick={onClose}>
        <img
          src={src}
          alt={alt}
          className="image-lightbox-img"
          style={{
            transform: `scale(${scale})`,
            transition: 'transform 0.2s cubic-bezier(0.34, 1.56, 0.64, 1)'
          }}
          onClick={(e) => {
            e.stopPropagation();
            // Toggle zoom on click (1x <-> 1.75x)
            setScale((s) => (s > 1.2 ? 1 : 1.75));
          }}
        />
      </div>

      {/* Bottom Hint */}
      <div className="image-lightbox-hint">
        <span>Ketuk foto untuk zoom · Klik di luar atau tombol X untuk menutup</span>
      </div>
    </div>
  );
}
