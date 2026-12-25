import { LABS_CHAPTERS } from '../../content/labs';
import { LabsHero } from '../LabsHero';
import { FlowPoster } from './FlowPoster';
import { useStoryProgress, type StoryAnchorIds } from './storyProgress';
import './story.css';

/** Anchors: the three chapter headings, then the end of the story. Order matches chapterProgress. */
const STORY_ANCHORS: StoryAnchorIds = [
  'lb-chapter-problema',
  'lb-chapter-automacao',
  'lb-chapter-resultado',
  'lb-story-end',
];

/** Home story: hero and chapters scroll over a stage. The stage is sticky only with motion allowed. */
export function LabsStory() {
  const { step } = useStoryProgress(STORY_ANCHORS);
  return (
    <div className="lb-story" data-step={step}>
      <div className="lb-story-stage" aria-hidden="true">
        <FlowPoster />
      </div>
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
        <div id="lb-story-end" className="lb-story-end" aria-hidden="true" />
      </div>
    </div>
  );
}
