import { useEffect } from 'react';

/** 0 when the section's top is at the bottom of the viewport, 1 once it has travelled 60% of it. */
export function sectionProgress(top: number, viewport: number): number {
  if (viewport <= 0) return 1;
  return Math.min(1, Math.max(0, (viewport - top) / (viewport * 0.6)));
}

/** A style write restyles the section, so an unchanged value is not written again. */
export function writeProgress(el: HTMLElement, progress: number): void {
  const value = progress.toFixed(3);
  if (el.dataset.progress === value) return;
  el.dataset.progress = value;
  el.dataset.scroll = '';
  el.style.setProperty('--p', value);
}

/** Writes --p on each section of the page (one rAF). CSSOM only: the CSP forbids inline style attributes. */
export function useScrollProgress(routeKey: string) {
  useEffect(() => {
    const els = Array.from(document.querySelectorAll<HTMLElement>('main section')).filter(
      // Labs titles do not move with the scroll (design/motion.css), so nothing to measure there.
      (el) => !el.closest('.labs-home'),
    );
    if (!els.length) return;
    let frame = 0;
    const update = () => {
      frame = 0;
      const vh = window.innerHeight;
      const tops = els.map((el) => el.getBoundingClientRect().top);
      els.forEach((el, i) => writeProgress(el, sectionProgress(tops[i]!, vh)));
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
  }, [routeKey]);
}
