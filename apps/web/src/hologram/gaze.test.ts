import { describe, expect, it } from 'vitest';
import { MAX_PUPIL } from './facePoints';
import { MAX_ROLL, blinkCurve, initGaze, stepGaze, type GazeState } from './gaze';
import { MAX_PITCH, MAX_YAW } from './holoMath';
import { mulberry32 } from './rng';

interface RunOpts {
  seed?: number;
  fps?: number;
  seconds: number;
  pointer?: { x: number; y: number } | null;
  active?: boolean;
  onStep?: (state: GazeState, blink: number) => void;
}

function run(opts: RunOpts): GazeState {
  const seed = opts.seed ?? 1;
  const rand = mulberry32(seed);
  let s = initGaze(seed);
  const dt = 1 / (opts.fps ?? 60);
  const steps = Math.round(opts.seconds / dt);
  for (let i = 0; i < steps; i++) {
    const out = stepGaze(s, { dt, pointer: opts.pointer ?? null, pointerActive: opts.active ?? false }, rand);
    s = out.state;
    opts.onStep?.(s, out.blink);
  }
  return s;
}

describe('blinkCurve', () => {
  it('is 0 at the ends and peaks near 1', () => {
    expect(blinkCurve(0)).toBe(0);
    expect(blinkCurve(0.2)).toBe(0);
    expect(blinkCurve(-1)).toBe(0);
    expect(blinkCurve(0.07)).toBeCloseTo(1, 5);
    for (let d = 0; d < 0.2; d += 0.005) {
      expect(blinkCurve(d)).toBeGreaterThanOrEqual(0);
      expect(blinkCurve(d)).toBeLessThanOrEqual(1);
    }
  });

  it('closes faster than it opens', () => {
    let peak = 0;
    for (let d = 0; d < 0.2; d += 0.001) if (blinkCurve(d) > blinkCurve(peak)) peak = d;
    expect(peak).toBeLessThan(0.1);
    expect(blinkCurve(0.035)).toBeLessThan(blinkCurve(0.07));
    expect(blinkCurve(0.07 + 0.035)).toBeGreaterThan(0.3);
  });
});

describe('stepGaze blink schedule', () => {
  it('keeps 2.5..6s between scheduled blinks and double blinks ~15%', () => {
    const starts: number[] = [];
    let last = -1;
    run({
      seed: 7,
      seconds: 12000,
      fps: 20,
      pointer: { x: 0, y: 0 },
      active: true,
      onStep: (s) => {
        if (s.blinkStart !== last) {
          if (s.blinkStart >= 0) starts.push(s.blinkStart);
          last = s.blinkStart;
        }
      },
    });
    const firsts: number[] = [];
    let doubles = 0;
    for (const t of starts) {
      const prev = firsts[firsts.length - 1];
      if (prev !== undefined && t - prev < 0.5) doubles++;
      else firsts.push(t);
    }
    for (let i = 1; i < firsts.length; i++) {
      const gap = (firsts[i] as number) - (firsts[i - 1] as number);
      expect(gap).toBeGreaterThanOrEqual(2.5 - 1e-6);
      expect(gap).toBeLessThanOrEqual(6 + 1e-6);
    }
    expect(firsts.length).toBeGreaterThan(1500);
    expect(doubles / firsts.length).toBeGreaterThan(0.1);
    expect(doubles / firsts.length).toBeLessThan(0.2);
  });
});

