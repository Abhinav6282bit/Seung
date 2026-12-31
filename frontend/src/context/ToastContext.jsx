import React, { createContext, useCallback, useContext, useState } from 'react';
import { CheckCircle2, AlertCircle, Info, X } from 'lucide-react';

const ToastContext = createContext(null);

export function ToastProvider({ children }) {
  const [toasts, setToasts] = useState([]);
  const removeToast = useCallback((id) => setToasts((prev) => prev.filter((t) => t.id !== id)), []);
  const showToast = useCallback((message, type = 'info', duration = 4000) => {
    const id = Date.now() + Math.random();
    setToasts((prev) => [...prev, { id, message, type }]);
    if (duration > 0) setTimeout(() => removeToast(id), duration);
  }, [removeToast]);

  return (
    <ToastContext.Provider value={{ toast: showToast, success: (m) => showToast(m, 'success'), error: (m) => showToast(m, 'error', 5500), info: (m) => showToast(m, 'info') }}>
      {children}
      <div className="fixed bottom-4 right-4 z-[999] flex max-w-sm flex-col gap-2 no-print">
        {toasts.map((t) => {
          const styles = t.type === 'success' ? 'border-emerald-200 bg-emerald-50 text-emerald-900' : t.type === 'error' ? 'border-red-200 bg-red-50 text-red-900' : 'border-neutral-200 bg-white text-brand-black';
          const Icon = t.type === 'success' ? CheckCircle2 : t.type === 'error' ? AlertCircle : Info;
          return (
            <div key={t.id} className={`flex items-start gap-2.5 rounded-xl border px-4 py-3 text-sm shadow-elevated ${styles}`}>
              <Icon className="mt-0.5 h-4 w-4 shrink-0" />
              <span className="flex-1">{t.message}</span>
              <button onClick={() => removeToast(t.id)} className="opacity-60 hover:opacity-100"><X className="h-4 w-4" /></button>
            </div>
          );
        })}
      </div>
    </ToastContext.Provider>
  );
}

export function useToast() { return useContext(ToastContext); }
