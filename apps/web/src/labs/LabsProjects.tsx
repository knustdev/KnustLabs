import { AppLink } from '../components/AppLink';
import { PROJECTS, PROJECTS_SECTION } from '../content/labs';
import { LabsProjectArt } from './LabsProjectArt';
import { LabsStatus } from './LabsStatus';
import './labs-catalog.css';

export function LabsProjects() {
  const s = PROJECTS_SECTION;
  return (
    <section id={s.id} tabIndex={-1} className="lb-section" aria-labelledby="projetos-titulo">
      <div className="lb-section-inner">
        <p className="lb-eyebrow">{s.eyebrow}</p>
        <h2 id="projetos-titulo" className="lb-h2">{s.title}</h2>
        <ul className="lb-cards lb-screens" data-reveal-group>
          {PROJECTS.map((p) => (
            <li key={p.slug} className="lb-card lb-project" data-reveal>
              <LabsProjectArt slug={p.slug} />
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
            </li>
          ))}
        </ul>
        <p className="lb-note">{s.note}</p>
      </div>
    </section>
  );
}
