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

/** Customer Portal url for subscribers, or null (no subscription, unavailable, network). */
export async function openPortal(token: string, fetchImpl: typeof fetch = fetch): Promise<string | null> {
  try {
    const res = await fetchImpl(`${API}/billing/portal`, { method: 'POST', headers: { authorization: `Bearer ${token}` } });
    if (!res.ok) return null;
    const { url } = (await res.json()) as { url?: unknown };
    return typeof url === 'string' && url.startsWith('https://') ? url : null;
  } catch {
    return null;
  }
}

const PLAN_NAMES: Record<string, string> = { mensal: 'Mensal', anual: 'Anual', vitalicio: 'Vitalício' };
export const planName = (id: string | null): string => (id && PLAN_NAMES[id]) || 'Knust AI Setup';
