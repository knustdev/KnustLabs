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

const LOGIN_FAIL = 'E-mail ou senha incorretos.';

/** Signs in with e-mail + password via Supabase Auth. Raw provider messages are never shown. */
export async function signInWithPassword(
  email: string,
  password: string,
  fetchImpl: typeof fetch = fetch,
): Promise<{ ok: true; session: Session } | { ok: false; message: string }> {
  const base = import.meta.env.VITE_SUPABASE_URL ?? '';
  const anon = import.meta.env.VITE_SUPABASE_ANON_KEY ?? '';
  if (!base || !anon) return { ok: false, message: 'Login indisponível no momento. Tente novamente mais tarde.' };
  try {
    const res = await fetchImpl(`${base}/auth/v1/token?grant_type=password`, {
      method: 'POST',
      headers: { 'content-type': 'application/json', apikey: anon },
      body: JSON.stringify({ email, password }),
    });
    if (res.status === 429) return { ok: false, message: 'Muitas tentativas. Aguarde alguns minutos.' };
    if (!res.ok) return { ok: false, message: LOGIN_FAIL };
    const j = (await res.json()) as { access_token?: string; expires_in?: number };
    return j.access_token && j.expires_in
      ? { ok: true, session: { token: j.access_token, expiresAt: Date.now() + j.expires_in * 1000 } }
      : { ok: false, message: LOGIN_FAIL };
  } catch {
    return { ok: false, message: 'Sem conexão. Tente novamente.' };
  }
}

const RESET_SENT = 'Se existir uma conta com esse e-mail, enviamos um link para definir a senha. Confira a caixa de entrada e o spam.';

/** Sends a password-set/recovery link. The answer never reveals whether the e-mail has an account. */
export async function sendPasswordReset(
  email: string,
  redirectTo: string = `${window.location.origin}/conta/configuracoes`,
  fetchImpl: typeof fetch = fetch,
): Promise<{ ok: true; message: string } | { ok: false; message: string }> {
  const base = import.meta.env.VITE_SUPABASE_URL ?? '';
  const anon = import.meta.env.VITE_SUPABASE_ANON_KEY ?? '';
  if (!base || !anon) return { ok: false, message: 'Serviço indisponível no momento. Tente novamente mais tarde.' };
  try {
    const res = await fetchImpl(`${base}/auth/v1/recover?redirect_to=${encodeURIComponent(redirectTo)}`, {
      method: 'POST',
      headers: { 'content-type': 'application/json', apikey: anon },
      body: JSON.stringify({ email }),
    });
    if (res.status === 429) return { ok: false, message: 'Muitos envios seguidos. Aguarde alguns minutos e tente de novo.' };
    if (res.status >= 500) return { ok: false, message: 'Não foi possível enviar o link. Tente novamente em instantes.' };
    return { ok: true, message: RESET_SENT };
  } catch {
    return { ok: false, message: 'Sem conexão. Tente novamente.' };
  }
}

export const MIN_PASSWORD = 8;

/** Sets a new password for the signed-in user (also used after a recovery link). */
export async function updatePassword(
  token: string,
  password: string,
  fetchImpl: typeof fetch = fetch,
): Promise<{ ok: true } | { ok: false; message: string }> {
  const base = import.meta.env.VITE_SUPABASE_URL ?? '';
  const anon = import.meta.env.VITE_SUPABASE_ANON_KEY ?? '';
  if (!base || !anon) return { ok: false, message: 'Serviço indisponível no momento. Tente novamente mais tarde.' };
  if (password.length < MIN_PASSWORD) return { ok: false, message: `Use ao menos ${MIN_PASSWORD} caracteres.` };
  try {
    const res = await fetchImpl(`${base}/auth/v1/user`, {
      method: 'PUT',
      headers: { 'content-type': 'application/json', apikey: anon, authorization: `Bearer ${token}` },
      body: JSON.stringify({ password }),
    });
    if (res.ok) return { ok: true };
    const code = ((await res.json().catch(() => ({}))) as { error_code?: string }).error_code;
    if (res.status === 401 || code === 'session_not_found') return { ok: false, message: 'Sua sessão expirou. Peça um novo link em Entrar.' };
    if (code === 'same_password') return { ok: false, message: 'A nova senha precisa ser diferente da atual.' };
    if (code === 'weak_password') return { ok: false, message: 'Senha fraca. Misture letras e números.' };
    if (res.status === 429) return { ok: false, message: 'Muitas tentativas. Aguarde alguns minutos.' };
    return { ok: false, message: 'Não foi possível alterar a senha. Tente novamente.' };
  } catch {
    return { ok: false, message: 'Sem conexão. Tente novamente.' };
  }
}

