import type { SupabaseClient } from '@supabase/supabase-js';
import type { LeadService } from '@knust/validation';
import { MAX_ATTEMPTS, nextRetryDelayMs } from './sales-alerts-store.js';

export type LeadStatus = 'new' | 'contacted' | 'qualified' | 'won' | 'lost' | 'spam' | 'archived';

export type LeadNotificationStatus = 'pending' | 'sending' | 'sent' | 'failed' | 'dead';

export interface LeadInput {
  publicId: string;
  /** Client uuid, or `h:<sha256>` of e-mail|service|problem|10 min window. */
  idempotencyKey?: string;
  name: string;
  email: string;
  company?: string;
  segment?: string;
  service: LeadService;
  problem: string;
  systems?: string;
  deadline?: string;
  budget?: string;
  extra?: string;
  details: Record<string, unknown>;
  source: Record<string, unknown>;
  /** Server constant (LEAD_CONSENT_VERSION), never client input. */
  consentVersion: string;
}

/** Personal data lives here: never log a LeadRow. */
export interface LeadRow {
  id: string;
  publicId: string;
  name: string;
  email: string;
  company: string | null;
  service: LeadService;
  problem: string;
  notificationStatus: LeadNotificationStatus;
  attempts: number;
  nextRetryAt: Date;
  leaseExpiresAt: Date | null;
  /** Short error code only, never a payload. */
  lastError: string | null;
  providerMessageId: string | null;
  notifiedAt: Date | null;
  createdAt: Date;
}

/** Thrown when public_id is already taken: the caller retries with a new id. */
export class LeadPublicIdCollisionError extends Error {
  constructor() {
    super('lead public id collision');
  }
}

/** A database CHECK rejected the row (23514): a client-side validation gap, answered as 400. */
export class LeadConstraintError extends Error {
  constructor() {
    super('lead constraint violation');
  }
}

export interface LeadStore {
  /** `inserted: false` = same idempotency key already stored; `publicId` is the existing one. */
  insert(lead: LeadInput): Promise<{ publicId: string; inserted: boolean }>;
  /** Atomic. Null = another worker took it, or not eligible. */
  claim(publicId: string, leaseSeconds: number): Promise<LeadRow | null>;
  claimDue(limit: number, leaseSeconds: number): Promise<LeadRow[]>;
  /** Fenced by attempt (see SalesAlertStore.markSent). False = a newer claim owns the row. */
  markSent(publicId: string, providerMessageId: string, claimedAttempts: number): Promise<boolean>;
  /** Same fence. Backoff from claimedAttempts; 'dead' when permanent or claimedAttempts >= 5. */
  markFailed(publicId: string, errorCode: string, opts: { permanent: boolean }, claimedAttempts: number): Promise<boolean>;
  /** Deletes leads whose last interaction is older than 12 months. Returns how many. */
  purgeExpired(): Promise<number>;
}

type Clock = () => Date;

type MemoryLeadRow = LeadRow & { input: LeadInput; status: LeadStatus; lastInteractionAt: Date };

export type MemoryLeadStore = LeadStore & {
  rows: Map<string, MemoryLeadRow>;
  /** Manual status change (done in the database in production). Mirrors the leads_touch_interaction trigger. */
  setStatus(publicId: string, status: LeadStatus, lastInteractionAt?: Date): void;
};

/** Postgres `ts - interval '12 months'`: same day a year before, 29 Feb clamps to 28 Feb. */
function twelveMonthsBefore(date: Date): number {
  const d = new Date(date);
  d.setUTCFullYear(d.getUTCFullYear() - 1);
  if (d.getUTCMonth() !== date.getUTCMonth()) d.setUTCDate(0);
  return d.getTime();
}

