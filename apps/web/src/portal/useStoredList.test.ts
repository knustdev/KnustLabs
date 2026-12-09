import { afterEach, describe, expect, it, vi } from 'vitest';
import { readStoredList, writeStoredList } from './useStoredList';

const store = (impl: Partial<Storage>) => vi.stubGlobal('localStorage', impl);
afterEach(() => vi.unstubAllGlobals());

describe('stored list', () => {
  it('filters non-strings and tolerates bad JSON', () => {
    store({ getItem: () => '["a",1,"b"]' });
    expect(readStoredList('k')).toEqual(['a', 'b']);
    store({ getItem: () => '{bad' });
    expect(readStoredList('k')).toEqual([]);
    store({ getItem: () => '{"a":1}' });
    expect(readStoredList('k')).toEqual([]);
  });
  it('returns [] when storage throws', () => {
    store({ getItem: () => { throw new Error('blocked'); } });
    expect(readStoredList('k')).toEqual([]);
  });
  it('write swallows storage errors and persists JSON', () => {
    const setItem = vi.fn();
    store({ setItem });
    writeStoredList('k', ['x']);
    expect(setItem).toHaveBeenCalledWith('k', '["x"]');
    store({ setItem: () => { throw new Error('quota'); } });
    expect(() => writeStoredList('k', ['x'])).not.toThrow();
  });
});
