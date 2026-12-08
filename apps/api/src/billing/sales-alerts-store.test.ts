import { describe, expect, it } from 'vitest';
import { createMemorySalesAlertStore, nextRetryDelayMs, type SalesAlertInput, type SalesAlertRow } from './sales-alerts-store.js';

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
    await store.markFailed('cs:cs_1', 'smtp_timeout', { permanent: false });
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
      await store.markFailed('cs:cs_1', 'x', { permanent: false });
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
    await store.markFailed('cs:cs_1', 'invalid_recipient', { permanent: true });
    expect(store.rows.get('cs:cs_1')?.notificationStatus).toBe('dead');
  });

  it('markSent stores provider id and sent_at', async () => {
    const { store, now } = setup();
    await store.enqueue(alert());
    await store.claim('cs:cs_1', 60);
    await store.markSent('cs:cs_1', 're_123');
    const row = store.rows.get('cs:cs_1') as SalesAlertRow;
    expect(row.notificationStatus).toBe('sent');
    expect(row.providerMessageId).toBe('re_123');
    expect(row.sentAt?.getTime()).toBe(now());
    expect(row.leaseExpiresAt).toBeNull();
  });

  it('row has no buyer PII fields', async () => {
    const { store } = setup();
    await store.enqueue(alert());
    const keys = Object.keys(store.rows.get('cs:cs_1') as SalesAlertRow);
    expect(keys.filter((k) => /email|buyer|customer/i.test(k))).toEqual([]);
  });
});
