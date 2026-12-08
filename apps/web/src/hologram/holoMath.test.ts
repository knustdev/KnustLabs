import { describe, expect, it } from 'vitest';
import { blinkAmount, blinkSchedule, dampStep, MAX_PITCH, MAX_YAW, pointerToRotation } from './holoMath';

describe('pointerToRotation', () => {
  it('clamps to limits', () => {
    const r = pointerToRotation(5, -5);
    expect(r.yaw).toBeCloseTo(MAX_YAW);
    expect(r.pitch).toBeCloseTo(MAX_PITCH);
    const s = pointerToRotation(-5, 5);
    expect(s.yaw).toBeCloseTo(-MAX_YAW);
    expect(s.pitch).toBeCloseTo(-MAX_PITCH);
  });
  it('is zero at center', () => {
    expect(pointerToRotation(0, 0)).toEqual({ yaw: 0, pitch: 0 });
  });
});

describe('dampStep', () => {
  it('halves the distance after one half-life', () => {
    expect(dampStep(0, 1, 0.5, 0.5)).toBeCloseTo(0.5);
  });
  it('converges and never overshoots', () => {
    let v = 0;
    for (let i = 0; i < 300; i++) {
      v = dampStep(v, 1, 1 / 60, 0.2);
      expect(v).toBeLessThanOrEqual(1);
    }
    expect(v).toBeCloseTo(1, 3);
  });
  it('holds on dt 0', () => {
    expect(dampStep(0.3, 1, 0, 0.2)).toBe(0.3);
  });
});

describe('blink', () => {
  it('stays within [0,1]', () => {
    for (let t = 0; t < 120; t += 0.01) {
      const a = blinkAmount(t, 42);
      expect(a).toBeGreaterThanOrEqual(0);
      expect(a).toBeLessThanOrEqual(1);
    }
  });
  it('blinks at least 2s apart', () => {
    for (const seed of [1, 42, 9999]) {
      let prev = blinkSchedule(0, seed);
      for (let slot = 1; slot < 200; slot++) {
        const s = blinkSchedule(slot * 6, seed);
        expect(s - prev).toBeGreaterThanOrEqual(2);
        prev = s;
      }
    }
  });
  it('actually closes at some point', () => {
    const s = blinkSchedule(0, 42);
    expect(blinkAmount(s + 0.08, 42)).toBeGreaterThan(0.9);
  });
});
