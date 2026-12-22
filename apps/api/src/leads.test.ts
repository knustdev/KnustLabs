import { afterEach, describe, expect, it, vi } from 'vitest';
import type { FastifyInstance } from 'fastify';
import { LEAD_CONSENT_VERSION, LEAD_PUBLIC_ID_RE, parseServerEnv } from '@knust/validation';
import { buildApp } from './app.js';
import { createMemoryLeadStore, LeadConstraintError, LeadPublicIdCollisionError, type LeadStore } from './billing/leads-store.js';
import { createLeadNotifier, formatLeadEmail, generatePublicId, type LeadLog } from './leads.js';
import type { OutgoingMail, SendResult } from './sales-alerts.js';

const MIN = 60_000;
const START = Date.parse('2026-01-01T00:00:00Z');
const SECRET = 'segredo-de-teste-1234567890';
const ENV = {
  RESEND_API_KEY: 're_test_1',
  LEAD_ALERT_EMAIL: 'dono@example.com',
  LEAD_ALERT_FROM: 'Leads <leads@example.com>',
  LEADS_INTAKE_ENABLED: 'true',
};
const NAME = 'Maria Souza';
const EMAIL = 'maria.souza@example.com';
const PROBLEM = 'Preciso automatizar o envio de relatorios semanais.';
const body = (over: Record<string, unknown> = {}) => ({
  name: NAME,
  email: EMAIL,
  service: 'automatizacao-de-processos',
  problem: PROBLEM,
  consent: true,
  ...over,
});

let nowMs = START;
const clock = () => new Date(nowMs);
const apps: FastifyInstance[] = [];

afterEach(async () => {
  while (apps.length) await apps.pop()!.close();
  vi.restoreAllMocks();
  nowMs = START;
});

async function build(
  envOver: Record<string, string> = {},
  o: { sendEmail?: (mail: OutgoingMail) => Promise<SendResult>; store?: LeadStore; noLeads?: boolean; honeypotDelayMs?: number; alertBudgetMs?: number } = {},
) {
  const env = parseServerEnv({ NODE_ENV: 'test', CRON_SECRET: SECRET, ...ENV, ...envOver });
  const memory = createMemoryLeadStore(clock);
  const store = o.store ?? memory;
  const sendEmail = vi.fn(o.sendEmail ?? (async (): Promise<SendResult> => ({ ok: true, id: 'em_1' })));
  const logs: LeadLog[] = [];
  const notifier = createLeadNotifier({ store, env, sendEmail, log: (e) => logs.push(e) });
  const app = await buildApp(env, o.noLeads ? {} : { leads: { store, notifier, now: clock, honeypotDelayMs: o.honeypotDelayMs ?? 0, alertBudgetMs: o.alertBudgetMs } });
  apps.push(app);
  return { app, store: memory, sendEmail, logs };
}

const post = (app: FastifyInstance, payload: unknown, headers: Record<string, string> = { 'content-type': 'application/json' }) =>
  app.inject({ method: 'POST', url: '/leads', headers, payload: typeof payload === 'string' ? payload : JSON.stringify(payload) });

