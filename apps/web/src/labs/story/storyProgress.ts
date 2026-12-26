import { useEffect, useRef, useState } from 'react';

/** Viewport tops of four anchors, in document order: hero, problem, automation, result. */
export type StoryTops = readonly [number, number, number, number];

/**
 * Story progress in [0, 3]. Anchor k reaching the reading line (vh / 2) sets progress to k.
 * Before the first anchor crosses the line it is 0. Linear between anchors.
 * Anchors must be in ascending document order; each branch then has a positive span.
 */
export function chapterProgress(tops: StoryTops, vh: number): number {
  const line = vh / 2;
  const [a, b, c, d] = tops;
  if (line < a) return 0;
  if (line < b) return (line - a) / (b - a);
  if (line < c) return 1 + (line - b) / (c - b);
  if (line < d) return 2 + (line - c) / (d - c);
  return 3;
}

export type StoryAnchorIds = readonly [string, string, string, string];

/**
 * Tracks the story scroll. Progress goes to a ref (for shaders, no re-render); React state
 * only changes when Math.floor(progress) changes. Scroll and resize schedule one rAF.
 */
export function useStoryProgress(anchorIds: StoryAnchorIds) {
  const progressRef = useRef(0);
  const [step, setStep] = useState(0);

  useEffect(() => {
    let frame = 0;
    let lastStep = 0;
    const measure = () => {
      frame = 0;
      const els = anchorIds.map((id) => document.getElementById(id));
      if (els.some((el) => !el)) return;
      const tops = els.map((el) => el!.getBoundingClientRect().top) as unknown as StoryTops;
      // In portrait the stage covers the top of the screen, so the reading line sits lower (3/4 of the height).
      const portrait = window.innerHeight >= window.innerWidth;
      const progress = chapterProgress(tops, window.innerHeight * (portrait ? 1.5 : 1));
      progressRef.current = progress;
      const next = Math.floor(progress);
      if (next !== lastStep) {
        lastStep = next;
        setStep(next);
      }
    };
    const schedule = () => {
      if (!frame) frame = requestAnimationFrame(measure);
    };
    schedule();
    window.addEventListener('scroll', schedule, { passive: true });
    window.addEventListener('resize', schedule, { passive: true });
    return () => {
      window.removeEventListener('scroll', schedule);
      window.removeEventListener('resize', schedule);
      if (frame) cancelAnimationFrame(frame);
    };
  }, [anchorIds]);

  return { progressRef, step };
}
