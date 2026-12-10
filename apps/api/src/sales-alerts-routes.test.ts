import { afterEach, describe, expect, it, vi } from 'vitest';
import { parseServerEnv, type ServerEnv } from '@knust/validation';
import { buildApp } from './app.js';
import { createMemorySalesAlertStore, type SalesAlertInput } from './billing/sales-alerts-store.js';
import { createSalesAlertDispatcher, type SendResult } from './sales-alerts.js';
import type { WebhookSalesAlerts } from './webhooks.js';
import type { FastifyInstance } from 'fastify';

const MIN = 60_000;
const START = Date.parse('2026-01-01T00:00:00Z');
const SECRET = 'segredo-de-teste-1234567890';
const URL = '/internal/sales-alerts/retry';
const ALERT: SalesAlertInput = {
  alertKey: 'cs:cs_1',
  checkoutSessionId: 'cs_1',
  paymentIntentId: 'pi_1',
  eventType: 'checkout.session.completed',
  livemode: true,
  amount: 4990,
  currency: 'brl',
  productName: 'Knust AI Setup Anual',
};
const RESEND_ENV = {
  RESEND_API_KEY: 're_test_1',
  SALES_ALERT_EMAIL: 'dono@example.com',
  SALES_ALERT_FROM: 'Alertas <alertas@example.com>',
  SALES_ALERT_MODE: 'all',
};

let nowMs = START;
const clock = () => new Date(nowMs);
const apps: FastifyInstance[] = [];

afterEach(async () => {
  while (apps.length) await apps.pop()!.close();
});

async function build(envOver: Record<string, string> = {}, overrideDispatcher?: WebhookSalesAlerts['dispatcher']) {
  const env: ServerEnv = parseServerEnv({ NODE_ENV: 'test', CRON_SECRET: SECRET, ...envOver });
  const store = createMemorySalesAlertStore(clock);
  const sendEmail = vi.fn(async (): Promise<SendResult> => ({ ok: true, id: 'em_1' }));
  const dispatcher = createSalesAlertDispatcher({ store, env, sendEmail, log: () => {} });
  const app = await buildApp(env, {
    salesAlerts: { store, dispatcher: overrideDispatcher ?? dispatcher },
  });
  apps.push(app);
  return { app, store, sendEmail };
}

const get = (app: FastifyInstance, authorization?: string) =>
  app.inject({ method: 'GET', url: URL, headers: authorization === undefined ? {} : { authorization } });

describe('GET /internal/sales-alerts/retry', () => {
  it('401 without token', async () => {
    const { app } = await build(RESEND_ENV);
    const res = await get(app);
    expect(res.statusCode).toBe(401);
    expect(res.body).toBe('');
  });

  it('401 with same-length wrong token', async () => {
    const { app } = await build(RESEND_ENV);
    const wrong = 'Bearer ' + 'x'.repeat(SECRET.length);
    expect((await get(app, wrong)).statusCode).toBe(401);
  });

  it('401 with different-length token and without Bearer prefix', async () => {
    const { app } = await build(RESEND_ENV);
    expect((await get(app, `Bearer ${SECRET}x`)).statusCode).toBe(401);
    expect((await get(app, SECRET)).statusCode).toBe(401);
    expect((await get(app, `bearer ${SECRET}`)).statusCode).toBe(401);
  });

  it('503 when CRON_SECRET is missing, before reading the token', async () => {
    const { app } = await build({ ...RESEND_ENV, CRON_SECRET: '' });
    const res = await get(app, 'Bearer qualquer-coisa-1234567890');
    expect(res.statusCode).toBe(503);
    expect(res.json()).toEqual({
      error: { code: 'sales_alerts_unavailable', message: expect.any(String) },
    });
  });

  it('503 when dispatcher is disabled, even with the right token', async () => {
    const { app } = await build({ RESEND_API_KEY: '', SALES_ALERT_EMAIL: '', SALES_ALERT_FROM: '' });
    const res = await get(app, `Bearer ${SECRET}`);
    expect(res.statusCode).toBe(503);
    expect(res.json().error.code).toBe('sales_alerts_unavailable');
  });

  it('200 with right token and resends a failed alert whose retry is due, without Stripe', async () => {
    const { app, store, sendEmail } = await build(RESEND_ENV);
    await store.enqueue(ALERT);
    await store.claim(ALERT.alertKey, 120);
    await store.markFailed(ALERT.alertKey, 'resend_503', { permanent: false }, 1);
    nowMs += 2 * MIN;

    const res = await get(app, `Bearer ${SECRET}`);

    expect(res.statusCode).toBe(200);
    expect(res.json()).toEqual({ processed: 1 });
    expect(sendEmail).toHaveBeenCalledTimes(1);
    expect(store.rows.get(ALERT.alertKey)?.notificationStatus).toBe('sent');
  });

  it('recovers an alert whose sending lease expired', async () => {
    const { app, store, sendEmail } = await build(RESEND_ENV);
    await store.enqueue(ALERT);
    await store.claim(ALERT.alertKey, 120);
    nowMs += 3 * MIN;

    const res = await get(app, `Bearer ${SECRET}`);

    expect(res.json()).toEqual({ processed: 1 });
    expect(sendEmail).toHaveBeenCalledTimes(1);
    expect(store.rows.get(ALERT.alertKey)?.notificationStatus).toBe('sent');
  });

  it('response never contains e-mail, payment ids or payload', async () => {
    const { app, store } = await build(RESEND_ENV);
    await store.enqueue(ALERT);
    await store.claim(ALERT.alertKey, 120);
    nowMs += 3 * MIN;

    const body = (await get(app, `Bearer ${SECRET}`)).body;

    for (const leak of ['dono@example.com', 'alertas@example.com', 'cs_1', 'pi_1', 'Knust', 'R$']) {
      expect(body).not.toContain(leak);
    }
  });

  it('500 controlled when sweep throws, without leaking details', async () => {
    const failing = {
      enabled: true,
      sweep: async () => {
        throw new Error('supabase rpc failed (42P01) dono@example.com');
      },
    } as unknown as WebhookSalesAlerts['dispatcher'];
    const { app } = await build(RESEND_ENV, failing);

    const res = await get(app, `Bearer ${SECRET}`);

    expect(res.statusCode).toBe(500);
    expect(res.json()).toEqual({ error: { code: 'sales_alerts_sweep_failed', message: 'Sweep failed' } });
    expect(res.body).not.toContain('42P01');
    expect(res.body).not.toContain('dono@example.com');
  });
});
