export type Availability = 'disponivel' | 'planejado';

export interface NavItem {
  id: string;
  label: string;
}

/** Each id must match a <section id> in Landing.tsx (checked in landing.test.ts). */
export const NAV: readonly NavItem[] = [
  { id: 'hero', label: 'Início' },
  { id: 'produto', label: 'Produto' },
  { id: 'recursos', label: 'Recursos' },
  { id: 'como-funciona', label: 'Como funciona' },
  { id: 'planos', label: 'Planos' },
  { id: 'seguranca', label: 'Segurança' },
  { id: 'faq', label: 'FAQ' },
];

export const HERO = {
  kicker: 'Knust AI Setup',
  title: 'Agentes de IA',
  emphasis: 'com papéis.',
  subtitle:
    'Skills, regras e memória para Claude Code e Codex, com backup antes de alterar arquivos.',
  tagline: 'Para quem desenvolve software com IA.',
};

export interface HeroCard {
  title: string;
  text: string;
  /** Must match a NAV id (checked in landing.test.ts). */
  target: string;
}

/** Hero cards: titles copied from FEATURES/TRUST, texts shortened from their descriptions. */
export const HERO_CARDS: readonly HeroCard[] = [
  {
    title: 'Agentes por papel',
    text: 'Quem organiza, implementa, revisa e valida.',
    target: 'produto',
  },
  {
    title: 'Skills especializadas',
    text: 'Roteiros para planos, PRD, issues e revisão.',
    target: 'recursos',
  },
  {
    title: 'Instalador',
    text: 'Claude Code, Codex ou ambos, com backup antes.',
    target: 'como-funciona',
  },
  {
    title: 'Regras contra vazamento de segredos',
    text: 'As regras proíbem gravar segredos e dados pessoais.',
    target: 'seguranca',
  },
];

export const PROBLEMS = [
  { title: 'Configurações espalhadas', description: 'Regras e ferramentas ficam soltas entre pastas e projetos.' },
  { title: 'Instruções repetidas', description: 'Cada projeto novo exige explicar tudo outra vez.' },
  { title: 'Contexto que se perde', description: 'Decisões e aprendizados somem quando a sessão termina.' },
] as const;

export const PRODUCT = {
  title: 'Um pacote, duas ferramentas.',
  paragraphs: [
    'O instalador coloca agentes, skills, regras e memória de longo prazo no Claude Code, no Codex ou em ambos.',
    'Cada agente tem um papel, cada projeto mantém suas regras e a memória retoma decisões na sessão seguinte.',
  ],
  audience: [
    'Quem usa Claude Code, Codex ou ambos.',
    'Quem quer um fluxo de entrega repetível com agentes.',
    'Times pequenos que padronizam regras entre projetos.',
  ],
};

/** Counters shown in the product block; values come from the FEATURES copy below ("Oito agentes", "Oito skills") and the supported tools. */
export const PRODUCT_STATS = [
  { value: 8, label: 'Agentes por papel' },
  { value: 8, label: 'Skills especializadas' },
  { value: 2, label: 'Ferramentas compatíveis' },
] as const;

/** Hero bar: the product counters plus a textual compatibility item (copy in PRODUCT.paragraphs). */
export const HERO_BAR: readonly { label: string; value?: number }[] = [
  ...PRODUCT_STATS,
  { label: 'Compatível com Claude Code e Codex' },
];

/** Illustrative excerpts from the documented structure of the package. */
export const PACKAGE_VIEWS = [
  {
    id: 'agentes',
    label: 'Agentes',
    title: 'Um papel para cada etapa.',
    description: 'Agentes organizam, implementam, revisam e validam entregas.',
    entries: [['~/.claude/agents/', 'Agentes Knust'], ['~/.codex/', 'Configuração de agentes e hooks']],
  },
  {
    id: 'skills',
    label: 'Skills',
    title: 'Roteiros para tarefas que se repetem.',
    description: 'Estruturar requisitos, organizar issues e revisar entregas.',
    entries: [['~/.claude/skills/', 'Skills Knust'], ['~/.setup-knust/', 'Regras, rubricas e roteador']],
  },
  {
    id: 'memoria',
    label: 'Memória',
    title: 'Retome de onde parou.',
    description: 'Um cofre Obsidian guarda decisões e o ponto de parada.',
    entries: [['~/.segundo-cerebro/', 'Motor da memória e ponte'], ['Cofre Obsidian', 'Decisões, padrões e continuação']],
  },
] as const;

export interface Feature {
  title: string;
  description: string;
  benefit: string;
  status: Availability;
}

