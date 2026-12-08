import type Stripe from 'stripe';
import { PLANS } from '@knust/shared';
import { CHECKOUT_PLAN_IDS, type ServerEnv } from '@knust/validation';
import type { SalesAlertInput, SalesAlertRow, SalesAlertStore } from './billing/sales-alerts-store.js';
import { PRICE_ENV_BY_PLAN } from './checkout.js';

const LEASE_SECONDS = 120;
const RESEND_URL = 'https://api.resend.com/emails';

export function formatAlert(row: SalesAlertRow): { subject: string; text: string } {
  // Intl puts a non-breaking space between "R$" and the amount; normalize it.
  const amount = new Intl.NumberFormat('pt-BR', { style: 'currency', currency: row.currency.toUpperCase() })
    .format(row.amount / 100)
    .replace(/\u00a0/g, '\u0020');
  const isRenewal = row.alertKey.startsWith('in:');
  const id = row.checkoutSessionId ?? row.invoiceId ?? row.alertKey;
  const base = row.livemode ? 'https://dashboard.stripe.com/' : 'https://dashboard.stripe.com/test/';
  const link = row.paymentIntentId
    ? `${base}payments/${row.paymentIntentId}`
    : row.invoiceId
      ? `${base}invoices/${row.invoiceId}`
      : `${base}search?query=${encodeURIComponent(id)}`;
  const subject = `${row.livemode ? '' : '[TESTE] '}💰 NOVA VENDA APROVADA | ${amount}`;
  const text = [
    'NOVA VENDA APROVADA',
    `Valor: ${amount}`,
    `Produto: ${row.productName}`,
    'Status: Pagamento confirmado',
    `Origem: ${isRenewal ? 'Renovação de assinatura' : 'Stripe Checkout'}`,
    `Modo: ${row.livemode ? 'live' : 'teste'}`,
    `ID: ${id}`,
    `Dashboard: ${link}`,
  ].join('\n');
  return { subject, text };
}

export type SendResult = { ok: true; id: string } | { ok: false; code: string; permanent: boolean };

export interface OutgoingMail {
  to: string;
  from: string;
  subject: string;
  text: string;
  idempotencyKey: string;
}

/**
 * Sent only with HTTP 2xx and a string `id` in the body. Response bodies are never stored.
 * Idempotency-Key is kept by Resend for 24h: a resend after that window may duplicate (accepted risk).
 */
export async function sendViaResend(
  p: OutgoingMail & { apiKey: string; fetchImpl?: typeof fetch; timeoutMs?: number },
): Promise<SendResult> {
  const fetchFn = p.fetchImpl ?? fetch;
  const controller = new AbortController();
  const timer = setTimeout(() => controller.abort(), p.timeoutMs ?? 3000);
  try {
    const res = await fetchFn(RESEND_URL, {
      method: 'POST',
      headers: {
        Authorization: `Bearer ${p.apiKey}`,
        'Content-Type': 'application/json',
        'Idempotency-Key': p.idempotencyKey,
      },
      body: JSON.stringify({ from: p.from, to: [p.to], subject: p.subject, text: p.text }),
      signal: controller.signal,
    });
    // 409 concurrent_idempotent_requests: same key still in flight at Resend, so retry later.
    if (res.status === 429 || res.status === 409 || res.status >= 500) return { ok: false, code: `resend_${res.status}`, permanent: false };
    if (!res.ok) return { ok: false, code: `resend_${res.status}`, permanent: true };
    const body = (await res.json().catch(() => null)) as { id?: unknown } | null;
    if (typeof body?.id === 'string' && body.id) return { ok: true, id: body.id };
    return { ok: false, code: 'resend_no_id', permanent: false };
  } catch (e) {
    const timeout = e instanceof Error && e.name === 'AbortError';
    return { ok: false, code: timeout ? 'resend_timeout' : 'resend_network', permanent: false };
  } finally {
    clearTimeout(timer);
  }
}

export interface SalesAlertLog {
  event: string;
  alertKey?: string;
  code?: string;
}

export interface SalesAlertDispatcherDeps {
  store: SalesAlertStore;
  env: ServerEnv;
  sendEmail?: (mail: OutgoingMail) => Promise<SendResult>;
  log?: (entry: SalesAlertLog) => void;
}

