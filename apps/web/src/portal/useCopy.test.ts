import { afterEach, describe, expect, it, vi } from 'vitest';
import { copyText } from './useCopy';

afterEach(() => vi.unstubAllGlobals());

describe('copyText', () => {
  it('returns true when the clipboard accepts', async () => {
    const writeText = vi.fn().mockResolvedValue(undefined);
    vi.stubGlobal('navigator', { clipboard: { writeText } });
    expect(await copyText('abc')).toBe(true);
    expect(writeText).toHaveBeenCalledWith('abc');
  });
  it('returns false when the clipboard rejects', async () => {
    vi.stubGlobal('navigator', { clipboard: { writeText: vi.fn().mockRejectedValue(new Error('denied')) } });
    expect(await copyText('abc')).toBe(false);
  });
  it('returns false when the clipboard API is missing', async () => {
    vi.stubGlobal('navigator', {});
    expect(await copyText('abc')).toBe(false);
  });
});