/** Derived from the real contents of the Setup Knust package. */
export const FEATURES: readonly Feature[] = [
  {
    title: 'Agentes por papel',
    description:
      'Oito agentes: organização, implementação, revisão de código e de segurança, validação e promoção.',
    benefit: 'Fica claro quem executa, revisa e valida.',
    status: 'disponivel',
  },
  {
    title: 'Skills especializadas',
    description:
      'Oito skills: entrega ponta a ponta, teste do plano, PRD, issues, triagem, revisão em dois eixos e pipeline.',
    benefit: 'Não reescreva instruções a cada tarefa.',
    status: 'disponivel',
  },
  {
    title: 'Regras e rubricas',
    description:
      'Regras de código, segurança, ações externas, custo e banco. Rubricas dão nota às tarefas.',
    benefit: 'Critério claro para aceitar uma entrega.',
    status: 'disponivel',
  },
  {
    title: 'Roteador e modelos',
    description:
      'Escolhe skill, agente e modelo; a sessão principal usa um modelo econômico.',
    benefit: 'Cada pedido vai ao papel certo.',
    status: 'disponivel',
  },
  {
    title: 'Segundo cérebro',
    description: 'Memória em um cofre Obsidian, lida e gravada pela sessão.',
    benefit: 'Decisões e padrões voltam com o projeto.',
    status: 'disponivel',
  },
  {
    title: 'Monitor de limites e ponte',
    description: 'Acompanha limites de uso e liga Codex ao Claude Code.',
    benefit: 'Anote onde parou e siga em outra sessão.',
    status: 'disponivel',
  },
  {
    title: 'Instalador',
    description:
      'Pede o aceite da licença, faz backup e instala no Claude Code, no Codex ou em ambos.',
    benefit: 'Um pacote para as duas ferramentas.',
    status: 'disponivel',
  },
  {
    title: 'Distribuição e atualização pela plataforma',
    description: 'Download e atualizações pela área do cliente. Em desenvolvimento.',
    benefit: 'O acesso ao pacote está planejado na área do cliente.',
    status: 'planejado',
  },
];

export const RESOURCES_SECTION = {
  eyebrow: 'Recursos',
  title: 'O que vem no pacote.',
  description:
    'Agentes, skills, regras, roteador, memória e monitor.',
} as const;

/** The six cards of the Recursos grid: the first six FEATURES, in order. */
export const RESOURCE_CARDS: readonly Feature[] = FEATURES.slice(0, 6);

export interface Step {
  title: string;
  description: string;
  status: Availability;
}

export const STEPS: readonly Step[] = [
  { title: 'Escolha a modalidade', description: 'Mensal, anual ou vitalício.', status: 'planejado' },
  { title: 'Contrate', description: 'Pagamento processado pela Stripe.', status: 'planejado' },
  { title: 'Receba o acesso', description: 'Conta e licença na área do cliente.', status: 'planejado' },
  { title: 'Baixe o pacote', description: 'Download pela plataforma, para assinantes ativos.', status: 'planejado' },
  {
    title: 'Instale e configure',
    description: 'Siga o tutorial incluído e rode o instalador para Claude Code, Codex ou ambos.',
    status: 'disponivel',
  },
];

export interface TrustItem {
  title: string;
  description: string;
  status: Availability;
}

export const TRUST: readonly TrustItem[] = [
  {
    title: 'Instalação com backup',
    description: 'Copia os arquivos antes de alterá-los e só segue com o aceite da licença.',
    status: 'disponivel',
  },
  {
    title: 'Cópia marcada por titular',
    description: 'Cada cópia leva a identificação do titular, para apontar a origem.',
    status: 'disponivel',
  },
  {
    title: 'Regras contra vazamento de segredos',
    description: 'As regras do pacote proíbem agentes de imprimir ou gravar segredos, tokens e dados pessoais.',
    status: 'disponivel',
  },
  {
    title: 'Distribuição controlada e licenças',
    description: 'Download privado e licenças vinculadas à assinatura. Em desenvolvimento.',
    status: 'planejado',
  },
  {
    title: 'Pagamentos processados pela Stripe',
    description: 'Dados de cartão não passam pelos servidores da Knust Labs. Em desenvolvimento.',
    status: 'planejado',
  },
];

export interface FaqItem {
  id: string;
  question: string;
  answer: string;
}

