import { describe, expect, it, vi } from 'vitest';
import type { SupabaseClient } from '@supabase/supabase-js';
import { LeadConstraintError, createMemoryLeadStore, createSupabaseLeadStore, LeadPublicIdCollisionError, type LeadInput } from './leads-store.js';

const MIN = 60_000;
const START = Date.parse('2026-01-01T00:00:00Z');

const lead = (over: Partial<LeadInput> = {}): LeadInput => ({
  publicId: 'KL-20260101-AAAA',
  name: 'Maria Souza',
  email: 'maria@example.com',
  service: 'outro',
  problem: 'Preciso de ajuda com automacao.',
  details: {},
  source: {},
  consentVersion: '2026-12-22',
  ...over,
});

function setup() {
  let t = START;
  const store = createMemoryLeadStore(() => new Date(t));
  return { store, tick: (ms: number) => (t += ms), now: () => t };
}

describe('lead store (memory)', () => {
  it('insert is idempotent by idempotency key and returns the existing id', async () => {
    const { store } = setup();
    expect(await store.insert(lead({ idempotencyKey: 'k1' }))).toEqual({ publicId: 'KL-20260101-AAAA', inserted: true });
    expect(await store.insert(lead({ publicId: 'KL-20260101-BBBB', idempotencyKey: 'k1' }))).toEqual({
      publicId: 'KL-20260101-AAAA',
      inserted: false,
    });
    expect(store.rows.size).toBe(1);
  });

  it('keyless inserts never dedupe, public id collision throws', async () => {
    const { store } = setup();
    await store.insert(lead());
    await store.insert(lead({ publicId: 'KL-20260101-BBBB' }));
    expect(store.rows.size).toBe(2);
    await expect(store.insert(lead())).rejects.toBeInstanceOf(LeadPublicIdCollisionError);
  });

  it('claim is exclusive and expired lease is reclaimable', async () => {
    const { store, tick } = setup();
    await store.insert(lead());
    const r = await Promise.all([store.claim('KL-20260101-AAAA', 60), store.claim('KL-20260101-AAAA', 60)]);
    expect(r.filter((x) => x !== null)).toHaveLength(1);
    tick(30_000);
    expect(await store.claim('KL-20260101-AAAA', 60)).toBeNull();
    tick(31_000);
    expect((await store.claim('KL-20260101-AAAA', 60))?.attempts).toBe(2);
  });

  it('applies backoff and dies after 5 attempts', async () => {
    const { store, tick, now } = setup();
    await store.insert(lead());
    await store.claim('KL-20260101-AAAA', 60);
    await store.markFailed('KL-20260101-AAAA', 'resend_503', { permanent: false }, 1);
    expect(store.rows.get('KL-20260101-AAAA')?.nextRetryAt.getTime()).toBe(now() + MIN);
    for (let i = 2; i <= 5; i++) {
      tick(13 * 60 * MIN);
      expect((await store.claim('KL-20260101-AAAA', 60))?.attempts).toBe(i);
      await store.markFailed('KL-20260101-AAAA', 'x', { permanent: false }, i);
    }
    expect(store.rows.get('KL-20260101-AAAA')?.notificationStatus).toBe('dead');
    tick(13 * 60 * MIN);
    expect(await store.claim('KL-20260101-AAAA', 60)).toBeNull();
  });

  it('fences markSent and markFailed by claimed attempt', async () => {
    const { store } = setup();
    await store.insert(lead());
    await store.claim('KL-20260101-AAAA', 60);
    expect(await store.markSent('KL-20260101-AAAA', 'em_1', 2)).toBe(false);
    expect(await store.markSent('KL-20260101-AAAA', 'em_1', 1)).toBe(true);
    expect(await store.markFailed('KL-20260101-AAAA', 'x', { permanent: true }, 1)).toBe(false);
  });
});

