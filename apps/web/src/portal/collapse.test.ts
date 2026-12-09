import { expect, test } from 'vitest';
import { COLLAPSE_KEY, readCollapsed, writeCollapsed } from './collapse';

const memory = () => {
  const m = new Map<string, string>();
  return { getItem: (k: string) => m.get(k) ?? null, setItem: (k: string, v: string) => void m.set(k, v) };
};

test('persists and reads the collapsed state', () => {
  const s = memory();
  expect(readCollapsed(s)).toBe(false);
  writeCollapsed(true, s);
  expect(s.getItem(COLLAPSE_KEY)).toBe('1');
  expect(readCollapsed(s)).toBe(true);
  writeCollapsed(false, s);
  expect(readCollapsed(s)).toBe(false);
});

test('storage errors fall back to expanded without throwing', () => {
  const broken = {
    getItem: () => {
      throw new Error('denied');
    },
    setItem: () => {
      throw new Error('denied');
    },
  };
  expect(readCollapsed(broken)).toBe(false);
  expect(() => writeCollapsed(true, broken)).not.toThrow();
});
