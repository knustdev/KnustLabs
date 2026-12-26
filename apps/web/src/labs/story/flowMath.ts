import { mulberry32 } from '../../hologram/rng';

export interface ChapterState {
  /** Noise on the incoming manual tasks. */
  chaos: number;
  /** Energy of the automation core. */
  core: number;
  /** How formed the outgoing lanes are. */
  order: number;
}

export const LANES = 5;

/** Index matches story progress: hero, problem, automation, result. */
const CHAPTERS: readonly ChapterState[] = [
  { chaos: 0.5, core: 0.7, order: 0.6 },
  { chaos: 1, core: 0.15, order: 0 },
  { chaos: 0.4, core: 1, order: 0.6 },
  { chaos: 0.1, core: 0.6, order: 1 },
];

export function chapterState(progress: number): ChapterState {
  const p = Number.isFinite(progress) ? Math.min(3, Math.max(0, progress)) : 0;
  const i = Math.min(2, Math.floor(p));
  const f = p - i;
  const k = f * f * (3 - 2 * f);
  const a = CHAPTERS[i]!;
  const b = CHAPTERS[i + 1]!;
  const mix = (x: number, y: number) => x * (1 - k) + y * k;
  return { chaos: mix(a.chaos, b.chaos), core: mix(a.core, b.core), order: mix(a.order, b.order) };
}

/** Per particle vec4: phase [0,1), lane 0..LANES-1, speed [0,1), dispersion [0,1). */
export function buildSeeds(count: number, seed: number): Float32Array {
  const rand = mulberry32(seed);
  // Float32 rounding could turn a value just under 1 into 1.
  const unit = () => Math.min(rand(), 0.999999);
  const out = new Float32Array(count * 4);
  for (let i = 0; i < count; i++) {
    out.set([unit(), Math.floor(rand() * LANES), unit(), unit()], i * 4);
  }
  return out;
}
