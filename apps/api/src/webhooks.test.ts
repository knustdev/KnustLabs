import { describe, expect, it, vi } from 'vitest';
import Stripe from 'stripe';
import { parseServerEnv } from '@knust/validation';
import { buildApp } from './app.js';
import { createMemoryStore, type BillingStore } from './billing/store.js';
import { WEBHOOK_EVENTS } from './webhooks.js';

const SECRET = 'whsec_test_secret';
const baseEnv = {
  NODE_ENV: 'test',
  STRIPE_PRICE_MENSAL: 'price_test_m',
  STRIPE_PRICE_ANUAL: 'price_test_a',
  STRIPE_PRICE_VITALICIO: 'price_test_v',
  CHECKOUT_SUCCESS_URL: 'https://app.example.com/ok',
  CHECKOUT_CANCEL_URL: 'https://app.example.com/cancel',
};
const env = parseServerEnv({ ...baseEnv, STRIPE_WEBHOOK_SECRET: SECRET });
const stripe = { webhooks: Stripe.webhooks, checkout: { sessions: { create: vi.fn(async () => ({ url: 'https://x.test/c' })) } } };

let seq = 0;
function evt(type: string, object: Record<string, unknown>, id = `evt_${++seq}`, created = 1_800_000_000) {
  return { id, object: 'event', type, created, data: { object } };
}

function send(app: Awaited<ReturnType<typeof buildApp>>, event: object, secret = SECRET, pretty = false) {
  const payload = pretty ? JSON.stringify(event, null, 2) : JSON.stringify(event);
  const header = Stripe.webhooks.generateTestHeaderString({ payload, secret });
  return app.inject({
    method: 'POST',
    url: '/webhooks/stripe',
    payload,
    headers: { 'content-type': 'application/json', 'stripe-signature': header },
  });
}

async function setup(store: BillingStore = createMemoryStore(), e = env) {
  return { app: await buildApp(e, { stripe, store }), store: store as ReturnType<typeof createMemoryStore> };
}

const session = (over: Record<string, unknown> = {}) => ({
  id: 'cs_test_1',
  object: 'checkout.session',
  mode: 'payment',
  payment_status: 'paid',
  payment_intent: 'pi_1',
  customer: null,
  customer_details: { email: 'Buyer@Example.com' },
  metadata: { plan_id: 'vitalicio' },
  ...over,
});

const subscription = (over: Record<string, unknown> = {}) => ({
  id: 'sub_1',
  object: 'subscription',
  customer: 'cus_1',
  status: 'active',
  cancel_at_period_end: false,
  items: { object: 'list', data: [{ price: { id: 'price_test_m' }, current_period_end: 1_900_000_000 }] },
  ...over,
});

