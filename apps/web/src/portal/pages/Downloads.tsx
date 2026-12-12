import { useState, type ReactNode } from 'react';
import { Link, useNavigate } from 'react-router-dom';
import { clearSession } from '../../lib/auth';
import { Badge } from '../../components/Badge';
import { Button } from '../../components/Button';
import { Field } from '../../components/Field';
import { Tabs } from '../../components/Tabs';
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
import { useToast } from '../components/Toast';
import { useCopy } from '../useCopy';
import { usePortalData, type PortalData, type PortalStatus } from '../usePortalData';
import { canRetry, RemoteFallback, remoteMessage } from '../components/RemoteFallback';
import { ErrorState } from '../../components/ErrorState';
import { useRemote, type Remote } from '../useRemote';
import './Downloads.css';

/** SHA-256 vem da API quando publicado; opcional até lá. */
type Copy = DownloadCopy & { sha256?: string };
export type DownloadFeedback = { kind: 'success'; filename: string } | { kind: 'error'; reason: DownloadFailure } | null;
export type DownloadProgress = 'starting' | 'downloading' | null;

export const LIMIT_NOTICE = 'Limite de 5 cópias por dia.';
export const NOT_INFORMED = 'Não informado';
export const HISTORY_LIMIT = 50;
const SHA256 = /^[a-f0-9]{64}$/i;

