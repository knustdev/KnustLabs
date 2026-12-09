import type { ReactNode } from 'react';
import { Link } from 'react-router-dom';
import { Button } from '../../components/Button';
import { fetchDownloads, fetchLicense, fetchPayments, formatDate, planName, type DownloadCopy, type Entitlement, type LicenseInfo, type PaymentItem } from '../../lib/account';
import { AssistantDock } from '../assistant/AssistantDock';
import { Callout } from '../components/Callout';
import { PageHeader } from '../components/PageHeader';
import { PortalState } from '../components/PortalState';
import { PORTAL_NAV } from '../nav';
import { useBillingPortal } from '../useBillingPortal';
import { usePortalData, type PortalStatus } from '../usePortalData';
import { useRemote, type Remote } from '../useRemote';
import './Overview.css';

/** Teto da lista de cópias: acima dele o contador mostra "50+". */
const DOWNLOAD_CAP = 50;

const LINK_GROUPS: { title: string; links: string[] }[] = [
  { title: 'Baixar e instalar', links: ['/conta/downloads', '/conta/instalacao'] },
  { title: 'Aprender', links: ['/conta/tutoriais', '/conta/assistente'] },
  { title: 'Conta e ajuda', links: ['/conta/licenca', '/conta/suporte'] },
];

const LICENSE_KIND: Record<'lifetime' | 'subscription', string> = { lifetime: 'Vitalícia', subscription: 'Assinatura recorrente' };

const navItem = (to: string) => PORTAL_NAV.find((n) => n.to === to);

interface Activity {
  key: string;
  label: string;
  date: string;
}

/** Eventos reais: pagamentos e cópias geradas, mais recentes primeiro. */
function buildActivity(payments: Remote<PaymentItem[]>, copies: Remote<DownloadCopy[]>): Activity[] {
  const paid: Activity[] =
    payments.state === 'ready'
      ? payments.data.map((p, i) => ({
          key: `pay-${i}`,
          label: `${p.kind === 'subscription' ? 'Assinatura' : 'Compra única'} · ${planName(p.planId)}`,
          date: p.date,
        }))
      : [];
  const made: Activity[] =
    copies.state === 'ready'
      ? copies.data.map((c) => ({ key: `copy-${c.id}`, label: `Cópia gerada · ${planName(c.planId)}`, date: c.createdAt }))
      : [];
  return [...paid, ...made].sort((a, b) => (Date.parse(b.date) || 0) - (Date.parse(a.date) || 0)).slice(0, 8);
}

function paymentStatusLabel(p: PaymentItem): string {
  if (p.refunded) return 'Reembolsado';
  if (p.disputed) return 'Em disputa';
  if (p.status === 'paid' || p.status === 'active' || p.status === 'trialing') return 'Em dia';
  if (p.status === 'failed') return 'Falhou';
  return 'Pendente';
}

function Icon({ paths }: { paths: string[] }) {
  return (
    <svg className="kp-ov-icon" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.75" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true" focusable="false">
      {paths.map((d) => (
        <path key={d} d={d} />
      ))}
    </svg>
  );
}

function Chip({ tone, children }: { tone: 'on' | 'off'; children: ReactNode }) {
  return <span className={`kp-ov-chip kp-ov-chip--${tone}`}>{children}</span>;
}

/** Card de resumo: título, ícone, estado (carregando/indisponível/dado), indicador e ação relacionada. */
function SummaryCard({
  title,
  iconPath,
  state,
  children,
  action,
}: {
  title: string;
  iconPath: string[];
  state: Remote<unknown>['state'];
  children?: ReactNode;
  action: ReactNode;
}) {
  return (
    <section className="kp-surface kp-surface--main kp-ov-card" aria-label={title}>
      <header className="kp-ov-card-head">
        <Icon paths={iconPath} />
        <h2 className="kp-ov-card-title">{title}</h2>
      </header>
      {state === 'loading' && <p className="kp-ov-card-text">Carregando…</p>}
      {state === 'unavailable' && <p className="kp-ov-card-text">Indisponível no momento.</p>}
      {state === 'ready' && children}
      <div className="kp-ov-card-action">{action}</div>
    </section>
  );
}

export interface OverviewViewProps {
  status: PortalStatus;
  entitlement: Entitlement | null;
  license: Remote<LicenseInfo>;
  downloads: Remote<DownloadCopy[]>;
  payments: Remote<PaymentItem[]>;
  portalBusy?: boolean;
  portalError?: boolean;
  onManage: () => void;
  onLogout: () => void;
}

