import { AppLink } from '../components/AppLink';
import { ShaderBackdrop } from '../components/ShaderBackdrop';
import { CTA_SECTION, DIFFERENTIALS, DIFFERENTIALS_SECTION, FAQ_SECTION, LABS_FAQ } from '../content/labs';
import { Disclosure } from '../components/Disclosure';
import { LabsIcon } from './LabsIcons';

export function LabsDifferentials() {
  const s = DIFFERENTIALS_SECTION;
  return (
    <section id={s.id} tabIndex={-1} className="lb-section" aria-labelledby="diferenciais-titulo">
      <div className="lb-section-inner lb-aside">
        <div className="lb-aside-head">
          <p className="lb-eyebrow">{s.eyebrow}</p>
          <h2 id="diferenciais-titulo" className="lb-h2">{s.title}</h2>
        </div>
        <ul className="lb-diffs" data-reveal-group>
          {DIFFERENTIALS.map((d) => (
            <li key={d.slug} className="lb-diff" data-reveal>
              <LabsIcon name={d.slug} />
              <h3>{d.title}</h3>
              <p>{d.description}</p>
            </li>
          ))}
        </ul>
      </div>
    </section>
  );
}

export function LabsFaq() {
  const s = FAQ_SECTION;
  return (
    <section id={s.id} tabIndex={-1} className="lb-section" aria-labelledby="perguntas-titulo">
      <div className="lb-section-inner lb-aside lb-faq">
        <div className="lb-aside-head">
          <p className="lb-eyebrow">{s.eyebrow}</p>
          <h2 id="perguntas-titulo" className="lb-h2">{s.title}</h2>
        </div>
        <Disclosure items={LABS_FAQ.map((f) => ({ id: f.id, title: f.question, content: <p>{f.answer}</p> }))} />
      </div>
    </section>
  );
}

export function LabsCta() {
  const s = CTA_SECTION;
  return (
    <section id={s.id} tabIndex={-1} className="lb-cta-final" aria-labelledby="comecar-titulo">
      <ShaderBackdrop />
      <div className="lb-cta-inner">
        <h2 id="comecar-titulo" className="lb-h2">{s.title}</h2>
        <p className="lb-lede">{s.text}</p>
        <div className="lb-actions">
          <AppLink to={s.cta.to} className="lb-btn lb-btn-light">{s.cta.label}</AppLink>
        </div>
      </div>
    </section>
  );
}
