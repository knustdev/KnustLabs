import {
  NormalBlending,
  BufferAttribute,
  BufferGeometry,
  FrontSide,
  Group,
  Mesh,
  PerspectiveCamera,
  Points,
  Scene,
  ShaderMaterial,
  SphereGeometry,
  Vector2,
  Vector3,
  WebGLRenderer,
} from 'three';
import { MeshSurfaceSampler } from 'three/examples/jsm/math/MeshSurfaceSampler.js';
import {
  NECK_FADE,
  eyeAnchors,
  sampleCount,
} from './facePoints';
import { faceParams, lerpParams, type FaceParams, type FaceState } from './faceState';
import { POINTER_ACTIVE_S, initGaze, stepGaze, type GazeState } from './gaze';
import { dampStep } from './holoMath';
import { generateOrbitParticles } from './orbit';
import { createFpsGovernor, lowerTier, qualityForTier, type FpsGovernor, type Quality, type Tier } from './quality';
import { mulberry32 } from './rng';
import {
  depthFragmentShader,
  eyeFragmentShader,
  eyeVertexShader,
  headFragmentShader,
  headVertexShader,
  pointsFragmentShader,
  pointsVertexShader,
} from './shaders';

export interface HoloLayout {
  scale: number;
  offsetX: number;
  offsetY?: number;
  opacity: number;
}

const FACE_SEED = 1337;
const ORBIT_SEED = 7331;
const BLINK_SEED = 42;
const STATE_TRANSITION_S = 0.7;

type Uniforms = ShaderMaterial['uniforms'];

function makeShared(): Uniforms {
  return {
    uTime: { value: 0 },
    uReveal: { value: 1 },
    uYMin: { value: -1 },
    uYMax: { value: 1 },
    uIntensity: { value: 0 },
    uHue: { value: 0 },
    uHover: { value: 0 },
    uBlink: { value: 0 },
    uEyeL: { value: new Vector3() },
    uEyeR: { value: new Vector3() },
    uEyeRadius: { value: 0.1 },
    uNeckFade: { value: new Vector2(NECK_FADE[0], NECK_FADE[1]) },
    uOpacity: { value: 1 },
    uScan: { value: 0 },
    uExposure: { value: 1 },
    // Light-only site: the shaders always take the light-page branch (additive light vanishes on a pale page).
    uLight: { value: 1 },
  };
}

/** Surface particles sampled over the front of the head. */
function buildSampledGeometry(head: BufferGeometry, count: number): BufferGeometry {
  // @types/three omits setRandomGenerator; it exists at runtime and keeps the sampling deterministic.
  const sampler = new MeshSurfaceSampler(new Mesh(head)) as MeshSurfaceSampler & {
    setRandomGenerator(fn: () => number): void;
  };
  sampler.setRandomGenerator(mulberry32(FACE_SEED));
  sampler.build();
  const rand = mulberry32(FACE_SEED + 1);
  const positions = new Float32Array(count * 3);
  const normals = new Float32Array(count * 3);
  const phase = new Float32Array(count);
  const p = new Vector3();
  const n = new Vector3();
  for (let i = 0; i < count; i++) {
    // The back of the head is never visible (head turn is limited): resample those points.
    for (let tries = 0; tries < 4; tries++) {
      sampler.sample(p, n);
      if (n.z > -0.3) break;
    }
    p.addScaledVector(n, 0.004 + rand() * 0.016);
    positions.set([p.x, p.y, p.z], i * 3);
    normals.set([n.x, n.y, n.z], i * 3);
    phase[i] = rand();
  }
  const g = new BufferGeometry();
  g.setAttribute('position', new BufferAttribute(positions, 3));
  g.setAttribute('normal', new BufferAttribute(normals, 3));
  g.setAttribute('aPhase', new BufferAttribute(phase, 1));
  return g;
}

