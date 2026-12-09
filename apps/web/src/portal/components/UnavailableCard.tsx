import { StatusBadge } from '../../components/StatusBadge';
import { PortalState } from './PortalState';
import './components.css';

export function UnavailableCard({
  title = 'Em preparação',
  description = 'Este recurso ainda não está disponível. Não há data definida para liberação.',
}: {
  title?: string;
  description?: string;
}) {
  return (
    <div className="kp-unavailable">
      <StatusBadge status="indisponivel" />
      <PortalState variant="unavailable" title={title}>
        <p>{description}</p>
      </PortalState>
    </div>
  );
}
