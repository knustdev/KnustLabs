import { describe, expect, it } from 'vitest';
import { OPENING_MS, OPENING_SEEN_KEY, hasSeenOpening, markOpeningSeen, shouldShowOpening } from './opening';

const base = { reducedMotion: false, webgl: true, seen: false, hash: '' };

describe('shouldShowOpening', () => {
  it('shows on a first visit with motion, WebGL and no hash', () => {
    expect(shouldShowOpening(base)).toBe(true);
  });

  it('skips when the visitor already saw it', () => {
    expect(shouldShowOpening({ ...base, seen: true })).toBe(false);
  });

  it('skips with reduced motion', () => {
    expect(shouldShowOpening({ ...base, reducedMotion: true })).toBe(false);
  });

  it('skips without WebGL', () => {
    expect(shouldShowOpening({ ...base, webgl: false })).toBe(false);
  });

  it('skips when the URL has a hash, so direct section links land on content', () => {
    expect(shouldShowOpening({ ...base, hash: '#servicos' })).toBe(false);
  });
});

describe('opening storage', () => {
  it('uses its own key and a fixed 2500 ms timer', () => {
    expect(OPENING_SEEN_KEY).toBe('knust-labs-opening-seen');
    expect(OPENING_MS).toBe(2500);
  });

  it('reads the seen flag and treats blocked storage as not seen', () => {
    const store = new Map<string, string>();
    const source = () => ({
      getItem: (k: string) => store.get(k) ?? null,
      setItem: (k: string, v: string) => void store.set(k, v),
    });
    expect(hasSeenOpening(source)).toBe(false);
    markOpeningSeen(source);
    expect(store.get(OPENING_SEEN_KEY)).toBe('1');
    expect(hasSeenOpening(source)).toBe(true);
    const blocked = () => {
      throw new DOMException('blocked', 'SecurityError');
    };
    expect(hasSeenOpening(blocked)).toBe(false);
    expect(() => markOpeningSeen(blocked)).not.toThrow();
  });
});