function buildOrbitGeometry(count: number): BufferGeometry {
  const { positions } = generateOrbitParticles(count, ORBIT_SEED);
  const n = positions.length / 3;
  const phase = new Float32Array(n);
  const normals = new Float32Array(n * 3);
  for (let i = 0; i < n; i++) {
    phase[i] = (i * 0.6180339887) % 1;
    normals[i * 3 + 2] = 1;
  }
  const g = new BufferGeometry();
  g.setAttribute('position', new BufferAttribute(positions, 3));
  g.setAttribute('normal', new BufferAttribute(normals, 3));
  g.setAttribute('aPhase', new BufferAttribute(phase, 1));
  return g;
}

function makePointsMaterial(shared: Uniforms, orbit: boolean): ShaderMaterial {
  return new ShaderMaterial({
    vertexShader: pointsVertexShader,
    fragmentShader: pointsFragmentShader,
    transparent: true,
    depthWrite: false,
    blending: NormalBlending,
    uniforms: { ...shared, uPixelRatio: { value: 1 }, uOrbit: { value: orbit ? 1 : 0 } },
  });
}

export class HoloFace {
  onContextLost?: () => void;

  private readonly canvas: HTMLCanvasElement;
  private readonly renderer: WebGLRenderer;
  private readonly scene = new Scene();
  private readonly camera = new PerspectiveCamera(35, 1, 0.1, 50);
  private readonly root = new Group();
  private readonly headGroup = new Group();
  private readonly shared = makeShared();
  private readonly headGeo: BufferGeometry;
  private readonly materials: ShaderMaterial[] = [];
  private readonly eyeGaze = { value: [0, 0] as [number, number] };
  private readonly pointsMat: ShaderMaterial;
  private readonly orbitMat: ShaderMaterial;
  private readonly yRange: [number, number];
  private faceGeo: BufferGeometry;
  private orbitGeo: BufferGeometry;
  private face: Points;
  private orbit: Points;

  private quality: Quality;
  private tierQuality: Quality;
  private fpsCap = Infinity;
  private readonly dprLimit: number;
  private lastRaf = 0;
  private governor: FpsGovernor;
  private raf = 0;
  private wantRunning = false;
  private lost = false;
  private disposed = false;
  private lastFrame = 0;
  private time = 0;
  private scanPhase = 0;

  private from: FaceParams;
  private to: FaceParams;
  private params: FaceParams;
  private transition = 1;

  private pointerTarget = { x: 0, y: 0 };
  private gaze: GazeState = initGaze(BLINK_SEED);
  private readonly gazeRand = mulberry32(BLINK_SEED + 1);
  private lastPointerAt = -Infinity;
  private hoverTarget = 0;
  private hover = 0;
  private layout: HoloLayout = { scale: 1, offsetX: 0, offsetY: 0, opacity: 1 };

  private assemble = 1;
  private introStart = 0;
  private introDuration = 0;

