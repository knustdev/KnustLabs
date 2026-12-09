import { describe, expect, it, vi } from 'vitest';
import { parseServerEnv } from '@knust/validation';
import { buildApp } from './app.js';
import { createMemoryStore } from './billing/store.js';

const env = parseServerEnv({ NODE_ENV: 'test' });
const SESSION = 'cs_test_a1B2c3D4e5F6g7';
const paid = { status: 'complete', payment_status: 'paid', customer_details: { email: 'Ana@Example.com' } };

async function setup(session: unknown, retrieveFails = false, adminImpl: () => Promise<'created' | 'exists'> = async () => 'created') {
  const admin = vi.fn(adminImpl);
  const stripe = {
    checkout: {
      sessions: {
        create: vi.fn(),
        retrieve: retrieveFails ? vi.fn().mockRejectedValue(new Error('x')) : vi.fn(async () => session as never),
      },
    },
  };
  const app = await buildApp(env, { stripe, admin, store: createMemoryStore() });
  const claim = (body: unknown) => app.inject({ method: 'POST', url: '/account/claim', payload: body as object });
  return { claim, admin };
}

describe('POST /account/claim', () => {
  it('creates the account from a paid session, using the Stripe e-mail (lowercased)', async () => {
    const { claim, admin } = await setup(paid);
    const res = await claim({ sessionId: SESSION, password: 'senha-forte-1' });
    expect(res.statusCode).toBe(200);
    expect(res.json()).toEqual({ ok: true });
    expect(admin).toHaveBeenCalledWith('ana@example.com', 'senha-forte-1');
  });

  it('never trusts a client-sent e-mail (strict schema)', async () => {
    const { claim, admin } = await setup(paid);
    expect((await claim({ sessionId: SESSION, password: 'senha-forte-1', email: 'x@y.z' })).statusCode).toBe(400);
    expect(admin).not.toHaveBeenCalled();
  });

  it('rejects weak passwords and malformed session ids', async () => {
    const { claim } = await setup(paid);
    expect((await claim({ sessionId: SESSION, password: '123' })).statusCode).toBe(400);
    expect((await claim({ sessionId: 'abc', password: 'senha-forte-1' })).statusCode).toBe(400);
  });

  it('409 while payment is not confirmed (Pix pending), no account', async () => {
    const { claim, admin } = await setup({ ...paid, status: 'open', payment_status: 'unpaid' });
    expect((await claim({ sessionId: SESSION, password: 'senha-forte-1' })).statusCode).toBe(409);
    expect(admin).not.toHaveBeenCalled();
  });

  it('409 already_claimed on a second claim of the same session', async () => {
    const { claim, admin } = await setup(paid);
    expect((await claim({ sessionId: SESSION, password: 'senha-forte-1' })).statusCode).toBe(200);
    const again = await claim({ sessionId: SESSION, password: 'outra-senha-2' });
    expect(again.statusCode).toBe(409);
    expect(again.json().error.code).toBe('already_claimed');
    expect(admin).toHaveBeenCalledTimes(1);
  });

  it('releases the claim when account creation fails, so the buyer can retry', async () => {
    let fail = true;
    const { claim } = await setup(paid, false, async () => {
      if (fail) throw new Error('boom');
      return 'created';
    });
    expect((await claim({ sessionId: SESSION, password: 'senha-forte-1' })).statusCode).toBe(500);
    fail = false;
    expect((await claim({ sessionId: SESSION, password: 'senha-forte-1' })).statusCode).toBe(200);
  });

  it('409 account_exists: never changes an existing account', async () => {
    const { claim } = await setup(paid, false, async () => 'exists');
    const res = await claim({ sessionId: SESSION, password: 'senha-forte-1' });
    expect(res.statusCode).toBe(409);
    expect(res.json().error.code).toBe('account_exists');
  });

  it('409 session_expired for sessions older than 24h, no account', async () => {
    const { claim, admin } = await setup({ ...paid, created: Math.floor(Date.now() / 1000) - 25 * 3600 });
    const res = await claim({ sessionId: SESSION, password: 'senha-forte-1' });
    expect(res.statusCode).toBe(409);
    expect(res.json().error.code).toBe('session_expired');
    expect(admin).not.toHaveBeenCalled();
  });

  it('404 for unknown sessions', async () => {
    const { claim } = await setup(null, true);
    expect((await claim({ sessionId: SESSION, password: 'senha-forte-1' })).statusCode).toBe(404);
  });
});
