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

/** Supabase puts failures in the fragment too (#error=access_denied&error_code=otp_expired). */
export function parseAuthError(hash: string): string | null {
  const p = new URLSearchParams(hash.replace(/^#/, ''));
  return p.get('error_code') ?? p.get('error');
}

export type LoginNotice = 'link' | 'session';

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

/** Maps Supabase Auth error codes to friendly text; raw provider messages are never shown. */
export function magicLinkError(status: number, code?: string): string {
  if (status === 429 || code === 'over_email_send_rate_limit') return 'Muitos envios seguidos. Aguarde alguns minutos e tente de novo.';
  if (code === 'email_address_invalid') return 'Confira o e-mail digitado.';
  if (code === 'email_address_not_authorized') return 'O envio de e-mails ainda está em configuração. Tente novamente mais tarde.';
  return GENERIC;
}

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
    const code = ((await res.json().catch(() => ({}))) as { error_code?: string }).error_code;
    return { ok: false, message: magicLinkError(res.status, code) };
  } catch {
    return { ok: false, message: GENERIC };
  }
}

/** Confirms the 6-digit code from the e-mail (robust against link scanners that consume one-time links). */
export async function verifyCode(
  email: string,
  code: string,
  fetchImpl: typeof fetch = fetch,
): Promise<{ ok: true; session: Session } | { ok: false; message: string }> {
  const base = import.meta.env.VITE_SUPABASE_URL ?? '';
  const anon = import.meta.env.VITE_SUPABASE_ANON_KEY ?? '';
  const bad = { ok: false as const, message: 'Código inválido ou expirado. Confira os 6 dígitos ou peça um novo.' };
  if (!base || !anon) return bad;
  try {
    const res = await fetchImpl(`${base}/auth/v1/verify`, {
      method: 'POST',
      headers: { 'content-type': 'application/json', apikey: anon },
      body: JSON.stringify({ type: 'email', email, token: code.replace(/\s/g, '') }),
    });
    if (!res.ok) return bad;
    const j = (await res.json()) as { access_token?: string; expires_in?: number };
    const session = j.access_token && j.expires_in ? { token: j.access_token, expiresAt: Date.now() + j.expires_in * 1000 } : null;
    return session ? { ok: true, session } : bad;
  } catch {
    return bad;
  }
}