  /** `head` is the normalized scan from loadHeadGeometry; the face owns and disposes it. */
  constructor(canvas: HTMLCanvasElement, quality: Quality, head: BufferGeometry) {
    this.canvas = canvas;
    this.quality = quality;
    this.tierQuality = quality;
    this.dprLimit = quality.dprCap;
    this.headGeo = head;
    this.renderer = new WebGLRenderer({
      canvas,
      antialias: false,
      alpha: true,
      powerPreference: quality.tier === 'high' ? 'high-performance' : 'default',
    });
    this.renderer.setClearColor(0x000000, 0);
    this.camera.position.set(0, 0, 4.2);

    const box = head.boundingBox ?? (head.computeBoundingBox(), head.boundingBox);
    this.yRange = [box?.min.y ?? -1, box?.max.y ?? 1];

    // Depth pre-pass: same vertex shader as the visible pass, writes depth only, so the inside of the head never shows.
    const depthMat = new ShaderMaterial({
      vertexShader: headVertexShader,
      fragmentShader: depthFragmentShader,
      colorWrite: false,
      polygonOffset: true,
      polygonOffsetFactor: 1,
      polygonOffsetUnits: 1,
      uniforms: this.shared,
    });
    const skinMat = new ShaderMaterial({
      vertexShader: headVertexShader,
      fragmentShader: headFragmentShader,
      transparent: true,
      depthWrite: false,
      side: FrontSide,
      uniforms: this.shared,
    });
    const depthMesh = new Mesh(head, depthMat);
    const skin = new Mesh(head, skinMat);
    depthMesh.renderOrder = -2;
    skin.renderOrder = 1;
    this.headGroup.add(depthMesh, skin);
    this.materials.push(depthMat, skinMat);

    const anchors = eyeAnchors();
    if (this.shared.uEyeL) (this.shared.uEyeL.value as Vector3).set(...anchors.left);
    if (this.shared.uEyeR) (this.shared.uEyeR.value as Vector3).set(...anchors.right);
    if (this.shared.uEyeRadius) this.shared.uEyeRadius.value = anchors.radius;
    for (const center of [anchors.left, anchors.right]) {
      const material = new ShaderMaterial({
        vertexShader: eyeVertexShader,
        fragmentShader: eyeFragmentShader,
        uniforms: { ...this.shared, uGaze: this.eyeGaze, uIris: { value: anchors.irisAngle } },
      });
      const ball = new Mesh(new SphereGeometry(anchors.radius, 32, 20), material);
      ball.position.set(...center);
      this.headGroup.add(ball);
      this.materials.push(material);
    }

    this.pointsMat = makePointsMaterial(this.shared, false);
    this.orbitMat = makePointsMaterial(this.shared, true);
    this.materials.push(this.pointsMat, this.orbitMat);
    this.faceGeo = buildSampledGeometry(head, sampleCount(quality.tier));
    this.orbitGeo = buildOrbitGeometry(quality.orbit);
    this.face = new Points(this.faceGeo, this.pointsMat);
    this.orbit = new Points(this.orbitGeo, this.orbitMat);
    this.face.frustumCulled = false;
    this.orbit.frustumCulled = false;
    this.orbit.scale.setScalar(0.8);
    this.face.renderOrder = 2;
    this.orbit.renderOrder = 2;
    this.headGroup.add(this.face);
    this.root.add(this.headGroup, this.orbit);
    this.scene.add(this.root);

    this.params = faceParams('SYSTEM ONLINE');
    this.from = this.params;
    this.to = this.params;
    this.governor = this.makeGovernor();

    canvas.addEventListener('webglcontextlost', this.handleLost);
    canvas.addEventListener('webglcontextrestored', this.handleRestored);
    document.addEventListener('visibilitychange', this.handleVisibility);
    this.applyPixelRatio();
    this.resize();
  }

  private gentle = false;

  /** Reduced motion: keeps the loop but halves head motion and freezes orbit, scan and shader time (no flicker). */
  setGentle(on: boolean): void {
    this.gentle = on;
  }

  start(): void {
    if (this.disposed) return;
    this.wantRunning = true;
    this.schedule();
  }

  /** Draws one finished frame without running the loop. */
  renderStill(): void {
    if (this.disposed || this.lost) return;
    this.introDuration = 0;
    this.assemble = 1;
    try {
      this.update(0, performance.now());
      this.renderer.render(this.scene, this.camera);
    } catch {
      this.onContextLost?.();
    }
  }

  stop(): void {
    this.wantRunning = false;
    this.cancel();
  }

  setState(state: FaceState): void {
    this.from = this.params;
    this.to = faceParams(state);
    this.transition = 0;
  }

  setPointer(nx: number, ny: number): void {
    if (!Number.isFinite(nx) || !Number.isFinite(ny)) return;
    this.pointerTarget = { x: Math.min(1, Math.max(-1, nx)), y: Math.min(1, Math.max(-1, ny)) };
    this.lastPointerAt = this.time;
  }

  /** Pointer left or unknown: look straight ahead and let the idle gaze take over (does not count as activity). */
  resetPointer(): void {
    this.pointerTarget = { x: 0, y: 0 };
    this.lastPointerAt = -Infinity;
  }

