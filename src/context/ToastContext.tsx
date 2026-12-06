import { createContext, useCallback, useContext, useState, type ReactNode } from 'react';
import { Bell, CheckCircle2, XCircle } from 'lucide-react';
import { cn } from '../lib/utils';

type Tone = 'success' | 'error' | 'info';
interface Toast {
  id: number;
  text: string;
  tone: Tone;
}

const ToastCtx = createContext<(text: string, tone?: Tone) => void>(() => {});

export function ToastProvider({ children }: { children: ReactNode }) {
  const [toasts, setToasts] = useState<Toast[]>([]);
  const push = useCallback((text: string, tone: Tone = 'success') => {
    const id = Date.now() + Math.random();
    setToasts((t) => [...t.slice(-2), { id, text, tone }]);
    setTimeout(() => setToasts((t) => t.filter((x) => x.id !== id)), 4200);
  }, []);

  return (
    <ToastCtx.Provider value={push}>
      {children}
      <div className="pointer-events-none fixed inset-x-0 top-3 z-[100] flex flex-col items-center gap-2 px-3 pt-[env(safe-area-inset-top)]">
        {toasts.map((t) => (
          <div
            key={t.id}
            className={cn(
              'toast-in pointer-events-auto flex max-w-md items-start gap-2 rounded-2xl px-4 py-3 text-sm font-medium shadow-lg ring-1',
              t.tone === 'success' && 'bg-white text-ink ring-emerald-200',
              t.tone === 'error' && 'bg-white text-rose-700 ring-rose-200',
              t.tone === 'info' && 'bg-ink text-white ring-ink',
            )}
          >
            {t.tone === 'success' && <CheckCircle2 className="mt-0.5 h-4 w-4 shrink-0 text-emerald-500" />}
            {t.tone === 'error' && <XCircle className="mt-0.5 h-4 w-4 shrink-0 text-rose-500" />}
            {t.tone === 'info' && <Bell className="mt-0.5 h-4 w-4 shrink-0 text-pink-300" />}
            <span>{t.text}</span>
          </div>
        ))}
      </div>
    </ToastCtx.Provider>
  );
}

export const useToast = () => useContext(ToastCtx);
