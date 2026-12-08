import { useEffect, useState } from 'react';
import { Link, useNavigate } from 'react-router-dom';
import { Button } from '../components/Button';
import { fetchEntitlement, openPortal, planName, type Entitlement } from '../lib/account';
import { clearSession, getSession, parseAuthError, parseAuthHash, saveSession } from '../lib/auth';
import './checkout.css';

type View = { state: 'loading' } | { state: 'ready'; ent: Entitlement } | { state: 'error' };

function formatDate(iso: string): string {
  return new Date(iso).toLocaleDateString('pt-BR');
}

export function Account() {
  const navigate = useNavigate();
  const [view, setView] = useState<View>({ state: 'loading' });
  const [portalBusy, setPortalBusy] = useState(false);
  const [portalError, setPortalError] = useState(false);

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
    let live = true;
    void fetchEntitlement(session.token).then((r) => {
      if (!live) return;
      if (r === 'unauthorized') {
        clearSession();
        navigate('/entrar', { replace: true, state: { notice: 'session' } });
      } else setView(r ? { state: 'ready', ent: r } : { state: 'error' });
    });
    return () => {
      live = false;
    };
  }, [navigate]);

  const manage = async () => {
    const session = getSession();
    if (!session || portalBusy) return;
    setPortalBusy(true);
    setPortalError(false);
    const url = await openPortal(session.token);
    if (url) window.location.assign(url);
    else {
      setPortalError(true);
      setPortalBusy(false);
    }
  };

  const ent = view.state === 'ready' ? view.ent : null;
  return (
    <div className="kc-result">
      <section className="kc-result-card" aria-labelledby="account-title">
        <p className="text-sm tracking-[0.18em] text-muted uppercase">Minha conta</p>
        <h1 id="account-title" className="mt-3 font-serif text-4xl font-semibold tracking-tight">
          Sua assinatura
        </h1>
        <div className="mt-6 text-muted" role="status">
          {view.state === 'loading' && <p>Carregando…</p>}
          {view.state === 'error' && <p>Não foi possível consultar sua conta agora. Tente novamente em instantes.</p>}
          {ent && ent.active && (
            <p>
              Acesso ativo: plano <strong className="text-fg">{planName(ent.planId)}</strong>
              {ent.kind === 'lifetime' && ' (pagamento único, sem renovação).'}
              {ent.kind === 'subscription' && ent.currentPeriodEnd && (
                <>
                  {ent.cancelAtPeriodEnd ? ', encerra em ' : ', renova em '}
                  {formatDate(ent.currentPeriodEnd)}.
                </>
              )}
            </p>
          )}
          {ent && !ent.active && (
            <p>
              Nenhum acesso ativo para este e-mail. Se você acabou de pagar, a confirmação pode levar alguns minutos.
            </p>
          )}
        </div>
        <div className="mt-8 flex flex-wrap gap-3">
          {ent?.kind === 'subscription' && (
            <Button loading={portalBusy} onClick={() => void manage()}>
              Gerenciar assinatura
            </Button>
          )}
          {ent && !ent.active && (
            <Link to="/checkout?plano=anual" className="text-sm text-accent-text underline underline-offset-4">
              Ver planos
            </Link>
          )}
          <Button
            variant="secondary"
            onClick={() => {
              clearSession();
              navigate('/', { replace: true });
            }}
          >
            Sair
          </Button>
        </div>
        {portalError && (
          <p role="alert" className="mt-4 text-sm text-[color:var(--k-danger)]">
            Não foi possível abrir o gerenciamento agora. Tente novamente em instantes.
          </p>
        )}
      </section>
    </div>
  );
}