  setHover(active: boolean): void {
    this.hoverTarget = active ? 1 : 0;
  }

  setLayout(layout: HoloLayout): void {
    this.layout = layout;
  }

  get tier(): Tier {
    return this.tierQuality.tier;
  }

  /** Mode fps ceiling. Keeps the current (possibly downgraded) tier and geometry. */
  setFpsCap(cap: number): void {
    if (this.disposed) return;
    this.fpsCap = cap;
    this.quality = this.effectiveQuality();
  }

  private effectiveQuality(): Quality {
    return { ...this.tierQuality, fps: Math.min(this.tierQuality.fps, this.fpsCap) };
  }

  /** Steps to a lower tier; keeps the saveData dpr limit and the mode fps ceiling. */
  private applyTier(next: Quality): void {
    if (this.disposed) return;
    const rebuild = next.particles !== this.tierQuality.particles || next.orbit !== this.tierQuality.orbit;
    const tier = next.tier;
    this.tierQuality = { ...next, dprCap: Math.min(next.dprCap, this.dprLimit) };
    this.quality = this.effectiveQuality();
    this.governor = this.makeGovernor();
    this.applyPixelRatio();
    if (rebuild) {
      this.faceGeo.dispose();
      this.orbitGeo.dispose();
      this.faceGeo = buildSampledGeometry(this.headGeo, sampleCount(tier));
      this.orbitGeo = buildOrbitGeometry(next.orbit);
      this.face.geometry = this.faceGeo;
      this.orbit.geometry = this.orbitGeo;
    }
  }

  playIntro(durationMs = 1800): void {
    this.assemble = 0;
    this.introStart = performance.now();
    this.introDuration = Math.max(1, durationMs);
  }

  skipIntro(): void {
    this.assemble = 1;
    this.introDuration = 0;
  }

  resize(): void {
    if (this.disposed) return;
    const w = Math.max(1, this.canvas.clientWidth);
    const h = Math.max(1, this.canvas.clientHeight);
    this.renderer.setSize(w, h, false);
    this.camera.aspect = w / h;
    this.camera.updateProjectionMatrix();
  }

  dispose(): void {
    if (this.disposed) return;
    this.disposed = true;
    this.stop();
    this.canvas.removeEventListener('webglcontextlost', this.handleLost);
    this.canvas.removeEventListener('webglcontextrestored', this.handleRestored);
    document.removeEventListener('visibilitychange', this.handleVisibility);
    this.faceGeo.dispose();
    this.orbitGeo.dispose();
    this.headGeo.dispose();
    for (const m of this.materials) m.dispose();
    this.root.traverse((o) => {
      const mesh = o as Mesh;
      if (mesh.isMesh && mesh.geometry !== this.headGeo) mesh.geometry.dispose();
    });
    this.renderer.dispose();
    // HoloStage creates a fresh canvas per boot, so releasing the context here is safe under StrictMode.
    this.renderer.forceContextLoss();
  }

  private makeGovernor(): FpsGovernor {
    return createFpsGovernor({ targetFps: this.quality.fps, windowFrames: 90, cooldownMs: 4000 });
  }

  private applyPixelRatio(): void {
    this.renderer.setPixelRatio(Math.min(window.devicePixelRatio || 1, this.quality.dprCap));
  }

  private readonly handleLost = (e: Event): void => {
    e.preventDefault();
    this.lost = true;
    this.cancel();
    this.onContextLost?.();
  };

  // three re-uploads buffers and programs lazily after restore; we only need to resume.
  private readonly handleRestored = (): void => {
    this.lost = false;
    this.applyPixelRatio();
    this.resize();
    this.schedule();
  };

  private readonly handleVisibility = (): void => {
    if (document.hidden) this.cancel();
    else this.schedule();
  };

  private schedule(): void {
    if (this.raf !== 0 || !this.wantRunning || this.lost || this.disposed || document.hidden) return;
    this.lastFrame = 0;
    this.lastRaf = 0;
    this.raf = requestAnimationFrame(this.frame);
  }