describe('POST /webhooks/stripe', () => {
  it('subscribes to exactly the handled events', () => {
    expect([...WEBHOOK_EVENTS].sort()).toEqual(
      [
        'charge.dispute.created',
        'charge.refunded',
        'checkout.session.async_payment_failed',
        'checkout.session.async_payment_succeeded',
        'checkout.session.completed',
        'customer.subscription.created',
        'customer.subscription.deleted',
        'customer.subscription.updated',
      ].sort(),
    );
  });

  it('grants a paid lifetime purchase on checkout.session.completed', async () => {
    const { app, store } = await setup();
    const res = await send(app, evt('checkout.session.completed', session()));
    expect(res.statusCode).toBe(200);
    expect(res.json()).toEqual({ received: true });
    expect(store.purchases.get('cs_test_1')).toMatchObject({
      email: 'buyer@example.com',
      planId: 'vitalicio',
      paymentStatus: 'paid',
      stripePaymentIntentId: 'pi_1',
    });
  });

  it('does not grant unpaid (Pix pending) then grants on async_payment_succeeded', async () => {
    const { app, store } = await setup();
    await send(app, evt('checkout.session.completed', session({ payment_status: 'unpaid' })));
    expect(store.purchases.get('cs_test_1')?.paymentStatus).toBe('unpaid');
    await send(app, evt('checkout.session.async_payment_succeeded', session()));
    expect(store.purchases.get('cs_test_1')?.paymentStatus).toBe('paid');
  });

  it('late unpaid event never downgrades a paid purchase', async () => {
    const { app, store } = await setup();
    await send(app, evt('checkout.session.async_payment_succeeded', session()));
    await send(app, evt('checkout.session.completed', session({ payment_status: 'unpaid' })));
    expect(store.purchases.get('cs_test_1')?.paymentStatus).toBe('paid');
  });

  it('async_payment_failed marks the purchase failed', async () => {
    const { app, store } = await setup();
    await send(app, evt('checkout.session.completed', session({ payment_status: 'unpaid' })));
    expect((await send(app, evt('checkout.session.async_payment_failed', session()))).statusCode).toBe(200);
    expect(store.purchases.get('cs_test_1')?.paymentStatus).toBe('failed');
  });

  it('ignores a payment session with an invalid plan_id', async () => {
    const { app, store } = await setup();
    await send(app, evt('checkout.session.completed', session({ metadata: { plan_id: 'gold' } })));
    expect(store.purchases.size).toBe(0);
  });

  it('subscription checkout stores the customer email', async () => {
    const { app, store } = await setup();
    await send(app, evt('checkout.session.completed', session({ mode: 'subscription', customer: 'cus_1', payment_intent: null })));
    expect(store.customers.get('cus_1')).toBe('buyer@example.com');
    expect(store.purchases.size).toBe(0);
  });

  it('processes a duplicate event id once', async () => {
    const { app, store } = await setup();
    const spy = vi.spyOn(store, 'upsertPurchase');
    const event = evt('checkout.session.completed', session(), 'evt_dup');
    expect((await send(app, event)).statusCode).toBe(200);
    const again = await send(app, event);
    expect(again.statusCode).toBe(200);
    expect(again.json()).toEqual({ received: true });
    expect(spy).toHaveBeenCalledTimes(1);
  });

  it('handler failure returns 500, records nothing, and retry succeeds', async () => {
    const { app, store } = await setup();
    const spy = vi.spyOn(store, 'upsertPurchase').mockRejectedValueOnce(new Error('db down secret-detail'));
    const event = evt('checkout.session.completed', session(), 'evt_retry');
    const first = await send(app, event);
    expect(first.statusCode).toBe(500);
    expect(first.body).not.toContain('secret-detail');
    expect(store.events.has('evt_retry')).toBe(false);
    expect((await send(app, event)).statusCode).toBe(200);
    expect(spy).toHaveBeenCalledTimes(2);
    expect(store.purchases.get('cs_test_1')?.paymentStatus).toBe('paid');
  });

  it('rejects a bad signature with 400 and no detail', async () => {
    const { app, store } = await setup();
    const res = await send(app, evt('checkout.session.completed', session()), 'whsec_wrong');
    expect(res.statusCode).toBe(400);
    expect(res.body).not.toMatch(/signature|whsec/i);
    expect(store.purchases.size).toBe(0);
  });

  it('rejects a missing signature header with 400', async () => {
    const { app } = await setup();
    const res = await app.inject({
      method: 'POST',
      url: '/webhooks/stripe',
      payload: '{}',
      headers: { 'content-type': 'application/json' },
    });
    expect(res.statusCode).toBe(400);
  });

  it('returns 503 without webhook secret', async () => {
    const { app } = await setup(createMemoryStore(), parseServerEnv(baseEnv));
    expect((await send(app, evt('checkout.session.completed', session()))).statusCode).toBe(503);
  });

  it('returns 503 without store', async () => {
    const app = await buildApp(env, { stripe });
    expect((await send(app, evt('checkout.session.completed', session()))).statusCode).toBe(503);
  });

  it('maps subscription created, past_due and deleted', async () => {
    const { app, store } = await setup();
    await store.upsertCustomer({ stripeCustomerId: 'cus_1', email: 'Sub@Example.com' });

    await send(app, evt('customer.subscription.created', subscription(), undefined, 1_800_000_001));
    expect(store.subscriptions.get('sub_1')).toMatchObject({
      status: 'active',
      email: 'sub@example.com',
      planId: 'mensal',
      cancelAtPeriodEnd: false,
      currentPeriodEnd: new Date(1_900_000_000 * 1000),
    });

    await send(app, evt('customer.subscription.updated', subscription({ status: 'past_due', cancel_at_period_end: true }), undefined, 1_800_000_002));
    expect(store.subscriptions.get('sub_1')).toMatchObject({ status: 'past_due', cancelAtPeriodEnd: true });

    await send(app, evt('customer.subscription.deleted', subscription({ status: 'canceled' }), undefined, 1_800_000_003));
    expect(store.subscriptions.get('sub_1')?.status).toBe('canceled');
  });

  it('backfills subscription email when the customer arrives later', async () => {
    const { app, store } = await setup();
    await send(app, evt('customer.subscription.created', subscription()));
    expect(store.subscriptions.get('sub_1')?.email).toBeNull();
    await send(app, evt('checkout.session.completed', session({ mode: 'subscription', customer: 'cus_1', payment_intent: null })));
    expect(store.subscriptions.get('sub_1')?.email).toBe('buyer@example.com');
  });

  it('subscription before checkout: email backfilled; checkout before subscription: email resolved', async () => {
    const after = await setup();
    await send(after.app, evt('customer.subscription.created', subscription()));
    await send(after.app, evt('checkout.session.completed', session({ mode: 'subscription', customer: 'cus_1', payment_intent: null })));
    expect(after.store.subscriptions.get('sub_1')?.email).toBe('buyer@example.com');

    const before = await setup();
    await send(before.app, evt('checkout.session.completed', session({ mode: 'subscription', customer: 'cus_1', payment_intent: null })));
    await send(before.app, evt('customer.subscription.created', subscription()));
    expect(before.store.subscriptions.get('sub_1')?.email).toBe('buyer@example.com');
    await send(before.app, evt('customer.subscription.updated', subscription({ status: 'past_due' }), undefined, 1_800_000_050));
    expect(before.store.subscriptions.get('sub_1')).toMatchObject({ status: 'past_due', email: 'buyer@example.com' });
  });

  it('a late updated(active) after deleted does not restore access', async () => {
    const { app, store } = await setup();
    await send(app, evt('customer.subscription.deleted', subscription({ status: 'canceled' }), undefined, 1_800_000_100));
    await send(app, evt('customer.subscription.updated', subscription({ status: 'active' }), undefined, 1_800_000_050));
    expect(store.subscriptions.get('sub_1')?.status).toBe('canceled');
  });

  it('uses the max current_period_end across items', async () => {
    const { app, store } = await setup();
    const items = {
      object: 'list',
      data: [
        { price: { id: 'price_test_m' }, current_period_end: 1_800_000_500 },
        { price: { id: 'price_test_m' }, current_period_end: 1_900_000_000 },
        { price: { id: 'price_test_m' }, current_period_end: 1_850_000_000 },
      ],
    };
    await send(app, evt('customer.subscription.created', subscription({ items })));
    expect(store.subscriptions.get('sub_1')?.currentPeriodEnd).toEqual(new Date(1_900_000_000 * 1000));
  });

  it('unknown price gives plan_id null', async () => {
    const { app, store } = await setup();
    const items = {
      object: 'list',
      data: [
        { price: { id: 'price_test_m' }, current_period_end: 1_900_000_000 },
        { price: { id: 'price_other' }, current_period_end: 1_900_000_000 },
      ],
    };
    await send(app, evt('customer.subscription.created', subscription({ items })));
    expect(store.subscriptions.get('sub_1')?.planId).toBeNull();
  });

  it('retries after a recordEvent failure without duplicating effects', async () => {
    const { app, store } = await setup();
    vi.spyOn(store, 'recordEvent').mockRejectedValueOnce(new Error('db down'));
    const event = evt('checkout.session.completed', session(), 'evt_rec');
    expect((await send(app, event)).statusCode).toBe(500);
    expect(store.events.has('evt_rec')).toBe(false);
    expect((await send(app, event)).statusCode).toBe(200);
    expect(store.events.has('evt_rec')).toBe(true);
    expect(store.purchases.size).toBe(1);
  });

  it('accepts a pretty-printed signed payload', async () => {
    const { app, store } = await setup();
    const res = await send(app, evt('checkout.session.completed', session()), SECRET, true);
    expect(res.statusCode).toBe(200);
    expect(store.purchases.size).toBe(1);
  });

  it('rejects an oversize body with 413', async () => {
    const { app } = await setup();
    const res = await app.inject({
      method: 'POST',
      url: '/webhooks/stripe',
      payload: JSON.stringify({ pad: 'x'.repeat(262_144) }),
      headers: { 'content-type': 'application/json', 'stripe-signature': 't=1,v1=x' },
    });
    expect(res.statusCode).toBe(413);
  });

  it('full refund revokes; partial refund does not', async () => {
    const { app, store } = await setup();
    await send(app, evt('checkout.session.completed', session()));
    await send(app, evt('charge.refunded', { id: 'ch_1', payment_intent: 'pi_1', refunded: false }));
    expect(store.purchases.get('cs_test_1')?.refundedAt).toBeNull();
    await send(app, evt('charge.refunded', { id: 'ch_1', payment_intent: 'pi_1', refunded: true }));
    expect(store.purchases.get('cs_test_1')?.refundedAt).toEqual(new Date(1_800_000_000 * 1000));
  });

  it('dispute revokes', async () => {
    const { app, store } = await setup();
    await send(app, evt('checkout.session.completed', session()));
    await send(app, evt('charge.dispute.created', { id: 'dp_1', payment_intent: 'pi_1' }));
    expect(store.purchases.get('cs_test_1')?.disputedAt).not.toBeNull();
  });

  it('acknowledges unknown events with 200', async () => {
    const { app, store } = await setup();
    const res = await send(app, evt('invoice.created', { id: 'in_1' }));
    expect(res.statusCode).toBe(200);
    expect(store.purchases.size).toBe(0);
  });

  it('does not break JSON parsing on other routes', async () => {
    const { app } = await setup();
    const res = await app.inject({ method: 'POST', url: '/checkout/sessions', payload: { plan: 'mensal' } });
    expect(res.statusCode).toBe(200);
    expect(res.json()).toEqual({ url: 'https://x.test/c' });
  });
});