const ERROR_COPY: Record<DownloadFailure, string> = {
  unauthorized: 'Sua sessão expirou. Entre novamente para baixar.',
  no_access: 'Sua conta não tem acesso ativo ao Setup.',
  limit: 'Você atingiu o limite de 5 cópias por dia. Tente novamente amanhã.',
  unavailable: 'O servidor de download não respondeu. Tente novamente em instantes.',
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

export type CategoryId = 'principal' | 'instaladores' | 'documentacao' | 'recursos';
export type SortKey = 'recent' | 'oldest' | 'id' | 'plan';

const EMPTY_CATEGORY = 'Nenhum arquivo publicado nesta categoria.';
const CATEGORIES: { id: CategoryId; number: string; title: string; description: string; surface: string; empty: string }[] = [
  { id: 'principal', number: '01', title: 'Pacote principal', description: 'O arquivo completo do Setup, personalizado para a sua conta.', surface: 'kp-surface--notice', empty: EMPTY_CATEGORY },
  { id: 'instaladores', number: '02', title: 'Instaladores e scripts', description: 'Instaladores e scripts avulsos de instalação e configuração.', surface: 'kp-surface--instruction', empty: EMPTY_CATEGORY },
  {
    id: 'documentacao',
    number: '03',
    title: 'Documentação',
    description: 'Guias, licença e materiais de consulta.',
    surface: 'kp-surface--secondary',
    empty: `${EMPTY_CATEGORY} A documentação (TUTORIAL.md, LICENCA.md e TITULAR.md) vem dentro do pacote principal.`,
  },
  { id: 'recursos', number: '04', title: 'Recursos adicionais', description: 'Materiais complementares opcionais.', surface: 'kp-surface--help', empty: EMPTY_CATEGORY },
];

interface CatalogItem {
  id: string;
  category: CategoryId;
  name: string;
  type: string;
  description: string;
  purpose: string;
  version: string | null;
  size: string | null;
  date: string | null;
  compatibility: string;
}

/** Só arquivos realmente publicados. Campos que a API ainda não envia ficam null ("não informado"). */
const CATALOG: CatalogItem[] = [
  {
    id: 'setup',
    category: 'principal',
    name: 'Knust AI Setup — cópia personalizada',
    type: 'ZIP',
    description:
      'Pastas claude/ e codex/ (configurações e monitor de limites), compartilhado/ (roteador e segundo cérebro) e nucleo/ (agentes, regras, rubricas e skills). Inclui instalar.mjs e a documentação: TUTORIAL.md, LICENCA.md e TITULAR.md.',
    purpose: 'Instalar o conjunto de IA do Knust no Claude Code e no Codex, já personalizado para a sua conta.',
    version: null,
    size: null,
    date: null,
    compatibility: 'Node.js 20 ou superior (verifique com node --version); Claude Code e Codex.',
  },
];

const SORT_LABEL: Record<SortKey, string> = { recent: 'Mais recentes', oldest: 'Mais antigos', id: 'ID ou nome (A–Z)', plan: 'Plano' };

function matches(q: string, ...parts: (string | null | undefined)[]): boolean {
  return !q || parts.some((p) => p?.toLowerCase().includes(q));
}

function sortCopies(list: Copy[], sort: SortKey): Copy[] {
  const out = [...list];
  if (sort === 'recent') out.sort((a, b) => b.createdAt.localeCompare(a.createdAt));
  else if (sort === 'oldest') out.sort((a, b) => a.createdAt.localeCompare(b.createdAt));
  else if (sort === 'id') out.sort((a, b) => a.id.localeCompare(b.id));
  else out.sort((a, b) => planName(a.planId).localeCompare(planName(b.planId)) || b.createdAt.localeCompare(a.createdAt));
  return out;
}

/** Últimas 50 cópias, filtradas por busca/categoria e ordenadas. Histórico pertence à categoria 01. */
export function historyRows(data: Copy[], q: string, category: 'all' | CategoryId, sort: SortKey): Copy[] {
  if (category !== 'all' && category !== 'principal') return [];
  const recent = sortCopies(data, 'recent').slice(0, HISTORY_LIMIT);
  return sortCopies(
    recent.filter((c) => matches(q, c.id, planName(c.planId), formatDate(c.createdAt))),
    sort,
  );
}

function Copies({ copies, rows }: { copies: Remote<Copy[]> & { retry?: () => void }; rows: Copy[] }) {
  if (copies.status === 'loading') return <PortalState variant="loading" title="Carregando histórico" />;
  if (copies.status !== 'ready') return <RemoteFallback remote={copies} title="Histórico de downloads" onRetry={copies.retry} />;
  if (copies.data.length === 0) return <PortalState variant="empty" title="Nenhum download realizado ainda" />;
  if (rows.length === 0)
    return <PortalState variant="empty" title="Nenhum resultado encontrado">Ajuste a busca ou o filtro de categoria.</PortalState>;
  return (
    <div className="grid gap-2">
      <p className="m-0 type-desc kp-muted">Exibindo as últimas {HISTORY_LIMIT} cópias geradas pela sua conta.</p>
      <div className="overflow-x-auto kp-card">
        <table className="w-full text-left type-desc">
          <caption className="sr-only">Downloads do Setup realizados pela sua conta</caption>
          <thead>
            <tr className="text-muted">
              <th scope="col" className="py-2 pr-4 font-medium">ID da cópia</th>
              <th scope="col" className="py-2 pr-4 font-medium">Plano</th>
              <th scope="col" className="py-2 font-medium">Data</th>
            </tr>
          </thead>
          <tbody>
            {rows.map((c) => (
              <tr key={c.id} className="border-t border-hairline">
                <td className="py-2 pr-4"><code>{c.id}</code></td>
                <td className="py-2 pr-4">{planName(c.planId)}</td>
                <td className="py-2">{formatDate(c.createdAt) ?? '—'}</td>
              </tr>
            ))}
          </tbody>
        </table>
      </div>
    </div>
  );
}

/** SHA-256 da cópia mais recente que o API publicou (valida o formato antes de exibir). */
function latestSha256(copies: Remote<Copy[]>): string | null {
  if (copies.status !== 'ready') return null;
  const latest = copies.data
    .filter((c) => c.sha256 && SHA256.test(c.sha256))
    .sort((a, b) => b.createdAt.localeCompare(a.createdAt))[0];
  return latest?.sha256 ?? null;
}

function Sha256Block({ sha256 }: { sha256: string }) {
  const { status, copy } = useCopy();
  const toast = useToast();
  const onCopy = async () => {
    const ok = await copy(sha256);
    toast?.show(ok ? 'SHA-256 copiado.' : 'Não foi possível copiar o SHA-256.', ok ? 'info' : 'error');
  };
  return (
    <div className="kp-dl-sha grid gap-2">
      <p className="m-0 type-desc"><span className="kp-muted">SHA-256:</span> <code className="kp-dl-hash">{sha256}</code></p>
      <div>
        <Button variant="secondary" size="md" onClick={() => void onCopy()}>Copiar SHA-256</Button>
      </div>
      <p role="status" aria-live="polite" className="m-0 type-desc">
        {status === 'copied' && 'SHA-256 copiado.'}
        {status === 'failed' && 'Não foi possível copiar. Selecione o valor e copie manualmente.'}
      </p>
      <p className="m-0 type-desc kp-muted">Para verificar a integridade do arquivo baixado:</p>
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
  entitlementError = null,
  onRetry,
  busy = false,
  progress = null,
  feedback = null,
  onDownload,
  copies = { status: 'loading' },
  license = { status: 'loading' },
}: {
  status: PortalStatus;
  entitlement: Entitlement | null;
  entitlementError?: PortalData['entitlementError'];
  onRetry?: () => void;
  busy?: boolean;
  progress?: DownloadProgress;
  feedback?: DownloadFeedback;
  onDownload: () => void;
  copies?: Remote<Copy[]>;
  license?: Remote<LicenseInfo>;
}) {
  const [query, setQuery] = useState('');
  const [category, setCategory] = useState<'all' | CategoryId>('all');
  const [sort, setSort] = useState<SortKey>('recent');
  const sha256 = latestSha256(copies);
  const limitText =
    license.status === 'ready'
      ? `Cópias nas últimas 24 h: ${license.data.downloadsLast24h} de ${license.data.downloadsPerDay}.`
      : LIMIT_NOTICE;
  const q = query.trim().toLowerCase();
  const hasAccess = status === 'ready' && !!entitlement?.active;

  const items = hasAccess
    ? CATALOG.filter(
        (i) => (category === 'all' || i.category === category) && matches(q, i.name, i.type, i.description, i.purpose, i.compatibility),
      ).sort((a, b) => (sort === 'id' || sort === 'plan' ? a.name.localeCompare(b.name) : 0))
    : [];
  const rows = copies.status === 'ready' ? historyRows(copies.data, q, category, sort) : [];

  const renderItem = (item: CatalogItem) => (
    <article key={item.id} className="kp-dl-main kp-surface kp-surface--main grid gap-4" aria-labelledby={`dl-item-${item.id}`}>
      <div className="kp-dl-head">
        {ZIP_ICON}
        <div className="grid gap-1">
          <h3 id={`dl-item-${item.id}`} className="m-0 type-card">{item.name}</h3>
          <p className="m-0 type-desc kp-muted">Formato: {item.type}</p>
        </div>
      </div>
      <dl className="kp-dl-facts m-0">
        <div><dt className="kp-muted">Descrição</dt><dd>{item.description}</dd></div>
        <div><dt className="kp-muted">Finalidade</dt><dd>{item.purpose}</dd></div>
        <div><dt className="kp-muted">Compatibilidade</dt><dd>{item.compatibility}</dd></div>
        <div><dt className="kp-muted">Versão</dt><dd>{item.version ?? NOT_INFORMED}</dd></div>
        <div><dt className="kp-muted">Tamanho</dt><dd>{item.size ?? NOT_INFORMED}</dd></div>
        <div><dt className="kp-muted">Data de publicação</dt><dd>{(item.date && formatDate(item.date)) || NOT_INFORMED}</dd></div>
        <div><dt className="kp-muted">Limite diário</dt><dd>{limitText}</dd></div>
      </dl>
      <p className="m-0 type-desc">
        Instalação rápida: extraia o ZIP, abra o terminal na pasta e rode <code>node instalar.mjs ambos</code>.{' '}
        <Link to="/conta/instalacao">Ver passo a passo</Link>.
      </p>
      <div>
        <Button loading={busy} onClick={onDownload}>{buttonLabel(busy, progress, feedback)}</Button>
      </div>
      {busy && (
        <p role="status" className="m-0 type-desc">{progress === 'downloading' ? 'Baixando o arquivo…' : 'Iniciando o download…'}</p>
      )}
      {feedback?.kind === 'success' && (
        <p role="status" aria-live="polite" className="m-0 type-desc">Download concluído: {feedback.filename}</p>
      )}
      {feedback?.kind === 'error' && (
        <p role="alert" className="m-0 type-desc kp-danger">{ERROR_COPY[feedback.reason]}</p>
      )}
      {sha256 ? (
        <Sha256Block sha256={sha256} />
      ) : (
        <p className="m-0 type-desc kp-muted">SHA-256: aguardando publicação pela API.</p>
      )}
    </article>
  );

  const categoryEmpty = (c: (typeof CATEGORIES)[number]): ReactNode => {
    if (status === 'loading') return <PortalState variant="loading" title="Carregando downloads" />;
    if (status === 'unavailable' || !entitlement)
      return (
        <ErrorState
          title="Não foi possível verificar seu acesso"
          message={entitlementError ? remoteMessage(entitlementError) : 'Tente novamente em instantes.'}
          onRetry={entitlementError && canRetry(entitlementError) ? onRetry : undefined}
        />
      );
    if (!entitlement.active)
      return <PortalState variant="empty" title="Sem acesso ativo">Os downloads ficam disponíveis com uma assinatura ou licença ativa.</PortalState>;
    if (CATALOG.some((i) => i.category === c.id) && (q || (category !== 'all' && category !== c.id)))
      return <p className="m-0 type-desc kp-muted">Nenhum arquivo encontrado para a busca ou o filtro atual.</p>;
    return <p className="m-0 type-desc kp-muted">{c.empty}</p>;
  };

  const tabs = CATEGORIES.map((c) => {
    const list = items.filter((i) => i.category === c.id);
    return {
      id: c.id,
      label: (
        <>
          {c.number} {c.title} <Badge tone="signal" className="kp-dl-count">{list.length}</Badge>
        </>
      ),
      content: (
        <section className={`kp-dl-cat kp-surface ${c.surface} grid gap-3`} aria-labelledby={`dl-cat-${c.id}`}>
          <div className="grid gap-1">
            <h2 id={`dl-cat-${c.id}`} className="m-0 type-card">{c.number}. {c.title}</h2>
            <p className="m-0 type-desc kp-muted">{c.description}</p>
          </div>
          {list.length > 0 ? list.map(renderItem) : categoryEmpty(c)}
        </section>
      ),
    };
  });

  return (
    <>
      <PageHeader title="Downloads" description="Central de entregáveis: pacote principal, instaladores, documentação e recursos da sua conta." />
      <div className="grid gap-8">
        <div className="kp-dl-toolbar" role="search" aria-label="Buscar e filtrar arquivos e cópias">
          <Field
            label="Buscar"
            type="search"
            value={query}
            onChange={(e) => setQuery(e.target.value)}
            placeholder="Nome, tipo, ID da cópia, plano ou data"
          />
          <label className="kp-dl-select">
            <span className="ui-field-label">Categoria</span>
            <select value={category} onChange={(e) => setCategory(e.target.value as 'all' | CategoryId)}>
              <option value="all">Todas as categorias</option>
              {CATEGORIES.map((c) => (
                <option key={c.id} value={c.id}>{c.number} {c.title}</option>
              ))}
            </select>
          </label>
          <label className="kp-dl-select">
            <span className="ui-field-label">Ordenar por</span>
            <select value={sort} onChange={(e) => setSort(e.target.value as SortKey)}>
              {(Object.keys(SORT_LABEL) as SortKey[]).map((k) => (
                <option key={k} value={k}>{SORT_LABEL[k]}</option>
              ))}
            </select>
          </label>
        </div>
        <Tabs label="Categorias de arquivos" tabs={tabs} />
        <section className="grid gap-3" aria-labelledby="dl-updates">
          <h2 id="dl-updates" className="m-0 type-card">Atualizações</h2>
          <p className="m-0 type-desc kp-muted">Nenhuma nova versão publicada.</p>
        </section>
        <section className="grid gap-3" aria-labelledby="dl-history">
          <h2 id="dl-history" className="m-0 type-card">Histórico de downloads</h2>
          <Copies copies={copies} rows={rows} />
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
  const { token, status, entitlement, entitlementError, retry } = usePortalData();
  const [busy, setBusy] = useState(false);
  const [progress, setProgress] = useState<DownloadProgress>(null);
  const [feedback, setFeedback] = useState<DownloadFeedback>(null);
  const copies = useRemote(fetchDownloads, token);
  const license = useRemote(fetchLicense, token);
  const toast = useToast();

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
      toast?.show(`Download iniciado: ${r.filename}`);
    } else if (r.reason === 'unauthorized') {
      clearSession();
      navigate('/entrar', { replace: true, state: { notice: 'session' } });
      return;
    } else {
      setFeedback({ kind: 'error', reason: r.reason });
      toast?.show(ERROR_COPY[r.reason], 'error');
    }
    setProgress(null);
    setBusy(false);
  };

  return (
    <>
      <DownloadsView
        status={status}
        entitlement={entitlement}
        entitlementError={entitlementError}
        onRetry={retry}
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
