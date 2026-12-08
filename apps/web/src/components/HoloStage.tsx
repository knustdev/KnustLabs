import { useEffect, useRef } from 'react';
import { shouldRender3D } from '../hologram/capabilities';
import { heroLayoutFor, type HeroLayout } from '../hologram/layout';
import { chooseQuality } from '../hologram/quality';
import type { HoloFace as HoloFaceInstance } from '../hologram/HoloFace';
import { deviceMemoryGB, saveDataOn, webglAvailable } from '../lib/env';
import { getFaceState, isIntroActive, setStageStatus, subscribeFaceState } from '../lib/faceStateStore';

// Half the visible height at z=0 for fov 35 and camera z 4.2, doubled: world units per viewport height.
const WORLD_VIEW_HEIGHT = 2 * 4.2 * Math.tan((35 / 2) * (Math.PI / 180));
const FACE_HEIGHT = 2.2;
const AMBIENT_FACE_VH = 0.8;
const AMBIENT_OFFSET_VW = 0.3;
const INTRO_MS = 1600;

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

    const boot = (face: HoloFaceInstance, canvas: HTMLCanvasElement): (() => void) => {
      const desktopPointer = window.matchMedia('(pointer: fine)').matches;
      let inHero = true;
      let raf = 0;
      let appliedMode: HeroLayout['mode'] | undefined;
      let wasIntro = isIntroActive();

      const apply = (): void => {
        raf = 0;
        const vw = window.innerWidth;
        const vh = window.innerHeight;
        const layout = heroLayoutFor({ viewportWidth: vw, tier: face.tier, inHero });
        const wpp = WORLD_VIEW_HEIGHT / vh;
        if (layout.mode !== appliedMode) {
          appliedMode = layout.mode;
          canvas.classList.toggle('is-paused', layout.mode === 'paused');
          if (layout.mode === 'paused') face.stop();
          else {
            face.setFpsCap(layout.fps);
            face.start();
          }
        }
        if (layout.mode === 'paused') return;
        if (layout.mode === 'hero') {
          const rect = document.getElementById('hero-visual')?.getBoundingClientRect();
          if (!rect) return;
          const fit = (Math.min(rect.height, rect.width * 1.4) * 0.95 * wpp) / FACE_HEIGHT;
          face.setLayout({
            scale: Math.max(0.25, fit) * layout.scale,
            offsetX: (rect.left + rect.width / 2 - vw / 2) * wpp,
            offsetY: -(rect.top + rect.height / 2 - vh / 2) * wpp,
            opacity: layout.opacity,
          });
        } else {
          face.setLayout({
            scale: ((AMBIENT_FACE_VH * vh * wpp) / FACE_HEIGHT) * layout.scale,
            offsetX: AMBIENT_OFFSET_VW * vw * wpp,
            offsetY: 0,
            opacity: layout.opacity,
          });
        }
      };
      const schedule = (): void => {
        if (raf === 0) raf = requestAnimationFrame(apply);
      };

      const hero = document.getElementById('hero-visual');
      const io = new IntersectionObserver((entries) => {
        const e = entries[entries.length - 1];
        if (e) inHero = e.isIntersecting;
        schedule();
      });
      if (hero) io.observe(hero);

      const onResize = (): void => {
        face.resize();
        schedule();
      };
      const onPointer = (ev: PointerEvent): void => {
        if (window.innerWidth < 1024) {
          face.setPointer(0, 0);
          face.setHover(false);
          return;
        }
        face.setPointer((ev.clientX / window.innerWidth) * 2 - 1, (ev.clientY / window.innerHeight) * 2 - 1);
        const r = hero?.getBoundingClientRect();
        face.setHover(
          Boolean(r && inHero && ev.clientX >= r.left && ev.clientX <= r.right && ev.clientY >= r.top && ev.clientY <= r.bottom),
        );
      };
      const onRestored = (): void => setStageStatus('running');

      face.onContextLost = () => setStageStatus('fallback');
      canvas.addEventListener('webglcontextrestored', onRestored);
      window.addEventListener('resize', onResize, { passive: true });
      window.addEventListener('scroll', schedule, { passive: true });
      if (desktopPointer) window.addEventListener('pointermove', onPointer, { passive: true });

      face.setState(getFaceState());
      if (isIntroActive()) face.playIntro(INTRO_MS);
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
        io.disconnect();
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
      import('../hologram/HoloFace')
        .then(({ HoloFace }) => {
          if (cancelled) return;
          if (reduced.matches) {
            setStageStatus('fallback');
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
          canvas.className = 'holo-canvas';
          canvas.setAttribute('aria-hidden', 'true');
          host.appendChild(canvas);
          try {
            teardown = boot(new HoloFace(canvas, quality), canvas);
          } catch (err) {
            canvas.remove();
            throw err;
          }
        })
        .catch(() => {
          if (!cancelled) setStageStatus('fallback');
        });
    };

    const cancelIdle = whenIdle(load);
    const onReduce = (): void => {
      if (!reduced.matches) return;
      cancelIdle();
      teardown?.();
      teardown = undefined;
      setStageStatus('fallback');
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
