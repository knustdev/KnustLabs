import { Link } from 'react-router-dom';
import { planName, type Entitlement } from '../../lib/account';
import { PageHeader } from '../components/PageHeader';
import { PortalState } from '../components/PortalState';
import { UnavailableCard } from '../components/UnavailableCard';
import { usePortalData, type PortalStatus } from '../usePortalData';

export function ProductView({ status, entitlement }: { status: PortalStatus; entitlement: Entitlement | null }) {
  let main;
  if (status === 'loading') main = <PortalState variant="loading" title="Carregando produto" />;
  else if (status === 'unavailable' || !entitlement)
    main = <PortalState variant="unavailable" title="Produto indisponível">Não foi possível verificar sua assinatura agora.</PortalState>;
  else if (!entitlement.active)
    main = <PortalState variant="empty" title="Sem acesso ativo">Não há produto ativo nesta conta.</PortalState>;
  else
    main = (
      <section className="grid gap-3 rounded-lg border border-line bg-surface p-5" aria-labelledby="prod-main">
        <h2 id="prod-main" className="m-0 text-base font-semibold">Knust AI Setup</h2>
        <p className="m-0 text-sm" style={{ color: 'var(--k-text-muted)' }}>Plano: {planName(entitlement.planId)}</p>
        <p className="m-0 text-sm">
          <Link to="/conta/downloads" className="underline underline-offset-4">Ir para Downloads</Link>
        </p>
      </section>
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
          <UnavailableCard />
        </section>
      </div>
    </>
  );
}

export function Product() {
  const { status, entitlement } = usePortalData();
  return <ProductView status={status} entitlement={entitlement} />;
}