describe('stepGaze determinism and limits', () => {
  it('same seed gives same sequence, different seed differs', () => {
    expect(run({ seed: 3, seconds: 10 })).toEqual(run({ seed: 3, seconds: 10 }));
    expect(run({ seed: 3, seconds: 10 })).not.toEqual(run({ seed: 4, seconds: 10 }));
  });

  it('keeps eye, head and roll inside the limits for any pointer', () => {
    const corners = [
      { x: 1, y: 1 },
      { x: -1, y: -1 },
      { x: 9, y: -9 },
      { x: 0, y: 0 },
    ];
    for (const pointer of corners) {
      run({
        seconds: 20,
        pointer,
        active: true,
        onStep: (s) => {
          expect(Math.abs(s.eye.yaw)).toBeLessThanOrEqual(MAX_PUPIL + 1e-9);
          expect(Math.abs(s.eye.pitch)).toBeLessThanOrEqual(MAX_PUPIL + 1e-9);
          expect(Math.abs(s.head.yaw)).toBeLessThanOrEqual(MAX_YAW + 1e-9);
          expect(Math.abs(s.head.pitch)).toBeLessThanOrEqual(MAX_PITCH + 1e-9);
          expect(Math.abs(s.head.roll)).toBeLessThanOrEqual(MAX_ROLL + 1e-9);
        },
      });
    }
    run({
      seconds: 30,
      onStep: (s) => {
        expect(Math.abs(s.eye.yaw)).toBeLessThanOrEqual(MAX_PUPIL + 1e-9);
        expect(Math.abs(s.head.roll)).toBeLessThanOrEqual(MAX_ROLL + 1e-9);
      },
    });
  });

  it('dt=0 is neutral, closed-free and draws nothing', () => {
    let draws = 0;
    const rand = () => {
      draws++;
      return 0.5;
    };
    const s0 = initGaze(5);
    const out = stepGaze(s0, { dt: 0, pointer: { x: 1, y: 1 }, pointerActive: true }, rand);
    expect(draws).toBe(0);
    expect(out.blink).toBe(0);
    expect(out.eye).toEqual({ yaw: 0, pitch: 0 });
    expect(out.head).toEqual({ yaw: 0, pitch: 0, roll: 0 });
  });
});

describe('stepGaze pointer', () => {
  it('active pointer: eye converges to it within microsaccade range', () => {
    const s = run({ seconds: 4, pointer: { x: 0.5, y: -0.5 }, active: true });
    expect(s.eye.yaw / MAX_PUPIL).toBeCloseTo(0.5, 1);
    expect(Math.abs(s.eye.yaw / MAX_PUPIL - 0.5)).toBeLessThan(0.05);
    expect(Math.abs(s.eye.pitch / MAX_PUPIL - 0.5)).toBeLessThan(0.05);
  });

  it('inactive pointer: idle saccades move the eye', () => {
    let moved = false;
    run({
      seconds: 8,
      pointer: { x: 0, y: 0 },
      active: false,
      onStep: (s) => {
        if (Math.abs(s.eye.yaw) > 0.02) moved = true;
      },
    });
    expect(moved).toBe(true);
  });
});

interface BlinkLog {
  scheduled: number[];
  double: number[];
  saccade: number[];
  overlaps: number;
}

/** Runs with the pointer inactive and classifies every blink start by where it came from. */
function logBlinks(seed: number, fps: number, seconds: number): BlinkLog {
  const rand = mulberry32(seed);
  const log: BlinkLog = { scheduled: [], double: [], saccade: [], overlaps: 0 };
  let s = initGaze(seed);
  const dt = 1 / fps;
  for (let i = 0, n = Math.round(seconds * fps); i < n; i++) {
    const prev = s;
    s = stepGaze(s, { dt, pointer: null, pointerActive: false }, rand).state;
    if (s.blinkStart < 0 || s.blinkStart === prev.blinkStart) continue;
    if (prev.pendingDouble && !s.pendingDouble && Math.abs(s.blinkStart - (prev.blinkStart + 0.22)) < 1e-9) {
      log.double.push(s.blinkStart);
      continue;
    }
    if (s.nextBlinkAt !== prev.nextBlinkAt) log.scheduled.push(s.blinkStart);
    else log.saccade.push(s.blinkStart);
    if (s.blinkStart < prev.blinkEnd - 1e-9) log.overlaps++;
  }
  return log;
}

