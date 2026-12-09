import { MAX_PITCH, MAX_YAW, dampStep, headRotationAt } from './holoMath';
import { MAX_PUPIL } from './facePoints';
import { mulberry32 } from './rng';

export const MAX_ROLL = (4 * Math.PI) / 180;
export const POINTER_ACTIVE_S = 2.5;

const BLINK_MIN = 2.5;
const BLINK_SPREAD = 3.5;
const DOUBLE_CHANCE = 0.15;
const DOUBLE_GAP = 0.22;
const SACCADE_BLINK_CHANCE = 0.35;
const SACCADE_BLINK_AMP = 0.5;
const CLOSE_S = 0.07;
const OPEN_S = 0.13;
const BLINK_TOTAL = CLOSE_S + OPEN_S;
const IDLE_SACCADE_RANGE = 0.6;
const IDLE_RETURN_CHANCE = 0.3;
const MICRO_RANGE = 0.04;
const EYE_HALF_LIFE = 0.035;
const HEAD_HALF_LIFE = 0.3;
const HEAD_EYE_SHARE = 0.4;

export interface GazeState {
  t: number;
  nextBlinkAt: number;
  /** Start time of the blink in progress, -1 when the eyes are open. */
  blinkStart: number;
  /** Time at which the blink in progress (including the pending second half of a double) is over. */
  blinkEnd: number;
  pendingDouble: boolean;
  nextSaccadeAt: number;
  /** Saccade offset in normalized units (microsaccade when the pointer is active). */
  idle: { x: number; y: number };
  eye: { yaw: number; pitch: number };
  head: { yaw: number; pitch: number; roll: number };
}

export interface GazeInput {
  dt: number;
  pointer: { x: number; y: number } | null;
  pointerActive: boolean;
}

export interface GazeOutput {
  state: GazeState;
  eye: { yaw: number; pitch: number };
  head: { yaw: number; pitch: number; roll: number };
  blink: number;
}

const clamp = (v: number, lo: number, hi: number) => Math.min(hi, Math.max(lo, v));

/** 0 open .. 1 closed. Closes fast (ease-in), opens slower (ease-out). `d` is seconds since the blink began. */
export function blinkCurve(d: number): number {
  if (d <= 0 || d >= BLINK_TOTAL) return 0;
  if (d < CLOSE_S) {
    const x = d / CLOSE_S;
    return x * x;
  }
  const x = (d - CLOSE_S) / OPEN_S;
  return (1 - x) * (1 - x);
}

/** Deterministic per seed. The initial schedule is drawn here so a dt=0 step never draws. */
export function initGaze(seed: number): GazeState {
  const r = mulberry32(seed);
  return {
    t: 0,
    nextBlinkAt: BLINK_MIN + r() * BLINK_SPREAD,
    blinkStart: -1,
    blinkEnd: 0,
    pendingDouble: false,
    nextSaccadeAt: 1.2 + r() * 2.3,
    idle: { x: 0, y: 0 },
    eye: { yaw: 0, pitch: 0 },
    head: { yaw: 0, pitch: 0, roll: 0 },
  };
}

