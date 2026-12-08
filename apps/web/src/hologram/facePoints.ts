import { mulberry32 } from './rng';

export interface FacePoints {
  /** x,y,z per point, roughly in [-1,1] (height y ~ +-1.1). */
  positions: Float32Array;
  /** Per point: region (0 skin, 1 left eye, 2 right eye, 3 mouth, 4 contour), random phase in [0,1). */
  attrs: Float32Array;
  eyes: { left: [number, number, number]; right: [number, number, number] };
}

const WX = 0.75;
const WY = 1.1;
const WZ = 0.85;
const EYE_X = 0.28;
const EYE_Y = 0.2;
const EYE_FRACTION = 0.03;
const EYE_RADIUS = 0.075;
const BACK_KEEP = 0.35;

interface Bump { x: number; y: number; amp: number; sx: number; sy: number }

// Front relief: positive pushes the surface forward (+z), negative digs it in.
const BUMPS: readonly Bump[] = [
  { x: 0, y: 0.38, amp: 0.06, sx: 0.55, sy: 0.07 }, // brow ridge
  { x: 0, y: 0.7, amp: 0.04, sx: 0.4, sy: 0.18 }, // forehead
  { x: 0, y: 0.1, amp: 0.1, sx: 0.07, sy: 0.3 }, // nose bridge
  { x: 0, y: -0.15, amp: 0.17, sx: 0.12, sy: 0.1 }, // nose tip
  { x: -EYE_X, y: EYE_Y, amp: -0.08, sx: 0.14, sy: 0.09 }, // left orbit
  { x: EYE_X, y: EYE_Y, amp: -0.08, sx: 0.14, sy: 0.09 }, // right orbit
  { x: -0.5, y: -0.05, amp: 0.07, sx: 0.16, sy: 0.14 }, // left cheekbone
  { x: 0.5, y: -0.05, amp: 0.07, sx: 0.16, sy: 0.14 }, // right cheekbone
  { x: 0, y: -0.5, amp: 0.06, sx: 0.22, sy: 0.05 }, // lips
  { x: 0, y: -0.95, amp: 0.05, sx: 0.15, sy: 0.08 }, // chin
];

function relief(x: number, y: number): number {
  let z = 0;
  for (const b of BUMPS) {
    const dx = (x - b.x) / b.sx;
    const dy = (y - b.y) / b.sy;
    z += b.amp * Math.exp(-(dx * dx + dy * dy));
  }
  return z;
}

/** Jaw/chin narrowing: 1 above the cheeks, shrinking toward the chin. */
function jawScale(y: number): number {
  const t = Math.min(1, Math.max(0, (-y - 0.2) / 0.9));
  return 1 - 0.38 * t * t * (3 - 2 * t);
}

function frontZ(x: number, y: number): number {
  const wx = WX * jawScale(y);
  const r = 1 - (x / wx) ** 2 - (y / WY) ** 2;
  return WZ * Math.sqrt(Math.max(0, r)) + relief(x, y);
}

function regionOf(x: number, y: number, z: number, dz: number): number {
  if (z > 0.2) {
    const ey = (y - EYE_Y) / 0.09;
    if (((x + EYE_X) / 0.14) ** 2 + ey * ey < 1) return 1;
    if (((x - EYE_X) / 0.14) ** 2 + ey * ey < 1) return 2;
    if (Math.abs(x) < 0.26 && Math.abs(y + 0.5) < 0.07) return 3;
  }
  if (Math.abs(dz) < 0.18) return 4;
  return 0;
}

export function generateFacePoints(count: number, seed: number): FacePoints {
  const rand = mulberry32(seed);
  const n = Math.max(0, Math.floor(count));
  const positions = new Float32Array(n * 3);
  const attrs = new Float32Array(n * 2);
  const eyeN = Math.min(Math.floor(n * EYE_FRACTION), Math.floor(n / 2));
  let i = 0;

  const put = (x: number, y: number, z: number, region: number) => {
    positions[i * 3] = x;
    positions[i * 3 + 1] = y;
    positions[i * 3 + 2] = z;
    attrs[i * 2] = region;
    attrs[i * 2 + 1] = rand();
    i++;
  };

  for (const [side, region] of [[-1, 1], [1, 2]] as const) {
    for (let k = 0; k < eyeN; k++) {
      const a = rand() * Math.PI * 2;
      const r = EYE_RADIUS * Math.sqrt(rand());
      const x = side * EYE_X + Math.cos(a) * r * 1.3;
      const y = EYE_Y + Math.sin(a) * r;
      put(x, y, frontZ(x, y) + 0.02, region);
    }
  }

  while (i < n) {
    const dz = rand() * 2 - 1;
    const keep = dz >= 0 || rand() < BACK_KEEP;
    const phi = rand() * Math.PI * 2;
    if (!keep) continue;
    const s = Math.sqrt(1 - dz * dz);
    const dx = s * Math.cos(phi);
    const dy = s * Math.sin(phi);
    const y = dy * WY;
    const x = dx * WX * jawScale(y);
    let z = dz * WZ;
    if (dz > 0) z = frontZ(x, y);
    put(x, y, z, regionOf(x, y, z, dz));
  }

  const eyeZ = (x: number, y: number): [number, number, number] => [x, y, frontZ(x, y) + 0.02];
  return { positions, attrs, eyes: { left: eyeZ(-EYE_X, EYE_Y), right: eyeZ(EYE_X, EYE_Y) } };
}
