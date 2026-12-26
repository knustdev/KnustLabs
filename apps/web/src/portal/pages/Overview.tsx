import { useState, type ReactNode } from 'react';
import { Link } from 'react-router-dom';
import { Button } from '../../components/Button';
import { ShaderBackdrop } from '../../components/ShaderBackdrop';
import { fetchDownloads, fetchLicense, fetchPayments, formatDate, planName, type DownloadCopy, type Entitlement, type LicenseInfo, type PaymentItem } from '../../lib/account';
import { AssistantDock } from '../assistant/AssistantDock';
import { EmptyState } from '../../components/EmptyState';
import { ErrorState } from '../../components/ErrorState';
import { PageHeader } from '../components/PageHeader';
import { PortalState } from '../components/PortalState';
import { canRetry, remoteMessage } from '../components/RemoteFallback';
import { PORTAL_NAV } from '../nav';
import { useBillingPortal } from '../useBillingPortal';
import { usePortalData, type PortalData, type PortalStatus } from '../usePortalData';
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
  type: 'pay' | 'copy';
  label: string;
  date: string;
}

type ActivityFilter = 'all' | Activity['type'];
const ACTIVITY_FILTERS: { id: ActivityFilter; label: string }[] = [
  { id: 'all', label: 'Tudo' },
  { id: 'pay', label: 'Pagamentos' },
  { id: 'copy', label: 'Cópias' },
];

