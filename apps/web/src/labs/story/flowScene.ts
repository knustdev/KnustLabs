import {
  AdditiveBlending,
  BufferAttribute,
  BufferGeometry,
  Camera,
  CanvasTexture,
  Color,
  DirectionalLight,
  HemisphereLight,
  Mesh,
  PerspectiveCamera,
  PlaneGeometry,
  Points,
  Scene,
  ShaderMaterial,
  SRGBColorSpace,
  Vector2,
  Vector3,
  WebGLRenderer,
} from 'three';
import { createFpsGovernor, lowerTier, qualityForTier, type Quality } from '../../hologram/quality';
import { drawAgentScreen, SCREEN_FONT, screenSize, type ScreenPalette } from './agentScreen';
import { agentsState } from './agentsState';
import { buildSeeds, chapterState } from './flowMath';
import { haloFragment, haloVertex, particleFragment, particleVertex } from './flowShaders';
import { createNotebook } from './notebookModel';
import { fitDistance, LID_MAX, notebookPose, pointerTilt, type Vec3 } from './notebookMath';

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
const SCREEN_SECONDS = 0.1;
/** Screen time and story progress of the still frame shown while motion is paused. */
const STILL_SECONDS = 5;
const STILL_PROGRESS = 1;
const FOV = 30;
/** Below this on-screen width the notebook shows the compact screen (two agents, larger text). */
const COMPACT_BELOW_PX = 560;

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
    uScreenPos: { value: new Vector2() },
    uOpen: { value: 0 },
    uPulse: { value: 0 },
    uWide: { value: 0 },
    uWine: { value: new Color() },
    uCoral: { value: new Color() },
  };
}

/**
 * Appends one canvas to `host` and draws the flow (halo quad, particle cloud) with the notebook in front of it, in one
 * renderer. Runs while the host is in view, the document is visible and it is not paused. The pose is mirrored on
 * `host.dataset` (lid angle in degrees, projected bounds, screen content) so it can be checked from outside.
 */
export function createFlowScene(host: HTMLElement, { quality, progress, onFail }: FlowSceneOptions): FlowScene {
  const canvas = document.createElement('canvas');
  canvas.setAttribute('class', 'lb-flow-canvas');
  host.appendChild(canvas);

  let renderer: WebGLRenderer;
  try {
    renderer = new WebGLRenderer({ canvas, alpha: true, antialias: true, powerPreference: 'low-power' });
  } catch (err) {
    canvas.remove();
    throw err;
  }
  try {
    return assemble(host, canvas, renderer, { quality, progress, onFail });
  } catch (err) {
    renderer.dispose();
    renderer.forceContextLoss();
    canvas.remove();
    throw err;
  }
}

