import { useCallback, useEffect, useState } from 'react';
import { useNavigate } from 'react-router-dom';
import type { RemoteResult } from '../lib/account';
import { clearSession } from '../lib/auth';

export type { RemoteResult };
export type Remote<T> = { status: 'loading' } | RemoteResult<T>;
export type RemoteState<T> = Remote<T> & { retry: () => void };

/** Dev-only technical log: status and code only, never body, e-mail or token. */
export function logRemoteError(label: string, r: RemoteResult<unknown>): void {
  if (import.meta.env.DEV && r.status === 'error') console.error(`[remote] ${label}`, { kind: r.kind, httpStatus: r.httpStatus, code: r.code });
}

/** Adapts the legacy `data | 'unauthorized' | null` loaders (e.g. fetchAuthUser) to RemoteResult. */
export const fromLegacy =
  <T>(load: (token: string) => Promise<T | 'unauthorized' | null>) =>
  async (token: string): Promise<RemoteResult<T>> => {
    const r = await load(token);
    if (r === 'unauthorized') return { status: 'error', kind: 'auth', httpStatus: 401, retryable: false };
    return r === null ? { status: 'error', kind: 'server', retryable: true } : { status: 'ready', data: r };
  };

/** Loads one read-only /me resource. An auth error ends the session; `retry()` reloads. */
export function useRemote<T>(load: (token: string) => Promise<RemoteResult<T>>, token: string): RemoteState<T> {
  const navigate = useNavigate();
  const [remote, setRemote] = useState<Remote<T>>({ status: 'loading' });
  const [attempt, setAttempt] = useState(0);
  const retry = useCallback(() => {
    setRemote({ status: 'loading' });
    setAttempt((n) => n + 1);
  }, []);
  useEffect(() => {
    let live = true;
    void load(token).then((r) => {
      if (!live) return;
      logRemoteError(load.name || 'load', r);
      if (r.status === 'error' && r.kind === 'auth') {
        clearSession();
        navigate('/entrar', { replace: true, state: { notice: 'session' } });
      } else setRemote(r);
    });
    return () => {
      live = false;
    };
  }, [token, navigate, attempt]);
  return { ...remote, retry } as RemoteState<T>;
}
