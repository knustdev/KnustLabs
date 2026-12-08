import type { Availability } from '../content/landing';

export function StatusBadge({ status }: { status: Availability | 'indisponivel' }) {
  const available = status === 'disponivel';
  const label = available ? 'Disponível' : status === 'indisponivel' ? 'Indisponível' : 'Em desenvolvimento';
  return (
    <span
      className={`inline-flex items-center gap-1.5 rounded-full border px-2.5 py-0.5 font-mono text-[11px] font-medium tracking-[0.12em] uppercase ${
        available ? 'border-success/50 text-[color:var(--k-badge-ok)]' : 'border-hairline text-muted'
      }`}
    >
      <span aria-hidden="true" className={`h-1.5 w-1.5 rounded-full ${available ? 'bg-[color:var(--k-badge-ok)]' : 'bg-silver'}`} />
      {label}
    </span>
  );
}
