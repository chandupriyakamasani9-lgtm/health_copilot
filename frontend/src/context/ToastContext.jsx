import React, { createContext, useContext, useState, useCallback, useEffect } from 'react';
import { CheckCircle2, AlertCircle, Info, AlertTriangle, X } from 'lucide-react';

const ToastContext = createContext(null);

let globalToastFn = null;

/**
 * Allows showing non-blocking toast notifications anywhere (even inside event handlers).
 */
export const notify = {
  success: (message, title) => globalToastFn?.({ type: 'success', message, title }),
  error: (message, title) => globalToastFn?.({ type: 'error', message, title }),
  info: (message, title) => globalToastFn?.({ type: 'info', message, title }),
  warning: (message, title) => globalToastFn?.({ type: 'warning', message, title }),
};

const STYLES = {
  success: { bg: '#ecfdf5', border: '#a7f3d0', color: '#065f46', iconColor: '#059669', Icon: CheckCircle2 },
  error: { bg: '#fef2f2', border: '#fecaca', color: '#991b1b', iconColor: '#dc2626', Icon: AlertCircle },
  warning: { bg: '#fffbeb', border: '#fde68a', color: '#92400e', iconColor: '#d97706', Icon: AlertTriangle },
  info: { bg: '#f0f9ff', border: '#bae6fd', color: '#0c4a6e', iconColor: '#0284c7', Icon: Info },
};

export const ToastProvider = ({ children }) => {
  const [toasts, setToasts] = useState([]);

  const removeToast = useCallback((id) => {
    setToasts((prev) => prev.filter((t) => t.id !== id));
  }, []);

  const showToast = useCallback(
    ({ type = 'info', message, title, duration = 4000 }) => {
      if (!message) return;
      const id = `${Date.now()}_${Math.random().toString(36).slice(2, 7)}`;
      setToasts((prev) => [...prev.slice(-3), { id, type, message, title }]);
      if (duration > 0) {
        setTimeout(() => removeToast(id), duration);
      }
    },
    [removeToast]
  );

  useEffect(() => {
    globalToastFn = showToast;
    return () => {
      globalToastFn = null;
    };
  }, [showToast]);

  return (
    <ToastContext.Provider value={{ showToast, notify }}>
      {children}
      <div
        aria-live="polite"
        aria-atomic="true"
        style={{
          position: 'fixed',
          bottom: '1.25rem',
          right: '1.25rem',
          zIndex: 9999,
          display: 'flex',
          flexDirection: 'column',
          gap: '0.6rem',
          maxWidth: '360px',
          width: 'calc(100vw - 2.5rem)',
          pointerEvents: 'none',
        }}
      >
        {toasts.map((toast) => {
          const cfg = STYLES[toast.type] || STYLES.info;
          const IconComp = cfg.Icon;
          return (
            <div
              key={toast.id}
              role="status"
              style={{
                pointerEvents: 'auto',
                backgroundColor: cfg.bg,
                border: `1px solid ${cfg.border}`,
                color: cfg.color,
                borderRadius: '10px',
                padding: '0.85rem 1rem',
                boxShadow: '0 10px 25px -5px rgba(15, 23, 42, 0.14), 0 4px 10px -2px rgba(15, 23, 42, 0.06)',
                display: 'flex',
                alignItems: 'flex-start',
                gap: '0.65rem',
                fontSize: '0.875rem',
                lineHeight: 1.45,
                animation: 'fadeIn 0.2s ease-out',
              }}
            >
              <IconComp size={18} color={cfg.iconColor} style={{ flexShrink: 0, marginTop: '1px' }} />
              <div style={{ flex: 1, minWidth: 0 }}>
                {toast.title && (
                  <div style={{ fontWeight: 700, marginBottom: '2px' }}>{toast.title}</div>
                )}
                <div style={{ wordBreak: 'break-word' }}>{toast.message}</div>
              </div>
              <button
                type="button"
                onClick={() => removeToast(toast.id)}
                aria-label="Dismiss notification"
                style={{
                  background: 'none',
                  border: 'none',
                  padding: 0,
                  cursor: 'pointer',
                  color: cfg.color,
                  opacity: 0.7,
                  display: 'flex',
                  alignItems: 'center',
                }}
              >
                <X size={15} />
              </button>
            </div>
          );
        })}
      </div>
    </ToastContext.Provider>
  );
};

export const useToast = () => {
  const ctx = useContext(ToastContext);
  if (!ctx) {
    return { showToast: () => {}, notify };
  }
  return ctx;
};