/** Eventos reais: pagamentos e cópias geradas, mais recentes primeiro. */
function buildActivity(payments: Remote<PaymentItem[]>, copies: Remote<DownloadCopy[]>): Activity[] {
  const paid: Activity[] =
    payments.status === 'ready'
      ? payments.data.map((p, i) => ({
          key: `pay-${i}`,
          type: 'pay' as const,
          label: `${p.kind === 'subscription' ? 'Assinatura' : 'Compra única'} · ${planName(p.planId)}`,
          date: p.date,
        }))
      : [];
  const made: Activity[] =
    copies.status === 'ready'
      ? copies.data.map((c) => ({ key: `copy-${c.id}`, type: 'copy' as const, label: `Cópia gerada · ${planName(c.planId)}`, date: c.createdAt }))
      : [];
  return [...paid, ...made].sort((a, b) => (Date.parse(b.date) || 0) - (Date.parse(a.date) || 0));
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

type Retryable<R> = R & { retry?: () => void };
type Failed = Retryable<Exclude<Remote<unknown>, { status: 'loading' | 'ready' }>>;

/** Estado de um card ou gráfico cuja fonte não carregou: falha com "Tentar novamente", ou "Em breve" neutro sem backend. */
function RemoteLine({ label, failure, remote }: { label: string; failure: string; remote: Failed }) {
  if (remote.status === 'error')
    return <ErrorState title={failure} message={remoteMessage(remote)} onRetry={remote.retry && canRetry(remote) ? remote.retry : undefined} />;
  return <EmptyState title={label} description={remoteMessage(remote)} />;
}

/** Card de resumo: título, ícone, estado (carregando/indisponível/dado), indicador e ação relacionada. */
function SummaryCard({
  title,
  failure,
  iconPath,
  remote,
  children,
  action,
}: {
  title: string;
  /** Frase completa mostrada quando a consulta falha (ex.: "Não foi possível carregar a licença"). */
  failure: string;
  iconPath: string[];
  remote: Retryable<Remote<unknown>>;
  children?: ReactNode;
  action: ReactNode;
}) {
  return (
    <section className="kp-surface kp-surface--main kp-ov-card" aria-label={title}>
      <header className="kp-ov-card-head">
        <Icon paths={iconPath} />
        <h2 className="kp-ov-card-title">{title}</h2>
      </header>
      {remote.status === 'loading' && <p className="kp-ov-card-text">Carregando…</p>}
      {remote.status !== 'loading' && remote.status !== 'ready' && <RemoteLine label={title} failure={failure} remote={remote} />}
      {remote.status === 'ready' && children}
      <div className="kp-ov-card-action">{action}</div>
    </section>
  );
}

const PERIODS = [7, 30, 90] as const;
const DAY = 86_400_000;
const CHART_W = 600;
const CHART_H = 200;

/** Cópias por dia nos últimos `days` dias (hoje incluído, mais antigo primeiro), em dias locais. Datas inválidas ou fora da janela são ignoradas. */
export function bucketCopies(copies: DownloadCopy[], days: number, now = Date.now()): number[] {
  const counts = new Array<number>(days).fill(0);
  const today = new Date(now).setHours(0, 0, 0, 0);
  for (const c of copies) {
    const t = Date.parse(c.createdAt);
    if (Number.isNaN(t)) continue;
    // round: um dia com troca de horário de verão tem 23 h ou 25 h.
    const idx = days - 1 - Math.round((today - new Date(t).setHours(0, 0, 0, 0)) / DAY);
    if (idx >= 0 && idx < days) counts[idx] = (counts[idx] ?? 0) + 1;
  }
  return counts;
}

/** Data local `dd/mm` do dia `back` dias antes de `now`. */
function dayLabel(now: number, back: number): string {
  const d = new Date(now);
  d.setDate(d.getDate() - back);
  return `${String(d.getDate()).padStart(2, '0')}/${String(d.getMonth() + 1).padStart(2, '0')}`;
}

const copiesWord = (n: number) => (n === 1 ? 'cópia' : 'cópias');

/** Card largo com gráfico de área das cópias por dia (7, 30 ou 90 dias), a partir de downloads[].createdAt. */
function UsageChart({ downloads, now }: { downloads: Retryable<Remote<DownloadCopy[]>>; now: number }) {
  const [days, setDays] = useState<(typeof PERIODS)[number]>(30);
  const counts = bucketCopies(downloads.status === 'ready' ? downloads.data : [], days, now);
  const total = counts.reduce((a, b) => a + b, 0);
  const top = Math.max(...counts);
  const peak = counts.lastIndexOf(top);
  const max = Math.max(1, top);
  const x = (i: number) => (i / (days - 1)) * CHART_W;
  const y = (n: number) => CHART_H - 12 - (n / max) * (CHART_H - 48);
  const line = counts.map((n, i) => `${i ? 'L' : 'M'}${x(i).toFixed(1)} ${y(n).toFixed(1)}`).join(' ');
  const peakDay = dayLabel(now, days - 1 - peak);
  const capped = downloads.status === 'ready' && downloads.data.length >= DOWNLOAD_CAP;

  return (
    <section className="kp-surface kp-surface--main kp-ov-chart" aria-labelledby="ov-usage">
      <header className="kp-ov-chart-head">
        <div>
          <h2 id="ov-usage" className="kp-ov-panel-title">Cópias por dia</h2>
          {downloads.status === 'ready' && (
            <p className="kp-ov-chart-total">
              {total} {copiesWord(total)} em {days} dias
            </p>
          )}
        </div>
        <div className="kp-pills" role="group" aria-label="Período">
          {PERIODS.map((d) => (
            <button key={d} type="button" className="kp-pill" aria-pressed={days === d} onClick={() => setDays(d)}>
              {d}D
            </button>
          ))}
        </div>
      </header>
      {downloads.status === 'loading' && <p className="kp-ov-card-text">Carregando…</p>}
      {downloads.status !== 'loading' && downloads.status !== 'ready' && <RemoteLine label="Cópias por dia" failure="Não foi possível carregar as cópias por dia" remote={downloads} />}
      {downloads.status === 'ready' && total === 0 && <p className="kp-ov-card-text">Nenhuma cópia gerada nos últimos {days} dias.</p>}
      {downloads.status === 'ready' && total > 0 && (
        <figure className="kp-ov-plot">
          <p className="kp-ov-tip" aria-hidden="true">
            <span className="kp-ov-tip-date">Pico em {peakDay}</span>
            <strong>
              {top} {copiesWord(top)}
            </strong>
          </p>
          <svg
            className="kp-ov-area"
            viewBox={`0 0 ${CHART_W} ${CHART_H}`}
            role="img"
            aria-label={`Cópias por dia nos últimos ${days} dias: ${total} no total, pico em ${peakDay} com ${top}.`}
          >
            <defs>
              <linearGradient id="kp-ov-area-fill" x1="0" y1="0" x2="0" y2="1">
                <stop offset="0%" className="kp-ov-stop-top" />
                <stop offset="100%" className="kp-ov-stop-bottom" />
              </linearGradient>
            </defs>
            {[0.25, 0.5, 0.75].map((f) => (
              <line key={f} className="kp-ov-gridline" x1="0" x2={CHART_W} y1={y(max * f)} y2={y(max * f)} />
            ))}
            <path className="kp-ov-area-fill" d={`${line} L${CHART_W} ${CHART_H} L0 ${CHART_H} Z`} />
            <path className="kp-ov-area-line" d={line} />
            <line className="kp-ov-peak-line" x1={x(peak)} x2={x(peak)} y1={y(top)} y2={CHART_H} />
            <circle className="kp-ov-peak" cx={x(peak)} cy={y(top)} r="6" />
          </svg>
          <figcaption className="kp-ov-axis" aria-hidden="true">
            <span>{dayLabel(now, days - 1)}</span>
            <span>Hoje</span>
          </figcaption>
        </figure>
      )}
      {capped && days === 90 && <p className="kp-ov-card-text">Baseado nas últimas {DOWNLOAD_CAP} cópias.</p>}
    </section>
  );
}

export interface OverviewViewProps {
  status: PortalStatus;
  entitlement: Entitlement | null;
  license: Retryable<Remote<LicenseInfo>>;
  downloads: Retryable<Remote<DownloadCopy[]>>;
  payments: Retryable<Remote<PaymentItem[]>>;
  entitlementError?: PortalData['entitlementError'];
  entitlementRetry?: () => void;
  portalBusy?: boolean;
  portalError?: boolean;
  onManage: () => void;
  onLogout: () => void;
  /** Instante de referência do gráfico (testes); padrão: agora. */
  now?: number;
}

export function OverviewView({
  status,
  entitlement: ent,
  license,
  downloads,
  payments,
  entitlementError = null,
  entitlementRetry,
  portalBusy = false,
  portalError = false,
  onManage,
  onLogout,
  now = Date.now(),
}: OverviewViewProps) {
  const [filter, setFilter] = useState<ActivityFilter>('all');
  const lic = license.status === 'ready' ? license.data : null;
  const subEnd = ent?.kind === 'subscription' && ent.currentPeriodEnd ? formatDate(ent.currentPeriodEnd) : null;
  const entRemote: Retryable<Remote<unknown>> = ent
    ? { status: 'ready', data: ent }
    : status === 'loading'
      ? { status: 'loading' }
      : { ...(entitlementError ?? { status: 'error', kind: 'server', retryable: false }), retry: entitlementRetry };
  const copiesCount = downloads.status === 'ready' ? downloads.data.length : 0;
  const lastPayment = payments.status === 'ready' ? (payments.data[0] ?? null) : null;
  const allActivity = buildActivity(payments, downloads);
  const activity = (filter === 'all' ? allActivity : allActivity.filter((a) => a.type === filter)).slice(0, 8);
  const remotes = [payments, downloads];
  const activityLoading = remotes.some((r) => r.status === 'loading');
  const activityFailed = remotes.find((r): r is Failed => r.status !== 'loading' && r.status !== 'ready');

  return (
    <>
      <div className="kp-ov-hero">
        <ShaderBackdrop />
        <PageHeader title={lic?.licensee ? `Olá, ${lic.licensee}` : 'Olá'} description="Resumo do seu acesso e da sua conta." />
      </div>

      <div className="kp-ov-dash">
      <div className="kp-ov-col">
      <section className="kp-surface kp-surface--main kp-ov-welcome" aria-label="Sua assinatura">
        <h2 className="kp-ov-panel-title">Seu acesso</h2>
        {ent?.active && <p className="kp-ov-kpi-value">{planName(ent.planId)}</p>}
        <div className="kp-ov-welcome-text" role="status">
          {status === 'loading' && <p>Carregando…</p>}
          {status === 'unavailable' && <p>{entitlementError ? remoteMessage(entitlementError) : 'Não foi possível consultar sua conta agora. Tente novamente em instantes.'}</p>}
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

      <section className="kp-surface kp-surface--main kp-ov-feature" aria-labelledby="ov-assistant">
        <h2 id="ov-assistant" className="kp-ov-feature-title">Dúvidas sobre o setup?</h2>
        <p className="kp-ov-feature-text">O Assistente responde sobre instalação, licença e uso do Knust AI Setup, a qualquer hora.</p>
        <Link to="/conta/assistente" viewTransition className="kp-ov-glow ix-press">
          Abrir o Assistente
        </Link>
      </section>
      </div>

      <section className="kp-surface kp-surface--main kp-ov-activity" aria-labelledby="ov-activity">
        <header className="kp-ov-chart-head">
          <h2 id="ov-activity" className="kp-ov-panel-title">Atividade recente</h2>
        </header>
        <div className="kp-pills" role="group" aria-label="Filtrar atividade">
          {ACTIVITY_FILTERS.map((f) => (
            <button key={f.id} type="button" className="kp-pill" aria-pressed={filter === f.id} onClick={() => setFilter(f.id)}>
              {f.label}
            </button>
          ))}
        </div>
        {activity.length > 0 ? (
          <ol className="kp-ov-events">
            {activity.map((a) => (
              <li key={a.key} className="kp-ov-event">
                <span className={`kp-ov-event-dot kp-ov-event-dot--${a.type}`} aria-hidden="true" />
                <span className="kp-ov-event-label">{a.label}</span>
                <time dateTime={a.date}>{formatDate(a.date) ?? '—'}</time>
              </li>
            ))}
          </ol>
        ) : activityLoading ? (
          <PortalState variant="loading" title="Carregando atividade" />
        ) : activityFailed ? (
          <RemoteLine label="Atividade recente" failure="Não foi possível carregar a atividade recente" remote={activityFailed} />
        ) : allActivity.length > 0 ? (
          <p className="kp-ov-card-text">Nenhum item neste filtro.</p>
        ) : (
          <PortalState variant="empty" title="Nenhuma atividade ainda" />
        )}
      </section>

      <div className="kp-ov-grid">
        <SummaryCard
          title="Produto"
          failure="Não foi possível carregar o produto"
          iconPath={navItem('/conta/produto')?.icon ?? []}
          remote={entRemote}
          action={<Link to="/conta/produto" className="kp-ov-text-link">Ver produto</Link>}
        >
          {ent && <p className="kp-ov-card-value">{ent.active ? planName(ent.planId) : 'Nenhum produto ativo'}</p>}
          {ent && <Chip tone={ent.active ? 'on' : 'off'}>{ent.active ? 'Ativo' : 'Inativo'}</Chip>}
        </SummaryCard>

        <SummaryCard
          title="Licença"
          failure="Não foi possível carregar a licença"
          iconPath={navItem('/conta/licenca')?.icon ?? []}
          remote={license}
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
          failure="Não foi possível carregar as cópias das últimas 24 h"
          iconPath={navItem('/conta/downloads')?.icon ?? []}
          remote={license}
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
          failure="Não foi possível carregar a modalidade"
          iconPath={navItem('/conta/assinatura')?.icon ?? []}
          remote={entRemote}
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
          failure="Não foi possível carregar os downloads"
          iconPath={navItem('/conta/downloads')?.icon ?? []}
          remote={downloads}
          action={<Link to="/conta/downloads" className="kp-ov-text-link">Ver downloads</Link>}
        >
          <p className="kp-ov-card-value">{copiesCount >= DOWNLOAD_CAP ? `${DOWNLOAD_CAP}+` : copiesCount}</p>
          <Chip tone={copiesCount > 0 ? 'on' : 'off'}>{copiesCount > 0 ? 'Com cópias' : 'Sem cópias'}</Chip>
        </SummaryCard>

        <SummaryCard
          title="Último pagamento"
          failure="Não foi possível carregar o último pagamento"
          iconPath={navItem('/conta/assinatura')?.icon ?? []}
          remote={payments}
          action={<Link to="/conta/assinatura" className="kp-ov-text-link">Ver cobrança</Link>}
        >
          <p className="kp-ov-card-value">{lastPayment ? (formatDate(lastPayment.date) ?? '—') : 'Nenhum pagamento'}</p>
          {lastPayment && <Chip tone={paymentStatusLabel(lastPayment) === 'Em dia' ? 'on' : 'off'}>{paymentStatusLabel(lastPayment)}</Chip>}
          {lastPayment && (
            <p className="kp-ov-card-text">{`${lastPayment.kind === 'subscription' ? 'Assinatura' : 'Compra única'} · ${planName(lastPayment.planId)}`}</p>
          )}
        </SummaryCard>
      </div>

      <UsageChart downloads={downloads} now={now} />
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

    </>
  );
}

export function Overview() {
  const { token, status, entitlement, entitlementError, retry, logout } = usePortalData();
  const license = useRemote(fetchLicense, token);
  const downloads = useRemote(fetchDownloads, token);
  const payments = useRemote(fetchPayments, token);
  const billing = useBillingPortal(token);

  return (
    <>
      <OverviewView
        status={status}
        entitlement={entitlement}
        entitlementError={entitlementError}
        entitlementRetry={retry}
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
