import { useRef, useState } from 'react';
import { AppLink } from '../../components/AppLink';
import { STORY_CHAPTERS, STORY_HERO, STORY_LABELS, STORY_NOTE, STORY_TURN } from '../../content/labsHome';
import { NotebookStage } from '../notebook/NotebookStage';
import { createStoryStore } from './storyProgress';
import { useStoryScroll } from './useStoryScroll';

/** The Labs home story: the notebook stays on the side while three chapters and a closing turn scroll past. */
export function LabsStory() {
  const rootRef = useRef<HTMLElement>(null);
  const [store] = useState(createStoryStore);
  useStoryScroll(rootRef, store);
  const h = STORY_HERO;
  return (
    <section className="lb-story" aria-labelledby="labs-titulo" ref={rootRef}>
      <div className="lb-story-inner">
        <div className="lb-story-hero" data-scene="0">
          <p className="lb-eyebrow" data-enter="1">{h.eyebrow}</p>
          <h1 id="labs-titulo" data-enter="2">{h.title}</h1>
          <p className="lb-lede" data-enter="3">{h.text}</p>
          <div className="lb-actions" data-enter="4">
            <AppLink to={h.primary.to} className="lb-btn lb-btn-primary">{h.primary.label}</AppLink>
            <a href={h.secondary.to} className="lb-btn lb-btn-ghost">{h.secondary.label}</a>
          </div>
        </div>
        <div className="lb-story-stage">
          <NotebookStage story={store} />
        </div>
        <div className="lb-story-scenes">
          {STORY_CHAPTERS.map((c, i) => (
            <article className="lb-scene" data-scene={i + 1} id={`historia-${c.id}`} key={c.id}>
              <div className="lb-scene-copy" data-reveal>
                <p className="lb-eyebrow">{c.eyebrow}</p>
                <h2 className="lb-h2">{c.title}</h2>
                <div className="lb-before">
                  <p className="lb-block-label">{STORY_LABELS.before}</p>
                  <p>{c.before}</p>
                </div>
                <div className="lb-after">
                  <p className="lb-block-label">{STORY_LABELS.after}</p>
                  <p>{c.after}</p>
                </div>
                <p className="lb-scene-note">{STORY_NOTE}</p>
              </div>
            </article>
          ))}
          <article className="lb-scene lb-scene-turn" data-scene="4" id="historia-virada">
            <div className="lb-scene-copy" data-reveal>
              <h2 className="lb-h2">{STORY_TURN.title}</h2>
              <p className="lb-lede">{STORY_TURN.text}</p>
              <div className="lb-actions">
                <AppLink to={STORY_TURN.cta.to} className="lb-btn lb-btn-primary lb-btn-big">{STORY_TURN.cta.label}</AppLink>
              </div>
            </div>
          </article>
        </div>
      </div>
    </section>
  );
}
