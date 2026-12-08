import { describe, expect, it } from 'vitest';
import { MAX_PITCH, MAX_YAW } from './holoMath';
import { MAX_PUPIL, NECK_FADE, clampGaze, eyeAnchors, revealAt, sampleCount } from './facePoints';

describe('sampleCount', () => {
  it('maps each tier to its particle budget', () => {
    expect(sampleCount('high')).toBe(6000);
    expect(sampleCount('medium')).toBe(3000);
    expect(sampleCount('low')).toBe(1200);
  });
});

describe('eyeAnchors', () => {
  it('places two level, symmetric eyes in front of the face', () => {
    const { left, right, radius } = eyeAnchors();
    expect(radius).toBeGreaterThan(0);
    expect(left[0]).toBeLessThan(0);
    expect(right[0]).toBeCloseTo(-left[0], 9);
    expect(left[1]).toBe(right[1]);
    expect(left[2]).toBe(right[2]);
    expect(left[2]).toBeGreaterThan(0);
  });

  it('keeps human eye proportion: ~1/5 of the face width apart, iris ~0.49 of the eyeball diameter', () => {
    const { left, right, radius, irisAngle } = eyeAnchors();
    // Eyeball diameter ~24 mm; the interocular centre distance ~ 2.6 eyeball diameters (63 mm).
    expect((right[0] - left[0]) / (radius * 2)).toBeGreaterThan(2.4);
    expect((right[0] - left[0]) / (radius * 2)).toBeLessThan(3);
    expect((Math.sin(irisAngle) * radius * 2) / (radius * 2)).toBeCloseTo(5.85 / 12, 5);
  });
});

describe('neck fade', () => {
  it('fades from transparent (low) to opaque (high) below the chin', () => {
    expect(NECK_FADE[0]).toBeLessThan(NECK_FADE[1]);
    expect(NECK_FADE[1]).toBeLessThan(eyeAnchors().left[1]);
  });
});

describe('clampGaze', () => {
  it('is zero at the centre', () => {
    expect(clampGaze(0, 0)).toEqual({ head: { yaw: 0, pitch: 0 }, pupil: { yaw: 0, pitch: 0 } });
  });

  it('limits the head to 12 degrees and the pupils to 20 degrees', () => {
    const g = clampGaze(9, -9);
    expect(g.head.yaw).toBeCloseTo((12 * Math.PI) / 180);
    expect(g.head.pitch).toBeCloseTo((12 * Math.PI) / 180);
    expect(g.pupil.yaw).toBeCloseTo((20 * Math.PI) / 180);
    expect(g.pupil.pitch).toBeCloseTo(MAX_PUPIL);
    expect(g.head.yaw).toBeCloseTo(MAX_YAW);
    expect(g.head.pitch).toBeCloseTo(MAX_PITCH);
  });

  it('looks down when the pointer is below centre and tolerates NaN', () => {
    expect(clampGaze(0, 1).pupil.pitch).toBeLessThan(0);
    expect(clampGaze(Number.NaN, Number.NaN).head).toEqual({ yaw: 0, pitch: 0 });
  });
});

describe('revealAt', () => {
  it('starts hidden and ends fully shown', () => {
    for (const h of [0, 0.5, 1]) {
      expect(revealAt(0, h)).toBe(0);
      expect(revealAt(1, h)).toBeCloseTo(1, 9);
    }
  });

  it('sweeps from the top of the head downwards', () => {
    expect(revealAt(0.4, 0.95)).toBeGreaterThan(revealAt(0.4, 0.5));
    expect(revealAt(0.4, 0.1)).toBe(0);
  });

  it('is monotonic in progress and clamps its inputs', () => {
    let prev = 0;
    for (let p = 0; p <= 1; p += 0.05) {
      const v = revealAt(p, 0.6);
      expect(v).toBeGreaterThanOrEqual(prev);
      prev = v;
    }
    expect(revealAt(5, 2)).toBe(1);
    expect(revealAt(-1, -1)).toBe(0);
  });
});
