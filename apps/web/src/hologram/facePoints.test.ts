import { describe, expect, it } from 'vitest';
import { generateFacePoints } from './facePoints';

const at = (a: Float32Array, i: number): number => a[i] ?? 0;

describe('generateFacePoints', () => {
  const N = 6000;
  const f = generateFacePoints(N, 11);

  it('returns exactly count points with matching buffers', () => {
    expect(f.positions.length).toBe(N * 3);
    expect(f.attrs.length).toBe(N * 2);
    expect(generateFacePoints(1234, 3).positions.length).toBe(1234 * 3);
  });

  it('is deterministic per seed and differs across seeds', () => {
    const a = generateFacePoints(500, 5);
    const b = generateFacePoints(500, 5);
    const c = generateFacePoints(500, 6);
    expect(Array.from(a.positions)).toEqual(Array.from(b.positions));
    expect(Array.from(a.attrs)).toEqual(Array.from(b.attrs));
    expect(Array.from(a.positions)).not.toEqual(Array.from(c.positions));
  });

  it('has no NaN and stays within normalized bounds', () => {
    for (let i = 0; i < N; i++) {
      const x = at(f.positions, i * 3);
      const y = at(f.positions, i * 3 + 1);
      const z = at(f.positions, i * 3 + 2);
      expect(Number.isFinite(x + y + z)).toBe(true);
      expect(Math.abs(x)).toBeLessThanOrEqual(1.05);
      expect(Math.abs(y)).toBeLessThanOrEqual(1.25);
      expect(Math.abs(z)).toBeLessThanOrEqual(1.25);
    }
    for (const v of f.attrs) expect(Number.isFinite(v)).toBe(true);
  });

  it('is roughly symmetric in x', () => {
    let pos = 0, posN = 0, neg = 0, negN = 0;
    for (let i = 0; i < N; i++) {
      const x = at(f.positions, i * 3);
      if (x > 0) { pos += x; posN++; } else if (x < 0) { neg += -x; negN++; }
    }
    expect(Math.abs(pos / posN - neg / negN)).toBeLessThan(0.05);
    expect(Math.abs(posN - negN) / N).toBeLessThan(0.06);
  });

  it('is denser at the front than the back', () => {
    let front = 0;
    for (let i = 0; i < N; i++) if (at(f.positions, i * 3 + 2) > 0) front++;
    expect(front / N).toBeGreaterThan(0.6);
  });

  it('places eyes at y>0, left x<0 and right x>0, with a marked cluster', () => {
    expect(f.eyes.left[1]).toBeGreaterThan(0);
    expect(f.eyes.right[1]).toBeGreaterThan(0);
    expect(f.eyes.left[0]).toBeLessThan(0);
    expect(f.eyes.right[0]).toBeGreaterThan(0);
    let l = 0, r = 0;
    for (let i = 0; i < N; i++) {
      if (at(f.attrs, i * 2) === 1) l++;
      if (at(f.attrs, i * 2) === 2) r++;
    }
    expect(l / N).toBeGreaterThan(0.025);
    expect(r / N).toBeGreaterThan(0.025);
    expect(l / N).toBeLessThan(0.08);
    expect(r / N).toBeLessThan(0.08);
  });

  it('uses valid regions and jitter in [0,1)', () => {
    const seen = new Set<number>();
    for (let i = 0; i < N; i++) {
      const region = at(f.attrs, i * 2);
      seen.add(region);
      expect([0, 1, 2, 3, 4]).toContain(region);
      const j = at(f.attrs, i * 2 + 1);
      expect(j).toBeGreaterThanOrEqual(0);
      expect(j).toBeLessThan(1);
    }
    expect(seen.has(0)).toBe(true);
    expect(seen.has(4)).toBe(true);
  });

  it('puts points on a surface (not filling the volume)', () => {
    // Normalized ellipsoid radius must hug 1 (thin shell), not fill the volume.
    let inner = 0;
    for (let i = 0; i < N; i++) {
      const x = at(f.positions, i * 3), y = at(f.positions, i * 3 + 1), z = at(f.positions, i * 3 + 2);
      if (Math.hypot(x / 0.75, y / 1.1, z / 0.85) < 0.5) inner++;
    }
    expect(inner / N).toBeLessThan(0.03);
  });
});
