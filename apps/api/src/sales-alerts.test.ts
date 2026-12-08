import { afterEach, describe, expect, it, vi } from 'vitest';
import { parseServerEnv } from '@knust/validation';
import { createMemorySalesAlertStore, type SalesAlertRow, type SalesAlertStore } from './billing/sales-alerts-store.js';
import { createSalesAlertDispatcher, formatAlert, sendViaResend, type OutgoingMail, type SendResult } from './sales-alerts.js';

const MIN = 60_000;
const START = Date.parse('2026-01-01T00:00:00Z');

const row = (over: Partial<SalesAlertRow> = {}): SalesAlertRow => ({
  id: '1',
  alertKey: 'cs:cs_1',
  checkoutSessionId: 'cs_1',
  invoiceId: null,
  paymentIntentId: 'pi_1',
  eventType: 'checkout.session.completed',
  livemode: true,
  amount: 4990,
  currency: 'brl',
  productName: 'Setup',
  notificationStatus: 'sending',
  attempts: 1,
  nextRetryAt: new Date(START),
  leaseExpiresAt: null,
  lastError: null,
  providerMessageId: null,
  sentAt: null,
  createdAt: new Date(START),
  ...over,
});

const env = (over: Record<string, string> = {}) =>
  parseServerEnv({
    RESEND_API_KEY: 're_test_1',
    SALES_ALERT_EMAIL: 'dono@example.com',
    SALES_ALERT_FROM: 'Alertas <alertas@example.com>',
    SALES_ALERT_MODE: 'all',
    ...over,
  });

const alert = (over: Record<string, unknown> = {}) => ({
  alertKey: 'cs:cs_1',
  checkoutSessionId: 'cs_1',
  paymentIntentId: 'pi_1',
  eventType: 'checkout.session.completed',
  livemode: true,
  amount: 4990,
  currency: 'brl',
  productName: 'Setup',
  ...over,
});

function setup() {
  let t = START;
  const store = createMemorySalesAlertStore(() => new Date(t));
  return { store, tick: (ms: number) => (t += ms) };
}

describe('formatAlert', () => {
  it('builds pt-BR subject and body without buyer data', () => {
    const { subject, text } = formatAlert(row());
    expect(subject).toBe('💰 NOVA VENDA APROVADA | R$ 49,90');
    expect(text).toContain('NOVA VENDA APROVADA');
    expect(text).toContain('Valor: R$ 49,90');
    expect(text).toContain('Produto: Setup');
    expect(text).toContain('Origem: Stripe Checkout');
    expect(text).toContain('Modo: live');
    expect(text).toContain('ID: cs_1');
    expect(text).not.toMatch(/@|comprador|cliente/i);
  });

  it('marks test mode and links the test dashboard', () => {
    const { subject, text } = formatAlert(row({ livemode: false }));
    expect(subject.startsWith('[TESTE] ')).toBe(true);
    expect(text).toContain('Modo: teste');
    expect(text).toContain('Dashboard: https://dashboard.stripe.com/test/payments/pi_1');
  });

  it('uses the invoice link and renewal origin for renewals', () => {
    const { text } = formatAlert(
      row({ alertKey: 'in:in_1', checkoutSessionId: null, invoiceId: 'in_1', paymentIntentId: null }),
    );
    expect(text).toContain('Origem: Renovação de assinatura');
    expect(text).toContain('ID: in_1');
    expect(text).toContain('Dashboard: https://dashboard.stripe.com/invoices/in_1');
  });

  it('falls back to a dashboard search when no payment or invoice id exists', () => {
    const { text } = formatAlert(row({ paymentIntentId: null, livemode: false }));
    expect(text).toContain('Dashboard: https://dashboard.stripe.com/test/search?query=cs_1');
  });
});

