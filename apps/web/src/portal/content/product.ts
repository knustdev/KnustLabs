// Fonte: pasta do pacote entregue ao cliente (Setup Knust).
// Conferido em: TUTORIAL.md (seções 1, 3, 4, 5 e 6), nucleo/agentes/ (8 arquivos),
// nucleo/skills/ (8 pastas), nucleo/regras.md, nucleo/rubricas/ (4 arquivos),
// compartilhado/roteador-knust.mjs, compartilhado/segundo-cerebro/, compartilhado/cofre-modelo/,
// claude/monitor-limites/, codex/monitor-limites/, instalar.mjs.
// O pacote não tem arquivo de versão: PRODUCT_VERSION fica null até a entrega definir um número.
// Atualize este arquivo quando o pacote de origem mudar.

export interface ProductGroup {
  title: string;
  items: string[];
}

/** Nome exibido no portal. A pasta do pacote e o TUTORIAL usam "Setup Knust". */
export const PRODUCT_NAME = 'Knust AI Setup';

export const PRODUCT_PURPOSE =
  'Ambiente completo para o Claude Code e o Codex, independente de qualquer outro kit. Entrega agentes, skills, regras e memória de longo prazo para desenvolvimento assistido por IA.';

/** Null: o pacote não declara versão. */
export const PRODUCT_VERSION: string | null = null;

export const PRODUCT_GROUPS: ProductGroup[] = [
  {
    title: 'Agentes',
    items: [
      'knust-organizer',
      'knust-implementer',
      'knust-implementer-plus',
      'knust-qa-runner',
      'knust-slice-reviewer',
      'knust-code-reviewer',
      'knust-security-reviewer',
      'knust-promoter',
    ],
  },
  {
    title: 'Skills',
    items: [
      'knust-entrega',
      'knust-grill',
      'knust-to-prd',
      'knust-to-issues',
      'knust-triage',
      'knust-two-axis-review',
      'knust-setup-pipeline',
      'knust-learning',
    ],
  },
  {
    title: 'Regras e rubricas',
    items: [
      'Regras: código enxuto, segurança, ações externas, custo, banco de dados, documentação e fechamento com nota.',
      'Rubricas: correção de bug, feature, refactor e code review.',
    ],
  },
  {
    title: 'Roteador e modelos',
    items: [
      'Escolhe sozinho a skill, o agente e o modelo de cada pedido.',
      'Sessão principal em modelo econômico, com modelo próprio para cada papel.',
    ],
  },
  {
    title: 'Segundo cérebro',
    items: [
      'Memória de longo prazo no Obsidian, lida e gravada automaticamente.',
      'Modelo de cofre com pastas por assunto e templates de nota.',
    ],
  },
  {
    title: 'Ponte',
    items: ['Ponte entre Codex e Claude Code.'],
  },
  {
    title: 'Monitor de limites',
    items: ['Monitor de limites para Claude Code e Codex, com pausa aos 85%.'],
  },
  {
    title: 'Instalador',
    items: [
      'Instala para Claude Code, Codex ou ambos.',
      'Faz backup antes de alterar qualquer arquivo existente.',
    ],
  },
];

/** Flags do instalador (instalar.mjs), conforme content/install.ts. */
export const PRODUCT_INSTALL_FLAGS: { flag: string; description: string }[] = [
  { flag: '--cofre <pasta>', description: 'Escolhe outro local para o cofre do segundo cérebro. Padrão: Documentos\\segundo cérebro.' },
  { flag: '--aceito', description: 'Aceita a licença sem digitar ACEITO. Sem o aceite, o instalador não instala nada.' },
];

export const PRODUCT_REQUIREMENTS: string[] = [
  'Node.js 20 ou superior.',
  'Git e GitHub CLI (gh) com login feito.',
  'Claude Code e/ou Codex instalados e com login feito.',
  'Obsidian (opcional, para ver o cofre).',
];

export const PRODUCT_TOOLS: string[] = [
  'Claude Code',
  'Codex',
  'Obsidian',
  'Git e GitHub CLI',
  'Plugins context-mode e caveman (Claude Code)',
];

export const PRODUCT_OS = 'Testado no Windows 11. Para outros sistemas, consulte o guia de instalação.';