export function stepGaze(s: GazeState, input: GazeInput, rand: () => number): GazeOutput {
  const { dt } = input;
  const pointer = input.pointerActive ? input.pointer : null;
  const px = pointer ? clamp(pointer.x, -1, 1) : 0;
  const py = pointer ? clamp(pointer.y, -1, 1) : 0;

  if (!(dt > 0)) {
    return { state: s, eye: s.eye, head: s.head, blink: s.blinkStart < 0 ? 0 : blinkCurve(s.t - s.blinkStart) };
  }

  const t = s.t + dt;
  let { nextBlinkAt, blinkStart, blinkEnd, pendingDouble, nextSaccadeAt } = s;
  let idleX = s.idle.x;
  let idleY = s.idle.y;

  // With the pointer on screen the large idle offset must not linger: only microsaccades remain.
  if (pointer) {
    idleX = clamp(idleX, -MICRO_RANGE, MICRO_RANGE);
    idleY = clamp(idleY, -MICRO_RANGE, MICRO_RANGE);
  }

  // Blink in progress: second half of a double blink, or end of the blink.
  if (blinkStart >= 0) {
    if (pendingDouble && t >= blinkStart + DOUBLE_GAP) {
      blinkStart += DOUBLE_GAP;
      pendingDouble = false;
    } else if (!pendingDouble && t - blinkStart >= BLINK_TOTAL) {
      blinkStart = -1;
    }
  }

  // Scheduled blinks and saccades are handled in the order of their own times, so the draws from `rand` happen
  // in the same order whatever the frame rate.
  for (;;) {
    const blinkDue = blinkStart < 0 && t >= nextBlinkAt;
    const saccadeDue = t >= nextSaccadeAt;
    if (!blinkDue && !saccadeDue) break;

    if (blinkDue && (!saccadeDue || nextBlinkAt <= nextSaccadeAt)) {
      blinkStart = nextBlinkAt;
      pendingDouble = rand() < DOUBLE_CHANCE;
      blinkEnd = blinkStart + (pendingDouble ? DOUBLE_GAP : 0) + BLINK_TOTAL;
      nextBlinkAt = blinkStart + BLINK_MIN + rand() * BLINK_SPREAD;
      continue;
    }

    // Saccade (or microsaccade). Scheduled from its own previous time so it does not depend on the frame rate.
    const at = nextSaccadeAt;
    if (pointer) {
      idleX = (rand() * 2 - 1) * MICRO_RANGE;
      idleY = (rand() * 2 - 1) * MICRO_RANGE;
      nextSaccadeAt = at + 0.8 + rand() * 1.2;
    } else {
      const back = rand() < IDLE_RETURN_CHANCE;
      const nx = back ? 0 : (rand() * 2 - 1) * IDLE_SACCADE_RANGE;
      const ny = back ? 0 : (rand() * 2 - 1) * IDLE_SACCADE_RANGE;
      const amp = Math.max(Math.abs(nx - idleX), Math.abs(ny - idleY));
      idleX = nx;
      idleY = ny;
      nextSaccadeAt = at + 1.2 + rand() * 2.3;
      if (amp > SACCADE_BLINK_AMP && at >= blinkEnd && nextBlinkAt - at > 0.4 && rand() < SACCADE_BLINK_CHANCE) {
        blinkStart = at;
        blinkEnd = at + BLINK_TOTAL;
        pendingDouble = false;
      }
    }
  }

  // Eye follows the gaze (pointer plus saccade offset); the head follows part of it, slower.
  const gx = clamp(px + idleX, -1, 1);
  const gy = clamp(py + idleY, -1, 1);
  const eyeYaw = clamp(dampStep(s.eye.yaw, gx * MAX_PUPIL, dt, EYE_HALF_LIFE), -MAX_PUPIL, MAX_PUPIL);
  const eyePitch = clamp(dampStep(s.eye.pitch, -gy * MAX_PUPIL, dt, EYE_HALF_LIFE), -MAX_PUPIL, MAX_PUPIL);

  const base = headRotationAt(px, py, t);
  const headYaw = clamp(
    dampStep(s.head.yaw, base.yaw + HEAD_EYE_SHARE * idleX * MAX_PUPIL, dt, HEAD_HALF_LIFE),
    -MAX_YAW,
    MAX_YAW,
  );
  const headPitch = clamp(
    dampStep(s.head.pitch, base.pitch - HEAD_EYE_SHARE * idleY * MAX_PUPIL, dt, HEAD_HALF_LIFE),
    -MAX_PITCH,
    MAX_PITCH,
  );
  // Gain 0.2: MAX_YAW (12 deg) gives 2.4 deg plus ~1.15 deg of drift, under MAX_ROLL (4 deg), so it never saturates.
  const roll = clamp(-headYaw * 0.2 + 0.02 * Math.sin(t * 0.37), -MAX_ROLL, MAX_ROLL);

  const eye = { yaw: eyeYaw, pitch: eyePitch };
  const head = { yaw: headYaw, pitch: headPitch, roll };
  const state: GazeState = {
    t,
    nextBlinkAt,
    blinkStart,
    blinkEnd,
    pendingDouble,
    nextSaccadeAt,
    idle: { x: idleX, y: idleY },
    eye,
    head,
  };
  return { state, eye, head, blink: blinkStart < 0 ? 0 : blinkCurve(t - blinkStart) };
}
