import React, { createContext, useContext, useState, useCallback, useRef } from 'react';
import { CheckCircle2, AlertCircle, AlertTriangle, Info, X } from 'lucide-react';

const ToastContext = createContext(null);

const STYLES = {
  success: {
    container: 'bg-white border-emerald-200 text-emerald-950 shadow-emerald-900/10',
    accent: 'bg-emerald-600',
    icon: CheckCircle2,
    iconColor: 'text-emerald-600',
  },
  error: {
    container: 'bg-white border-red-200 text-red-950 shadow-red-900/10',
    accent: 'bg-red-600',
    icon: AlertCircle,
    iconColor: 'text-red-600',
  },
  warning: {
    container: 'bg-white border-amber-300 text-amber-950 shadow-amber-900/10',
    accent: 'bg-amber-500',
    icon: AlertTriangle,
    iconColor: 'text-amber-600',
  },
  info: {
    container: 'bg-white border-[#DFC9A6] text-[#2A1F1A] shadow-[#8C2318]/10',
    accent: 'bg-[#8C2318]',
    icon: Info,
    iconColor: 'text-[#8C2318]',
  },
};

export function ToastProvider({ children }) {
  const [toasts, setToasts] = useState([]);
  const idCounter = useRef(1);
  const timers = useRef(new Map());

  const remove = useCallback((id) => {
    const t = timers.current.get(id);
    if (t) {
      clearTimeout(t);
      timers.current.delete(id);
    }
    setToasts((prev) => prev.filter((item) => item.id !== id));
  }, []);

  const show = useCallback(
    (type, message, options = {}) => {
      const id = idCounter.current++;
      const duration = options.duration ?? (type === 'error' ? 5000 : 3800);
      const title = options.title || '';

      setToasts((prev) => [...prev.slice(-4), { id, type, title, message }]);

      if (duration > 0) {
        const timer = setTimeout(() => remove(id), duration);
        timers.current.set(id, timer);
      }
      return id;
    },
    [remove]
  );

  const toast = {
    success: (msg, opts) => show('success', msg, opts),
    error: (msg, opts) => show('error', msg, opts),
    warning: (msg, opts) => show('warning', msg, opts),
    info: (msg, opts) => show('info', msg, opts),
    dismiss: remove,
  };

  return (
    <ToastContext.Provider value={toast}>
      {children}
      {/* Global Toast Container */}
      <div
        aria-live="polite"
        className="no-print fixed top-4 right-4 z-[100] flex flex-col gap-2.5 w-[calc(100vw-2rem)] max-w-sm pointer-events-none"
      >
        {toasts.map((item) => {
          const cfg = STYLES[item.type] || STYLES.info;
          const Icon = cfg.icon;
          return (
            <div
              key={item.id}
              className={`pointer-events-auto toast-slide-in relative overflow-hidden rounded-xl border shadow-lg pl-4 pr-3 py-3 flex items-start gap-3 ${cfg.container}`}
            >
              <div className={`absolute inset-y-0 left-0 w-1 ${cfg.accent}`} />
              <Icon className={`w-5 h-5 shrink-0 mt-0.5 ${cfg.iconColor}`} />
              <div className="min-w-0 flex-1 text-sm leading-snug">
                {item.title && <p className="font-bold mb-0.5">{item.title}</p>}
                <p className="text-[13px] opacity-90 break-words">{item.message}</p>
              </div>
              <button
                onClick={() => remove(item.id)}
                className="p-1 rounded-lg opacity-50 hover:opacity-100 hover:bg-black/5 transition cursor-pointer shrink-0"
                aria-label="Đóng thông báo"
              >
                <X className="w-4 h-4" />
              </button>
            </div>
          );
        })}
      </div>
    </ToastContext.Provider>
  );
}

export function useToast() {
  const ctx = useContext(ToastContext);
  if (!ctx) {
    throw new Error('useToast must be used within ToastProvider');
  }
  return ctx;
}
