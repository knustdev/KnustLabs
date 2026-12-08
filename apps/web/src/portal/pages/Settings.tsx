import { Button } from '../../components/Button';
import { PageHeader } from '../components/PageHeader';
import { UnavailableCard } from '../components/UnavailableCard';
import { usePortalData } from '../usePortalData';

export function Settings() {
  const { logout } = usePortalData();
  return (
    <>
      <PageHeader title="Configurações" description="Dados da conta e sessão." />
      <section className="kp-card" aria-label="Conta">
        <dl className="grid gap-3 text-sm sm:grid-cols-[max-content_1fr] sm:gap-x-6">
          <dt className="text-muted">E-mail</dt>
          <dd className="text-fg">Indisponível nesta sessão</dd>
        </dl>
        <div className="mt-6 flex flex-wrap gap-3">
          <Button variant="secondary" onClick={logout}>
            Sair
          </Button>
        </div>
      </section>
      <UnavailableCard title="Alterar senha" />
      <UnavailableCard title="Notificações" />
      <UnavailableCard title="Sessões ativas" />
    </>
  );
}
