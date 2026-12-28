import type { ReactNode } from 'react';
import { Link } from 'react-router-dom';
import { Badge } from '../../components/Badge';
import { Button } from '../../components/Button';
import { DataList } from '../../components/DataList';
import { Table, type TableColumn } from '../../components/Table';
import { fetchPayments, formatDate, planName, type PaymentItem, type PaymentStatus } from '../../lib/account';
import { Callout } from '../components/Callout';
import { PageHeader } from '../components/PageHeader';
import { PortalState } from '../components/PortalState';
import '../components/surfaces.css';
import { useBillingPortal } from '../useBillingPortal';
import { usePortalData } from '../usePortalData';
import { useAnchor } from '../useAnchor';
import { RemoteFallback } from '../components/RemoteFallback';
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

type Surface = 'main' | 'secondary' | 'status' | 'instruction';

/** Each financial section sits on its own surface so the page reads in parts. */
function Section({
  id,
  title,
  description,
  surface,
  className,
  children,
}: {
  id: string;
  title: string;
  description?: string;
  surface: Surface;
  className?: string;
  children: ReactNode;
}) {
  useAnchor(id);
  return (
    <section aria-labelledby={id} className={['kp-surface', `kp-surface--${surface}`, 'kp-billing-section', className].filter(Boolean).join(' ')}>
      <h2 id={id} className="kp-billing-h2">
        {title}
      </h2>
      {description && <p className="kp-billing-desc">{description}</p>}
      {children}
    </section>
  );
}

const HISTORY_COLUMNS: readonly TableColumn<PaymentItem>[] = [
  { key: 'plan', header: 'Plano', render: (p) => planName(p.planId) },
  { key: 'kind', header: 'Tipo', render: (p) => (p.kind === 'subscription' ? 'Assinatura' : 'Compra única') },
  {
    key: 'status',
    header: 'Status',
    render: (p) => (
      <>
        {Object.hasOwn(STATUS_LABEL, p.status) ? STATUS_LABEL[p.status] : 'Desconhecido'}
        {p.refunded && <Badge tone="warning">Reembolsado</Badge>}
        {p.disputed && <Badge tone="danger">Contestado</Badge>}
      </>
    ),
  },
  { key: 'date', header: 'Data', render: (p) => formatDate(p.date) ?? '—' },
];

/** Keeps #pay-history reachable while there is no table to show. */
function HistoryAnchor({ children }: { children: ReactNode }) {
  useAnchor('pay-history');
  return (
    <div id="pay-history" className="kp-anchor">
      {children}
    </div>
  );
}

export function PaymentHistory({ payments }: { payments: Remote<PaymentItem[]> & { retry?: () => void } }) {
  if (payments.status === 'loading') return (
      <HistoryAnchor>
        <PortalState variant="loading" title="Carregando histórico de pagamentos" />
      </HistoryAnchor>
    );
  if (payments.status !== 'ready') return (
      <HistoryAnchor>
        <RemoteFallback remote={payments} title="Histórico de pagamentos" hint="Faturas e comprovantes de assinaturas ficam no portal de pagamento da Stripe." onRetry={payments.retry} />
      </HistoryAnchor>
    );
  if (payments.data.length === 0)
    return (
      <HistoryAnchor>
        <PortalState variant="empty" title="Histórico de pagamentos">
          <p>Nenhum pagamento registrado ainda.</p>
        </PortalState>
      </HistoryAnchor>
    );
  return (
    <Section id="pay-history" title="Histórico de pagamentos" surface="secondary" className="kp-billing-history">
      <Table
        caption="Pagamentos e assinaturas da sua conta"
        columns={HISTORY_COLUMNS}
        rows={payments.data}
        getRowKey={(p) => `${p.kind}-${p.planId}-${p.date}`}
      />
    </Section>
  );
}

export function Billing() {
  const { token, status, entitlement: ent } = usePortalData();
  const payments = useRemote(fetchPayments, token);
  const { busy, error, manage } = useBillingPortal(token);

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
            <Link to={{ pathname: '/setup', hash: 'planos' }} className="kp-billing-link">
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

  const isSubscription = ent.kind === 'subscription';
  const isLifetime = ent.kind === 'lifetime';
  const nextDate = ent.currentPeriodEnd ? formatDate(ent.currentPeriodEnd) : null;
  const modality = isLifetime ? 'Vitalício' : isSubscription ? 'Assinatura recorrente' : 'Não informada';

  return (
    <>
      {header}
      <Section id="billing-plan" title="Plano atual" surface="main">
        <DataList
          items={[
            { label: 'Plano', value: planName(ent.planId), highlight: true },
            { label: 'Situação', value: <Badge tone="success">Ativo</Badge> },
          ]}
        />
      </Section>
      <Section id="billing-modality" title="Modalidade de cobrança" surface="secondary">
        <DataList
          items={[
            { label: 'Modalidade', value: modality },
            { label: 'Valor', value: 'Não informado' },
          ]}
        />
        {isLifetime && <p className="kp-billing-desc">Pagamento único, sem renovação.</p>}
      </Section>
      {isSubscription && (
        <Section id="billing-next" title={ent.cancelAtPeriodEnd ? 'Acesso até' : 'Próxima cobrança'} surface="status">
          <p className="kp-billing-value">
            {nextDate ?? 'Não informada'}
            {ent.cancelAtPeriodEnd && ' (cancelamento agendado)'}
          </p>
        </Section>
      )}
      {isSubscription && (
        <Section id="billing-data" title="Dados da assinatura" surface="main">
          <DataList
            items={[{ label: 'Renovação', value: ent.cancelAtPeriodEnd ? 'Não renova após o período atual' : 'Automática' }]}
          />
        </Section>
      )}
      <Section
        id="billing-manage"
        title="Gerenciamento"
        surface="instruction"
        description={
          isSubscription
            ? 'Troque o cartão, veja faturas ou cancele no portal de pagamento da Stripe.'
            : 'Licença vitalícia: não há assinatura nem portal de cobrança para gerenciar.'
        }
      >
        {isSubscription && (
          <div className="kp-billing-actions">
            <Button loading={busy} onClick={() => void manage()}>
              Gerenciar cobrança
            </Button>
          </div>
        )}
        {error && (
          <Callout tone="alert">Não foi possível abrir o gerenciamento de cobrança agora. Tente novamente em instantes.</Callout>
        )}
      </Section>
      {history}
    </>
  );
}
