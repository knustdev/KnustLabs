import type { Availability } from '../content/landing';
import { Badge } from './Badge';

/** `em-breve`: recurso sem backend ainda. Neutro, sem tom de erro. */
export function StatusBadge({ status }: { status: Availability | 'em-breve' }) {
  const available = status === 'disponivel';
  const label = available ? 'Disponível' : status === 'em-breve' ? 'Em breve' : 'Em desenvolvimento';
  return <Badge tone={available ? 'success' : 'neutral'}>{label}</Badge>;
}
