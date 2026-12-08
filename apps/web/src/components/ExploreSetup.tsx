import { type CSSProperties, type KeyboardEvent, useId, useRef, useState } from 'react';
import { PACKAGE_VIEWS } from '../content/landing';
import { nextTabIndex } from '../lib/landingUtils';

/** Painel de sessão: abas (role tablist) alternam os exemplos do pacote. */
export function ExploreSetup() {
  const base = useId();
  const [selected, setSelected] = useState(0);
  const tabs = useRef<(HTMLButtonElement | null)[]>([]);
  const example = PACKAGE_VIEWS[selected] ?? PACKAGE_VIEWS[0];

  const onKeyDown = (e: KeyboardEvent<HTMLButtonElement>, i: number) => {
    const n = nextTabIndex(e.key, i, PACKAGE_VIEWS.length);
    if (n === null) return;
    e.preventDefault();
    setSelected(n);
    tabs.current[n]?.focus();
  };

  return (
    <figure className="landing-term" data-glow>
      <div className="landing-term-bar">
        <span className="landing-term-dots" aria-hidden="true"><i /><i /><i /></span>
        <span className="landing-term-title">Estrutura do pacote</span>
        <span className="landing-term-tag">Demonstração</span>
      </div>
      <div role="tablist" aria-label="Exemplos da estrutura" className="landing-term-tabs">
        {PACKAGE_VIEWS.map((view, index) => (
          <button
            key={view.id}
            ref={(el) => {
              tabs.current[index] = el;
            }}
            type="button"
            role="tab"
            id={`${base}-tab-${view.id}`}
            aria-selected={selected === index}
            aria-controls={`${base}-panel`}
            tabIndex={selected === index ? 0 : -1}
            onClick={() => setSelected(index)}
            onKeyDown={(e) => onKeyDown(e, index)}
            className="landing-term-tab"
          >
            <span aria-hidden="true">{String(index + 1).padStart(2, '0')}</span>
            {view.label}
          </button>
        ))}
      </div>
      <div
        role="tabpanel"
        id={`${base}-panel`}
        aria-labelledby={`${base}-tab-${example.id}`}
        tabIndex={0}
        className="landing-term-panel"
      >
        <div key={example.id} className="landing-term-body">
          <h3>{example.title}</h3>
          <p>{example.description}</p>
          <dl>
            {example.entries.map(([path, description], i) => (
              <div key={path} style={{ '--i': i } as CSSProperties}>
                <dt><span aria-hidden="true" className="landing-term-prompt">&gt;</span> <code>{path}</code></dt>
                <dd>{description}</dd>
              </div>
            ))}
          </dl>
        </div>
      </div>
      <figcaption>Exemplos ilustrativos da organização feita pelo instalador.</figcaption>
    </figure>
  );
}
