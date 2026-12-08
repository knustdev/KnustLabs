import { describe, expect, it } from 'vitest';
import { generateOrbitParticles } from './orbit';

describe('generateOrbitParticles', () => {
  it('returns count particles, deterministic by seed', () => {
    const a = generateOrbitParticles(300, 9);
    const b = generateOrbitParticles(300, 9);
    expect(a.positions.length).toBe(900);
    expect(a.speed.length).toBe(300);
    expect(Array.from(a.positions)).toEqual(Array.from(b.positions));
    expect(Array.from(a.speed)).toEqual(Array.from(b.speed));
    expect(Array.from(generateOrbitParticles(300, 10).positions)).not.toEqual(Array.from(a.positions));
  });

  it('is finite, bounded, with nonzero speeds', () => {
    const o = generateOrbitParticles(500, 1);
    for (const v of o.positions) {
      expect(Number.isFinite(v)).toBe(true);
      expect(Math.abs(v)).toBeLessThan(2.5);
    }
    for (const s of o.speed) expect(Math.abs(s)).toBeGreaterThan(0);
  });

  it('handles zero count', () => {
    expect(generateOrbitParticles(0, 1).positions.length).toBe(0);
  });
});
