import { useState } from 'react';
import { AppLink } from '../../components/AppLink';
import { STORY_HERO } from '../../content/labsHome';
import { NotebookStage } from '../notebook/NotebookStage';
import { LabsCarousel } from './LabsCarousel';

/** The first fold of the Labs home: the headline, the notebook and the carousel that drives its screen. */
export function LabsStory() {
  const [slide, setSlide] = useState(0);
  const h = STORY_HERO;
  return (
    <section className="lb-story" aria-labelledby="labs-titulo">
      <div className="lb-story-inner">
        <div className="lb-story-hero">
          <p className="lb-eyebrow" data-enter="1">{h.eyebrow}</p>
          <h1 id="labs-titulo" data-enter="2">{h.title}</h1>
          <p className="lb-lede" data-enter="3">{h.text}</p>
          <div className="lb-actions" data-enter="4">
            <AppLink to={h.primary.to} className="lb-btn lb-btn-primary">{h.primary.label}</AppLink>
            <a href={h.secondary.to} className="lb-btn lb-btn-ghost">{h.secondary.label}</a>
          </div>
        </div>
        <div className="lb-story-stage">
          <NotebookStage slide={slide} />
        </div>
        <LabsCarousel index={slide} onChange={setSlide} />
      </div>
    </section>
  );
}
