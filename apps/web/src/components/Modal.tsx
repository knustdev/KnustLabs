import { useEffect, useId, useRef } from 'react';
import type { ReactNode } from 'react';

export interface ModalProps {
  open: boolean;
  onClose: () => void;
  title: string;
  description?: string;
  children: ReactNode;
  footer?: ReactNode;
}

const reducedMotion = () => window.matchMedia('(prefers-reduced-motion: reduce)').matches;

export function Modal({ open, onClose, title, description, children, footer }: ModalProps) {
  const id = useId();
  const ref = useRef<HTMLDialogElement>(null);
  const cancelExit = useRef<(() => void) | null>(null);

  useEffect(() => {
    const dialog = ref.current;
    if (!dialog || !open) return;
    // Reopened during the exit animation: cancel the pending finish so it cannot close the reopened dialog.
    cancelExit.current?.();
    cancelExit.current = null;
    const trigger = document.activeElement as HTMLElement | null;
    const root = document.documentElement;
    dialog.classList.remove('closing');
    if (!dialog.open) dialog.showModal();
    root.style.setProperty('overflow', 'hidden');

    return () => {
      const finish = () => {
        root.style.removeProperty('overflow');
        dialog.classList.remove('closing');
        if (dialog.open) dialog.close();
        trigger?.focus();
      };
      if (reducedMotion() || !dialog.open) {
        finish();
        return;
      }
      dialog.classList.add('closing');
      const cancel = () => {
        window.clearTimeout(timer);
        dialog.removeEventListener('animationend', onEnd);
      };
      const onEnd = (e: Event) => {
        if (e.target !== dialog) return;
        cancel();
        cancelExit.current = null;
        finish();
      };
      const timer = window.setTimeout(() => {
        cancel();
        cancelExit.current = null;
        finish();
      }, 400);
      dialog.addEventListener('animationend', onEnd);
      cancelExit.current = cancel;
    };
  }, [open]);

  return (
    <dialog
      ref={ref}
      aria-labelledby={`${id}-t`}
      aria-describedby={description ? `${id}-d` : undefined}
      onCancel={(e) => {
        e.preventDefault();
        onClose();
      }}
      onClick={(e) => {
        if (e.target === e.currentTarget) onClose();
      }}
      className="modal m-auto w-[min(100%-2rem,40rem)] max-h-[85vh] rounded-[var(--k-radius-xl)] border border-line bg-surface p-0 text-fg shadow-deep"
    >
      <div className="flex max-h-[85vh] flex-col gap-6 p-8">
        <div className="flex items-start justify-between gap-4">
          <h2 id={`${id}-t`} className="font-serif text-2xl font-semibold">
            {title}
          </h2>
          <button
            type="button"
            aria-label="Fechar"
            onClick={onClose}
            className="shrink-0 rounded-full p-1.5 text-muted transition-colors duration-[var(--k-duration)] hover:text-fg"
          >
            <svg viewBox="0 0 24 24" width="20" height="20" fill="none" stroke="currentColor" strokeWidth="1.8" aria-hidden="true">
              <path d="M6 6l12 12M18 6L6 18" />
            </svg>
          </button>
        </div>
        {description && (
          <p id={`${id}-d`} className="text-sm text-muted">
            {description}
          </p>
        )}
        <div className="overflow-y-auto">{children}</div>
        {footer && <div>{footer}</div>}
      </div>
    </dialog>
  );
}
