import { PageHeader } from '../components/PageHeader';
import { UnavailableCard } from '../components/UnavailableCard';

export function Tutorials() {
  return (
    <>
      <PageHeader
        title="Central de aprendizagem"
        description="Aprenda a configurar seu ambiente e aproveite todos os recursos do Knust AI Setup."
      />
      <UnavailableCard title="Nenhum tutorial publicado ainda" description="Ainda não há conteúdo publicado nesta área." />
    </>
  );
}
