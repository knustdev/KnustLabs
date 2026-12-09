import { useState } from 'react';
import { Link, useNavigate } from 'react-router-dom';
import { clearSession } from '../../lib/auth';
import { Button } from '../../components/Button';
import { AssistantDock } from '../assistant/AssistantDock';
import {
  downloadSetup,
  fetchDownloads,
  fetchLicense,
  formatDate,
  planName,
  type DownloadCopy,
  type DownloadFailure,
  type Entitlement,
  type LicenseInfo,
} from '../../lib/account';
import { PageHeader } from '../components/PageHeader';
import { PortalState } from '../components/PortalState';
import { UnavailableCard } from '../components/UnavailableCard';
import { usePortalData, type PortalStatus } from '../usePortalData';
import { useRemote, type Remote } from '../useRemote';
import './Downloads.css';

/** SHA-256 vem da API quando publicado; opcional até lá. */
type Copy = DownloadCopy & { sha256?: string };
export type DownloadFeedback = { kind: 'success'; filename: string } | { kind: 'error'; reason: DownloadFailure } | null;
export type DownloadProgress = 'starting' | 'downloading' | null;

export const LIMIT_NOTICE = 'Limite de 5 cópias por dia.';
const SHA256 = /^[a-f0-9]{64}$/i;

const ERROR_COPY: Record<DownloadFailure, string> = {
  unauthorized: 'Sua sessão expirou. Entre novamente para baixar.',
  no_access: 'Sua conta não tem acesso ativo ao Setup.',
  limit: 'Você atingiu o limite de 5 cópias por dia. Tente novamente amanhã.',
  unavailable: 'O download está indisponível no momento. Tente novamente em instantes.',
  network: 'Não foi possível conectar. Verifique sua internet e tente novamente.',
};

const ZIP_ICON = (
  <svg viewBox="0 0 48 48" width="48" height="48" aria-hidden="true" focusable="false" className="kp-dl-zip">
    <path d="M12 4h16l10 10v30H12z" fill="none" stroke="currentColor" strokeWidth="2" strokeLinejoin="round" />
    <path d="M28 4v10h10" fill="none" stroke="currentColor" strokeWidth="2" strokeLinejoin="round" />
    <path d="M22 8h4v4h-4zM22 14h4v4h-4zM22 20h4v4h-4z" fill="currentColor" />
    <text x="24" y="40" textAnchor="middle" fontSize="8" fontWeight="700" fill="currentColor">ZIP</text>
  </svg>
);

