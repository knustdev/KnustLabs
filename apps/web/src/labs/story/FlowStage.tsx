import { useEffect, useRef, useState } from 'react';
import { chooseQuality } from '../../hologram/quality';
import { MotionToggle } from '../../components/MotionToggle';
import { LABS_OPENING } from '../../content/labs';
import { deviceMemoryGB, saveDataOn, webglAvailable } from '../../lib/env';
import { isMotionPaused, subscribeMotion } from '../../lib/motion';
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
 * Story stage. The poster always renders first; the WebGL flow loads after idle and first viewport hit.
 * The site-wide pause control sits outside the aria-hidden stage.
 */
export function FlowStage({ progressRef }: { progressRef: { readonly current: number } }) {
  const hostRef = useRef<HTMLDivElement>(null);
  const sceneRef = useRef<FlowScene | undefined>(undefined);
  const [running, setRunning] = useState(false);

  useEffect(() => {
    const host = hostRef.current;
    if (!host) return;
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
          sceneRef.current.setPaused(isMotionPaused());
          setRunning(true);
        })
        .catch(() => {
          if (id === epoch) stop();
        });
    };

    const start = (): void => {
      if (!webglAvailable()) return;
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
    const offMotion = subscribeMotion(() => sceneRef.current?.setPaused(isMotionPaused()));
    start();

    return () => {
      story?.removeEventListener('pointermove', onMove);
      story?.removeEventListener('pointerleave', onLeave);
      offMotion();
      stop();
    };
  }, [progressRef]);

  return (
    <>
      <div className="lb-story-stage" aria-hidden="true" data-running={running || undefined} ref={hostRef}>
        <FlowPoster />
        <div className="lb-story-lane">
          <p className="lb-story-msg">{LABS_OPENING}</p>
        </div>
      </div>
      {running && (
        <div className="lb-story-controls">
          <MotionToggle className="lb-story-toggle" />
        </div>
      )}
    </>
  );
}