export const FAQ: readonly FaqItem[] = [
  {
    id: 'o-que-e',
    question: 'O que é o Knust AI Setup?',
    answer:
      'Agentes, skills, regras, memória e instalador para Claude Code e Codex.',
  },
  {
    id: 'para-quem',
    question: 'Para quem é indicado?',
    answer:
      'Quem desenvolve com IA e quer o mesmo fluxo em todo projeto. Exige Node.js 20+, Git, GitHub CLI e Claude Code ou Codex.',
  },
  {
    id: 'assinatura',
    question: 'Como funciona a assinatura?',
    answer:
      'Há três modalidades: mensal (R$ 49,90 por mês), anual (R$ 598,80 por ano) e vitalício (R$ 170,00, pagamento único). As condições e a política de cancelamento serão publicadas antes da abertura das vendas.',
  },
  {
    id: 'receber',
    question: 'Como recebo o produto?',
    answer:
      'O plano é liberar o download pela área do cliente para assinantes com assinatura ativa. Essa área ainda está em desenvolvimento.',
  },
  {
    id: 'dispositivos',
    question: 'Posso usar em mais de um dispositivo?',
    answer: 'A política de dispositivos ainda não foi definida. Ela será publicada antes da abertura das vendas.',
  },
  {
    id: 'atualizacoes',
    question: 'Como funcionam as atualizações?',
    answer:
      'A distribuição de atualizações pela plataforma está planejada. A política de atualizações ainda não foi definida.',
  },
  {
    id: 'cancelamento',
    question: 'Como funciona o cancelamento?',
    answer: 'As regras de cancelamento ainda não foram definidas. Elas serão publicadas antes da abertura das vendas.',
  },
];

export const FOOTER_LINKS = [
  { to: '/termos', label: 'Termos de uso' },
  { to: '/privacidade', label: 'Política de privacidade' },
  { to: '/cancelamento', label: 'Cancelamento' },
  { to: '/reembolso', label: 'Reembolso' },
  { to: '/entrar', label: 'Entrar / Minha conta' },
] as const;

/** Checkout "Sobre o Setup": only facts already stated in the package copy above; anything undefined is "planejado". */
export const SETUP_DETAILS = {
  requirements: ['Node.js 20+, Git e GitHub CLI instalados.', 'Claude Code, Codex ou ambos instalados.'],
  install: [
    'O instalador configura o Claude Code, o Codex ou os dois, a partir do mesmo pacote.',
    'Antes de alterar arquivos, salva uma cópia de segurança e pede o aceite da licença.',
    'O pacote inclui um tutorial de instalação e configuração.',
  ],
  planUnlocks: 'Hoje os três planos dão acesso ao mesmo pacote. A diferença é a forma de cobrança.',
  policies: [
    { title: 'Download e área do cliente', text: 'Liberação pela plataforma para assinantes ativos. Em desenvolvimento.', status: 'planejado' },
    { title: 'Atualizações', text: 'Distribuição pela plataforma planejada. Política ainda não definida.', status: 'planejado' },
    { title: 'Suporte', text: 'Canal e prazos ainda não definidos.', status: 'planejado' },
    { title: 'Cancelamento e dispositivos', text: 'Regras ainda não definidas. Serão publicadas antes da abertura das vendas.', status: 'planejado' },
  ],
} as const;

/** Credibility panel: institutional text only (no testimonials, logos, ratings or client names exist). */
export const CREDIBILITY = {
  eyebrow: 'Quem está por trás',
  title: 'Feito por quem constrói software.',
  text: 'A Knust Labs faz sistemas e automações. O Knust AI Setup junta agentes, skills, regras e memória para Claude Code e Codex.',
  chips: ['Claude Code', 'Codex', 'Cofre Obsidian'],
} as const;

/** Subtitles for PRODUCT_STATS, in the same order; each is taken from the FEATURES copy. */
export const STATS_NOTES = [
  'Organização, implementação, revisão, validação e promoção.',
  'Entrega, PRD, issues, triagem e revisão.',
  'Claude Code e Codex, juntos ou separados.',
] as const;

export const ABOUT = {
  eyebrow: 'Sobre o Setup',
  cta: 'Ver a estrutura por dentro',
} as const;

export const ARC = {
  statement: 'Cada etapa tem papel, regra e memória.',
  nodes: ['Agentes', 'Skills', 'Regras', 'Roteador', 'Memória'],
} as const;

export const BENEFITS_SECTION = {
  eyebrow: 'Benefícios',
  title: 'O que cada parte resolve.',
} as const;

/** Possibilities, derived by inverting PROBLEMS; no measured results exist. */
export const RESULTS = {
  eyebrow: 'Possibilidades',
  title: 'O que muda com uma estrutura comum.',
  intro: 'São objetivos do pacote, não casos de clientes nem resultados medidos.',
  items: [
    { title: 'Tudo num lugar', text: 'Regras e ferramentas numa só estrutura, não em pastas soltas.' },
    { title: 'Regras por projeto', text: 'Cada projeto guarda as suas e dispensa repetir explicações.' },
    { title: 'Contexto que continua', text: 'A memória guarda decisões para a próxima sessão.' },
  ],
} as const;

/** There is no public blog or CMS. Guides live in the authenticated customer area. */
export const EDITORIAL = {
  eyebrow: 'Conteúdo',
  title: 'Guias de instalação e uso.',
  text: 'Ainda não há artigos públicos. Os guias de instalação e uso ficarão na área do cliente, com acesso por conta, ainda em desenvolvimento.',
} as const;
