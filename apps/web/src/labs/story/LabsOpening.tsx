import { useEffect, useRef } from 'react';
import { LABS_OPENING } from '../../content/labs';
import { OPENING_MS } from './opening';
import './opening.css';

/** Click, not pointerdown: a pointerdown would unmount the button before the tap resolves onto the hero. */
const INPUT_EVENTS = ['keydown', 'click', 'wheel', 'touchmove'] as const;
/** Scroll restoration on route change moves the page a little; only real scrolling ends the opening. */
const SCROLL_THRESHOLD_PX = 8;

/**
 * Transparent layer over the first screen. Any key, click, wheel, touch or real scroll ends it, and so does the timer.
 * The message is decorative (aria-hidden); the skip button sits outside it and never takes focus on its own.
 */
export function LabsOpening({ onEnd }: { onEnd: () => void }) {
  const skipRef = useRef<HTMLButtonElement>(null);

  useEffect(() => {
    let done = false;
    let timer = 0;
    const detach = (): void => {
      window.clearTimeout(timer);
      for (const ev of INPUT_EVENTS) window.removeEventListener(ev, finish);
      window.removeEventListener('scroll', onScroll);
    };
    const finish = (): void => {
      if (done) return;
      done = true;
      detach();
      if (document.activeElement === skipRef.current) {
        document.getElementById('conteudo')?.focus({ preventScroll: true });
      }
      onEnd();
    };
    const onScroll = (): void => {
      if (window.scrollY > SCROLL_THRESHOLD_PX) finish();
    };
    timer = window.setTimeout(finish, OPENING_MS);
    for (const ev of INPUT_EVENTS) window.addEventListener(ev, finish, { passive: true });
    window.addEventListener('scroll', onScroll, { passive: true });
    return () => {
      done = true;
      detach();
    };
  }, [onEnd]);

  return (
    <div className="lb-opening">
      <p className="lb-opening-msg" aria-hidden="true">{LABS_OPENING}</p>
      <button ref={skipRef} type="button" className="lb-opening-skip">Pular abertura</button>
    </div>
  );
}
