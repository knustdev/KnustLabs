/** Pure timing and framing of the hero notebook. */

/** Lid angle once open, in degrees from closed. */
export const LID_OPEN = 110;
/** Seconds the opening takes; the agents start working right after. */
export const OPEN_SECONDS = 1.8;

const clamp01 = (v: number) => Math.min(1, Math.max(0, v));
const ease = (k: number) => (k < 0.5 ? 4 * k * k * k : 1 - (-2 * k + 2) ** 3 / 2);

export const lidAngle = (seconds: number): number => LID_OPEN * ease(clamp01(seconds / OPEN_SECONDS));

/** Screen brightness: dark while the lid is low, full by the end of the opening. */
export const screenGlow = (seconds: number): number => clamp01((seconds - 1) / (OPEN_SECONDS - 1));

/**
 * Distance from the target at which every point fits the view. Points are in camera axes around the target
 * (x right, y up, z towards the camera); `tanHalf` is the tangent of half the vertical field of view.
 */
export function fitDistance(points: readonly (readonly [number, number, number])[], tanHalf: number, aspect: number): number {
  return Math.max(...points.map(([x, y, z]) => z + Math.max(Math.abs(x) / (tanHalf * aspect), Math.abs(y) / tanHalf)));
}