export function createMemoryLeadStore(clock: Clock = () => new Date()): MemoryLeadStore {
  const rows = new Map<string, MemoryLeadRow>();
  const byKey = new Map<string, string>();
  let seq = 0;

  const eligible = (r: LeadRow, now: number) =>
    r.attempts < MAX_ATTEMPTS &&
    (((r.notificationStatus === 'pending' || r.notificationStatus === 'failed') && r.nextRetryAt.getTime() <= now) ||
      (r.notificationStatus === 'sending' && r.leaseExpiresAt !== null && r.leaseExpiresAt.getTime() < now));

  // Mirrors mark_exhausted_lead_notifications().
  const reapExhausted = (now: number) => {
    for (const r of rows.values()) {
      if (r.notificationStatus === 'sending' && r.leaseExpiresAt !== null && r.leaseExpiresAt.getTime() < now && r.attempts >= MAX_ATTEMPTS) {
        r.notificationStatus = 'dead';
        r.leaseExpiresAt = null;
        r.lastError ??= 'lease_expired';
      }
    }
  };

  const take = (r: LeadRow, now: number, leaseSeconds: number): LeadRow => {
    r.notificationStatus = 'sending';
    r.attempts += 1;
    r.leaseExpiresAt = new Date(now + leaseSeconds * 1000);
    return { ...r };
  };

  return {
    rows,
    async insert(lead) {
      const existing = lead.idempotencyKey ? byKey.get(lead.idempotencyKey) : undefined;
      if (existing) return { publicId: existing, inserted: false };
      if (rows.has(lead.publicId)) throw new LeadPublicIdCollisionError();
      rows.set(lead.publicId, {
        id: `mem-${++seq}`,
        publicId: lead.publicId,
        name: lead.name,
        email: lead.email,
        company: lead.company ?? null,
        service: lead.service,
        problem: lead.problem,
        notificationStatus: 'pending',
        attempts: 0,
        nextRetryAt: clock(),
        leaseExpiresAt: null,
        lastError: null,
        providerMessageId: null,
        notifiedAt: null,
        createdAt: clock(),
        input: lead,
        status: 'new',
        lastInteractionAt: clock(),
      });
      if (lead.idempotencyKey) byKey.set(lead.idempotencyKey, lead.publicId);
      return { publicId: lead.publicId, inserted: true };
    },
    async claim(publicId, leaseSeconds) {
      const now = clock().getTime();
      reapExhausted(now);
      const r = rows.get(publicId);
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
    async markSent(publicId, providerMessageId, claimedAttempts) {
      const r = rows.get(publicId);
      if (!r || r.notificationStatus !== 'sending' || r.attempts !== claimedAttempts) return false;
      r.notificationStatus = 'sent';
      r.providerMessageId = providerMessageId;
      r.notifiedAt = clock();
      r.leaseExpiresAt = null;
      return true;
    },
    async markFailed(publicId, errorCode, { permanent }, claimedAttempts) {
      const r = rows.get(publicId);
      if (!r || r.notificationStatus !== 'sending' || r.attempts !== claimedAttempts) return false;
      const dead = permanent || claimedAttempts >= MAX_ATTEMPTS;
      r.notificationStatus = dead ? 'dead' : 'failed';
      r.lastError = errorCode;
      r.leaseExpiresAt = null;
      if (!dead) r.nextRetryAt = new Date(clock().getTime() + nextRetryDelayMs(claimedAttempts));
      return true;
    },
    setStatus(publicId, status, lastInteractionAt) {
      const r = rows.get(publicId);
      if (!r) return;
      const renews = status !== r.status && status !== 'spam' && status !== 'archived';
      r.status = status;
      if (lastInteractionAt) r.lastInteractionAt = lastInteractionAt;
      else if (renews) r.lastInteractionAt = clock();
    },
    async purgeExpired() {
      const cutoff = twelveMonthsBefore(clock());
      let purged = 0;
      for (const [publicId, r] of rows) {
        if (r.lastInteractionAt.getTime() >= cutoff) continue;
        rows.delete(publicId);
        if (r.input.idempotencyKey) byKey.delete(r.input.idempotencyKey);
        purged++;
      }
      return purged;
    },
  };
}

const UNIQUE_VIOLATION = '23505';
const CHECK_VIOLATION = '23514';

function fail(op: string, error: { code?: string } | null): void {
  // Code only: messages may echo row data (personal data).
  if (error) throw new Error(`supabase ${op} failed${error.code ? ` (${error.code})` : ''}`);
}

// eslint-disable-next-line @typescript-eslint/no-explicit-any -- PostgREST row, mapped by toRow
type DbRow = Record<string, any>;

function toRow(r: DbRow): LeadRow {
  return {
    id: r.id,
    publicId: r.public_id,
    name: r.name,
    email: r.email,
    company: r.company,
    service: r.service,
    problem: r.problem,
    notificationStatus: r.notification_status,
    attempts: r.notify_attempts,
    nextRetryAt: new Date(r.next_retry_at),
    leaseExpiresAt: r.lease_expires_at ? new Date(r.lease_expires_at) : null,
    lastError: r.last_error,
    providerMessageId: r.provider_message_id,
    notifiedAt: r.notified_at ? new Date(r.notified_at) : null,
    createdAt: new Date(r.created_at),
  };
}

/** Server only: client must use the service role key (functions are granted to service_role only). */
export function createSupabaseLeadStore(db: SupabaseClient, clock: Clock = () => new Date()): LeadStore {
  return {
    async insert(l) {
      const { data, error } = await db.rpc('insert_lead', {
        p_public_id: l.publicId,
        p_idempotency_key: l.idempotencyKey ?? null,
        p_name: l.name,
        p_email: l.email,
        p_company: l.company ?? null,
        p_segment: l.segment ?? null,
        p_service: l.service,
        p_problem: l.problem,
        p_systems: l.systems ?? null,
        p_deadline: l.deadline ?? null,
        p_budget: l.budget ?? null,
        p_extra: l.extra ?? null,
        p_details: l.details,
        p_source: l.source,
        p_consent_version: l.consentVersion,
      });
      if (error?.code === UNIQUE_VIOLATION) throw new LeadPublicIdCollisionError();
      if (error?.code === CHECK_VIOLATION) throw new LeadConstraintError();
      fail('insertLead', error);
      const row = (data as { out_public_id: string; out_inserted: boolean }[] | null)?.[0];
      if (!row) throw new Error('supabase insertLead returned no row');
      return { publicId: row.out_public_id, inserted: row.out_inserted };
    },
    async claim(publicId, leaseSeconds) {
      const { data, error } = await db.rpc('claim_lead_notification', { p_public_id: publicId, p_lease_seconds: leaseSeconds });
      fail('claimLeadNotification', error);
      const row = (data as DbRow[] | null)?.[0];
      return row ? toRow(row) : null;
    },
    async claimDue(limit, leaseSeconds) {
      const { data, error } = await db.rpc('claim_due_lead_notifications', { p_limit: limit, p_lease_seconds: leaseSeconds });
      fail('claimDueLeadNotifications', error);
      return ((data as DbRow[] | null) ?? []).map(toRow);
    },
    async markSent(publicId, providerMessageId, claimedAttempts) {
      const { data, error } = await db
        .from('leads')
        .update({
          notification_status: 'sent',
          provider_message_id: providerMessageId,
          notified_at: clock().toISOString(),
          lease_expires_at: null,
        })
        .eq('public_id', publicId)
        .eq('notification_status', 'sending')
        .eq('notify_attempts', claimedAttempts)
        .select('id');
      fail('markLeadSent', error);
      return (data?.length ?? 0) > 0;
    },
    async markFailed(publicId, errorCode, { permanent }, claimedAttempts) {
      const dead = permanent || claimedAttempts >= MAX_ATTEMPTS;
      const { data, error } = await db
        .from('leads')
        .update({
          notification_status: dead ? 'dead' : 'failed',
          last_error: errorCode,
          lease_expires_at: null,
          ...(dead ? {} : { next_retry_at: new Date(clock().getTime() + nextRetryDelayMs(claimedAttempts)).toISOString() }),
        })
        .eq('public_id', publicId)
        .eq('notification_status', 'sending')
        .eq('notify_attempts', claimedAttempts)
        .select('id');
      fail('markLeadFailed', error);
      return (data?.length ?? 0) > 0;
    },
    async purgeExpired() {
      const { data, error } = await db.rpc('purge_expired_leads');
      fail('purgeExpiredLeads', error);
      return data as number;
    },
  };
}
