import { useParams } from 'react-router-dom';
import { AppLink } from '../components/AppLink';
import { PROCESS, SERVICES, SERVICE_PAGE, contactHref, findService, type Service } from '../content/labs';
import { SERVICE_DEMO_UI, SERVICE_DEMOS, serviceTour } from '../content/serviceDemos';
import { useDocumentTitle } from '../hooks/useDocumentTitle';
import { FlowDiagram } from '../labs/FlowDiagram';
import { LabsIcon } from '../labs/LabsIcons';
import { ProjectTour } from '../labs/ProjectTour';
import { WebPreview } from '../labs/WebPreview';
import { LabsNotFound } from './LabsNotFound';
import '../labs/labs-close.css';
import '../labs/services.css';

/** How it works, right after the hero: three real screens of one project, or the web and integration demos. */
function ServiceDemoSection({ slug }: { slug: string }) {
  const demo = SERVICE_DEMOS[slug]!;
  const tour = serviceTour(slug);
  return (
    <section className="lb-section lb-demo" aria-label={SERVICE_DEMO_UI.heading}>
      <div className="lb-section-inner">
        {demo.kind === 'tour' ? (
          <>
            <ProjectTour tour={tour!} />
            <AppLink to={`/projetos/${demo.project}`} className="lb-band-source">{`${SERVICE_DEMO_UI.seeProject} ${demo.projectName}`}</AppLink>
          </>
        ) : (
          <>
            <h2 className="lb-h3">{SERVICE_DEMO_UI.heading}</h2>
            <p className="lb-card-text">{demo.caption}</p>
            {demo.kind === 'web' ? <WebPreview /> : <FlowDiagram flow={demo.flow} />}
          </>
        )}
      </div>
    </section>
  );
}

function ServiceBody({ service }: { service: Service }) {
  const t = SERVICE_PAGE;
  useDocumentTitle(service.title);
  const others = SERVICES.filter((s) => s.slug !== service.slug);
  return (
    <>
      <section className="lb-page-hero">
        <div className="lb-section-inner">
          <p className="lb-eyebrow" data-enter>{t.eyebrow}</p>
          <LabsIcon name={service.slug} />
          <h1 className="lb-page-title" data-enter="2">{service.title}</h1>
          <p className="lb-lede" data-enter="3">{service.summary}</p>
          {service.notice ? <p className="lb-card-text" data-enter="3">{service.notice}</p> : null}
          <div className="lb-actions" data-enter="4">
            <AppLink to={contactHref(service.slug)} className="lb-btn lb-btn-primary">{t.cta}</AppLink>
            <AppLink to="/#servicos" className="lb-btn lb-btn-ghost">{t.back}</AppLink>
          </div>
        </div>
      </section>
      <ServiceDemoSection slug={service.slug} />
      <section className="lb-section" aria-labelledby="sv-problemas">
        <div className="lb-section-inner">
          <h2 id="sv-problemas" className="lb-h2">{t.problems}</h2>
          <ul className="lb-cards lb-cards-3" data-reveal-group>
            {service.problems.map((p) => (
              <li key={p} className="lb-card" data-reveal>
                <p className="lb-card-text lb-card-text-strong">{p}</p>
              </li>
            ))}
          </ul>
        </div>
      </section>
      <section className="lb-section" aria-labelledby="sv-exemplos">
        <div className="lb-section-inner lb-split">
          <div className="lb-pane">
            <h2 id="sv-exemplos" className="lb-h2">{t.examples}</h2>
            <ul className="lb-bullets" data-reveal-group>
              {service.examples.map((e) => (
                <li key={e} data-reveal>{e}</li>
              ))}
            </ul>
          </div>
          <div className="lb-pane">
            <h2 className="lb-h2">{t.deliverables}</h2>
            <ul className="lb-bullets" data-reveal-group>
              {service.deliverables.map((d) => (
                <li key={d} data-reveal>{d}</li>
              ))}
            </ul>
          </div>
        </div>
      </section>
      <section className="lb-section" aria-labelledby="sv-processo">
        <div className="lb-section-inner">
          <h2 id="sv-processo" className="lb-h2">{t.process}</h2>
          <ol className="lb-steps" data-reveal-group>
            {PROCESS.map((p) => (
              <li key={p.order} className="lb-step" data-reveal>
                <span className="lb-step-num" aria-hidden="true">{String(p.order).padStart(2, '0')}</span>
                <span className="lb-step-title">{p.title}</span>
              </li>
            ))}
          </ol>
        </div>
      </section>
      <section className="lb-section" aria-labelledby="sv-cta">
        <div className="lb-section-inner lb-cta-panel" data-reveal>
          <h2 id="sv-cta" className="lb-h2">{t.ctaTitle}</h2>
          <AppLink to={contactHref(service.slug)} className="lb-btn lb-btn-primary">{t.cta}</AppLink>
        </div>
      </section>
      <nav className="lb-section" aria-labelledby="sv-outros">
        <div className="lb-section-inner">
          <h2 id="sv-outros" className="lb-h3">{t.others}</h2>
          <ul className="lb-chips">
            {others.map((s) => (
              <li key={s.slug}>
                <AppLink to={`/servicos/${s.slug}`} className="lb-chip">{s.title}</AppLink>
              </li>
            ))}
          </ul>
        </div>
      </nav>
    </>
  );
}

/** /servicos/:slug. Unknown slug renders the shared friendly 404 inside the Labs shell. */
export function LabsService() {
  const { slug } = useParams();
  const service = findService(slug);
  return service ? <ServiceBody service={service} key={service.slug} /> : <LabsNotFound />;
}