describe('sendViaResend', () => {
  const base = { apiKey: 're_test_1', from: 'a <a@example.com>', to: 'dono@example.com', subject: 's', text: 't', idempotencyKey: 'sales-alert/cs:cs_1' };
  const ok = (body: unknown, status = 200) => new Response(JSON.stringify(body), { status });

  it('is sent only with 2xx and a string id, sending the idempotency key', async () => {
    const fetchImpl = vi.fn(async () => ok({ id: 're_msg_1' }));
    const r = await sendViaResend({ ...base, fetchImpl: fetchImpl as unknown as typeof fetch });
    expect(r).toEqual({ ok: true, id: 're_msg_1' });
    const [url, init] = fetchImpl.mock.calls[0] as unknown as [string, RequestInit];
    expect(url).toBe('https://api.resend.com/emails');
    const headers = init.headers as Record<string, string>;
    expect(headers.Authorization).toBe('Bearer re_test_1');
    expect(headers['Idempotency-Key']).toBe('sales-alert/cs:cs_1');
    expect(headers['Content-Type']).toBe('application/json');
  });

  it('2xx without id is a transient failure', async () => {
    const r = await sendViaResend({ ...base, fetchImpl: (async () => ok({})) as unknown as typeof fetch });
    expect(r).toEqual({ ok: false, code: 'resend_no_id', permanent: false });
  });

  it('5xx and 429 are transient', async () => {
    for (const status of [500, 429]) {
      const r = await sendViaResend({ ...base, fetchImpl: (async () => ok({}, status)) as unknown as typeof fetch });
      expect(r).toEqual({ ok: false, code: `resend_${status}`, permanent: false });
    }
  });

  it('other 4xx are permanent, e.g. unverified domain 403', async () => {
    const r403 = await sendViaResend({ ...base, fetchImpl: (async () => ok({ message: 'x' }, 403)) as unknown as typeof fetch });
    expect(r403).toEqual({ ok: false, code: 'resend_403', permanent: true });
    const r422 = await sendViaResend({ ...base, fetchImpl: (async () => ok({}, 422)) as unknown as typeof fetch });
    expect(r422).toEqual({ ok: false, code: 'resend_422', permanent: true });
  });

  it('409 concurrent_idempotent_requests is transient, not permanent', async () => {
    const r = await sendViaResend({
      ...base,
      fetchImpl: (async () => ok({ name: 'concurrent_idempotent_requests', message: 'x' }, 409)) as unknown as typeof fetch,
    });
    expect(r).toEqual({ ok: false, code: 'resend_409', permanent: false });
  });

  it('network error is transient', async () => {
    const r = await sendViaResend({ ...base, fetchImpl: (async () => { throw new TypeError('fetch failed'); }) as unknown as typeof fetch });
    expect(r).toEqual({ ok: false, code: 'resend_network', permanent: false });
  });

  it('timeout aborts and is transient', async () => {
    const hang = (_url: string, init: RequestInit) =>
      new Promise((_, reject) =>
        init.signal?.addEventListener('abort', () => reject(Object.assign(new Error('aborted'), { name: 'AbortError' }))),
      );
    const r = await sendViaResend({ ...base, timeoutMs: 5, fetchImpl: hang as unknown as typeof fetch });
    expect(r).toEqual({ ok: false, code: 'resend_timeout', permanent: false });
  });
});

