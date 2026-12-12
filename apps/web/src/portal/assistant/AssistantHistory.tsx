import { useEffect, useState } from 'react';
import { fetchAssistantConversations, type ConversationSummary } from './api';

export type HistoryState = { kind: 'loading' } | { kind: 'unavailable' } | { kind: 'expired' } | { kind: 'ready'; items: ConversationSummary[] };

const fmt = (iso?: string) => {
  const d = iso ? new Date(iso) : null;
  return d && !Number.isNaN(d.getTime()) ? d.toLocaleString('pt-BR', { dateStyle: 'short', timeStyle: 'short' }) : null;
};

/** Pure view: honest about loading, unavailable, expired session and empty history. */
export function HistoryView({ state }: { state: HistoryState }) {
  if (state.kind === 'loading') return <p className="as-muted">Carregando histórico…</p>;
  if (state.kind === 'expired') return <p className="as-muted">Sessão expirada. Entre novamente para ver o histórico.</p>;
  if (state.kind === 'unavailable') return <p className="as-muted">Não foi possível carregar o histórico. Suas conversas não foram perdidas nem alteradas.</p>;
  if (state.items.length === 0) return <p className="as-muted">Nenhuma conversa anterior.</p>;
  return (
    <ul className="as-history">
      {state.items.map((c) => (
        <li key={c.id}>Conversa{fmt(c.updatedAt) ? ` de ${fmt(c.updatedAt)}` : ''}</li>
      ))}
    </ul>
  );
}

export function AssistantHistory({ token, fetchImpl }: { token: string | null; fetchImpl?: typeof fetch }) {
  const [state, setState] = useState<HistoryState>(token ? { kind: 'loading' } : { kind: 'expired' });

  useEffect(() => {
    if (!token) {
      setState({ kind: 'expired' });
      return;
    }
    let live = true;
    void fetchAssistantConversations(token, fetchImpl).then((r) => {
      if (!live) return;
      setState(r === 'unauthorized' ? { kind: 'expired' } : r === null || r === 'notAvailable' ? { kind: 'unavailable' } : { kind: 'ready', items: r });
    });
    return () => {
      live = false;
    };
  }, [token, fetchImpl]);

  return <HistoryView state={state} />;
}
