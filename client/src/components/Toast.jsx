import { useEffect } from 'react';
import { CheckCircle2, AlertCircle, Info, X } from 'lucide-react';

const STYLES = {
  success: {
    container: 'border-emerald-200 bg-white text-slate-900',
    icon: <CheckCircle2 className="h-[18px] w-[18px] shrink-0 text-emerald-600" />,
  },
  error: {
    container: 'border-red-200 bg-white text-slate-900',
    icon: <AlertCircle className="h-[18px] w-[18px] shrink-0 text-red-600" />,
  },
  info: {
    container: 'border-slate-200 bg-white text-slate-900',
    icon: <Info className="h-[18px] w-[18px] shrink-0 text-navy" />,
  },
};

export function Toast({ toast, onClose }) {
  useEffect(() => {
    if (!toast) return undefined;
    const timer = setTimeout(() => {
      onClose?.();
    }, 3200);
    return () => clearTimeout(timer);
  }, [toast, onClose]);

  if (!toast) return null;
  const style = STYLES[toast.type] || STYLES.info;

  return (
    <div
      role="status"
      aria-live="polite"
      className="fixed bottom-4 left-4 right-4 z-50 animate-scale-in sm:bottom-5 sm:left-auto sm:right-5 sm:max-w-sm"
    >
      <div
        className={`flex items-start gap-2.5 rounded-xl border px-4 py-3 shadow-card-hover ${style.container}`}
      >
        {style.icon}
        <p className="text-sm font-medium leading-snug">{toast.message}</p>
        <button
          type="button"
          onClick={onClose}
          aria-label="Dismiss notification"
          className="ml-1 rounded-md p-0.5 text-slate-400 transition-colors hover:bg-slate-100 hover:text-slate-600"
        >
          <X className="h-4 w-4" />
        </button>
      </div>
    </div>
  );
}