describe('createSalesAlertDispatcher', () => {
  it('stays off without all three env vars and never touches the store', async () => {
    const { store } = setup();
    await store.enqueue(alert());
    const sendEmail = vi.fn();
    const d = createSalesAlertDispatcher({ store, env: env({ SALES_ALERT_FROM: '' }), sendEmail });
    expect(d.enabled).toBe(false);
    await d.dispatch('cs:cs_1');
    expect(await d.sweep(10)).toBe(0);
    expect(sendEmail).not.toHaveBeenCalled();
    expect(store.rows.get('cs:cs_1')?.notificationStatus).toBe('pending');
  });

  it('sends once and marks sent with the provider id', async () => {
    const { store } = setup();
    await store.enqueue(alert());
    const sendEmail = vi.fn<(m: OutgoingMail) => Promise<SendResult>>(async () => ({ ok: true as const, id: 're_msg_1' }));
    const d = createSalesAlertDispatcher({ store, env: env(), sendEmail });
    expect(d.enabled).toBe(true);
    await d.dispatch('cs:cs_1');
    expect(sendEmail).toHaveBeenCalledTimes(1);
    expect(sendEmail.mock.calls[0]?.[0]).toMatchObject({
      to: 'dono@example.com',
      from: 'Alertas <alertas@example.com>',
      idempotencyKey: 'sales-alert/cs:cs_1',
    });
    const r = store.rows.get('cs:cs_1');
    expect(r?.notificationStatus).toBe('sent');
    expect(r?.providerMessageId).toBe('re_msg_1');
  });

  it('two concurrent dispatches send once', async () => {
    const { store } = setup();
    await store.enqueue(alert());
    const sendEmail = vi.fn<(m: OutgoingMail) => Promise<SendResult>>(async () => ({ ok: true as const, id: 're_1' }));
    const d = createSalesAlertDispatcher({ store, env: env(), sendEmail });
    await Promise.all([d.dispatch('cs:cs_1'), d.dispatch('cs:cs_1')]);
    expect(sendEmail).toHaveBeenCalledTimes(1);
  });

  it('transient failure is failed with attempts 1; permanent is dead at once', async () => {
    const { store } = setup();
    await store.enqueue(alert());
    await store.enqueue(alert({ alertKey: 'cs:cs_2', checkoutSessionId: 'cs_2' }));
    const sendEmail = vi
      .fn()
      .mockResolvedValueOnce({ ok: false, code: 'resend_500', permanent: false })
      .mockResolvedValueOnce({ ok: false, code: 'resend_403', permanent: true });
    const d = createSalesAlertDispatcher({ store, env: env(), sendEmail });
    await d.dispatch('cs:cs_1');
    await d.dispatch('cs:cs_2');
    expect(store.rows.get('cs:cs_1')).toMatchObject({ notificationStatus: 'failed', attempts: 1, lastError: 'resend_500' });
    expect(store.rows.get('cs:cs_2')).toMatchObject({ notificationStatus: 'dead', attempts: 1, lastError: 'resend_403' });
  });

  it('retries with the same idempotency key and stops at 5 attempts', async () => {
    const { store, tick } = setup();
    await store.enqueue(alert());
    const sendEmail = vi.fn<(m: OutgoingMail) => Promise<SendResult>>(async () => ({ ok: false as const, code: 'resend_500', permanent: false }));
    const d = createSalesAlertDispatcher({ store, env: env(), sendEmail });
    await d.dispatch('cs:cs_1');
    for (let i = 2; i <= 5; i++) {
      tick(13 * 60 * MIN);
      expect(await d.sweep(10)).toBe(1);
    }
    expect(sendEmail).toHaveBeenCalledTimes(5);
    const keys = new Set(sendEmail.mock.calls.map((c) => (c[0] as { idempotencyKey: string }).idempotencyKey));
    expect([...keys]).toEqual(['sales-alert/cs:cs_1']);
    expect(store.rows.get('cs:cs_1')).toMatchObject({ notificationStatus: 'dead', attempts: 5 });
    tick(13 * 60 * MIN);
    expect(await d.sweep(10)).toBe(0);
  });

  it('sweep resends a failed alert after backoff and an expired lease', async () => {
    const { store, tick } = setup();
    await store.enqueue(alert());
    await store.enqueue(alert({ alertKey: 'cs:cs_2', checkoutSessionId: 'cs_2' }));
    const sendEmail = vi
      .fn()
      .mockResolvedValueOnce({ ok: false, code: 'resend_500', permanent: false })
      .mockResolvedValue({ ok: true, id: 're_x' });
    const d = createSalesAlertDispatcher({ store, env: env(), sendEmail });
    await store.claim('cs:cs_2', 120); // worker crashed mid-send, lease 120s
    await d.dispatch('cs:cs_1'); // fails, retry in 1 min
    tick(121_000);
    expect(await d.sweep(10)).toBe(2);
    expect(store.rows.get('cs:cs_1')?.notificationStatus).toBe('sent');
    expect(store.rows.get('cs:cs_2')?.notificationStatus).toBe('sent');
  });

  it('live mode skips test alerts as dead without sending', async () => {
    const { store } = setup();
    await store.enqueue(alert({ livemode: false }));
    const sendEmail = vi.fn();
    const d = createSalesAlertDispatcher({ store, env: env({ SALES_ALERT_MODE: 'live' }), sendEmail });
    await d.dispatch('cs:cs_1');
    expect(sendEmail).not.toHaveBeenCalled();
    expect(store.rows.get('cs:cs_1')).toMatchObject({ notificationStatus: 'dead', lastError: 'mode_filtered' });
  });

  it('never throws when the store fails, and logs only keys and codes', async () => {
    const { store } = setup();
    await store.enqueue(alert());
    const logs: unknown[] = [];
    const broken: SalesAlertStore = {
      ...store,
      claim: async () => { throw new Error('db down dono@example.com'); },
      claimDue: async () => { throw new Error('db down'); },
    };
    const d = createSalesAlertDispatcher({ store: broken, env: env(), sendEmail: vi.fn(), log: (e) => logs.push(e) });
    await expect(d.dispatch('cs:cs_1')).resolves.toBeUndefined();
    await expect(d.sweep(10)).resolves.toBe(0);
    expect(JSON.stringify(logs)).not.toContain('dono@example.com');
  });

  it('a late worker whose lease expired cannot overwrite the new worker result, and only logs a code', async () => {
    const { store, tick } = setup();
    await store.enqueue(alert());
    const logs: unknown[] = [];
    let release!: (r: SendResult) => void;
    const slow = new Promise<SendResult>((res) => { release = res; });
    const sendEmail = vi
      .fn<(m: OutgoingMail) => Promise<SendResult>>()
      .mockReturnValueOnce(slow)
      .mockResolvedValue({ ok: true as const, id: 're_new' });
    const d = createSalesAlertDispatcher({ store, env: env(), sendEmail, log: (e) => logs.push(e) });
    const late = d.dispatch('cs:cs_1'); // attempts 1, hangs in send
    await vi.waitFor(() => expect(sendEmail).toHaveBeenCalledTimes(1));
    tick(121_000);
    expect(await d.sweep(10)).toBe(1); // attempts 2, sent
    release({ ok: false, code: 'resend_403', permanent: true });
    await late;
    expect(store.rows.get('cs:cs_1')).toMatchObject({ notificationStatus: 'sent', providerMessageId: 're_new', attempts: 2, lastError: null });
    expect(logs).toContainEqual({ event: 'sales_alert_stale_attempt', alertKey: 'cs:cs_1', code: 'resend_403' });
  });

  it('a late worker that delivered cannot downgrade a reclaimed row either, and logs the stale markSent', async () => {
    const { store, tick } = setup();
    await store.enqueue(alert());
    const logs: unknown[] = [];
    let release!: (r: SendResult) => void;
    const slow = new Promise<SendResult>((res) => { release = res; });
    const sendEmail = vi
      .fn<(m: OutgoingMail) => Promise<SendResult>>()
      .mockReturnValueOnce(slow)
      .mockResolvedValue({ ok: false as const, code: 'resend_500', permanent: false });
    const d = createSalesAlertDispatcher({ store, env: env(), sendEmail, log: (e) => logs.push(e) });
    const late = d.dispatch('cs:cs_1');
    await vi.waitFor(() => expect(sendEmail).toHaveBeenCalledTimes(1));
    tick(121_000);
    await d.sweep(10); // attempts 2 -> failed
    release({ ok: true, id: 're_late' });
    await late;
    // the late send was delivered but the fence refused markSent: row stays with the current attempt state
    expect(store.rows.get('cs:cs_1')).toMatchObject({ notificationStatus: 'failed', attempts: 2, lastError: 'resend_500', providerMessageId: null });
    expect(logs).toContainEqual({ event: 'sales_alert_stale_attempt', alertKey: 'cs:cs_1' });
  });

  it('a markSent failure after a successful send does not throw or resend', async () => {
    const { store } = setup();
    await store.enqueue(alert());
    const sendEmail = vi.fn<(m: OutgoingMail) => Promise<SendResult>>(async () => ({ ok: true as const, id: 're_1' }));
    const broken: SalesAlertStore = { ...store, markSent: async () => { throw new Error('down'); } };
    const d = createSalesAlertDispatcher({ store: broken, env: env(), sendEmail });
    await expect(d.dispatch('cs:cs_1')).resolves.toBeUndefined();
    expect(sendEmail).toHaveBeenCalledTimes(1);
  });

  it('a sender that throws is a transient failure', async () => {
    const { store } = setup();
    await store.enqueue(alert());
    const d = createSalesAlertDispatcher({ store, env: env(), sendEmail: async () => { throw new Error('boom'); } });
    await d.dispatch('cs:cs_1');
    expect(store.rows.get('cs:cs_1')).toMatchObject({ notificationStatus: 'failed', lastError: 'send_error' });
  });
  it('two concurrent sweeps (two workers) send each due alert once', async () => {
    const { store } = setup();
    await store.enqueue(alert());
    await store.enqueue(alert({ alertKey: 'cs:cs_2', checkoutSessionId: 'cs_2' }));
    const sendEmail = vi.fn<(m: OutgoingMail) => Promise<SendResult>>(async () => ({ ok: true as const, id: 're_1' }));
    const d = createSalesAlertDispatcher({ store, env: env(), sendEmail });
    const [a, b] = await Promise.all([d.sweep(10), d.sweep(10)]);
    expect(a + b).toBe(2);
    expect(sendEmail).toHaveBeenCalledTimes(2);
  });
});

