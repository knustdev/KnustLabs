import { useState } from 'react';
import { Link } from 'react-router-dom';
import { Button } from '../../components/Button';
import { fetchPayments, formatDate, openPortal, planName, type PaymentItem, type PaymentStatus } from '../../lib/account';
import { PageHeader } from '../components/PageHeader';
import { PortalState } from '../components/PortalState';
import { UnavailableCard } from '../components/UnavailableCard';
import { usePortalData } from '../usePortalData';
import { useRemote, type Remote } from '../useRemote';
import './Billing.css';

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

const Tag = ({ children }: { children: string }) => <span className="kp-billing-tag">{children}</span>;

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
      <h2 id="pay-history" className="kp-billing-h2">
        Histórico de pagamentos
      </h2>
      <div className="kp-billing-scroll">
        <table className="kp-billing-table">
          <caption className="sr-only">Pagamentos e assinaturas da sua conta</caption>
          <thead>
            <tr>
              <th scope="col">Plano</th>
              <th scope="col">Tipo</th>
              <th scope="col">Status</th>
              <th scope="col">Data</th>
            </tr>
          </thead>
          <tbody>
            {payments.data.map((p, i) => (
              <tr key={`${p.date}-${i}`}>
                <td>{planName(p.planId)}</td>
                <td>{p.kind === 'subscription' ? 'Assinatura' : 'Compra única'}</td>
                <td>
                  {STATUS_LABEL[p.status] ?? p.status}
                  {p.refunded && <Tag>Reembolsado</Tag>}
                  {p.disputed && <Tag>Contestado</Tag>}
                </td>
                <td>{formatDate(p.date) ?? '—'}</td>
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
            <Link to={{ pathname: '/', hash: 'planos' }} className="kp-billing-link">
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
        <dl className="kp-billing-dl">
          <dt>Plano</dt>
          <dd>{planName(ent.planId)}</dd>
          <dt>Modalidade</dt>
          <dd>{ent.kind === 'lifetime' ? 'Vitalício' : ent.kind === 'subscription' ? 'Assinatura recorrente' : 'Não informada'}</dd>
          <dt>Situação</dt>
          <dd>Ativo</dd>
          {ent.kind === 'lifetime' && (
            <>
              <dt>Cobrança</dt>
              <dd>Pagamento único, sem renovação</dd>
            </>
          )}
          {isSubscription && nextDate && (
            <>
              <dt>{ent.cancelAtPeriodEnd ? 'Acesso até' : 'Próxima cobrança'}</dt>
              <dd>
                {nextDate}
                {ent.cancelAtPeriodEnd && ' (cancelamento agendado)'}
              </dd>
            </>
          )}
        </dl>
        {isSubscription && (
          <div className="kp-billing-actions">
            <Button loading={busy} onClick={() => void manage()}>
              Gerenciar cobrança
            </Button>
          </div>
        )}
        {error && (
          <p role="alert" className="kp-billing-error">
            Não foi possível abrir o gerenciamento de cobrança agora. Tente novamente em instantes.
          </p>
        )}
      </section>
      {history}
    </>
  );
}
