import type { ReactNode } from 'react';
import { Link } from 'react-router-dom';
import { DataList, type DataListItem } from '../../components/DataList';
import { Table, type TableColumn } from '../../components/Table';
import { EmptyState } from '../../components/EmptyState';
import { fetchDownloads, fetchLicense, formatDate, planName, type DownloadCopy, type Entitlement, type LicenseInfo } from '../../lib/account';
import { PageHeader } from '../components/PageHeader';
import { PortalState } from '../components/PortalState';
import { useToast } from '../../components/Toast';
import { usePortalData, type PortalStatus } from '../usePortalData';
import { useAnchor } from '../useAnchor';
import { RemoteFallback } from '../components/RemoteFallback';
import { useRemote, type Remote } from '../useRemote';
import { useCopy } from '../useCopy';
import './License.css';

function CopyId({ value }: { value: string }) {
  const { copy } = useCopy();
  const toast = useToast();
  const onClick = async () => {
    const ok = await copy(value);
    toast?.show(ok ? 'Identificador copiado.' : 'Não foi possível copiar o identificador.', ok ? 'info' : 'error');
  };
  return (
    <button type="button" className="kp-license-copy ix-press" onClick={() => void onClick()}>
      Copiar identificador
    </button>
  );
}

const KIND_LABEL = { lifetime: 'Vitalícia', subscription: 'Assinatura recorrente' } as const;

function Section({ id, title, note, children, tone = 'main' }: { id: string; title: string; note?: string; children: ReactNode; tone?: 'main' | 'secondary' }) {
  useAnchor(id);
  return (
    <section className={`kp-surface kp-surface--${tone} kp-license-section`} aria-labelledby={id}>
      <h2 id={id} className="kp-license-h2">
        {title}
      </h2>
      {note && <p className="kp-license-note">{note}</p>}
      {children}
    </section>
  );
}

function LicenseDetails({ license }: { license: Remote<LicenseInfo> & { retry?: () => void } }) {
  if (license.status === 'loading') return <PortalState variant="loading" title="Carregando detalhes da licença" />;
  if (license.status !== 'ready') return <RemoteFallback remote={license} title="Detalhes da licença" onRetry={license.retry} />;
  const l = license.data;
  const end = l.currentPeriodEnd ? formatDate(l.currentPeriodEnd) : null;
  const issued = l.latestCopy ? formatDate(l.latestCopy.createdAt) : null;

  const identity: DataListItem[] = [
    { label: 'Licenciado para', value: l.licensee ? <span className="kp-license-wrap">{l.licensee}</span> : 'Não informado' },
    {
      label: 'Identificador da cópia',
      value: l.latestCopy ? (
        <>
          <code className="kp-license-wrap">{l.latestCopy.id}</code>
          <CopyId value={l.latestCopy.id} />
        </>
      ) : (
        'Nenhuma cópia gerada ainda'
      ),
    },
  ];
  if (issued) identity.push({ label: 'Data de emissão', value: issued });

  const modality: DataListItem[] = [{ label: 'Tipo', value: l.kind ? KIND_LABEL[l.kind] : 'Não informado' }];
  if (l.kind === 'lifetime') modality.push({ label: 'Validade', value: 'Sem expiração' });
  if (l.kind === 'subscription' && end)
    modality.push({
      label: l.cancelAtPeriodEnd ? 'Válida até' : 'Renova em',
      value: l.cancelAtPeriodEnd ? `${end} (cancelamento agendado)` : end,
    });

  const used = l.downloadsLast24h;
  const limit = l.downloadsPerDay;

  return (
    <>
      <Section id="license-identity" title="Identificação" note="Quem é o licenciado e a cópia emitida.">
        <DataList items={identity} />
      </Section>
      <Section id="license-modality" title="Modalidade" note="Tipo de licença e o próximo marco de validade.">
        <DataList items={modality} />
      </Section>
      <section className={`kp-surface ${l.active ? 'kp-surface--action' : 'kp-surface--secondary'} kp-license-status`} aria-labelledby="license-status" data-state={l.active ? 'active' : 'inactive'}>
        <h2 id="license-status" className="kp-license-h2">
          Status
        </h2>
        <p className="kp-license-state">{l.active ? 'Licença ativa' : 'Licença inativa'}</p>
      </section>
      <Section id="license-activations" title="Ativações" note="Cópias usadas contra o limite diário desta licença.">
        <DataList items={[{ label: 'Limite diário', value: `${limit} cópias` }, { label: 'Usadas nas últimas 24 h', value: String(used) }]} />
        {limit > 0 && (
          <>
            <p className="kp-license-note">{`${used} de ${limit} cópias usadas nas últimas 24 h.`}</p>
            <progress className="kp-license-progress" max={limit} value={used} aria-label="Cópias usadas nas últimas 24 h" />
          </>
        )}
      </Section>
    </>
  );
}

