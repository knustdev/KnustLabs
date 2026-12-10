import { describe, expect, it } from 'vitest';
import { clamp, countAt, easeOutCubic, highestLit, nextTabIndex } from './landingUtils';

describe('landing utils', () => {
  it('clamps and eases within 0..1', () => {
    expect(clamp(5, 0, 1)).toBe(1);
    expect(clamp(-1, 0, 1)).toBe(0);
    expect(easeOutCubic(0)).toBe(0);
    expect(easeOutCubic(1)).toBe(1);
    expect(easeOutCubic(2)).toBe(1);
    expect(easeOutCubic(0.5)).toBeGreaterThan(0.5);
  });

  it('counts up to the target and never overshoots', () => {
    expect(countAt(8, 0, 900)).toBe(0);
    expect(countAt(8, 900, 900)).toBe(8);
    expect(countAt(8, 5000, 900)).toBe(8);
    expect(countAt(8, 100, 0)).toBe(8);
  });

  it('finds the highest lit step', () => {
    expect(highestLit([false, false])).toBe(-1);
    expect(highestLit([true, true, false, false, false])).toBe(1);
    expect(highestLit([true, false, true])).toBe(2);
  });

  it('navigates tabs with arrows, Home and End, wrapping around', () => {
    expect(nextTabIndex('ArrowRight', 2, 3)).toBe(0);
    expect(nextTabIndex('ArrowLeft', 0, 3)).toBe(2);
    expect(nextTabIndex('Home', 2, 3)).toBe(0);
    expect(nextTabIndex('End', 0, 3)).toBe(2);
    expect(nextTabIndex('a', 0, 3)).toBeNull();
    expect(nextTabIndex('ArrowRight', 0, 0)).toBeNull();
  });
});
