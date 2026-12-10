import { describe, expect, it } from 'vitest';
import {
  clampDpr,
  isLand,
  landPoints,
  latLonToVec3,
  orbitPoints,
  pointBudget,
  shouldRunGlobe,
} from './globeMath';

const norm = (x: number, y: number, z: number) => Math.hypot(x, y, z);

describe('latLonToVec3', () => {
  it('places poles on the y axis', () => {
    const n = latLonToVec3(90, 0);
    expect(n.y).toBeCloseTo(1);
    expect(n.x).toBeCloseTo(0);
    expect(latLonToVec3(-90, 33).y).toBeCloseTo(-1);
  });
  it('scales by radius', () => {
    const v = latLonToVec3(40, -70, 2.5);
    expect(norm(v.x, v.y, v.z)).toBeCloseTo(2.5);
  });
});

describe('landmask', () => {
  it('knows major land and ocean', () => {
    expect(isLand(23, 10)).toBe(true); // Sahara
    expect(isLand(-10, -50)).toBe(true); // Brazil
    expect(isLand(-25, 135)).toBe(true); // Australia
    expect(isLand(45, -100)).toBe(true); // North America
    expect(isLand(0, -150)).toBe(false); // Pacific
    expect(isLand(0, -30)).toBe(false); // Atlantic
    expect(isLand(-20, 80)).toBe(false); // Indian Ocean
  });
});

describe('landPoints', () => {
  it('is deterministic and returns count xyz triples', () => {
    const a = landPoints(500);
    const b = landPoints(500);
    expect(a).toBeInstanceOf(Float32Array);
    expect(a.length).toBe(500 * 3);
    expect(Array.from(a)).toEqual(Array.from(b));
  });
  it('has unit norm and sits on land', () => {
    const p = landPoints(400, 2);
    for (let i = 0; i < p.length; i += 3) {
      const x = p[i]!;
      const y = p[i + 1]!;
      const z = p[i + 2]!;
      expect(norm(x, y, z)).toBeCloseTo(2, 4);
      const lat = (Math.asin(y / 2) * 180) / Math.PI;
      const lon = (Math.atan2(x, z) * 180) / Math.PI;
      expect(isLand(lat, lon)).toBe(true);
    }
  });
});

describe('orbitPoints', () => {
  it('lies on a circle of given radius with segments points', () => {
    const o = orbitPoints(1.4, 0.5, 64);
    expect(o.length).toBe(64 * 3);
    for (let i = 0; i < o.length; i += 3) {
      expect(norm(o[i]!, o[i + 1]!, o[i + 2]!)).toBeCloseTo(1.4, 4);
    }
  });
  it('tilts the plane', () => {
    const o = orbitPoints(1, Math.PI / 2, 4);
    expect(o[1]).toBeCloseTo(0); // first point (1,0,0)
    expect(Math.abs(o[4]!)).toBeCloseTo(1); // quarter turn goes up
  });
});

describe('clampDpr', () => {
  it('caps at 1.5 on high', () => {
    expect(clampDpr(3, 'high')).toBe(1.5);
    expect(clampDpr(1.25, 'high')).toBe(1.25);
  });
  it('caps at 1 elsewhere', () => {
    expect(clampDpr(2, 'medium')).toBe(1);
    expect(clampDpr(2, 'low')).toBe(1);
    expect(clampDpr(0.75, 'low')).toBe(0.75);
  });
});

describe('shouldRunGlobe', () => {
  it('requires webgl and no reduced motion', () => {
    expect(shouldRunGlobe({ webgl: true, reducedMotion: false })).toBe(true);
    expect(shouldRunGlobe({ webgl: false, reducedMotion: false })).toBe(false);
    expect(shouldRunGlobe({ webgl: true, reducedMotion: true })).toBe(false);
  });
});

describe('pointBudget', () => {
  it('maps tiers', () => {
    expect(pointBudget('high')).toBe(6000);
    expect(pointBudget('medium')).toBe(3000);
    expect(pointBudget('low')).toBe(1500);
  });
});
