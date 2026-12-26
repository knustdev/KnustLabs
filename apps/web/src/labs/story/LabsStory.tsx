import { LABS_CHAPTERS } from '../../content/labs';
import { useCallback, useEffect, useState } from 'react';
import { webglAvailable } from '../../lib/env';
import { isMotionPaused } from '../../lib/motion';
import { LabsHero } from '../LabsHero';
import { FlowStage } from './FlowStage';
import { LabsOpening } from './LabsOpening';
import { hasSeenOpening, markOpeningSeen, shouldShowOpening } from './opening';
import { useStoryProgress, type StoryAnchorIds } from './storyProgress';
import './story.css';

/** Anchors: hero title, then the three chapter headings. Progress k = k-th of them at the reading line. */
const STORY_ANCHORS: StoryAnchorIds = [
  'labs-titulo',
  'lb-chapter-problema',
  'lb-chapter-automacao',
  'lb-chapter-resultado',
];

/** Home story: hero and chapters scroll over a stage. The stage is sticky. */
export function LabsStory() {
  const { step, progressRef } = useStoryProgress(STORY_ANCHORS);
  const [opening, setOpening] = useState(
    () =>
      typeof window !== 'undefined' &&
      !window.location.hash &&
      shouldShowOpening({
        paused: isMotionPaused(),
        webgl: webglAvailable(),
        seen: hasSeenOpening(),
        hash: '',
      }),
  );
  const endOpening = useCallback(() => setOpening(false), []);
  useEffect(() => {
    if (opening) markOpeningSeen();
  }, [opening]);
  return (
    <div className="lb-story" data-step={step} data-opening={opening || undefined}>
      {opening && <LabsOpening onEnd={endOpening} />}
      <FlowStage progressRef={progressRef} />
      <div className="lb-story-copy">
        <LabsHero />
        {LABS_CHAPTERS.map((c) => (
          <section key={c.slug} className="lb-chapter">
            <div className="lb-chapter-inner">
              <h2 id={`lb-chapter-${c.slug}`} className="lb-h2">{c.title}</h2>
              <p className="lb-lede">{c.text}</p>
            </div>
          </section>
        ))}
      </div>
    </div>
  );
}