function assemble(
  host: HTMLElement,
  canvas: HTMLCanvasElement,
  renderer: WebGLRenderer,
  { quality, progress, onFail }: FlowSceneOptions,
): FlowScene {
  renderer.setClearColor(0x000000, 0);
  renderer.autoClear = false;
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
  const token = (name: string) => styles.getPropertyValue(`--lb-${name}`).trim();
  const palette: ScreenPalette = {
    bg: token('bg'),
    surface: token('surface'),
    raised: token('raised'),
    wine: token('wine-500'),
    coral: token('coral'),
    ink: token('ink'),
    muted: token('muted'),
  };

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

  const sheet = document.createElement('canvas');
  const ctx = sheet.getContext('2d')!;
  const texture = new CanvasTexture(sheet);
  texture.colorSpace = SRGBColorSpace;
  texture.anisotropy = 8;
  const notebook = createNotebook(texture, palette);
  const stage = new Scene();
  const key = new DirectionalLight(0xffffff, 2.2);
  key.position.set(-3, 5, 4);
  stage.add(new HemisphereLight(palette.ink, palette.wine, 1.1), key, notebook.group);
  const lens = new PerspectiveCamera(FOV, 1, 0.1, 100);
  const tanHalf = Math.tan((FOV * Math.PI) / 360);
  let compact = false;
  /** Region of the canvas, in NDC, where the notebook is framed. */
  let region = { cx: 0, cy: 0, halfW: 0.9, halfH: 0.9 };

  let screenTime = 0;
  let painted = -Infinity;
  const paint = (): void => {
    painted = screenTime;
    const state = agentsState(screenTime, compact ? 2 : 4);
    drawAgentScreen(ctx, state, { compact, palette });
    texture.needsUpdate = true;
    uniforms.uPulse.value = state.pulse;
    host.dataset.screen = state.agents.map((a) => `${a.task}:${a.step}`).join('|');
  };

  let q = quality;
  const applyQuality = (): void => {
    // At least 1.5, so the text on the screen stays crisp.
    const dpr = Math.max(1.5, Math.min(window.devicePixelRatio || 1, q.dprCap));
    renderer.setPixelRatio(dpr);
    uniforms.uPixelRatio.value = dpr;
    uniforms.uExposure.value = q.exposure;
    cloud.setDrawRange(0, q.particles);
  };

  let shown = progress.current;
  let elapsed = 0;
  let forceTarget = 0;
  const pointerTarget = new Vector2();
  const tilt = new Vector2();

  /** Places lid, camera and screen centre for the current progress. */
  const place = (): void => {
    const pose = notebookPose(shown, elapsed / REVEAL_SECONDS);
    notebook.setLid(pose.lid);
    notebook.group.rotation.set(0, 0, 0);
    notebook.group.updateMatrixWorld(true);
    const corners = notebook.corners();
    const glass = notebook.screenCorners();
    const centre = (points: Vec3[]): Vec3 =>
      [0, 1, 2].map((i) => {
        const values = points.map((p) => p[i]!);
        return (Math.min(...values) + Math.max(...values)) / 2;
      }) as Vec3;

    const back = new Vector3(
      Math.sin(pose.yaw) * Math.cos(pose.elevation),
      Math.sin(pose.elevation),
      Math.cos(pose.yaw) * Math.cos(pose.elevation),
    );
    const right = new Vector3(0, 1, 0).cross(back).normalize();
    const up = back.clone().cross(right);
    const basis = { right: right.toArray(), up: up.toArray(), back: back.toArray() };
    const all = centre(corners);
    const face = centre(glass);
    const target = new Vector3(...all).lerp(new Vector3(...face), pose.zoom * 0.5);
    // The approach uses up the margin of the region, never more than the canvas: the whole notebook stays in frame.
    const margin = 0.86 + 0.3 * pose.zoom;
    const distance = fitDistance(
      corners,
      target.toArray(),
      basis,
      tanHalf,
      lens.aspect,
      Math.min(region.halfW * margin, 0.99 - Math.abs(region.cx)),
      Math.min(region.halfH * margin, 0.99 - Math.abs(region.cy)),
    );
    lens.position.copy(back).multiplyScalar(distance).add(target);
    lens.lookAt(target);
    lens.updateMatrixWorld();
    lens.updateProjectionMatrix();
    // Moves the picture to the centre of the region without turning the camera.
    lens.projectionMatrix.elements[8] = -region.cx;
    lens.projectionMatrix.elements[9] = -region.cy;

    notebook.group.rotation.set(tilt.y, tilt.x, 0);
    notebook.group.updateMatrixWorld(true);
    const projected = new Vector3(...face).applyMatrix4(notebook.group.matrixWorld).project(lens);
    uniforms.uScreenPos.value.set(projected.x, projected.y);
    uniforms.uOpen.value = pose.lid / LID_MAX;

    const points = notebook.corners().map((c) => new Vector3(...c).project(lens));
    const xs = points.map((p) => p.x);
    const ys = points.map((p) => p.y);
    host.dataset.lid = String(Math.round((pose.lid * 180) / Math.PI));
    host.dataset.frame = [Math.min(...xs), Math.min(...ys), Math.max(...xs), Math.max(...ys)].map((v) => v.toFixed(2)).join(',');
  };

  const resize = (): void => {
    const w = Math.max(1, host.clientWidth);
    const h = Math.max(1, host.clientHeight);
    renderer.setSize(w, h, false);
    uniforms.uAspect.value = w / h;
    lens.aspect = w / h;

    // Same test as the CSS: portrait puts the stage above the copy, landscape beside it.
    const wide = window.innerWidth > window.innerHeight;
    uniforms.uWide.value = wide ? 1 : 0;
    let [left, right, bottom, top] = [-0.95, 0.95, -0.9, 0.9];
    if (wide) {
      const copy = host.closest('.lb-story')?.querySelector('.lb-hero-copy');
      const edge = copy ? (copy.getBoundingClientRect().right - host.getBoundingClientRect().left + 24) / w : 0.48;
      left = Math.min(0.6, Math.max(0.4, edge)) * 2 - 1;
      // Clear of the sticky header above and the pause control below.
      [right, bottom, top] = [0.97, -0.65, 1 - 180 / h];
    }
    region = { cx: (left + right) / 2, cy: (bottom + top) / 2, halfW: (right - left) / 2, halfH: (top - bottom) / 2 };

    // The open notebook is about 1.3 wide by 1 high, so a low stage limits it by height.
    const next = Math.min(region.halfW * w, region.halfH * h * 1.3) < COMPACT_BELOW_PX;
    const size = screenSize(next);
    if (next !== compact || sheet.width !== size.width) {
      compact = next;
      sheet.width = size.width;
      sheet.height = size.height;
      // The texture storage has a fixed size: release it so the new one is allocated.
      texture.dispose();
    }
    paint();
    place();
  };

  const step = (dt: number): void => {
    elapsed += dt;
    screenTime += dt;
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
    const slow = 1 - Math.exp(-dt * 4);
    const lean = forceTarget / Math.max(1, uniforms.uAspect.value);
    tilt.x += (pointerTilt(pointerTarget.x * lean) - tilt.x) * slow;
    tilt.y += (pointerTilt(-pointerTarget.y * forceTarget) * 0.5 - tilt.y) * slow;
    if (screenTime - painted >= SCREEN_SECONDS) paint();
    place();
  };
  const draw = (): void => {
    renderer.clear();
    renderer.render(scene, camera);
    renderer.clearDepth();
    renderer.render(stage, lens);
  };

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
  // Canvas text does not trigger the web font by itself: redraw once it is here.
  document.fonts?.load(`600 32px ${SCREEN_FONT}`).then(() => {
    if (disposed) return;
    paint();
    draw();
  }, () => undefined);

  return {
    setPaused(next) {
      paused = next;
      sync();
      // A still frame must show an open notebook at work: paused from the start, the entrance has not run yet.
      if (next && elapsed < REVEAL_SECONDS) {
        step(REVEAL_SECONDS - elapsed);
        shown = Math.max(progress.current, STILL_PROGRESS);
        screenTime = STILL_SECONDS;
        step(0);
        paint();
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
      notebook.dispose();
      renderer.dispose();
      renderer.forceContextLoss();
      canvas.remove();
    },
  };
}