export function createSalesAlertDispatcher(deps: SalesAlertDispatcherDeps) {
  const { store, env } = deps;
  const apiKey = env.RESEND_API_KEY;
  const to = env.SALES_ALERT_EMAIL;
  const from = env.SALES_ALERT_FROM;
  const enabled = Boolean(apiKey && to && from);
  const send = deps.sendEmail ?? ((mail: OutgoingMail) => sendViaResend({ ...mail, apiKey: apiKey ?? '' }));
  const log = deps.log ?? ((entry: SalesAlertLog) => console.warn(JSON.stringify(entry)));

  const modeAllows = (livemode: boolean) =>
    env.SALES_ALERT_MODE === 'all' || (env.SALES_ALERT_MODE === 'live') === livemode;

  const markFailed = async (row: SalesAlertRow, code: string, permanent: boolean) => {
    const { alertKey } = row;
    try {
      // false = a newer claim owns the row (lease expired); never overwrite it.
      if (!(await store.markFailed(alertKey, code, { permanent }, row.attempts))) {
        log({ event: 'sales_alert_stale_attempt', alertKey, code });
      }
    } catch {
      log({ event: 'sales_alert_mark_failed_error', alertKey, code });
    }
  };

  // Never throws. The row is already claimed, so every outcome ends in markSent or markFailed.
  const deliver = async (row: SalesAlertRow): Promise<void> => {
    if (!modeAllows(row.livemode)) return markFailed(row, 'mode_filtered', true);
    let mail: OutgoingMail;
    try {
      const f = formatAlert(row);
      mail = { to: to!, from: from!, subject: f.subject, text: f.text, idempotencyKey: `sales-alert/${row.alertKey}` };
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
      if (!(await store.markSent(row.alertKey, result.id, row.attempts))) {
        log({ event: 'sales_alert_stale_attempt', alertKey: row.alertKey });
      }
    } catch {
      // Idempotency-Key covers a duplicate send, so only log.
      log({ event: 'sales_alert_mark_sent_error', alertKey: row.alertKey });
    }
  };

  return {
    enabled,
    async dispatch(alertKey: string): Promise<void> {
      if (!enabled) return;
      try {
        const row = await store.claim(alertKey, LEASE_SECONDS);
        if (row) await deliver(row);
      } catch {
        log({ event: 'sales_alert_claim_error', alertKey });
      }
    },
    async sweep(limit: number): Promise<number> {
      if (!enabled) return 0;
      try {
        const rows = await store.claimDue(limit, LEASE_SECONDS);
        for (const row of rows) await deliver(row);
        return rows.length;
      } catch {
        log({ event: 'sales_alert_sweep_error' });
        return 0;
      }
    },
  };
}

const modeAllowsEvent = (env: ServerEnv, livemode: boolean) =>
  env.SALES_ALERT_MODE === 'all' || (env.SALES_ALERT_MODE === 'live') === livemode;

const refId = (ref: string | { id: string } | null | undefined): string | undefined =>
  (typeof ref === 'string' ? ref : ref?.id) || undefined;

/**
 * Maps a verified Stripe event to an alert, or null (never alerts). No buyer name/e-mail is read.
 * First purchases alert via checkout (`cs:`); invoice.paid only alerts renewals (`in:`).
 * Mode filtering happens here so out-of-mode events never create a row.
 */
export function alertFromEvent(event: Stripe.Event, env: ServerEnv): SalesAlertInput | null {
  switch (event.type) {
    case 'checkout.session.completed':
    case 'checkout.session.async_payment_succeeded': {
      const s = event.data.object;
      if (s.payment_status !== 'paid' || !((s.amount_total ?? 0) > 0)) return null;
      if (!modeAllowsEvent(env, event.livemode)) return null;
      const plan = PLANS.find((p) => p.id === s.metadata?.plan_id);
      return {
        alertKey: `cs:${s.id}`,
        checkoutSessionId: s.id,
        paymentIntentId: refId(s.payment_intent),
        eventType: event.type,
        livemode: event.livemode,
        amount: s.amount_total!,
        currency: s.currency ?? 'brl',
        productName: plan ? `Knust AI Setup ${plan.name}` : 'Knust AI Setup',
      };
    }
    case 'invoice.paid': {
      const inv = event.data.object;
      if (inv.billing_reason !== 'subscription_cycle' || inv.status !== 'paid' || !(inv.amount_paid > 0)) return null;
      if (!modeAllowsEvent(env, event.livemode)) return null;
      const priceId = refId(inv.lines?.data?.[0]?.pricing?.price_details?.price);
      const planId = CHECKOUT_PLAN_IDS.find((p) => priceId && env[PRICE_ENV_BY_PLAN[p]] === priceId);
      const plan = PLANS.find((p) => p.id === planId);
      return {
        alertKey: `in:${inv.id}`,
        invoiceId: inv.id,
        eventType: event.type,
        livemode: event.livemode,
        amount: inv.amount_paid,
        currency: inv.currency,
        productName: plan ? `Knust AI Setup ${plan.name}` : 'Assinatura Knust AI Setup',
      };
    }
    default:
      return null;
  }
}