  private cancel(): void {
    if (this.raf !== 0) cancelAnimationFrame(this.raf);
    this.raf = 0;
  }

  private readonly frame = (now: number): void => {
    this.raf = 0;
    if (!this.wantRunning || this.lost || this.disposed) return;
    try {
      // The governor sees the raw rAF cadence, not the throttled render interval.
      const rawDt = this.lastRaf === 0 ? 0 : now - this.lastRaf;
      this.lastRaf = now;
      const down = rawDt > 0 && this.tierQuality.tier !== 'low' && this.governor.push(rawDt, now) === 'down';
      if (this.lastFrame === 0) this.lastFrame = now;
      const dtMs = now - this.lastFrame;
      if (dtMs >= 1000 / this.quality.fps - 1.5) {
        this.lastFrame = now;
        this.update(Math.min(dtMs, 100) / 1000, now);
        this.renderer.render(this.scene, this.camera);
      }
      if (down) this.applyTier(qualityForTier(lowerTier(this.tierQuality.tier)));
      this.raf = requestAnimationFrame(this.frame);
    } catch {
      this.wantRunning = false;
      this.cancel();
      this.onContextLost?.();
    }
  };

  private update(dt: number, now: number): void {
    this.time += dt;

    if (this.introDuration > 0) {
      this.assemble = Math.min(1, (now - this.introStart) / this.introDuration);
      if (this.assemble >= 1) this.introDuration = 0;
    }

    if (this.transition < 1) {
      this.transition = Math.min(1, this.transition + dt / STATE_TRANSITION_S);
      this.params = lerpParams(this.from, this.to, this.transition);
    }

    this.hover = dampStep(this.hover, this.hoverTarget, dt, 0.2);
    const out = stepGaze(
      this.gaze,
      { dt, pointer: this.pointerTarget, pointerActive: this.time - this.lastPointerAt < POINTER_ACTIVE_S },
      this.gazeRand,
    );
    this.gaze = out.state;
    const hk = this.gentle ? 0.5 : 1;
    this.headGroup.rotation.set(out.head.pitch * hk, out.head.yaw * hk, out.head.roll * hk);

    // Breathing: a very small scale and lift.
    const breath = Math.sin(this.time * 1.2);
    this.headGroup.scale.setScalar(1 + 0.008 * breath);
    this.headGroup.position.y = 0.006 * breath;

    this.eyeGaze.value = [out.eye.yaw, out.eye.pitch];
    const blink = out.blink;

    if (!this.gentle) this.orbit.rotation.y += dt * this.params.orbitSpeed * 0.3 * (1 + 0.6 * this.hover);
    // ~0.12 passes/s at scanSpeed 1: far below the 3 flashes/s limit
    if (!this.gentle) this.scanPhase += dt * this.params.scanSpeed * 0.12;

    const { scale, offsetX, offsetY = 0, opacity } = this.layout;
    this.root.scale.setScalar(scale);
    this.root.position.x = offsetX;
    this.root.position.y = offsetY;

    const u = this.shared;
    const set = (k: string, v: number): void => {
      const e = u[k];
      if (e) e.value = v;
    };
    set('uTime', this.gentle ? 0 : this.time);
    set('uBlink', blink);
    set('uReveal', this.assemble);
    set('uYMin', offsetY + scale * this.yRange[0]);
    set('uYMax', offsetY + scale * this.yRange[1]);
    set('uIntensity', this.params.intensity * (1 + 0.2 * this.hover) * (0.35 + 0.65 * this.assemble));
    set('uHue', this.params.hue);
    set('uHover', this.hover);
    set('uOpacity', opacity);
    set('uScan', this.scanPhase);
    set('uExposure', this.tierQuality.exposure);
    const dpr = this.renderer.getPixelRatio();
    for (const m of [this.pointsMat, this.orbitMat]) {
      const e = m.uniforms.uPixelRatio;
      if (e) e.value = dpr;
    }
  }
}
