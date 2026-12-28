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

export const LABS_HERO = {
  eyebrow: 'KNUST LABS · SOFTWARE E AUTOMAÇÃO',
  titleLead: 'Sua rotina,',
  titleRest: 'no',
  titleAccent: 'automático.',
  description:
    'Criamos sistemas, integrações e agentes de IA que leem, conferem e movem dados. As exceções ficam com a sua equipe.',
  primary: { label: 'Ver serviços', to: '#servicos' },
  secondary: { label: 'Falar do projeto', to: '/contato' },
} as const;

export type LabsIconName = 'automacao' | 'agentes' | 'software' | 'integracoes';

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

export const PROBLEMS_SECTION = { id: 'desafios', eyebrow: 'DESAFIOS', title: 'Onde a rotina trava.' } as const;

export const FLOW_SECTION = {
  id: 'fluxo',
  eyebrow: 'AUTOMAÇÃO NA PRÁTICA',
  title: 'Um documento, do recebimento ao destino.',
  disclaimer: 'Demonstração ilustrativa: dados fictícios, não são resultados de clientes.',
} as const;

export interface FlowStep {
  id: string;
  title: string;
  /** Generic illustrative lines. No figures, amounts, client names or metrics. */
  lines: readonly string[];
}

export const FLOW_STEPS: readonly FlowStep[] = [
  { id: 'recebimento', title: 'Recebimento', lines: ['Documento recebido', 'Origem identificada', 'Informações colocadas na fila'] },
  { id: 'processamento', title: 'Leitura', lines: ['Leitura do conteúdo', 'Dados extraídos', 'Campos classificados'] },
  { id: 'validacao', title: 'Validação', lines: ['Campo validado', 'Regra de conferência aplicada', 'Cruzamento com o cadastro'] },
  { id: 'excecoes', title: 'Exceções', lines: ['Exceção encontrada: valor divergente', 'Item separado do fluxo automático', 'Motivo registrado'] },
  { id: 'aprovacao', title: 'Aprovação humana', lines: ['Aguardando aprovação', 'Responsável avisado', 'Decisão registrada no histórico'] },
  { id: 'conclusao', title: 'Conclusão', lines: ['Fluxo concluído', 'Resultado registrado', 'Dados enviados ao sistema de destino'] },
];

export const PROCESS_SECTION = { id: 'processo', eyebrow: 'PROCESSO', title: 'Do diagnóstico à entrega.' } as const;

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
    summary: 'O sistema executa a rotina por regras e registra cada execução.',
    problems: ['Dados redigitados entre sistemas', 'Tarefas manuais todo período', 'Aprovações perdidas em mensagens'],
    examples: [
      'Rotinas administrativas',
      'Rotinas contábeis',
      'Leitura de documentos',
      'Fechamentos do período',
      'Passagem de dados',
      'Fluxos de aprovação',
    ],
    deliverables: ['Fluxo em funcionamento', 'Registro das execuções', 'Documentação da rotina'],
  },
  {
    slug: 'agentes-de-ia',
    title: 'Agentes de IA',
    summary: 'Leem o conteúdo, usam ferramentas e chamam uma pessoa quando a decisão exige.',
    problems: ['Informação espalhada', 'Triagem manual pela equipe', 'Conteúdo que precisa ser interpretado'],
    examples: [
      'Agentes personalizados',
      'Assistentes internos',
      'Agentes com ferramentas',
      'Claude e outros modelos',
      'Extração de informações',
      'Revisão humana',
    ],
    deliverables: ['Agente configurado', 'Regras de revisão humana', 'Guia de uso e manutenção'],
  },
  {
    slug: 'desenvolvimento-de-software',
    title: 'Desenvolvimento de software',
    summary: 'Sistema desenhado a partir do seu processo, pronto para receber novas etapas.',
    problems: ['Ferramentas prontas que não atendem', 'Planilhas que viraram sistema', 'Dados sem visão única'],
    examples: ['Sistemas internos', 'Plataformas SaaS', 'Aplicações web', 'Painéis', 'Sistemas de gestão', 'Produtos sob medida'],
    deliverables: ['Aplicação publicada', 'Código-fonte e documentação', 'Orientação para evoluir'],
  },
  {
    slug: 'desenvolvimento-web',
    title: 'Desenvolvimento web',
    summary: 'Sites e portais, com foco em velocidade, leitura e acessibilidade.',
    problems: ['Site que não explica a empresa', 'Visitas que não viram contato', 'Portal isolado da operação'],
    examples: ['Sites institucionais', 'Páginas de venda', 'Portais empresariais', 'Aplicações web', 'Páginas interativas'],
    deliverables: ['Site ou portal publicado', 'Conteúdo organizado', 'Orientação de manutenção'],
  },
  {
    slug: 'integracoes-e-apis',
    title: 'Integrações e APIs',
    summary: 'APIs e webhooks levam o dado entre sistemas, sem arquivo manual.',
    problems: ['Sistemas que não se falam', 'Dados diferentes em cada plataforma', 'Exportar e importar arquivos à mão'],
    examples: ['Integrações entre sistemas', 'APIs sob medida', 'Webhooks', 'Sincronização de dados', 'Troca entre plataformas'],
    deliverables: ['Integração em funcionamento', 'API documentada', 'Monitoramento de falhas'],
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
  'produto-proprio': 'Produto da Knust Labs, mantido pela equipe.',
  interno: 'Uso interno, sem oferta pública.',
  demo: 'Demonstração ilustrativa, sem dados de clientes.',
  'em-desenvolvimento': 'Em desenvolvimento. O escopo ainda pode mudar.',
};

