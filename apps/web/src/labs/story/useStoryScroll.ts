import { useEffect, type RefObject } from 'react';
import { storyAt, type StoryStore } from './storyProgress';

/** Writes the story position to the store on scroll and resize (one rAF per frame). No React state, so no re-render per frame. */
export function useStoryScroll(rootRef: RefObject<HTMLElement | null>, store: StoryStore): void {
  useEffect(() => {
    const root = rootRef.current;
    if (!root) return;
    const scenes = Array.from(root.querySelectorAll<HTMLElement>('[data-scene]'));
    let frame = 0;
    const update = () => {
      frame = 0;
      const blocks = scenes.map((el) => {
        const r = el.getBoundingClientRect();
        return { top: r.top, height: r.height };
      });
      store.set(storyAt(blocks, window.innerHeight));
    };
    const schedule = () => {
      if (!frame) frame = requestAnimationFrame(update);
    };
    update();
    window.addEventListener('scroll', schedule, { passive: true });
    window.addEventListener('resize', schedule, { passive: true });
    return () => {
      window.removeEventListener('scroll', schedule);
      window.removeEventListener('resize', schedule);
      cancelAnimationFrame(frame);
    };
  }, [rootRef, store]);
}
