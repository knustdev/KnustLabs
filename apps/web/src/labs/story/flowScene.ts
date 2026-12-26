import {
  AdditiveBlending,
  BufferAttribute,
  BufferGeometry,
  Camera,
  Color,
  Mesh,
  PlaneGeometry,
  Points,
  Scene,
  ShaderMaterial,
  Vector2,
  WebGLRenderer,
} from 'three';
import { createFpsGovernor, lowerTier, qualityForTier, type Quality } from '../../hologram/quality';
import { buildSeeds, chapterState } from './flowMath';
import { haloFragment, haloVertex, particleFragment, particleVertex } from './flowShaders';

export interface FlowScene {
  setPaused(paused: boolean): void;
  setPointer(clientX: number, clientY: number): void;
  releasePointer(): void;
  dispose(): void;
}

export interface FlowSceneOptions {
  quality: Quality;
  /** Story progress in [0, 3], read every frame. */
  progress: { readonly current: number };
  /** Context lost or shader failure: the owner disposes and shows the poster again. */
  onFail: () => void;
}

const CYCLES_PER_SECOND = 0.085;
const REVEAL_SECONDS = 1.6;

export function createFlowUniforms() {
  return {
    uTime: { value: 0 },
    uProgress: { value: 0 },
    uChaos: { value: 0.5 },
    uCore: { value: 0.7 },
    uOrder: { value: 0.6 },
    uPointer: { value: new Vector2() },
    uPointerForce: { value: 0 },
    uReveal: { value: 0 },
    uAspect: { value: 1 },
    uPixelRatio: { value: 1 },
    uExposure: { value: 1 },
    uWine: { value: new Color() },
    uCoral: { value: new Color() },
  };
}

/**
 * Appends one canvas to `host` and draws the flow in two calls (halo quad, particle cloud). Positions are computed
 * in the vertex shader only. Runs while the host is in view, the document is visible and it is not paused.
 */