// TODO(dono): confirmar status e descrição de NotaScan, ConciliadorZero, XtConta e Automação para a Domínio Web.
// Os quatro são placeholders neutros: não afirmam entrega a clientes.
export const PROJECTS: readonly Project[] = [
  {
    slug: 'knust-ai-setup',
    name: 'Knust AI Setup',
    category: 'Agentes de IA',
    status: 'produto-proprio',
    description: 'Agentes, skills e regras para desenvolver software com IA.',
    problem: 'Falta de um fluxo repetível com agentes de IA.',
    link: '/setup',
  },
  {
    slug: 'notascan',
    name: 'NotaScan',
    category: 'Automatização de processos',
    status: 'em-desenvolvimento',
    description: 'Leitura e organização de documentos fiscais.',
    problem: 'Documentos processados à mão.',
  },
  {
    slug: 'conciliadorzero',
    name: 'ConciliadorZero',
    category: 'Automatização de processos',
    status: 'em-desenvolvimento',
    description: 'Conciliação de informações financeiras.',
    problem: 'Conferências manuais e fechamentos demorados.',
  },
  {
    slug: 'xtconta',
    name: 'XtConta',
    category: 'Desenvolvimento de software',
    status: 'interno',
    description: 'Apoio interno a rotinas contábeis.',
    problem: 'Redigitação e informações dispersas.',
  },
  {
    slug: 'automacao-dominio-web',
    name: 'Automação para a Domínio Web',
    category: 'Integrações e APIs',
    status: 'em-desenvolvimento',
    description: 'Estudo de integração com o Domínio, ainda sem operação em uso.',
    problem: 'Tarefas repetidas entre sistemas contábeis.',
  },
];

export const SERVICES_SECTION = {
  id: 'servicos',
  eyebrow: 'SERVIÇOS',
  title: 'O que fazemos, por tipo de problema.',
  cta: 'Ver detalhes',
} as const;

export const PROJECTS_SECTION = {
  id: 'projetos',
  eyebrow: 'PROJETOS',
  title: 'Produtos e projetos.',
  note: 'O selo diz se é produto próprio, interno, demonstração ou em desenvolvimento.',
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
  ctaTitle: 'Qual é o seu caso?',
  others: 'Outros serviços',
  back: 'Todos os serviços',
} as const;

export const PROJECT_PAGE = {
  eyebrow: 'PROJETO',
  problem: 'Problema',
  solution: 'Solução',
  built: 'O que foi construído',
  builtEmpty: 'Detalhes técnicos serão publicados quando confirmados.',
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
  { slug: 'redigitacao', problem: 'Redigitação', solution: 'O dado é digitado uma vez e a integração o replica.' },
  { slug: 'processos-manuais', problem: 'Processos manuais repetitivos', solution: 'A rotina roda sozinha e registra cada execução.' },
  { slug: 'fechamentos-demorados', problem: 'Fechamentos demorados', solution: 'Um fluxo reúne, confere e consolida o período.' },
  { slug: 'falta-de-integracao', problem: 'Falta de integração entre sistemas', solution: 'APIs e webhooks mantêm as plataformas em sincronia.' },
  { slug: 'documentos-manuais', problem: 'Processamento manual de documentos', solution: 'A IA lê e classifica. Uma pessoa revisa.' },
  { slug: 'informacoes-dispersas', problem: 'Informações dispersas', solution: 'Painéis e assistentes juntam os dados.' },
  { slug: 'ferramentas-inadequadas', problem: 'Ferramentas que não atendem à operação', solution: 'Software desenhado a partir do seu processo.' },
];

