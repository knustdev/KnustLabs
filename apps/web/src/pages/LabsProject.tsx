import { Link, useParams } from 'react-router-dom';
import {
  PROJECT_PAGE, PROJECT_STATE_TEXT, contactHref, findProject, serviceForProject, type Project,
} from '../content/labs';
import { useDocumentTitle } from '../hooks/useDocumentTitle';
import { useReveal } from '../hooks/useReveal';
import { LabsProjectArt } from '../labs/LabsProjectArt';
import { LabsStatus } from '../labs/LabsStatus';
import { LabsNotFound } from './LabsNotFound';

function ProjectBody({ project }: { project: Project }) {
  const t = PROJECT_PAGE;
  useDocumentTitle(project.name);
  useReveal(project.slug);
  const service = serviceForProject(project);
  return (
    <>
      <section className="lb-page-hero">
        <div className="lb-section-inner lb-project-hero">
          <div>
            <p className="lb-eyebrow">{t.eyebrow}</p>
            <div className="lb-project-meta">
              <LabsStatus status={project.status} />
              <span className="lb-project-cat">{project.category}</span>
            </div>
            <h1 className="lb-page-title">{project.name}</h1>
            <p className="lb-lede">{project.description}</p>
            <div className="lb-actions">
              {project.link && <Link to={project.link} className="lb-btn lb-btn-primary">{t.product}</Link>}
              <Link to="/#projetos" className="lb-btn lb-btn-ghost">{t.back}</Link>
            </div>
          </div>
          <LabsProjectArt slug={project.slug} />
        </div>
      </section>
      <section className="lb-section" aria-labelledby="pj-problema">
        <div className="lb-section-inner lb-split">
          <div data-reveal>
            <h2 id="pj-problema" className="lb-h3">{t.problem}</h2>
            <p className="lb-card-text">{project.problem}</p>
          </div>
          <div data-reveal>
            <h2 className="lb-h3">{t.solution}</h2>
            <p className="lb-card-text">{project.description}</p>
          </div>
        </div>
      </section>
      <section className="lb-section" aria-labelledby="pj-construido">
        <div className="lb-section-inner lb-split">
          <div>
            <h2 id="pj-construido" className="lb-h3">{t.built}</h2>
            {project.built?.length ? (
              <ul className="lb-bullets">
                {project.built.map((b) => (
                  <li key={b}>{b}</li>
                ))}
              </ul>
            ) : (
              <p className="lb-card-text">{t.builtEmpty}</p>
            )}
          </div>
          <div>
            <h2 className="lb-h3">{t.state}</h2>
            <p className="lb-card-text">{PROJECT_STATE_TEXT[project.status]}</p>
            {project.technologies?.length ? (
              <>
                <h2 className="lb-h3">{t.technologies}</h2>
                <ul className="lb-chips">
                  {project.technologies.map((x) => (
                    <li key={x} className="lb-chip">{x}</li>
                  ))}
                </ul>
              </>
            ) : null}
          </div>
        </div>
      </section>
      <section className="lb-section" aria-labelledby="pj-cta">
        <div className="lb-section-inner lb-cta-panel" data-reveal>
          <h2 id="pj-cta" className="lb-h2">{t.cta}</h2>
          <Link to={service ? contactHref(service.slug) : '/contato'} className="lb-btn lb-btn-primary">{t.cta}</Link>
        </div>
      </section>
    </>
  );
}

/** /projetos/:slug. Unknown slug renders the shared friendly 404 inside the Labs shell. */
export function LabsProject() {
  const { slug } = useParams();
  const project = findProject(slug);
  return project ? <ProjectBody project={project} key={project.slug} /> : <LabsNotFound />;
}