describe('lead store (supabase adapter)', () => {
  const dbRow = {
    id: 'uuid-1',
    public_id: 'KL-20260101-AAAA',
    name: 'Maria Souza',
    email: 'maria@example.com',
    company: null,
    service: 'outro',
    problem: 'Preciso de ajuda com automacao.',
    notification_status: 'sending',
    notify_attempts: 1,
    next_retry_at: '2026-01-01T00:00:00Z',
    lease_expires_at: '2026-01-01T00:02:00Z',
    last_error: null,
    provider_message_id: null,
    notified_at: null,
    created_at: '2026-01-01T00:00:00Z',
  };

  it('insert maps the rpc result, collisions and code-only errors', async () => {
    const rpc = vi
      .fn()
      .mockResolvedValueOnce({ data: [{ out_public_id: 'KL-20260101-AAAA', out_inserted: true }], error: null })
      .mockResolvedValueOnce({ data: [{ out_public_id: 'KL-20260101-ZZZZ', out_inserted: false }], error: null })
      .mockResolvedValueOnce({ data: null, error: { code: '23505', message: 'duplicate maria@example.com' } })
      .mockResolvedValueOnce({ data: null, error: { code: '23514', message: 'check maria@example.com' } })
      .mockResolvedValueOnce({ data: null, error: { code: '42501', message: 'permission denied maria@example.com' } });
    const store = createSupabaseLeadStore({ rpc } as unknown as SupabaseClient);
    expect(await store.insert(lead({ idempotencyKey: 'k1' }))).toEqual({ publicId: 'KL-20260101-AAAA', inserted: true });
    expect(rpc).toHaveBeenNthCalledWith(
      1,
      'insert_lead',
      expect.objectContaining({ p_public_id: 'KL-20260101-AAAA', p_idempotency_key: 'k1', p_company: null, p_service: 'outro', p_consent_version: '2026-12-22' }),
    );
    expect(await store.insert(lead())).toEqual({ publicId: 'KL-20260101-ZZZZ', inserted: false });
    await expect(store.insert(lead())).rejects.toBeInstanceOf(LeadPublicIdCollisionError);
    await expect(store.insert(lead())).rejects.toBeInstanceOf(LeadConstraintError);
    const err = (await store.insert(lead()).catch((e: unknown) => e)) as Error;
    expect(err.message).toBe('supabase insertLead failed (42501)');
  });

  it('claim and claimDue map rows', async () => {
    const rpc = vi
      .fn()
      .mockResolvedValueOnce({ data: [], error: null })
      .mockResolvedValueOnce({ data: [dbRow], error: null })
      .mockResolvedValueOnce({ data: [dbRow], error: null });
    const store = createSupabaseLeadStore({ rpc } as unknown as SupabaseClient);
    expect(await store.claim('KL-20260101-AAAA', 120)).toBeNull();
    expect(rpc).toHaveBeenNthCalledWith(1, 'claim_lead_notification', { p_public_id: 'KL-20260101-AAAA', p_lease_seconds: 120 });
    expect(await store.claim('KL-20260101-AAAA', 120)).toMatchObject({ publicId: 'KL-20260101-AAAA', attempts: 1, notificationStatus: 'sending' });
    expect(await store.claimDue(5, 120)).toHaveLength(1);
    expect(rpc).toHaveBeenNthCalledWith(3, 'claim_due_lead_notifications', { p_limit: 5, p_lease_seconds: 120 });
  });

  function fencedDb(affected: unknown[]) {
    const calls: { values: Record<string, unknown>; filters: [string, unknown][] }[] = [];
    const db = {
      from: (table: string) => ({
        update: (values: Record<string, unknown>) => {
          const call = { values: { ...values, __table: table }, filters: [] as [string, unknown][] };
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
    ['public_id', 'KL-20260101-AAAA'],
    ['notification_status', 'sending'],
  ];

  it('markFailed backs off by claimed attempts, dead at 5 or permanent, fenced', async () => {
    const { db, calls } = fencedDb([{ id: 'uuid-1' }]);
    const store = createSupabaseLeadStore(db, () => new Date('2026-01-01T00:00:00Z'));
    expect(await store.markFailed('KL-20260101-AAAA', 'resend_500', { permanent: false }, 2)).toBe(true);
    expect(calls[0]!.values).toMatchObject({ __table: 'leads', notification_status: 'failed', last_error: 'resend_500', lease_expires_at: null });
    expect(calls[0]!.values.next_retry_at).toBe(new Date('2026-01-01T00:05:00Z').toISOString());
    expect(calls[0]!.filters).toEqual([...FENCE, ['notify_attempts', 2]]);
    await store.markFailed('KL-20260101-AAAA', 'x', { permanent: false }, 5);
    expect(calls[1]!.values).toMatchObject({ notification_status: 'dead' });
    expect(calls[1]!.values).not.toHaveProperty('next_retry_at');
    await store.markFailed('KL-20260101-AAAA', 'resend_403', { permanent: true }, 1);
    expect(calls[2]!.values).toMatchObject({ notification_status: 'dead', last_error: 'resend_403' });
  });

  it('markSent is fenced and reports whether a row matched', async () => {
    const hit = fencedDb([{ id: 'uuid-1' }]);
    expect(await createSupabaseLeadStore(hit.db).markSent('KL-20260101-AAAA', 're_1', 1)).toBe(true);
    expect(hit.calls[0]!.filters).toEqual([...FENCE, ['notify_attempts', 1]]);
    const miss = fencedDb([]);
    expect(await createSupabaseLeadStore(miss.db).markSent('KL-20260101-AAAA', 're_1', 1)).toBe(false);
  });
});
