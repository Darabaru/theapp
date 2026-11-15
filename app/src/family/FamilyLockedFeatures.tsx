import { useState } from 'react';
import { UtensilsCrossed, Lock, X, Info } from 'lucide-react';
import type { FamilyFeature } from './types';

interface FamilyLockedFeaturesProps {
  features: FamilyFeature[];
}

export function FamilyLockedFeatures({ features }: FamilyLockedFeaturesProps) {
  const [selectedFeature, setSelectedFeature] = useState<FamilyFeature | null>(null);

  const makanBarengFeature: FamilyFeature = features.find((f) => f.code === 'makan_bareng') || {
    code: 'makan_bareng',
    title: 'Makan Bareng',
    description: 'Rencanakan menu dan usulkan ide masakan bersama keluarga. Hadir di tahap berikutnya.',
    status: 'locked'
  };

  return (
    <>
      {/* Banner Style like GoFood card in Gojek */}
      <div
        className="makan-bareng-banner"
        onClick={() => setSelectedFeature(makanBarengFeature)}
        role="button"
        tabIndex={0}
        title="Ketuk untuk melihat informasi fitur"
      >
        <div className="makan-info-left">
          <div className="makan-icon-box">
            <UtensilsCrossed size={20} />
          </div>
          <div>
            <h4 className="makan-title">{makanBarengFeature.title}</h4>
            <p className="makan-sub">{makanBarengFeature.description}</p>
          </div>
        </div>
        <span className="makan-status-pill">
          <Lock size={10} style={{ display: 'inline', marginRight: 3 }} />
          Segera Hadir
        </span>
      </div>

      {/* Modal info */}
      {selectedFeature && (
        <div className="family-modal-overlay" onClick={() => setSelectedFeature(null)}>
          <div className="family-modal-box" onClick={(e) => e.stopPropagation()}>
            <div className="modal-header-bar">
              <div style={{ display: 'flex', alignItems: 'center', gap: '0.45rem' }}>
                <Lock size={16} className="text-slate-500" />
                <h3>{selectedFeature.title}</h3>
              </div>
              <button
                type="button"
                className="modal-close-btn"
                onClick={() => setSelectedFeature(null)}
                title="Tutup"
              >
                <X size={18} />
              </button>
            </div>
            <div className="modal-body-form">
              <div style={{ display: 'flex', alignItems: 'center', gap: '0.75rem' }}>
                <div className="makan-icon-box" style={{ width: '48px', height: '48px' }}>
                  <UtensilsCrossed size={22} />
                </div>
                <div>
                  <h4 style={{ margin: 0, fontSize: '0.98rem', fontWeight: 800, color: '#0f172a' }}>
                    {selectedFeature.title}
                  </h4>
                  <span style={{ fontSize: '0.75rem', color: '#64748b' }}>Fase Pengembangan Lanjutan</span>
                </div>
              </div>

              <p style={{ fontSize: '0.88rem', color: '#334155', lineHeight: 1.55, margin: 0 }}>
                {selectedFeature.description}
              </p>

              <div
                style={{
                  background: '#f8fafc',
                  border: '1px solid #e2e8f0',
                  borderRadius: '12px',
                  padding: '0.75rem',
                  fontSize: '0.8rem',
                  color: '#475569',
                  display: 'flex',
                  alignItems: 'flex-start',
                  gap: '6px'
                }}
              >
                <Info size={15} style={{ flexShrink: 0, marginTop: 2 }} />
                <span>
                  Fitur ini dirancang untuk memudahkan anggota keluarga saling mengusulkan menu masakan harian dan voting menu sebelum belanja.
                </span>
              </div>

              <button
                type="button"
                className="notes-add-btn"
                style={{ width: '100%', justifyContent: 'center', marginTop: '0.5rem' }}
                onClick={() => setSelectedFeature(null)}
              >
                Tutup
              </button>
            </div>
          </div>
        </div>
      )}
    </>
  );
}