function Copies({ copies }: { copies: Remote<Copy[]> }) {
  if (copies.state === 'loading') return <PortalState variant="loading" title="Carregando histórico" />;
  if (copies.state === 'unavailable')
    return <UnavailableCard title="Histórico de downloads" description="Não foi possível carregar o histórico agora." />;
  if (copies.data.length === 0) return <PortalState variant="empty" title="Nenhum download realizado ainda" />;
  return (
    <div className="overflow-x-auto kp-card">
      <table className="w-full text-left text-sm">
        <caption className="sr-only">Downloads do Setup realizados pela sua conta</caption>
        <thead>
          <tr className="text-muted">
            <th scope="col" className="py-2 pr-4 font-medium">ID da cópia</th>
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

/** SHA-256 da cópia mais recente que o API publicou (valida o formato antes de exibir). */
function latestSha256(copies: Remote<Copy[]>): string | null {
  if (copies.state !== 'ready') return null;
  const latest = copies.data
    .filter((c) => c.sha256 && SHA256.test(c.sha256))
    .sort((a, b) => b.createdAt.localeCompare(a.createdAt))[0];
  return latest?.sha256 ?? null;
}

function Sha256Block({ sha256 }: { sha256: string }) {
  const [copied, setCopied] = useState<'ok' | 'error' | null>(null);
  const copy = async () => {
    try {
      await navigator.clipboard.writeText(sha256);
      setCopied('ok');
    } catch {
      setCopied('error');
    }
  };
  return (
    <div className="kp-dl-sha grid gap-2">
      <p className="m-0 text-sm"><span className="kp-muted">SHA-256:</span> <code className="kp-dl-hash">{sha256}</code></p>
      <div>
        <Button variant="secondary" size="md" onClick={() => void copy()}>Copiar SHA-256</Button>
      </div>
      <p role="status" aria-live="polite" className="m-0 text-sm">
        {copied === 'ok' && 'SHA-256 copiado.'}
        {copied === 'error' && 'Não foi possível copiar. Selecione o valor e copie manualmente.'}
      </p>
      <p className="m-0 text-sm kp-muted">Para verificar a integridade do arquivo baixado:</p>
      <pre className="kp-dl-code"><code>{'Get-FileHash -Algorithm SHA256 <arquivo>'}</code></pre>
      <pre className="kp-dl-code"><code>{'sha256sum <arquivo>'}</code></pre>
    </div>
  );
}

function buttonLabel(busy: boolean, progress: DownloadProgress, feedback: DownloadFeedback): string {
  if (busy) return progress === 'downloading' ? 'Baixando…' : 'Iniciando…';
  if (feedback?.kind === 'error') return 'Tentar novamente';
  return 'Baixar';
}

export function DownloadsView({
  status,
  entitlement,
  busy = false,
  progress = null,
  feedback = null,
  onDownload,
  copies = { state: 'loading' },
  license = { state: 'loading' },
}: {
  status: PortalStatus;
  entitlement: Entitlement | null;
  busy?: boolean;
  progress?: DownloadProgress;
  feedback?: DownloadFeedback;
  onDownload: () => void;
  copies?: Remote<Copy[]>;
  license?: Remote<LicenseInfo>;
}) {
  const sha256 = latestSha256(copies);
  const limitText =
    license.state === 'ready'
      ? `Cópias nas últimas 24 h: ${license.data.downloadsLast24h} de ${license.data.downloadsPerDay}.`
      : LIMIT_NOTICE;

  let main;
  if (status === 'loading') main = <PortalState variant="loading" title="Carregando downloads" />;
  else if (status === 'unavailable' || !entitlement)
    main = <PortalState variant="unavailable" title="Downloads indisponíveis">Não foi possível verificar seu acesso agora. Tente novamente em instantes.</PortalState>;
  else if (!entitlement.active)
    main = <PortalState variant="empty" title="Sem acesso ativo">Os downloads ficam disponíveis com uma assinatura ou licença ativa.</PortalState>;
  else
    main = (
      <section className="kp-dl-main kp-card grid gap-4" aria-labelledby="dl-main">
        <div className="kp-dl-head">
          {ZIP_ICON}
          <div className="grid gap-1">
            <h3 id="dl-main" className="m-0 text-lg font-semibold">Knust AI Setup — cópia personalizada</h3>
            <p className="m-0 text-sm kp-muted">Formato: ZIP</p>
          </div>
        </div>
        <dl className="kp-dl-facts m-0">
          <div>
            <dt className="kp-muted">Conteúdo</dt>
            <dd>
              Pastas <code>claude/</code> e <code>codex/</code> (configurações e monitor de limites), <code>compartilhado/</code> (roteador e segundo cérebro) e <code>nucleo/</code> (agentes, regras, rubricas e skills). Inclui <code>instalar.mjs</code> e a documentação: TUTORIAL.md, LICENCA.md e TITULAR.md.
            </dd>
          </div>
          <div>
            <dt className="kp-muted">Finalidade</dt>
            <dd>Instalar o conjunto de IA do Knust no Claude Code e no Codex, já personalizado para a sua conta.</dd>
          </div>
          <div>
            <dt className="kp-muted">Requisitos</dt>
            <dd>Node.js 20 ou superior (verifique com <code>node --version</code>).</dd>
          </div>
          <div>
            <dt className="kp-muted">Versão</dt>
            <dd>Aguardando publicação pela API</dd>
          </div>
          <div>
            <dt className="kp-muted">Limite diário</dt>
            <dd>{limitText}</dd>
          </div>
        </dl>
        <p className="m-0 text-sm">
          Instalação rápida: extraia o ZIP, abra o terminal na pasta e rode <code>node instalar.mjs ambos</code>.{' '}
          <Link to="/conta/instalacao">Ver passo a passo</Link>.
        </p>
        <div>
          <Button loading={busy} onClick={onDownload}>{buttonLabel(busy, progress, feedback)}</Button>
        </div>
        {busy && (
          <p role="status" className="m-0 text-sm">{progress === 'downloading' ? 'Baixando o arquivo…' : 'Iniciando o download…'}</p>
        )}
        {feedback?.kind === 'success' && (
          <p role="status" aria-live="polite" className="m-0 text-sm">Download concluído: {feedback.filename}</p>
        )}
        {feedback?.kind === 'error' && (
          <p role="alert" className="m-0 text-sm kp-danger">{ERROR_COPY[feedback.reason]}</p>
        )}
        {sha256 ? (
          <Sha256Block sha256={sha256} />
        ) : (
          <p className="m-0 text-sm kp-muted">SHA-256: aguardando publicação pela API.</p>
        )}
      </section>
    );

  const empty = (title: string) => <p className="m-0 text-sm kp-muted">{title}</p>;

  return (
    <>
      <PageHeader title="Downloads" />
      <div className="grid gap-8">
        <section className="grid gap-3" aria-labelledby="dl-cat-a">
          <h2 id="dl-cat-a" className="m-0 text-base font-semibold">A. Arquivo principal</h2>
          {main}
        </section>
        <section className="grid gap-3" aria-labelledby="dl-cat-b">
          <h2 id="dl-cat-b" className="m-0 text-base font-semibold">B. Instalação e configuração</h2>
          {empty('Nenhum arquivo publicado nesta categoria.')}
        </section>
        <section className="grid gap-3" aria-labelledby="dl-cat-c">
          <h2 id="dl-cat-c" className="m-0 text-base font-semibold">C. Documentação</h2>
          {empty('Nenhum arquivo publicado nesta categoria. A documentação (TUTORIAL.md, LICENCA.md e TITULAR.md) vem dentro do arquivo principal.')}
        </section>
        <section className="grid gap-3" aria-labelledby="dl-cat-d">
          <h2 id="dl-cat-d" className="m-0 text-base font-semibold">D. Recursos adicionais</h2>
          {empty('Nenhum arquivo publicado nesta categoria.')}
        </section>
        <section className="grid gap-3" aria-labelledby="dl-updates">
          <h2 id="dl-updates" className="m-0 text-base font-semibold">Atualizações</h2>
          <p className="m-0 text-sm kp-muted">Nenhuma nova versão publicada.</p>
        </section>
        <section className="grid gap-3" aria-labelledby="dl-history">
          <h2 id="dl-history" className="m-0 text-base font-semibold">Histórico de downloads</h2>
          <Copies copies={copies} />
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
  const [progress, setProgress] = useState<DownloadProgress>(null);
  const [feedback, setFeedback] = useState<DownloadFeedback>(null);
  const copies = useRemote(fetchDownloads, token);
  const license = useRemote(fetchLicense, token);

  const navigate = useNavigate();
  const onDownload = async () => {
    setBusy(true);
    setProgress('starting');
    setFeedback(null);
    // Troca para "baixando" quando a resposta chega; o corpo do ZIP é lido depois.
    const trackedFetch: typeof fetch = async (input, init) => {
      const res = await fetch(input, init);
      if (res.ok) setProgress('downloading');
      return res;
    };
    const r = await downloadSetup(token, trackedFetch);
    if (r.ok) {
      saveBlob(r.blob, r.filename);
      setFeedback({ kind: 'success', filename: r.filename });
    } else if (r.reason === 'unauthorized') {
      clearSession();
      navigate('/entrar', { replace: true, state: { notice: 'session' } });
      return;
    } else setFeedback({ kind: 'error', reason: r.reason });
    setProgress(null);
    setBusy(false);
  };

  return (
    <>
      <DownloadsView
        status={status}
        entitlement={entitlement}
        busy={busy}
        progress={progress}
        feedback={feedback}
        onDownload={() => void onDownload()}
        copies={copies}
        license={license}
      />
      <AssistantDock />
    </>
  );
}
