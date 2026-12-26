import { describe, expect, it } from 'vitest';
import { sectionProgress, writeProgress } from './useScrollProgress';

describe('sectionProgress', () => {
  it('goes from 0 to 1 and clamps', () => {
    expect(sectionProgress(1000, 800)).toBe(0);
    expect(sectionProgress(800, 800)).toBe(0);
    expect(sectionProgress(560, 800)).toBeCloseTo(0.5);
    expect(sectionProgress(0, 800)).toBe(1);
    expect(sectionProgress(100, 0)).toBe(1);
  });
});

describe('writeProgress', () => {
  it('touches the style only when the value changes', () => {
    const writes: string[] = [];
    const el = { dataset: {}, style: { setProperty: (_: string, v: string) => writes.push(v) } } as unknown as HTMLElement;
    for (const p of [0, 0, 0.5, 0.50001, 1, 1]) writeProgress(el, p);
    expect(writes).toEqual(['0.000', '0.500', '1.000']);
  });
});
