import type { ReactNode } from 'react';
import { Link } from 'react-router-dom';
import { planName, type Entitlement } from '../../lib/account';
import { Disclosure } from '../../components/Disclosure';
import { DataList } from '../../components/DataList';
import { Table } from '../../components/Table';
import { Tabs, type TabItem } from '../../components/Tabs';
import { Callout, type CalloutTone } from '../components/Callout';
import { PageHeader } from '../components/PageHeader';
import { PortalState } from '../components/PortalState';
import { RemoteFallback } from '../components/RemoteFallback';
import { UnavailableCard } from '../components/UnavailableCard';
import { ErrorState } from '../../components/ErrorState';
import { usePortalData, type PortalData } from '../usePortalData';
import { UNDO_TEXT } from '../content/install';
import {
  PRODUCT_GROUPS,
  PRODUCT_INSTALL_FLAGS,
  PRODUCT_NAME,
  PRODUCT_OS,
  PRODUCT_PURPOSE,
  PRODUCT_REQUIREMENTS,
  PRODUCT_TOOLS,
  PRODUCT_VERSION,
} from '../content/product';
import { AGENTS, REQUESTS, SKILLS } from '../content/tutorials';
import type { PortalStatus } from '../usePortalData';
import './Product.css';

const group = (title: string) => PRODUCT_GROUPS.find((g) => g.title === title)?.items ?? [];

function TabHead({ title, children }: { title: string; children: ReactNode }) {
  return (
    <header className="kp-prod-head">
      <h2 className="m-0 type-card">{title}</h2>
      <p className="m-0 type-desc kp-muted">{children}</p>
    </header>
  );
}

function Items({ items, tone }: { items: readonly string[]; tone: CalloutTone }) {
  return (
    <div className="kp-prod-stack">
      {items.map((item) => (
        <Callout key={item} tone={tone}>
          {item}
        </Callout>
      ))}
    </div>
  );
}

function ItemList({ items }: { items: readonly string[] }) {
  return (
    <ul className="kp-prod-list">
      {items.map((item) => (
        <li key={item}>{item}</li>
      ))}
    </ul>
  );
}

