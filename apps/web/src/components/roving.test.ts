import { describe, expect, it } from 'vitest';
import { rovingTarget } from './roving';

describe('rovingTarget', () => {
  it('wraps horizontally', () => {
    expect(rovingTarget('ArrowRight', 2, 3, true)).toBe(0);
    expect(rovingTarget('ArrowLeft', 0, 3, true)).toBe(2);
  });
  it('wraps vertically', () => {
    expect(rovingTarget('ArrowDown', 2, 3, false)).toBe(0);
    expect(rovingTarget('ArrowUp', 0, 3, false)).toBe(2);
  });
  it('handles Home and End', () => {
    expect(rovingTarget('Home', 2, 4, true)).toBe(0);
    expect(rovingTarget('End', 0, 4, false)).toBe(3);
  });
  it('ignores other keys and orientation mismatch', () => {
    expect(rovingTarget('a', 0, 3, true)).toBeNull();
    expect(rovingTarget('ArrowDown', 0, 3, true)).toBeNull();
    expect(rovingTarget('ArrowRight', 0, 0, true)).toBeNull();
  });
});