describe('POST /leads', () => {
  it('201 with a well-formed id, stores the lead and sends one e-mail', async () => {
    const { app, store, sendEmail } = await build();
    const res = await post(app, body());
    expect(res.statusCode).toBe(201);
    const json = res.json();
    expect(json.status).toBe('received');
    expect(json.id).toMatch(LEAD_PUBLIC_ID_RE);
    expect(store.rows.get(json.id)?.input).toMatchObject({ name: NAME, email: EMAIL, service: 'automatizacao-de-processos' });
    expect(sendEmail).toHaveBeenCalledTimes(1);
    expect(store.rows.get(json.id)?.notificationStatus).toBe('sent');
  });

  it('keeps the lead when sendEmail throws, fails transiently or fails permanently', async () => {
    const cases: [string, () => Promise<SendResult>, string][] = [
      ['throws', async () => { throw new Error(`boom ${EMAIL}`); }, 'failed'],
      ['transient', async () => ({ ok: false, code: 'resend_503', permanent: false }), 'failed'],
      ['permanent', async () => ({ ok: false, code: 'resend_403', permanent: true }), 'dead'],
    ];
    for (const [, send, status] of cases) {
      const { app, store } = await build({}, { sendEmail: send });
      const res = await post(app, body());
      expect(res.statusCode).toBe(201);
      expect(store.rows.get(res.json().id)?.notificationStatus).toBe(status);
    }
  });

  it('201 with the same id for the same idempotency key, without a second e-mail', async () => {
    const { app, store, sendEmail } = await build();
    const key = '3f1c2d4e-5a6b-4c7d-8e9f-0a1b2c3d4e5f';
    const a = await post(app, body({ idempotencyKey: key }));
    const b = await post(app, body({ idempotencyKey: key }));
    expect(a.statusCode).toBe(201);
    expect(b.statusCode).toBe(201);
    expect(b.json()).toEqual(a.json());
    expect(store.rows.size).toBe(1);
    expect(sendEmail).toHaveBeenCalledTimes(1);
  });

  it('201 with the same id for the same e-mail, service and problem inside the 10 minute window, new lead after it', async () => {
    const { app, store } = await build();
    const a = await post(app, body());
    nowMs += 1 * MIN;
    const b = await post(app, body());
    expect(b.statusCode).toBe(201);
    expect(b.json()).toEqual(a.json());
    nowMs += 10 * MIN;
    const c = await post(app, body());
    expect(c.statusCode).toBe(201);
    expect(store.rows.size).toBe(2);
  });

  it('honeypot: 201 with a fake well-formed id and nothing stored or sent', async () => {
    const { app, store, sendEmail } = await build();
    const res = await post(app, body({ website: 'http://spam.example' }));
    expect(res.statusCode).toBe(201);
    expect(res.json().id).toMatch(LEAD_PUBLIC_ID_RE);
    expect(store.rows.size).toBe(0);
    expect(sendEmail).not.toHaveBeenCalled();
  });

  it('400 lists invalid field names and never echoes the input', async () => {
    const { app, store } = await build();
    const res = await post(app, body({ name: 'A', email: 'segredo-nao-email', consent: false, 'x<b>': 'valor-secreto' }));
    expect(res.statusCode).toBe(400);
    expect(res.json()).toEqual({
      error: { code: 'request_error', message: 'Invalid lead request', fields: expect.arrayContaining(['name', 'email', 'consent']) },
    });
    for (const leak of ['segredo-nao-email', 'valor-secreto', '<b>']) expect(res.body).not.toContain(leak);
    expect(store.rows.size).toBe(0);
  });

  it('400 on malformed JSON without echoing it', async () => {
    const { app } = await build();
    const res = await post(app, '{"name": "segredo-json", ');
    expect(res.statusCode).toBe(400);
    expect(res.body).not.toContain('segredo-json');
    expect(res.json().error.message).toBe('Invalid lead request');
  });

  it('415 for other content types', async () => {
    const { app } = await build();
    expect((await post(app, 'name=a', { 'content-type': 'application/x-www-form-urlencoded' })).statusCode).toBe(415);
    expect((await post(app, JSON.stringify(body()), { 'content-type': 'text/plain' })).statusCode).toBe(415);
  });

  it('413 above 16 KB', async () => {
    const { app, store } = await build();
    const res = await post(app, body({ extra: 'x'.repeat(17 * 1024) }));
    expect(res.statusCode).toBe(413);
    expect(store.rows.size).toBe(0);
  });

  it('429 on the 6th call from the same IP', async () => {
    const { app } = await build();
    for (let i = 0; i < 5; i++) {
      expect((await post(app, body({ problem: `${PROBLEM} ${i}` }))).statusCode).toBe(201);
    }
    const res = await post(app, body({ problem: `${PROBLEM} 6` }));
    expect(res.statusCode).toBe(429);
    expect(res.json().error.code).toBe('request_error');
  });

  it('503 while intake is off (the default), nothing stored or sent', async () => {
    for (const off of ['', 'false']) {
      const { app, store, sendEmail } = await build({ LEADS_INTAKE_ENABLED: off });
      const res = await post(app, body());
      expect(res.statusCode).toBe(503);
      expect(res.json().error.code).toBe('leads_unavailable');
      expect(store.rows.size).toBe(0);
      expect(sendEmail).not.toHaveBeenCalled();
    }
  });

  it('the cron keeps running while intake is off', async () => {
    const { app } = await build({ LEADS_INTAKE_ENABLED: 'false' });
    const res = await app.inject({ method: 'GET', url: '/internal/leads/retry', headers: { authorization: `Bearer ${SECRET}` } });
    expect(res.statusCode).toBe(200);
  });

  it('503 without a store', async () => {
    const { app } = await build({}, { noLeads: true });
    const res = await post(app, body());
    expect(res.statusCode).toBe(503);
    expect(res.json().error.code).toBe('leads_unavailable');
  });

  it('500 generic when the store fails, without leaking details or personal data', async () => {
    const failing: LeadStore = { ...createMemoryLeadStore(clock), insert: async () => { throw new Error(`supabase ${EMAIL}`); } };
    const warn = vi.spyOn(console, 'warn').mockImplementation(() => {});
    const { app } = await build({}, { store: failing });
    const res = await post(app, body());
    expect(res.statusCode).toBe(500);
    expect(res.json()).toEqual({ error: { code: 'internal_error', message: 'Internal error' } });
    expect(res.body).not.toContain(EMAIL);
    expect(JSON.stringify(warn.mock.calls)).not.toContain(EMAIL);
  });

  it('retries a public id collision up to 3 times', async () => {
    const memory = createMemoryLeadStore(clock);
    const insert = vi.fn(memory.insert);
    insert.mockRejectedValueOnce(new LeadPublicIdCollisionError()).mockRejectedValueOnce(new LeadPublicIdCollisionError());
    const { app } = await build({}, { store: { ...memory, insert } });
    expect((await post(app, body())).statusCode).toBe(201);
    expect(insert).toHaveBeenCalledTimes(3);

    const always = vi.fn(async (): Promise<{ publicId: string; inserted: boolean }> => { throw new LeadPublicIdCollisionError(); });
    const { app: app2 } = await build({}, { store: { ...memory, insert: always } });
    expect((await post(app2, body())).statusCode).toBe(500);
    expect(always).toHaveBeenCalledTimes(3);
  });

  it('stores without sending when the notifier is off (no alert env)', async () => {
    const { app, store, sendEmail } = await build({ RESEND_API_KEY: '', LEAD_ALERT_EMAIL: '', LEAD_ALERT_FROM: '' });
    const res = await post(app, body());
    expect(res.statusCode).toBe(201);
    expect(store.rows.size).toBe(1);
    expect(sendEmail).not.toHaveBeenCalled();
  });

  it('does not fall back to SALES_ALERT_* for the recipient', async () => {
    const { app, sendEmail } = await build({
      LEAD_ALERT_EMAIL: '',
      LEAD_ALERT_FROM: '',
      SALES_ALERT_EMAIL: 'vendas@example.com',
      SALES_ALERT_FROM: 'Vendas <vendas@example.com>',
    });
    await post(app, body());
    expect(sendEmail).not.toHaveBeenCalled();
  });

  it('e-mail: subject without visitor data, plain text body, no CR, only configured to/from', async () => {
    const { app, sendEmail } = await build();
    const res = await post(app, body({ name: 'Ana\r\nBcc: x@evil.test', problem: `linha1\r\nlinha2 ${'z'.repeat(600)}` }));
    const mail = sendEmail.mock.calls[0]![0];
    expect(mail.subject).toBe(`Novo lead Knust Labs | automatizacao-de-processos | ${res.json().id}`);
    expect(mail.subject).not.toContain('Ana');
    expect(mail.subject).not.toContain(EMAIL);
    expect(mail.to).toBe('dono@example.com');
    expect(mail.from).toBe('Leads <leads@example.com>');
    expect(mail.idempotencyKey).toBe(`lead-alert/${res.json().id}`);
    expect(mail.text).not.toContain('\r');
    expect(mail.text).toContain(`ID: ${res.json().id}`);
    expect(mail.text).toContain(EMAIL);
    expect(mail.text.split('Problema:\n')[1]!.length).toBeLessThanOrEqual(504);
    expect(mail.text).not.toMatch(/<html|<body/i);
  });

  it('logs ids and codes only, never personal data', async () => {
    const warn = vi.spyOn(console, 'warn').mockImplementation(() => {});
    const { app, logs } = await build({}, { sendEmail: async () => { throw new Error(`falha ${EMAIL} ${NAME}`); } });
    await post(app, body());
    const text = JSON.stringify([...logs, ...warn.mock.calls]);
    for (const pii of [EMAIL, NAME, PROBLEM, 'falha']) expect(text).not.toContain(pii);
  });
});

