import { createClient } from '@supabase/supabase-js';

export interface CustomerInput {
  stripeCustomerId: string;
  email: string;
}

export interface SubscriptionInput {
  stripeSubscriptionId: string;
  stripeCustomerId: string;
  email: string | null;
  planId: string | null;
  status: string;
  currentPeriodEnd: Date | null;
  cancelAtPeriodEnd: boolean;
  /** Stripe event.created; only a strictly newer event overwrites the row. */
  lastEventAt: Date;
}

export interface PurchaseInput {
  stripeCheckoutSessionId: string;
  email: string;
  planId: string;
  paymentStatus: string;
  stripePaymentIntentId: string | null;
}

export interface AccessRecords {
  subscriptions: SubscriptionRow[];
  purchases: PurchaseRow[];
}
export interface CopyRecord {
  id: string;
  email: string;
  planId: string | null;
}
export interface BillingStore {
  /** Registers a personalized Setup copy (traceability). */
  recordCopy(copy: CopyRecord): Promise<void>;
  /** How many copies this e-mail generated since `since`. */
  countCopiesSince(email: string, since: Date): Promise<number>;
  /** True when this session was not claimed before (atomic). */
  claimSession(sessionId: string, email: string): Promise<boolean>;
  /** Frees a claim so the buyer can retry after a failure. */
  releaseClaim(sessionId: string): Promise<void>;
  /** Newest first. Read-only. */
  listCopies(email: string, limit: number): Promise<(CopyRecord & { createdAt: Date })[]>;
  /** Read-only: everything the buyer with this (verified) email owns. */
  getAccess(email: string): Promise<AccessRecords>;
  hasEvent(id: string): Promise<boolean>;
  /** Marks an event processed; a duplicate id is ignored. */
  recordEvent(id: string, type: string): Promise<void>;
  upsertCustomer(input: CustomerInput): Promise<void>;
  /** Ignores stale events; email = coalesce(new, existing, customer lookup). */
  upsertSubscription(input: SubscriptionInput): Promise<void>;
  /** Never downgrades a purchase already 'paid'. */
  upsertPurchase(input: PurchaseInput): Promise<void>;
  markPurchaseRefunded(paymentIntentId: string, at: Date): Promise<void>;
  markPurchaseDisputed(paymentIntentId: string, at: Date): Promise<void>;
  /** No-op for a purchase already 'paid'. */
  markPurchaseFailed(sessionId: string): Promise<void>;
}

export interface PurchaseRow {
  stripeCheckoutSessionId: string;
  email: string;
  planId: string;
  paymentStatus: string;
  stripePaymentIntentId: string | null;
  refundedAt: Date | null;
  disputedAt: Date | null;
  createdAt: Date;
}

export interface SubscriptionRow extends SubscriptionInput {
  updatedAt: Date;
}

export type MemoryStore = BillingStore & {
  events: Set<string>;
  customers: Map<string, string>;
  subscriptions: Map<string, SubscriptionRow>;
  purchases: Map<string, PurchaseRow>;
  copies: (CopyRecord & { createdAt: Date })[];
};

