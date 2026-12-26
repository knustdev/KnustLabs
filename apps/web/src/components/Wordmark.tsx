import { AppLink } from './AppLink';
import { KnustLogo } from './Logo';

export function Wordmark() {
  return (
    <AppLink to="/" aria-label="Knust Labs, página inicial" className="kn-wordmark">
      <KnustLogo />
    </AppLink>
  );
}
