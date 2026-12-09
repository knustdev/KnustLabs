import type { Availability } from '../content/landing';
import { Badge } from './Badge';

export function StatusBadge({ status }: { status: Availability | 'indisponivel' }) {
  const available = status === 'disponivel';
  const label = available ? 'Disponível' : status === 'indisponivel' ? 'Indisponível' : 'Em desenvolvimento';
  return <Badge tone={available ? 'success' : 'neutral'}>{label}</Badge>;
}
