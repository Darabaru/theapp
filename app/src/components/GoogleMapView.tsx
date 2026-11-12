import React, { useState } from 'react';
import { MapPin, Navigation, ExternalLink, Image as ImageIcon, Map as MapIcon, Layers, Camera } from 'lucide-react';

export interface MarkerItem {
  lat: number;
  lng: number;
  title: string;
  category?: string;
  description?: string;
}

export interface GoogleMapViewProps {
  lat?: number;
  lng?: number;
  zoom?: number;
  title?: string;
  subtitle?: string;
  height?: string | number;
  className?: string;
  interactive?: boolean;
  showDirectionsBtn?: boolean;
  mini?: boolean;
  markers?: MarkerItem[];
  photoUrl?: string;
  canChangePhoto?: boolean;
  onPhotoChangeRequest?: () => void;
  style?: React.CSSProperties;
}

export function GoogleMapView({
  lat = -6.185265,
  lng = 106.678120,
  zoom = 16,
  title = 'Posyandu Kasih Ibu RW 07',
  subtitle = 'Balai Warga RW 07 Cipondoh Indah',
  height = '100%',
  className = '',
  interactive = true,
  showDirectionsBtn = true,
  mini = false,
  markers = [],
  photoUrl = '/assets/community-clean.png',
  canChangePhoto = false,
  onPhotoChangeRequest,
  style = {}
}: GoogleMapViewProps) {
  const [viewMode, setViewMode] = useState<'map' | 'photo'>('map');

  const directionsUrl = `https://www.google.com/maps/dir/?api=1&destination=${lat},${lng}`;
  const fullMapsUrl = `https://www.google.com/maps/search/?api=1&query=${lat},${lng}`;

  // OpenStreetMap embed URL with precise bounding box (100% reliable, zero API key required, zero iframe errors)
  const deltaLng = 0.0055;
  const deltaLat = 0.0035;
  const osmEmbedUrl = `https://www.openstreetmap.org/export/embed.html?bbox=${(lng - deltaLng).toFixed(6)}%2C${(lat - deltaLat).toFixed(6)}%2C${(lng + deltaLng).toFixed(6)}%2C${(lat + deltaLat).toFixed(6)}&layer=mapnik&marker=${lat.toFixed(6)}%2C${lng.toFixed(6)}`;

  if (mini) {
    return (
      <a
        href={directionsUrl}
        target="_blank"
        rel="noopener noreferrer"
        className={`google-map-mini-thumb ${className}`}
        title={`Buka rute ke ${title} di Google Maps`}
        style={{
          position: 'relative',
          width: '100%',
          height: '100%',
          borderRadius: '12px',
          overflow: 'hidden',
          background: 'linear-gradient(135deg, #eff6ff 0%, #dbeafe 100%)',
          display: 'flex',
          alignItems: 'center',
          justifyContent: 'center',
          boxShadow: 'inset 0 0 0 1px rgba(0,0,0,0.06)',
          textDecoration: 'none',
          ...style
        }}
      >
        {/* Crisp vector street & park layout matching Google Maps thumbnail */}
        <svg
          width="100%"
          height="100%"
          viewBox="0 0 100 100"
          preserveAspectRatio="none"
          style={{ position: 'absolute', top: 0, left: 0, opacity: 0.75 }}
        >
          <rect width="100" height="100" fill="#f8fafc" />
          <path d="M 0 35 Q 40 42 100 25" stroke="#cbd5e1" strokeWidth="8" fill="none" />
          <path d="M 0 35 Q 40 42 100 25" stroke="#ffffff" strokeWidth="6" fill="none" />
          <path d="M 46 0 L 54 100" stroke="#cbd5e1" strokeWidth="9" fill="none" />
          <path d="M 46 0 L 54 100" stroke="#ffffff" strokeWidth="7" fill="none" />
          <circle cx="75" cy="40" r="18" fill="#dcfce7" opacity="0.8" />
          <path d="M 0 75 L 100 70" stroke="#cbd5e1" strokeWidth="6" fill="none" />
          <path d="M 0 75 L 100 70" stroke="#ffffff" strokeWidth="4.5" fill="none" />
        </svg>

        {/* Centered Google Maps teardrop pin */}
        <div
          style={{
            position: 'relative',
            zIndex: 2,
            filter: 'drop-shadow(0 3px 6px rgba(220, 38, 38, 0.45))',
            display: 'flex',
            flexDirection: 'column',
            alignItems: 'center',
            gap: '2px'
          }}
        >
          <MapPin size={24} fill="#ea4335" color="#ffffff" strokeWidth={1.5} />
          <span style={{
            fontSize: '0.62rem',
            fontWeight: 800,
            color: '#1e3a8a',
            background: 'rgba(255,255,255,0.92)',
            padding: '1px 6px',
            borderRadius: '10px',
            whiteSpace: 'nowrap'
          }}>
            Google Maps
          </span>
        </div>
      </a>
    );
  }

  return (
    <div
      className={`google-map-container ${className}`}
      style={{
        position: 'relative',
        width: '100%',
        height: typeof height === 'number' ? `${height}px` : height,
        borderRadius: '16px',
        overflow: 'hidden',
        backgroundColor: '#f1f5f9',
        ...style
      }}
    >
      {viewMode === 'map' ? (
        <iframe
          title={title}
          src={osmEmbedUrl}
          style={{
            width: '100%',
            height: '100%',
            border: 0,
            pointerEvents: interactive ? 'auto' : 'none'
          }}
          loading="lazy"
          allowFullScreen
        />
      ) : (
        <div style={{ position: 'relative', width: '100%', height: '100%', background: '#0f172a' }}>
          <img
            src={photoUrl}
            alt={title}
            style={{
              width: '100%',
              height: '100%',
              objectFit: 'cover',
              display: 'block'
            }}
          />
          <div style={{
            position: 'absolute',
            bottom: 0,
            left: 0,
            right: 0,
            padding: '24px 12px 10px',
            background: 'linear-gradient(to top, rgba(15, 23, 42, 0.85) 0%, transparent 100%)',
            color: '#ffffff',
            display: 'flex',
            justifyContent: 'space-between',
            alignItems: 'flex-end'
          }}>
            <div>
              <strong style={{ fontSize: '0.85rem', display: 'block' }}>{title}</strong>
              <span style={{ fontSize: '0.72rem', color: '#cbd5e1' }}>{subtitle}</span>
            </div>
            {canChangePhoto && onPhotoChangeRequest ? (
              <button
                type="button"
                onClick={onPhotoChangeRequest}
                style={{
                  background: 'rgba(255, 255, 255, 0.25)',
                  border: '1px solid rgba(255, 255, 255, 0.4)',
                  color: '#ffffff',
                  borderRadius: '16px',
                  padding: '4px 10px',
                  fontSize: '0.7rem',
                  fontWeight: 700,
                  cursor: 'pointer',
                  display: 'flex',
                  alignItems: 'center',
                  gap: '4px',
                  backdropFilter: 'blur(4px)'
                }}
              >
                <Camera size={12}/> Ganti Foto
              </button>
            ) : null}
          </div>
        </div>
      )}

      {/* Floating Google Maps Brand & Quick Link Bar */}
      <div
        style={{
          position: 'absolute',
          top: '8px',
          left: '8px',
          right: '8px',
          display: 'flex',
          justifyContent: 'space-between',
          alignItems: 'center',
          pointerEvents: 'none',
          zIndex: 10,
          gap: '6px'
        }}
      >
        <div
          style={{
            background: 'rgba(255, 255, 255, 0.95)',
            backdropFilter: 'blur(8px)',
            padding: '4px 10px',
            borderRadius: '20px',
            boxShadow: '0 2px 8px rgba(0, 0, 0, 0.12)',
            display: 'flex',
            alignItems: 'center',
            gap: '6px',
            fontSize: '0.72rem',
            fontWeight: 800,
            color: '#0f172a',
            pointerEvents: 'auto',
            maxWidth: '65%'
          }}
        >
          <MapPin size={13} style={{ color: '#ea4335', flexShrink: 0 }} />
          <span style={{ overflow: 'hidden', textOverflow: 'ellipsis', whiteSpace: 'nowrap', fontWeight: 700 }}>
            {title}
          </span>
        </div>

        <div style={{ display: 'flex', gap: '5px', pointerEvents: 'auto' }}>
          {/* Mode Switcher: Peta / Foto */}
          <button
            type="button"
            onClick={() => setViewMode(viewMode === 'map' ? 'photo' : 'map')}
            title={viewMode === 'map' ? 'Lihat Foto Posyandu' : 'Lihat Peta Interaktif'}
            style={{
              background: 'rgba(255, 255, 255, 0.95)',
              border: '1px solid rgba(0, 0, 0, 0.1)',
              borderRadius: '20px',
              padding: '4px 9px',
              fontSize: '0.7rem',
              fontWeight: 700,
              display: 'inline-flex',
              alignItems: 'center',
              gap: '4px',
              boxShadow: '0 2px 6px rgba(0, 0, 0, 0.12)',
              cursor: 'pointer',
              color: '#1e293b'
            }}
          >
            {viewMode === 'map' ? (
              <>
                <ImageIcon size={12} style={{ color: '#0052cc' }} />
                <span>Foto</span>
              </>
            ) : (
              <>
                <MapIcon size={12} style={{ color: '#16a34a' }} />
                <span>Peta</span>
              </>
            )}
          </button>

          {showDirectionsBtn && (
            <a
              href={directionsUrl}
              target="_blank"
              rel="noopener noreferrer"
              title="Petunjuk Arah Rute Google Maps"
              style={{
                background: '#1a73e8',
                color: '#ffffff',
                padding: '4px 10px',
                borderRadius: '20px',
                fontSize: '0.72rem',
                fontWeight: 700,
                display: 'inline-flex',
                alignItems: 'center',
                gap: '4px',
                boxShadow: '0 2px 8px rgba(26, 115, 232, 0.35)',
                textDecoration: 'none'
              }}
            >
              <Navigation size={12} />
              <span>Rute</span>
            </a>
          )}
        </div>
      </div>

      {/* Floating Bottom Quick Link to Real Google Maps */}
      <div
        style={{
          position: 'absolute',
          bottom: '8px',
          right: '8px',
          display: 'flex',
          gap: '6px',
          zIndex: 10
        }}
      >
        <a
          href={fullMapsUrl}
          target="_blank"
          rel="noopener noreferrer"
          title="Buka Peta Penuh di Google Maps"
          style={{
            background: 'rgba(255, 255, 255, 0.95)',
            border: '1px solid rgba(0, 0, 0, 0.1)',
            borderRadius: '20px',
            padding: '4px 9px',
            fontSize: '0.68rem',
            fontWeight: 700,
            display: 'inline-flex',
            alignItems: 'center',
            gap: '4px',
            boxShadow: '0 2px 6px rgba(0,0,0,0.12)',
            color: '#1a73e8',
            textDecoration: 'none'
          }}
        >
          <span>Google Maps</span>
          <ExternalLink size={11} />
        </a>
      </div>
    </div>
  );
}
