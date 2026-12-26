import { useEffect, useRef, useState, type FormEvent } from 'react';
import { Link, useLocation } from 'react-router-dom';
import { AssistantHolo, type HoloState } from './AssistantHolo';
import { sendAssistantMessage, type AssistantSource } from './api';
import '../pages/Assistant.css';

export const SUGGESTIONS = [
  'Como instalo o setup?',
  'Qual arquivo devo baixar?',
  'Como configuro o Claude Code?',
  'Como utilizo com Codex?',
  'Estou enfrentando um erro.',
  'Onde encontro os tutoriais?',
] as const;

const CONTEXTUAL: Record<string, readonly string[]> = {
  '/conta/downloads': ['Qual arquivo devo baixar?', 'Como verifico o download?', 'Meu sistema é compatível?'],
  '/conta/instalacao': ['Como instalo o setup?', 'Como configuro o Claude Code?', 'Como utilizo com Codex?'],
  '/conta/tutoriais': ['Onde encontro os tutoriais?', 'Por onde começo?', 'Como configuro o Claude Code?'],
  '/conta/suporte': ['Estou enfrentando um erro.', 'Como abro um chamado?', 'Como instalo o setup?'],
};

/** Suggestions follow the page the user is on; unknown pages get the general list. */
export function suggestionsFor(pathname: string): readonly string[] {
  return CONTEXTUAL[pathname.replace(/\/+$/, '')] ?? SUGGESTIONS;
}

export const UNAVAILABLE_TITLE = 'Não foi possível falar com o Assistente';

export const FALLBACK_LINKS = [
  { to: '/conta/instalacao', label: 'Instalação' },
  { to: '/conta/tutoriais', label: 'Tutoriais' },
  { to: '/conta/suporte', label: 'Suporte' },
] as const;

type Msg = { id: number; role: 'user' | 'assistant'; text: string; sources?: AssistantSource[]; handoff?: boolean };
type Status = 'idle' | 'sending' | 'unavailable' | 'notAvailable' | 'unauthorized';

export function Unavailable({ expired = false, onRetry }: { expired?: boolean; onRetry?: () => void }) {
  return (
    <div className="ac-unavailable" role="status">
      <strong>{expired ? 'Sua sessão expirou' : UNAVAILABLE_TITLE}</strong>
      {expired ? (
        <p>
          <Link to="/entrar">Entre novamente</Link> para usar o assistente.
        </p>
      ) : (
        <>
          <p>Não foi possível obter uma resposta agora. Estes caminhos podem ajudar:</p>
          <ul className="ac-links">
            {FALLBACK_LINKS.map((l) => (
              <li key={l.to}>
                <Link to={l.to}>{l.label}</Link>
              </li>
            ))}
          </ul>
          {onRetry && (
            <button type="button" className="ac-retry" onClick={onRetry}>
              Tentar novamente
            </button>
          )}
        </>
      )}
    </div>
  );
}

export function AssistantChat({
  token,
  fetchImpl,
  compact = false,
}: {
  token: string | null;
  fetchImpl?: typeof fetch;
  compact?: boolean;
}) {
  const [messages, setMessages] = useState<Msg[]>([]);
  const [value, setValue] = useState('');
  const [focused, setFocused] = useState(false);
  const [status, setStatus] = useState<Status>('idle');
  const [responding, setResponding] = useState(false);
  const conversationId = useRef<string | undefined>(undefined);
  const nextId = useRef(1);
  const endRef = useRef<HTMLDivElement>(null);
  const lastMessage = useRef('');
  const suggestions = suggestionsFor(useLocation().pathname);

  useEffect(() => {
    endRef.current?.scrollIntoView?.({ block: 'end' });
  }, [messages, status]);

  useEffect(() => {
    if (!responding) return;
    const t = setTimeout(() => setResponding(false), 2400);
    return () => clearTimeout(t);
  }, [responding]);

  const holo: HoloState =
    status === 'sending' ? 'thinking' : responding ? 'responding' : focused && value.trim() ? 'listening' : 'idle';

  async function send(raw: string) {
    const message = raw.trim();
    if (!message || status === 'sending') return;
    lastMessage.current = message;
    setMessages((m) => [...m, { id: nextId.current++, role: 'user', text: message }]);
    setValue('');
    setResponding(false);
    if (!token) {
      setStatus('unauthorized');
      return;
    }
    setStatus('sending');
    const r = await sendAssistantMessage(token, { conversationId: conversationId.current, message }, fetchImpl);
    if (!r.ok) {
      setStatus(r.reason);
      return;
    }
    conversationId.current = r.data.conversationId;
    setMessages((m) => [
      ...m,
      { id: nextId.current++, role: 'assistant', text: r.data.reply, sources: r.data.sources, handoff: r.data.handoff },
    ]);
    setStatus('idle');
    setResponding(true);
  }

  const onSubmit = (e: FormEvent) => {
    e.preventDefault();
    void send(value);
  };

  return (
    <section className={`ac${compact ? ' ac-compact' : ''}`} aria-label="Conversa com o Assistente IA">
      <div className="ac-holo">
        <AssistantHolo state={holo} size={compact ? 'sm' : 'md'} />
      </div>

      <div className="ac-log" role="log" aria-live="polite" aria-relevant="additions text">
        {messages.length === 0 && status === 'idle' && (
          <p className="ac-hint">Pergunte sobre instalação, downloads e configuração do Knust AI Setup.</p>
        )}
        {messages.map((m) => (
          <div key={m.id} className={`ac-msg ac-${m.role}`}>
            <span className="ac-who">{m.role === 'user' ? 'Você' : 'Assistente'}</span>
            <p>{m.text}</p>
            {m.sources && m.sources.length > 0 && (
              <ul className="ac-links" aria-label="Links recomendados">
                {m.sources.map((s) => (
                  <li key={`${s.to}-${s.title}`}>
                    <Link to={s.to}>{s.title}</Link>
                  </li>
                ))}
              </ul>
            )}
            {m.handoff && (
              <p className="ac-handoff">
                Para continuar com uma pessoa, <Link to="/conta/suporte">acesse o Suporte</Link>.
              </p>
            )}
          </div>
        ))}
        {status === 'sending' && <p className="ac-thinking">Processando sua pergunta…</p>}
        {(status === 'unavailable' || status === 'notAvailable' || status === 'unauthorized') && (
          <Unavailable
            expired={status === 'unauthorized'}
            onRetry={status === 'unavailable' ? () => void send(lastMessage.current) : undefined}
          />
        )}
        <div ref={endRef} />
      </div>

      <ul className="ac-suggest" aria-label="Sugestões de perguntas">
        {suggestions.map((s) => (
          <li key={s}>
            <button type="button" className="ac-chip" disabled={status === 'sending'} onClick={() => void send(s)}>
              {s}
            </button>
          </li>
        ))}
      </ul>

      <form className="ac-form" onSubmit={onSubmit}>
        <label htmlFor="ac-input" className="ac-sr">
          Mensagem para o assistente
        </label>
        <input
          id="ac-input"
          className="ac-input"
          type="text"
          autoComplete="off"
          maxLength={2000}
          placeholder="Digite sua pergunta"
          value={value}
          onChange={(e) => setValue(e.target.value)}
          onFocus={() => setFocused(true)}
          onBlur={() => setFocused(false)}
        />
        <button type="submit" className="ac-send" disabled={!value.trim() || status === 'sending'}>
          Enviar
        </button>
      </form>
    </section>
  );
}
