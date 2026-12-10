import { describe, expect, it, vi } from 'vitest';
import type { SupabaseClient } from '@supabase/supabase-js';
import {
  createMemorySalesAlertStore,
  createSupabaseSalesAlertStore,
  nextRetryDelayMs,
  type SalesAlertInput,
  type SalesAlertRow,
} from './sales-alerts-store.js';

const alert = (over: Partial<SalesAlertInput> = {}): SalesAlertInput => ({
  alertKey: 'cs:cs_1',
  checkoutSessionId: 'cs_1',
  eventType: 'checkout.session.completed',
  livemode: false,
  amount: 4900,
  currency: 'brl',
  productName: 'Setup',
  ...over,
});

const MIN = 60_000;
const START = Date.parse('2026-01-01T00:00:00Z');

function setup() {
  let t = START;
  const store = createMemorySalesAlertStore(() => new Date(t));
  return { store, tick: (ms: number) => (t += ms), now: () => t };
}

describe('sales alert store (memory)', () => {
  it('enqueue is idempotent by alert_key', async () => {
    const { store } = setup();
    expect(await store.enqueue(alert())).toBe(true);
    expect(await store.enqueue(alert())).toBe(false);
    expect(store.rows.size).toBe(1);
  });

  it('claim is exclusive', async () => {
    const { store } = setup();
    await store.enqueue(alert());
    const r = await Promise.all([store.claim('cs:cs_1', 60), store.claim('cs:cs_1', 60)]);
    const won = r.filter((x) => x !== null);
    expect(won).toHaveLength(1);
    expect(won[0]?.attempts).toBe(1);
    expect(won[0]?.notificationStatus).toBe('sending');
  });

  it('claimDue respects limit and skips claimed', async () => {
    const { store } = setup();
    await store.enqueue(alert());
    await store.enqueue(alert({ alertKey: 'in:in_1', invoiceId: 'in_1', checkoutSessionId: undefined }));
    expect(await store.claimDue(1, 60)).toHaveLength(1);
    expect(await store.claimDue(5, 60)).toHaveLength(1);
    expect(await store.claimDue(5, 60)).toHaveLength(0);
  });

  it('expired lease is reclaimable, live lease is not', async () => {
    const { store, tick } = setup();
    await store.enqueue(alert());
    await store.claim('cs:cs_1', 60);
    tick(30_000);
    expect(await store.claim('cs:cs_1', 60)).toBeNull();
    tick(31_000);
    expect((await store.claim('cs:cs_1', 60))?.attempts).toBe(2);
  });

  it('applies backoff 1m, 5m, 30m, 2h, 12h', async () => {
    expect([1, 2, 3, 4, 5].map(nextRetryDelayMs)).toEqual([MIN, 5 * MIN, 30 * MIN, 120 * MIN, 720 * MIN]);
    const { store, tick, now } = setup();
    await store.enqueue(alert());
    await store.claim('cs:cs_1', 60);
    await store.markFailed('cs:cs_1', 'smtp_timeout', { permanent: false }, 1);
    const row = store.rows.get('cs:cs_1') as SalesAlertRow;
    expect(row.notificationStatus).toBe('failed');
    expect(row.lastError).toBe('smtp_timeout');
    expect(row.nextRetryAt.getTime()).toBe(now() + MIN);
    tick(MIN - 1);
    expect(await store.claim('cs:cs_1', 60)).toBeNull();
    tick(1);
    expect((await store.claim('cs:cs_1', 60))?.attempts).toBe(2);
  });

  it('dies after 5 attempts', async () => {
    const { store, tick } = setup();
    await store.enqueue(alert());
    for (let i = 1; i <= 5; i++) {
      tick(13 * 60 * MIN);
      expect((await store.claim('cs:cs_1', 60))?.attempts).toBe(i);
      await store.markFailed('cs:cs_1', 'x', { permanent: false }, i);
    }
    expect(store.rows.get('cs:cs_1')?.notificationStatus).toBe('dead');
    tick(13 * 60 * MIN);
    expect(await store.claim('cs:cs_1', 60)).toBeNull();
  });

  it('exhausted expired lease becomes dead', async () => {
    const { store, tick } = setup();
    await store.enqueue(alert());
    for (let i = 1; i <= 5; i++) {
      expect(await store.claim('cs:cs_1', 60)).not.toBeNull();
      tick(61_000);
    }
    expect(await store.claim('cs:cs_1', 60)).toBeNull();
    expect(store.rows.get('cs:cs_1')?.notificationStatus).toBe('dead');
  });

  it('permanent failure is dead at once', async () => {
    const { store } = setup();
    await store.enqueue(alert());
    await store.claim('cs:cs_1', 60);
    await store.markFailed('cs:cs_1', 'invalid_recipient', { permanent: true }, 1);
    expect(store.rows.get('cs:cs_1')?.notificationStatus).toBe('dead');
  });

  it('markSent stores provider id and sent_at', async () => {
    const { store, now } = setup();
    await store.enqueue(alert());
    await store.claim('cs:cs_1', 60);
    expect(await store.markSent('cs:cs_1', 're_123', 1)).toBe(true);
    const row = store.rows.get('cs:cs_1') as SalesAlertRow;
    expect(row.notificationStatus).toBe('sent');
    expect(row.providerMessageId).toBe('re_123');
    expect(row.sentAt?.getTime()).toBe(now());
    expect(row.leaseExpiresAt).toBeNull();
  });

  it('late worker (expired lease, reclaimed) cannot overwrite sent by the new worker', async () => {
    const { store, tick } = setup();
    await store.enqueue(alert());
    const a = await store.claim('cs:cs_1', 60);
    tick(2 * MIN);
    const b = await store.claim('cs:cs_1', 60);
    expect([a?.attempts, b?.attempts]).toEqual([1, 2]);
    expect(await store.markSent('cs:cs_1', 're_new', 2)).toBe(true);
    expect(await store.markSent('cs:cs_1', 're_late', 1)).toBe(false);
    expect(await store.markFailed('cs:cs_1', 'late', { permanent: true }, 1)).toBe(false);
    expect(store.rows.get('cs:cs_1')).toMatchObject({ notificationStatus: 'sent', providerMessageId: 're_new', lastError: null });
  });

  it('late worker cannot demote a reclaimed row to failed or dead', async () => {
    const { store, tick } = setup();
    await store.enqueue(alert());
    await store.claim('cs:cs_1', 60);
    tick(2 * MIN);
    await store.claim('cs:cs_1', 60); // attempts 2, sending
    expect(await store.markFailed('cs:cs_1', 'late', { permanent: true }, 1)).toBe(false);
    expect(await store.markFailed('cs:cs_1', 'late', { permanent: false }, 1)).toBe(false);
    expect(store.rows.get('cs:cs_1')).toMatchObject({ notificationStatus: 'sending', attempts: 2, lastError: null });
    expect(await store.markFailed('cs:cs_1', 'ok', { permanent: false }, 2)).toBe(true);
    expect(store.rows.get('cs:cs_1')).toMatchObject({ notificationStatus: 'failed', attempts: 2, lastError: 'ok' });
  });

  it('concurrent markFailed does not corrupt attempts: only one wins', async () => {
    const { store, now } = setup();
    await store.enqueue(alert());
    await store.claim('cs:cs_1', 60);
    const r = await Promise.all([
      store.markFailed('cs:cs_1', 'a', { permanent: false }, 1),
      store.markFailed('cs:cs_1', 'b', { permanent: false }, 1),
    ]);
    expect(r.filter(Boolean)).toHaveLength(1);
    expect(store.rows.get('cs:cs_1')).toMatchObject({ notificationStatus: 'failed', attempts: 1 });
    expect(store.rows.get('cs:cs_1')?.nextRetryAt.getTime()).toBe(now() + MIN);
  });

  it('row has no buyer PII fields', async () => {
    const { store } = setup();
    await store.enqueue(alert());
    const keys = Object.keys(store.rows.get('cs:cs_1') as SalesAlertRow);
    expect(keys.filter((k) => /email|buyer|customer/i.test(k))).toEqual([]);
  });
});

