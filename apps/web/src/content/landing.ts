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
  title: 'Desenvolva com inteligência.',
  emphasis: 'Trabalhe com estrutura.',
  subtitle:
    'Uma estrutura organizada para trabalhar com ferramentas, agentes e automações de inteligência artificial em seu ambiente de desenvolvimento.',
  tagline: 'Desenvolvido para quem leva tecnologia a sério.',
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
    text: 'Funções separadas para organizar, implementar, revisar e validar.',
    target: 'produto',
  },
  {
    title: 'Skills especializadas',
    text: 'Processos reutilizáveis para entrega, planos, PRD, issues e revisão.',
    target: 'recursos',
  },
  {
    title: 'Instalador',
    text: 'Instala no Claude Code, no Codex ou nos dois, com backup antes de alterar arquivos.',
    target: 'como-funciona',
  },
  {
    title: 'Regras contra vazamento de segredos',
    text: 'Agentes não podem imprimir ou gravar segredos, tokens e dados pessoais.',
    target: 'seguranca',
  },
];

export const PROBLEMS = [
  { title: 'Configurações espalhadas', description: 'Regras e ferramentas ficam distribuídas entre pastas, projetos e sessões.' },
  { title: 'Instruções repetidas', description: 'A cada projeto novo, você precisa explicar outra vez como o trabalho deve acontecer.' },
  { title: 'Contexto que se perde', description: 'Decisões e aprendizados precisam acompanhar o projeto quando a sessão termina.' },
] as const;

export const PRODUCT = {
  title: 'Uma estrutura que acompanha seu trabalho.',
  paragraphs: [
    'O Knust AI Setup é um pacote de configuração para desenvolver software com Claude Code, Codex ou ambos. O instalador organiza agentes, skills, regras e memória de longo prazo em uma estrutura comum.',
    'Cada agente tem um papel definido. Cada projeto pode manter suas próprias regras. A memória ajuda a recuperar decisões e retomar o trabalho em uma nova sessão.',
  ],
  audience: [
    'Desenvolvedores que usam Claude Code, Codex ou ambos.',
    'Profissionais que querem um fluxo de entrega repetível com agentes de IA.',
    'Times pequenos que precisam padronizar regras e papéis entre projetos.',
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
    title: 'Papéis definidos da implementação à revisão.',
    description: 'O pacote reúne agentes para organizar, implementar, revisar e validar entregas.',
    entries: [['~/.claude/agents/', 'Agentes Knust'], ['~/.codex/', 'Configuração de agentes e hooks']],
  },
  {
    id: 'skills',
    label: 'Skills',
    title: 'Processos reutilizáveis para tarefas recorrentes.',
    description: 'As skills descrevem atividades como estruturar requisitos, organizar issues e revisar entregas.',
    entries: [['~/.claude/skills/', 'Skills Knust'], ['~/.setup-knust/', 'Regras, rubricas e roteador']],
  },
  {
    id: 'memoria',
    label: 'Memória',
    title: 'Contexto disponível ao retomar uma sessão.',
    description: 'A estrutura do segundo cérebro usa um cofre Obsidian para recuperar decisões e registrar continuidade.',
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
      'Oito agentes com funções separadas: organização, implementação, revisão de código, revisão de segurança, validação e promoção.',
    benefit: 'Deixe explícito quem executa, quem revisa e quem valida.',
    status: 'disponivel',
  },
  {
    title: 'Skills especializadas',
    description:
      'Oito skills para entrega ponta a ponta, interrogatório de plano, PRD, quebra em issues, triagem, revisão em dois eixos e preparo do pipeline.',
    benefit: 'Reaproveite instruções para tarefas que voltam a acontecer.',
    status: 'disponivel',
  },
  {
    title: 'Regras e rubricas',
    description:
      'Regras de código enxuto, segurança, ações externas, custo e banco de dados, com rubricas para fechar cada tarefa com nota.',
    benefit: 'Use critérios claros para avaliar uma entrega.',
    status: 'disponivel',
  },
  {
    title: 'Roteador e modelos',
    description:
      'Escolhe a skill, o agente e o modelo de cada pedido, mantendo a sessão principal em um modelo econômico.',
    benefit: 'Direcione cada pedido ao papel apropriado.',
    status: 'disponivel',
  },
  {
    title: 'Segundo cérebro',
    description: 'Memória de longo prazo em um cofre Obsidian, lida e gravada pela própria sessão.',
    benefit: 'Recupere decisões e padrões ao voltar a um projeto.',
    status: 'disponivel',
  },
  {
    title: 'Monitor de limites e ponte',
    description: 'Monitor de limites de uso e ponte entre Codex e Claude Code.',
    benefit: 'Registre o ponto de parada e passe o contexto entre sessões.',
    status: 'disponivel',
  },
  {
    title: 'Instalador',
    description:
      'Instala no Claude Code, no Codex ou nos dois, com backup antes de alterar arquivos e aceite de licença.',
    benefit: 'Configure as ferramentas que você usa a partir do mesmo pacote.',
    status: 'disponivel',
  },
  {
    title: 'Distribuição e atualização pela plataforma',
    description: 'Download e atualizações pela área do cliente. Ainda em desenvolvimento.',
    benefit: 'A área do cliente foi planejada como ponto de acesso ao pacote.',
    status: 'planejado',
  },
];

