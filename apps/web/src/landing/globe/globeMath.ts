import type { Tier } from '../../hologram/quality';

export interface Vec3 {
  x: number;
  y: number;
  z: number;
}

const DEG = Math.PI / 180;

/** y up; lon 0 faces +z; east is +x. */
export function latLonToVec3(latDeg: number, lonDeg: number, radius = 1): Vec3 {
  const lat = latDeg * DEG;
  const lon = lonDeg * DEG;
  const c = Math.cos(lat);
  return { x: radius * c * Math.sin(lon), y: radius * Math.sin(lat), z: radius * c * Math.cos(lon) };
}

/**
 * Stylised land mask, equirectangular, 72x36 cells of 5 degrees.
 * Row 0 is lat 87.5, column 0 is lon -177.5. Built from lon ranges per latitude band.
 * ponytail: coarse on purpose (recognisable continents, no coastline detail); swap for a bitmap if more fidelity is needed.
 */
const BANDS: Record<number, ReadonlyArray<readonly [number, number]>> = {
  82.5: [[-60, -20]],
  77.5: [[-120, -80], [-70, -20], [100, 110]],
  72.5: [[-165, -85], [-55, -22], [20, 30], [60, 180]],
  67.5: [[-165, -60], [-52, -25], [-24, -14], [10, 180], [-180, -170]],
  62.5: [[-165, -95], [-80, -65], [5, 180], [-180, -170]],
  57.5: [[-135, -95], [-80, -55], [-6, 0], [10, 160], [155, 165]],
  52.5: [[-128, -55], [-8, 0], [0, 142]],
  47.5: [[-125, -55], [-5, 140]],
  42.5: [[-125, -70], [-10, 135], [140, 145]],
  37.5: [[-122, -75], [-8, -3], [10, 18], [20, 125], [127, 142]],
  32.5: [[-117, -80], [-10, 35], [35, 120], [130, 140]],
  27.5: [[-112, -80], [-15, 58], [58, 122]],
  22.5: [[-105, -87], [-85, -75], [-17, 37], [40, 58], [68, 90], [97, 120]],
  17.5: [[-100, -88], [-17, 38], [43, 55], [73, 82], [95, 108], [120, 125]],
  12.5: [[-90, -80], [-17, 50], [75, 80], [98, 108], [120, 125]],
  7.5: [[-82, -60], [-12, 42], [100, 105], [110, 118]],
  2.5: [[-78, -50], [8, 42], [97, 105], [110, 118]],
  [-2.5]: [[-80, -35], [10, 40], [100, 105], [112, 116], [132, 150]],
  [-7.5]: [[-78, -35], [12, 40], [105, 115], [140, 150]],
  [-12.5]: [[-75, -38], [13, 40], [130, 142]],
  [-17.5]: [[-72, -40], [14, 38], [44, 50], [123, 145]],
  [-22.5]: [[-70, -40], [14, 35], [44, 48], [115, 152]],
  [-27.5]: [[-70, -48], [16, 32], [115, 153]],
  [-32.5]: [[-71, -52], [18, 30], [116, 152]],
  [-37.5]: [[-73, -58], [140, 148], [172, 178]],
  [-42.5]: [[-73, -65], [145, 148], [170, 175]],
  [-47.5]: [[-74, -67]],
  [-52.5]: [[-72, -68]],
  [-67.5]: [[-65, -55], [-180, -150], [70, 170]],
  [-72.5]: [[-180, 180]],
  [-77.5]: [[-180, 180]],
  [-82.5]: [[-180, 180]],
  [-87.5]: [[-180, 180]],
};

const COLS = 72;
const ROWS = 36;

const MASK: Uint8Array = (() => {
  const m = new Uint8Array(COLS * ROWS);
  for (const [latKey, ranges] of Object.entries(BANDS)) {
    const row = Math.round((87.5 - Number(latKey)) / 5);
    for (let col = 0; col < COLS; col++) {
      const lon = -177.5 + col * 5;
      if (ranges.some(([a, b]) => lon >= a && lon <= b)) m[row * COLS + col] = 1;
    }
  }
  return m;
})();

export function isLand(latDeg: number, lonDeg: number): boolean {
  const row = Math.min(ROWS - 1, Math.max(0, Math.floor((90 - latDeg) / 5)));
  const lon = ((((lonDeg + 180) % 360) + 360) % 360) - 180;
  const col = Math.min(COLS - 1, Math.floor((lon + 180) / 5));
  return MASK[row * COLS + col] === 1;
}

const GOLDEN_ANGLE = Math.PI * (3 - Math.sqrt(5));

function fibonacciLand(n: number): Array<[number, number, number]> {
  const out: Array<[number, number, number]> = [];
  for (let i = 0; i < n; i++) {
    const y = 1 - (2 * (i + 0.5)) / n;
    const r = Math.sqrt(1 - y * y);
    const lon = i * GOLDEN_ANGLE;
    const x = r * Math.sin(lon);
    const z = r * Math.cos(lon);
    if (isLand((Math.asin(y) * 180) / Math.PI, (Math.atan2(x, z) * 180) / Math.PI)) out.push([x, y, z]);
  }
  return out;
}

let landFraction = 0;

/** Deterministic Fibonacci sphere points on land; exactly `count` xyz triples, evenly thinned. */
export function landPoints(count: number, radius = 1): Float32Array {
  if (!landFraction) landFraction = fibonacciLand(20000).length / 20000;
  let n = Math.ceil(count / landFraction) + 16;
  let kept = fibonacciLand(n);
  while (kept.length < count) {
    n = Math.ceil(n * 1.1);
    kept = fibonacciLand(n);
  }
  const out = new Float32Array(count * 3);
  for (let j = 0; j < count; j++) {
    const p = kept[Math.floor((j * kept.length) / count)]!;
    out[j * 3] = p[0] * radius;
    out[j * 3 + 1] = p[1] * radius;
    out[j * 3 + 2] = p[2] * radius;
  }
  return out;
}

/** Circle of `radius` tilted about the x axis by `tiltRad`; xyz triples, `segments` points, not closed. */
export function orbitPoints(radius: number, tiltRad: number, segments: number): Float32Array {
  const out = new Float32Array(segments * 3);
  const st = Math.sin(tiltRad);
  const ct = Math.cos(tiltRad);
  for (let i = 0; i < segments; i++) {
    const t = (i / segments) * Math.PI * 2;
    out[i * 3] = radius * Math.cos(t);
    out[i * 3 + 1] = radius * Math.sin(t) * st;
    out[i * 3 + 2] = radius * Math.sin(t) * ct;
  }
  return out;
}

export function clampDpr(dpr: number, tier: Tier): number {
  return Math.min(dpr, tier === 'high' ? 1.5 : 1);
}

export function shouldRunGlobe({ webgl, reducedMotion }: { webgl: boolean; reducedMotion: boolean }): boolean {
  return webgl && !reducedMotion;
}

const BUDGET: Record<Tier, number> = { high: 6000, medium: 3000, low: 1500 };

export function pointBudget(tier: Tier): number {
  return BUDGET[tier];
}
