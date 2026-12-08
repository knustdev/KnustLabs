import { Link } from 'react-router-dom';

/** Typographic wordmark. No official logo asset exists yet (see PHASE_02_AUDIT). */
export function Wordmark() {
  return (
    <Link to="/" aria-label="Knust Labs, página inicial" className="group inline-flex items-center gap-3 whitespace-nowrap">
      <span aria-hidden="true" className="h-4 w-px bg-hud/70" />
      <span className="text-sm font-semibold tracking-[0.24em] text-fg uppercase">Knust Labs</span>
      <span className="hidden font-mono text-[11px] tracking-[0.2em] text-muted uppercase sm:inline">AI Setup</span>
    </Link>
  );
}
