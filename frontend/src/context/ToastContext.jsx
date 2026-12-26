import React, { createContext, useContext, useState, useCallback, useRef, useEffect } from 'react';
import { CheckCircle2, AlertTriangle, Info, X } from 'lucide-react';

const ToastContext = createContext(null);

export function ToastProvider({ children }) {
  const [toasts, setToasts] = useState([]);
  const timersRef = useRef(new Map());

  const dismissToast = useCallback((id) => {
    const existing = timersRef.current.get(id);
    if (existing) {
      clearTimeout(existing);
      timersRef.current.delete(id);
    }
    setToasts((prev) => prev.filter((t) => t.id !== id));
  }, []);

  const showToast = useCallback(
    ({ type = 'info', title = '', message, duration = 3500 }) => {
      if (!message) return null;
      const id = `toast_${Date.now()}_${Math.random().toString(36).slice(2, 7)}`;
      setToasts((prev) => [...prev.slice(-3), { id, type, title, message }]);

      if (duration > 0) {
        const timer = setTimeout(() => {
          dismissToast(id);
        }, duration);
        timersRef.current.set(id, timer);
      }
      return id;
    },
    [dismissToast]
  );

  // Clean up all timers on unmount
  useEffect(() => {
    const map = timersRef.current;
    return () => {
      map.forEach((timer) => clearTimeout(timer));
      map.clear();
    };
  }, []);

  const value = { showToast, dismissToast };

  const iconMap = {
    success: <CheckCircle2 className="mt-0.5 h-4 w-4 shrink-0 text-success-text" />,
    error: <AlertTriangle className="mt-0.5 h-4 w-4 shrink-0 text-danger-text" />,
    info: <Info className="mt-0.5 h-4 w-4 shrink-0 text-secondary-text" />,
  };

  const borderMap = {
    success: 'border-success/30',
    error: 'border-danger/30',
    info: 'border-border',
  };

  return (
    <ToastContext.Provider value={value}>
      {children}
      <div
        aria-live="polite"
        aria-atomic="true"
        className="pointer-events-none fixed bottom-4 right-4 z-[120] flex w-full max-w-sm flex-col gap-2 px-4 sm:px-0"
      >
        {toasts.map((t) => (
          <div
            key={t.id}
            role="status"
            className={`pointer-events-auto animate-fade-in flex items-start gap-3 rounded-xl border bg-surface px-4 py-3 shadow-popover ${
              borderMap[t.type] || borderMap.info
            }`}
          >
            {iconMap[t.type] || iconMap.info}
            <div className="min-w-0 flex-1 text-xs">
              {t.title && <p className="font-semibold text-text">{t.title}</p>}
              <p className="text-text-muted">{t.message}</p>
            </div>
            <button
              type="button"
              onClick={() => dismissToast(t.id)}
              aria-label="Dismiss notification"
              className="rounded p-0.5 text-text-subtle transition-colors hover:bg-surface-hover hover:text-text"
            >
              <X className="h-3.5 w-3.5" />
            </button>
          </div>
        ))}
      </div>
    </ToastContext.Provider>
  );
}

export function useToast() {
  const ctx = useContext(ToastContext);
  if (!ctx) {
    throw new Error('useToast must be used inside a ToastProvider');
  }
  return ctx;
}
