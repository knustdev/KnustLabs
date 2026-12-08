import type { SupabaseClient } from '@supabase/supabase-js';

export const MAX_ATTEMPTS = 5;
/** Delay after failed attempt n (1-based): 1min, 5min, 30min, 2h, 12h. */
const BACKOFF_MS = [60_000, 300_000, 1_800_000, 7_200_000, 43_200_000];

export function nextRetryDelayMs(attempts: number): number {
  return BACKOFF_MS[Math.min(Math.max(attempts, 1), BACKOFF_MS.length) - 1]!;
}

export type SalesAlertStatus = 'pending' | 'sending' | 'sent' | 'failed' | 'dead';

/** No buyer name/e-mail on purpose. */
export interface SalesAlertInput {
  /** `cs:<checkout_session_id>` (first purchase) or `in:<invoice_id>` (renewal). */
  alertKey: string;
  checkoutSessionId?: string;
  invoiceId?: string;
  paymentIntentId?: string;
  eventType: string;
  livemode: boolean;
  amount: number;
  currency: string;
  productName: string;
}

export interface SalesAlertRow {
  id: string;
  alertKey: string;
  checkoutSessionId: string | null;
  invoiceId: string | null;
  paymentIntentId: string | null;
  eventType: string;
  livemode: boolean;
  amount: number;
  currency: string;
  productName: string;
  notificationStatus: SalesAlertStatus;
  attempts: number;
  nextRetryAt: Date;
  leaseExpiresAt: Date | null;
  /** Short error code only, never a payload. */
  lastError: string | null;
  providerMessageId: string | null;
  sentAt: Date | null;
  createdAt: Date;
}

export interface SalesAlertStore {
  /** True when inserted; false when the alertKey already existed. */
  enqueue(alert: SalesAlertInput): Promise<boolean>;
  /** Atomic. Null = another worker took it, or not eligible. */
  claim(alertKey: string, leaseSeconds: number): Promise<SalesAlertRow | null>;
  claimDue(limit: number, leaseSeconds: number): Promise<SalesAlertRow[]>;
  /**
   * Fenced by attempt: only updates the row still 'sending' with attempts === claimedAttempts
   * (the value returned by claim/claimDue). False = a newer claim owns the row; nothing changed.
   */
  markSent(alertKey: string, providerMessageId: string, claimedAttempts: number): Promise<boolean>;
  /**
   * Same fence as markSent. Backoff from claimedAttempts; 'dead' when permanent or claimedAttempts >= 5.
   * No read-then-write: a single conditional update.
   */
  markFailed(alertKey: string, errorCode: string, opts: { permanent: boolean }, claimedAttempts: number): Promise<boolean>;
}

type Clock = () => Date;

export type MemorySalesAlertStore = SalesAlertStore & { rows: Map<string, SalesAlertRow> };

export function createMemorySalesAlertStore(clock: Clock = () => new Date()): MemorySalesAlertStore {
  const rows = new Map<string, SalesAlertRow>();
  let seq = 0;

  const eligible = (r: SalesAlertRow, now: number) =>
    r.attempts < MAX_ATTEMPTS &&
    (((r.notificationStatus === 'pending' || r.notificationStatus === 'failed') && r.nextRetryAt.getTime() <= now) ||
      (r.notificationStatus === 'sending' && r.leaseExpiresAt !== null && r.leaseExpiresAt.getTime() < now));

  // Mirrors mark_exhausted_sales_alerts().
  const reapExhausted = (now: number) => {
    for (const r of rows.values()) {
      if (r.notificationStatus === 'sending' && r.leaseExpiresAt !== null && r.leaseExpiresAt.getTime() < now && r.attempts >= MAX_ATTEMPTS) {
        r.notificationStatus = 'dead';
        r.leaseExpiresAt = null;
        r.lastError ??= 'lease_expired';
      }
    }
  };

  const take = (r: SalesAlertRow, now: number, leaseSeconds: number) => {
    r.notificationStatus = 'sending';
    r.attempts += 1;
    r.leaseExpiresAt = new Date(now + leaseSeconds * 1000);
    return { ...r };
  };

  return {
    rows,
    async enqueue(a) {
      if (rows.has(a.alertKey)) return false;
      rows.set(a.alertKey, {
        id: `mem-${++seq}`,
        alertKey: a.alertKey,
        checkoutSessionId: a.checkoutSessionId ?? null,
        invoiceId: a.invoiceId ?? null,
        paymentIntentId: a.paymentIntentId ?? null,
        eventType: a.eventType,
        livemode: a.livemode,
        amount: a.amount,
        currency: a.currency,
        productName: a.productName,
        notificationStatus: 'pending',
        attempts: 0,
        nextRetryAt: clock(),
        leaseExpiresAt: null,
        lastError: null,
        providerMessageId: null,
        sentAt: null,
        createdAt: clock(),
      });
      return true;
    },
    async claim(alertKey, leaseSeconds) {
      const now = clock().getTime();
      reapExhausted(now);
      const r = rows.get(alertKey);
      return r && eligible(r, now) ? take(r, now, leaseSeconds) : null;
    },
    async claimDue(limit, leaseSeconds) {
      const now = clock().getTime();
      reapExhausted(now);
      return [...rows.values()]
        .filter((r) => eligible(r, now))
        .sort((a, b) => a.nextRetryAt.getTime() - b.nextRetryAt.getTime())
        .slice(0, limit)
        .map((r) => take(r, now, leaseSeconds));
    },
    async markSent(alertKey, providerMessageId, claimedAttempts) {
      const r = rows.get(alertKey);
      if (!r || r.notificationStatus !== 'sending' || r.attempts !== claimedAttempts) return false;
      r.notificationStatus = 'sent';
      r.providerMessageId = providerMessageId;
      r.sentAt = clock();
      r.leaseExpiresAt = null;
      return true;
    },
    async markFailed(alertKey, errorCode, { permanent }, claimedAttempts) {
      const r = rows.get(alertKey);
      if (!r || r.notificationStatus !== 'sending' || r.attempts !== claimedAttempts) return false;
      const dead = permanent || claimedAttempts >= MAX_ATTEMPTS;
      r.notificationStatus = dead ? 'dead' : 'failed';
      r.lastError = errorCode;
      r.leaseExpiresAt = null;
      if (!dead) r.nextRetryAt = new Date(clock().getTime() + nextRetryDelayMs(claimedAttempts));
      return true;
    },
  };
}

