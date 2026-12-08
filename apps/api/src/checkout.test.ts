import { describe, expect, it, vi } from 'vitest';
import Stripe from 'stripe';
import { parseServerEnv } from '@knust/validation';
import { buildApp } from './app.js';
import { buildCheckoutParams, type StripeCheckoutClient } from './checkout.js';

const SUCCESS = 'https://app.example.com/ok';
const CANCEL = 'https://app.example.com/cancel';
const CHECKOUT_URL = 'https://checkout.stripe.com/c/pay/cs_test_x';

const baseEnv = {
  NODE_ENV: 'test',
  STRIPE_PRICE_MENSAL: 'price_test_m',
  STRIPE_PRICE_ANUAL: 'price_test_a',
  CHECKOUT_SUCCESS_URL: SUCCESS,
  CHECKOUT_CANCEL_URL: CANCEL,
};
const env = parseServerEnv(baseEnv);

function fakeStripe(url: string | null = CHECKOUT_URL) {
  const create = vi.fn<StripeCheckoutClient['checkout']['sessions']['create']>(async () => ({ url }));
  const stripe: StripeCheckoutClient = { checkout: { sessions: { create } } };
  return { create, stripe };
}

async function post(payload: object | undefined, stripe?: StripeCheckoutClient, e = env) {
  const app = await buildApp(e, stripe ? { stripe } : {});
  return app.inject({ method: 'POST', url: '/checkout/sessions', payload });
}

const fixedParams = {
  ui_mode: 'hosted_page',
  cancel_url: CANCEL,
  billing_address_collection: 'auto',
  phone_number_collection: { enabled: true },
  automatic_tax: { enabled: false },
  allow_promotion_codes: true,
  submit_type: 'auto',
  name_collection: { individual: { enabled: true, optional: true } },
  integration_identifier: 'hosted_web_0001',
  origin_context: 'web',
  success_url: `${SUCCESS}?session_id={CHECKOUT_SESSION_ID}`,
};