export const RESOURCES_SECTION = {
  eyebrow: 'Recursos',
  title: 'Uma estrutura completa para desenvolver com IA.',
  description:
    'Ferramentas, agentes e recursos organizados para dar mais consistência ao seu ambiente de desenvolvimento.',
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
    description: 'O instalador salva uma cópia dos arquivos que altera antes de escrever e só continua com o aceite da licença.',
    status: 'disponivel',
  },
  {
    title: 'Cópia marcada por titular',
    description: 'Cada cópia do pacote carrega uma identificação do titular, que ajuda a identificar a origem da cópia.',
    status: 'disponivel',
  },
  {
    title: 'Regras contra vazamento de segredos',
    description: 'As regras do pacote proíbem agentes de imprimir ou gravar segredos, tokens e dados pessoais.',
    status: 'disponivel',
  },
  {
    title: 'Distribuição controlada e licenças',
    description: 'Download privado e gestão de licenças vinculadas à assinatura. Em desenvolvimento.',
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
      'Um pacote de agentes, skills, regras, memória e instalador para organizar o desenvolvimento com Claude Code e Codex.',
  },
  {
    id: 'para-quem',
    question: 'Para quem é indicado?',
    answer:
      'Para quem desenvolve software com ferramentas de IA e quer um fluxo padronizado entre projetos. É preciso ter Node.js, Git e o Claude Code e/ou o Codex instalados.',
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
  requirements: ['Node.js e Git instalados.', 'Claude Code, Codex ou ambos instalados.'],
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
  text: 'A Knust Labs desenvolve sistemas, automações e ferramentas para quem constrói software. O Knust AI Setup reúne agentes, skills, regras e memória em uma estrutura comum para Claude Code e Codex.',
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
  statement: 'Do pedido à entrega, cada etapa tem um papel, uma regra e uma memória.',
  nodes: ['Agentes', 'Skills', 'Regras', 'Roteador', 'Memória'],
} as const;

export const BENEFITS_SECTION = {
  eyebrow: 'Benefícios',
  title: 'O que a estrutura organiza para você.',
} as const;

/** Possibilities, derived by inverting PROBLEMS; no measured results exist. */
export const RESULTS = {
  eyebrow: 'Possibilidades',
  title: 'O que uma estrutura comum pode mudar no seu dia a dia.',
  intro: 'Não são casos de clientes nem resultados medidos: são o que o pacote foi desenhado para facilitar.',
  items: [
    { title: 'Configuração reunida', text: 'Regras e ferramentas em uma estrutura comum, em vez de espalhadas entre pastas e projetos.' },
    { title: 'Instruções que acompanham o projeto', text: 'Cada projeto pode manter suas regras, sem repetir a explicação a cada começo.' },
    { title: 'Contexto que continua', text: 'Decisões e aprendizados ficam na memória e ajudam a retomar o trabalho em uma nova sessão.' },
  ],
} as const;

/** There is no public blog or CMS. Guides live in the authenticated customer area. */
export const EDITORIAL = {
  eyebrow: 'Conteúdo',
  title: 'Guias de instalação e uso.',
  text: 'Ainda não há artigos públicos. Os guias de instalação e uso ficarão na área do cliente, com acesso por conta, ainda em desenvolvimento.',
} as const;
