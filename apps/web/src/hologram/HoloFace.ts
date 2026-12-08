import {
  AdditiveBlending,
  BufferAttribute,
  BufferGeometry,
  Group,
  PerspectiveCamera,
  Points,
  Scene,
  ShaderMaterial,
  WebGLRenderer,
} from 'three';
import { generateFacePoints } from './facePoints';
import { faceParams, lerpParams, type FaceParams, type FaceState } from './faceState';
import { blinkAmount, dampStep, pointerToRotation } from './holoMath';
import { generateOrbitParticles } from './orbit';
import { createFpsGovernor, lowerTier, qualityForTier, type FpsGovernor, type Quality, type Tier } from './quality';
import { fragmentShader, vertexShader } from './shaders';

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
const ORBIT_REGION = 5;

function makeMaterial(): ShaderMaterial {
  return new ShaderMaterial({
    vertexShader,
    fragmentShader,
    transparent: true,
    depthWrite: false,
    blending: AdditiveBlending,
    uniforms: {
      uTime: { value: 0 },
      uIntensity: { value: 0 },
      uHue: { value: 0 },
      uPointer: { value: [0, 0] },
      uHover: { value: 0 },
      uPixelRatio: { value: 1 },
      uBreath: { value: 1 },
      uScan: { value: 0 },
      uBlink: { value: 0 },
      uAssemble: { value: 1 },
      uOpacity: { value: 1 },
    },
  });
}

function buildFaceGeometry(count: number): BufferGeometry {
  const { positions, attrs } = generateFacePoints(count, FACE_SEED);
  const n = positions.length / 3;
  const region = new Float32Array(n);
  const phase = new Float32Array(n);
  for (let i = 0; i < n; i++) {
    region[i] = attrs[i * 2] ?? 0;
    phase[i] = attrs[i * 2 + 1] ?? 0;
  }
  const g = new BufferGeometry();
  g.setAttribute('position', new BufferAttribute(positions, 3));
  g.setAttribute('aRegion', new BufferAttribute(region, 1));
  g.setAttribute('aPhase', new BufferAttribute(phase, 1));
  return g;
}

function buildOrbitGeometry(count: number): BufferGeometry {
  const { positions } = generateOrbitParticles(count, ORBIT_SEED);
  const n = positions.length / 3;
  const region = new Float32Array(n).fill(ORBIT_REGION);
  const phase = new Float32Array(n);
  for (let i = 0; i < n; i++) phase[i] = (i * 0.6180339887) % 1;
  const g = new BufferGeometry();
  g.setAttribute('position', new BufferAttribute(positions, 3));
  g.setAttribute('aRegion', new BufferAttribute(region, 1));
  g.setAttribute('aPhase', new BufferAttribute(phase, 1));
  return g;
}

export class HoloFace {
  onContextLost?: () => void;

  private readonly canvas: HTMLCanvasElement;
  private readonly renderer: WebGLRenderer;
  private readonly scene = new Scene();
  private readonly camera = new PerspectiveCamera(35, 1, 0.1, 50);
  private readonly root = new Group();
  private readonly faceMat = makeMaterial();
  private readonly orbitMat = makeMaterial();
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
  private pointer = { x: 0, y: 0 };
  private yaw = 0;
  private pitch = 0;
  private hoverTarget = 0;
  private hover = 0;
  private layout: HoloLayout = { scale: 1, offsetX: 0, offsetY: 0, opacity: 1 };

  private assemble = 1;
  private introStart = 0;
  private introDuration = 0;

  constructor(canvas: HTMLCanvasElement, quality: Quality) {
    this.canvas = canvas;
    this.quality = quality;
    this.tierQuality = quality;
    this.dprLimit = quality.dprCap;
    this.renderer = new WebGLRenderer({
      canvas,
      antialias: false,
      alpha: true,
      powerPreference: quality.tier === 'high' ? 'high-performance' : 'default',
    });
    this.renderer.setClearColor(0x000000, 0);
    this.camera.position.set(0, 0, 4.2);

    this.faceGeo = buildFaceGeometry(quality.particles);
    this.orbitGeo = buildOrbitGeometry(quality.orbit);
    this.face = new Points(this.faceGeo, this.faceMat);
    this.orbit = new Points(this.orbitGeo, this.orbitMat);
    this.face.frustumCulled = false;
    this.orbit.frustumCulled = false;
    this.root.add(this.face, this.orbit);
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

  start(): void {
    if (this.disposed) return;
    this.wantRunning = true;
    this.schedule();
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
    this.pointerTarget = { x: Math.min(1, Math.max(-1, nx)), y: Math.min(1, Math.max(-1, ny)) };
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
    this.tierQuality = { ...next, dprCap: Math.min(next.dprCap, this.dprLimit) };
    this.quality = this.effectiveQuality();
    this.governor = this.makeGovernor();
    this.applyPixelRatio();
    if (rebuild) {
      this.faceGeo.dispose();
      this.orbitGeo.dispose();
      this.faceGeo = buildFaceGeometry(next.particles);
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
    this.faceMat.dispose();
    this.orbitMat.dispose();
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
    this.pointer.x = dampStep(this.pointer.x, this.pointerTarget.x, dt, 0.15);
    this.pointer.y = dampStep(this.pointer.y, this.pointerTarget.y, dt, 0.15);
    const rot = pointerToRotation(this.pointerTarget.x, this.pointerTarget.y);
    this.yaw = dampStep(this.yaw, rot.yaw, dt, 0.15);
    this.pitch = dampStep(this.pitch, rot.pitch, dt, 0.15);
    this.face.rotation.set(this.pitch, this.yaw, 0);

    const orbitBoost = 1 + 0.6 * this.hover;
    this.orbit.rotation.y += dt * this.params.orbitSpeed * 0.3 * orbitBoost;
    // ~0.12 passes/s at scanSpeed 1: far below the 3 flashes/s limit
    this.scanPhase += dt * this.params.scanSpeed * 0.12;

    const { scale, offsetX, offsetY = 0, opacity } = this.layout;
    this.root.scale.setScalar(scale);
    this.root.position.x = offsetX;
    this.root.position.y = offsetY;

    const light = this.assemble * this.assemble;
    const intensity = this.params.intensity * (1 + 0.2 * this.hover) * light;
    const dpr = this.renderer.getPixelRatio();
    for (const m of [this.faceMat, this.orbitMat]) {
      const set = (k: string, v: unknown): void => {
        const e = m.uniforms[k];
        if (e) e.value = v;
      };
      set('uTime', this.time);
      set('uIntensity', intensity);
      set('uHue', this.params.hue);
      set('uPointer', [this.pointer.x, -this.pointer.y]);
      set('uHover', this.hover);
      set('uPixelRatio', dpr);
      set('uScan', this.scanPhase);
      set('uBlink', blinkAmount(this.time, BLINK_SEED));
      set('uAssemble', this.assemble);
      set('uOpacity', opacity);
    }
  }
}
