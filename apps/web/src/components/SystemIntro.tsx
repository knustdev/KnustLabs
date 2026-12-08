import { useEffect, useRef, useState } from 'react';
import { getActiveSection } from '../lib/activeSection';
import { prefersReducedMotion, webglAvailable } from '../lib/env';
import { endIntro, startIntro } from '../lib/faceStateStore';
import { INTRO_SEEN_KEY, shouldShowIntro } from '../lib/intro';
import { sectionToFaceState } from '../hologram/faceState';
import './Hologram.css';

const INTRO_MS = 1450;
const SWITCH_MS = 850;
const OUT_MS = 180;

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
  const skipRef = useRef<HTMLButtonElement>(null);

  useEffect(() => {
    // A direct section link should immediately land on its content.
    if (window.location.hash) return;
    if (!shouldShowIntro({ reducedMotion: prefersReducedMotion(), webgl: webglAvailable(), seen: wasSeen() })) return;
    const reducedMotion = window.matchMedia('(prefers-reduced-motion: reduce)');
    let done = false;
    const timers: number[] = [];
    const finish = (): void => {
      if (done) return;
      done = true;
      if (document.activeElement === skipRef.current) {
        document.getElementById('conteudo')?.focus({ preventScroll: true });
      }
      markSeen();
      timers.forEach((t) => window.clearTimeout(t));
      endIntro(sectionToFaceState(getActiveSection()));
      setPhase('out');
      timers.push(window.setTimeout(() => setPhase('off'), OUT_MS));
    };
    finishRef.current = finish;
    const onEscape = (event: KeyboardEvent): void => {
      if (event.key === 'Escape') finish();
    };
    const onMotionChange = (): void => {
      if (reducedMotion.matches) finish();
    };
    startIntro();
    setPhase('init');
    timers.push(window.setTimeout(() => setPhase('online'), SWITCH_MS), window.setTimeout(finish, INTRO_MS));
    window.addEventListener('keydown', onEscape);
    reducedMotion.addEventListener('change', onMotionChange);
    return () => {
      window.removeEventListener('keydown', onEscape);
      reducedMotion.removeEventListener('change', onMotionChange);
      timers.forEach((t) => window.clearTimeout(t));
      if (!done) {
        done = true;
        endIntro(sectionToFaceState(getActiveSection()));
      }
    };
  }, []);

  if (phase === 'off') return null;
  return (
    <div className={`k-boot${phase === 'out' ? ' is-out' : ''}`}>
      <div className="k-boot-veil" aria-hidden="true" />
      <div className="k-boot-scan" aria-hidden="true" />
      <div className="k-boot-id" aria-hidden="true">
        <span>Knust Labs</span>
        <span key={phase}>{phase === 'init' ? 'Inicializando' : 'Sistema ativo'}</span>
      </div>
      {phase !== 'out' && (
        <button ref={skipRef} type="button" className="k-boot-skip" onClick={() => finishRef.current()}>
          Pular introdução
        </button>
      )}
    </div>
  );
}
