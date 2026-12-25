import { createContext, useCallback, useContext, useMemo, useState } from 'react';
import { AlertCircle, CheckCircle2, Info, X } from 'lucide-react';

const ToastContext = createContext(null);

const ToastIcon = ({ type, className }) => {
  const Icon = type === 'error' ? AlertCircle : type === 'info' ? Info : CheckCircle2;
  return <Icon className={className} />;
};

export const ToastProvider = ({ children }) => {
  const [toasts, setToasts] = useState([]);

  const toast = useCallback((message, type = 'success') => {
    const id = Date.now() + Math.random();
    setToasts((items) => [...items, { id, message, type }]);
    setTimeout(() => setToasts((items) => items.filter((item) => item.id !== id)), 5000);
  }, []);

  const value = useMemo(() => ({ toast }), [toast]);

  return (
    <ToastContext.Provider value={value}>
      {children}
      <div className="pointer-events-none fixed bottom-5 right-5 z-[100] flex w-[min(92vw,26rem)] flex-col gap-2">
        {toasts.map((item) => (
          <div
            key={item.id}
            className={`pointer-events-auto flex items-start gap-3 rounded-xl border px-4 py-3 text-sm shadow-xl backdrop-blur ${
              item.type === 'error'
                ? 'border-red-200 bg-red-50 text-red-800 dark:border-red-500/20 dark:bg-red-950/80 dark:text-red-200'
                : 'border-emerald-200 bg-white text-emerald-800 dark:border-emerald-500/20 dark:bg-[#12151d] dark:text-emerald-200'
            }`}
          >
            <ToastIcon type={item.type} className="mt-0.5 h-4 w-4 shrink-0" />
            <span className="flex-1">{item.message}</span>
            <button onClick={() => setToasts((items) => items.filter((toast) => toast.id !== item.id))} className="opacity-70 hover:opacity-100">
              <X className="h-4 w-4" />
            </button>
          </div>
        ))}
      </div>
    </ToastContext.Provider>
  );
};

export const useToast = () => useContext(ToastContext);
