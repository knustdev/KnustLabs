import { Link } from 'react-router-dom';
import { HERO_CARDS, LABS_HERO } from '../content/labs';
import { GlobeStage } from '../landing/globe/GlobeStage';
import { LabsIcon } from './LabsIcons';

export function LabsHero() {
  const h = LABS_HERO;
  return (
    <section className="lb-hero" aria-labelledby="labs-titulo">
      <div className="lb-glow" aria-hidden="true" />
      <div className="lb-hero-inner">
        <div className="lb-hero-copy">
          <p className="lb-eyebrow" data-enter="1">{h.eyebrow}</p>
          <h1 id="labs-titulo" data-enter="2">
            {h.titleLead} {h.titleRest} <span className="lb-accent">{h.titleAccent}</span>
          </h1>
          <p className="lb-lede" data-enter="3">{h.description}</p>
          <div className="lb-actions" data-enter="4">
            <a href={h.primary.to} className="lb-btn lb-btn-primary">{h.primary.label}</a>
            <Link to={h.secondary.to} className="lb-btn lb-btn-ghost">{h.secondary.label}</Link>
          </div>
        </div>
        <div className="lb-hero-art" aria-hidden="true">
          <GlobeStage />
          <svg className="lb-links" viewBox="0 0 100 100" preserveAspectRatio="none" focusable="false">
            <path d="M50 50L32 20M50 50L68 38M50 50L32 70M50 50L68 84" />
          </svg>
          {HERO_CARDS.map((c, i) => (
            <div key={c.icon} className={`lb-float lb-float-${i + 1}`}>
              <LabsIcon name={c.icon} />
              <div>
                <p className="lb-float-title">{c.title}</p>
                <p className="lb-float-text">{c.text}</p>
              </div>
            </div>
          ))}
        </div>
      </div>
    </section>
  );
}