export interface ProcessStep {
  /** Position in the sequence; the UI pads it. Kept out of the text fields. */
  order: number;
  title: string;
  description: string;
}

export const PROCESS: readonly ProcessStep[] = [
  { order: 1, title: 'Diagnóstico', description: 'Mapeamos a operação, os sistemas e o problema.' },
  { order: 2, title: 'Planejamento', description: 'Definimos escopo, arquitetura e ordem das entregas.' },
  { order: 3, title: 'Desenvolvimento', description: 'Construímos em etapas, com você acompanhando.' },
  { order: 4, title: 'Testes e validação', description: 'Testamos a entrega contra o escopo.' },
  { order: 5, title: 'Entrega', description: 'Publicamos e entregamos a documentação.' },
];

export interface Differential {
  slug: string;
  title: string;
  description: string;
}

export const DIFFERENTIALS: readonly Differential[] = [
  { slug: 'escopo-alinhado', title: 'Escopo antes do código', description: 'Você sabe o que será feito antes de começarmos.' },
  { slug: 'solucoes-personalizadas', title: 'Sob medida', description: 'Partimos do seu processo, não de um modelo pronto.' },
  { slug: 'validacao-funcional', title: 'Validação funcional', description: 'Testamos cada entrega contra o combinado.' },
  { slug: 'seguranca-na-arquitetura', title: 'Segurança no desenho', description: 'Acessos, dados e segredos são definidos na arquitetura.' },
  { slug: 'documentacao', title: 'Documentação', description: 'Você recebe instruções de uso e manutenção.' },
  { slug: 'comunicacao', title: 'Comunicação', description: 'Você acompanha o andamento do trabalho.' },
  { slug: 'arquitetura-evolutiva', title: 'Pronto para crescer', description: 'Estrutura pensada para receber novas funções.' },
];

export const DIFFERENTIALS_SECTION = { id: 'diferenciais', eyebrow: 'DIFERENCIAIS', title: 'O que vale em todo projeto.' } as const;
export const FAQ_SECTION = { id: 'perguntas', eyebrow: 'PERGUNTAS FREQUENTES', title: 'Antes de começar.' } as const;
/** Final CTA. The id is not `contato`: `/contato` is the route of the contact page. */
export const CTA_SECTION = {
  id: 'comecar',
  title: 'Qual rotina você quer resolver?',
  text: 'Descreva o problema. Respondemos para marcar o diagnóstico.',
  cta: { label: 'Começar um projeto', to: '/contato' },
} as const;

export interface FaqItem {
  id: string;
  question: string;
  answer: string;
}

// TODO(dono): validar condições comerciais (orçamento, entrega, suporte). Sem prazos, preços ou garantias até a validação.
export const LABS_FAQ:readonly FaqItem[] = [
  { id: 'como-contratar', question: 'Como contratar a Knust Labs?', answer: 'Descreva o problema na página de contato. Respondemos para marcar o diagnóstico.' },
  { id: 'orcamento', question: 'Como funciona o orçamento?', answer: 'Sai depois do diagnóstico, com as condições em proposta.' },
  { id: 'tecnologias', question: 'Quais tecnologias são utilizadas?', answer: 'Depende do problema: aplicações web, APIs, bancos de dados e modelos de IA. A proposta justifica a escolha.' },
  { id: 'personalizada', question: 'A solução é personalizada?', answer: 'Sim. Parte do seu processo e do escopo acertado no diagnóstico.' },
  { id: 'segmentos', question: 'Quais segmentos são atendidos?', answer: 'Empresas de vários segmentos que precisem de software, automação ou IA. Vemos o seu caso no diagnóstico.' },
  { id: 'entrega', question: 'Como funciona a entrega?', answer: 'Em etapas, com validação do combinado e documentação.' },
  { id: 'suporte', question: 'Existe suporte após a entrega?', answer: 'É combinado em proposta, conforme o projeto.' },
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
    { name: 'siteType', label: 'Tipo de site', options: options(['institucional', 'Institucional'], ['landing-page', 'Página de venda'], ['loja', 'Loja virtual'], ['sistema-web', 'Sistema web'], ['outro', 'Outro']) },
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
  heading: 'O que você precisa resolver?',
  lede: 'Descreva o problema. Campos opcionais podem ficar em branco.',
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
