import { useEffect, useRef, useState } from 'react';
import { getActiveSection } from '../lib/activeSection';
import { prefersReducedMotion, webglAvailable } from '../lib/env';
import { endIntro, startIntro } from '../lib/faceStateStore';
import { INTRO_SEEN_KEY, shouldShowIntro } from '../lib/intro';
import { sectionToFaceState } from '../hologram/faceState';

const INTRO_MS = 2000;
const SWITCH_MS = 1200;
const OUT_MS = 250;

function wasSeen(): boolean {
  try {
    return sessionStorage.getItem(INTRO_SEEN_KEY) === '1';
  } catch {
    return false;
  }
}

function markSeen(): void {
  try {
    sessionStorage.setItem(INTRO_SEEN_KEY, '1');
  } catch {
    // Storage unavailable: the intro may replay, which is harmless.
  }
}

type Phase = 'off' | 'init' | 'online' | 'out';

/** Short boot overlay. Never blocks pointer events (except Skip) and never hides the page content semantically. */
export function SystemIntro() {
  const [phase, setPhase] = useState<Phase>('off');
  const finishRef = useRef<() => void>(() => {});

  useEffect(() => {
    if (!shouldShowIntro({ reducedMotion: prefersReducedMotion(), webgl: webglAvailable(), seen: wasSeen() })) return;
    let done = false;
    const timers: number[] = [];
    const finish = (): void => {
      if (done) return;
      done = true;
      markSeen();
      timers.forEach((t) => window.clearTimeout(t));
      endIntro(sectionToFaceState(getActiveSection()));
      setPhase('out');
      timers.push(window.setTimeout(() => setPhase('off'), OUT_MS));
    };
    finishRef.current = finish;
    startIntro();
    setPhase('init');
    timers.push(window.setTimeout(() => setPhase('online'), SWITCH_MS), window.setTimeout(finish, INTRO_MS));
    window.addEventListener('keydown', finish);
    return () => {
      window.removeEventListener('keydown', finish);
      timers.forEach((t) => window.clearTimeout(t));
      if (!done) {
        done = true;
        endIntro(sectionToFaceState(getActiveSection()));
      }
    };
  }, []);

  if (phase === 'off') return null;
  return (
    <div className={`k-intro${phase === 'out' ? ' is-out' : ''}`}>
      <div className="k-intro-veil" aria-hidden="true" />
      <div className="k-intro-scan" aria-hidden="true" />
      <p key={phase} className="k-intro-text" aria-hidden="true">
        {phase === 'init' ? 'INITIALIZING EXPERIENCE' : 'SYSTEM ONLINE'}
      </p>
      <button type="button" className="k-intro-skip" onClick={() => finishRef.current()}>
        Pular
      </button>
    </div>
  );
}