describe('stepGaze saccade blinks', () => {
  it('large saccades with the pointer inactive trigger extra blinks, never overlapping another blink', () => {
    for (const fps of [20, 60]) {
      const log = logBlinks(5, fps, 2000);
      expect(log.saccade.length).toBeGreaterThan(20);
      expect(log.overlaps).toBe(0);
    }
  });

  it('blink sequence and count do not depend on the frame rate', () => {
    const a = logBlinks(11, 60, 600);
    const b = logBlinks(11, 30, 600);
    expect(a.scheduled.length).toBeGreaterThan(50);
    for (const key of ['scheduled', 'double', 'saccade'] as const) {
      expect(b[key].length).toBe(a[key].length);
      a[key].forEach((t, i) => expect(b[key][i]).toBeCloseTo(t, 6));
    }
  });
});

describe('stepGaze invalid input and pointer handover', () => {
  it('dt < 0 and NaN return the neutral state and draw nothing', () => {
    let draws = 0;
    const rand = () => {
      draws++;
      return 0.5;
    };
    const s0 = initGaze(5);
    for (const dt of [-0.5, Number.NaN]) {
      const out = stepGaze(s0, { dt, pointer: { x: 1, y: 1 }, pointerActive: true }, rand);
      expect(out.state).toBe(s0);
      expect(out.blink).toBe(0);
      expect(out.eye).toEqual({ yaw: 0, pitch: 0 });
      expect(out.head).toEqual({ yaw: 0, pitch: 0, roll: 0 });
    }
    expect(draws).toBe(0);
  });

  it('clamps a large idle offset to the microsaccade range once the pointer is active', () => {
    const rand = mulberry32(2);
    let s = initGaze(2);
    for (let i = 0; i < 60 * 600 && Math.hypot(s.idle.x, s.idle.y) < 0.3; i++) {
      s = stepGaze(s, { dt: 1 / 60, pointer: null, pointerActive: false }, rand).state;
    }
    expect(Math.hypot(s.idle.x, s.idle.y)).toBeGreaterThanOrEqual(0.3);
    const out = stepGaze(s, { dt: 1 / 60, pointer: { x: 0, y: 0 }, pointerActive: true }, rand);
    expect(Math.abs(out.state.idle.x)).toBeLessThanOrEqual(0.04 + 1e-12);
    expect(Math.abs(out.state.idle.y)).toBeLessThanOrEqual(0.04 + 1e-12);
  });

  it('roll keeps headroom under MAX_ROLL at maximum yaw', () => {
    let maxRoll = 0;
    run({
      seconds: 60,
      pointer: { x: 1, y: 0 },
      active: true,
      onStep: (s) => {
        maxRoll = Math.max(maxRoll, Math.abs(s.head.roll));
      },
    });
    expect(maxRoll).toBeLessThan(MAX_ROLL - 1e-3);
  });
});

describe('stepGaze frame-rate independence', () => {
  it('60fps and 30fps end close to each other after 5s', () => {
    const a = run({ seed: 11, seconds: 5, fps: 60 });
    const b = run({ seed: 11, seconds: 5, fps: 30 });
    expect(Math.abs(a.eye.yaw - b.eye.yaw)).toBeLessThan(0.05);
    expect(Math.abs(a.eye.pitch - b.eye.pitch)).toBeLessThan(0.05);
    expect(Math.abs(a.head.yaw - b.head.yaw)).toBeLessThan(0.02);
    expect(a.nextBlinkAt).toBeCloseTo(b.nextBlinkAt, 6);
  });

  it('60fps and 30fps with the pointer inactive agree on the blink schedule', () => {
    const a = run({ seed: 11, seconds: 120, fps: 60 });
    const b = run({ seed: 11, seconds: 120, fps: 30 });
    expect(a.nextBlinkAt).toBeCloseTo(b.nextBlinkAt, 6);
    expect(a.nextSaccadeAt).toBeCloseTo(b.nextSaccadeAt, 6);
  });
});