const UNIQUE_VIOLATION = '23505';

function fail(op: string, error: { code?: string } | null): void {
  // Code only: messages may echo row data.
  if (error) throw new Error(`supabase ${op} failed${error.code ? ` (${error.code})` : ''}`);
}

// eslint-disable-next-line @typescript-eslint/no-explicit-any -- PostgREST row, mapped by toRow
type DbRow = Record<string, any>;

function toRow(r: DbRow): SalesAlertRow {
  return {
    id: r.id,
    alertKey: r.alert_key,
    checkoutSessionId: r.checkout_session_id,
    invoiceId: r.invoice_id,
    paymentIntentId: r.payment_intent_id,
    eventType: r.event_type,
    livemode: r.livemode,
    amount: Number(r.amount),
    currency: r.currency,
    productName: r.product_name,
    notificationStatus: r.notification_status,
    attempts: r.attempts,
    nextRetryAt: new Date(r.next_retry_at),
    leaseExpiresAt: r.lease_expires_at ? new Date(r.lease_expires_at) : null,
    lastError: r.last_error,
    providerMessageId: r.provider_message_id,
    sentAt: r.sent_at ? new Date(r.sent_at) : null,
    createdAt: new Date(r.created_at),
  };
}

/** Server only: client must use the service role key (functions are granted to service_role only). */
export function createSupabaseSalesAlertStore(db: SupabaseClient, clock: Clock = () => new Date()): SalesAlertStore {
  return {
    async enqueue(a) {
      const { data, error } = await db.rpc('enqueue_sales_alert', {
        p_alert_key: a.alertKey,
        p_checkout_session_id: a.checkoutSessionId ?? null,
        p_invoice_id: a.invoiceId ?? null,
        p_payment_intent_id: a.paymentIntentId ?? null,
        p_event_type: a.eventType,
        p_livemode: a.livemode,
        p_amount: a.amount,
        p_currency: a.currency,
        p_product_name: a.productName,
      });
      if (error?.code === UNIQUE_VIOLATION) return false;
      fail('enqueueSalesAlert', error);
      return data !== null;
    },
    async claim(alertKey, leaseSeconds) {
      const { data, error } = await db.rpc('claim_sales_alert', { p_alert_key: alertKey, p_lease_seconds: leaseSeconds });
      fail('claimSalesAlert', error);
      const row = (data as DbRow[] | null)?.[0];
      return row ? toRow(row) : null;
    },
    async claimDue(limit, leaseSeconds) {
      const { data, error } = await db.rpc('claim_due_sales_alerts', { p_limit: limit, p_lease_seconds: leaseSeconds });
      fail('claimDueSalesAlerts', error);
      return ((data as DbRow[] | null) ?? []).map(toRow);
    },
    async markSent(alertKey, providerMessageId, claimedAttempts) {
      const { data, error } = await db
        .from('sales_alerts')
        .update({
          notification_status: 'sent',
          provider_message_id: providerMessageId,
          sent_at: clock().toISOString(),
          lease_expires_at: null,
        })
        .eq('alert_key', alertKey)
        .eq('notification_status', 'sending')
        .eq('attempts', claimedAttempts)
        .select('id');
      fail('markSalesAlertSent', error);
      return (data?.length ?? 0) > 0;
    },
    async markFailed(alertKey, errorCode, { permanent }, claimedAttempts) {
      const dead = permanent || claimedAttempts >= MAX_ATTEMPTS;
      const { data, error } = await db
        .from('sales_alerts')
        .update({
          notification_status: dead ? 'dead' : 'failed',
          last_error: errorCode,
          lease_expires_at: null,
          ...(dead ? {} : { next_retry_at: new Date(clock().getTime() + nextRetryDelayMs(claimedAttempts)).toISOString() }),
        })
        .eq('alert_key', alertKey)
        .eq('notification_status', 'sending')
        .eq('attempts', claimedAttempts)
        .select('id');
      fail('markSalesAlertFailed', error);
      return (data?.length ?? 0) > 0;
    },
  };
}