export function createMemoryStore(): MemoryStore {
  const events = new Set<string>();
  const claims = new Set<string>();
  const customers = new Map<string, string>();
  const subscriptions = new Map<string, SubscriptionRow>();
  const purchases = new Map<string, PurchaseRow>();
  const copies: (CopyRecord & { createdAt: Date })[] = [];
  const byIntent = (pi: string) => [...purchases.values()].filter((p) => p.stripePaymentIntentId === pi);

  return {
    events,
    customers,
    subscriptions,
    purchases,
    copies,
    async recordCopy(c) {
      copies.push({ ...c, email: c.email.toLowerCase(), createdAt: new Date() });
    },
    async countCopiesSince(email, since) {
      return copies.filter((c) => c.email === email.toLowerCase() && c.createdAt >= since).length;
    },
    async claimSession(sessionId) {
      if (claims.has(sessionId)) return false;
      claims.add(sessionId);
      return true;
    },
    async releaseClaim(sessionId) {
      claims.delete(sessionId);
    },
    async listCopies(email, limit) {
      return copies
        .filter((c) => c.email === email.toLowerCase())
        .sort((a, b) => b.createdAt.getTime() - a.createdAt.getTime())
        .slice(0, limit);
    },
    async getAccess(email) {
      const lower = email.toLowerCase();
      return {
        subscriptions: [...subscriptions.values()].filter((x) => x.email === lower),
        purchases: [...purchases.values()].filter((x) => x.email === lower),
      };
    },
    async hasEvent(id) {
      return events.has(id);
    },
    async recordEvent(id) {
      events.add(id);
    },
    async upsertCustomer({ stripeCustomerId, email }) {
      const lower = email.toLowerCase();
      customers.set(stripeCustomerId, lower);
      for (const s of subscriptions.values()) {
        if (s.stripeCustomerId === stripeCustomerId && s.email === null) s.email = lower;
      }
    },
    async upsertSubscription(input) {
      const existing = subscriptions.get(input.stripeSubscriptionId);
      if (existing && existing.lastEventAt >= input.lastEventAt) return;
      subscriptions.set(input.stripeSubscriptionId, {
        ...input,
        email: input.email?.toLowerCase() ?? existing?.email ?? customers.get(input.stripeCustomerId) ?? null,
        updatedAt: new Date(),
      });
    },
    async upsertPurchase(input) {
      const existing = purchases.get(input.stripeCheckoutSessionId);
      if (existing?.paymentStatus === 'paid' && input.paymentStatus !== 'paid') return;
      purchases.set(input.stripeCheckoutSessionId, {
        ...input,
        email: input.email.toLowerCase(),
        refundedAt: existing?.refundedAt ?? null,
        disputedAt: existing?.disputedAt ?? null,
        createdAt: existing?.createdAt ?? new Date(),
      });
    },
    async markPurchaseRefunded(pi, at) {
      for (const p of byIntent(pi)) p.refundedAt = at;
    },
    async markPurchaseDisputed(pi, at) {
      for (const p of byIntent(pi)) p.disputedAt = at;
    },
    async markPurchaseFailed(sessionId) {
      const p = purchases.get(sessionId);
      if (p && p.paymentStatus !== 'paid') p.paymentStatus = 'failed';
    },
  };
}

/** Server only: reads the private template bundle published by scripts/publish-setup-template.mjs. */
export function createSupabaseTemplateSource(url: string, serviceRoleKey: string): () => Promise<{ files: { path: string; data: string }[] } | null> {
  const db = createClient(url, serviceRoleKey, { auth: { persistSession: false, autoRefreshToken: false } });
  return async () => {
    const { data, error } = await db.storage.from('setup-template').download('template.json');
    if (error || !data) return null;
    return JSON.parse(await data.text()) as { files: { path: string; data: string }[] };
  };
}
const UNIQUE_VIOLATION = '23505';

function fail(op: string, error: { code?: string } | null): void {
  // Code only: messages may echo row data.
  if (error) throw new Error(`supabase ${op} failed${error.code ? ` (${error.code})` : ''}`);
}

