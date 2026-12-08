import { describe, expect, it, vi } from 'vitest';
import { magicLinkError, parseAuthError, parseAuthHash, sendMagicLink } from './auth';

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

describe('magicLinkError', () => {
  it('maps known Supabase codes to friendly text', () => {
    expect(magicLinkError(429)).toMatch(/Aguarde/);
    expect(magicLinkError(400, 'email_address_invalid')).toMatch(/Confira/);
    expect(magicLinkError(400, 'email_address_not_authorized')).toMatch(/configuração/);
    expect(magicLinkError(500, 'unexpected')).toMatch(/Tente novamente/);
  });
});

describe('parseAuthError', () => {
  it('reads Supabase failure fragments', () => {
    expect(parseAuthError('#error=access_denied&error_code=otp_expired')).toBe('otp_expired');
    expect(parseAuthError('#access_token=abc&expires_in=3600')).toBeNull();
  });
});
