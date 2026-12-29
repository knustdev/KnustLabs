import { AppLink } from '../components/AppLink';
import { useRef } from 'react';
import { SERVICES, SERVICES_SECTION } from '../content/labs';
import { SERVICE_DEMO_UI, SERVICE_DEMOS, type ServiceDemo } from '../content/serviceDemos';
import { usePointerGlow } from '../hooks/usePointerGlow';
import { FlowDiagram } from './FlowDiagram';
import { LabsIcon } from './LabsIcons';
import { WebPreview } from './WebPreview';
import './labs-catalog.css';
import './services.css';

function BandMedia({ demo }: { demo: ServiceDemo }) {
  if (demo.kind === 'web') return <WebPreview />;
  if (demo.kind === 'flow') return <FlowDiagram flow={demo.flow} />;
  return (
    <div className="lb-media lb-crop">
      <img src={demo.image} alt={demo.alt} width={demo.width} height={demo.height} loading="lazy" decoding="async" />
    </div>
  );
}

/** Home catalog: the main commercial section. One visual band per service, each linking to /servicos/:slug. */
export function LabsServices() {
  const s = SERVICES_SECTION;
  const listRef = useRef<HTMLUListElement>(null);
  usePointerGlow(listRef);
  return (
    <section id={s.id} tabIndex={-1} className="lb-section" aria-labelledby="servicos-titulo">
      <div className="lb-section-inner">
        <p className="lb-eyebrow">{s.eyebrow}</p>
        <h2 id="servicos-titulo" className="lb-h2">{s.title}</h2>
        <ul ref={listRef} className="lb-bands">
          {SERVICES.map((v) => {
            const demo = SERVICE_DEMOS[v.slug]!;
            return (
              <li key={v.slug} className="lb-card lb-band" data-reveal data-glow>
                <div className="lb-band-text">
                  <LabsIcon name={v.slug} />
                  <h3 className="lb-card-title">{v.title}</h3>
                  <p className="lb-card-text">{v.summary}</p>
                  <ul className="lb-card-list">
                    {v.examples.slice(0, 4).map((e) => (
                      <li key={e}>{e}</li>
                    ))}
                  </ul>
                  <p className="lb-band-caption">{demo.caption}</p>
                  <div className="lb-band-links">
                    <AppLink to={`/servicos/${v.slug}`} className="lb-card-link" aria-label={`${s.cta}: ${v.title}`}>
                      {s.cta}
                    </AppLink>
                    {demo.kind === 'tour' && (
                      <AppLink to={`/projetos/${demo.project}`} className="lb-band-source">
                        {`${SERVICE_DEMO_UI.seeProject} ${demo.projectName}`}
                      </AppLink>
                    )}
                  </div>
                </div>
                <div className="lb-band-media">
                  <BandMedia demo={demo} />
                </div>
              </li>
            );
          })}
        </ul>
      </div>
    </section>
  );
}
