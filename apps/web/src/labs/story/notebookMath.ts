/** Pure pose and framing of the story notebook. Angles in radians; no three import. */

export const LID_MAX = (108 * Math.PI) / 180;
const ENTRY_OPEN = 0.25;
const TILT_MAX = (8 * Math.PI) / 180;

const clamp = (v: number, lo: number, hi: number) => Math.min(hi, Math.max(lo, v));
const smooth = (v: number) => {
  const k = clamp(v, 0, 1);
  return k * k * (3 - 2 * k);
};
const mix = (a: number, b: number, k: number) => a * (1 - k) + b * k;

export interface NotebookPose {
  lid: number;
  /** How close the camera is to the screen, 0..1. */
  zoom: number;
  yaw: number;
  elevation: number;
}

/** Keyframes at story progress 0..3: hero, problem (open), automation (on the screen), result (turned away). */
const YAW = [-0.42, -0.22, 0, 0.55] as const;
// Low at first: the screen of a barely open lid only shows from below its own angle.
const ELEVATION = [0.13, 0.3, 0.3, 0.38] as const;

export function notebookPose(progress: number, entry: number): NotebookPose {
  const p = Number.isFinite(progress) ? clamp(progress, 0, 3) : 0;
  const i = Math.min(2, Math.floor(p));
  const k = smooth(p - i);
  return {
    lid: LID_MAX * (ENTRY_OPEN * smooth(entry) + (1 - ENTRY_OPEN) * smooth(p)),
    zoom: smooth(p - 1) * (1 - smooth(p - 2)),
    yaw: mix(YAW[i]!, YAW[i + 1]!, k),
    elevation: mix(ELEVATION[i]!, ELEVATION[i + 1]!, k),
  };
}

/** Pointer offset from the centre (-1..1) to a tilt of at most 8 degrees. */
export const pointerTilt = (offset: number): number => clamp(offset, -1, 1) * TILT_MAX;

export type Vec3 = [number, number, number];
export interface CameraBasis {
  right: Vec3;
  up: Vec3;
  /** From the target to the camera. */
  back: Vec3;
}

const dot = (a: Vec3, b: Vec3) => a[0] * b[0] + a[1] * b[1] + a[2] * b[2];

/**
 * Smallest camera distance from `target` that keeps every point within halfW x halfH (NDC) of the region centre.
 * `tanHalf` is tan of half the vertical field of view.
 */
export function fitDistance(
  points: readonly Vec3[],
  target: Vec3,
  { right, up, back }: CameraBasis,
  tanHalf: number,
  aspect: number,
  halfW: number,
  halfH: number,
): number {
  let distance = 0;
  for (const p of points) {
    const rel: Vec3 = [p[0] - target[0], p[1] - target[1], p[2] - target[2]];
    const need = Math.max(Math.abs(dot(rel, right)) / (halfW * tanHalf * aspect), Math.abs(dot(rel, up)) / (halfH * tanHalf));
    distance = Math.max(distance, dot(rel, back) + need);
  }
  return distance;
}
