import { Link } from 'react-router-dom';

/** Typographic wordmark. No official logo asset exists yet (see PHASE_02_AUDIT). */
export function Wordmark() {
  return (
    <Link to="/" aria-label="Knust Labs, página inicial" className="group inline-flex items-baseline gap-2">
      <span className="font-serif text-xl font-semibold tracking-tight text-fg">Knust Labs</span>
      <span className="hidden text-xs tracking-[0.18em] text-muted uppercase sm:inline">AI Setup</span>
    </Link>
  );
}
