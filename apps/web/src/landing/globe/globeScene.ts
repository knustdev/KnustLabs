import {
  AdditiveBlending,
  BackSide,
  BufferAttribute,
  BufferGeometry,
  Color,
  Group,
  Line,
  LineBasicMaterial,
  Mesh,
  MeshBasicMaterial,
  PerspectiveCamera,
  Points,
  PointsMaterial,
  Scene,
  ShaderMaterial,
  SphereGeometry,
  WebGLRenderer,
} from 'three';
import type { Tier } from '../../hologram/quality';
import { clampDpr, landPoints, orbitPoints, pointBudget } from './globeMath';

export interface GlobeScene {
  setPaused(paused: boolean): void;
  dispose(): void;
}

const RED = 0xe52232;
const GLOW = 0xff3445;
const CAM_Z = 6.4;
const SPIN = 0.06; // rad/s
const ORBITS = [
  { radius: 1.45, tilt: 0.3, roll: -0.35, speed: 0.55, phase: 0.9 },
  { radius: 1.7, tilt: 0.4, roll: 0.25, speed: -0.4, phase: 2.6 },
  { radius: 1.95, tilt: 0.22, roll: -0.1, speed: 0.3, phase: 4.4 },
] as const;
const SPARKS_PER_ORBIT = 3;
const TRAIL = 6;
const SEGMENTS: Record<Tier, number> = { high: 256, medium: 160, low: 96 };

const ATMOS_VERT = `
varying vec3 vNormal;
void main() {
  vNormal = normalize(normalMatrix * normal);
  gl_Position = projectionMatrix * modelViewMatrix * vec4(position, 1.0);
}`;
// No precision statement: three injects the right default for the context.
const ATMOS_FRAG = `
uniform vec3 uColor;
varying vec3 vNormal;
void main() {
  float i = pow(max(0.0, 0.72 - dot(vNormal, vec3(0.0, 0.0, 1.0))), 3.0);
  gl_FragColor = vec4(uColor * i * 2.2, i);
}`;

function closedOrbit(radius: number, tilt: number, segments: number): Float32Array {
  const pts = orbitPoints(radius, tilt, segments);
  // Close the loop by repeating the first vertex.
  const closed = new Float32Array(pts.length + 3);
  closed.set(pts);
  closed.set(pts.subarray(0, 3), pts.length);
  return closed;
}

/**
 * Builds the globe inside `host` (appends one canvas). Renders one frame, then animates only while the host is in
 * the viewport, the document is visible and it is not paused. dispose() releases every GL resource and listener.
 */
