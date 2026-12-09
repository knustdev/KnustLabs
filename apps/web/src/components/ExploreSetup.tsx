import { type KeyboardEvent, useId, useRef, useState } from 'react';
import { PACKAGE_VIEWS } from '../content/landing';
import { nextTabIndex } from '../lib/landingUtils';
import { Badge } from './Badge';
import { Heading } from './Typography';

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
    <figure className="lp-app">
      <div className="lp-app-bar">
        <span className="lp-mono">Knust AI Setup / Estrutura do pacote</span>
        <Badge>Ilustração</Badge>
      </div>
      <div className="lp-app-body">
        <div role="tablist" aria-label="Exemplos da estrutura" aria-orientation="vertical" className="lp-app-nav">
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
              className="lp-app-tab"
            >
              <span className="lp-mono" aria-hidden="true">{String(index + 1).padStart(2, '0')}</span>
              {view.label}
            </button>
          ))}
        </div>
        <div
          role="tabpanel"
          id={`${base}-panel`}
          aria-labelledby={`${base}-tab-${example.id}`}
          tabIndex={0}
          className="lp-app-panel"
        >
          <Heading level={3} size="md">{example.title}</Heading>
          <p>{example.description}</p>
          <dl className="lp-app-files">
            {example.entries.map(([path, description]) => (
              <div key={path}>
                <dt><span aria-hidden="true" className="lp-app-prompt">&gt;</span> <code>{path}</code></dt>
                <dd>{description}</dd>
              </div>
            ))}
          </dl>
        </div>
      </div>
      <figcaption className="lp-app-caption">Ilustração: exemplos da organização feita pelo instalador. Não é uma captura de tela do produto.</figcaption>
    </figure>
  );
}
