import { useState, type ReactNode } from 'react';
import { Link } from 'react-router-dom';
import { Button } from '../../components/Button';
import {
  fetchDownloads,
  fetchLicense,
  fetchPayments,
  formatDate,
  openPortal,
  planName,
  type DownloadCopy,
  type Entitlement,
  type LicenseInfo,
  type PaymentItem,
} from '../../lib/account';
import { AssistantDock } from '../assistant/AssistantDock';
import { PageHeader } from '../components/PageHeader';
import { PortalState } from '../components/PortalState';
import { PORTAL_NAV } from '../nav';
import { usePortalData, type PortalStatus } from '../usePortalData';
import { useRemote, type Remote } from '../useRemote';
import './Overview.css';

const QUICK_LINKS = ['/conta/downloads', '/conta/instalacao', '/conta/tutoriais', '/conta/assistente', '/conta/licenca', '/conta/suporte'];

const LICENSE_KIND: Record<'lifetime' | 'subscription', string> = { lifetime: 'Vitalícia', subscription: 'Assinatura recorrente' };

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

function InfoCard({ title, children }: { title: string; children: ReactNode }) {
  return (
    <section className="kp-card kp-ov-card ix-lift" aria-label={title}>
      <h2 className="kp-ov-card-title">{title}</h2>
      {children}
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
  const entText = ent === null ? (status === 'loading' ? 'Carregando…' : 'Indisponível no momento.') : null;
  const lic = license.state === 'ready' ? license.data : null;
  const subEnd = ent?.kind === 'subscription' && ent.currentPeriodEnd ? formatDate(ent.currentPeriodEnd) : null;
  const activity = buildActivity(payments, downloads);
  const remotes = [payments, downloads];
  const activityLoading = remotes.some((r) => r.state === 'loading');
  const activityUnavailable = remotes.some((r) => r.state === 'unavailable');

  return (
    <>
      <PageHeader title="Olá" description="Resumo do seu acesso e da sua conta." />

      <section className="kp-card ix-lift" aria-label="Sua assinatura">
        <div className="text-muted kp-min" role="status">
          {status === 'loading' && <p>Carregando…</p>}
          {status === 'unavailable' && <p>Não foi possível consultar sua conta agora. Tente novamente em instantes.</p>}
          {ent && ent.active && (
            <p>
              Acesso ativo: plano <strong className="text-fg">{planName(ent.planId)}</strong>
              {ent.kind === 'lifetime' && ' (pagamento único, sem cobrança recorrente).'}
              {subEnd && (ent.cancelAtPeriodEnd ? `, encerra em ${subEnd}.` : `, renova em ${subEnd}.`)}
            </p>
          )}
          {ent && !ent.active && (
            <p>Nenhum acesso ativo para este e-mail. Se você acabou de pagar, a confirmação pode levar alguns minutos.</p>
          )}
        </div>
        <div className="mt-6 flex flex-wrap gap-3">
          {ent?.kind === 'subscription' && (
            <Button loading={portalBusy} onClick={onManage}>
              Gerenciar assinatura
            </Button>
          )}
          {ent && !ent.active && (
            <Link to="/checkout?plano=anual" className="text-sm text-accent-text underline underline-offset-4">
              Ver planos
            </Link>
          )}
          <Button variant="secondary" onClick={onLogout}>
            Sair
          </Button>
        </div>
        {portalError && (
          <p role="alert" className="mt-4 text-sm kp-danger">
            Não foi possível abrir o gerenciamento agora. Tente novamente em instantes.
          </p>
        )}
      </section>

      <div className="kp-ov-grid">
        <InfoCard title="Status do produto">
          {entText && <p className="kp-ov-card-text">{entText}</p>}
          {ent && <p className="kp-ov-card-value">{ent.active ? 'Ativo' : 'Inativo'}</p>}
          {ent && <p className="kp-ov-card-text">{planName(ent.planId)}</p>}
        </InfoCard>

        <InfoCard title="Licença">
          {license.state === 'loading' && <p className="kp-ov-card-text">Carregando…</p>}
          {license.state === 'unavailable' && <p className="kp-ov-card-text">Indisponível no momento.</p>}
          {lic && (
            <>
              <p className="kp-ov-card-value">{lic.active ? 'Ativa' : 'Inativa'}</p>
              <p className="kp-ov-card-text">{lic.kind ? LICENSE_KIND[lic.kind] : 'Tipo não informado'}</p>
            </>
          )}
        </InfoCard>

        <InfoCard title="Cópias">
          {license.state === 'loading' && <p className="kp-ov-card-text">Carregando…</p>}
          {license.state === 'unavailable' && <p className="kp-ov-card-text">Indisponível no momento.</p>}
          {lic && (
            <>
              <p className="kp-ov-card-value">
                {lic.downloadsLast24h} de {lic.downloadsPerDay}
              </p>
              <p className="kp-ov-card-text">usadas no limite diário (últimas 24 h)</p>
              <p className="kp-ov-card-text">
                {lic.latestCopy
                  ? `Última cópia: ${formatDate(lic.latestCopy.createdAt) ?? '—'}`
                  : 'Nenhuma cópia gerada ainda'}
              </p>
            </>
          )}
        </InfoCard>

        <InfoCard title="Assinatura">
          {entText && <p className="kp-ov-card-text">{entText}</p>}
          {ent && !ent.active && <p className="kp-ov-card-value">Sem assinatura ativa</p>}
          {ent?.active && ent.kind === 'lifetime' && (
            <>
              <p className="kp-ov-card-value">Vitalício</p>
              <p className="kp-ov-card-text">Pagamento único, sem cobrança recorrente.</p>
            </>
          )}
          {ent?.active && ent.kind === 'subscription' && (
            <>
              <p className="kp-ov-card-value">{ent.cancelAtPeriodEnd ? 'Cancelamento agendado' : 'Recorrente'}</p>
              <p className="kp-ov-card-text">
                {subEnd ? `${ent.cancelAtPeriodEnd ? 'Encerra em' : 'Renova em'} ${subEnd}` : 'Data não informada'}
              </p>
            </>
          )}
        </InfoCard>
      </div>

      <section className="kp-ov-section" aria-labelledby="ov-quick">
        <h2 id="ov-quick" className="kp-ov-h">Acesso rápido</h2>
        <ul className="kp-ov-links">
          {QUICK_LINKS.map((to) => {
            const label = PORTAL_NAV.find((n) => n.to === to)?.label ?? to;
            return (
              <li key={to}>
                <Link to={to} className="kp-ov-link ix-press">
                  {label}
                </Link>
              </li>
            );
          })}
        </ul>
      </section>

      <section className="kp-ov-section" aria-labelledby="ov-activity">
        <h2 id="ov-activity" className="kp-ov-h">Atividade recente</h2>
        {activity.length > 0 ? (
          <ol className="kp-ov-events kp-card">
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
        <h2 id="ov-news" className="kp-ov-h">Novidades</h2>
        <PortalState variant="empty" title="Nenhum comunicado publicado" />
      </section>
    </>
  );
}

export function Overview() {
  const { token, status, entitlement, logout } = usePortalData();
  const license = useRemote(fetchLicense, token);
  const downloads = useRemote(fetchDownloads, token);
  const payments = useRemote(fetchPayments, token);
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
      <OverviewView
        status={status}
        entitlement={entitlement}
        license={license}
        downloads={downloads}
        payments={payments}
        portalBusy={portalBusy}
        portalError={portalError}
        onManage={() => void manage()}
        onLogout={logout}
      />
      <AssistantDock />
    </>
  );
}
