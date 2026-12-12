export interface Entitlement {
  active: boolean;
  kind: 'subscription' | 'lifetime' | null;
  planId: string | null;
  currentPeriodEnd: string | null;
  cancelAtPeriodEnd: boolean;
}

const API = (import.meta.env.VITE_API_URL ?? '').replace(/\/+$/, '');

export interface DownloadCopy { id: string; planId: string | null; createdAt: string }
export type PaymentStatus = 'unpaid' | 'paid' | 'failed' | 'pending' | 'trialing' | 'active' | 'past_due' | 'canceled' | 'incomplete';
export interface PaymentItem { kind: 'purchase' | 'subscription'; planId: string | null; status: PaymentStatus; date: string; refunded: boolean; disputed: boolean }
export interface LicenseInfo {
  active: boolean;
  kind: 'subscription' | 'lifetime' | null;
  planId: string | null;
  currentPeriodEnd: string | null;
  cancelAtPeriodEnd: boolean;
  licensee: string | null;
  latestCopy: { id: string; createdAt: string } | null;
  downloadsLast24h: number;
  downloadsPerDay: number;
}

export type RemoteErrorKind = 'auth' | 'forbidden' | 'server' | 'network' | 'timeout' | 'invalid_response';

/** Outcome of one read-only /me call. An integration failure is never `empty`; `notAvailable` means the route does not exist yet (404/501). */
export type RemoteResult<T> =
  | { status: 'ready'; data: T }
  | { status: 'empty' }
  | { status: 'notAvailable' }
  | { status: 'error'; kind: RemoteErrorKind; httpStatus?: number; code?: string; retryable: boolean };

export const REMOTE_TIMEOUT_MS = 10_000;

const fail = (kind: RemoteErrorKind, retryable: boolean, extra: { httpStatus?: number; code?: string } = {}): RemoteResult<never> => ({
  status: 'error',
  kind,
  retryable,
  ...extra,
});

/** API error code from `{ error: { code } }`, if the body is that JSON. */
async function errorCode(res: Response): Promise<string | undefined> {
  try {
    const code = ((await res.json()) as { error?: { code?: unknown } } | null)?.error?.code;
    return typeof code === 'string' ? code : undefined;
  } catch {
    return undefined;
  }
}

/** GET with Bearer and a 10 s timeout, mapped to a RemoteResult. `pick` returns null when the JSON has the wrong shape. */
async function getMe<T>(path: string, token: string, fetchImpl: typeof fetch, pick: (j: unknown) => T | null): Promise<RemoteResult<T>> {
  const ctrl = new AbortController();
  let timedOut = false;
  const timer = setTimeout(() => {
    timedOut = true;
    ctrl.abort();
  }, REMOTE_TIMEOUT_MS);
  try {
    const res = await fetchImpl(`${API}${path}`, { headers: { authorization: `Bearer ${token}` }, signal: ctrl.signal });
    const httpStatus = res.status;
    if (httpStatus === 404 || httpStatus === 501) return { status: 'notAvailable' };
    if (httpStatus === 401) return fail('auth', false, { httpStatus });
    if (httpStatus === 403) return fail('forbidden', false, { httpStatus });
    if (!res.ok) {
      const code = await errorCode(res);
      return fail('server', httpStatus === 429 || httpStatus >= 500, { httpStatus, ...(code ? { code } : {}) });
    }
    let json: unknown;
    try {
      json = await res.json();
    } catch {
      return timedOut ? fail('timeout', true) : fail('invalid_response', false, { httpStatus });
    }
    const data = pick(json);
    return data === null ? fail('invalid_response', false, { httpStatus }) : { status: 'ready', data };
  } catch {
    return timedOut ? fail('timeout', true) : fail('network', true);
  } finally {
    clearTimeout(timer);
  }
}

const isObj = (v: unknown): v is Record<string, unknown> => !!v && typeof v === 'object';
const str = (v: unknown) => typeof v === 'string';
const strOrNull = (v: unknown) => v === null || typeof v === 'string';
const bool = (v: unknown) => typeof v === 'boolean';
const KINDS = ['subscription', 'lifetime'];
const kindOrNull = (v: unknown) => v === null || KINDS.includes(v as string);

