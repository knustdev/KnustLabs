import { createContext, useCallback, useContext, useEffect, useMemo, useState, type ReactNode } from 'react';
import { useNavigate } from 'react-router-dom';
import { fetchEntitlement, type Entitlement, type RemoteResult } from '../lib/account';
import { logRemoteError } from './useRemote';
import { clearSession, getSession, parseAuthError, parseAuthHash, saveSession } from '../lib/auth';

export type PortalStatus = 'loading' | 'ready' | 'unavailable';

export interface PortalData {
  token: string;
  status: PortalStatus;
  entitlement: Entitlement | null;
  /** Why the entitlement is missing (not available, forbidden, server...); null while loading or when ready. */
  entitlementError: Exclude<RemoteResult<Entitlement>, { status: 'ready' }> | null;
  /** Refaz a consulta da entitlement (botão "Tentar novamente" nas falhas). */
  retry: () => void;
  logout: () => void;
}

type EntitlementFailure = NonNullable<PortalData['entitlementError']>;

/** O que fazer com o resultado da consulta: sair (sessão inválida), usar o dado ou mostrar a falha. */
export function entitlementOutcome(
  r: RemoteResult<Entitlement>,
): { type: 'logout' } | { type: 'ready'; entitlement: Entitlement } | { type: 'failed'; error: EntitlementFailure } {
  if (r.status === 'error' && r.kind === 'auth') return { type: 'logout' };
  if (r.status === 'ready') return { type: 'ready', entitlement: r.data };
  return { type: 'failed', error: r };
}

/** Estado aplicado ao tentar de novo: volta a carregar e limpa o erro anterior. */
export const RETRY_RESET = { status: 'loading', entitlementError: null } as const;

const PortalContext = createContext<PortalData | null>(null);

/** Session guard + single entitlement fetch for every /conta page. */
export function PortalDataProvider({ children }: { children: ReactNode }) {
  const navigate = useNavigate();
  const [token, setToken] = useState<string | null>(null);
  const [status, setStatus] = useState<PortalStatus>('loading');
  const [entitlement, setEntitlement] = useState<Entitlement | null>(null);
  const [entitlementError, setEntitlementError] = useState<PortalData['entitlementError']>(null);
  const [attempt, setAttempt] = useState(0);
  const retry = useCallback(() => {
    setStatus(RETRY_RESET.status);
    setEntitlementError(RETRY_RESET.entitlementError);
    setAttempt((n) => n + 1);
  }, []);

  useEffect(() => {
    if (parseAuthError(window.location.hash)) {
      window.history.replaceState(null, '', window.location.pathname);
      navigate('/entrar', { replace: true, state: { notice: 'link' } });
      return;
    }
    const fromLink = parseAuthHash(window.location.hash);
    if (fromLink) {
      saveSession(fromLink);
      window.history.replaceState(null, '', window.location.pathname);
    }
    const session = getSession();
    if (!session) {
      navigate('/entrar', { replace: true, state: { notice: 'session' } });
      return;
    }
    setToken(session.token);
    let live = true;
    void fetchEntitlement(session.token).then((r) => {
      if (!live) return;
      logRemoteError('entitlement', r);
      const o = entitlementOutcome(r);
      if (o.type === 'logout') {
        clearSession();
        navigate('/entrar', { replace: true, state: { notice: 'session' } });
      } else if (o.type === 'ready') {
        setEntitlement(o.entitlement);
        setStatus('ready');
      } else {
        setEntitlementError(o.error);
        setStatus('unavailable');
      }
    });
    return () => {
      live = false;
    };
  }, [navigate, attempt]);

  const value = useMemo<PortalData | null>(
    () =>
      token
        ? {
            token,
            status,
            entitlement,
            entitlementError,
            retry,
            logout: () => {
              clearSession();
              navigate('/', { replace: true });
            },
          }
        : null,
    [token, status, entitlement, entitlementError, retry, navigate],
  );

  return value ? <PortalContext.Provider value={value}>{children}</PortalContext.Provider> : null;
}

export function usePortalData(): PortalData {
  const ctx = useContext(PortalContext);
  if (!ctx) throw new Error('usePortalData must be used inside PortalDataProvider');
  return ctx;
}
