import { Link, useParams } from 'react-router-dom';
import { PROCESS, SERVICES, SERVICE_PAGE, contactHref, findService, type Service } from '../content/labs';
import { useDocumentTitle } from '../hooks/useDocumentTitle';
import { useReveal } from '../hooks/useReveal';
import { LabsIcon } from '../labs/LabsIcons';
import { LabsNotFound } from './LabsNotFound';

function ServiceBody({ service }: { service: Service }) {
  const t = SERVICE_PAGE;
  useDocumentTitle(service.title);
  useReveal(service.slug);
  const others = SERVICES.filter((s) => s.slug !== service.slug);
  return (
    <>
      <section className="lb-page-hero">
        <div className="lb-section-inner">
          <p className="lb-eyebrow">{t.eyebrow}</p>
          <LabsIcon name={service.slug} />
          <h1 className="lb-page-title">{service.title}</h1>
          <p className="lb-lede">{service.summary}</p>
          <div className="lb-actions">
            <Link to={contactHref(service.slug)} className="lb-btn lb-btn-primary">{t.cta}</Link>
            <Link to="/#servicos" className="lb-btn lb-btn-ghost">{t.back}</Link>
          </div>
        </div>
      </section>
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
          <div>
            <h2 id="sv-exemplos" className="lb-h2">{t.examples}</h2>
            <ul className="lb-bullets" data-reveal-group>
              {service.examples.map((e) => (
                <li key={e} data-reveal>{e}</li>
              ))}
            </ul>
          </div>
          <div>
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
          <Link to={contactHref(service.slug)} className="lb-btn lb-btn-primary">{t.cta}</Link>
        </div>
      </section>
      <nav className="lb-section" aria-labelledby="sv-outros">
        <div className="lb-section-inner">
          <h2 id="sv-outros" className="lb-h3">{t.others}</h2>
          <ul className="lb-chips">
            {others.map((s) => (
              <li key={s.slug}>
                <Link to={`/servicos/${s.slug}`} className="lb-chip">{s.title}</Link>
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
