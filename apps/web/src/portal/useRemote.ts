import { useEffect, useState } from 'react';
import { useNavigate } from 'react-router-dom';
import { clearSession } from '../lib/auth';

export type Remote<T> = { state: 'loading' } | { state: 'unavailable' } | { state: 'ready'; data: T };

/** Loads one read-only /me resource. null = unavailable (404/503/network); 'unauthorized' ends the session. */
export function useRemote<T>(load: (token: string) => Promise<T | 'unauthorized' | null>, token: string): Remote<T> {
  const navigate = useNavigate();
  const [remote, setRemote] = useState<Remote<T>>({ state: 'loading' });
  useEffect(() => {
    let live = true;
    void load(token).then((r) => {
      if (!live) return;
      if (r === 'unauthorized') {
        clearSession();
        navigate('/entrar', { replace: true, state: { notice: 'session' } });
      } else setRemote(r === null ? { state: 'unavailable' } : { state: 'ready', data: r });
    });
    return () => {
      live = false;
    };
  }, [token, navigate]);
  return remote;
}
