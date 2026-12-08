import { describe, expect, it, vi } from 'vitest';
import { claimAccount, magicLinkError, parseAuthError, parseAuthHash, sendMagicLink, signInWithPassword } from './auth';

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

describe('signInWithPassword / claimAccount', () => {
  it('maps a failed login to a generic message', async () => {
    const r = await signInWithPassword('a@b.co', 'x', (async () => new Response('{}', { status: 400 })) as typeof fetch);
    expect(r).toEqual({ ok: false, message: 'E-mail ou senha incorretos.' });
  });
  it('returns a session on success', async () => {
    const f = (async () => new Response(JSON.stringify({ access_token: 't', expires_in: 60 }))) as typeof fetch;
    const r = await signInWithPassword('a@b.co', 'x', f);
    expect(r.ok).toBe(true);
  });
  it('claim maps 409 to payment pending', async () => {
    const r = await claimAccount('cs_1', 'senha-forte', (async () => new Response('{}', { status: 409 })) as typeof fetch);
    expect(r).toMatchObject({ ok: false, message: expect.stringMatching(/ainda não confirmado/) });
  });
  it('claim 409 already_claimed tells the user to sign in', async () => {
    const f = (async () => new Response(JSON.stringify({ error: { code: 'already_claimed' } }), { status: 409 })) as typeof fetch;
    expect(await claimAccount('cs_1', 'senha-forte', f)).toMatchObject({ ok: false, message: expect.stringMatching(/Conta já criada/) });
  });
  it.each([
    ['account_exists', /Já existe uma conta/],
    ['session_expired', /expirou/],
  ])('claim 409 %s points to login', async (code, re) => {
    const f = (async () => new Response(JSON.stringify({ error: { code } }), { status: 409 })) as typeof fetch;
    expect(await claimAccount('cs_1', 'senha-forte', f)).toMatchObject({ ok: false, message: expect.stringMatching(re) });
  });
});