describe('dispatcher over the real Resend transport', () => {
  afterEach(() => vi.unstubAllGlobals());
  const stubResend = (...responses: Response[]) => {
    const fetchMock = vi.fn<(url: string, init?: RequestInit) => Promise<Response>>(async () => responses.shift()!);
    vi.stubGlobal('fetch', fetchMock);
    return fetchMock;
  };
  it('unverified domain (403) makes the row dead after one attempt, sweep never resends it', async () => {
    const { store, tick } = setup();
    await store.enqueue(alert());
    const fetchMock = stubResend(new Response('{"message":"domain not verified"}', { status: 403 }));
    const d = createSalesAlertDispatcher({ store, env: env(), log: () => {} });
    await d.dispatch('cs:cs_1');
    tick(13 * 60 * MIN);
    expect(await d.sweep(10)).toBe(0);
    expect(fetchMock).toHaveBeenCalledTimes(1);
    expect(store.rows.get('cs:cs_1')).toMatchObject({ notificationStatus: 'dead', attempts: 1, lastError: 'resend_403' });
  });
  it('Resend 503 then 200: failed, sweep after backoff resends with the same idempotency key', async () => {
    const { store, tick } = setup();
    await store.enqueue(alert());
    const fetchMock = stubResend(new Response('{}', { status: 503 }), new Response('{"id":"re_ok"}', { status: 200 }));
    const d = createSalesAlertDispatcher({ store, env: env(), log: () => {} });
    await d.dispatch('cs:cs_1');
    expect(store.rows.get('cs:cs_1')).toMatchObject({ notificationStatus: 'failed', attempts: 1, lastError: 'resend_503' });
    tick(MIN);
    expect(await d.sweep(10)).toBe(1);
    expect(store.rows.get('cs:cs_1')).toMatchObject({ notificationStatus: 'sent', providerMessageId: 're_ok' });
    const keys = fetchMock.mock.calls.map((c) => ((c[1] as RequestInit).headers as Record<string, string>)['Idempotency-Key']);
    expect(keys).toEqual(['sales-alert/cs:cs_1', 'sales-alert/cs:cs_1']);
  });
});
