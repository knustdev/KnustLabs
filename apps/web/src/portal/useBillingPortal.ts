import { useState } from 'react';
import { openPortal } from '../lib/account';

/** Opens the billing portal; `error` is set when no URL came back. Same behavior as the former inline copies. */
export function useBillingPortal(token: string | null | undefined) {
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState(false);

  const manage = async () => {
    if (busy) return;
    setBusy(true);
    setError(false);
    const url = await openPortal(token as string);
    if (url) window.location.assign(url);
    else {
      setError(true);
      setBusy(false);
    }
  };

  return { busy, error, manage };
}
