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

export interface BillingStore {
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
}

export interface SubscriptionRow extends SubscriptionInput {
  updatedAt: Date;
}

export type MemoryStore = BillingStore & {
  events: Set<string>;
  customers: Map<string, string>;
  subscriptions: Map<string, SubscriptionRow>;
  purchases: Map<string, PurchaseRow>;
};

export function createMemoryStore(): MemoryStore {
  const events = new Set<string>();
  const customers = new Map<string, string>();
  const subscriptions = new Map<string, SubscriptionRow>();
  const purchases = new Map<string, PurchaseRow>();
  const byIntent = (pi: string) => [...purchases.values()].filter((p) => p.stripePaymentIntentId === pi);

  return {
    events,
    customers,
    subscriptions,
    purchases,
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

const UNIQUE_VIOLATION = '23505';

function fail(op: string, error: { code?: string } | null): void {
  // Code only: messages may echo row data.
  if (error) throw new Error(`supabase ${op} failed${error.code ? ` (${error.code})` : ''}`);
}

/** Server only: uses the service role key, which bypasses RLS. */
export function createSupabaseStore(url: string, serviceRoleKey: string): BillingStore {
  const db = createClient(url, serviceRoleKey, { auth: { persistSession: false, autoRefreshToken: false } });

  return {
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