export function createFlowScene(host: HTMLElement, { quality, progress, onFail }: FlowSceneOptions): FlowScene {
  const canvas = document.createElement('canvas');
  canvas.setAttribute('class', 'lb-flow-canvas');
  host.appendChild(canvas);

  let renderer: WebGLRenderer;
  try {
    renderer = new WebGLRenderer({ canvas, alpha: true, antialias: false, powerPreference: 'low-power' });
  } catch (err) {
    canvas.remove();
    throw err;
  }
  renderer.setClearColor(0x000000, 0);
  let failed = false;
  const fail = (): void => {
    if (failed) return;
    failed = true;
    // Deferred: never dispose from inside a render call.
    queueMicrotask(onFail);
  };
  renderer.debug.onShaderError = fail;

  const uniforms = createFlowUniforms();
  const styles = getComputedStyle(host);
  uniforms.uWine.value.setStyle(styles.getPropertyValue('--lb-wine-500').trim());
  uniforms.uCoral.value.setStyle(styles.getPropertyValue('--lb-coral').trim());

  const cloud = new BufferGeometry();
  // three takes the vertex count from `position`; the shader ignores its values.
  cloud.setAttribute('position', new BufferAttribute(new Float32Array(quality.particles * 3), 3));
  cloud.setAttribute('aSeed', new BufferAttribute(buildSeeds(quality.particles, 20261225), 4));
  const quad = new PlaneGeometry(2, 2);
  const material = (vertexShader: string, fragmentShader: string) =>
    new ShaderMaterial({
      vertexShader,
      fragmentShader,
      uniforms,
      transparent: true,
      blending: AdditiveBlending,
      depthTest: false,
      depthWrite: false,
    });
  const haloMat = material(haloVertex, haloFragment);
  const cloudMat = material(particleVertex, particleFragment);
  const scene = new Scene();
  const halo = new Mesh(quad, haloMat);
  const points = new Points(cloud, cloudMat);
  halo.frustumCulled = false;
  points.frustumCulled = false;
  points.renderOrder = 1;
  scene.add(halo, points);
  const camera = new Camera();

  let q = quality;
  const applyQuality = (): void => {
    const dpr = Math.min(window.devicePixelRatio || 1, q.dprCap);
    renderer.setPixelRatio(dpr);
    uniforms.uPixelRatio.value = dpr;
    uniforms.uExposure.value = q.exposure;
    cloud.setDrawRange(0, q.particles);
  };
  const resize = (): void => {
    const w = Math.max(1, host.clientWidth);
    const h = Math.max(1, host.clientHeight);
    renderer.setSize(w, h, false);
    uniforms.uAspect.value = w / h;
  };

  let shown = progress.current;
  let elapsed = 0;
  let forceTarget = 0;
  const pointerTarget = new Vector2();

  const step = (dt: number): void => {
    elapsed += dt;
    const ease = 1 - Math.exp(-dt * 5);
    shown += (progress.current - shown) * ease;
    const state = chapterState(shown);
    uniforms.uProgress.value = shown;
    uniforms.uChaos.value = state.chaos;
    uniforms.uCore.value = state.core;
    uniforms.uOrder.value = state.order;
    uniforms.uTime.value += dt * CYCLES_PER_SECOND * (0.8 + 0.4 * state.order);
    const r = Math.min(1, elapsed / REVEAL_SECONDS);
    uniforms.uReveal.value = 1 - (1 - r) ** 3;
    uniforms.uPointer.value.lerp(pointerTarget, 1 - Math.exp(-dt * 10));
    uniforms.uPointerForce.value += (forceTarget - uniforms.uPointerForce.value) * (1 - Math.exp(-dt * 4));
  };
  const draw = (): void => renderer.render(scene, camera);

  let raf = 0;
  let last = 0;
  let lastDraw = 0;
  let inView = true;
  let paused = false;
  let disposed = false;
  let governor = createFpsGovernor({ targetFps: q.fps, windowFrames: 90, cooldownMs: 4000 });

  const frame = (now: number): void => {
    raf = requestAnimationFrame(frame);
    const delta = now - last;
    last = now;
    if (q.tier !== 'low' && governor.push(delta, now) === 'down') {
      q = qualityForTier(lowerTier(q.tier));
      governor = createFpsGovernor({ targetFps: q.fps, windowFrames: 90, cooldownMs: 4000 });
      applyQuality();
      resize();
    }
    // 4 ms of slack so vsync jitter does not halve the target rate.
    if (now - lastDraw < 1000 / q.fps - 4) return;
    step(Math.min(0.1, Math.max(0, now - lastDraw) / 1000));
    lastDraw = now;
    draw();
  };
  const sync = (): void => {
    const run = inView && !paused && !document.hidden && !disposed;
    if (run && raf === 0) {
      last = lastDraw = performance.now();
      raf = requestAnimationFrame(frame);
    } else if (!run && raf !== 0) {
      cancelAnimationFrame(raf);
      raf = 0;
    }
  };

  const onLost = (ev: Event): void => {
    ev.preventDefault();
    fail();
  };
  canvas.addEventListener('webglcontextlost', onLost);
  document.addEventListener('visibilitychange', sync);
  const ro =
    'ResizeObserver' in window
      ? new ResizeObserver(() => {
          resize();
          draw();
        })
      : undefined;
  ro?.observe(host);
  const io =
    'IntersectionObserver' in window
      ? new IntersectionObserver((entries) => {
          inView = entries[entries.length - 1]?.isIntersecting ?? true;
          sync();
        })
      : undefined;
  io?.observe(host);

  applyQuality();
  resize();
  step(0);
  draw();
  sync();

  return {
    setPaused(next) {
      paused = next;
      sync();
      // A still frame must be visible: paused from the start, the reveal has not run yet.
      if (next && elapsed < REVEAL_SECONDS) {
        step(REVEAL_SECONDS - elapsed);
        draw();
      }
    },
    setPointer(clientX, clientY) {
      const box = host.getBoundingClientRect();
      if (!box.width || !box.height) return;
      const x = (((clientX - box.left) / box.width) * 2 - 1) * (box.width / box.height);
      pointerTarget.set(x, 1 - ((clientY - box.top) / box.height) * 2);
      // Start at the cursor instead of sweeping in from the last position.
      if (forceTarget === 0) uniforms.uPointer.value.copy(pointerTarget);
      forceTarget = 1;
    },
    releasePointer() {
      forceTarget = 0;
    },
    dispose() {
      if (disposed) return;
      disposed = true;
      if (raf !== 0) cancelAnimationFrame(raf);
      raf = 0;
      io?.disconnect();
      ro?.disconnect();
      document.removeEventListener('visibilitychange', sync);
      canvas.removeEventListener('webglcontextlost', onLost);
      cloud.dispose();
      quad.dispose();
      haloMat.dispose();
      cloudMat.dispose();
      renderer.dispose();
      renderer.forceContextLoss();
      canvas.remove();
    },
  };
}
