import { Link } from 'react-router-dom';

/** Typographic wordmark. No official logo asset exists yet (see PHASE_02_AUDIT). */
export function Wordmark() {
  return (
    <Link to="/" aria-label="Knust Labs, página inicial" className="kn-wordmark">
      <span className="kn-wordmark-mark" aria-hidden="true"><i /><i /><i /></span>
      <span>Knust Labs</span>
    </Link>
  );
}