/** Server only: uses the service role key, which bypasses RLS. */
export function createSupabaseStore(url: string, serviceRoleKey: string): BillingStore {
  const db = createClient(url, serviceRoleKey, { auth: { persistSession: false, autoRefreshToken: false } });

  return {
    async recordCopy(c) {
      fail('recordCopy', (await db.from('setup_copies').insert({ id: c.id, email: c.email.toLowerCase(), plan_id: c.planId })).error);
    },
    async countCopiesSince(email, since) {
      const { count, error } = await db
        .from('setup_copies')
        .select('id', { count: 'exact', head: true })
        .eq('email', email.toLowerCase())
        .gte('created_at', since.toISOString());
      fail('countCopiesSince', error);
      return count ?? 0;
    },
    async claimSession(sessionId, email) {
      const { error } = await db.from('account_claims').insert({ stripe_checkout_session_id: sessionId, email: email.toLowerCase() });
      if (error?.code === '23505') return false;
      fail('claimSession', error);
      return true;
    },
    async releaseClaim(sessionId) {
      fail('releaseClaim', (await db.from('account_claims').delete().eq('stripe_checkout_session_id', sessionId)).error);
    },
    async listCopies(email, limit) {
      const { data, error } = await db
        .from('setup_copies')
        .select('id, email, plan_id, created_at')
        .eq('email', email.toLowerCase())
        .order('created_at', { ascending: false })
        .limit(limit);
      fail('listCopies', error);
      return (data ?? []).map((r) => ({ id: r.id, email: r.email, planId: r.plan_id, createdAt: new Date(r.created_at) }));
    },
    async getAccess(email) {
      const lower = email.toLowerCase();
      const subs = await db.from('subscriptions').select('*').eq('email', lower);
      fail('getAccess.subscriptions', subs.error);
      const buys = await db.from('purchases').select('*').eq('email', lower);
      fail('getAccess.purchases', buys.error);
      return {
        subscriptions: (subs.data ?? []).map((r) => ({
          stripeSubscriptionId: r.stripe_subscription_id,
          stripeCustomerId: r.stripe_customer_id ?? '',
          email: r.email,
          planId: r.plan_id,
          status: r.status,
          currentPeriodEnd: r.current_period_end ? new Date(r.current_period_end) : null,
          cancelAtPeriodEnd: r.cancel_at_period_end,
          lastEventAt: new Date(r.last_event_at ?? 0),
          updatedAt: new Date(r.updated_at),
        })),
        purchases: (buys.data ?? []).map((r) => ({
          stripeCheckoutSessionId: r.stripe_checkout_session_id,
          email: r.email,
          planId: r.plan_id,
          paymentStatus: r.payment_status,
          stripePaymentIntentId: r.stripe_payment_intent_id,
          refundedAt: r.refunded_at ? new Date(r.refunded_at) : null,
          disputedAt: r.disputed_at ? new Date(r.disputed_at) : null,
          createdAt: new Date(r.created_at),
        })),
      };
    },
    async hasEvent(id) {
      const { data, error } = await db.from('stripe_events').select('id').eq('id', id).maybeSingle();
      fail('hasEvent', error);
      return data !== null;
    },
    async recordEvent(id, type) {
      const { error } = await db.from('stripe_events').insert({ id, type });
      if (error?.code !== UNIQUE_VIOLATION) fail('recordEvent', error);
    },
    async upsertCustomer({ stripeCustomerId, email }) {
      const lower = email.toLowerCase();
      fail(
        'upsertCustomer',
        (await db.from('stripe_customers').upsert({ stripe_customer_id: stripeCustomerId, email: lower })).error,
      );
      // Subscription event may have arrived before the checkout event.
      fail(
        'backfillSubscriptionEmail',
        (await db.from('subscriptions').update({ email: lower }).eq('stripe_customer_id', stripeCustomerId).is('email', null))
          .error,
      );
    },
    async upsertSubscription(i) {
      fail(
        'upsertSubscription',
        (
          await db.rpc('upsert_subscription', {
            p_stripe_subscription_id: i.stripeSubscriptionId,
            p_stripe_customer_id: i.stripeCustomerId,
            p_email: i.email,
            p_plan_id: i.planId,
            p_status: i.status,
            p_current_period_end: i.currentPeriodEnd?.toISOString() ?? null,
            p_cancel_at_period_end: i.cancelAtPeriodEnd,
            p_last_event_at: i.lastEventAt.toISOString(),
          })
        ).error,
      );
    },
    async upsertPurchase(i) {
      const row = {
        stripe_checkout_session_id: i.stripeCheckoutSessionId,
        email: i.email.toLowerCase(),
        plan_id: i.planId,
        payment_status: i.paymentStatus,
        stripe_payment_intent_id: i.stripePaymentIntentId,
      };
      // Non-paid never overwrites an existing row (cannot downgrade 'paid').
      const opts = i.paymentStatus === 'paid' ? undefined : { ignoreDuplicates: true };
      fail('upsertPurchase', (await db.from('purchases').upsert(row, opts)).error);
    },
    async markPurchaseRefunded(pi, at) {
      fail(
        'markPurchaseRefunded',
        (await db.from('purchases').update({ refunded_at: at.toISOString() }).eq('stripe_payment_intent_id', pi)).error,
      );
    },
    async markPurchaseDisputed(pi, at) {
      fail(
        'markPurchaseDisputed',
        (await db.from('purchases').update({ disputed_at: at.toISOString() }).eq('stripe_payment_intent_id', pi)).error,
      );
    },
    async markPurchaseFailed(sessionId) {
      fail(
        'markPurchaseFailed',
        (
          await db
            .from('purchases')
            .update({ payment_status: 'failed' })
            .eq('stripe_checkout_session_id', sessionId)
            .neq('payment_status', 'paid')
        ).error,
      );
    },
  };
}
