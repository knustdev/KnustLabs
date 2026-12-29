/** Knust Labs home content. Marketing text: no figures, percentages, clients, testimonials, prices or deadlines. */

import type { LeadService } from '@knust/validation/leads';

export interface LabsNavItem {
  label: string;
  /** Route path, optionally with a hash that points to a section id of the Labs home. */
  to: string;
}

/** Section ids of the Labs home. */
export const LABS_SECTION_IDS = ['horas', 'servicos', 'projetos', 'processo', 'perguntas', 'comecar'] as const;

export const LABS_NAV: readonly LabsNavItem[] = [
  { label: 'Serviços', to: '/#servicos' },
  { label: 'Projetos', to: '/#projetos' },
  { label: 'Processo', to: '/#processo' },
  { label: 'Contato', to: '/contato' },
];

export const LABS_CTA: LabsNavItem = { label: 'Começar projeto', to: '/contato' };

/** The same button on the home, where the page asks for a quote from top to bottom. */
export const LABS_HOME_CTA: LabsNavItem = { label: 'Pedir orçamento', to: '/contato' };

export type LabsIconName = 'automacao' | 'agentes' | 'software' | 'integracoes';

export const PROCESS_SECTION = { id: 'processo', eyebrow: 'PROCESSO', title: 'Do diagnóstico à entrega.' } as const;

export interface Service {
  slug: string;
  title: string;
  summary: string;
  problems: readonly string[];
  examples: readonly string[];
  deliverables: readonly string[];
  /** Service the quote is filed under, when the lead form does not offer this one. */
  contact?: LeadService;
  /** Legal notice shown on the service page. */
  notice?: string;
}

const DOMINIO_NOTICE =
  'Sem vínculo com a Thomson Reuters. Domínio é marca de seu titular. Transmissão à Receita, assinatura digital e pagamentos continuam com a sua equipe.';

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
  {
    slug: 'automacao-dominio',
    title: 'Automação para a Domínio',
    summary: 'Um agente de IA executa rotinas contábeis no Domínio e para para uma pessoa confirmar antes de gravar ou enviar.',
    problems: ['Fechamento repetido empresa por empresa', 'Notas e extratos importados à mão', 'Guias salvas e enviadas uma a uma'],
    examples: [
      'Fechamento mensal em sequência',
      'Importação de notas fiscais',
      'Importação de extratos',
      'Apuração com conferência',
      'Guias em PDF e e-mail após aprovação',
      'Geração de arquivos SPED e DCTFWeb',
    ],
    deliverables: ['Rotina mapeada com pontos de confirmação', 'Agente configurado para o seu processo', 'Guia de uso e limites'],
    contact: 'integracoes-e-apis',
    notice: DOMINIO_NOTICE,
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
  /** What was built. Only filled with confirmed facts; the page shows a neutral note while it is empty. */
  built?: readonly string[];
  /** Technologies actually used. Only filled with confirmed facts. */
  technologies?: readonly string[];
  /** Legal notice shown on the project page. */
  notice?: string;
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
    category: 'Automação para a Domínio',
    status: 'em-desenvolvimento',
    description: 'Agente de IA para operar rotinas do Domínio, com confirmação humana. Em desenvolvimento.',
    problem: 'Fechamento e envio de guias repetidos empresa por empresa.',
    built: [
      'Roteiro de operação para um agente de IA, com pontos de confirmação',
      'Regras do que o agente nunca faz sozinho',
      'Scripts que atualizam a planilha de fechamento',
    ],
    technologies: ['Claude', 'Python'],
    notice: DOMINIO_NOTICE,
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
  back: 'Todos os projetos',
} as const;

export const findService = (slug: string | undefined): Service | undefined => SERVICES.find((s) => s.slug === slug);
export const findProject = (slug: string | undefined): Project | undefined => PROJECTS.find((p) => p.slug === slug);

/** Contact route that carries the service of interest. */
export const contactHref = (serviceSlug: string): string =>
  `/contato?servico=${encodeURIComponent(findService(serviceSlug)?.contact ?? serviceSlug)}`;

/** Service that matches the project category, when there is one. */
export const serviceForProject = (p: Project): Service | undefined => SERVICES.find((s) => s.title === p.category);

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

export const FAQ_SECTION = { id: 'perguntas', eyebrow: 'PERGUNTAS FREQUENTES', title: 'Antes de começar.' } as const;
/** Final CTA. The id is not `contato`: `/contato` is the route of the contact page. */
export const CTA_SECTION = {
  id: 'comecar',
  title: 'Qual rotina você quer resolver?',
  text: 'Descreva o problema. Respondemos para marcar o diagnóstico.',
  cta: { label: 'Pedir orçamento', to: '/contato' },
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
