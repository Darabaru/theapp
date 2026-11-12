import React, { useEffect, useRef, useState } from 'react';
import { Loader } from '@googlemaps/js-api-loader';
import { MapPin, Navigation, ExternalLink, Layers, ZoomIn, ZoomOut } from 'lucide-react';

interface MarkerItem {
  lat: number;
  lng: number;
  title: string;
  category?: string;
  description?: string;
}

interface GoogleMapViewProps {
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
  style?: React.CSSProperties;
}

export function GoogleMapView({
  lat = -6.185265,
  lng = 106.678120,
  zoom = 16,
  title = 'Posyandu Kasih Ibu RW 07',
  subtitle = 'Balai Warga Komplek Poris Indah, Kel. Cipondoh Indah',
  height = '100%',
  className = '',
  interactive = true,
  showDirectionsBtn = true,
  mini = false,
  markers = [],
  style = {}
}: GoogleMapViewProps) {
  const mapRef = useRef<HTMLDivElement>(null);
  const [useJsApi, setUseJsApi] = useState<boolean>(false);
  const [mapType, setMapType] = useState<'roadmap' | 'satellite'>('roadmap');
  const [currentZoom, setCurrentZoom] = useState<number>(zoom);

  const apiKey = (import.meta.env.VITE_GOOGLE_MAPS_API_KEY as string | undefined) || '';

  const directionsUrl = `https://www.google.com/maps/dir/?api=1&destination=${lat},${lng}&destination_place_id=Posyandu+Kasih+Ibu+RW+07`;
  const fullMapsUrl = `https://www.google.com/maps/search/?api=1&query=${lat},${lng}`;

  useEffect(() => {
    if (!apiKey || !mapRef.current) {
      setUseJsApi(false);
      return;
    }

    let isMounted = true;
    const loader = new Loader({
      apiKey,
      version: 'weekly',
      libraries: ['places']
    });

    loader.load().then((google) => {
      if (!isMounted || !mapRef.current) return;
      setUseJsApi(true);

      const map = new google.maps.Map(mapRef.current, {
        center: { lat, lng },
        zoom,
        mapTypeId: mapType,
        disableDefaultUI: !interactive,
        zoomControl: interactive,
        streetViewControl: false,
        mapTypeControl: false,
        fullscreenControl: false,
        gestureHandling: interactive ? 'cooperative' : 'none'
      });

      // Main pin marker
      new google.maps.Marker({
        position: { lat, lng },
        map,
        title,
        animation: google.maps.Animation.DROP,
        icon: {
          path: google.maps.SymbolPath.CIRCLE,
          scale: 8,
          fillColor: '#ef4444',
          fillOpacity: 1,
          strokeColor: '#ffffff',
          strokeWeight: 2,
        }
      });

      // Extra markers (e.g. cadre route stops)
      markers.forEach((m) => {
        new google.maps.Marker({
          position: { lat: m.lat, lng: m.lng },
          map,
          title: m.title,
          label: {
            text: m.title.substring(0, 1),
            color: '#ffffff',
            fontSize: '11px',
            fontWeight: '700'
          }
        });
      });
    }).catch(() => {
      if (isMounted) setUseJsApi(false);
    });

    return () => {
      isMounted = false;
    };
  }, [apiKey, lat, lng, zoom, mapType, interactive]);

  // Fallback / Standalone embed URL (Guaranteed to work 100% on any browser without API key restriction)
  const embedUrl = `https://maps.google.com/maps?q=${lat},${lng}+(${encodeURIComponent(title)})&t=${mapType === 'satellite' ? 'k' : 'm'}&z=${currentZoom}&ie=UTF8&iwloc=&output=embed`;

  if (mini) {
    return (
      <div
        className={`google-map-mini-thumb ${className}`}
        style={{
          position: 'relative',
          width: '100%',
          height: '100%',
          borderRadius: '12px',
          overflow: 'hidden',
          background: 'linear-gradient(135deg, #f1f5f9 0%, #e2e8f0 100%)',
          display: 'flex',
          alignItems: 'center',
          justifyContent: 'center',
          boxShadow: 'inset 0 0 0 1px rgba(0,0,0,0.06)',
          ...style
        }}
      >
        {/* Crisp vector street & park layout matching Google Maps iOS thumbnail */}
        <svg
          width="100%"
          height="100%"
          viewBox="0 0 100 100"
          preserveAspectRatio="none"
          style={{ position: 'absolute', top: 0, left: 0, opacity: 0.7 }}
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

        {/* Crisp centered Google Maps teardrop pin */}
        <div
          style={{
            position: 'relative',
            zIndex: 2,
            filter: 'drop-shadow(0 3px 5px rgba(220, 38, 38, 0.45))',
            display: 'flex',
            alignItems: 'center',
            justifyContent: 'center'
          }}
        >
          <MapPin size={22} fill="#ea4335" color="#ffffff" strokeWidth={1.5} />
        </div>
      </div>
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
        backgroundColor: '#e2e8f0',
        ...style
      }}
    >
      {useJsApi ? (
        <div ref={mapRef} style={{ width: '100%', height: '100%' }} />
      ) : (
        <iframe
          title={title}
          src={embedUrl}
          style={{
            width: '100%',
            height: '100%',
            border: 0,
            pointerEvents: interactive ? 'auto' : 'none'
          }}
          loading="lazy"
          allowFullScreen
        />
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
          zIndex: 10
        }}
      >
        <div
          style={{
            background: 'rgba(255, 255, 255, 0.94)',
            backdropFilter: 'blur(8px)',
            padding: '4px 10px',
            borderRadius: '20px',
            boxShadow: '0 2px 8px rgba(0, 0, 0, 0.15)',
            display: 'flex',
            alignItems: 'center',
            gap: '6px',
            fontSize: '0.72rem',
            fontWeight: 800,
            color: '#0f172a',
            pointerEvents: 'auto'
          }}
        >
          <MapPin size={13} style={{ color: '#ea4335', flexShrink: 0 }} />
          <span style={{ maxWidth: '160px', overflow: 'hidden', textOverflow: 'ellipsis', whiteSpace: 'nowrap', fontWeight: 600 }}>
            {title}
          </span>
        </div>

        {showDirectionsBtn && (
          <a
            href={directionsUrl}
            target="_blank"
            rel="noopener noreferrer"
            title="Petunjuk Arah Rute Google Maps"
            style={{
              background: '#1a73e8',
              color: '#ffffff',
              padding: '5px 10px',
              borderRadius: '20px',
              fontSize: '0.72rem',
              fontWeight: 700,
              display: 'inline-flex',
              alignItems: 'center',
              gap: '4px',
              boxShadow: '0 2px 8px rgba(26, 115, 232, 0.35)',
              textDecoration: 'none',
              pointerEvents: 'auto'
            }}
          >
            <Navigation size={12} />
            <span>Rute</span>
          </a>
        )}
      </div>

      {/* Floating Bottom Quick Controls */}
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
        <button
          type="button"
          onClick={() => setMapType(mapType === 'roadmap' ? 'satellite' : 'roadmap')}
          title={mapType === 'roadmap' ? 'Tampilan Satelit' : 'Tampilan Peta Jalan'}
          style={{
            background: 'rgba(255, 255, 255, 0.95)',
            border: '1px solid rgba(0, 0, 0, 0.1)',
            borderRadius: '8px',
            width: '28px',
            height: '28px',
            display: 'grid',
            placeItems: 'center',
            cursor: 'pointer',
            boxShadow: '0 2px 6px rgba(0,0,0,0.12)',
            color: '#334155'
          }}
        >
          <Layers size={14} />
        </button>

        <a
          href={fullMapsUrl}
          target="_blank"
          rel="noopener noreferrer"
          title="Buka Peta Penuh Google Maps"
          style={{
            background: 'rgba(255, 255, 255, 0.95)',
            border: '1px solid rgba(0, 0, 0, 0.1)',
            borderRadius: '8px',
            width: '28px',
            height: '28px',
            display: 'grid',
            placeItems: 'center',
            cursor: 'pointer',
            boxShadow: '0 2px 6px rgba(0,0,0,0.12)',
            color: '#1a73e8'
          }}
        >
          <ExternalLink size={14} />
        </a>
      </div>
    </div>
  );
}
