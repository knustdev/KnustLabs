import { describe, expect, it } from 'vitest';
import { yearlyHours } from './yearlyHours';

describe('yearlyHours', () => {
  it('multiplies weekly hours by 52, with comma or dot', () => {
    expect(yearlyHours('10')).toBe(520);
    expect(yearlyHours('2,5')).toBe(130);
    expect(yearlyHours('2.5')).toBe(130);
    expect(yearlyHours(' 168 ')).toBe(8736);
    expect(yearlyHours('0,5')).toBe(26);
  });

  it('returns null when empty, invalid, not positive or over a week', () => {
    for (const raw of ['', '   ', 'abc', '10h', '1,2,3', '0', '0,0', '-4', '168,5', '1000', 'Infinity', '1e3', '0x10']) {
      expect(yearlyHours(raw), raw).toBeNull();
    }
  });
});
