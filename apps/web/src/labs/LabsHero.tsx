import { AppLink } from '../components/AppLink';
import { LABS_HERO, LABS_OPENING } from '../content/labs';

export function LabsHero() {
  const h = LABS_HERO;
  return (
    <section className="lb-hero" aria-labelledby="labs-titulo">
      <div className="lb-hero-inner">
        <div className="lb-hero-copy">
          <p className="lb-eyebrow" data-enter="1">{h.eyebrow}</p>
          <h1 id="labs-titulo" data-enter="2">
            {h.titleLead} {h.titleRest} <span className="lb-accent">{h.titleAccent}</span>
          </h1>
          <p className="lb-lede" data-enter="3">{h.description}</p>
          <div className="lb-actions" data-enter="4">
            <a href={h.primary.to} className="lb-btn lb-btn-primary">{h.primary.label}</a>
            <AppLink to={h.secondary.to} className="lb-btn lb-btn-ghost">{h.secondary.label}</AppLink>
          </div>
          {/* The stage message ends invisible; while paused this copy stands in for it, in the flow of the page. */}
          <p className="lb-story-still">{LABS_OPENING}</p>
        </div>
      </div>
    </section>
  );
}
