import { createContext, useContext, useEffect, useState, useSyncExternalStore } from 'react';
import type { ReactNode } from 'react';

export type ToastTone = 'info' | 'success' | 'warning' | 'error';

export interface ToastItem {
  id: number;
  tone: ToastTone;
  message: ReactNode;
}

export interface ToastApi {
  /** Shows a message and returns its id. Errors are announced as alerts, the rest as status. */
  show: (message: ReactNode, tone?: ToastTone) => number;
  dismiss: (id: number) => void;
}

export const TOAST_DURATION_MS = 5000;

const PREFIX: Record<ToastTone, string> = { info: 'Informação', success: 'Sucesso', warning: 'Atenção', error: 'Erro' };

/** Framework-free store: items, timers and subscribers. Each toast dismisses itself after `duration` ms. */
export function createToastStore(duration = TOAST_DURATION_MS) {
  let items: readonly ToastItem[] = [];
  let nextId = 0;
  const listeners = new Set<() => void>();
  const timers = new Map<number, ReturnType<typeof setTimeout>>();
  const emit = () => listeners.forEach((l) => l());

  const dismiss = (id: number) => {
    clearTimeout(timers.get(id));
    timers.delete(id);
    const rest = items.filter((t) => t.id !== id);
    if (rest.length === items.length) return;
    items = rest;
    emit();
  };

  const show = (message: ReactNode, tone: ToastTone = 'info') => {
    const id = ++nextId;
    items = [...items, { id, tone, message }];
    timers.set(id, setTimeout(() => dismiss(id), duration));
    emit();
    return id;
  };

  return {
    show,
    dismiss,
    getItems: () => items,
    subscribe: (listener: () => void) => {
      listeners.add(listener);
      return () => {
        listeners.delete(listener);
      };
    },
    /** Cancels pending timers. Call on unmount. */
    clear: () => {
      timers.forEach((t) => clearTimeout(t));
      timers.clear();
    },
  };
}

type ToastStore = ReturnType<typeof createToastStore>;
const ToastContext = createContext<ToastStore | null>(null);

function ToastView({ item, onDismiss }: { item: ToastItem; onDismiss: (id: number) => void }) {
  return (
    <div className={`ui-toast ui-toast--${item.tone}`}>
      <span className="sr-only">{PREFIX[item.tone]}: </span>
      <p className="ui-toast-msg">{item.message}</p>
      <button type="button" aria-label="Fechar notificação" className="ui-toast-close" onClick={() => onDismiss(item.id)}>
        <svg viewBox="0 0 24 24" width="16" height="16" fill="none" stroke="currentColor" strokeWidth="1.8" aria-hidden="true">
          <path d="M6 6l12 12M18 6L6 18" />
        </svg>
      </button>
    </div>
  );
}

export function ToastProvider({ children, duration }: { children: ReactNode; duration?: number }) {
  const [store] = useState(() => createToastStore(duration));
  const items = useSyncExternalStore(store.subscribe, store.getItems, store.getItems);
  useEffect(() => () => store.clear(), [store]);
  const polite = items.filter((t) => t.tone !== 'error');
  const assertive = items.filter((t) => t.tone === 'error');
  return (
    <ToastContext.Provider value={store}>
      {children}
      {/* Regiões sempre montadas: leitores de tela só anunciam mudanças em regiões já presentes no DOM. */}
      <div className="ui-toast-region">
        <div role="status" aria-live="polite" className="ui-toast-live">
          {polite.map((t) => (
            <ToastView key={t.id} item={t} onDismiss={store.dismiss} />
          ))}
        </div>
        <div role="alert" aria-live="assertive" className="ui-toast-live">
          {assertive.map((t) => (
            <ToastView key={t.id} item={t} onDismiss={store.dismiss} />
          ))}
        </div>
      </div>
    </ToastContext.Provider>
  );
}

/** Devolve `show` e `dismiss`, ou null fora do ToastProvider: quem chama degrada em silêncio (`toast?.show`). */
export function useToast(): ToastApi | null {
  return useContext(ToastContext);
}
