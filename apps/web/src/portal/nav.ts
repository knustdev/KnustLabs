import { TUTORIAL_CATEGORIES, tutorialSearchEntries } from './content/tutorials';

export type PortalNavGroupTitle = 'Principal' | 'Conteúdo e aprendizado' | 'Conta e licenciamento' | 'Suporte' | 'Configurações';

export interface PortalNavItem {
  to: string;
  label: string;
  group: PortalNavGroupTitle;
  /** SVG path data (24x24 viewBox, stroke based), one string per <path>. */
  icon: string[];
}

/** Entrada extra da busca contextual (catalogo estatico, sem rede). */
export interface PortalSearchEntry {
  label: string;
  to: string;
  hint?: string;
}

export const PORTAL_NAV: PortalNavItem[] = [
  { to: '/conta', label: 'Visão geral', group: 'Principal', icon: ['M3 3h7v9H3zM14 3h7v5h-7zM14 12h7v9h-7zM3 16h7v5H3z'] },
  { to: '/conta/produto', label: 'Meu produto', group: 'Principal', icon: ['M21 8 12 3 3 8v8l9 5 9-5z', 'm3 8 9 5 9-5M12 13v8'] },
  { to: '/conta/downloads', label: 'Downloads', group: 'Principal', icon: ['M12 3v12m0 0-4-4m4 4 4-4', 'M4 20h16'] },
  { to: '/conta/instalacao', label: 'Instalação', group: 'Principal', icon: ['M4 5h16a1 1 0 0 1 1 1v12a1 1 0 0 1-1 1H4a1 1 0 0 1-1-1V6a1 1 0 0 1 1-1z', 'm7 10 3 2-3 2M12 15h4'] },
  { to: '/conta/tutoriais', label: 'Tutoriais', group: 'Conteúdo e aprendizado', icon: ['M4 5a2 2 0 0 1 2-2h12v16H6a2 2 0 0 0-2 2z', 'M4 19V5M9 8h6'] },
  { to: '/conta/assistente', label: 'Assistente IA', group: 'Conteúdo e aprendizado', icon: ['M12 3l1.8 5.2L19 10l-5.2 1.8L12 17l-1.8-5.2L5 10l5.2-1.8z', 'M19 17v4M17 19h4'] },
  { to: '/conta/licenca', label: 'Minha licença', group: 'Conta e licenciamento', icon: ['M4 12a4 4 0 1 0 8 0 4 4 0 1 0-8 0', 'M12 12h9M18 12v3M15 12v2'] },
  { to: '/conta/assinatura', label: 'Assinatura e cobrança', group: 'Conta e licenciamento', icon: ['M5 5h14a2 2 0 0 1 2 2v10a2 2 0 0 1-2 2H5a2 2 0 0 1-2-2V7a2 2 0 0 1 2-2z', 'M3 10h18M7 15h4'] },
  { to: '/conta/suporte', label: 'Suporte', group: 'Suporte', icon: ['M3 12a9 9 0 1 0 18 0 9 9 0 1 0-18 0', 'M9.5 9.5a2.5 2.5 0 1 1 3.5 2.3c-.7.4-1 .9-1 1.7M12 17h.01'] },
  { to: '/conta/configuracoes', label: 'Configurações', group: 'Configurações', icon: ['M9 12a3 3 0 1 0 6 0 3 3 0 1 0-6 0', 'M12 2v3M12 19v3M2 12h3M19 12h3M4.9 4.9l2.1 2.1M17 17l2.1 2.1M4.9 19.1 7 17M17 7l2.1-2.1'] },
];

export const PORTAL_NAV_GROUPS: { title: PortalNavGroupTitle; items: PortalNavItem[] }[] = (['Principal', 'Conteúdo e aprendizado', 'Conta e licenciamento', 'Suporte', 'Configurações'] as const).map((title) => ({
  title,
  items: PORTAL_NAV.filter((n) => n.group === title),
}));

/** Destinos reais que existem dentro de paginas ja listadas acima. */
export const PORTAL_SEARCH_CATALOG: PortalSearchEntry[] = [
  ...tutorialSearchEntries(),
  ...TUTORIAL_CATEGORIES.map((c) => ({ label: c.title, to: '/conta/tutoriais', hint: 'Tutoriais' })),
  { label: 'Status do produto', to: '/conta', hint: 'Visão geral' },
  { label: 'Atividade recente', to: '/conta', hint: 'Visão geral' },
  { label: 'Requisitos do produto', to: '/conta/produto', hint: 'Meu produto' },
  ...['O que está incluído', 'Funcionalidades', 'Agentes', 'Skills', 'Regras e rubricas', 'Roteador de modelos', 'Segundo cérebro', 'Monitor de limites', 'Instalador', 'Compatibilidade', 'Integrações e ferramentas', 'Sistemas operacionais', 'Histórico de versões', 'Materiais complementares'].map((label) => ({ label, to: '/conta/produto', hint: 'Meu produto' })),
  { label: 'Ver instalação', to: '/conta/instalacao', hint: 'Instalação' },
  { label: 'Central de downloads', to: '/conta/downloads', hint: 'Downloads' },
  { label: 'Arquivo principal', to: '/conta/downloads', hint: 'Downloads' },
  { label: 'Instalação e configuração', to: '/conta/downloads', hint: 'Downloads' },
  { label: 'Documentação do download', to: '/conta/downloads', hint: 'Downloads' },
  { label: 'Recursos adicionais', to: '/conta/downloads', hint: 'Downloads' },
  { label: 'SHA-256 verificação', to: '/conta/downloads', hint: 'Downloads' },
  { label: 'Histórico de downloads', to: '/conta/downloads', hint: 'Downloads' },
  { label: 'Assistente IA', to: '/conta/assistente', hint: 'Assistente IA' },
  { label: 'Perguntas frequentes', to: '/conta/suporte', hint: 'Suporte' },
  { label: 'Cópias emitidas (ativações)', to: '/conta/licenca', hint: 'Minha licença' },
  { label: 'Histórico de pagamentos', to: '/conta/assinatura', hint: 'Assinatura e cobrança' },
  { label: 'Alterar senha', to: '/conta/configuracoes', hint: 'Configurações' },
  { label: 'Dados da conta', to: '/conta/configuracoes', hint: 'Configurações' },
  { label: 'Sessões ativas', to: '/conta/configuracoes', hint: 'Configurações' },
  { label: 'Preferências', to: '/conta/configuracoes', hint: 'Configurações' },
  { label: 'Notificações', to: '/conta/configuracoes', hint: 'Configurações' },
];
