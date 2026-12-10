import { useId, useMemo, useRef, useState, type KeyboardEvent } from 'react';
import { useNavigate } from 'react-router-dom';
import { PORTAL_NAV, type PortalSearchEntry } from '../nav';
import './components.css';

const fold = (s: string) => s.normalize('NFD').replace(/\p{M}/gu, '').toLowerCase();

/** Filtro local, sem acento e sem diferenca de caixa. Consulta vazia => nada. */
export function filterEntries(query: string, entries: PortalSearchEntry[], limit = 8): PortalSearchEntry[] {
  const q = fold(query.trim());
  if (!q) return [];
  return entries.filter((e) => fold(`${e.label} ${e.hint ?? ''}`).includes(q)).slice(0, limit);
}

export function PortalSearch({ catalog = [] }: { catalog?: PortalSearchEntry[] }) {
  const navigate = useNavigate();
  const uid = useId();
  const listId = `${uid}-list`;
  const rootRef = useRef<HTMLDivElement>(null);
  const [query, setQuery] = useState('');
  const [open, setOpen] = useState(false);
  const [active, setActive] = useState(0);

  const entries = useMemo<PortalSearchEntry[]>(() => {
    const seen = new Set<string>();
    const all = [...PORTAL_NAV.map((n) => ({ label: n.label, to: n.to })), ...catalog];
    return all.filter((e) => (seen.has(`${e.to}|${e.label}`) ? false : (seen.add(`${e.to}|${e.label}`), true)));
  }, [catalog]);
  const results = useMemo(() => filterEntries(query, entries), [query, entries]);
  const showList = open && query.trim() !== '';
  const optId = (i: number) => `${uid}-opt-${i}`;

  const go = (e: PortalSearchEntry) => {
    setOpen(false);
    setQuery('');
    navigate(e.to);
  };

  const onKeyDown = (e: KeyboardEvent<HTMLInputElement>) => {
    if (e.key === 'Escape') {
      setOpen(false);
    } else if (e.key === 'ArrowDown' && results.length) {
      e.preventDefault();
      setOpen(true);
      setActive((a) => (a + 1) % results.length);
    } else if (e.key === 'ArrowUp' && results.length) {
      e.preventDefault();
      setOpen(true);
      setActive((a) => (a - 1 + results.length) % results.length);
    } else if (e.key === 'Enter' && showList && results[active]) {
      e.preventDefault();
      go(results[active]);
    }
  };

  return (
    <div
      ref={rootRef}
      className="kp-search"
      onBlur={(e) => {
        if (!rootRef.current?.contains(e.relatedTarget as Node | null)) setOpen(false);
      }}
    >
      <svg className="kp-search-ico" viewBox="0 0 24 24" width="16" height="16" fill="none" stroke="currentColor" strokeWidth="1.8" strokeLinecap="round" aria-hidden="true" focusable="false">
        <circle cx="11" cy="11" r="7" />
        <path d="M20 20l-3.5-3.5" />
      </svg>
      <input
        type="text"
        role="combobox"
        aria-label="Buscar no portal"
        aria-expanded={showList}
        aria-controls={listId}
        aria-autocomplete="list"
        aria-activedescendant={showList && results[active] ? optId(active) : undefined}
        autoComplete="off"
        placeholder="Buscar"
        className="kp-search-input"
        value={query}
        onChange={(e) => {
          setQuery(e.target.value);
          setActive(0);
          setOpen(true);
        }}
        onFocus={() => setOpen(true)}
        onKeyDown={onKeyDown}
      />
      <div className="kp-search-pop" hidden={!showList}>
        <ul id={listId} role="listbox" aria-label="Resultados" className="kp-search-list">
          {results.map((r, i) => (
            <li
              key={`${r.to}-${r.label}`}
              id={optId(i)}
              role="option"
              aria-selected={i === active}
              className="kp-search-opt"
              onMouseDown={(e) => e.preventDefault()}
              onClick={() => go(r)}
              onMouseEnter={() => setActive(i)}
            >
              <span>{r.label}</span>
              {r.hint && <span className="kp-muted">{r.hint}</span>}
            </li>
          ))}
        </ul>
        {showList && results.length === 0 && (
          <p role="status" className="kp-search-empty">
            Nenhum resultado
          </p>
        )}
      </div>
    </div>
  );
}
