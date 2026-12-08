import { mulberry32 } from './rng';

export const MAX_YAW = 0.35;
export const MAX_PITCH = 0.2;
const BLINK_SLOT = 6;
const BLINK_SPREAD = 3;
const BLINK_DURATION = 0.16;

const clamp = (v: number, lo: number, hi: number) => Math.min(hi, Math.max(lo, v));

/** Pointer in [-1,1] to head rotation in radians (clamped). */
export function pointerToRotation(nx: number, ny: number): { yaw: number; pitch: number } {
  return {
    yaw: clamp(nx, -1, 1) * MAX_YAW,
    pitch: -clamp(ny, -1, 1) * MAX_PITCH || 0,
  };
}

/** Frame-rate independent exponential smoothing toward target. */
export function dampStep(current: number, target: number, dt: number, halfLife: number): number {
  if (halfLife <= 0 || dt <= 0) return dt <= 0 ? current : target;
  return target + (current - target) * Math.pow(0.5, dt / halfLife);
}

/** Start time (s) of the blink in the 6s slot containing t. Gap between blinks is at least 3s. */
export function blinkSchedule(t: number, seed: number): number {
  const slot = Math.max(0, Math.floor(t / BLINK_SLOT));
  const r = mulberry32((seed + slot * 7919) >>> 0)();
  return slot * BLINK_SLOT + r * BLINK_SPREAD;
}

/** 0 eyes open .. 1 fully closed. */
export function blinkAmount(t: number, seed: number): number {
  const d = t - blinkSchedule(t, seed);
  if (d < 0 || d >= BLINK_DURATION) return 0;
  return Math.sin((Math.PI * d) / BLINK_DURATION);
}
