import React, { createContext, useCallback, useContext, useState } from 'react';
import { CheckCircle2, Info, AlertTriangle, ShieldAlert, X } from 'lucide-react';

export type GreenToastVariant = 'success' | 'info' | 'warning' | 'error';

interface ToastItem {
  id: string;
  message: string;
  title?: string;
  variant: GreenToastVariant;
}

interface GreenToastContextValue {
  showToast: (message: string, variant?: GreenToastVariant, title?: string) => void;
}

const GreenToastContext = createContext<GreenToastContextValue | null>(null);

export const GreenToastProvider: React.FC<{ children: React.ReactNode }> = ({ children }) => {
  const [toasts, setToasts] = useState<ToastItem[]>([]);

  const dismiss = useCallback((id: string) => {
    setToasts((prev) => prev.filter((t) => t.id !== id));
  }, []);

  const showToast = useCallback(
    (message: string, variant: GreenToastVariant = 'success', title?: string) => {
      const id = `toast-${Date.now()}-${Math.random().toString(36).slice(2, 7)}`;
      setToasts((prev) => [...prev.slice(-3), { id, message, variant, title }]);
      window.setTimeout(() => {
        dismiss(id);
      }, 4000);
    },
    [dismiss]
  );

  const renderIcon = (variant: GreenToastVariant) => {
    switch (variant) {
      case 'success':
        return <CheckCircle2 size={18} color="#0A5C36" />;
      case 'warning':
        return <AlertTriangle size={18} color="#B45309" />;
      case 'error':
        return <ShieldAlert size={18} color="#B91C1C" />;
      default:
        return <Info size={18} color="#0F766E" />;
    }
  };

  const defaultTitle = (variant: GreenToastVariant) => {
    switch (variant) {
      case 'success':
        return 'Aksi Berhasil';
      case 'warning':
        return 'Perhatian';
      case 'error':
        return 'Peringatan Sistem';
      default:
        return 'Informasi Komando';
    }
  };

  return (
    <GreenToastContext.Provider value={{ showToast }}>
      {children}
      <div className="mint-toast-stack" role="status" aria-live="polite">
        {toasts.map((t) => (
          <div key={t.id} className={`mint-toast-item mint-toast-${t.variant}`}>
            <div className="mint-toast-icon">{renderIcon(t.variant)}</div>
            <div className="mint-toast-body">
              <div className="mint-toast-title">{t.title || defaultTitle(t.variant)}</div>
              <div className="mint-toast-message">{t.message}</div>
            </div>
            <button
              type="button"
              className="mint-toast-close"
              onClick={() => dismiss(t.id)}
              aria-label="Tutup notifikasi"
            >
              <X size={14} />
            </button>
          </div>
        ))}
      </div>
    </GreenToastContext.Provider>
  );
};

export function useGreenToast(): GreenToastContextValue {
  const ctx = useContext(GreenToastContext);
  if (!ctx) {
    return {
      showToast: (message: string, variant?: GreenToastVariant) => {
        console.warn(`[GreenToast:${variant || 'info'}]`, message);
      },
    };
  }
  return ctx;
}