function productTabs(plan: string): TabItem[] {
  return [
    {
      id: 'visao',
      label: 'Visão geral',
      content: (
        <div className="kp-prod-panel">
          <TabHead title="Visão geral">Resumo do que está disponível com a sua assinatura.</TabHead>
          <DataList
            items={[
              { label: 'Produto', value: PRODUCT_NAME },
              { label: 'Plano', value: plan },
              { label: 'Versão', value: PRODUCT_VERSION ?? 'definida na entrega' },
              { label: 'Finalidade', value: PRODUCT_PURPOSE },
            ]}
          />
          <div className="kp-prod-links">
            <Link to="/conta/downloads" className="underline underline-offset-4">Ir para Downloads</Link>
            <Link to="/conta/instalacao" className="underline underline-offset-4">Ver instalação</Link>
          </div>
        </div>
      ),
    },
    {
      id: 'incluido',
      label: 'Incluído',
      content: (
        <div className="kp-prod-panel">
          <TabHead title="O que está incluído no seu acesso">Todos os grupos entregues no pacote.</TabHead>
          <div className="kp-prod-groups">
            {PRODUCT_GROUPS.map((g) => (
              <section key={g.title} className="kp-surface kp-surface--secondary kp-prod-group" aria-label={g.title}>
                <h3 className="m-0 type-label">{g.title}</h3>
                <ItemList items={g.items} />
              </section>
            ))}
          </div>
        </div>
      ),
    },
    {
      id: 'funcionalidades',
      label: 'Funcionalidades',
      content: (
        <div className="kp-prod-panel">
          <TabHead title="Funcionalidades">Frases que você pode usar. O roteador escolhe a skill ou o agente sozinho.</TabHead>
          <Table
            caption="Pedidos e quem atende"
            columns={[
              { key: 'pedido', header: 'Pedido', render: (r) => r[0] },
              { key: 'atende', header: 'Quem atende', render: (r) => r[1] },
            ]}
            rows={REQUESTS}
            getRowKey={(r) => r[0]}
          />
          <Callout tone="tip">Não precisa citar skill nem agente. Descreva o que você quer.</Callout>
        </div>
      ),
    },
    {
      id: 'agentes',
      label: 'Agentes',
      content: (
        <div className="kp-prod-panel">
          <TabHead title="Agentes">Cada agente cuida de um papel da entrega. Abra um item para ver o que ele faz.</TabHead>
          <Disclosure
            multiple
            items={AGENTS.map((a) => ({ id: a.name, title: <code>{a.name}</code>, content: a.description }))}
          />
        </div>
      ),
    },
    {
      id: 'skills',
      label: 'Skills',
      content: (
        <div className="kp-prod-panel">
          <TabHead title="Skills">Fluxos prontos para pedidos comuns. Abra um item para ver quando usar.</TabHead>
          <Disclosure
            multiple
            items={SKILLS.map((s) => ({ id: s.name, title: <code>{s.name}</code>, content: s.description }))}
          />
        </div>
      ),
    },
    {
      id: 'regras',
      label: 'Regras e rubricas',
      content: (
        <div className="kp-prod-panel">
          <TabHead title="Regras e rubricas">Regras valem em todo projeto. Rubricas avaliam o resultado de cada tipo de tarefa.</TabHead>
          <Items items={group('Regras e rubricas')} tone="technical" />
        </div>
      ),
    },
    {
      id: 'roteador',
      label: 'Roteador de modelos',
      content: (
        <div className="kp-prod-panel">
          <TabHead title="Roteador de modelos">Decide a skill, o agente e o modelo de cada pedido.</TabHead>
          <Items items={group('Roteador e modelos')} tone="info" />
        </div>
      ),
    },
    {
      id: 'cerebro',
      label: 'Segundo cérebro',
      content: (
        <div className="kp-prod-panel">
          <TabHead title="Segundo cérebro">Memória de longo prazo do projeto, no Obsidian.</TabHead>
          <Items items={group('Segundo cérebro')} tone="tip" />
        </div>
      ),
    },
    {
      id: 'monitor',
      label: 'Monitor de limites',
      content: (
        <div className="kp-prod-panel">
          <TabHead title="Monitor de limites">Acompanha o uso de Claude Code e Codex.</TabHead>
          <Items items={group('Monitor de limites')} tone="notice" />
        </div>
      ),
    },
    {
      id: 'instalador',
      label: 'Instalador',
      content: (
        <div className="kp-prod-panel">
          <TabHead title="Instalador">
            Instala o setup para Claude Code, Codex ou ambos. O passo a passo completo está em{' '}
            <Link to="/conta/instalacao" className="underline underline-offset-4">Instalação</Link>.
          </TabHead>
          <Items items={group('Instalador')} tone="info" />
          <h3 className="m-0 type-label">Opções de linha de comando</h3>
          <DataList items={PRODUCT_INSTALL_FLAGS.map((f) => ({ label: <code>{f.flag}</code>, value: f.description }))} />
          <Callout tone="instruction" title="Desfazer alterações">{UNDO_TEXT}</Callout>
        </div>
      ),
    },
    {
      id: 'compatibilidade',
      label: 'Compatibilidade',
      content: (
        <div className="kp-prod-panel">
          <TabHead title="Compatibilidade">Ferramentas e sistemas com os quais o pacote funciona.</TabHead>
          <ItemList items={PRODUCT_TOOLS} />
          <Callout tone="info">{PRODUCT_OS}</Callout>
        </div>
      ),
    },
    {
      id: 'requisitos',
      label: 'Requisitos técnicos',
      content: (
        <div className="kp-prod-panel">
          <TabHead title="Requisitos técnicos">Confirme cada item antes de instalar.</TabHead>
          <ItemList items={PRODUCT_REQUIREMENTS} />
          <Callout tone="technical">Para conferir a versão do Node.js: <code>node --version</code></Callout>
        </div>
      ),
    },
    {
      id: 'historico',
      label: 'Histórico de versões',
      content: (
        <div className="kp-prod-panel">
          <TabHead title="Histórico de versões">Versões publicadas do produto.</TabHead>
          <DataList items={[{ label: 'Versão atual', value: PRODUCT_VERSION ?? 'Nenhuma publicada' }]} />
          <PortalState variant="empty" title="Nenhuma versão publicada">
            O pacote não declara número de versão, então ainda não há histórico para mostrar.
          </PortalState>
        </div>
      ),
    },
  ];
}

export function ProductView({
  status,
  entitlement,
  entitlementError = null,
  onRetry,
}: {
  status: PortalStatus;
  entitlement: Entitlement | null;
  entitlementError?: PortalData['entitlementError'];
  onRetry?: () => void;
}) {
  let main;
  if (status === 'loading') main = <PortalState variant="loading" title="Carregando produto" />;
  else if (status === 'unavailable' || !entitlement)
    main = entitlementError ? (
      <RemoteFallback remote={entitlementError} title="Produto" errorTitle="Não foi possível carregar o produto" onRetry={onRetry} />
    ) : (
      <ErrorState title="Não foi possível carregar o produto" message="Não foi possível verificar sua assinatura agora." />
    );
  else if (!entitlement.active)
    main = <PortalState variant="empty" title="Sem acesso ativo">Não há produto ativo nesta conta.</PortalState>;
  else
    main = (
      <div className="kp-prod-tabs">
        <Tabs tabs={productTabs(planName(entitlement.planId))} label="Seções do produto" />
      </div>
    );

  return (
    <>
      <PageHeader title="Meu produto" description="Todos os arquivos, recursos e materiais incluídos na sua assinatura." />
      <div className="grid gap-6">
        {main}
        <section className="grid gap-3" aria-labelledby="prod-extra">
          <h2 id="prod-extra" className="m-0 type-card">Materiais complementares</h2>
          <UnavailableCard />
        </section>
      </div>
    </>
  );
}

export function Product() {
  const { status, entitlement, entitlementError, retry } = usePortalData();
  return <ProductView status={status} entitlement={entitlement} entitlementError={entitlementError} onRetry={retry} />;
}
