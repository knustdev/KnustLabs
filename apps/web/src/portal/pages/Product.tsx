import { Link } from 'react-router-dom';
import { planName, type Entitlement } from '../../lib/account';
import { PageHeader } from '../components/PageHeader';
import { PortalState } from '../components/PortalState';
import { UnavailableCard } from '../components/UnavailableCard';
import {
  PRODUCT_GROUPS,
  PRODUCT_NAME,
  PRODUCT_OS,
  PRODUCT_PURPOSE,
  PRODUCT_REQUIREMENTS,
  PRODUCT_TOOLS,
  PRODUCT_VERSION,
} from '../content/product';
import { usePortalData, type PortalStatus } from '../usePortalData';
import './Product.css';

export function ProductView({ status, entitlement }: { status: PortalStatus; entitlement: Entitlement | null }) {
  let main;
  if (status === 'loading') main = <PortalState variant="loading" title="Carregando produto" />;
  else if (status === 'unavailable' || !entitlement)
    main = <PortalState variant="unavailable" title="Produto indisponível">Não foi possível verificar sua assinatura agora.</PortalState>;
  else if (!entitlement.active)
    main = <PortalState variant="empty" title="Sem acesso ativo">Não há produto ativo nesta conta.</PortalState>;
  else
    main = (
      <>
        <section className="kp-card ix-lift grid gap-3" aria-labelledby="prod-main">
          <h2 id="prod-main" className="m-0 text-base font-semibold">{PRODUCT_NAME}</h2>
          <p className="m-0 text-sm kp-muted">Plano: {planName(entitlement.planId)}</p>
          <p className="m-0 text-sm">{PRODUCT_PURPOSE}</p>
          <p className="m-0 text-sm kp-muted">Versão: {PRODUCT_VERSION ?? 'definida na entrega'}</p>
          <p className="m-0 text-sm kp-prod-links">
            <Link to="/conta/downloads" className="underline underline-offset-4">Ir para Downloads</Link>
            <Link to="/conta/instalacao" className="underline underline-offset-4">Ver instalação</Link>
          </p>
        </section>
        <section className="grid gap-3" aria-labelledby="prod-included">
          <h2 id="prod-included" className="m-0 text-base font-semibold">O que está incluído no seu acesso</h2>
          <div className="kp-prod-groups">
            {PRODUCT_GROUPS.map((g) => (
              <section key={g.title} className="kp-card kp-prod-group" aria-label={g.title}>
                <h3 className="m-0 text-sm font-semibold">{g.title}</h3>
                <ul className="kp-prod-list">
                  {g.items.map((item) => (
                    <li key={item}>{item}</li>
                  ))}
                </ul>
              </section>
            ))}
          </div>
        </section>
        <section className="grid gap-3" aria-labelledby="prod-req">
          <h2 id="prod-req" className="m-0 text-base font-semibold">Requisitos</h2>
          <ul className="kp-prod-list">
            {PRODUCT_REQUIREMENTS.map((r) => (
              <li key={r}>{r}</li>
            ))}
          </ul>
        </section>
        <section className="grid gap-3" aria-labelledby="prod-tools">
          <h2 id="prod-tools" className="m-0 text-base font-semibold">Integrações e ferramentas</h2>
          <ul className="kp-prod-list">
            {PRODUCT_TOOLS.map((t) => (
              <li key={t}>{t}</li>
            ))}
          </ul>
        </section>
        <section className="grid gap-3" aria-labelledby="prod-os">
          <h2 id="prod-os" className="m-0 text-base font-semibold">Sistemas operacionais</h2>
          <p className="m-0 text-sm kp-muted">{PRODUCT_OS}</p>
        </section>
      </>
    );

  return (
    <>
      <PageHeader title="Meu produto" description="Todos os arquivos, recursos e materiais incluídos na sua assinatura." />
      <div className="grid gap-6">
        {main}
        <section className="grid gap-3" aria-labelledby="prod-extra">
          <h2 id="prod-extra" className="m-0 text-base font-semibold">Materiais complementares</h2>
          <UnavailableCard />
        </section>
        <section className="grid gap-3" aria-labelledby="prod-updates">
          <h2 id="prod-updates" className="m-0 text-base font-semibold">Atualizações</h2>
          <PortalState variant="empty" title="Nenhuma atualização registrada">
            Ainda não há histórico de atualizações para este produto.
          </PortalState>
        </section>
      </div>
    </>
  );
}

export function Product() {
  const { status, entitlement } = usePortalData();
  return <ProductView status={status} entitlement={entitlement} />;
}
