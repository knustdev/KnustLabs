import { useRef, useState, type KeyboardEvent } from 'react';
import { AppLink } from '../components/AppLink';
import { PROJECTS, PROJECTS_SECTION } from '../content/labs';
import { findShowcase } from '../content/showcase';
import { LabsStatus } from './LabsStatus';
import { ProjectTour } from './ProjectTour';
import './labs-catalog.css';

export function LabsProjects() {
  const s = PROJECTS_SECTION;
  const [current, setCurrent] = useState(0);
  const tabs = useRef<(HTMLButtonElement | null)[]>([]);

  const onKeyDown = (e: KeyboardEvent) => {
    const total = PROJECTS.length;
    const next = { ArrowRight: current + 1, ArrowLeft: current - 1, Home: 0, End: total - 1 }[e.key];
    if (next === undefined) return;
    e.preventDefault();
    const index = (next + total) % total;
    setCurrent(index);
    tabs.current[index]?.focus();
  };

  return (
    <section id={s.id} tabIndex={-1} className="lb-section" aria-labelledby="projetos-titulo">
      <div className="lb-section-inner">
        <p className="lb-eyebrow">{s.eyebrow}</p>
        <h2 id="projetos-titulo" className="lb-h2">{s.title}</h2>
        <div className="lb-tabs" role="tablist" aria-labelledby="projetos-titulo" onKeyDown={onKeyDown}>
          {PROJECTS.map((p, i) => (
            <button
              key={p.slug}
              ref={(el) => {
                tabs.current[i] = el;
              }}
              type="button"
              role="tab"
              id={`aba-${p.slug}`}
              className="lb-chip lb-tab"
              aria-controls={`painel-${p.slug}`}
              aria-selected={i === current}
              tabIndex={i === current ? 0 : -1}
              onClick={() => setCurrent(i)}
            >
              {p.name}
            </button>
          ))}
        </div>
        <div data-reveal>
          {PROJECTS.map((p, i) => {
            const tour = findShowcase(p.slug);
            return (
              <div key={p.slug} id={`painel-${p.slug}`} role="tabpanel" aria-labelledby={`aba-${p.slug}`} className="lb-stage-panel" hidden={i !== current}>
                <div className="lb-stage-info">
                  <div className="lb-project-meta">
                    <LabsStatus status={p.status} />
                    <span className="lb-project-cat">{p.category}</span>
                  </div>
                  <h3 className="lb-card-title">{p.name}</h3>
                  <p className="lb-card-text">{p.description}</p>
                  <p className="lb-card-text">
                    <strong className="lb-card-label">{s.problemLabel}: </strong>
                    {p.problem}
                  </p>
                  <AppLink to={`/projetos/${p.slug}`} className="lb-card-link" aria-label={`${s.cta}: ${p.name}`}>
                    {s.cta}
                  </AppLink>
                </div>
                {/* Mounted only on stage, so the captures of the other tabs are never requested. */}
                {tour && i === current && <ProjectTour tour={tour} embedded />}
              </div>
            );
          })}
        </div>
        <p className="lb-note">{s.note}</p>
      </div>
    </section>
  );
}
