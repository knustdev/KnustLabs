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
  redigitacao: (
    <>
      <rect x="8" y="8" width="12" height="12" rx="2" />
      <path d="M16 8V6a2 2 0 0 0-2-2H6a2 2 0 0 0-2 2v8a2 2 0 0 0 2 2h2" />
    </>
  ),
  'processos-manuais': <path d="M4 12a8 8 0 0 1 14-5l2 2M20 4v5h-5M20 12a8 8 0 0 1-14 5l-2-2M4 20v-5h5" />,
  'fechamentos-demorados': (
    <>
      <circle cx="12" cy="12" r="8" />
      <path d="M12 7v5l3 2" />
    </>
  ),
  'falta-de-integracao': (
    <>
      <rect x="3" y="9" width="6" height="6" rx="1.5" />
      <rect x="15" y="9" width="6" height="6" rx="1.5" />
      <path d="M10.5 12h.5M13 12h.5" />
    </>
  ),
  'documentos-manuais': (
    <>
      <path d="M7 3h7l4 4v14H7z" />
      <path d="M14 3v4h4M10 12h5M10 16h5" />
    </>
  ),
  'informacoes-dispersas': (
    <>
      <circle cx="6" cy="6" r="1.5" />
      <circle cx="18" cy="8" r="1.5" />
      <circle cx="9" cy="17" r="1.5" />
      <circle cx="19" cy="18" r="1.5" />
      <circle cx="13" cy="11" r="1.5" />
    </>
  ),
  'ferramentas-inadequadas': <path d="M14 6a4 4 0 0 0 5 5l-9 9a2.5 2.5 0 0 1-3.5-3.5l9-9A4 4 0 0 0 14 6z" />,
};

/** Service slugs reuse the hero icons; web development gets its own. */
PATHS['automatizacao-de-processos'] = PATHS.automacao;
PATHS['agentes-de-ia'] = PATHS.agentes;
PATHS['desenvolvimento-de-software'] = PATHS.software;
PATHS['integracoes-e-apis'] = PATHS.integracoes;
PATHS['desenvolvimento-web'] = (
  <>
    <circle cx="12" cy="12" r="8" />
    <path d="M4 12h16M12 4a12 12 0 0 1 0 16M12 4a12 12 0 0 0 0 16" />
  </>
);

/** Differentials. */
PATHS['escopo-alinhado'] = (
  <>
    <circle cx="12" cy="12" r="8" />
    <circle cx="12" cy="12" r="3" />
    <path d="M12 2v3M12 19v3M2 12h3M19 12h3" />
  </>
);
PATHS['solucoes-personalizadas'] = <path d="M4 7h10M18 7h2M4 17h2M10 17h10M14 4v6M6 14v6" />;
PATHS['validacao-funcional'] = (
  <>
    <circle cx="12" cy="12" r="8" />
    <path d="M8.5 12.5l2.5 2.5 4.5-5" />
  </>
);
PATHS['seguranca-na-arquitetura'] = (
  <>
    <path d="M12 3l7 3v5c0 4.5-3 8-7 10-4-2-7-5.5-7-10V6z" />
    <path d="M9.5 12l2 2 3-3.5" />
  </>
);
PATHS.documentacao = (
  <>
    <path d="M5 4h10a3 3 0 0 1 3 3v13H8a3 3 0 0 1-3-3z" />
    <path d="M9 9h6M9 13h6" />
  </>
);
PATHS.comunicacao = (
  <>
    <path d="M4 5h16v11H9l-5 4z" />
    <path d="M8 10h8" />
  </>
);
PATHS['arquitetura-evolutiva'] = <path d="M4 20h4v-4h4v-4h4V8h4M4 20V4M20 8V4h-4" />;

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