/** Every element must pass `valid` (fields the UI really uses); otherwise null => invalid_response. */
const items = <T>(valid: (e: Record<string, unknown>) => boolean) => (j: unknown): T[] | null => {
  const v = isObj(j) ? j.items : undefined;
  return Array.isArray(v) && v.every((e) => isObj(e) && valid(e)) ? (v as T[]) : null;
};
const validDownload = (e: Record<string, unknown>) => str(e.id) && strOrNull(e.planId) && str(e.createdAt);
const validPayment = (e: Record<string, unknown>) =>
  (e.kind === 'purchase' || e.kind === 'subscription') && strOrNull(e.planId) && str(e.status) && str(e.date) && bool(e.refunded) && bool(e.disputed);

const hasActive = <T extends { active: boolean }>(j: unknown): T | null =>
  isObj(j) && bool(j.active) && kindOrNull(j.kind ?? null) ? (j as unknown as T) : null;
const licensePick = (j: unknown): LicenseInfo | null => {
  const l = hasActive<LicenseInfo>(j);
  return l && typeof l.downloadsLast24h === 'number' && typeof l.downloadsPerDay === 'number' ? l : null;
};

export const fetchEntitlement = (token: string, fetchImpl: typeof fetch = fetch) =>
  getMe<Entitlement>('/me/entitlement', token, fetchImpl, hasActive<Entitlement>);
export const fetchDownloads = (token: string, fetchImpl: typeof fetch = fetch) =>
  getMe<DownloadCopy[]>('/me/downloads', token, fetchImpl, items<DownloadCopy>(validDownload));
export const fetchPayments = (token: string, fetchImpl: typeof fetch = fetch) =>
  getMe<PaymentItem[]>('/me/payments', token, fetchImpl, items<PaymentItem>(validPayment));
export const fetchLicense = (token: string, fetchImpl: typeof fetch = fetch) =>
  getMe<LicenseInfo>('/me/license', token, fetchImpl, licensePick);

/** Customer Portal url for subscribers, or null (no subscription, unavailable, network). */
export async function openPortal(token: string, fetchImpl: typeof fetch = fetch): Promise<string | null> {
  try {
    const res = await fetchImpl(`${API}/billing/portal`, { method: 'POST', headers: { authorization: `Bearer ${token}` } });
    if (!res.ok) return null;
    const { url } = (await res.json()) as { url?: unknown };
    return typeof url === 'string' && new URL(url).hostname === 'billing.stripe.com' ? url : null;
  } catch {
    return null;
  }
}

export type DownloadFailure = 'unauthorized' | 'no_access' | 'limit' | 'unavailable' | 'network';
export type DownloadResult = { ok: true; filename: string; blob: Blob } | { ok: false; reason: DownloadFailure };

export const SETUP_FALLBACK_FILENAME = 'Setup-Knust.zip';

function filenameFrom(res: Response): string {
  const m = /filename="?([^";]+)"?/i.exec(res.headers.get('content-disposition') ?? '');
  const name = m?.[1]?.trim();
  return name && /^[\w.-]+$/.test(name) ? name : SETUP_FALLBACK_FILENAME;
}

/** Fetches the buyer's personalized Setup zip (Bearer required, so no direct link). */
export async function downloadSetup(token: string, fetchImpl: typeof fetch = fetch): Promise<DownloadResult> {
  try {
    const res = await fetchImpl(`${API}/me/download`, { headers: { authorization: `Bearer ${token}` } });
    if (res.ok) return { ok: true, filename: filenameFrom(res), blob: await res.blob() };
    if (res.status === 401) return { ok: false, reason: 'unauthorized' };
    if (res.status === 403) return { ok: false, reason: 'no_access' };
    if (res.status === 429) return { ok: false, reason: 'limit' };
    return { ok: false, reason: 'unavailable' };
  } catch {
    return { ok: false, reason: 'network' };
  }
}

const PLAN_NAMES: Record<string, string> = { mensal: 'Mensal', anual: 'Anual', vitalicio: 'Vitalício' };
export const planName = (id: string | null): string => (id && PLAN_NAMES[id]) || 'Knust AI Setup';

export function formatDate(iso: string): string | null {
  const d = new Date(iso);
  return Number.isNaN(d.getTime()) ? null : d.toLocaleDateString('pt-BR');
}
