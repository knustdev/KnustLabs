import { describe, expect, it, vi } from 'vitest';
import { parseServerEnv } from '@knust/validation';
import { buildApp } from './app.js';
import { createMemoryStore } from './billing/store.js';

const env = parseServerEnv({ NODE_ENV: 'test', PORTAL_RETURN_URL: 'https://app.example.com/conta' });
const auth = async (t: string) => (t === 'tok-ana' ? { email: 'ana@example.com' } : t === 'tok-bia' ? { email: 'bia@example.com' } : null);
const portal = vi.fn(async () => ({ url: 'https://billing.stripe.com/p/x' }));
const stripe = { checkout: { sessions: { create: vi.fn() } }, billingPortal: { sessions: { create: portal } } };
const get = (app: Awaited<ReturnType<typeof buildApp>>, url: string, token?: string, method: 'GET' | 'POST' = 'GET') =>
  app.inject({ method, url, headers: token ? { authorization: `Bearer ${token}` } : {} });

async function setup() {
  const store = createMemoryStore();
  const app = await buildApp(env, { stripe, store, auth });
  return { app, store };
}
const future = new Date(Date.now() + 86_400_000);

describe('account routes', () => {
  it('rejects missing or invalid tokens', async () => {
    const { app } = await setup();
    expect((await get(app, '/me/entitlement')).statusCode).toBe(401);
    expect((await get(app, '/me/entitlement', 'bad')).statusCode).toBe(401);
  });

  it('is unavailable without an auth verifier', async () => {
    const app = await buildApp(env, { stripe, store: createMemoryStore() });
    expect((await get(app, '/me/entitlement', 'tok-ana')).statusCode).toBe(503);
  });

  it('no purchase = no access', async () => {
    const { app } = await setup();
    expect((await get(app, '/me/entitlement', 'tok-ana')).json()).toMatchObject({ active: false, kind: null });
  });

  it('paid lifetime grants access to its owner only, until refunded', async () => {
    const { app, store } = await setup();
    await store.upsertPurchase({ stripeCheckoutSessionId: 'cs_1', email: 'Ana@Example.com', planId: 'vitalicio', paymentStatus: 'paid', stripePaymentIntentId: 'pi_1' });
    expect((await get(app, '/me/entitlement', 'tok-ana')).json()).toMatchObject({ active: true, kind: 'lifetime', planId: 'vitalicio' });
    expect((await get(app, '/me/entitlement', 'tok-bia')).json().active).toBe(false);
    await store.markPurchaseRefunded('pi_1', new Date());
    expect((await get(app, '/me/entitlement', 'tok-ana')).json().active).toBe(false);
  });

  it('active subscription grants access; expired or past_due does not', async () => {
    const { app, store } = await setup();
    const base = { stripeSubscriptionId: 'sub_1', stripeCustomerId: 'cus_1', email: 'ana@example.com', planId: 'mensal', cancelAtPeriodEnd: false, lastEventAt: new Date(1) };
    await store.upsertSubscription({ ...base, status: 'active', currentPeriodEnd: future });
    expect((await get(app, '/me/entitlement', 'tok-ana')).json()).toMatchObject({ active: true, kind: 'subscription', planId: 'mensal' });
    await store.upsertSubscription({ ...base, status: 'past_due', currentPeriodEnd: future, lastEventAt: new Date(2) });
    expect((await get(app, '/me/entitlement', 'tok-ana')).json().active).toBe(false);
    await store.upsertSubscription({ ...base, status: 'active', currentPeriodEnd: new Date(1000), lastEventAt: new Date(3) });
    expect((await get(app, '/me/entitlement', 'tok-ana')).json().active).toBe(false);
  });

  it('portal: needs login, a subscription, and uses only the caller customer', async () => {
    const { app, store } = await setup();
    expect((await get(app, '/billing/portal', undefined, 'POST')).statusCode).toBe(401);
    expect((await get(app, '/billing/portal', 'tok-ana', 'POST')).statusCode).toBe(404);
    await store.upsertSubscription({ stripeSubscriptionId: 'sub_1', stripeCustomerId: 'cus_ana', email: 'ana@example.com', planId: 'anual', status: 'active', currentPeriodEnd: future, cancelAtPeriodEnd: false, lastEventAt: new Date(1) });
    const res = await get(app, '/billing/portal', 'tok-ana', 'POST');
    expect(res.json()).toEqual({ url: 'https://billing.stripe.com/p/x' });
    expect(portal).toHaveBeenCalledWith({ customer: 'cus_ana', return_url: 'https://app.example.com/conta' });
    expect((await get(app, '/billing/portal', 'tok-bia', 'POST')).statusCode).toBe(404);
  });
  it('portal data: needs login and is scoped to the caller', async () => {
    const { app, store } = await setup();
    for (const url of ['/me/downloads', '/me/payments', '/me/license']) expect((await get(app, url)).statusCode).toBe(401);
    await store.upsertPurchase({ stripeCheckoutSessionId: 'cs_9', email: 'ana@example.com', planId: 'vitalicio', paymentStatus: 'paid', stripePaymentIntentId: 'pi_9' });
    await store.recordCopy({ id: 'KN-AAA', email: 'ana@example.com', planId: 'vitalicio' });
    const downloads = (await get(app, '/me/downloads', 'tok-ana')).json();
    expect(downloads.items).toHaveLength(1);
    expect(downloads.items[0]).toMatchObject({ id: 'KN-AAA', planId: 'vitalicio' });
    const payments = (await get(app, '/me/payments', 'tok-ana')).json();
    expect(payments.items[0]).toMatchObject({ kind: 'purchase', planId: 'vitalicio', status: 'paid', refunded: false });
    expect(JSON.stringify(payments)).not.toContain('pi_9');
    expect(JSON.stringify(payments)).not.toContain('cs_9');
    const license = (await get(app, '/me/license', 'tok-ana')).json();
    expect(license).toMatchObject({ active: true, kind: 'lifetime', licensee: 'ana@example.com', downloadsLast24h: 1, latestCopy: { id: 'KN-AAA' } });
    expect((await get(app, '/me/downloads', 'tok-bia')).json().items).toEqual([]);
    expect((await get(app, '/me/license', 'tok-bia')).json()).toMatchObject({ active: false, latestCopy: null });
  });
});