describe('POST /leads hardening', () => {
  it('stores the server consent version', async () => {
    const { app, store } = await build();
    const res = await post(app, body({ consentVersion: 'client' }));
    expect(res.statusCode).toBe(400);
    const ok = await post(app, body());
    expect(store.rows.get(ok.json().id)?.input.consentVersion).toBe(LEAD_CONSENT_VERSION);
  });

  it('counts emoji as one character (name of 1 emoji + 1 letter is valid, 61 emoji pairs fit)', async () => {
    const { app, store } = await build();
    const res = await post(app, body({ name: '😀a', problem: '😀'.repeat(10) }));
    expect(res.statusCode).toBe(201);
    expect(store.rows.get(res.json().id)?.input.problem).toBe('😀'.repeat(10));
    expect((await post(app, body({ name: '😀' }))).statusCode).toBe(400);
  });

  it('maps a database CHECK violation to 400, never 500', async () => {
    const store: LeadStore = { ...createMemoryLeadStore(clock), insert: async () => { throw new LeadConstraintError(); } };
    const { app } = await build({}, { store });
    const res = await post(app, body());
    expect(res.statusCode).toBe(400);
    expect(res.json()).toEqual({ error: { code: 'request_error', message: 'Invalid lead request' } });
  });

  it('rate limit buckets by x-vercel-forwarded-for, x-real-ip, then req.ip; invalid values are ignored', async () => {
    const { app } = await build();
    const withIp = (headers: Record<string, string>, i: number) =>
      post(app, body({ problem: `${PROBLEM} ${i}` }), { 'content-type': 'application/json', ...headers });
    for (let i = 0; i < 5; i++) expect((await withIp({ 'x-vercel-forwarded-for': '203.0.113.1' }, i)).statusCode).toBe(201);
    expect((await withIp({ 'x-vercel-forwarded-for': '203.0.113.1' }, 6)).statusCode).toBe(429);
    expect((await withIp({ 'x-vercel-forwarded-for': '203.0.113.2' }, 7)).statusCode).toBe(201);
    expect((await withIp({ 'x-real-ip': '203.0.113.3' }, 8)).statusCode).toBe(201);
    // Invalid header falls back to req.ip (127.0.0.1), which is a different bucket from the ones above.
    for (let i = 0; i < 5; i++) expect((await withIp({ 'x-vercel-forwarded-for': 'not-an-ip' }, 10 + i)).statusCode).toBe(201);
    expect((await withIp({ 'x-vercel-forwarded-for': '' }, 20)).statusCode).toBe(429);
  });

  it('keeps 201 and the stored lead when the e-mail exceeds the alert budget', async () => {
    const slow = () => new Promise<SendResult>((resolve) => setTimeout(() => resolve({ ok: true, id: 'late' }), 300));
    const { app, store } = await build({}, { sendEmail: slow, alertBudgetMs: 20 });
    const started = Date.now();
    const res = await post(app, body());
    expect(res.statusCode).toBe(201);
    expect(Date.now() - started).toBeLessThan(250);
    expect(store.rows.get(res.json().id)?.input.email).toBe(EMAIL);
    expect(store.rows.get(res.json().id)?.notificationStatus).toBe('sending');
  });

  it('honeypot waits the configured constant delay', async () => {
    const { app } = await build({}, { honeypotDelayMs: 60 });
    const started = Date.now();
    await post(app, body({ website: 'x' }));
    expect(Date.now() - started).toBeGreaterThanOrEqual(55);
  });
});

