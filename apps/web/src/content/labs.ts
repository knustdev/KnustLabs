/** Knust Labs home content. Marketing text: no figures, percentages, clients, testimonials, prices or deadlines. */

import type { LeadService } from '@knust/validation/leads';

export interface LabsNavItem {
  label: string;
  /** Route path, optionally with a hash that points to a section id of the Labs home. */
  to: string;
}

/** Section ids of the Labs home. They must not collide with the legacy Setup hashes (see LEGACY_SETUP_HASHES). */
export const LABS_SECTION_IDS = ['desafios', 'fluxo', 'servicos', 'projetos', 'processo', 'diferenciais', 'perguntas', 'comecar'] as const;

/** Hashes of the old Setup landing at `/`. A visit to `/#<one of these>` is sent to `/setup#<hash>`. */
export const LEGACY_SETUP_HASHES = [
  'planos', 'demonstracao', 'recursos', 'produto', 'como-funciona', 'detalhes', 'seguranca', 'faq', 'problema', 'cta',
] as const;

export function legacySetupTarget(hash: string): string | null {
  const id = hash.replace(/^#/, '');
  return (LEGACY_SETUP_HASHES as readonly string[]).includes(id) ? `/setup#${id}` : null;
}

export const LABS_NAV: readonly LabsNavItem[] = [
  { label: 'Serviços', to: '/#servicos' },
  { label: 'Projetos', to: '/#projetos' },
  { label: 'Processo', to: '/#processo' },
  { label: 'Contato', to: '/contato' },
];

export const LABS_CTA: LabsNavItem = { label: 'Começar projeto', to: '/contato' };

/** Message that passes over the notebook as it arrives on the home. */
export const LABS_OPENING = 'Menos tarefa repetida. Mais operação rodando sozinha.';

export const LABS_HERO = {
  eyebrow: 'KNUST LABS · TECHNOLOGY & AUTOMATION',
  titleLead: 'Tecnologia inteligente.',
  titleRest: 'Operações',
  titleAccent: 'extraordinárias.',
  description:
    'Desenvolvemos softwares, agentes de inteligência artificial e automações personalizadas para transformar processos empresariais em operações mais eficientes.',
  primary: { label: 'Explorar soluções', to: '#servicos' },
  secondary: { label: 'Iniciar um projeto', to: '/contato' },
} as const;

export type LabsIconName = 'automacao' | 'agentes' | 'software' | 'integracoes';

/** Chapters of the scroll story. Each `slug` gives the heading id `lb-chapter-<slug>`. */
export const LABS_CHAPTERS: readonly { slug: string; title: string; text: string }[] = [
  {
    slug: 'problema',
    title: 'Processos manuais travam o crescimento.',
    text: 'Planilhas, e-mails e conferências repetidas consomem a equipe e atrasam decisões.',
  },
  {
    slug: 'automacao',
    title: 'Automação executa o que se repete.',
    text: 'Leitura, validação e roteamento acontecem em sequência, com regras claras e registro de cada etapa.',
  },
  {
    slug: 'resultado',
    title: 'Sua equipe volta para o que exige julgamento.',
    text: 'Exceções chegam para aprovação humana e o histórico fica disponível para consulta.',
  },
];

/** Text of the notebook screen. Illustrative: no figures and no client names. */
export const AGENT_SCREEN = {
  title: 'Agentes em operação',
  label: 'Demonstração ilustrativa',
  working: 'Trabalhando',
  done: 'Entregue',
  agents: [
    { name: 'Leitura', steps: ['Abrindo o arquivo', 'Extraindo os campos', 'Conferindo o texto'] },
    { name: 'Validação', steps: ['Aplicando as regras', 'Cruzando os dados', 'Marcando exceções'] },
    { name: 'Roteamento', steps: ['Escolhendo a fila', 'Definindo quem aprova', 'Encaminhando'] },
    { name: 'Registro', steps: ['Gravando o histórico', 'Anexando o arquivo', 'Fechando a etapa'] },
  ],
  tasks: ['Nota de entrada', 'Pedido de compra', 'Formulário interno', 'E-mail com anexo', 'Contrato de serviço'],
} as const;

export const PROBLEMS_SECTION = { id: 'desafios', eyebrow: 'DESAFIOS', title: 'Sua operação pode funcionar melhor.' } as const;

export const FLOW_SECTION = {
  id: 'fluxo',
  eyebrow: 'AUTOMAÇÃO NA PRÁTICA',
  title: 'Como uma automação pode funcionar.',
  disclaimer: 'Demonstração ilustrativa — os dados exibidos são fictícios e não representam resultados de clientes.',
} as const;

export interface FlowStep {
  id: string;
  title: string;
  /** Generic illustrative lines. No figures, amounts, client names or metrics. */
  lines: readonly string[];
}

export const FLOW_STEPS: readonly FlowStep[] = [
  { id: 'recebimento', title: 'Recebimento de informações', lines: ['Documento recebido', 'Origem identificada', 'Informações colocadas na fila'] },
  { id: 'processamento', title: 'Processamento automatizado', lines: ['Leitura do conteúdo', 'Dados extraídos', 'Campos classificados'] },
  { id: 'validacao', title: 'Validação de dados', lines: ['Campo validado', 'Regra de conferência aplicada', 'Cruzamento com o cadastro'] },
  { id: 'excecoes', title: 'Identificação de exceções', lines: ['Exceção encontrada: valor divergente', 'Item separado do fluxo automático', 'Motivo registrado'] },
  { id: 'aprovacao', title: 'Aprovação humana quando necessária', lines: ['Aguardando aprovação', 'Responsável avisado', 'Decisão registrada no histórico'] },
  { id: 'conclusao', title: 'Conclusão do fluxo', lines: ['Fluxo concluído', 'Resultado registrado', 'Dados enviados ao sistema de destino'] },
];

export const PROCESS_SECTION = { id: 'processo', eyebrow: 'PROCESSO', title: 'Da necessidade à solução em uso.' } as const;

export interface Service {
  slug: string;
  title: string;
  summary: string;
  problems: readonly string[];
  examples: readonly string[];
  deliverables: readonly string[];
}

export const SERVICES: readonly Service[] = [
  {
    slug: 'automatizacao-de-processos',
    title: 'Automatização de processos',
    summary: 'Rotinas repetitivas passam a rodar sozinhas, com regras claras e rastreabilidade.',
    problems: ['Redigitação de dados entre sistemas', 'Tarefas manuais que se repetem todo período', 'Aprovações que dependem de mensagens soltas'],
    examples: [
      'Automação administrativa',
      'Automação contábil',
      'Processamento de documentos',
      'Automação de fechamentos',
      'Integrações de processos',
      'Fluxos de aprovação',
    ],
    deliverables: ['Fluxo automatizado em funcionamento', 'Registro das execuções', 'Documentação da rotina'],
  },
  {
    slug: 'agentes-de-ia',
    title: 'Agentes de IA',
    summary: 'Agentes que executam tarefas com ferramentas reais e deixam a decisão final com uma pessoa quando necessário.',
    problems: ['Informação dispersa em vários lugares', 'Análises e triagens que consomem tempo da equipe', 'Tarefas que exigem leitura e interpretação de conteúdo'],
    examples: [
      'Agentes personalizados',
      'Assistentes empresariais',
      'Agentes com ferramentas',
      'Integração com Claude e outros modelos',
      'Processamento inteligente de informações',
      'Automação com revisão humana',
    ],
    deliverables: ['Agente configurado para o processo', 'Regras de revisão humana', 'Guia de uso e manutenção'],
  },
  {
    slug: 'desenvolvimento-de-software',
    title: 'Desenvolvimento de software',
    summary: 'Sistemas sob medida para a operação, construídos para evoluir junto com o negócio.',
    problems: ['Ferramentas prontas que não atendem à operação', 'Planilhas que viraram sistema', 'Dados sem visão consolidada'],
    examples: ['Sistemas internos', 'Plataformas SaaS', 'Aplicações web', 'Dashboards', 'Sistemas de gestão', 'Produtos personalizados'],
    deliverables: ['Aplicação publicada', 'Código-fonte e documentação', 'Orientação para evolução'],
  },
  {
    slug: 'desenvolvimento-web',
    title: 'Desenvolvimento web',
    summary: 'Presença digital e aplicações no navegador, com foco em clareza, desempenho e acessibilidade.',
    problems: ['Site que não representa a empresa', 'Páginas que não convertem interesse em contato', 'Portais sem integração com a operação'],
    examples: ['Sites institucionais', 'Landing pages', 'Portais empresariais', 'Aplicações web', 'Experiências digitais personalizadas'],
    deliverables: ['Site ou portal publicado', 'Conteúdo estruturado', 'Orientação de manutenção'],
  },
  {
    slug: 'integracoes-e-apis',
    title: 'Integrações e APIs',
    summary: 'Sistemas diferentes passam a conversar entre si, sem ponte manual.',
    problems: ['Falta de integração entre sistemas', 'Dados diferentes em cada plataforma', 'Processos que dependem de exportar e importar arquivos'],
    examples: ['Integrações entre sistemas', 'APIs personalizadas', 'Webhooks', 'Sincronização de dados', 'Comunicação entre plataformas'],
    deliverables: ['Integração em funcionamento', 'Contrato da API documentado', 'Monitoramento de falhas'],
  },
];

export type ProjectStatus = 'entregue' | 'produto-proprio' | 'interno' | 'demo' | 'em-desenvolvimento';

export const PROJECT_STATUSES: readonly ProjectStatus[] = ['entregue', 'produto-proprio', 'interno', 'demo', 'em-desenvolvimento'];

export interface Project {
  slug: string;
  name: string;
  category: string;
  status: ProjectStatus;
  description: string;
  problem: string;
  /** Internal route, when the project has a public page. */
  link?: string;
  /** What was built. Only filled with confirmed facts; the page shows a neutral note while it is empty. */
  built?: readonly string[];
  /** Technologies actually used. Only filled with confirmed facts. */
  technologies?: readonly string[];
}

/** Badge text per status. The badge states the real nature of each project. */
export const PROJECT_STATUS_LABELS: Record<ProjectStatus, string> = {
  entregue: 'Projeto entregue',
  'produto-proprio': 'Produto próprio',
  interno: 'Projeto interno',
  demo: 'Demonstração',
  'em-desenvolvimento': 'Em desenvolvimento',
};

/** Honest "current state" text per status. No claim of delivery to clients beyond the status itself. */
export const PROJECT_STATE_TEXT: Record<ProjectStatus, string> = {
  entregue: 'Projeto entregue ao cliente.',
  'produto-proprio': 'Produto da própria Knust Labs, mantido e evoluído pela equipe.',
  interno: 'Ferramenta de uso interno da Knust Labs, sem oferta pública.',
  demo: 'Demonstração ilustrativa, sem dados de clientes.',
  'em-desenvolvimento': 'Em desenvolvimento. Escopo e funcionalidades ainda podem mudar.',
};

// TODO(dono): confirmar status e descrição de NotaScan, ConciliadorZero, XtConta e Automação para a Domínio Web.
// Os quatro são placeholders neutros: não afirmam entrega a clientes.
export const PROJECTS: readonly Project[] = [
  {
    slug: 'knust-ai-setup',
    name: 'Knust AI Setup',
    category: 'Agentes de IA',
    status: 'produto-proprio',
    description: 'Estrutura de agentes, skills e regras para quem desenvolve software com IA.',
    problem: 'Organizar o trabalho com agentes de IA em um fluxo repetível.',
    link: '/setup',
  },
  {
    slug: 'notascan',
    name: 'NotaScan',
    category: 'Automatização de processos',
    status: 'em-desenvolvimento',
    description: 'Projeto de leitura e organização de documentos fiscais.',
    problem: 'Processamento manual de documentos.',
  },
  {
    slug: 'conciliadorzero',
    name: 'ConciliadorZero',
    category: 'Automatização de processos',
    status: 'em-desenvolvimento',
    description: 'Projeto de conciliação de informações financeiras.',
    problem: 'Conferências manuais e fechamentos demorados.',
  },
  {
    slug: 'xtconta',
    name: 'XtConta',
    category: 'Desenvolvimento de software',
    status: 'interno',
    description: 'Ferramenta interna de apoio a rotinas contábeis.',
    problem: 'Redigitação e informações dispersas.',
  },
  {
    slug: 'automacao-dominio-web',
    name: 'Automação para a Domínio Web',
    category: 'Integrações e APIs',
    status: 'interno',
    description: 'Automação de rotinas em torno do Domínio Web.',
    problem: 'Processos repetitivos entre sistemas contábeis.',
  },
];

export const SERVICES_SECTION = {
  id: 'servicos',
  eyebrow: 'SERVIÇOS',
  title: 'Serviços para cada etapa da sua operação.',
  cta: 'Ver detalhes',
} as const;

export const PROJECTS_SECTION = {
  id: 'projetos',
  eyebrow: 'PROJETOS',
  title: 'Soluções desenvolvidas para desafios reais.',
  note: 'O selo de cada projeto indica a natureza real dele: produto próprio, projeto interno, demonstração ou em desenvolvimento.',
  problemLabel: 'Problema',
  cta: 'Conhecer projeto',
} as const;

export const SERVICE_PAGE = {
  eyebrow: 'SERVIÇO',
  problems: 'Problemas que resolvemos',
  examples: 'Exemplos práticos',
  deliverables: 'O que você recebe',
  process: 'Como trabalhamos',
  cta: 'Solicitar proposta',
  ctaTitle: 'Vamos conversar sobre o seu caso?',
  others: 'Outros serviços',
  back: 'Todos os serviços',
} as const;

export const PROJECT_PAGE = {
  eyebrow: 'PROJETO',
  problem: 'Problema',
  solution: 'Solução',
  built: 'O que foi construído',
  builtEmpty: 'Os detalhes técnicos deste projeto serão publicados quando confirmados.',
  state: 'Estado atual',
  technologies: 'Tecnologias',
  cta: 'Conversar sobre um projeto parecido',
  product: 'Conhecer o produto',
  back: 'Todos os projetos',
} as const;

export const findService = (slug: string | undefined): Service | undefined => SERVICES.find((s) => s.slug === slug);
export const findProject = (slug: string | undefined): Project | undefined => PROJECTS.find((p) => p.slug === slug);

/** Contact route that carries the service of interest. */
export const contactHref = (serviceSlug: string): string => `/contato?servico=${encodeURIComponent(serviceSlug)}`;

/** Service that matches the project category, when there is one. */
export const serviceForProject = (p: Project): Service | undefined => SERVICES.find((s) => s.title === p.category);

export interface Problem {
  slug: string;
  problem: string;
  solution: string;
}

export const PROBLEMS: readonly Problem[] = [
  { slug: 'redigitacao', problem: 'Redigitação', solution: 'Integração que leva o dado de um sistema ao outro uma única vez.' },
  { slug: 'processos-manuais', problem: 'Processos manuais repetitivos', solution: 'Automação da rotina, com registro de cada execução.' },
  { slug: 'fechamentos-demorados', problem: 'Fechamentos demorados', solution: 'Fluxo que reúne, confere e consolida as informações do período.' },
  { slug: 'falta-de-integracao', problem: 'Falta de integração entre sistemas', solution: 'APIs e webhooks que mantêm as plataformas sincronizadas.' },
  { slug: 'documentos-manuais', problem: 'Processamento manual de documentos', solution: 'Leitura e classificação assistidas por IA, com revisão humana.' },
  { slug: 'informacoes-dispersas', problem: 'Informações dispersas', solution: 'Painéis e assistentes que reúnem os dados em um só lugar.' },
  { slug: 'ferramentas-inadequadas', problem: 'Ferramentas que não atendem à operação', solution: 'Software sob medida, desenhado a partir do processo real.' },
];

export interface ProcessStep {
  /** Position in the sequence; the UI pads it. Kept out of the text fields. */
  order: number;
  title: string;
  description: string;
}

export const PROCESS: readonly ProcessStep[] = [
  { order: 1, title: 'Diagnóstico', description: 'Entendemos a operação, os sistemas envolvidos e o problema a resolver.' },
  { order: 2, title: 'Planejamento', description: 'Definimos escopo, arquitetura e a ordem das entregas.' },
  { order: 3, title: 'Desenvolvimento', description: 'Construímos em etapas, com acompanhamento durante a execução.' },
  { order: 4, title: 'Testes e validação', description: 'Validamos o funcionamento contra o escopo combinado.' },
  { order: 5, title: 'Entrega', description: 'Publicamos a solução e entregamos a documentação.' },
];

export interface Differential {
  slug: string;
  title: string;
  description: string;
}

export const DIFFERENTIALS: readonly Differential[] = [
  { slug: 'escopo-alinhado', title: 'Escopo alinhado antes do desenvolvimento', description: 'O que será feito fica claro antes da primeira linha de código.' },
  { slug: 'solucoes-personalizadas', title: 'Soluções personalizadas', description: 'Cada solução parte da operação do cliente, não de um modelo pronto.' },
  { slug: 'validacao-funcional', title: 'Validação funcional', description: 'Cada entrega é testada contra o que foi combinado.' },
  { slug: 'seguranca-na-arquitetura', title: 'Segurança desde a arquitetura', description: 'Acesso, dados e segredos entram no desenho, não no final.' },
  { slug: 'documentacao', title: 'Documentação', description: 'A solução é entregue com a documentação para uso e manutenção.' },
  { slug: 'comunicacao', title: 'Comunicação durante a execução', description: 'O andamento é compartilhado ao longo do trabalho.' },
  { slug: 'arquitetura-evolutiva', title: 'Arquitetura preparada para evolução', description: 'A base permite crescer sem reescrever tudo.' },
];

export const DIFFERENTIALS_SECTION = { id: 'diferenciais', eyebrow: 'DIFERENCIAIS', title: 'Compromissos concretos, sem promessa vaga.' } as const;
export const FAQ_SECTION = { id: 'perguntas', eyebrow: 'PERGUNTAS FREQUENTES', title: 'O que você pode querer saber antes de começar.' } as const;
/** Final CTA. The id is not `contato`: `/contato` is the route of the contact page. */
export const CTA_SECTION = {
  id: 'comecar',
  title: 'Vamos construir sua próxima solução?',
  text: 'Apresente seu desafio. A Knust Labs pode ajudar a transformá-lo em uma solução tecnológica.',
  cta: { label: 'Começar um projeto', to: '/contato' },
} as const;

export interface FaqItem {
  id: string;
  question: string;
  answer: string;
}

// TODO(dono): validar condições comerciais (orçamento, entrega, suporte). Sem prazos, preços ou garantias até a validação.
export const LABS_FAQ:readonly FaqItem[] = [
  { id: 'como-contratar', question: 'Como contratar a Knust Labs?', answer: 'Envie uma mensagem pela página de contato descrevendo o problema. Respondemos para combinar uma conversa de diagnóstico.' },
  { id: 'orcamento', question: 'Como funciona o orçamento?', answer: 'O orçamento é feito após o diagnóstico do escopo. As condições são combinadas em proposta.' },
  { id: 'tecnologias', question: 'Quais tecnologias são utilizadas?', answer: 'Escolhemos conforme o problema. Trabalhamos com aplicações web, APIs, bancos de dados e modelos de IA, sempre justificando a escolha na proposta.' },
  { id: 'personalizada', question: 'A solução é personalizada?', answer: 'Sim. A solução parte do processo da sua operação e do escopo alinhado no diagnóstico.' },
  { id: 'segmentos', question: 'Quais segmentos são atendidos?', answer: 'Atendemos empresas de diferentes segmentos que precisem de software, automação ou IA aplicada à operação. Conversamos sobre o seu caso no diagnóstico.' },
  { id: 'entrega', question: 'Como funciona a entrega?', answer: 'A entrega é feita em etapas, com validação do que foi combinado e documentação da solução.' },
  { id: 'suporte', question: 'Existe suporte após a entrega?', answer: 'O suporte após a entrega é combinado em proposta, conforme a necessidade de cada projeto.' },
];

export interface DetailField {
  name: string;
  label: string;
  /** Present for select fields; absent for short free text. */
  options?: readonly { value: string; label: string }[];
}

const options = (...pairs: [string, string][]) => pairs.map(([value, label]) => ({ value, label }));
const YES_NO: [string, string][] = [['sim', 'Sim'], ['nao', 'Não']];

/** Extra questions per service. Names and option values mirror `@knust/validation/leads`. */
export const DETAIL_FIELDS: Record<LeadService, readonly DetailField[]> = {
  'automatizacao-de-processos': [
    { name: 'currentTools', label: 'Ferramentas usadas hoje' },
    { name: 'volume', label: 'Volume da rotina', options: options(['baixo', 'Baixo'], ['medio', 'Médio'], ['alto', 'Alto']) },
    { name: 'frequency', label: 'Frequência da rotina', options: options(['diaria', 'Diária'], ['semanal', 'Semanal'], ['mensal', 'Mensal'], ['eventual', 'Eventual']) },
  ],
  'agentes-de-ia': [
    { name: 'channel', label: 'Canal de uso do agente', options: options(['whatsapp', 'WhatsApp'], ['site', 'Site'], ['email', 'E-mail'], ['interno', 'Uso interno'], ['outro', 'Outro']) },
    { name: 'dataSources', label: 'Fontes de dados' },
    { name: 'humanHandoff', label: 'Precisa transferir para uma pessoa?', options: options(...YES_NO, ['nao-sei', 'Não sei']) },
  ],
  'desenvolvimento-de-software': [
    { name: 'platform', label: 'Plataforma', options: options(['web', 'Web'], ['mobile', 'Mobile'], ['desktop', 'Desktop'], ['api', 'API'], ['outro', 'Outra']) },
    { name: 'stage', label: 'Estágio atual', options: options(['ideia', 'Ideia'], ['prototipo', 'Protótipo'], ['em-andamento', 'Em andamento'], ['legado', 'Sistema legado']) },
    { name: 'stack', label: 'Tecnologias em uso' },
  ],
  'desenvolvimento-web': [
    { name: 'siteType', label: 'Tipo de site', options: options(['institucional', 'Institucional'], ['landing-page', 'Landing page'], ['loja', 'Loja virtual'], ['sistema-web', 'Sistema web'], ['outro', 'Outro']) },
    { name: 'hasDesign', label: 'Já tem design?', options: options(...YES_NO, ['parcial', 'Parcialmente']) },
    { name: 'references', label: 'Referências' },
  ],
  'integracoes-e-apis': [
    { name: 'integrationType', label: 'Tipo de integração', options: options(['api-rest', 'API REST'], ['webhook', 'Webhook'], ['arquivo', 'Arquivo'], ['banco-de-dados', 'Banco de dados'], ['outro', 'Outro']) },
    { name: 'direction', label: 'Sentido dos dados', options: options(['uma-via', 'Uma via'], ['duas-vias', 'Duas vias'], ['nao-sei', 'Não sei']) },
    { name: 'systemsInvolved', label: 'Sistemas envolvidos na integração' },
  ],
  outro: [],
};

export const CONTACT_PAGE = {
  title: 'Contato',
  eyebrow: 'CONTATO',
  heading: 'Conte o que você precisa resolver.',
  lede: 'Descreva o problema. Campos marcados como opcionais podem ficar em branco.',
  optional: '(opcional)',
  select: 'Selecione',
  otherService: 'Outro',
  detailsLegend: 'Sobre o serviço',
  labels: {
    name: 'Nome',
    email: 'E-mail',
    service: 'Serviço de interesse',
    problem: 'Problema que você quer resolver',
    company: 'Empresa',
    segment: 'Segmento',
    systems: 'Sistemas usados hoje',
    deadline: 'Prazo desejado',
    budget: 'Orçamento previsto',
    extra: 'Informações adicionais',
  },
  // TODO(dono): revisar o texto de consentimento. Ao mudar, atualizar LEAD_CONSENT_VERSION.
  consent: 'Autorizo o uso dos dados informados neste formulário para responder a este contato.',
  privacyLink: 'Leia a política de privacidade (abre em nova aba)',
  submit: 'Enviar mensagem',
  sending: 'Enviando…',
  fieldErrors: {
    name: 'Informe seu nome, com 2 a 120 caracteres.',
    email: 'Informe um e-mail válido.',
    service: 'Selecione um serviço.',
    problem: 'Descreva o problema com 10 a 2000 caracteres.',
    company: 'Use até 120 caracteres.',
    segment: 'Use até 80 caracteres.',
    systems: 'Use até 500 caracteres.',
    deadline: 'Use até 80 caracteres.',
    budget: 'Use até 80 caracteres.',
    extra: 'Use até 2000 caracteres.',
    consent: 'Marque a autorização para enviar.',
    detail: 'Use até 300 caracteres.',
  },
  errors: {
    validation: 'Alguns dados não foram aceitos. Revise o formulário e envie novamente.',
    rate: 'Muitas tentativas em pouco tempo. Aguarde alguns minutos e envie novamente.',
    unavailable: 'O formulário está indisponível no momento. Tente novamente mais tarde.',
    network: 'Não foi possível enviar. Verifique sua conexão e tente novamente.',
    server: 'Não foi possível enviar agora. Tente novamente.',
  },
  done: { heading: 'Mensagem recebida.', protocol: 'Protocolo', note: 'Guarde o protocolo para referência.', back: 'Voltar ao início' },
} as const;
