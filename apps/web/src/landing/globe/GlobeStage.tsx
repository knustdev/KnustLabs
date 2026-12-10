import { useEffect, useRef, useState } from 'react';
import { chooseQuality } from '../../hologram/quality';
import { deviceMemoryGB, saveDataOn, webglAvailable } from '../../lib/env';
import { GlobeFallback } from './GlobeFallback';
import { shouldRunGlobe } from './globeMath';
import type { GlobeScene } from './globeScene';
import './globe.css';

function whenIdle(cb: () => void): () => void {
  if ('requestIdleCallback' in window) {
    const id = window.requestIdleCallback(cb, { timeout: 600 });
    return () => window.cancelIdleCallback(id);
  }
  const id = globalThis.setTimeout(cb, 200);
  return () => globalThis.clearTimeout(id);
}

/** Landing globe. Static SVG fallback always renders; the 3D scene loads lazily (idle + first viewport hit). */
export function GlobeStage() {
  const hostRef = useRef<HTMLDivElement>(null);
  const [running, setRunning] = useState(false);

  useEffect(() => {
    const host = hostRef.current;
    if (!host) return;
    const reduced = window.matchMedia('(prefers-reduced-motion: reduce)');
    let scene: GlobeScene | undefined;
    let cancelIdle: (() => void) | undefined;
    let io: IntersectionObserver | undefined;
    let epoch = 0;

    const stop = (): void => {
      epoch++;
      cancelIdle?.();
      cancelIdle = undefined;
      io?.disconnect();
      io = undefined;
      scene?.dispose();
      scene = undefined;
      setRunning(false);
    };

    const load = (id: number): void => {
      import('./globeScene')
        .then(({ createGlobeScene }) => {
          if (id !== epoch) return;
          const quality = chooseQuality({
            width: window.innerWidth,
            dpr: window.devicePixelRatio || 1,
            cores: navigator.hardwareConcurrency,
            memoryGB: deviceMemoryGB(),
            saveData: saveDataOn(),
          });
          scene = createGlobeScene(host, quality.tier, stop);
          setRunning(true);
        })
        .catch(() => {
          if (id === epoch) stop();
        });
    };

    const start = (): void => {
      if (!shouldRunGlobe({ webgl: webglAvailable(), reducedMotion: reduced.matches })) return;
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
    reduced.addEventListener('change', onReduce);
    start();

    return () => {
      reduced.removeEventListener('change', onReduce);
      stop();
    };
  }, []);

  return (
    <div className="lp-globe" ref={hostRef}>
      <GlobeFallback hidden={running} />
    </div>
  );
}
