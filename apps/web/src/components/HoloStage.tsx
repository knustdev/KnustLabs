import { useEffect, useRef } from 'react';
import { shouldRender3D } from '../hologram/capabilities';
import { heroLayoutFor, type HeroLayout } from '../hologram/layout';
import { chooseQuality } from '../hologram/quality';
import type { HoloFace as HoloFaceInstance } from '../hologram/HoloFace';
import { deviceMemoryGB, saveDataOn, webglAvailable } from '../lib/env';
import { getFaceState, isIntroActive, setStageStatus, subscribeFaceState } from '../lib/faceStateStore';

// Half the visible height at z=0 for fov 35 and camera z 4.2, doubled: world units per viewport height.
const WORLD_VIEW_HEIGHT = 2 * 4.2 * Math.tan((35 / 2) * (Math.PI / 180));
const FACE_HEIGHT = 1.8;
const INTRO_MS = 1050;

function whenIdle(cb: () => void): () => void {
  if ('requestIdleCallback' in window) {
    const id = window.requestIdleCallback(cb, { timeout: 400 });
    return () => window.cancelIdleCallback(id);
  }
  const id = globalThis.setTimeout(cb, 200);
  return () => globalThis.clearTimeout(id);
}

export function HoloStage() {
  const hostRef = useRef<HTMLDivElement>(null);

  useEffect(() => {
    const host = hostRef.current;
    if (!host) return;
    const reduced = window.matchMedia('(prefers-reduced-motion: reduce)');
    const webgl = webglAvailable();
    if (!shouldRender3D({ webgl, reducedMotion: reduced.matches, saveData: saveDataOn() })) {
      setStageStatus('fallback');
      return;
    }

    let cancelled = false;
    let teardown: (() => void) | undefined;
    let current: HoloFaceInstance | undefined;
    let refresh: (() => void) | undefined;

    const boot = (face: HoloFaceInstance, canvas: HTMLCanvasElement): (() => void) => {
      const desktopPointer = window.matchMedia('(pointer: fine)').matches;
      const hero = document.getElementById('hero-visual');
      let heroBounds: DOMRect | undefined;
      let raf = 0;
      let appliedMode: HeroLayout['mode'] | undefined;
      let wasIntro = isIntroActive();

      const resetPointer = (): void => {
        face.resetPointer();
        face.setHover(false);
      };

      const apply = (): void => {
        raf = 0;
        const vw = window.innerWidth;
        const vh = window.innerHeight;
        const rect = hero?.getBoundingClientRect();
        heroBounds = rect && rect.height > 0 && rect.width > 0 && rect.bottom > 0 && rect.top < vh ? rect : undefined;
        const layout = heroLayoutFor({ tier: face.tier, inHero: Boolean(heroBounds) });
        if (layout.mode !== appliedMode) {
          appliedMode = layout.mode;
          canvas.classList.toggle('is-paused', layout.mode === 'paused');
          if (layout.mode === 'paused') {
            face.stop();
            resetPointer();
          } else {
            face.setFpsCap(reduced.matches ? Math.min(layout.fps, 30) : layout.fps);
            face.start();
          }
        }
        if (!heroBounds) return;
        const wpp = WORLD_VIEW_HEIGHT / vh;
        const { height, width, left, top } = heroBounds;
        // Narrow viewports frame tighter: the head would otherwise read small in a short card.
        const framing = vw < 640 ? 1.02 : 0.95;
        const fit = (Math.min(height, width * 1.4) * framing * wpp) / FACE_HEIGHT;
        face.setLayout({
          scale: Math.max(0.25, fit),
          offsetX: (left + width / 2 - vw / 2) * wpp,
          offsetY: -(top + height / 2 - vh / 2) * wpp,
          opacity: 1,
        });
      };
      const schedule = (): void => {
        if (raf === 0) raf = requestAnimationFrame(apply);
      };

      refresh = () => {
        appliedMode = undefined;
        schedule();
      };

      const io = 'IntersectionObserver' in window ? new IntersectionObserver(schedule) : undefined;
      if (hero) io?.observe(hero);

      const onResize = (): void => {
        face.resize();
        if (window.innerWidth < 1024) resetPointer();
        schedule();
      };
      const onPointer = (ev: PointerEvent): void => {
        if (!heroBounds || window.innerWidth < 1024) return;
        face.setPointer((ev.clientX / window.innerWidth) * 2 - 1, (ev.clientY / window.innerHeight) * 2 - 1);
        const r = heroBounds;
        face.setHover(
          ev.clientX >= r.left && ev.clientX <= r.right && ev.clientY >= r.top && ev.clientY <= r.bottom,
        );
      };
      const onRestored = (): void => setStageStatus('running');

      face.onContextLost = () => setStageStatus('fallback');
      canvas.addEventListener('webglcontextrestored', onRestored);
      window.addEventListener('resize', onResize, { passive: true });
      window.addEventListener('scroll', schedule, { passive: true });
      if (desktopPointer) window.addEventListener('pointermove', onPointer, { passive: true });

      face.setGentle(reduced.matches);
      face.setState(getFaceState());
      if (isIntroActive() && !reduced.matches) face.playIntro(INTRO_MS);
      const offState = subscribeFaceState(() => {
        face.setState(getFaceState());
        const intro = isIntroActive();
        if (wasIntro && !intro) face.skipIntro();
        wasIntro = intro;
      });

      face.resize();
      apply();
      setStageStatus('running');

      return () => {
        if (raf !== 0) cancelAnimationFrame(raf);
        io?.disconnect();
        offState();
        canvas.removeEventListener('webglcontextrestored', onRestored);
        window.removeEventListener('resize', onResize);
        window.removeEventListener('scroll', schedule);
        window.removeEventListener('pointermove', onPointer);
        face.onContextLost = undefined;
        face.dispose();
        canvas.remove();
        setStageStatus('pending');
      };
    };

    const load = (): void => {
      // The GLTF loader, sampler and model stay in this lazy chunk; the scan loads only after shouldRender3D.
      Promise.all([import('../hologram/HoloFace'), import('../hologram/headModel')])
        .then(async ([{ HoloFace }, { loadHeadGeometry }]) => {
          if (cancelled) return;
          const head = await loadHeadGeometry();
          if (cancelled) {
            head.dispose();
            return;
          }
          const quality = chooseQuality({
            width: window.innerWidth,
            dpr: window.devicePixelRatio || 1,
            cores: navigator.hardwareConcurrency,
            memoryGB: deviceMemoryGB(),
            saveData: saveDataOn(),
          });
          // Fresh canvas per boot: dispose releases the GL context, which a reused canvas could not recover.
          const canvas = document.createElement('canvas');
          canvas.className = 'holo-canvas is-paused';
          canvas.setAttribute('aria-hidden', 'true');
          host.appendChild(canvas);
          try {
            const face = new HoloFace(canvas, quality, head);
            current = face;
            teardown = boot(face, canvas);
          } catch (err) {
            canvas.remove();
            head.dispose();
            throw err;
          }
        })
        .catch(() => {
          if (!cancelled) setStageStatus('fallback');
        });
    };

    const cancelIdle = whenIdle(load);
    const onReduce = (): void => {
      if (!current) return;
      current.setGentle(reduced.matches);
      refresh?.();
    };
    reduced.addEventListener('change', onReduce);

    return () => {
      cancelled = true;
      cancelIdle();
      reduced.removeEventListener('change', onReduce);
      teardown?.();
    };
  }, []);

  return <div ref={hostRef} aria-hidden="true" />;
}
