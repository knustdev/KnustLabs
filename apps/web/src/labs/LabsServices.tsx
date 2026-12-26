import { AppLink } from '../components/AppLink';
import { useRef } from 'react';
import { SERVICES, SERVICES_SECTION } from '../content/labs';
import { usePointerGlow } from '../hooks/usePointerGlow';
import { LabsIcon } from './LabsIcons';
import './labs-catalog.css';

/** Home catalog: the main commercial section. Each card links to /servicos/:slug. */
export function LabsServices() {
  const s = SERVICES_SECTION;
  const gridRef = useRef<HTMLUListElement>(null);
  usePointerGlow(gridRef);
  return (
    <section id={s.id} tabIndex={-1} className="lb-section" aria-labelledby="servicos-titulo">
      <div className="lb-section-inner">
        <p className="lb-eyebrow">{s.eyebrow}</p>
        <h2 id="servicos-titulo" className="lb-h2">{s.title}</h2>
        <ul ref={gridRef} className="lb-cards lb-cards-5" data-reveal-group>
          {SERVICES.map((v) => (
            <li key={v.slug} className="lb-card" data-reveal data-glow>
              <LabsIcon name={v.slug} />
              <h3 className="lb-card-title">{v.title}</h3>
              <p className="lb-card-text">{v.summary}</p>
              <ul className="lb-card-list">
                {v.examples.slice(0, 4).map((e) => (
                  <li key={e}>{e}</li>
                ))}
              </ul>
              <AppLink to={`/servicos/${v.slug}`} className="lb-card-link" aria-label={`${s.cta}: ${v.title}`}>
                {s.cta}
              </AppLink>
            </li>
          ))}
        </ul>
      </div>
    </section>
  );
}
