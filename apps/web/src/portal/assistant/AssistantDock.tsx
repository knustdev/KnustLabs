import { useEffect, useId, useState } from 'react';
import { getSession } from '../../lib/auth';
import { AssistantChat } from './AssistantChat';
import '../pages/Assistant.css';

/** Floating button + compact panel. Mount inside a Router on Dashboard, Downloads, Instalação, Tutoriais and Suporte. */
export function AssistantDock({ token, fetchImpl }: { token?: string | null; fetchImpl?: typeof fetch }) {
  const [open, setOpen] = useState(false);
  const panelId = useId();

  useEffect(() => {
    if (!open) return;
    const onKey = (e: KeyboardEvent) => e.key === 'Escape' && setOpen(false);
    document.addEventListener('keydown', onKey);
    return () => document.removeEventListener('keydown', onKey);
  }, [open]);

  return (
    <div className="ad">
      <div id={panelId} className="ad-panel" role="dialog" aria-label="Assistente IA" hidden={!open}>
        <div className="ad-head">
          <span>Assistente IA</span>
          <button type="button" className="ad-close" aria-label="Fechar assistente" onClick={() => setOpen(false)}>
            ×
          </button>
        </div>
        <AssistantChat compact token={token === undefined ? (getSession()?.token ?? null) : token} fetchImpl={fetchImpl} />
      </div>
      <button
        type="button"
        className="ad-fab"
        aria-expanded={open}
        aria-controls={panelId}
        onClick={() => setOpen((o) => !o)}
      >
        {open ? 'Fechar assistente' : 'Assistente IA'}
      </button>
    </div>
  );
}
