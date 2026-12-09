import { describe, expect, it, vi } from 'vitest';
import { claimAccount, fetchAuthUser, magicLinkError, parseAuthError, parseAuthHash, sendMagicLink, sendPasswordReset, signInWithPassword, signOutOthers, updatePassword } from './auth';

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

describe('password recovery', () => {
  it('reset answer never reveals whether the account exists', async () => {
    const f = (async () => new Response('{}', { status: 200 })) as typeof fetch;
    const r = await sendPasswordReset('a@b.co', 'https://x/conta/configuracoes', f);
    expect(r).toMatchObject({ ok: true, message: expect.stringMatching(/Se existir uma conta/) });
  });
  it('reset maps rate limit and server errors to friendly text', async () => {
    expect(await sendPasswordReset('a@b.co', 'https://x', (async () => new Response('{}', { status: 429 })) as typeof fetch)).toMatchObject({ ok: false, message: expect.stringMatching(/Muitos envios/) });
    expect(await sendPasswordReset('a@b.co', 'https://x', (async () => new Response('{}', { status: 500 })) as typeof fetch)).toMatchObject({ ok: false });
  });
  it('updatePassword rejects short passwords without calling the network', async () => {
    const f = vi.fn() as unknown as typeof fetch;
    expect(await updatePassword('t', '1234567', f)).toMatchObject({ ok: false });
    expect(f).not.toHaveBeenCalled();
  });
  it('updatePassword sends PUT with the bearer token and maps errors', async () => {
    const f = vi.fn(async () => new Response('{}', { status: 200 }));
    expect(await updatePassword('tok', 'senha-forte-1', f as unknown as typeof fetch)).toEqual({ ok: true });
    const [url, init] = f.mock.calls[0] as unknown as [string, RequestInit];
    expect(url).toMatch(/\/auth\/v1\/user$/);
    expect(init.method).toBe('PUT');
    expect((init.headers as Record<string, string>).authorization).toBe('Bearer tok');
    const same = (async () => new Response(JSON.stringify({ error_code: 'same_password' }), { status: 422 })) as typeof fetch;
    expect(await updatePassword('tok', 'senha-forte-1', same)).toMatchObject({ ok: false, message: expect.stringMatching(/diferente/) });
    const expired = (async () => new Response('{}', { status: 401 })) as typeof fetch;
    expect(await updatePassword('tok', 'senha-forte-1', expired)).toMatchObject({ ok: false, message: expect.stringMatching(/sessão expirou/) });
  });
});

describe('fetchAuthUser', () => {
  it('GETs /auth/v1/user with the bearer token and returns the e-mail', async () => {
    const f = vi.fn(async () => new Response(JSON.stringify({ email: 'a@b.co', id: 'x' }), { status: 200 }));
    expect(await fetchAuthUser('tok', f as unknown as typeof fetch)).toEqual({ email: 'a@b.co' });
    const [url, init] = f.mock.calls[0] as unknown as [string, RequestInit];
    expect(url).toMatch(/\/auth\/v1\/user$/);
    expect(init.method ?? 'GET').toBe('GET');
    expect((init.headers as Record<string, string>).authorization).toBe('Bearer tok');
  });
  it('returns unauthorized on 401', async () => {
    expect(await fetchAuthUser('tok', (async () => new Response('{}', { status: 401 })) as typeof fetch)).toBe('unauthorized');
  });
  it('treats a revoked session (403 session_not_found) as unauthorized', async () => {
    const revoked = (async () => new Response(JSON.stringify({ error_code: 'session_not_found' }), { status: 403 })) as typeof fetch;
    expect(await fetchAuthUser('tok', revoked)).toBe('unauthorized');
    expect(await signOutOthers('tok', revoked)).toMatchObject({ ok: false, unauthorized: true });
  });
  it('returns null on server error, missing e-mail or network failure', async () => {
    expect(await fetchAuthUser('tok', (async () => new Response('{}', { status: 503 })) as typeof fetch)).toBeNull();
    expect(await fetchAuthUser('tok', (async () => new Response('{}', { status: 200 })) as typeof fetch)).toBeNull();
    expect(await fetchAuthUser('tok', (async () => { throw new Error('offline'); }) as typeof fetch)).toBeNull();
  });
});

describe('signOutOthers', () => {
  it('POSTs logout?scope=others with the bearer token', async () => {
    const f = vi.fn(async () => new Response(null, { status: 204 }));
    expect(await signOutOthers('tok', f as unknown as typeof fetch)).toEqual({ ok: true });
    const [url, init] = f.mock.calls[0] as unknown as [string, RequestInit];
    expect(url).toMatch(/\/auth\/v1\/logout\?scope=others$/);
    expect(init.method).toBe('POST');
    expect((init.headers as Record<string, string>).authorization).toBe('Bearer tok');
  });
  it('flags 401 as unauthorized', async () => {
    expect(await signOutOthers('tok', (async () => new Response('{}', { status: 401 })) as typeof fetch)).toMatchObject({ ok: false, unauthorized: true });
  });
  it('maps errors to friendly text that never leaks the token', async () => {
    const down = await signOutOthers('SECRET-TOKEN', (async () => new Response('SECRET-TOKEN', { status: 500 })) as typeof fetch);
    expect(down).toMatchObject({ ok: false, unauthorized: false });
    const net = await signOutOthers('SECRET-TOKEN', (async () => { throw new Error('boom SECRET-TOKEN'); }) as typeof fetch);
    expect(net).toMatchObject({ ok: false, unauthorized: false, message: expect.stringMatching(/Sem conexão/) });
    expect(JSON.stringify([down, net])).not.toContain('SECRET-TOKEN');
  });
});
