import { createHash, randomInt, timingSafeEqual } from 'node:crypto';
import type { FastifyInstance, FastifyReply, FastifyRequest } from 'fastify';
import { isIP } from 'node:net';
import { LEAD_CONSENT_VERSION, leadInvalidFields, leadRequestSchema, type ServerEnv } from '@knust/validation';
import { LeadConstraintError, LeadPublicIdCollisionError, type LeadRow, type LeadStore } from './billing/leads-store.js';
import { sendViaResend, type OutgoingMail, type SendResult } from './sales-alerts.js';

const LEASE_SECONDS = 120;
const ALERT_BUDGET_MS = 4000;
const HONEYPOT_DELAY_MS = 400;
const SWEEP_LIMIT = 10;
const OPPORTUNISTIC_SWEEP = 2;
const BODY_LIMIT = 16_384;
const DEDUPE_WINDOW_MS = 10 * 60_000;
const PROBLEM_PREVIEW_CHARS = 500;
const ID_ALPHABET = '0123456789ABCDEFGHJKMNPQRSTVWXYZ'; // Crockford base32
const ID_COLLISION_RETRIES = 3;

/** Control chars (keeps \n) become spaces, so the mail text never carries \r or escape codes. */
const mailSafe = (v: string) => v.replace(/[\p{Cc}\p{Zl}\p{Zp}]/gu, (c) => (c === '\n' ? c : ' '));

export function formatLeadEmail(row: LeadRow): { subject: string; text: string } {
  const chars = Array.from(row.problem);
  const problem = chars.length > PROBLEM_PREVIEW_CHARS ? `${chars.slice(0, PROBLEM_PREVIEW_CHARS).join('')}...` : row.problem;
  // The subject never carries visitor data: only the service slug and the lead id.
  const subject = `Novo lead Knust Labs | ${row.service} | ${row.publicId}`;
  const text = [
    'NOVO LEAD',
    `ID: ${row.publicId}`,
    `Servico: ${row.service}`,
    `Nome: ${row.name}`,
    `E-mail: ${row.email}`,
    ...(row.company ? [`Empresa: ${row.company}`] : []),
    'Problema:',
    problem,
  ]
    .map(mailSafe)
    .join('\n');
  return { subject, text };
}

/** Never carries personal data: ids and codes only. */
export interface LeadLog {
  event: string;
  publicId?: string;
  code?: string;
}

export interface LeadNotifierDeps {
  store: LeadStore;
  env: ServerEnv;
  sendEmail?: (mail: OutgoingMail) => Promise<SendResult>;
  log?: (entry: LeadLog) => void;
}

export interface LeadNotifier {
  enabled: boolean;
  dispatch(publicId: string): Promise<void>;
  sweep(limit: number): Promise<number>;
}

// TODO(owner): visitor confirmation e-mail (acknowledgement to the lead). Not implemented: see docs/LEADS.md.
export function createLeadNotifier(deps: LeadNotifierDeps): LeadNotifier {
  const { store, env } = deps;
  const apiKey = env.RESEND_API_KEY;
  const to = env.LEAD_ALERT_EMAIL;
  const from = env.LEAD_ALERT_FROM;
  const enabled = Boolean(apiKey && to && from);
  const send = deps.sendEmail ?? ((mail: OutgoingMail) => sendViaResend({ ...mail, apiKey: apiKey ?? '' }));
  const log = deps.log ?? ((entry: LeadLog) => console.warn(JSON.stringify(entry)));

  const markFailed = async (row: LeadRow, code: string, permanent: boolean) => {
    const { publicId } = row;
    try {
      // false = a newer claim owns the row (lease expired); never overwrite it.
      if (!(await store.markFailed(publicId, code, { permanent }, row.attempts))) {
        log({ event: 'lead_alert_stale_attempt', publicId, code });
      }
    } catch {
      log({ event: 'lead_alert_mark_failed_error', publicId, code });
    }
  };

  // Never throws. The row is already claimed, so every outcome ends in markSent or markFailed.
  const deliver = async (row: LeadRow): Promise<void> => {
    let mail: OutgoingMail;
    try {
      const f = formatLeadEmail(row);
      mail = { to: to!, from: from!, subject: f.subject, text: f.text, idempotencyKey: `lead-alert/${row.publicId}` };
    } catch {
      return markFailed(row, 'format_error', true);
    }
    let result: SendResult;
    try {
      result = await send(mail);
    } catch {
      result = { ok: false, code: 'send_error', permanent: false };
    }
    if (!result.ok) return markFailed(row, result.code, result.permanent);
    try {
      if (!(await store.markSent(row.publicId, result.id, row.attempts))) {
        log({ event: 'lead_alert_stale_attempt', publicId: row.publicId });
      }
    } catch {
      // Idempotency-Key covers a duplicate send, so only log.
      log({ event: 'lead_alert_mark_sent_error', publicId: row.publicId });
    }
  };

  return {
    enabled,
    async dispatch(publicId) {
      if (!enabled) return;
      try {
        const row = await store.claim(publicId, LEASE_SECONDS);
        if (row) await deliver(row);
      } catch {
        log({ event: 'lead_alert_claim_error', publicId });
      }
    },
    async sweep(limit) {
      if (!enabled) return 0;
      try {
        const rows = await store.claimDue(limit, LEASE_SECONDS);
        for (const row of rows) await deliver(row);
        return rows.length;
      } catch {
        log({ event: 'lead_alert_sweep_error' });
        return 0;
      }
    },
  };
}

