const KEY = 'knust.session';

export interface Session {
  token: string;
  expiresAt: number;
}

/** Reads the Supabase magic-link redirect fragment (#access_token=...&expires_in=...). */
export function parseAuthHash(hash: string, now = Date.now()): Session | null {
  const p = new URLSearchParams(hash.replace(/^#/, ''));
  const token = p.get('access_token');
  const ttl = Number(p.get('expires_in'));
  return token && Number.isFinite(ttl) && ttl > 0 ? { token, expiresAt: now + ttl * 1000 } : null;
}

export function saveSession(s: Session): void {
  sessionStorage.setItem(KEY, JSON.stringify(s));
}

export function getSession(now = Date.now()): Session | null {
  try {
    const s = JSON.parse(sessionStorage.getItem(KEY) ?? 'null') as Session | null;
    return s && typeof s.token === 'string' && s.expiresAt > now ? s : null;
  } catch {
    return null;
  }
}

export function clearSession(): void {
  sessionStorage.removeItem(KEY);
}

const GENERIC = 'Não foi possível enviar o link. Tente novamente em instantes.';

/** Sends a passwordless sign-in link. The e-mail proves ownership; no password is stored. */
export async function sendMagicLink(
  email: string,
  redirectTo: string = `${window.location.origin}/conta`,
  fetchImpl: typeof fetch = fetch,
): Promise<{ ok: true } | { ok: false; message: string }> {
  const base = import.meta.env.VITE_SUPABASE_URL ?? '';
  const anon = import.meta.env.VITE_SUPABASE_ANON_KEY ?? '';
  if (!base || !anon) return { ok: false, message: GENERIC };
  try {
    const res = await fetchImpl(`${base}/auth/v1/otp?redirect_to=${encodeURIComponent(redirectTo)}`, {
      method: 'POST',
      headers: { 'content-type': 'application/json', apikey: anon },
      body: JSON.stringify({ email, create_user: true }),
    });
    if (res.ok) return { ok: true };
    return { ok: false, message: res.status === 429 ? 'Muitas tentativas. Aguarde alguns minutos.' : GENERIC };
  } catch {
    return { ok: false, message: GENERIC };
  }
}
