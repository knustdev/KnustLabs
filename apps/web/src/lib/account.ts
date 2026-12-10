export interface Entitlement {
  active: boolean;
  kind: 'subscription' | 'lifetime' | null;
  planId: string | null;
  currentPeriodEnd: string | null;
  cancelAtPeriodEnd: boolean;
}

const API = (import.meta.env.VITE_API_URL ?? '').replace(/\/+$/, '');

export async function fetchEntitlement(token: string, fetchImpl: typeof fetch = fetch): Promise<Entitlement | 'unauthorized' | null> {
  try {
    const res = await fetchImpl(`${API}/me/entitlement`, { headers: { authorization: `Bearer ${token}` } });
    if (res.status === 401) return 'unauthorized';
    return res.ok ? ((await res.json()) as Entitlement) : null;
  } catch {
    return null;
  }
}

export interface DownloadCopy { id: string; planId: string; createdAt: string }
export type PaymentStatus = 'unpaid' | 'paid' | 'failed' | 'pending' | 'trialing' | 'active' | 'past_due' | 'canceled' | 'incomplete';
export interface PaymentItem { kind: 'purchase' | 'subscription'; planId: string; status: PaymentStatus; date: string; refunded: boolean; disputed: boolean }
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

/** GET with Bearer: data | 'unauthorized' | null (404/503/network = unavailable, never invented data). */
async function getMe<T>(path: string, token: string, fetchImpl: typeof fetch, pick: (j: unknown) => T | null): Promise<T | 'unauthorized' | null> {
  try {
    const res = await fetchImpl(`${API}${path}`, { headers: { authorization: `Bearer ${token}` } });
    if (res.status === 401) return 'unauthorized';
    return res.ok ? pick(await res.json()) : null;
  } catch {
    return null;
  }
}

const items = <T>(j: unknown): T[] | null => {
  const v = (j as { items?: unknown } | null)?.items;
  return Array.isArray(v) ? (v as T[]) : null;
};

export const fetchDownloads = (token: string, fetchImpl: typeof fetch = fetch) =>
  getMe<DownloadCopy[]>('/me/downloads', token, fetchImpl, items);
export const fetchPayments = (token: string, fetchImpl: typeof fetch = fetch) =>
  getMe<PaymentItem[]>('/me/payments', token, fetchImpl, items);
export const fetchLicense = (token: string, fetchImpl: typeof fetch = fetch) =>
  getMe<LicenseInfo>('/me/license', token, fetchImpl, (j) => (j && typeof j === 'object' && typeof (j as LicenseInfo).active === 'boolean' ? (j as LicenseInfo) : null));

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