/** Reads the signed-in user's real e-mail from Supabase Auth: data | 'unauthorized' | null (unavailable). */
export async function fetchAuthUser(token: string, fetchImpl: typeof fetch = fetch): Promise<{ email: string } | 'unauthorized' | null> {
  const base = import.meta.env.VITE_SUPABASE_URL ?? '';
  const anon = import.meta.env.VITE_SUPABASE_ANON_KEY ?? '';
  if (!base || !anon) return null;
  try {
    const res = await fetchImpl(`${base}/auth/v1/user`, { headers: { apikey: anon, authorization: `Bearer ${token}` } });
    if (res.status === 401) return 'unauthorized';
    if (!res.ok) {
      const code = ((await res.json().catch(() => ({}))) as { error_code?: string }).error_code;
      return code === 'session_not_found' ? 'unauthorized' : null;
    }
    const email = ((await res.json().catch(() => null)) as { email?: unknown } | null)?.email;
    return typeof email === 'string' && email ? { email } : null;
  } catch {
    return null;
  }
}

/** Revokes every other session of this user (keeps the current one). */
export async function signOutOthers(
  token: string,
  fetchImpl: typeof fetch = fetch,
): Promise<{ ok: true } | { ok: false; unauthorized: boolean; message: string }> {
  const base = import.meta.env.VITE_SUPABASE_URL ?? '';
  const anon = import.meta.env.VITE_SUPABASE_ANON_KEY ?? '';
  const fail = (message: string, unauthorized = false) => ({ ok: false as const, unauthorized, message });
  if (!base || !anon) return fail('Serviço indisponível no momento. Tente novamente mais tarde.');
  try {
    const res = await fetchImpl(`${base}/auth/v1/logout?scope=others`, {
      method: 'POST',
      headers: { apikey: anon, authorization: `Bearer ${token}` },
    });
    if (res.ok) return { ok: true };
    const code = ((await res.json().catch(() => ({}))) as { error_code?: string }).error_code;
    if (res.status === 401 || code === 'session_not_found') return fail('Sua sessão expirou. Entre novamente.', true);
    if (res.status === 429) return fail('Muitas tentativas. Aguarde alguns minutos.');
    return fail('Não foi possível encerrar as outras sessões. Tente novamente.');
  } catch {
    return fail('Sem conexão. Tente novamente.');
  }
}

/** Creates the account after payment: POST /account/claim {sessionId, password}. */
export async function claimAccount(
  sessionId: string,
  password: string,
  fetchImpl: typeof fetch = fetch,
): Promise<{ ok: true } | { ok: false; message: string }> {
  const api = (import.meta.env.VITE_API_URL ?? '').replace(/\/+$/, '');
  try {
    const res = await fetchImpl(`${api}/account/claim`, {
      method: 'POST',
      headers: { 'content-type': 'application/json' },
      body: JSON.stringify({ sessionId, password }),
    });
    if (res.ok) return { ok: true };
    if (res.status === 409) {
      const code = ((await res.json().catch(() => ({}))) as { error?: { code?: string } }).error?.code;
      if (code === 'already_claimed') return { ok: false, message: 'Conta já criada. Entre com a sua senha.' };
      if (code === 'account_exists') return { ok: false, message: 'Já existe uma conta com esse e-mail. Entre com a sua senha ou use "Esqueci minha senha" na página Entrar.' };
      if (code === 'session_expired') return { ok: false, message: 'Este link de pagamento expirou. Entre com o e-mail da compra.' };
      return { ok: false, message: 'Pagamento ainda não confirmado. Aguarde um instante e tente de novo.' };
    }
    if (res.status === 404) return { ok: false, message: 'Sessão de pagamento inválida ou sem e-mail. Use o link da página de pagamento.' };
    if (res.status === 400) return { ok: false, message: 'Senha inválida. Use ao menos 8 caracteres.' };
    if (res.status === 429) return { ok: false, message: 'Muitas tentativas. Aguarde um minuto.' };
    if (res.status === 503) return { ok: false, message: 'Serviço indisponível no momento. Tente novamente em instantes.' };
    return { ok: false, message: 'Não foi possível criar a conta. Tente novamente.' };
  } catch {
    return { ok: false, message: 'Sem conexão. Tente novamente.' };
  }
}
