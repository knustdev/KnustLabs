import { useEffect, useRef, useState } from 'react';
import { chooseQuality } from '../../hologram/quality';
import { deviceMemoryGB, prefersReducedMotion, saveDataOn, webglAvailable } from '../../lib/env';
import { FlowPoster } from './FlowPoster';
import type { FlowScene } from './flowScene';

function whenIdle(cb: () => void): () => void {
  if ('requestIdleCallback' in window) {
    const id = window.requestIdleCallback(cb, { timeout: 600 });
    return () => window.cancelIdleCallback(id);
  }
  const id = globalThis.setTimeout(cb, 200);
  return () => globalThis.clearTimeout(id);
}

/**
 * Story stage. The poster always renders first; the WebGL flow loads after idle and first viewport hit, and only
 * with motion allowed. The pause control sits outside the aria-hidden stage.
 */
export function FlowStage({ progressRef }: { progressRef: { readonly current: number } }) {
  const hostRef = useRef<HTMLDivElement>(null);
  const sceneRef = useRef<FlowScene | undefined>(undefined);
  const pausedRef = useRef(false);
  const [running, setRunning] = useState(false);
  const [paused, setPaused] = useState(false);

  useEffect(() => {
    const host = hostRef.current;
    if (!host) return;
    const reduced = window.matchMedia('(prefers-reduced-motion: reduce)');
    let cancelIdle: (() => void) | undefined;
    let io: IntersectionObserver | undefined;
    let epoch = 0;

    const stop = (): void => {
      epoch++;
      cancelIdle?.();
      cancelIdle = undefined;
      io?.disconnect();
      io = undefined;
      sceneRef.current?.dispose();
      sceneRef.current = undefined;
      setRunning(false);
    };

    const load = (id: number): void => {
      import('./flowScene')
        .then(({ createFlowScene }) => {
          if (id !== epoch) return;
          const quality = chooseQuality({
            width: window.innerWidth,
            dpr: window.devicePixelRatio || 1,
            cores: navigator.hardwareConcurrency,
            memoryGB: deviceMemoryGB(),
            saveData: saveDataOn(),
          });
          sceneRef.current = createFlowScene(host, { quality, progress: progressRef, onFail: stop });
          sceneRef.current.setPaused(pausedRef.current);
          setRunning(true);
        })
        .catch(() => {
          if (id === epoch) stop();
        });
    };

    const start = (): void => {
      if (prefersReducedMotion() || !webglAvailable()) return;
      const id = ++epoch;
      cancelIdle = whenIdle(() => {
        if (id !== epoch) return;
        if (!('IntersectionObserver' in window)) return load(id);
        io = new IntersectionObserver((entries) => {
          if (!entries.some((e) => e.isIntersecting)) return;
          io?.disconnect();
          io = undefined;
          load(id);
        });
        io.observe(host);
      });
    };

    const onReduce = (): void => {
      stop();
      start();
    };

    // The stage ignores pointer events, so the cursor is tracked on the whole story.
    const story = host.closest('.lb-story');
    const fine = window.matchMedia('(pointer: fine)');
    const onMove = (e: Event): void => {
      if (!fine.matches) return;
      const { clientX, clientY } = e as PointerEvent;
      sceneRef.current?.setPointer(clientX, clientY);
    };
    const onLeave = (): void => sceneRef.current?.releasePointer();

    story?.addEventListener('pointermove', onMove, { passive: true });
    story?.addEventListener('pointerleave', onLeave, { passive: true });
    reduced.addEventListener('change', onReduce);
    start();

    return () => {
      story?.removeEventListener('pointermove', onMove);
      story?.removeEventListener('pointerleave', onLeave);
      reduced.removeEventListener('change', onReduce);
      stop();
    };
  }, [progressRef]);

  const toggle = (): void => {
    pausedRef.current = !pausedRef.current;
    sceneRef.current?.setPaused(pausedRef.current);
    setPaused(pausedRef.current);
  };

  return (
    <>
      <div className="lb-story-stage" aria-hidden="true" data-running={running || undefined} ref={hostRef}>
        <FlowPoster />
      </div>
      {running && (
        <div className="lb-story-controls">
          <button type="button" className="lb-story-toggle" onClick={toggle}>
            {paused ? 'Retomar animação' : 'Pausar animação'}
          </button>
        </div>
      )}
    </>
  );
}
