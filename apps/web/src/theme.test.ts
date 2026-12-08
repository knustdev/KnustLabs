import { describe, expect, it } from 'vitest';
import { resolveTheme } from './theme';

describe('resolveTheme', () => {
  it('defaults to dark when nothing is saved', () => {
    expect(resolveTheme(null)).toBe('dark');
  });

  it('keeps a saved light theme', () => {
    expect(resolveTheme('light')).toBe('light');
  });

  it('keeps a saved dark theme', () => {
    expect(resolveTheme('dark')).toBe('dark');
  });

  it('falls back to dark for invalid values', () => {
    expect(resolveTheme('xyz')).toBe('dark');
  });
});
