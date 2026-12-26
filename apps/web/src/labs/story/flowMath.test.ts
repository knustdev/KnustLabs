import { describe, expect, it } from 'vitest';
import { buildSeeds, chapterState, LANES } from './flowMath';

describe('chapterState', () => {
  it('hits the four anchors', () => {
    expect(chapterState(0)).toEqual({ chaos: 0.5, core: 0.7, order: 0.6 });
    expect(chapterState(1)).toEqual({ chaos: 1, core: 0.15, order: 0 });
    expect(chapterState(2)).toEqual({ chaos: 0.4, core: 1, order: 0.6 });
    expect(chapterState(3)).toEqual({ chaos: 0.1, core: 0.6, order: 1 });
  });
  it('clamps outside [0, 3] and treats NaN as the hero', () => {
    expect(chapterState(-2)).toEqual(chapterState(0));
    expect(chapterState(9)).toEqual(chapterState(3));
    expect(chapterState(Number.NaN)).toEqual(chapterState(0));
  });
  it('moves monotonically between anchors', () => {
    const mid = chapterState(0.5);
    expect(mid.chaos).toBeGreaterThan(0.5);
    expect(mid.chaos).toBeLessThan(1);
    expect(mid.order).toBeLessThan(0.6);
  });
});

describe('buildSeeds', () => {
  const seeds = buildSeeds(500, 7);
  it('is deterministic per seed', () => {
    expect(buildSeeds(500, 7)).toEqual(seeds);
    expect(buildSeeds(500, 8)).not.toEqual(seeds);
  });
  it('a smaller budget is a prefix, so setDrawRange keeps the same distribution', () => {
    expect(buildSeeds(100, 7)).toEqual(seeds.slice(0, 400));
  });
  it('holds phase, lane, speed and dispersion in range', () => {
    const lanes = new Set<number>();
    for (let i = 0; i < seeds.length; i += 4) {
      const [phase, lane, speed, spread] = seeds.subarray(i, i + 4);
      for (const v of [phase!, speed!, spread!]) expect(v >= 0 && v < 1).toBe(true);
      expect(Number.isInteger(lane)).toBe(true);
      lanes.add(lane!);
    }
    expect([...lanes].sort()).toEqual(Array.from({ length: LANES }, (_, i) => i));
  });
});
