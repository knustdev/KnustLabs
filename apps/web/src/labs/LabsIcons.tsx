import type { ReactNode } from 'react';
import type { LabsIconName } from '../content/labs';

/** Linear 24px icons, drawn with currentColor. Decorative: always aria-hidden. */
const PATHS: Record<LabsIconName | string, ReactNode> = {
  automacao: (
    <>
      <circle cx="5" cy="6" r="2" />
      <circle cx="19" cy="12" r="2" />
      <circle cx="5" cy="18" r="2" />
      <path d="M7 6h5a3 3 0 0 1 3 3v0M7 18h5a3 3 0 0 0 3-3v0M15 12h2" />
    </>
  ),
  agentes: (
    <>
      <rect x="5" y="7" width="14" height="11" rx="3" />
      <path d="M12 7V4M9 12v1M15 12v1M9.5 16h5" />
    </>
  ),
  software: <path d="M8 8l-4 4 4 4M16 8l4 4-4 4M13.5 6l-3 12" />,
  integracoes: (
    <>
      <path d="M9 3v5M15 3v5M6 8h12v3a6 6 0 0 1-12 0V8zM12 17v4" />
    </>
  ),
};

/** Service slugs reuse the hero icons; web development gets its own. */
PATHS['automatizacao-de-processos'] = PATHS.automacao;
PATHS['agentes-de-ia'] = PATHS.agentes;
PATHS['desenvolvimento-de-software'] = PATHS.software;
PATHS['integracoes-e-apis'] = PATHS.integracoes;
PATHS['automacao-dominio'] = (
  <>
    <rect x="5" y="4" width="14" height="16" rx="2" />
    <path d="M9 9h6M9 13h2M9 16l2 2 4-4" />
  </>
);
PATHS['desenvolvimento-web'] = (
  <>
    <circle cx="12" cy="12" r="8" />
    <path d="M4 12h16M12 4a12 12 0 0 1 0 16M12 4a12 12 0 0 0 0 16" />
  </>
);

export function LabsIcon({ name }: { name: string }) {
  return (
    <svg
      className="lb-icon"
      viewBox="0 0 24 24"
      fill="none"
      stroke="currentColor"
      strokeWidth="1.5"
      strokeLinecap="round"
      strokeLinejoin="round"
      aria-hidden="true"
      focusable="false"
    >
      {PATHS[name]}
    </svg>
  );
}
