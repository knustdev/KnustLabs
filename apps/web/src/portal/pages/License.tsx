import { useState } from 'react';
import { fetchLicense, formatDate, planName, type Entitlement, type LicenseInfo } from '../../lib/account';
import { PageHeader } from '../components/PageHeader';
import { PortalState } from '../components/PortalState';
import { UnavailableCard } from '../components/UnavailableCard';
import { usePortalData, type PortalStatus } from '../usePortalData';
import { useRemote, type Remote } from '../useRemote';

function CopyButton({ value }: { value: string }) {
  const [copied, setCopied] = useState<'idle' | 'ok' | 'fail'>('idle');
  const copy = async () => {
    try {
      await navigator.clipboard.writeText(value);
      setCopied('ok');
    } catch {
      setCopied('fail');
    }
  };
  return (
    <>
      <button type="button" className="ml-3 text-sm text-accent-text underline underline-offset-4" onClick={() => void copy()}>
        Copiar
      </button>
      <span role="status" className="ml-2 text-sm text-muted">
        {copied === 'ok' ? 'Copiado' : copied === 'fail' ? 'Não foi possível copiar' : ''}
      </span>
    </>
  );
}

function LicenseDetails({ license }: { license: Remote<LicenseInfo> }) {
  if (license.state === 'loading') return <PortalState variant="loading" title="Carregando detalhes da licença" />;
  if (license.state === 'unavailable')
    return (
      <PortalState variant="unavailable" title="Detalhes da licença indisponíveis">
        <p>Não foi possível carregar os detalhes agora. Tente novamente em instantes.</p>
      </PortalState>
    );
  const l = license.data;
  const end = l.currentPeriodEnd ? formatDate(l.currentPeriodEnd) : null;
  return (
    <section className="kp-card" aria-label="Detalhes da licença">
      <dl className="grid gap-3 text-sm sm:grid-cols-[max-content_1fr] sm:gap-x-6">
        <dt className="text-muted">Status</dt>
        <dd className="text-fg">{l.active ? 'Ativa' : 'Inativa'}</dd>
        <dt className="text-muted">Plano</dt>
        <dd className="text-fg">{planName(l.planId)}</dd>
        <dt className="text-muted">Tipo</dt>
        <dd className="text-fg">{l.kind === 'lifetime' ? 'Vitalícia' : l.kind === 'subscription' ? 'Assinatura recorrente' : 'Não informado'}</dd>
        {l.kind === 'lifetime' && (
          <>
            <dt className="text-muted">Validade</dt>
            <dd className="text-fg">Sem expiração</dd>
          </>
        )}
        {l.kind === 'subscription' && end && (
          <>
            <dt className="text-muted">{l.cancelAtPeriodEnd ? 'Válida até' : 'Renova em'}</dt>
            <dd className="text-fg">
              {end}
              {l.cancelAtPeriodEnd && ' (cancelamento agendado)'}
            </dd>
          </>
        )}
        {l.licensee && (
          <>
            <dt className="text-muted">Licenciado para</dt>
            <dd className="text-fg break-all">{l.licensee}</dd>
          </>
        )}
        <dt className="text-muted">Última cópia</dt>
        <dd className="text-fg">
          {l.latestCopy ? (
            <>
              <code>{l.latestCopy.id}</code>
              <CopyButton value={l.latestCopy.id} />
            </>
          ) : (
            'Nenhuma cópia gerada ainda'
          )}
        </dd>
        <dt className="text-muted">Downloads nas últimas 24 h</dt>
        <dd className="text-fg">
          {l.downloadsLast24h} de {l.downloadsPerDay}
        </dd>
      </dl>
    </section>
  );
}

export function LicenseView({
  status,
  entitlement: ent,
  license,
}: {
  status: PortalStatus;
  entitlement: Entitlement | null;
  license: Remote<LicenseInfo>;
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
      <section className="kp-card" aria-label="Status de acesso">
        <p className="text-muted" role="status">
          {accessText}
        </p>
      </section>
      <LicenseDetails license={license} />
      <UnavailableCard title="Dispositivos" description="A gestão de dispositivos ainda não está disponível." />
    </>
  );
}

export function License() {
  const { token, status, entitlement } = usePortalData();
  const license = useRemote(fetchLicense, token);
  return <LicenseView status={status} entitlement={entitlement} license={license} />;
}