export interface LeadRouteDeps {
  env: ServerEnv;
  store?: LeadStore;
  notifier?: LeadNotifier;
  log?: (entry: LeadLog) => void;
  now?: () => Date;
  /** Constant wait on the honeypot path so it is not told apart by timing. */
  honeypotDelayMs?: number;
  /** Time the request waits for the alert e-mail before answering anyway. */
  alertBudgetMs?: number;
}

/** KL-YYYYMMDD-XXXX: UTC date + 4 Crockford chars (randomInt, never Math.random). */
export function generatePublicId(now: Date): string {
  const day = now.toISOString().slice(0, 10).replaceAll('-', '');
  let suffix = '';
  for (let i = 0; i < 4; i++) suffix += ID_ALPHABET[randomInt(ID_ALPHABET.length)];
  return `KL-${day}-${suffix}`;
}

const sha256Hex = (value: string) => createHash('sha256').update(value).digest('hex');
const digest = (value: string) => createHash('sha256').update(value).digest();

const ERROR_MESSAGES: Record<number, string> = {
  413: 'Payload too large',
  415: 'Unsupported media type',
  429: 'Too many requests',
};

const firstValid = (value: string | string[] | undefined): string | undefined => {
  const v = (Array.isArray(value) ? value[0] : value)?.split(',')[0]?.trim();
  return v && isIP(v) ? v : undefined;
};

/**
 * Rate-limit key: the client IP. On Vercel `x-vercel-forwarded-for` is set by the platform and
 * cannot be spoofed by the client; `x-real-ip` and req.ip (needs TRUST_PROXY) are fallbacks.
 * Empty or non-IP header values are ignored.
 */
export function clientIp(req: FastifyRequest): string {
  return firstValid(req.headers['x-vercel-forwarded-for']) ?? firstValid(req.headers['x-real-ip']) ?? req.ip;
}

function requireJson(req: FastifyRequest, reply: FastifyReply, done: (err?: Error) => void): void {
  if (!/^application\/json\s*(;|$)/i.test(req.headers['content-type'] ?? '')) {
    reply.status(415).send({ error: { code: 'request_error', message: ERROR_MESSAGES[415] } });
    return;
  }
  done();
}

