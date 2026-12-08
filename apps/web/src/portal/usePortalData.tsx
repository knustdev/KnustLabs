import { createContext, useContext, useEffect, useMemo, useState, type ReactNode } from 'react';
import { useNavigate } from 'react-router-dom';
import { fetchEntitlement, type Entitlement } from '../lib/account';
import { clearSession, getSession, parseAuthError, parseAuthHash, saveSession } from '../lib/auth';

export type PortalStatus = 'loading' | 'ready' | 'unavailable';

export interface PortalData {
  token: string;
  status: PortalStatus;
  entitlement: Entitlement | null;
  logout: () => void;
}

const PortalContext = createContext<PortalData | null>(null);

/** Session guard + single entitlement fetch for every /conta page. */
export function PortalDataProvider({ children }: { children: ReactNode }) {
  const navigate = useNavigate();
  const [token, setToken] = useState<string | null>(null);
  const [status, setStatus] = useState<PortalStatus>('loading');
  const [entitlement, setEntitlement] = useState<Entitlement | null>(null);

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
      if (r === 'unauthorized') {
        clearSession();
        navigate('/entrar', { replace: true, state: { notice: 'session' } });
      } else if (r) {
        setEntitlement(r);
        setStatus('ready');
      } else setStatus('unavailable');
    });
    return () => {
      live = false;
    };
  }, [navigate]);

  const value = useMemo<PortalData | null>(
    () =>
      token
        ? {
            token,
            status,
            entitlement,
            logout: () => {
              clearSession();
              navigate('/', { replace: true });
            },
          }
        : null,
    [token, status, entitlement, navigate],
  );

  return value ? <PortalContext.Provider value={value}>{children}</PortalContext.Provider> : null;
}

export function usePortalData(): PortalData {
  const ctx = useContext(PortalContext);
  if (!ctx) throw new Error('usePortalData must be used inside PortalDataProvider');
  return ctx;
}
