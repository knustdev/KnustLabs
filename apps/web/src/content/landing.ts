export type Availability = 'disponivel' | 'planejado';

export interface NavItem {
  id: string;
  label: string;
}

/** Each id must match a <section id> in Landing.tsx (checked in landing.test.ts). */
export const NAV: readonly NavItem[] = [
  { id: 'produto', label: 'Produto' },
  { id: 'recursos', label: 'Recursos' },
  { id: 'como-funciona', label: 'Como funciona' },
  { id: 'planos', label: 'Planos' },
  { id: 'seguranca', label: 'Segurança' },
  { id: 'faq', label: 'FAQ' },
];

export const HERO = {
  title: 'Seu ambiente de desenvolvimento com IA. Organizado, configurado e pronto para trabalhar.',
  subtitle:
    'Uma estrutura integrada para organizar ferramentas, agentes, skills e configurações de desenvolvimento em um único setup.',
  tagline: 'Inteligência, engenharia e tecnologia construindo o futuro.',
  brandNote: 'A Knust Labs desenvolve sistemas, automações e soluções digitais.',
};

export const PRODUCT = {
  title: 'O que é o Knust AI Setup',
  paragraphs: [
    'O Knust AI Setup é um pacote de configuração para quem desenvolve software com Claude Code e Codex. Ele reúne agentes, skills, regras, memória de longo prazo e um instalador em uma estrutura única.',
    'Sem um setup, cada projeto repete instruções, cada sessão recomeça do zero e cada ferramenta usa suas próprias convenções. O pacote padroniza esse ambiente para que o trabalho com IA siga o mesmo fluxo em todos os repositórios.',
  ],
  audience: [
    'Desenvolvedores que usam Claude Code, Codex ou ambos.',
    'Profissionais que querem um fluxo de entrega repetível com agentes de IA.',
    'Times pequenos que precisam padronizar regras e papéis entre projetos.',
  ],
};

export interface Feature {
  title: string;
  description: string;
  status: Availability;
}

/** Derived from the real contents of the Setup Knust package. */
export const FEATURES: readonly Feature[] = [
  {
    title: 'Agentes por papel',
    description:
      'Oito agentes com funções separadas: organização, implementação, revisão de código, revisão de segurança, validação e promoção.',
    status: 'disponivel',
  },
  {
    title: 'Skills especializadas',
    description:
      'Oito skills para entrega ponta a ponta, interrogatório de plano, PRD, quebra em issues, triagem, revisão em dois eixos e preparo do pipeline.',
    status: 'disponivel',
  },
  {
    title: 'Regras e rubricas',
    description:
      'Regras de código enxuto, segurança, ações externas, custo e banco de dados, com rubricas para fechar cada tarefa com nota.',
    status: 'disponivel',
  },
  {
    title: 'Roteador e modelos',
    description:
      'Escolhe a skill, o agente e o modelo de cada pedido, mantendo a sessão principal em um modelo econômico.',
    status: 'disponivel',
  },
  {
    title: 'Segundo cérebro',
    description: 'Memória de longo prazo em um cofre Obsidian, lida e gravada pela própria sessão.',
    status: 'disponivel',
  },
  {
    title: 'Monitor de limites e ponte',
    description: 'Monitor de limites de uso e ponte entre Codex e Claude Code.',
    status: 'disponivel',
  },
  {
    title: 'Instalador',
    description:
      'Instala no Claude Code, no Codex ou nos dois, com backup antes de alterar arquivos e aceite de licença.',
    status: 'disponivel',
  },
  {
    title: 'Distribuição e atualização pela plataforma',
    description: 'Download e atualizações pela área do cliente. Ainda em desenvolvimento.',
    status: 'planejado',
  },
];

export interface Step {
  title: string;
  description: string;
  status: Availability;
}

export const STEPS: readonly Step[] = [
  { title: 'Escolha a modalidade', description: 'Mensal ou anual.', status: 'planejado' },
  { title: 'Contrate', description: 'Pagamento recorrente processado pela Stripe.', status: 'planejado' },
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
      'Haverá duas modalidades de cobrança recorrente, mensal e anual. Os valores e as condições ainda não foram definidos e a contratação ainda não está disponível.',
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
] as const;
