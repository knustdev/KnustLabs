import { describe, expect, it } from 'vitest';
import { sectionProgress } from './useScrollProgress';

describe('sectionProgress', () => {
  it('goes from 0 to 1 and clamps', () => {
    expect(sectionProgress(1000, 800)).toBe(0);
    expect(sectionProgress(800, 800)).toBe(0);
    expect(sectionProgress(560, 800)).toBeCloseTo(0.5);
    expect(sectionProgress(0, 800)).toBe(1);
    expect(sectionProgress(100, 0)).toBe(1);
  });
});