export function OverviewView({
  status,
  entitlement: ent,
  license,
  downloads,
  payments,
  portalBusy = false,
  portalError = false,
  onManage,
  onLogout,
}: OverviewViewProps) {
  const lic = license.state === 'ready' ? license.data : null;
  const subEnd = ent?.kind === 'subscription' && ent.currentPeriodEnd ? formatDate(ent.currentPeriodEnd) : null;
  const entState: Remote<unknown>['state'] = ent ? 'ready' : status === 'loading' ? 'loading' : 'unavailable';
  const copiesCount = downloads.state === 'ready' ? downloads.data.length : 0;
  const lastPayment = payments.state === 'ready' ? (payments.data[0] ?? null) : null;
  const activity = buildActivity(payments, downloads);
  const remotes = [payments, downloads];
  const activityLoading = remotes.some((r) => r.state === 'loading');
  const activityUnavailable = remotes.some((r) => r.state === 'unavailable');

  return (
    <>
      <PageHeader title={lic?.licensee ? `Olá, ${lic.licensee}` : 'Olá'} description="Resumo do seu acesso e da sua conta." />

      <section className="kp-surface kp-surface--main kp-ov-welcome" aria-label="Sua assinatura">
        <div className="kp-ov-welcome-text" role="status">
          {status === 'loading' && <p>Carregando…</p>}
          {status === 'unavailable' && <p>Não foi possível consultar sua conta agora. Tente novamente em instantes.</p>}
          {ent && ent.active && (
            <p>
              Acesso ativo: plano <strong>{planName(ent.planId)}</strong>
              {ent.kind === 'lifetime' && ' (pagamento único, sem cobrança recorrente).'}
              {subEnd && (ent.cancelAtPeriodEnd ? `, encerra em ${subEnd}.` : `, renova em ${subEnd}.`)}
            </p>
          )}
          {ent && !ent.active && <p>Nenhum acesso ativo para este e-mail. Se você acabou de pagar, a confirmação pode levar alguns minutos.</p>}
        </div>
        <div className="kp-ov-actions">
          {ent && !ent.active && (
            <Link to="/checkout?plano=anual" className="kp-ov-text-link">
              Ver planos
            </Link>
          )}
          <Button variant="secondary" onClick={onLogout}>
            Sair
          </Button>
        </div>
        {portalError && (
          <p role="alert" className="kp-ov-error">
            Não foi possível abrir o gerenciamento agora. Tente novamente em instantes.
          </p>
        )}
      </section>

      <div className="kp-ov-grid">
        <SummaryCard
          title="Produto"
          iconPath={navItem('/conta/produto')?.icon ?? []}
          state={entState}
          action={<Link to="/conta/produto" className="kp-ov-text-link">Ver produto</Link>}
        >
          {ent && <p className="kp-ov-card-value">{ent.active ? planName(ent.planId) : 'Nenhum produto ativo'}</p>}
          {ent && <Chip tone={ent.active ? 'on' : 'off'}>{ent.active ? 'Ativo' : 'Inativo'}</Chip>}
        </SummaryCard>

        <SummaryCard
          title="Licença"
          iconPath={navItem('/conta/licenca')?.icon ?? []}
          state={license.state}
          action={<Link to="/conta/licenca" className="kp-ov-text-link">Ver licença</Link>}
        >
          {lic && (
            <>
              <p className="kp-ov-card-value">{lic.active ? 'Ativa' : 'Inativa'}</p>
              <Chip tone={lic.active ? 'on' : 'off'}>{lic.kind ? LICENSE_KIND[lic.kind] : 'Tipo não informado'}</Chip>
            </>
          )}
        </SummaryCard>

        <SummaryCard
          title="Cópias 24 h"
          iconPath={navItem('/conta/downloads')?.icon ?? []}
          state={license.state}
          action={<Link to="/conta/licenca" className="kp-ov-text-link">Ver limite</Link>}
        >
          {lic && (
            <>
              <p className="kp-ov-card-value">
                {lic.downloadsLast24h} de {lic.downloadsPerDay}
              </p>
              <progress className="kp-ov-meter" max={lic.downloadsPerDay} value={lic.downloadsLast24h} aria-label="Cópias usadas nas últimas 24 h" />
              <p className="kp-ov-card-text">
                {lic.latestCopy ? `Última cópia: ${formatDate(lic.latestCopy.createdAt) ?? '—'}` : 'Nenhuma cópia gerada ainda'}
              </p>
            </>
          )}
        </SummaryCard>

        <SummaryCard
          title="Modalidade"
          iconPath={navItem('/conta/assinatura')?.icon ?? []}
          state={entState}
          action={
            ent?.kind === 'subscription' ? (
              <Button variant="secondary" loading={portalBusy} onClick={onManage}>
                Gerenciar assinatura
              </Button>
            ) : (
              <Link to="/conta/assinatura" className="kp-ov-text-link">Ver assinatura</Link>
            )
          }
        >
          {ent && !ent.active && (
            <>
              <p className="kp-ov-card-value">Sem acesso ativo</p>
              <p className="kp-ov-card-text">Nenhuma modalidade vigente.</p>
            </>
          )}
          {ent?.active && ent.kind === 'lifetime' && (
            <>
              <p className="kp-ov-card-value">Vitalícia</p>
              <p className="kp-ov-card-text">Pagamento único, sem cobrança recorrente.</p>
            </>
          )}
          {ent?.active && ent.kind === 'subscription' && (
            <>
              <p className="kp-ov-card-value">{ent.cancelAtPeriodEnd ? 'Cancelamento agendado' : 'Recorrente'}</p>
              <p className="kp-ov-card-text">{subEnd ? `${ent.cancelAtPeriodEnd ? 'Encerra em' : 'Renova em'} ${subEnd}` : 'Data não informada'}</p>
            </>
          )}
        </SummaryCard>

        <SummaryCard
          title="Downloads"
          iconPath={navItem('/conta/downloads')?.icon ?? []}
          state={downloads.state}
          action={<Link to="/conta/downloads" className="kp-ov-text-link">Ver downloads</Link>}
        >
          <p className="kp-ov-card-value">{copiesCount >= DOWNLOAD_CAP ? `${DOWNLOAD_CAP}+` : copiesCount}</p>
          <Chip tone={copiesCount > 0 ? 'on' : 'off'}>{copiesCount > 0 ? 'Com cópias' : 'Sem cópias'}</Chip>
        </SummaryCard>

        <SummaryCard
          title="Último pagamento"
          iconPath={navItem('/conta/assinatura')?.icon ?? []}
          state={payments.state}
          action={<Link to="/conta/assinatura" className="kp-ov-text-link">Ver cobrança</Link>}
        >
          <p className="kp-ov-card-value">{lastPayment ? (formatDate(lastPayment.date) ?? '—') : 'Nenhum pagamento'}</p>
          {lastPayment && <Chip tone={paymentStatusLabel(lastPayment) === 'Em dia' ? 'on' : 'off'}>{paymentStatusLabel(lastPayment)}</Chip>}
          {lastPayment && (
            <p className="kp-ov-card-text">{`${lastPayment.kind === 'subscription' ? 'Assinatura' : 'Compra única'} · ${planName(lastPayment.planId)}`}</p>
          )}
        </SummaryCard>
      </div>

      <section className="kp-ov-section" aria-labelledby="ov-quick">
        <h2 id="ov-quick" className="kp-ov-h">Acesso rápido</h2>
        {LINK_GROUPS.map((group) => (
          <div key={group.title} className="kp-ov-group">
            <h3 className="kp-ov-group-title">{group.title}</h3>
            <ul className="kp-ov-links">
              {group.links.map((to) => (
                <li key={to}>
                  <Link to={to} className="kp-ov-link">
                    <Icon paths={navItem(to)?.icon ?? []} />
                    {navItem(to)?.label ?? to}
                  </Link>
                </li>
              ))}
            </ul>
          </div>
        ))}
      </section>

      <section className="kp-ov-section" aria-labelledby="ov-activity">
        <h2 id="ov-activity" className="kp-ov-h">Atividade recente</h2>
        {activity.length > 0 ? (
          <ol className="kp-ov-events kp-surface kp-surface--secondary">
            {activity.map((a) => (
              <li key={a.key} className="kp-ov-event">
                <span>{a.label}</span>
                <time dateTime={a.date}>{formatDate(a.date) ?? '—'}</time>
              </li>
            ))}
          </ol>
        ) : activityLoading ? (
          <PortalState variant="loading" title="Carregando atividade" />
        ) : activityUnavailable ? (
          <PortalState variant="unavailable" title="Atividade indisponível">
            <p>Não foi possível carregar sua atividade agora. Tente novamente em instantes.</p>
          </PortalState>
        ) : (
          <PortalState variant="empty" title="Nenhuma atividade ainda" />
        )}
      </section>

      <section className="kp-ov-section" aria-labelledby="ov-news">
        <h2 id="ov-news" className="kp-ov-h">Comunicados</h2>
        <Callout tone="notice" title="Nenhum comunicado publicado" />
      </section>
    </>
  );
}

export function Overview() {
  const { token, status, entitlement, logout } = usePortalData();
  const license = useRemote(fetchLicense, token);
  const downloads = useRemote(fetchDownloads, token);
  const payments = useRemote(fetchPayments, token);
  const billing = useBillingPortal(token);

  return (
    <>
      <OverviewView
        status={status}
        entitlement={entitlement}
        license={license}
        downloads={downloads}
        payments={payments}
        portalBusy={billing.busy}
        portalError={billing.error}
        onManage={() => void billing.manage()}
        onLogout={logout}
      />
      <AssistantDock />
    </>
  );
}
