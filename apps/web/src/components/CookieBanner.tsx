import { useEffect, useRef, useState } from 'react';
import { OPEN_PREFERENCES_EVENT, readConsent, saveConsent, type Consent } from '../lib/consent';
import { AppLink } from './AppLink';
import { Button } from './Button';
import './cookie-banner.css';

export function CookiePreferencesButton() {
  return (
    <button type="button" className="motion-toggle" onClick={() => window.dispatchEvent(new Event(OPEN_PREFERENCES_EVENT))}>
      Preferências de cookies
    </button>
  );
}

/** Non-modal: the page stays usable while there is no choice. */
export function CookieBanner() {
  const [choice, setChoice] = useState(() => readConsent());
  const [reopened, setReopened] = useState(false);
  const ref = useRef<HTMLElement>(null);
  const opener = useRef<HTMLElement | null>(null);
  const open = reopened || choice === null;

  useEffect(() => {
    const reopen = () => {
      opener.current = document.activeElement as HTMLElement | null;
      setReopened(true);
      ref.current?.focus();
    };
    window.addEventListener(OPEN_PREFERENCES_EVENT, reopen);
    return () => window.removeEventListener(OPEN_PREFERENCES_EVENT, reopen);
  }, []);

  useEffect(() => {
    if (reopened) ref.current?.focus();
  }, [reopened]);

  // Publishes the height, so the page can scroll everything above the fixed banner.
  useEffect(() => {
    const banner = ref.current;
    if (!open || !banner) return;
    const root = document.documentElement;
    const observer = new ResizeObserver(() => root.style.setProperty('--cookie-h', `${banner.offsetHeight}px`));
    observer.observe(banner);
    return () => {
      observer.disconnect();
      root.style.removeProperty('--cookie-h');
    };
  }, [open]);

  if (!open) return null;

  const choose = (value: Consent) => {
    saveConsent(value);
    setChoice(value);
    setReopened(false);
    opener.current?.focus({ preventScroll: true });
    opener.current = null;
  };

  return (
    <section ref={ref} className="cookie-banner" aria-labelledby="cookie-title" tabIndex={-1}>
      <div className="cookie-inner">
        <div className="cookie-text">
          <h2 id="cookie-title" className="cookie-title">Cookies neste site</h2>
          <p>
            Hoje usamos só o armazenamento do navegador essencial (login) e de preferências. Não há análise de
            visitas nem rastreamento. Sua escolha vale para itens opcionais que venham a existir.{' '}
            <AppLink to="/privacidade" className="cookie-link">Política de privacidade</AppLink>
          </p>
        </div>
        <div className="cookie-actions">
          <Button onClick={() => choose('accepted')}>Aceitar</Button>
          <Button onClick={() => choose('rejected')}>Recusar</Button>
        </div>
      </div>
    </section>
  );
}
