import { describe, expect, it } from 'vitest';
import { readTheme, resolveTheme, saveTheme } from './theme';

const throwing = {
  getItem: (): string | null => {
    throw new Error('blocked');
  },
  setItem: (): void => {
    throw new Error('blocked');
  },
};

describe('theme storage', () => {
  it('reads a saved theme', () => {
    expect(readTheme({ getItem: () => 'light', setItem: () => {} })).toBe('light');
  });

  it('falls back to light when getItem throws', () => {
    expect(readTheme(throwing)).toBe('light');
  });

  it('does not throw when setItem throws', () => {
    expect(() => saveTheme(throwing, 'light')).not.toThrow();
  });
});

describe('resolveTheme', () => {
  it('defaults to light when nothing is saved', () => {
    expect(resolveTheme(null)).toBe('light');
  });

  it('keeps a saved light theme', () => {
    expect(resolveTheme('light')).toBe('light');
  });

  it('keeps a saved dark theme', () => {
    expect(resolveTheme('dark')).toBe('dark');
  });

  it('falls back to light for invalid values', () => {
    expect(resolveTheme('xyz')).toBe('light');
  });
});
