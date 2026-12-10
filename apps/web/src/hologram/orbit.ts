import { mulberry32 } from './rng';

export interface OrbitParticles {
  /** x,y,z per particle on tilted rings around the head. */
  positions: Float32Array;
  /** Angular speed (rad/s), signed per ring direction. */
  speed: Float32Array;
}

const RINGS = 4;

export function generateOrbitParticles(count: number, seed: number): OrbitParticles {
  const rand = mulberry32(seed);
  const n = Math.max(0, Math.floor(count));
  const positions = new Float32Array(n * 3);
  const speed = new Float32Array(n);
  const rings = Array.from({ length: RINGS }, (_, k) => ({
    radius: 1.3 + 0.12 * k,
    tiltX: (rand() - 0.5) * 1.6,
    tiltZ: (rand() - 0.5) * 1.6,
    dir: k % 2 === 0 ? 1 : -1,
    base: 0.15 + rand() * 0.2,
  }));
  for (let i = 0; i < n; i++) {
    const ring = rings[i % RINGS];
    if (!ring) continue;
    const a = rand() * Math.PI * 2;
    const r = ring.radius + (rand() - 0.5) * 0.08;
    let x = Math.cos(a) * r;
    let y = (rand() - 0.5) * 0.06;
    let z = Math.sin(a) * r;
    // tilt around x then z
    const cx = Math.cos(ring.tiltX), sx = Math.sin(ring.tiltX);
    const y1 = y * cx - z * sx;
    z = y * sx + z * cx;
    y = y1;
    const cz = Math.cos(ring.tiltZ), sz = Math.sin(ring.tiltZ);
    const x1 = x * cz - y * sz;
    y = x * sz + y * cz;
    x = x1;
    positions[i * 3] = x;
    positions[i * 3 + 1] = y;
    positions[i * 3 + 2] = z;
    speed[i] = ring.dir * (ring.base + rand() * 0.1);
  }
  return { positions, speed };
}
