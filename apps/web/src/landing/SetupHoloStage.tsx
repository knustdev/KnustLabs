import { useEffect } from 'react';
import type { HoloFace as HoloFaceInstance } from '../hologram/HoloFace';
import { heroLayoutFor } from '../hologram/layout';
import { chooseQuality } from '../hologram/quality';
import { deviceMemoryGB, saveDataOn, webglAvailable } from '../lib/env';
import { getFaceState, setStageStatus, subscribeFaceState } from '../lib/faceStateStore';
import { isMotionPaused, subscribeMotion } from '../lib/motion';
import './setup.css';

// Half the visible height at z=0 for fov 35 and camera z 4.2, doubled: world units per viewport height.
const WORLD_VIEW_HEIGHT = 2 * 4.2 * Math.tan((35 / 2) * (Math.PI / 180));
const FACE_HEIGHT = 1.8;
const INTRO_MS = 1050;

type Driven = Pick<HoloFaceInstance, 'start' | 'stop' | 'renderStill' | 'resetPointer' | 'setHover'>;

/** Loop only while on screen and not paused; a paused face keeps one finished frame instead of going blank. */
export function driveFace(face: Driven, { paused, visible }: { paused: boolean; visible: boolean }): void {
  if (visible && !paused) {
    face.start();
    return;
  }
  face.stop();
  if (!visible) return;
  face.resetPointer();
  face.setHover(false);
  face.renderStill();
}

/** Head centered in its own canvas, leaving room for the orbits around it. */
export function fitFace(width: number, height: number) {
  const fit = height > 0 ? (Math.min(height, width * 1.4) * 0.88 * (WORLD_VIEW_HEIGHT / height)) / FACE_HEIGHT : 0;
  return { scale: Math.max(0.25, fit), offsetX: 0, offsetY: 0, opacity: 1 };
}

function whenIdle(cb: () => void): () => void {
  if ('requestIdleCallback' in window) {
    const id = window.requestIdleCallback(cb, { timeout: 400 });
    return () => window.cancelIdleCallback(id);
  }
  const id = globalThis.setTimeout(cb, 200);
  return () => globalThis.clearTimeout(id);
}

function boot(face: HoloFaceInstance, canvas: HTMLCanvasElement, host: HTMLElement): () => void {
  let visible = true;
  const drive = (): void => driveFace(face, { paused: isMotionPaused(), visible });
  const layout = (): void => {
    face.resize();
    face.setLayout(fitFace(canvas.clientWidth, canvas.clientHeight));
    // Resizing clears the drawing buffer, so a paused face has to be drawn again.
    if (isMotionPaused()) drive();
  };

  const io =
    'IntersectionObserver' in window
      ? new IntersectionObserver((entries) => {
          visible = entries[entries.length - 1]!.isIntersecting;
          drive();
        })
      : undefined;
  io?.observe(host);
  const ro = 'ResizeObserver' in window ? new ResizeObserver(layout) : undefined;
  ro?.observe(host);

  const onPointer = (ev: PointerEvent): void => {
    if (!visible || isMotionPaused()) return;
    face.setPointer((ev.clientX / window.innerWidth) * 2 - 1, (ev.clientY / window.innerHeight) * 2 - 1);
    const r = host.getBoundingClientRect();
    face.setHover(ev.clientX >= r.left && ev.clientX <= r.right && ev.clientY >= r.top && ev.clientY <= r.bottom);
  };
  if (window.matchMedia('(pointer: fine)').matches) window.addEventListener('pointermove', onPointer, { passive: true });

  const onLost = (): void => {
    canvas.classList.add('is-lost');
    setStageStatus('fallback');
  };
  const onRestored = (): void => {
    canvas.classList.remove('is-lost');
    setStageStatus('running');
    drive();
  };
  face.onContextLost = onLost;
  canvas.addEventListener('webglcontextrestored', onRestored);

  const offMotion = subscribeMotion(drive);
  const offState = subscribeFaceState(() => face.setState(getFaceState()));

  face.setFpsCap(heroLayoutFor({ tier: face.tier, inHero: true }).fps);
  face.setState(getFaceState());
  if (!isMotionPaused()) face.playIntro(INTRO_MS);
  layout();
  if (!isMotionPaused()) drive();
  setStageStatus('running');

  return () => {
    offMotion();
    offState();
    io?.disconnect();
    ro?.disconnect();
    window.removeEventListener('pointermove', onPointer);
    canvas.removeEventListener('webglcontextrestored', onRestored);
    face.onContextLost = undefined;
    face.dispose();
    canvas.remove();
    setStageStatus('pending');
  };
}

/** The 3D head of /setup, drawn inside #hero-visual (the demo visor). HoloFallback covers no-WebGL and load errors. */
export function SetupHoloStage() {
  useEffect(() => {
    if (!webglAvailable()) {
      setStageStatus('fallback');
      return;
    }
    let cancelled = false;
    let teardown: (() => void) | undefined;

    const load = (): void => {
      // The GLTF loader, sampler and model stay in this lazy chunk.
      Promise.all([import('../hologram/HoloFace'), import('../hologram/headModel')])
        .then(async ([{ HoloFace }, { loadHeadGeometry }]) => {
          if (cancelled) return;
          const head = await loadHeadGeometry();
          const host = document.getElementById('hero-visual');
          if (cancelled || !host) {
            head.dispose();
            if (!cancelled) setStageStatus('fallback');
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
          canvas.className = 'sh-canvas';
          canvas.setAttribute('aria-hidden', 'true');
          host.appendChild(canvas);
          let face: HoloFaceInstance | undefined;
          try {
            face = new HoloFace(canvas, quality, head);
            teardown = boot(face, canvas, host);
          } catch (err) {
            face?.dispose();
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
    return () => {
      cancelled = true;
      cancelIdle();
      teardown?.();
    };
  }, []);

  return null;
}
