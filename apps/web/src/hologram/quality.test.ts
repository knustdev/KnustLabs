import { describe, expect, it } from 'vitest';
import { MAX_PARTICLES, chooseQuality, createFpsGovernor, lowerTier, qualityForTier } from './quality';

describe('chooseQuality', () => {
  it('desktop with many cores is high', () => {
    const q = chooseQuality({ width: 1440, dpr: 2, cores: 12 });
    expect(q.tier).toBe('high');
    expect(q.particles).toBeLessThanOrEqual(6000);
    expect(q.particles).toBe(6000);
  });

  it('desktop with unknown cores and no saveData is high', () => {
    expect(chooseQuality({ width: 1280, dpr: 1 }).tier).toBe('high');
  });

  it('tablet width is medium', () => {
    const q = chooseQuality({ width: 800, dpr: 2, cores: 8 });
    expect(q.tier).toBe('medium');
    expect(q.particles).toBe(3000);
  });

  it('desktop with 4-7 cores is medium', () => {
    expect(chooseQuality({ width: 1600, dpr: 1, cores: 4 }).tier).toBe('medium');
    expect(chooseQuality({ width: 1600, dpr: 1, cores: 7 }).tier).toBe('medium');
  });

  it('mobile, saveData or low memory is low with reduced orbit and dpr cap', () => {
    const hi = chooseQuality({ width: 1600, dpr: 2, cores: 12 });
    for (const q of [
      chooseQuality({ width: 390, dpr: 3, cores: 8 }),
      chooseQuality({ width: 1600, dpr: 2, cores: 12, saveData: true }),
      chooseQuality({ width: 1600, dpr: 2, cores: 12, memoryGB: 2 }),
    ]) {
      expect(q.tier).toBe('low');
      expect(q.particles).toBe(1200);
      expect(q.orbit).toBeLessThan(hi.orbit);
      expect(q.dprCap).toBeGreaterThanOrEqual(1);
      expect(q.dprCap).toBeLessThanOrEqual(1.5);
    }
  });

  it('never exceeds hard particle limit', () => {
    for (const w of [300, 700, 1100, 4000]) {
      expect(chooseQuality({ width: w, dpr: 2, cores: 64, memoryGB: 32 }).particles).toBeLessThanOrEqual(MAX_PARTICLES);
    }
  });

  it('lowerTier only descends', () => {
    expect(lowerTier('high')).toBe('medium');
    expect(lowerTier('medium')).toBe('low');
    expect(lowerTier('low')).toBe('low');
  });
});

describe('createFpsGovernor', () => {
  const make = () => createFpsGovernor({ targetFps: 60, windowFrames: 10, cooldownMs: 2000 });

  it('stays none with healthy frames', () => {
    const g = make();
    let t = 0;
    for (let i = 0; i < 100; i++) { t += 16; expect(g.push(16, t)).toBe('none'); }
  });

  it('goes down after a full window of slow frames', () => {
    const g = make();
    let t = 0;
    const out: string[] = [];
    for (let i = 0; i < 10; i++) { t += 40; out.push(g.push(40, t)); }
    expect(out.slice(0, 9).every((o) => o === 'none')).toBe(true);
    expect(out[9]).toBe('down');
  });

  it('respects cooldown and measures again afterwards', () => {
    const g = make();
    let t = 0;
    for (let i = 0; i < 10; i++) { t += 40; g.push(40, t); }
    // inside cooldown: no further down even if slow
    let downs = 0;
    for (let i = 0; i < 20 && t < 1500; i++) { t += 40; if (g.push(40, t) === 'down') downs++; }
    expect(downs).toBe(0);
    t = 3000;
    const after: string[] = [];
    for (let i = 0; i < 10; i++) { t += 40; after.push(g.push(40, t)); }
    expect(after[9]).toBe('down');
  });

  it('45 fps target under 60 Hz vsync (raw rAF delta 16.7 ms) never goes down', () => {
    const g = createFpsGovernor({ targetFps: 45, windowFrames: 10, cooldownMs: 2000 });
    let t = 0;
    for (let i = 0; i < 100; i++) { t += 16.7; expect(g.push(16.7, t)).toBe('none'); }
  });

  it('45 fps target with really slow frames (40 ms) goes down', () => {
    const g = createFpsGovernor({ targetFps: 45, windowFrames: 10, cooldownMs: 2000 });
    let t = 0;
    const out: string[] = [];
    for (let i = 0; i < 10; i++) { t += 40; out.push(g.push(40, t)); }
    expect(out[9]).toBe('down');
  });

  it('never emits up', () => {
    const g = make();
    let t = 0;
    for (let i = 0; i < 200; i++) { t += 8; expect(g.push(8, t)).not.toBe('up'); }
  });

  it('ignores a single spike', () => {
    const g = make();
    let t = 0;
    for (let i = 0; i < 30; i++) { t += i === 5 ? 200 : 16; expect(g.push(i === 5 ? 200 : 16, t)).toBe('none'); }
  });
});

describe('tier exposure', () => {
  it('lower tiers brighten, high stays neutral', () => {
    expect(qualityForTier('high').exposure).toBe(1);
    expect(qualityForTier('medium').exposure).toBeGreaterThan(1);
    expect(qualityForTier('low').exposure).toBeGreaterThan(qualityForTier('medium').exposure);
  });
});
