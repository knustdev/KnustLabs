import { describe, expect, it } from 'vitest';
import { pickActiveSection, scrollProgress } from './scroll';

describe('scrollProgress', () => {
  it('maps scroll position to 0..1', () => {
    expect(scrollProgress(0, 1000)).toBe(0);
    expect(scrollProgress(500, 1000)).toBe(0.5);
    expect(scrollProgress(1000, 1000)).toBe(1);
  });

  it('clamps out-of-range scroll values', () => {
    expect(scrollProgress(-50, 1000)).toBe(0);
    expect(scrollProgress(2000, 1000)).toBe(1);
  });

  it('returns 0 when there is nothing to scroll', () => {
    expect(scrollProgress(0, 0)).toBe(0);
    expect(scrollProgress(120, 0)).toBe(0);
    expect(scrollProgress(120, -10)).toBe(0);
  });
});

describe('pickActiveSection', () => {
  it('picks the entry with the highest ratio', () => {
    const id = pickActiveSection(
      [
        { id: 'produto', ratio: 0.2, top: 100 },
        { id: 'recursos', ratio: 0.7, top: 900 },
        { id: 'faq', ratio: 0.1, top: -300 },
      ],
      null,
    );
    expect(id).toBe('recursos');
  });

  it('breaks ratio ties by the smallest top', () => {
    const id = pickActiveSection(
      [
        { id: 'a', ratio: 0.5, top: 300 },
        { id: 'b', ratio: 0.5, top: 40 },
        { id: 'c', ratio: 0.5, top: 120 },
      ],
      'a',
    );
    expect(id).toBe('b');
  });

  it('keeps current when entries are empty', () => {
    expect(pickActiveSection([], 'faq')).toBe('faq');
    expect(pickActiveSection([], null)).toBeNull();
  });
});
