import { PageHeader } from '../components/PageHeader';
import { UnavailableCard } from '../components/UnavailableCard';

export function Support() {
  return (
    <>
      <PageHeader title="Suporte" description="Ajuda com a sua conta e com o Knust AI Setup." />
      <UnavailableCard
        title="Solicitações de suporte"
        description="Abrir e consultar solicitações ainda não está disponível nesta área. Esta página não envia mensagens."
      />
    </>
  );
}