export function registerLeadRoutes(app: FastifyInstance, deps: LeadRouteDeps): void {
  const now = deps.now ?? (() => new Date());
  const log = deps.log ?? ((entry: LeadLog) => console.warn(JSON.stringify(entry)));

  app.post(
    '/leads',
    {
      bodyLimit: BODY_LIMIT,
      config: { rateLimit: { max: 5, timeWindow: '10 minutes', keyGenerator: clientIp } },
      onRequest: requireJson,
      // Framework errors (413, malformed JSON, 429) get fixed messages: nothing from the request is echoed.
      errorHandler: (err, _req, reply) => {
        const status = err.statusCode && err.statusCode >= 400 ? err.statusCode : 500;
        if (status >= 500) {
          return reply.status(500).send({ error: { code: 'internal_error', message: 'Internal error' } });
        }
        return reply.status(status).send({
          error: { code: 'request_error', message: status === 400 ? 'Invalid lead request' : (ERROR_MESSAGES[status] ?? 'Bad request') },
        });
      },
    },
    async (req, reply) => {
      const { store, notifier } = deps;
      // Intake is opt-in (LEADS_INTAKE_ENABLED=true); the retention cron is not gated by it.
      if (!deps.env.LEADS_INTAKE_ENABLED || !store) {
        return reply.status(503).send({ error: { code: 'leads_unavailable', message: 'Leads unavailable' } });
      }

      const parsed = leadRequestSchema.safeParse(req.body);
      if (!parsed.success) {
        return reply.status(400).send({
          error: { code: 'request_error', message: 'Invalid lead request', fields: leadInvalidFields(parsed.error) },
        });
      }
      const lead = parsed.data;

      // Honeypot: pretend success with a well-formed id that was never stored.
      if (lead.website?.trim()) {
        await new Promise((resolve) => setTimeout(resolve, deps.honeypotDelayMs ?? HONEYPOT_DELAY_MS));
        return reply.status(201).send({ id: generatePublicId(now()), status: 'received' });
      }

      const idempotencyKey =
        lead.idempotencyKey ??
        `h:${sha256Hex(`${lead.email}|${lead.service}|${lead.problem}|${Math.floor(now().getTime() / DEDUPE_WINDOW_MS)}`)}`;

      let result: { publicId: string; inserted: boolean } | undefined;
      try {
        for (let attempt = 0; !result; attempt++) {
          try {
            result = await store.insert({
              publicId: generatePublicId(now()),
              idempotencyKey,
              name: lead.name,
              email: lead.email,
              company: lead.company,
              segment: lead.segment,
              service: lead.service,
              problem: lead.problem,
              systems: lead.systems,
              deadline: lead.deadline,
              budget: lead.budget,
              extra: lead.extra,
              details: (lead.details ?? {}) as Record<string, unknown>,
              source: lead.source ?? {},
              consentVersion: LEAD_CONSENT_VERSION,
            });
          } catch (err) {
            if (!(err instanceof LeadPublicIdCollisionError) || attempt + 1 >= ID_COLLISION_RETRIES) throw err;
          }
        }
      } catch (err) {
        if (err instanceof LeadConstraintError) {
          log({ event: 'lead_constraint_rejected' });
          return reply.status(400).send({ error: { code: 'request_error', message: 'Invalid lead request' } });
        }
        log({ event: 'lead_insert_error' });
        return reply.status(500).send({ error: { code: 'internal_error', message: 'Internal error' } });
      }

      // The function is frozen after the response on Vercel, so the alert is awaited within a budget.
      // Alert failures never change the HTTP outcome: the lead is already stored.
      if (notifier?.enabled) {
        const deadline = Date.now() + (deps.alertBudgetMs ?? ALERT_BUDGET_MS);
        const within = async (work: () => Promise<unknown>) => {
          const remaining = deadline - Date.now();
          if (remaining <= 0) return;
          let timer: NodeJS.Timeout | undefined;
          try {
            await Promise.race([
              work(),
              new Promise<never>((_, reject) => {
                timer = setTimeout(() => reject(new Error('alert budget exceeded')), remaining);
              }),
            ]);
          } catch {
            log({ event: 'lead_alert_step_failed', publicId: result!.publicId });
          } finally {
            clearTimeout(timer);
          }
        };
        if (result.inserted) await within(() => notifier.dispatch(result!.publicId));
        await within(() => notifier.sweep(OPPORTUNISTIC_SWEEP));
      }

      return reply.status(201).send({ id: result.publicId, status: 'received' });
    },
  );
}

/**
 * Daily Vercel cron: purges expired leads and retries failed and lease-expired alerts.
 * Token: exact `Bearer <CRON_SECRET>`. One step failing never skips the other.
 */
export function registerLeadRetryRoute(
  app: FastifyInstance,
  deps: { env: ServerEnv; store?: LeadStore; notifier?: LeadNotifier; log?: (entry: LeadLog) => void },
): void {
  const log = deps.log ?? ((entry: LeadLog) => console.warn(JSON.stringify(entry)));

  app.get('/internal/leads/retry', async (req, reply) => {
    const secret = deps.env.CRON_SECRET;
    const { store, notifier } = deps;
    // Checked before the token: an unavailable endpoint reveals nothing about auth.
    if (!secret || !store) {
      return reply.status(503).send({ error: { code: 'leads_unavailable', message: 'Leads unavailable' } });
    }
    const authorized = timingSafeEqual(digest(req.headers.authorization ?? ''), digest(`Bearer ${secret}`));
    if (!authorized) return reply.status(401).send();

    let failed = false;
    const step = async (event: string, work: () => Promise<number>) => {
      try {
        return await work();
      } catch {
        failed = true;
        log({ event });
        return 0;
      }
    };
    // Purge first: it is cheap, and the sweep waits on e-mail sends.
    const purged = await step('lead_purge_error', () => store.purgeExpired());
    const processed = await step('lead_alert_sweep_error', async () => (notifier ? notifier.sweep(SWEEP_LIMIT) : 0));
    if (failed) {
      return reply.status(500).send({ error: { code: 'leads_cron_failed', message: 'Cron failed' } });
    }
    return { processed, purged };
  });
}
