import {
  ACESFilmicToneMapping,
  Box3,
  CanvasTexture,
  DirectionalLight,
  Group,
  Mesh,
  MeshBasicMaterial,
  type Material,
  PerspectiveCamera,
  PlaneGeometry,
  PMREMGenerator,
  Scene,
  SRGBColorSpace,
  Vector3,
  WebGLRenderer,
} from 'three';
import { RoomEnvironment } from 'three/addons/environments/RoomEnvironment.js';
import { GLTFLoader } from 'three/addons/loaders/GLTFLoader.js';
import { fitDistance, INTRO_END, LID_OPEN, lidAngle, notebookPixelRatio, screenAt, screenGlow, SOLVE_SECONDS, tooSlow } from './notebookMotion';
import { drawStoryScreen, SCREEN_FONT, SCREEN_SIZE, storyScreenState, type ScreenPalette } from './storyScreen';

export interface NotebookScene {
  setPaused(paused: boolean): void;
  /** The active slide of the home carousel: its screen plays from chaos to solved and the notebook turns with it. */
  setSlide(slide: number): void;
  dispose(): void;
}

export interface NotebookSceneOptions {
  /** Context lost or shader failure: the owner disposes and shows the still image. */
  onFail: () => void;
  signal: AbortSignal;
}

/** Lets input and painting through between the heavy synchronous steps of the setup. */
const breathe = () => new Promise<void>((resolve) => setTimeout(resolve));

const MODEL_URL = '/models/notebook.glb';
const FOV = 24;
/** Camera height above the notebook, in radians. */
const ELEVATION = 0.3;
/** Turn of the notebook at rest (opening, then each slide), towards the copy; smaller when it sits under the copy. */
const POSES = { wide: [-0.38, -0.2, -0.3, -0.2, -0.12], narrow: [-0.22, -0.12, -0.18, -0.12, -0.08] };
/** Frame interval while only the screen is changing, a little under 1/30 s so 60 Hz draws every other frame. */
const SCREEN_SECONDS = 0.031;
/** On a slow device the solved slide is drawn once, after the carousel has finished moving. */
const SETTLE_MS = 450;

/** Soft dark pool under the base: reads as contact with a surface on the light (white) home page. */
function contactShadow(): CanvasTexture {
  const canvas = document.createElement('canvas');
  canvas.width = canvas.height = 256;
  const ctx = canvas.getContext('2d')!;
  const g = ctx.createRadialGradient(128, 128, 0, 128, 128, 128);
  for (const [at, color] of [[0, 'rgba(0,0,0,0.34)'], [0.55, 'rgba(0,0,0,0.16)'], [1, 'rgba(0,0,0,0)']] as const) g.addColorStop(at, color);
  ctx.fillStyle = g;
  ctx.fillRect(0, 0, 256, 256);
  return new CanvasTexture(canvas);
}

/**
 * Appends one canvas to `host` and draws the notebook: it opens by time, then its screen follows the slides. Frames
 * stop while the host is off screen, the tab is hidden, motion is paused or a slide is solved. The state is mirrored
 * on `host.dataset` (lid angle, frames drawn, scene and its progress) so it can be checked from outside. Resolves to undefined when aborted, and
 * rejects if the context is lost during the setup; both free the renderer without waiting for a pending compile.
 */
export async function createNotebookScene(host: HTMLElement, { onFail, signal }: NotebookSceneOptions): Promise<NotebookScene | undefined> {
  const canvas = document.createElement('canvas');
  const renderer = new WebGLRenderer({ canvas, alpha: true, antialias: true, powerPreference: 'low-power' });
  const cleanups: (() => void)[] = [];
  let disposed = false;
  const dispose = (): void => {
    if (disposed) return;
    disposed = true;
    cleanups.reverse().forEach((off) => off());
    renderer.dispose();
    renderer.forceContextLoss();
    canvas.remove();
  };
  const settled = new AbortController();
  // compileAsync never settles on a lost or stuck context, so the setup races against both ways out.
  const interrupted = new Promise<never>((_, reject) => {
    const options = { signal: settled.signal };
    signal.addEventListener('abort', () => reject(signal.reason), options);
    canvas.addEventListener('webglcontextlost', () => reject(new Error('WebGL context lost')), options);
  });
  try {
    signal.throwIfAborted();
    const scene = await Promise.race([assemble(host, canvas, renderer, cleanups, { onFail, signal }), interrupted]);
    signal.throwIfAborted();
    return { setPaused: scene.setPaused, setSlide: scene.setSlide, dispose };
  } catch (err) {
    dispose();
    if (signal.aborted) return undefined;
    throw err;
  } finally {
    settled.abort();
  }
}

