import { LABS_CHAPTERS } from '../../content/labs';
import { LabsHero } from '../LabsHero';
import { FlowStage } from './FlowStage';
import { useStoryProgress, type StoryAnchorIds } from './storyProgress';
import './story.css';

/** Anchors: hero title, then the three chapter headings. Progress k = k-th of them at the reading line. */
const STORY_ANCHORS: StoryAnchorIds = [
  'labs-titulo',
  'lb-chapter-problema',
  'lb-chapter-automacao',
  'lb-chapter-resultado',
];

/** Home story: hero and chapters scroll over a stage. The stage is sticky only with motion allowed. */
export function LabsStory() {
  const { step, progressRef } = useStoryProgress(STORY_ANCHORS);
  return (
    <div className="lb-story" data-step={step}>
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