export function createGlobeScene(host: HTMLElement, tier: Tier, onContextLost: () => void): GlobeScene {
  const canvas = document.createElement('canvas');
  canvas.setAttribute('aria-hidden', 'true');
  host.appendChild(canvas);

  let renderer: WebGLRenderer;
  try {
    renderer = new WebGLRenderer({
      canvas,
      alpha: true,
      antialias: tier === 'high',
      powerPreference: 'low-power',
    });
  } catch (err) {
    canvas.remove();
    throw err;
  }
  renderer.setPixelRatio(clampDpr(window.devicePixelRatio || 1, tier));
  renderer.setClearColor(0x000000, 0);

  const scene = new Scene();
  const camera = new PerspectiveCamera(35, 1, 0.1, 50);
  camera.position.set(0, 0.6, CAM_Z);
  camera.lookAt(0, 0, 0);

  const geometries: BufferGeometry[] = [];
  const materials: Array<{ dispose(): void }> = [];
  const ownGeo = <T extends BufferGeometry>(g: T): T => (geometries.push(g), g);
  const ownMat = <T extends { dispose(): void }>(m: T): T => (materials.push(m), m);

  const planet = new Group();
  scene.add(planet);
  planet.add(new Mesh(ownGeo(new SphereGeometry(1, 48, 32)), ownMat(new MeshBasicMaterial({ color: 0x050505 }))));

  const landGeo = ownGeo(new BufferGeometry());
  landGeo.setAttribute('position', new BufferAttribute(landPoints(pointBudget(tier), 1.004), 3));
  planet.add(
    new Points(
      landGeo,
      ownMat(
        new PointsMaterial({
          color: RED,
          size: 0.02,
          sizeAttenuation: true,
          transparent: true,
          opacity: 0.95,
          blending: AdditiveBlending,
          depthWrite: false,
        }),
      ),
    ),
  );

  scene.add(
    new Mesh(
      ownGeo(new SphereGeometry(1.14, 48, 32)),
      ownMat(
        new ShaderMaterial({
          vertexShader: ATMOS_VERT,
          fragmentShader: ATMOS_FRAG,
          uniforms: { uColor: { value: new Color(RED) } },
          side: BackSide,
          transparent: true,
          blending: AdditiveBlending,
          depthWrite: false,
        }),
      ),
    ),
  );

  const lineMat = ownMat(
    new LineBasicMaterial({
      color: GLOW,
      transparent: true,
      opacity: 0.55,
      blending: AdditiveBlending,
      depthWrite: false,
    }),
  );
  const sparkMat = ownMat(
    new PointsMaterial({
      size: 0.06,
      sizeAttenuation: true,
      vertexColors: true,
      transparent: true,
      blending: AdditiveBlending,
      depthWrite: false,
    }),
  );

  const glow = new Color(GLOW);
  const orbitSparks = ORBITS.map((o) => {
    const group = new Group();
    group.rotation.z = o.roll;
    scene.add(group);

    const lineGeo = ownGeo(new BufferGeometry());
    lineGeo.setAttribute('position', new BufferAttribute(closedOrbit(o.radius, o.tilt, SEGMENTS[tier]), 3));
    group.add(new Line(lineGeo, lineMat));

    const geo = ownGeo(new BufferGeometry());
    const pos = new Float32Array(SPARKS_PER_ORBIT * TRAIL * 3);
    const col = new Float32Array(SPARKS_PER_ORBIT * TRAIL * 3);
    for (let s = 0; s < SPARKS_PER_ORBIT; s++) {
      for (let k = 0; k < TRAIL; k++) {
        const f = k === 0 ? 1 : 0.55 * (1 - k / TRAIL);
        const idx = (s * TRAIL + k) * 3;
        col[idx] = glow.r * f;
        col[idx + 1] = glow.g * f;
        col[idx + 2] = glow.b * f;
      }
    }
    const attr = new BufferAttribute(pos, 3);
    geo.setAttribute('position', attr);
    geo.setAttribute('color', new BufferAttribute(col, 3));
    const points = new Points(geo, sparkMat);
    points.frustumCulled = false; // positions are rewritten every frame; the initial bounds are empty
    group.add(points);
    return { o, pos, attr, sn: Math.sin(o.tilt), cs: Math.cos(o.tilt) };
  });

  const placeSparks = (time: number): void => {
    for (const { o, pos, attr, sn, cs } of orbitSparks) {
      for (let s = 0; s < SPARKS_PER_ORBIT; s++) {
        for (let k = 0; k < TRAIL; k++) {
          const t = o.phase + time * o.speed + (s * Math.PI * 2) / SPARKS_PER_ORBIT - k * 0.05 * Math.sign(o.speed);
          const idx = (s * TRAIL + k) * 3;
          pos[idx] = o.radius * Math.cos(t);
          pos[idx + 1] = o.radius * Math.sin(t) * sn;
          pos[idx + 2] = o.radius * Math.sin(t) * cs;
        }
      }
      attr.needsUpdate = true;
    }
  };

  const resize = (): void => {
    const w = Math.max(1, host.clientWidth);
    const h = Math.max(1, host.clientHeight);
    renderer.setSize(w, h, false);
    camera.aspect = w / h;
    camera.updateProjectionMatrix();
  };

  let time = 0;
  let last = 0;
  let raf = 0;
  let inView = true;
  let disposed = false;
  let paused = false;

  const draw = (): void => {
    placeSparks(time);
    planet.rotation.y = time * SPIN;
    renderer.render(scene, camera);
  };
  const frame = (now: number): void => {
    raf = 0;
    if (disposed) return;
    time += Math.min(0.1, (now - last) / 1000);
    last = now;
    draw();
    raf = requestAnimationFrame(frame);
  };
  const sync = (): void => {
    const run = inView && !paused && !document.hidden && !disposed;
    if (run && raf === 0) {
      last = performance.now();
      raf = requestAnimationFrame(frame);
    } else if (!run && raf !== 0) {
      cancelAnimationFrame(raf);
      raf = 0;
    }
  };

  const onLost = (ev: Event): void => {
    ev.preventDefault();
    onContextLost();
  };
  canvas.addEventListener('webglcontextlost', onLost);
  document.addEventListener('visibilitychange', sync);
  const ro =
    'ResizeObserver' in window
      ? new ResizeObserver(() => {
          resize();
          if (raf === 0) draw();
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

  resize();
  draw();
  sync();

  return {
    setPaused(next) {
      paused = next;
      sync();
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
      geometries.forEach((g) => g.dispose());
      materials.forEach((m) => m.dispose());
      renderer.dispose();
      renderer.forceContextLoss();
      canvas.remove();
    },
  };
}
