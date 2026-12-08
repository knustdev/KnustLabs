import type { Availability } from '../content/landing';

export function StatusBadge({ status }: { status: Availability }) {
  const available = status === 'disponivel';
  return (
    <span
      className={`inline-flex items-center gap-1.5 rounded-full border px-2.5 py-0.5 text-[11px] font-medium tracking-wide uppercase ${
        available ? 'border-success/40 text-success' : 'border-line text-muted'
      }`}
    >
      <span aria-hidden="true" className={`h-1.5 w-1.5 rounded-full ${available ? 'bg-success' : 'bg-silver'}`} />
      {available ? 'Disponível' : 'Em desenvolvimento'}
    </span>
  );
}