const HISTORY_COLUMNS: TableColumn<DownloadCopy>[] = [
  { key: 'id', header: 'Identificador', render: (c) => <code className="kp-license-wrap">{c.id}</code> },
  { key: 'plan', header: 'Plano', render: (c) => planName(c.planId) },
  { key: 'date', header: 'Data', render: (c) => formatDate(c.createdAt) ?? '—' },
];

function CopyHistory({ copies }: { copies: Remote<DownloadCopy[]> & { retry?: () => void } }) {
  if (copies.status === 'loading') return <PortalState variant="loading" title="Carregando histórico de cópias" />;
  if (copies.status !== 'ready') return <RemoteFallback remote={copies} title="Histórico de cópias" onRetry={copies.retry} />;
  if (copies.data.length === 0)
    return (
      <PortalState variant="empty" title="Histórico de cópias">
        <p>Nenhuma cópia emitida ainda.</p>
      </PortalState>
    );
  return (
    <Section id="license-history" title="Histórico" note="Cada cópia emitida para esta conta.">
      <Table caption="Cópias emitidas para esta conta" columns={HISTORY_COLUMNS} rows={copies.data} getRowKey={(c) => c.id} />
    </Section>
  );
}

export function LicenseView({
  status,
  entitlement: ent,
  license,
  copies,
}: {
  status: PortalStatus;
  entitlement: Entitlement | null;
  license: Remote<LicenseInfo>;
  copies: Remote<DownloadCopy[]>;
}) {
  const accessText = !ent
    ? status === 'loading'
      ? 'Carregando…'
      : 'Não foi possível consultar sua conta agora.'
    : ent.active
      ? 'Acesso ativo.'
      : 'Nenhum acesso ativo para este e-mail.';

  return (
    <>
      <PageHeader title="Minha licença" description="Status de acesso da sua conta." />
      <div className="kp-license-page">
        <Section id="license-summary" title="Resumo da licença">
          <p className="kp-license-note" role="status">
            {accessText}
          </p>
          {ent?.planId && <DataList items={[{ label: 'Plano', value: planName(ent.planId) }]} />}
        </Section>
        <LicenseDetails license={license} />
        <Section id="license-devices" title="Dispositivos" tone="secondary">
          <EmptyState title="Em breve" description="O instalador ainda não registra ativações de dispositivos." />
        </Section>
        <CopyHistory copies={copies} />
        <Section id="license-actions" title="Ações disponíveis" tone="secondary">
          <ul className="kp-license-links">
            <li>
              <Link to="/conta/downloads">Baixar o instalador</Link>
            </li>
            <li>
              <Link to="/conta/assinatura">Ver assinatura e pagamentos</Link>
            </li>
            <li>
              <Link to="/conta/suporte">Falar com o suporte</Link>
            </li>
          </ul>
        </Section>
      </div>
    </>
  );
}

export function License() {
  const { token, status, entitlement } = usePortalData();
  const license = useRemote(fetchLicense, token);
  const copies = useRemote(fetchDownloads, token);
  return <LicenseView status={status} entitlement={entitlement} license={license} copies={copies} />;
}
