/** Pure timing and framing of the hero notebook. */

/** Lid angle once open, in degrees from closed. */
export const LID_OPEN = 110;
/** Seconds the opening takes; the agents start working right after. */
export const OPEN_SECONDS = 1.8;
/** When the pending pile gives way to the first slide. */
export const INTRO_END = OPEN_SECONDS + 0.9;
/** Seconds a slide takes on the screen, from chaos to solved. */
export const SOLVE_SECONDS = 2.5;

const clamp01 = (v: number) => Math.min(1, Math.max(0, v));
const ease = (k: number) => (k < 0.5 ? 4 * k * k * k : 1 - (-2 * k + 2) ** 3 / 2);

export const lidAngle = (seconds: number): number => LID_OPEN * ease(clamp01(seconds / OPEN_SECONDS));

/**
 * What the screen shows `elapsed` seconds after the start: the pending pile until `slideStart` of the first slide
 * (scene 0), then slide `slide` (scene slide + 1) on its way from chaos (k 0) to solved (k 1).
 */
export function screenAt(elapsed: number, slide: number, slideStart: number): { scene: number; k: number; seconds: number } {
  if (elapsed < slideStart) return { scene: 0, k: 0, seconds: Math.max(0, elapsed) };
  return { scene: slide + 1, k: clamp01((elapsed - slideStart) / SOLVE_SECONDS), seconds: elapsed };
}

/** Screen brightness: dark while the lid is low, full by the end of the opening. */
export const screenGlow = (seconds: number): number => clamp01((seconds - 1) / (OPEN_SECONDS - 1));

/**
 * Distance from the target at which every point fits the view. Points are in camera axes around the target
 * (x right, y up, z towards the camera); `tanHalf` is the tangent of half the vertical field of view.
 */
export function fitDistance(points: readonly (readonly [number, number, number])[], tanHalf: number, aspect: number): number {
  return Math.max(...points.map(([x, y, z]) => z + Math.max(Math.abs(x) / (tanHalf * aspect), Math.abs(y) / tanHalf)));
}

/** Canvas pixels the notebook is allowed: a large or dense screen lowers the density instead of adding fill cost. */
const PIXEL_BUDGET = 800_000;

export const notebookPixelRatio = (dpr: number, width: number, height: number): number =>
  Math.min(dpr || 1, 1.5, Math.sqrt(PIXEL_BUDGET / (width * height)));

/**
 * Whether the device cannot keep up: the median of the last drawn frame intervals, in milliseconds, is under 20 fps.
 * The median ignores a lone stall, such as a shader compile or a garbage collection.
 */
export function tooSlow(intervals: readonly number[]): boolean {
  if (intervals.length < 5) return false;
  const sorted = [...intervals].sort((a, b) => a - b);
  return sorted[Math.floor(sorted.length / 2)]! > 50;
}
