import { useState } from 'react';
import { Link } from 'react-router-dom';
import { Button } from '../../components/Button';
import { openPortal, planName } from '../../lib/account';
import { PageHeader } from '../components/PageHeader';
import { usePortalData } from '../usePortalData';

function formatDate(iso: string): string {
  return new Date(iso).toLocaleDateString('pt-BR');
}

export function Overview() {
  const { token, status, entitlement: ent, logout } = usePortalData();
  const [portalBusy, setPortalBusy] = useState(false);
  const [portalError, setPortalError] = useState(false);

  const manage = async () => {
    if (portalBusy) return;
    setPortalBusy(true);
    setPortalError(false);
    const url = await openPortal(token);
    if (url) window.location.assign(url);
    else {
      setPortalError(true);
      setPortalBusy(false);
    }
  };

  return (
    <>
      <PageHeader title="Visão geral" description="Sua assinatura e acesso." />
      <section className="kp-card" aria-label="Sua assinatura">
        <div className="text-muted" role="status">
          {status === 'loading' && <p>Carregando…</p>}
          {status === 'unavailable' && <p>Não foi possível consultar sua conta agora. Tente novamente em instantes.</p>}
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
            <p>Nenhum acesso ativo para este e-mail. Se você acabou de pagar, a confirmação pode levar alguns minutos.</p>
          )}
        </div>
        <div className="mt-6 flex flex-wrap gap-3">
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
          <Button variant="secondary" onClick={logout}>
            Sair
          </Button>
        </div>
        {portalError && (
          <p role="alert" className="mt-4 text-sm text-[color:var(--k-danger)]">
            Não foi possível abrir o gerenciamento agora. Tente novamente em instantes.
          </p>
        )}
      </section>
    </>
  );
}
