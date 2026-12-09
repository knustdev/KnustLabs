import { useState } from 'react';
import { fetchDownloads, fetchLicense, formatDate, planName, type DownloadCopy, type Entitlement, type LicenseInfo } from '../../lib/account';
import { PageHeader } from '../components/PageHeader';
import { PortalState } from '../components/PortalState';
import { usePortalData, type PortalStatus } from '../usePortalData';
import { useRemote, type Remote } from '../useRemote';
import './License.css';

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
      <button type="button" className="kp-license-copy ix-press" onClick={() => void copy()}>
        Copiar
      </button>
      <span role="status" className="kp-license-copy-status">
        {copied === 'ok' ? 'Copiado' : copied === 'fail' ? 'Não foi possível copiar' : ''}
      </span>
    </>
  );
}

const KIND_LABEL = { lifetime: 'Vitalícia', subscription: 'Assinatura recorrente' } as const;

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
  const issued = l.latestCopy ? formatDate(l.latestCopy.createdAt) : null;
  return (
    <section className="kp-card" aria-label="Detalhes da licença">
      <dl className="kp-license-dl">
        <dt>Status</dt>
        <dd>{l.active ? 'Ativa' : 'Inativa'}</dd>
        <dt>Plano</dt>
        <dd>{planName(l.planId)}</dd>
        <dt>Tipo</dt>
        <dd>{l.kind ? KIND_LABEL[l.kind] : 'Não informado'}</dd>
        {l.kind === 'lifetime' && (
          <>
            <dt>Validade</dt>
            <dd>Sem expiração</dd>
          </>
        )}
        {l.kind === 'subscription' && end && (
          <>
            <dt>{l.cancelAtPeriodEnd ? 'Válida até' : 'Renova em'}</dt>
            <dd>
              {end}
              {l.cancelAtPeriodEnd && ' (cancelamento agendado)'}
            </dd>
          </>
        )}
        {l.licensee && (
          <>
            <dt>Licenciado para</dt>
            <dd className="kp-license-wrap">{l.licensee}</dd>
          </>
        )}
        <dt>Identificador da cópia</dt>
        <dd>
          {l.latestCopy ? (
            <>
              <code>{l.latestCopy.id}</code>
              <CopyButton value={l.latestCopy.id} />
            </>
          ) : (
            'Nenhuma cópia gerada ainda'
          )}
        </dd>
        {issued && (
          <>
            <dt>Data de emissão</dt>
            <dd>{issued}</dd>
          </>
        )}
        <dt>Limite diário</dt>
        <dd>{l.downloadsPerDay} cópias</dd>
        <dt>Usadas nas últimas 24 h</dt>
        <dd>{l.downloadsLast24h}</dd>
      </dl>
    </section>
  );
}

function CopyHistory({ copies }: { copies: Remote<DownloadCopy[]> }) {
  if (copies.state === 'loading') return <PortalState variant="loading" title="Carregando ativações por cópia" />;
  if (copies.state === 'unavailable')
    return (
      <PortalState variant="unavailable" title="Ativações por cópia indisponíveis">
        <p>Não foi possível carregar o histórico agora. Tente novamente em instantes.</p>
      </PortalState>
    );
  if (copies.data.length === 0)
    return (
      <PortalState variant="empty" title="Ativações por cópia">
        <p>Nenhuma cópia emitida ainda.</p>
      </PortalState>
    );
  return (
    <section className="kp-card" aria-labelledby="license-copies">
      <h2 id="license-copies" className="kp-license-h2">
        Ativações por cópia
      </h2>
      <p className="kp-license-note">Cada cópia emitida para esta conta.</p>
      <div className="kp-license-scroll">
        <table className="kp-license-table">
          <caption className="sr-only">Cópias emitidas para esta conta</caption>
          <thead>
            <tr>
              <th scope="col">Identificador</th>
              <th scope="col">Plano</th>
              <th scope="col">Data</th>
            </tr>
          </thead>
          <tbody>
            {copies.data.map((c) => (
              <tr key={c.id}>
                <td>
                  <code>{c.id}</code>
                </td>
                <td>{planName(c.planId)}</td>
                <td>{formatDate(c.createdAt) ?? '—'}</td>
              </tr>
            ))}
          </tbody>
        </table>
      </div>
    </section>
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
        <section className="kp-card" aria-label="Status de acesso">
          <p className="kp-license-status" role="status">
            {accessText}
          </p>
        </section>
        <LicenseDetails license={license} />
        <CopyHistory copies={copies} />
        <section className="kp-card" aria-labelledby="license-devices">
          <h2 id="license-devices" className="kp-license-h2">
            Dispositivos
          </h2>
          <p className="kp-license-note">Gestão de dispositivos indisponível: o instalador não registra ativações.</p>
        </section>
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
