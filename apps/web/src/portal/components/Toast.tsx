import { createContext, useCallback, useContext, useEffect, useMemo, useRef, useState, type ReactNode } from 'react';
import './surfaces.css';

export type ToastTone = 'info' | 'error';
interface ToastItem { id: number; message: string; tone: ToastTone }
export interface ToastApi { show: (message: string, tone?: ToastTone) => void }

const ToastContext = createContext<ToastApi | null>(null);
const TTL_MS = 4000;

/** Null outside a provider, so callers degrade silently. */
export function useToast(): ToastApi | null {
  return useContext(ToastContext);
}

export function ToastProvider({ children, ttl = TTL_MS }: { children: ReactNode; ttl?: number }) {
  const [items, setItems] = useState<ToastItem[]>([]);
  const seq = useRef(0);
  const timers = useRef(new Set<ReturnType<typeof setTimeout>>());

  useEffect(() => {
    const live = timers.current;
    return () => live.forEach(clearTimeout);
  }, []);

  const show = useCallback(
    (message: string, tone: ToastTone = 'info') => {
      const id = ++seq.current;
      setItems((l) => [...l, { id, message, tone }]);
      const t = setTimeout(() => {
        timers.current.delete(t);
        setItems((l) => l.filter((i) => i.id !== id));
      }, ttl);
      timers.current.add(t);
    },
    [ttl],
  );
  const api = useMemo(() => ({ show }), [show]);

  // Entry animation is CSS-only and gated by prefers-reduced-motion: no-preference (surfaces.css).
  return (
    <ToastContext.Provider value={api}>
      {children}
      <div className="kp-toast-region" role="status" aria-live="polite">
        {items.map((i) => (
          <p key={i.id} className={`kp-toast kp-toast--${i.tone}`}>{i.message}</p>
        ))}
      </div>
    </ToastContext.Provider>
  );
}
