import { useState } from 'react';
import { useNavigate } from 'react-router-dom';
import { clearSession } from '../../lib/auth';
import { Button } from '../../components/Button';
import { downloadSetup, fetchDownloads, formatDate, planName, type DownloadCopy, type DownloadFailure } from '../../lib/account';
import { PageHeader } from '../components/PageHeader';
import { PortalState } from '../components/PortalState';
import { UnavailableCard } from '../components/UnavailableCard';
import { usePortalData, type PortalStatus } from '../usePortalData';
import { useRemote, type Remote } from '../useRemote';
import type { Entitlement } from '../../lib/account';

export type DownloadFeedback = { kind: 'success'; filename: string } | { kind: 'error'; reason: DownloadFailure } | null;

export const LIMIT_NOTICE = 'Limite de 5 cópias por dia.';

const ERROR_COPY: Record<DownloadFailure, string> = {
  unauthorized: 'Sua sessão expirou. Entre novamente para baixar.',
  no_access: 'Sua conta não tem acesso ativo ao Setup.',
  limit: 'Você atingiu o limite de 5 cópias por dia. Tente novamente amanhã.',
  unavailable: 'O download está indisponível no momento. Tente novamente em instantes.',
  network: 'Não foi possível conectar. Verifique sua internet e tente novamente.',
};

function Copies({ copies }: { copies: Remote<DownloadCopy[]> }) {
  if (copies.state === 'loading') return <PortalState variant="loading" title="Carregando cópias geradas" />;
  if (copies.state === 'unavailable')
    return <UnavailableCard title="Cópias geradas" description="Não foi possível carregar a lista de cópias agora." />;
  if (copies.data.length === 0) return <PortalState variant="empty" title="Nenhuma cópia gerada ainda" />;
  return (
    <div className="overflow-x-auto rounded-lg border border-line bg-surface p-5">
      <table className="w-full text-left text-sm">
        <caption className="sr-only">Cópias do Setup geradas pela sua conta</caption>
        <thead>
          <tr className="text-muted">
            <th scope="col" className="py-2 pr-4 font-medium">Identificador</th>
            <th scope="col" className="py-2 pr-4 font-medium">Plano</th>
            <th scope="col" className="py-2 font-medium">Data</th>
          </tr>
        </thead>
        <tbody>
          {copies.data.map((c) => (
            <tr key={c.id} className="border-t border-hairline">
              <td className="py-2 pr-4"><code>{c.id}</code></td>
              <td className="py-2 pr-4">{planName(c.planId)}</td>
              <td className="py-2">{formatDate(c.createdAt) ?? '—'}</td>
            </tr>
          ))}
        </tbody>
      </table>
    </div>
  );
}

export function DownloadsView({
  status,
  entitlement,
  busy = false,
  feedback = null,
  onDownload,
  copies = { state: 'loading' },
}: {
  status: PortalStatus;
  entitlement: Entitlement | null;
  busy?: boolean;
  feedback?: DownloadFeedback;
  onDownload: () => void;
  copies?: Remote<DownloadCopy[]>;
}) {
  let body;
  if (status === 'loading') body = <PortalState variant="loading" title="Carregando downloads" />;
  else if (status === 'unavailable' || !entitlement)
    body = <PortalState variant="unavailable" title="Downloads indisponíveis">Não foi possível verificar seu acesso agora. Tente novamente em instantes.</PortalState>;
  else if (!entitlement.active)
    body = <PortalState variant="empty" title="Sem acesso ativo">Os downloads ficam disponíveis com uma assinatura ou licença ativa.</PortalState>;
  else
    body = (
      <section className="grid gap-3 rounded-lg border border-line bg-surface p-5" aria-labelledby="dl-pkg">
        <h2 id="dl-pkg" className="m-0 text-base font-semibold">Knust AI Setup</h2>
        <p className="m-0 text-sm" style={{ color: 'var(--k-text-muted)' }}>Formato: ZIP. {LIMIT_NOTICE}</p>
        <div>
          <Button loading={busy} onClick={onDownload}>Baixar</Button>
        </div>
        {feedback?.kind === 'success' && (
          <p role="status" className="m-0 text-sm">Download iniciado: {feedback.filename}</p>
        )}
        {feedback?.kind === 'error' && (
          <p role="alert" className="m-0 text-sm" style={{ color: 'var(--k-danger)' }}>{ERROR_COPY[feedback.reason]}</p>
        )}
      </section>
    );

  return (
    <>
      <PageHeader title="Downloads" />
      <div className="grid gap-6">
        {body}
        <section className="grid gap-3" aria-labelledby="dl-copies">
          <h2 id="dl-copies" className="m-0 text-base font-semibold">Cópias geradas</h2>
          <Copies copies={copies} />
        </section>
        <section className="grid gap-3" aria-labelledby="dl-history">
          <h2 id="dl-history" className="m-0 text-base font-semibold">Histórico de versões</h2>
          <UnavailableCard />
        </section>
      </div>
    </>
  );
}

function saveBlob(blob: Blob, filename: string) {
  const url = URL.createObjectURL(blob);
  const a = document.createElement('a');
  a.href = url;
  a.download = filename;
  document.body.appendChild(a);
  a.click();
  a.remove();
  setTimeout(() => URL.revokeObjectURL(url), 1000);
}

export function Downloads() {
  const { token, status, entitlement } = usePortalData();
  const [busy, setBusy] = useState(false);
  const [feedback, setFeedback] = useState<DownloadFeedback>(null);
  const copies = useRemote(fetchDownloads, token);

  const navigate = useNavigate();
  const onDownload = async () => {
    setBusy(true);
    setFeedback(null);
    const r = await downloadSetup(token);
    if (r.ok) {
      saveBlob(r.blob, r.filename);
      setFeedback({ kind: 'success', filename: r.filename });
    } else if (r.reason === 'unauthorized') {
      clearSession();
      navigate('/entrar', { replace: true, state: { notice: 'session' } });
      return;
    } else setFeedback({ kind: 'error', reason: r.reason });
    setBusy(false);
  };

  return <DownloadsView status={status} entitlement={entitlement} busy={busy} feedback={feedback} onDownload={() => void onDownload()} copies={copies} />;
}
