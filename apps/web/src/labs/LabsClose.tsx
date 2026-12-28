import { AppLink } from '../components/AppLink';
import { CTA_SECTION, FAQ_SECTION, LABS_FAQ } from '../content/labs';
import { Disclosure } from '../components/Disclosure';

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
      <div className="lb-cta-inner">
        <h2 id="comecar-titulo" className="lb-h2">{s.title}</h2>
        <p className="lb-lede">{s.text}</p>
        <div className="lb-actions">
          <AppLink to={s.cta.to} className="lb-btn lb-btn-light lb-btn-big">{s.cta.label}</AppLink>
        </div>
      </div>
    </section>
  );
}