describe('sales alert store (supabase adapter)', () => {
  const dbRow = {
    id: 'uuid-1',
    alert_key: 'cs:cs_1',
    checkout_session_id: 'cs_1',
    invoice_id: null,
    payment_intent_id: 'pi_1',
    event_type: 'checkout.session.completed',
    livemode: true,
    amount: '4900', // bigint comes back as a string from PostgREST
    currency: 'brl',
    product_name: 'Setup',
    notification_status: 'sending',
    attempts: 1,
    next_retry_at: '2026-01-01T00:00:00Z',
    lease_expires_at: '2026-01-01T00:02:00Z',
    last_error: null,
    provider_message_id: null,
    sent_at: null,
    created_at: '2026-01-01T00:00:00Z',
  };

  it('enqueue maps unique violation to false, other errors to a code-only throw', async () => {
    const rpc = vi
      .fn()
      .mockResolvedValueOnce({ data: 'cs:cs_1', error: null })
      .mockResolvedValueOnce({ data: null, error: { code: '23505', message: 'duplicate key cs:cs_1' } })
      .mockResolvedValueOnce({ data: null, error: { code: '42501', message: 'permission denied, row dono@example.com' } });
    const store = createSupabaseSalesAlertStore({ rpc } as unknown as SupabaseClient);
    expect(await store.enqueue(alert())).toBe(true);
    expect(rpc).toHaveBeenNthCalledWith(1, 'enqueue_sales_alert', expect.objectContaining({ p_alert_key: 'cs:cs_1', p_amount: 4900 }));
    expect(await store.enqueue(alert())).toBe(false);
    const err = (await store.enqueue(alert()).catch((e: unknown) => e)) as Error;
    expect(err.message).toBe('supabase enqueueSalesAlert failed (42501)');
  });

  it('claim returns null on empty result and maps the row, bigint amount included', async () => {
    const rpc = vi
      .fn()
      .mockResolvedValueOnce({ data: [], error: null })
      .mockResolvedValueOnce({ data: [dbRow], error: null })
      .mockResolvedValueOnce({ data: [dbRow], error: null });
    const store = createSupabaseSalesAlertStore({ rpc } as unknown as SupabaseClient);
    expect(await store.claim('cs:cs_1', 120)).toBeNull();
    expect(rpc).toHaveBeenNthCalledWith(1, 'claim_sales_alert', { p_alert_key: 'cs:cs_1', p_lease_seconds: 120 });
    const row = await store.claim('cs:cs_1', 120);
    expect(row).toMatchObject({ alertKey: 'cs:cs_1', amount: 4900, notificationStatus: 'sending', attempts: 1 });
    expect(row?.leaseExpiresAt?.toISOString()).toBe('2026-01-01T00:02:00.000Z');
    expect(await store.claimDue(5, 120)).toHaveLength(1);
    expect(rpc).toHaveBeenNthCalledWith(3, 'claim_due_sales_alerts', { p_limit: 5, p_lease_seconds: 120 });
  });

  // Chain: update(values).eq('alert_key').eq('notification_status').eq('attempts').select('id') -> rows affected.
  function fencedDb(affected: unknown[]) {
    const calls: { values: Record<string, unknown>; filters: [string, unknown][] }[] = [];
    const db = {
      from: () => ({
        update: (values: Record<string, unknown>) => {
          const call = { values, filters: [] as [string, unknown][] };
          calls.push(call);
          const chain = {
            eq: (col: string, val: unknown) => {
              call.filters.push([col, val]);
              return chain;
            },
            select: async () => ({ data: affected, error: null }),
          };
          return chain;
        },
      }),
    };
    return { db: db as unknown as SupabaseClient, calls };
  }
  const FENCE = [
    ['alert_key', 'cs:cs_1'],
    ['notification_status', 'sending'],
  ];

  it('markFailed backs off by claimed attempts without a prior read, dead at 5 or permanent, fenced by attempts', async () => {
    const { db, calls } = fencedDb([{ id: 'uuid-1' }]);
    const store = createSupabaseSalesAlertStore(db, () => new Date('2026-01-01T00:00:00Z'));
    expect(await store.markFailed('cs:cs_1', 'resend_500', { permanent: false }, 2)).toBe(true);
    expect(calls[0]!.values).toMatchObject({ notification_status: 'failed', last_error: 'resend_500', lease_expires_at: null });
    expect(calls[0]!.values.next_retry_at).toBe(new Date('2026-01-01T00:05:00Z').toISOString());
    expect(calls[0]!.filters).toEqual([...FENCE, ['attempts', 2]]);
    await store.markFailed('cs:cs_1', 'resend_500', { permanent: false }, 5);
    expect(calls[1]!.values).toMatchObject({ notification_status: 'dead' });
    expect(calls[1]!.values).not.toHaveProperty('next_retry_at');
    await store.markFailed('cs:cs_1', 'resend_403', { permanent: true }, 1);
    expect(calls[2]!.values).toMatchObject({ notification_status: 'dead', last_error: 'resend_403' });
  });

  it('markSent and markFailed return false when the fence matches no row', async () => {
    const { db, calls } = fencedDb([]);
    const store = createSupabaseSalesAlertStore(db, () => new Date('2026-01-01T00:00:00Z'));
    expect(await store.markSent('cs:cs_1', 're_1', 1)).toBe(false);
    expect(calls[0]!.filters).toEqual([...FENCE, ['attempts', 1]]);
    expect(await store.markFailed('cs:cs_1', 'x', { permanent: false }, 1)).toBe(false);
  });

  it('markSent returns true when the fence matches', async () => {
    const { db } = fencedDb([{ id: 'uuid-1' }]);
    const store = createSupabaseSalesAlertStore(db, () => new Date('2026-01-01T00:00:00Z'));
    expect(await store.markSent('cs:cs_1', 're_1', 1)).toBe(true);
  });
});
