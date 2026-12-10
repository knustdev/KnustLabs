import { Link } from 'react-router-dom';
import { KnustLogo } from './Logo';

export function Wordmark() {
  return (
    <Link to="/" aria-label="Knust Labs, página inicial" className="kn-wordmark">
      <KnustLogo />
    </Link>
  );
}