async function assemble(
  host: HTMLElement,
  canvas: HTMLCanvasElement,
  renderer: WebGLRenderer,
  cleanups: (() => void)[],
  { onFail, signal }: NotebookSceneOptions,
): Promise<Omit<NotebookScene, 'dispose'>> {
  let failed = false;
  const fail = (): void => {
    if (failed) return;
    failed = true;
    // Deferred: never dispose from inside a render call.
    queueMicrotask(onFail);
  };
  renderer.debug.onShaderError = fail;
  renderer.toneMapping = ACESFilmicToneMapping;
  renderer.outputColorSpace = SRGBColorSpace;
  renderer.setClearColor(0x000000, 0);
  canvas.addEventListener('webglcontextlost', fail);
  // Removed before forceContextLoss runs, so disposing is not reported as a failure.
  cleanups.push(() => canvas.removeEventListener('webglcontextlost', fail));

  const [gltf] = await Promise.all([
    new GLTFLoader().loadAsync(MODEL_URL),
    document.fonts.load(`600 24px ${SCREEN_FONT}`),
  ]);
  // Past an abort the renderer is gone: every await is followed by this, so nothing is built for it.
  signal.throwIfAborted();

  const stage = new Scene();
  // Disposed with the scene: every geometry, material and texture reachable from the stage.
  cleanups.push(() =>
    stage.traverse((o) => {
      if (!(o instanceof Mesh)) return;
      o.geometry.dispose();
      const material = o.material as Material & { map?: { dispose(): void } | null };
      material.map?.dispose();
      material.dispose();
    }),
  );
  const notebook = new Group();
  notebook.add(gltf.scene);
  stage.add(notebook);

  const lid = gltf.scene.getObjectByName('lid')!;
  let screen: Mesh | undefined;
  gltf.scene.traverse((o) => {
    if (o instanceof Mesh && (o.material as Material).name === 'screen') screen = o;
  });
  if (!lid || !screen) throw new Error('notebook.glb without lid or screen');

  const sheet = document.createElement('canvas');
  // The screen is at most a few hundred CSS pixels wide: a small sheet keeps its text large.
  sheet.width = SCREEN_SIZE.width;
  sheet.height = SCREEN_SIZE.height;
  const ctx = sheet.getContext('2d')!;
  const texture = new CanvasTexture(sheet);
  texture.colorSpace = SRGBColorSpace;
  texture.anisotropy = 8;
  (screen.material as Material).dispose();
  const screenMaterial = new MeshBasicMaterial({ map: texture, toneMapped: false });
  screen.material = screenMaterial;

  await breathe();
  signal.throwIfAborted();
  const pmrem = new PMREMGenerator(renderer);
  const room = new RoomEnvironment();
  // Half the default cube size: indistinguishable on brushed metal, a quarter of the pixels to filter.
  const environment = pmrem.fromScene(room, 0.04, 0.1, 100, { size: 128 });
  room.dispose();
  pmrem.dispose();
  cleanups.push(() => environment.dispose());
  stage.environment = environment.texture;
  const key = new DirectionalLight(0xffffff, 1.6);
  key.position.set(-1, 2, 1.5);
  const rim = new DirectionalLight(0xfff4e6, 1.2);
  rim.position.set(1.5, 0.6, -1);
  stage.add(key, rim);

  // Frame the open notebook; the shadow plane is not part of the fit.
  lid.rotation.x = (-LID_OPEN * Math.PI) / 180;
  const box = new Box3().setFromObject(gltf.scene);
  const target = box.getCenter(new Vector3());
  gltf.scene.position.set(-target.x, 0, -target.z);
  target.set(0, target.y, 0);
  const corners = [box.min.x, box.max.x].flatMap((x) =>
    [box.min.y, box.max.y].flatMap((y) =>
      [box.min.z, box.max.z].map((z) => new Vector3(x, y, z).add(gltf.scene.position)),
    ),
  );
  const size = box.getSize(new Vector3());
  const shadow = new Mesh(
    new PlaneGeometry(size.x * 1.3, size.z * 1.2),
    new MeshBasicMaterial({ map: contactShadow(), transparent: true, depthWrite: false, toneMapped: false }),
  );
  shadow.rotation.x = -Math.PI / 2;
  shadow.position.y = box.min.y - 0.001;
  notebook.add(shadow);

  const camera = new PerspectiveCamera(FOV, 4 / 3, 0.05, 20);
  const styles = getComputedStyle(host);
  const token = (name: string) => styles.getPropertyValue(`--lb-${name}`).trim();
  const palette: ScreenPalette = {
    bg: token('bg'),
    surface: token('surface'),
    raised: token('raised'),
    wine: token('wine-500'),
    coral: token('coral'),
    ink: token('ink'),
    muted: token('muted'),
    onWine: token('on-wine'),
  };

  let elapsed = 0;
  const portrait = () => window.matchMedia('(orientation: portrait)').matches;
  let narrow = portrait();
  let slide = 0;
  /** Clock time at which the active slide started to play. */
  let slideStart = INTRO_END;
  const shown = () => (paused ? { scene: slide + 1, k: 1, seconds: elapsed } : screenAt(elapsed, slide, slideStart));
  const pose = () => POSES[narrow ? 'narrow' : 'wide'][elapsed < slideStart && !paused ? 0 : slide + 1]!;
  let restYaw = POSES[narrow ? 'narrow' : 'wide'][0]!;
  /** Where the pointer or the finger is turning the notebook, and where it is now. */
  const aim = { yaw: 0, pitch: 0 };
  const tilt = { yaw: 0, pitch: 0 };
  let paused = false;
  let onScreen = !('IntersectionObserver' in window);
  let ready = false;
  let raf = 0;
  let last = 0;
  let frames = 0;
  /** Set once the device proves too slow to animate: from then on each slide is one finished frame. */
  let lite = false;
  let drawn = -Infinity;
  const intervals: number[] = [];
  let settleTimer = 0;
  let dragFrom: { x: number; yaw: number } | undefined;
  let stopped = false;

  const paint = (): void => {
    const { scene, k, seconds } = shown();
    drawStoryScreen(ctx, storyScreenState(scene, k, seconds), palette);
    texture.needsUpdate = true;
    host.dataset.scene = String(scene);
    host.dataset.k = k.toFixed(2);
  };

  const draw = (): void => {
    drawn = elapsed;
    paint();
    const angle = lidAngle(elapsed);
    lid.rotation.x = (-angle * Math.PI) / 180;
    screenMaterial.color.setScalar(screenGlow(elapsed));
    notebook.rotation.y = restYaw + tilt.yaw;
    const elevation = ELEVATION + tilt.pitch;
    const forward = new Vector3(0, Math.sin(elevation), Math.cos(elevation));
    const up = new Vector3(0, Math.cos(elevation), -Math.sin(elevation));
    // Fitted at the resting turn, so tilting never makes the camera pump.
    const axis = new Vector3(0, 1, 0);
    const points = corners.map((c) => {
      const p = c.clone().applyAxisAngle(axis, restYaw).sub(target);
      return [p.x, p.dot(up), p.dot(forward)] as const;
    });
    const distance = fitDistance(points, Math.tan((FOV * Math.PI) / 360), camera.aspect) * 1.04;
    camera.position.copy(target).addScaledVector(forward, distance);
    camera.lookAt(target);
    // A tight depth range: the screen sits a hair above its glass.
    camera.near = distance / 2;
    camera.far = distance * 2;
    camera.updateProjectionMatrix();
    renderer.render(stage, camera);
    host.dataset.lid = angle.toFixed(1);
    host.dataset.yaw = tilt.yaw.toFixed(3);
    host.dataset.frames = String(++frames);
  };

  const running = () => ready && !stopped && !paused && onScreen && !document.hidden && !failed;
  /** Something other than the screen is moving: the lid, or the notebook turning. */
  const moving = () =>
    elapsed < INTRO_END ||
    !!dragFrom ||
    Math.abs(pose() - restYaw) > 0.002 ||
    Math.abs(aim.yaw - tilt.yaw) > 0.002 ||
    Math.abs(aim.pitch - tilt.pitch) > 0.002;
  const busy = () => !lite && (elapsed < slideStart + SOLVE_SECONDS || moving());

  /** The finished picture of the current slide: lid open, screen solved, no turning left to do. */
  const settle = (): void => {
    elapsed = Math.max(elapsed, INTRO_END + SOLVE_SECONDS);
    slideStart = Math.min(slideStart, elapsed - SOLVE_SECONDS);
    aim.yaw = aim.pitch = tilt.yaw = tilt.pitch = 0;
    restYaw = pose();
    dragFrom = undefined;
    if (ready) draw();
  };

  const halt = (): void => {
    cancelAnimationFrame(raf);
    raf = 0;
  };
  /** The only place a frame is asked for: whatever was pending is cancelled first, so there is one loop at most. */
  const schedule = (): void => {
    if (lite) return;
    halt();
    raf = requestAnimationFrame(step);
  };
  const step = (now: number): void => {
    raf = 0;
    if (!running()) return;
    // Clamped, so a stalled tab does not skip the opening.
    const interval = last ? now - last : 0;
    const dt = Math.min(interval / 1000, 0.25);
    last = now;
    // The frame before this one rendered, so this interval is what a render costs here.
    if (interval && drawn === elapsed) {
      intervals.push(interval);
      if (intervals.length > 12) intervals.shift();
      if (tooSlow(intervals)) {
        lite = true;
        renderer.setPixelRatio(Math.min(window.devicePixelRatio || 1, 0.75));
        renderer.setSize(host.clientWidth, host.clientHeight, false);
        host.dataset.lite = 'true';
        return settle();
      }
    }
    elapsed += dt;
    const k = 1 - Math.exp(-dt * 6);
    tilt.yaw += (aim.yaw - tilt.yaw) * k;
    tilt.pitch += (aim.pitch - tilt.pitch) * k;
    restYaw += (pose() - restYaw) * k;
    if (moving() || elapsed - drawn >= SCREEN_SECONDS) draw();
    if (busy()) return schedule();
    // A solved slide at rest: paint it as it ends and ask for no more frames until something wakes the loop.
    draw();
    last = 0;
  };
  const update = (): void => {
    halt();
    if (!running()) return;
    last = 0;
    // A slide may have changed while the box was off screen.
    if (lite) return settle();
    schedule();
  };
  /** Restarts a loop asleep on a solved slide. */
  const wake = (): void => {
    if (!raf && running()) schedule();
  };

  const turn = (yaw: number, pitch: number): void => {
    if (paused || lite) return;
    aim.yaw = yaw;
    aim.pitch = pitch;
    wake();
  };
  const clamp = (v: number, max: number) => Math.min(max, Math.max(-max, v));
  const onPointerMove = (e: PointerEvent): void => {
    if (dragFrom) return turn(clamp(dragFrom.yaw + ((e.clientX - dragFrom.x) / host.clientWidth) * 1.6, 0.6), 0);
    if (e.pointerType !== 'mouse' || !onScreen) return;
    const r = host.getBoundingClientRect();
    turn(
      clamp((e.clientX - (r.left + r.width / 2)) / window.innerWidth, 1) * 0.3,
      clamp((r.top + r.height / 2 - e.clientY) / window.innerHeight, 1) * 0.1,
    );
  };
  const onPointerDown = (e: PointerEvent): void => {
    if (e.pointerType !== 'mouse') dragFrom = { x: e.clientX, yaw: tilt.yaw };
  };
  const release = (): void => {
    dragFrom = undefined;
    turn(0, 0);
  };
  const listen = <K extends keyof HTMLElementEventMap>(el: EventTarget, type: K, listener: (e: HTMLElementEventMap[K]) => void) => {
    el.addEventListener(type, listener as EventListener, { passive: true });
    cleanups.push(() => el.removeEventListener(type, listener as EventListener));
  };
  listen(window, 'pointermove', onPointerMove);
  listen(document.documentElement, 'pointerleave', release);
  listen(host, 'pointerdown', onPointerDown);
  listen(window, 'pointerup', (e) => e.pointerType !== 'mouse' && release());
  listen(window, 'pointercancel', release);
  document.addEventListener('visibilitychange', update);
  cleanups.push(
    () => document.removeEventListener('visibilitychange', update),
    () => {
      stopped = true;
      clearTimeout(settleTimer);
      halt();
    },
  );

  const resize = (): void => {
    const { clientWidth: width, clientHeight: height } = host;
    if (!width || !height) return;
    renderer.setPixelRatio(lite ? Math.min(window.devicePixelRatio || 1, 0.75) : notebookPixelRatio(window.devicePixelRatio, width, height));
    renderer.setSize(width, height, false);
    camera.aspect = width / height;
    camera.updateProjectionMatrix();
    narrow = portrait();
    if (paused) restYaw = pose();
    if (ready) draw();
    wake();
  };

  await breathe();
  signal.throwIfAborted();
  resize();
  paint();
  await renderer.compileAsync(stage, camera);
  await breathe();
  signal.throwIfAborted();

  host.appendChild(canvas);
  ready = true;
  draw();
  if ('ResizeObserver' in window) {
    const ro = new ResizeObserver(resize);
    ro.observe(host);
    cleanups.push(() => ro.disconnect());
  }
  if ('IntersectionObserver' in window) {
    const io = new IntersectionObserver((entries) => {
      onScreen = entries[entries.length - 1]!.isIntersecting;
      update();
    });
    io.observe(host);
    cleanups.push(() => io.disconnect());
  }

  return {
    setPaused(next: boolean): void {
      paused = next;
      // Paused shows the finished picture.
      if (paused) settle();
      update();
    },
    setSlide(next: number): void {
      if (next === slide) return;
      slide = next;
      // A slide picked during the opening cuts the pending pile short.
      slideStart = paused || lite ? elapsed - SOLVE_SECONDS : elapsed;
      clearTimeout(settleTimer);
      if (paused) settle();
      else if (lite) settleTimer = window.setTimeout(() => running() && settle(), SETTLE_MS);
      else wake();
    },
  };
}