describe('formatLeadEmail', () => {
  it('truncates the problem to 500 chars and omits an empty company', () => {
    const row = {
      publicId: 'KL-20260101-AAAA', service: 'outro', name: 'N', email: 'e@example.com', company: null, problem: 'p'.repeat(900),
    } as unknown as Parameters<typeof formatLeadEmail>[0];
    const { text } = formatLeadEmail(row);
    expect(text).not.toContain('Empresa');
    expect(text.split('Problema:\n')[1]).toBe(`${'p'.repeat(500)}...`);
  });
});

describe('generatePublicId', () => {
  it('uses the UTC date and Crockford chars', () => {
    const id = generatePublicId(new Date('2026-12-31T23:59:59Z'));
    expect(id).toMatch(LEAD_PUBLIC_ID_RE);
    expect(id.startsWith('KL-20261231-')).toBe(true);
  });
});

describe('GET /internal/leads/retry', () => {
  const get = (app: FastifyInstance, authorization?: string) =>
    app.inject({ method: 'GET', url: '/internal/leads/retry', headers: authorization === undefined ? {} : { authorization } });

  it('401 without or with a wrong token', async () => {
    const { app } = await build();
    const none = await get(app);
    expect(none.statusCode).toBe(401);
    expect(none.body).toBe('');
    expect((await get(app, `Bearer ${SECRET}x`)).statusCode).toBe(401);
    expect((await get(app, SECRET)).statusCode).toBe(401);
  });

  it('503 without CRON_SECRET (before the token) and without a store', async () => {
    const a = await build({ CRON_SECRET: '', LEADS_INTAKE_ENABLED: 'false' });
    expect((await get(a.app, 'Bearer qualquer-coisa-1234567890')).statusCode).toBe(503);
    const b = await build({}, { noLeads: true });
    const res = await get(b.app, `Bearer ${SECRET}`);
    expect(res.statusCode).toBe(503);
    expect(res.json().error.code).toBe('leads_unavailable');
  });

  const YEAR_AND_A_DAY = 366 * 24 * 60 * MIN;

  it('purges expired leads even with the notifier off', async () => {
    const { app, store, sendEmail } = await build({ RESEND_API_KEY: '', LEAD_ALERT_EMAIL: '', LEAD_ALERT_FROM: '' });
    await post(app, body());
    nowMs += YEAR_AND_A_DAY;
    const res = await get(app, `Bearer ${SECRET}`);
    expect(res.statusCode).toBe(200);
    expect(res.json()).toEqual({ processed: 0, purged: 1 });
    expect(store.rows.size).toBe(0);
    expect(sendEmail).not.toHaveBeenCalled();
  });

  it('does not purge without the right token', async () => {
    const { app, store } = await build();
    await post(app, body());
    nowMs += YEAR_AND_A_DAY;
    expect((await get(app, `Bearer ${SECRET}x`)).statusCode).toBe(401);
    expect(store.rows.size).toBe(1);
  });

  it('a purge failure does not stop the sweep, then answers 500 without leaking the error', async () => {
    const memory = createMemoryLeadStore(clock);
    const failing: LeadStore = { ...memory, purgeExpired: async () => { throw new Error(`supabase ${EMAIL}`); } };
    const claimDue = vi.spyOn(failing, 'claimDue');
    const { app } = await build({}, { store: failing });
    const res = await get(app, `Bearer ${SECRET}`);
    expect(res.statusCode).toBe(500);
    expect(res.json().error.code).toBe('leads_cron_failed');
    expect(res.body).not.toContain(EMAIL);
    expect(claimDue).toHaveBeenCalledTimes(1);
  });

  it('a sweep failure does not stop the purge, then answers 500', async () => {
    const store = createMemoryLeadStore(clock);
    const purge = vi.spyOn(store, 'purgeExpired');
    const notifier = { enabled: true, dispatch: async () => {}, sweep: async () => { throw new Error('boom'); } };
    const app = await buildApp(parseServerEnv({ NODE_ENV: 'test', CRON_SECRET: SECRET, ...ENV }), { leads: { store, notifier } });
    apps.push(app);
    const res = await get(app, `Bearer ${SECRET}`);
    expect(res.statusCode).toBe(500);
    expect(purge).toHaveBeenCalledTimes(1);
  });

  it('sweep resends a failed lead whose retry is due, and the response carries no data', async () => {
    let calls = 0;
    const { app, store, sendEmail } = await build({}, {
      sendEmail: async () => (++calls === 1 ? { ok: false, code: 'resend_503', permanent: false } : { ok: true, id: 'em_2' }),
    });
    const id = (await post(app, body())).json().id as string;
    expect(store.rows.get(id)?.notificationStatus).toBe('failed');

    expect(await (await get(app, `Bearer ${SECRET}`)).json()).toEqual({ processed: 0, purged: 0 });
    nowMs += 2 * MIN;
    const res = await get(app, `Bearer ${SECRET}`);
    expect(res.statusCode).toBe(200);
    expect(res.json()).toEqual({ processed: 1, purged: 0 });
    expect(sendEmail).toHaveBeenCalledTimes(2);
    expect(store.rows.get(id)?.notificationStatus).toBe('sent');
    expect(res.body).not.toContain(EMAIL);
  });

  it('marks the lead dead after 5 failed attempts', async () => {
    const { app, store } = await build({}, { sendEmail: async () => ({ ok: false, code: 'resend_503', permanent: false }) });
    const id = (await post(app, body())).json().id as string;
    for (let i = 0; i < 4; i++) {
      nowMs += 13 * 60 * MIN;
      await get(app, `Bearer ${SECRET}`);
    }
    const row = store.rows.get(id)!;
    expect(row.attempts).toBe(5);
    expect(row.notificationStatus).toBe('dead');
    nowMs += 13 * 60 * MIN;
    expect((await get(app, `Bearer ${SECRET}`)).json()).toEqual({ processed: 0, purged: 0 });
  });
});
