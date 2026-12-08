import { useState } from 'react';
import { Link } from 'react-router-dom';
import { Button } from '../../components/Button';
import { fetchPayments, formatDate, openPortal, planName, type PaymentItem, type PaymentStatus } from '../../lib/account';
import { PageHeader } from '../components/PageHeader';
import { PortalState } from '../components/PortalState';
import { UnavailableCard } from '../components/UnavailableCard';
import { usePortalData } from '../usePortalData';
import { useRemote, type Remote } from '../useRemote';

const STATUS_LABEL: Record<PaymentStatus, string> = {
  unpaid: 'Não pago',
  paid: 'Pago',
  failed: 'Falhou',
  pending: 'Pendente',
  trialing: 'Em teste',
  active: 'Ativa',
  past_due: 'Em atraso',
  canceled: 'Cancelada',
  incomplete: 'Incompleta',
};

const Tag = ({ children }: { children: string }) => (
  <span className="ml-2 rounded-full border border-hairline px-2 py-0.5 text-xs text-muted">{children}</span>
);

export function PaymentHistory({ payments }: { payments: Remote<PaymentItem[]> }) {
  if (payments.state === 'loading') return <PortalState variant="loading" title="Carregando histórico de pagamentos" />;
  if (payments.state === 'unavailable')
    return (
      <UnavailableCard
        title="Histórico de pagamentos"
        description="Não foi possível carregar o histórico agora. Faturas e comprovantes de assinaturas ficam no portal de pagamento da Stripe."
      />
    );
  if (payments.data.length === 0)
    return (
      <PortalState variant="empty" title="Histórico de pagamentos">
        <p>Nenhum pagamento registrado ainda.</p>
      </PortalState>
    );
  return (
    <section className="kp-card" aria-labelledby="pay-history">
      <h2 id="pay-history" className="m-0 mb-3 text-base font-semibold">Histórico de pagamentos</h2>
      <div className="overflow-x-auto">
        <table className="w-full text-left text-sm">
          <caption className="sr-only">Pagamentos e assinaturas da sua conta</caption>
          <thead>
            <tr className="text-muted">
              <th scope="col" className="py-2 pr-4 font-medium">Plano</th>
              <th scope="col" className="py-2 pr-4 font-medium">Tipo</th>
              <th scope="col" className="py-2 pr-4 font-medium">Status</th>
              <th scope="col" className="py-2 font-medium">Data</th>
            </tr>
          </thead>
          <tbody>
            {payments.data.map((p, i) => (
              <tr key={`${p.date}-${i}`} className="border-t border-hairline">
                <td className="py-2 pr-4">{planName(p.planId)}</td>
                <td className="py-2 pr-4">{p.kind === 'subscription' ? 'Assinatura' : 'Compra única'}</td>
                <td className="py-2 pr-4">
                  {STATUS_LABEL[p.status] ?? p.status}
                  {p.refunded && <Tag>Reembolsado</Tag>}
                  {p.disputed && <Tag>Contestado</Tag>}
                </td>
                <td className="py-2">{formatDate(p.date) ?? '—'}</td>
              </tr>
            ))}
          </tbody>
        </table>
      </div>
    </section>
  );
}

export function Billing() {
  const { token, status, entitlement: ent } = usePortalData();
  const payments = useRemote(fetchPayments, token);
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState(false);

  const manage = async () => {
    if (busy) return;
    setBusy(true);
    setError(false);
    const url = await openPortal(token);
    if (url) window.location.assign(url);
    else {
      setError(true);
      setBusy(false);
    }
  };

  const header = <PageHeader title="Assinatura e cobrança" />;
  const history = <PaymentHistory payments={payments} />;

  if (!ent) {
    return (
      <>
        {header}
        {status === 'loading' ? (
          <PortalState variant="loading" title="Carregando sua assinatura" />
        ) : (
          <PortalState variant="unavailable" title="Não foi possível consultar sua conta agora">
            <p>Tente novamente em instantes.</p>
          </PortalState>
        )}
      </>
    );
  }

  if (!ent.active) {
    return (
      <>
        {header}
        <PortalState
          variant="empty"
          title="Nenhuma assinatura ativa"
          action={
            <Link to={{ pathname: '/', hash: 'planos' }} className="text-sm text-accent-text underline underline-offset-4">
              Ver planos
            </Link>
          }
        >
          <p>Se você acabou de pagar, a confirmação pode levar alguns minutos.</p>
        </PortalState>
        {history}
      </>
    );
  }

  const nextDate = ent.currentPeriodEnd ? formatDate(ent.currentPeriodEnd) : null;
  const isSubscription = ent.kind === 'subscription';

  return (
    <>
      {header}
      <section className="kp-card" aria-label="Sua assinatura">
        <dl className="grid gap-3 text-sm sm:grid-cols-[max-content_1fr] sm:gap-x-6">
          <dt className="text-muted">Plano</dt>
          <dd className="text-fg">{planName(ent.planId)}</dd>
          <dt className="text-muted">Modalidade</dt>
          <dd className="text-fg">
            {ent.kind === 'lifetime' ? 'Vitalício' : ent.kind === 'subscription' ? 'Assinatura recorrente' : 'Não informada'}
          </dd>
          <dt className="text-muted">Status</dt>
          <dd className="text-fg">Ativo</dd>
          {ent.kind === 'lifetime' && (
            <>
              <dt className="text-muted">Cobrança</dt>
              <dd className="text-fg">Pagamento único, sem renovação</dd>
            </>
          )}
          {isSubscription && nextDate && (
            <>
              <dt className="text-muted">{ent.cancelAtPeriodEnd ? 'Acesso até' : 'Próxima cobrança'}</dt>
              <dd className="text-fg">
                {nextDate}
                {ent.cancelAtPeriodEnd && ' (cancelamento agendado)'}
              </dd>
            </>
          )}
        </dl>
        {isSubscription && (
          <div className="mt-6 flex flex-wrap gap-3">
            <Button loading={busy} onClick={() => void manage()}>
              Gerenciar assinatura
            </Button>
          </div>
        )}
        {error && (
          <p role="alert" className="mt-4 text-sm text-[color:var(--k-danger)]">
            Não foi possível abrir o gerenciamento agora. Tente novamente em instantes.
          </p>
        )}
      </section>
      {history}
    </>
  );
}