describe('POST /checkout/sessions', () => {
  it('mensal returns 200 url and subscription params', async () => {
    const { create, stripe } = fakeStripe();
    const res = await post({ plan: 'mensal' }, stripe);
    expect(res.statusCode).toBe(200);
    expect(res.json()).toEqual({ url: CHECKOUT_URL });
    expect(create).toHaveBeenCalledTimes(1);
    expect(create.mock.calls[0]?.[0]).toStrictEqual({
      ...fixedParams,
      line_items: [{ price: 'price_test_m', quantity: 1 }],
      mode: 'subscription',
      payment_method_collection: 'always',
      metadata: { plan_id: 'mensal' },
    });
  });

  it('anual uses its own price with the same fixed params', async () => {
    const { create, stripe } = fakeStripe();
    const res = await post({ plan: 'anual' }, stripe);
    expect(res.statusCode).toBe(200);
    expect(create.mock.calls[0]?.[0]).toStrictEqual({
      ...fixedParams,
      line_items: [{ price: 'price_test_a', quantity: 1 }],
      mode: 'subscription',
      payment_method_collection: 'always',
      metadata: { plan_id: 'anual' },
    });
  });

  it('vitalicio uses payment mode without payment_method_collection', async () => {
    const { create, stripe } = fakeStripe();
    const vitEnv = parseServerEnv({ ...baseEnv, STRIPE_PRICE_VITALICIO: 'price_test_v' });
    const res = await post({ plan: 'vitalicio' }, stripe, vitEnv);
    expect(res.statusCode).toBe(200);
    expect(create.mock.calls[0]?.[0]).toStrictEqual({
      ...fixedParams,
      line_items: [{ price: 'price_test_v', quantity: 1 }],
      mode: 'payment',
      metadata: { plan_id: 'vitalicio' },
    });
  });

  it('never sets payment_method_types', async () => {
    const { create, stripe } = fakeStripe();
    await post({ plan: 'mensal' }, stripe);
    expect(create.mock.calls[0]?.[0]).not.toHaveProperty('payment_method_types');
  });

  it('vitalicio without price env returns 503 and does not call stripe', async () => {
    const { create, stripe } = fakeStripe();
    const res = await post({ plan: 'vitalicio' }, stripe);
    expect(res.statusCode).toBe(503);
    expect(res.json()).toEqual({ error: { code: 'checkout_unavailable', message: 'Checkout unavailable for this plan' } });
    expect(create).not.toHaveBeenCalled();
  });

  it('missing success url returns 503 and does not call stripe', async () => {
    const { create, stripe } = fakeStripe();
    const noSuccess = parseServerEnv({ NODE_ENV: 'test', STRIPE_PRICE_MENSAL: 'price_test_m' });
    const res = await post({ plan: 'mensal' }, stripe, noSuccess);
    expect(res.statusCode).toBe(503);
    expect(res.json().error.code).toBe('checkout_unavailable');
    expect(create).not.toHaveBeenCalled();
  });

  it('rate limits checkout to 10 requests per minute per client', async () => {
    const { stripe } = fakeStripe();
    const app = await buildApp(env, { stripe });
    const statuses: number[] = [];
    for (let i = 0; i < 11; i++) {
      const res = await app.inject({ method: 'POST', url: '/checkout/sessions', payload: { plan: 'mensal' } });
      statuses.push(res.statusCode);
    }
    expect(statuses.slice(0, 10)).toEqual(Array(10).fill(200));
    expect(statuses[10]).toBe(429);
  });

  it('no stripe client returns 503', async () => {
    const res = await post({ plan: 'mensal' });
    expect(res.statusCode).toBe(503);
    expect(res.json().error.code).toBe('checkout_unavailable');
  });

  it.each([
    ['unknown plan', { plan: 'gratis' }],
    ['missing body', undefined],
    ['extra key price', { plan: 'mensal', price: 'price_x' }],
    ['extra key priceId', { plan: 'mensal', priceId: 'price_x' }],
    ['extra key amount', { plan: 'mensal', amount: 1 }],
  ])('%s returns 400 without calling stripe', async (_name, payload) => {
    const { create, stripe } = fakeStripe();
    const res = await post(payload, stripe);
    expect(res.statusCode).toBe(400);
    expect(res.json()).toEqual({ error: { code: 'request_error', message: 'Invalid checkout request' } });
    expect(create).not.toHaveBeenCalled();
  });

  it('appends session_id with & when success url already has a query', async () => {
    const { create, stripe } = fakeStripe();
    const queryEnv = parseServerEnv({ ...baseEnv, CHECKOUT_SUCCESS_URL: `${SUCCESS}?x=1` });
    await post({ plan: 'mensal' }, stripe, queryEnv);
    expect(create.mock.calls[0]?.[0]?.success_url).toBe(`${SUCCESS}?x=1&session_id={CHECKOUT_SESSION_ID}`);
  });

  it.each([
    ['StripeInvalidRequestError-like object', Object.assign(new Error('No such price: price_test_m'), { type: 'StripeInvalidRequestError', code: 'resource_missing', requestId: 'req_123' })],
    ['real StripeAPIError', new Stripe.errors.StripeAPIError({ message: 'No such price: price_test_m', requestId: 'req_456' })],
  ])('stripe error (%s) returns 502 without the provider message', async (_name, err) => {
    const { create, stripe } = fakeStripe();
    create.mockRejectedValueOnce(err);
    const res = await post({ plan: 'mensal' }, stripe);
    expect(res.statusCode).toBe(502);
    expect(res.json()).toEqual({ error: { code: 'payment_provider_error', message: 'Payment provider error' } });
    expect(res.body).not.toContain('No such price');
  });

  it('non-stripe errors fall through to 500', async () => {
    const { create, stripe } = fakeStripe();
    create.mockRejectedValueOnce(new Error('boom'));
    const res = await post({ plan: 'mensal' }, stripe);
    expect(res.statusCode).toBe(500);
    expect(res.json()).toEqual({ error: { code: 'internal_error', message: 'Internal error' } });
  });

  it('session without url returns 500', async () => {
    const { stripe } = fakeStripe(null);
    const res = await post({ plan: 'mensal' }, stripe);
    expect(res.statusCode).toBe(500);
    expect(res.json()).toEqual({ error: { code: 'internal_error', message: 'Internal error' } });
  });
});

describe('buildCheckoutParams', () => {
  it('mensal is subscription with payment_method_collection always', () => {
    expect(buildCheckoutParams('mensal', env)).toMatchObject({
      mode: 'subscription',
      payment_method_collection: 'always',
      line_items: [{ price: 'price_test_m', quantity: 1 }],
    });
  });

  it('vitalicio is payment mode without payment_method_collection', () => {
    const vitEnv = parseServerEnv({ ...baseEnv, STRIPE_PRICE_VITALICIO: 'price_test_v' });
    const params = buildCheckoutParams('vitalicio', vitEnv);
    expect(params?.mode).toBe('payment');
    expect(params).not.toHaveProperty('payment_method_collection');
  });

  it.each([
    ['no query', `${SUCCESS}`, `${SUCCESS}?session_id={CHECKOUT_SESSION_ID}`],
    ['with query', `${SUCCESS}?x=1`, `${SUCCESS}?x=1&session_id={CHECKOUT_SESSION_ID}`],
    ['with fragment', `${SUCCESS}#top`, `${SUCCESS}?session_id={CHECKOUT_SESSION_ID}#top`],
    ['query and fragment', `${SUCCESS}?x=1#top`, `${SUCCESS}?x=1&session_id={CHECKOUT_SESSION_ID}#top`],
    ['fragment containing ?', `${SUCCESS}#a?b`, `${SUCCESS}?session_id={CHECKOUT_SESSION_ID}#a?b`],
  ])('success_url with %s', (_name, successUrl, expected) => {
    const e = parseServerEnv({ ...baseEnv, CHECKOUT_SUCCESS_URL: successUrl });
    expect(buildCheckoutParams('mensal', e)?.success_url).toBe(expected);
  });

  it('returns null when the plan price is unset', () => {
    expect(buildCheckoutParams('vitalicio', env)).toBeNull();
  });
});
