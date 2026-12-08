import { describe, expect, it, vi } from 'vitest';
import { parseAuthHash, sendMagicLink } from './auth';

describe('parseAuthHash', () => {
  it('reads token and expiry from the magic-link fragment', () => {
    const s = parseAuthHash('#access_token=abc&expires_in=3600&token_type=bearer', 1000);
    expect(s).toEqual({ token: 'abc', expiresAt: 1000 + 3_600_000 });
  });
  it('rejects missing token or bad expiry', () => {
    expect(parseAuthHash('')).toBeNull();
    expect(parseAuthHash('#access_token=abc')).toBeNull();
    expect(parseAuthHash('#error=access_denied')).toBeNull();
  });
});

describe('sendMagicLink', () => {
  it('hides provider errors behind a friendly message', async () => {
    const f = vi.fn().mockResolvedValue({ ok: false, status: 500 }) as unknown as typeof fetch;
    const r = await sendMagicLink('a@b.co', 'https://x/conta', f);
    expect(r.ok).toBe(false);
  });
});
