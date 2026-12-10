// Fonte: C:\Users\ryanz\Downloads\Setup Knust (TUTORIAL.md secoes 1 a 8, nucleo/agentes/*.md e nucleo/skills/*/SKILL.md) e content/install.ts.
// Comandos vem sempre de INSTALL_TRACKS (literais do tutorial). Nada inventado: temas que o tutorial real nao cobre ficam sem tutorial ("Em breve").
// O pacote nao tem video gravado: nenhum tutorial define `video`. Os dois videos planejados estao em PLANNED_VIDEOS.
import { INSTALL_TRACKS, UNDO_TEXT, type InstallCommand, type Shell } from './install';
import { PRODUCT_GROUPS, PRODUCT_REQUIREMENTS } from './product';

export type TutorialLevel = 'Iniciante' | 'Intermediário';

export type TutorialBlock =
  | { type: 'heading'; text: string }
  | { type: 'paragraph'; text: string }
  | { type: 'list'; items: string[]; ordered?: boolean }
  | { type: 'command'; command: string; label?: string; shell?: Shell }
  | { type: 'warning'; text: string };

export interface TutorialVideo {
  src: string;
  captions?: string;
  poster?: string;
  durationSeconds: number;
  title: string;
}

export interface Tutorial {
  slug: string;
  title: string;
  description: string;
  category: string;
  level: TutorialLevel;
  blocks: TutorialBlock[];
  next?: string;
  video?: TutorialVideo;
  /** Links internos de apoio (downloads, instalação etc.). */
  materials?: TutorialMaterial[];
}

export interface TutorialMaterial {
  label: string;
  to: string;
}

export interface TutorialCategory {
  id: string;
  title: string;
}

export const TUTORIAL_CATEGORIES: TutorialCategory[] = [
  { id: 'comece', title: 'Comece por aqui' },
  { id: 'claude', title: 'Claude Code' },
  { id: 'codex', title: 'Codex' },
  { id: 'instalacao', title: 'Instalação' },
  { id: 'config', title: 'Configuração' },
  { id: 'skills', title: 'Agentes e skills' },
  { id: 'automacoes', title: 'Automações e utilização' },
  { id: 'personalizacao', title: 'Personalização' },
  { id: 'problemas', title: 'Solução de problemas' },
];

export interface PlannedVideo {
  id: string;
  title: string;
  tutorialSlug: string;
}

export const PLANNED_VIDEO_LABEL = 'Vídeo em produção — ainda não publicado';

export const PLANNED_VIDEOS: PlannedVideo[] = [
  { id: 'video-01', title: 'Vídeo 01: instalação com Claude Code', tutorialSlug: 'instalar-com-claude-code' },
  { id: 'video-02', title: 'Vídeo 02: instalação com Codex', tutorialSlug: 'instalar-com-codex' },
];

const WORDS_PER_MINUTE = 200;

function blockText(b: TutorialBlock): string {
  switch (b.type) {
    case 'list':
      return b.items.join(' ');
    case 'command':
      return `${b.label ?? ''} ${b.command}`;
    default:
      return b.text;
  }
}

export function countWords(text: string): number {
  return text.split(/\s+/).filter(Boolean).length;
}

/** Minutos de LEITURA (palavras / 200 por minuto, arredondado para cima, minimo 1). Nao e duracao de video. */
export function readingMinutes(t: Pick<Tutorial, 'title' | 'description' | 'blocks'>): number {
  const words = countWords(`${t.title} ${t.description}`) + t.blocks.reduce((n, b) => n + countWords(blockText(b)), 0);
  return Math.max(1, Math.ceil(words / WORDS_PER_MINUTE));
}

const command = (c: InstallCommand): TutorialBlock => ({ type: 'command', command: c.command, label: c.label, shell: c.shell });

function installBlocks(trackId: 'claude' | 'codex'): TutorialBlock[] {
  const track = INSTALL_TRACKS.find((t) => t.id === trackId)!;
  return track.steps.flatMap((s, i): TutorialBlock[] => [
    { type: 'heading', text: `${i + 1}. ${s.title}` },
    { type: 'paragraph', text: s.body },
    ...(s.tip ? [{ type: 'paragraph', text: s.tip } as const] : []),
    ...(s.warning ? [{ type: 'warning', text: s.warning } as const] : []),
    ...(s.commands ?? []).map(command),
  ]);
}

const findCommand = (text: string): InstallCommand => {
  const c = INSTALL_TRACKS.flatMap((t) => t.steps.flatMap((s) => s.commands ?? [])).find((x) => x.command === text);
  if (!c) throw new Error(`Comando fora de install.ts: ${text}`);
  return c;
};

const INSTALL_MATERIALS: TutorialMaterial[] = [
  { label: 'Downloads do pacote', to: '/conta/downloads' },
  { label: 'Instalação com progresso salvo', to: '/conta/instalacao' },
];

const group = (title: string) => PRODUCT_GROUPS.find((g) => g.title === title)?.items ?? [];

export const AGENTS: { name: string; description: string }[] = [
  { name: 'knust-organizer', description: 'Coordena uma entrega do início ao fim, divide em fatias, despacha implementadores e revisores, roda a validação final e dá o veredito. Normalmente é a própria sessão principal.' },
  { name: 'knust-implementer', description: 'Implementa uma única fatia já planejada, com teste primeiro, dentro da worktree indicada, e devolve o commit com a evidência dos testes. Para fatias simples e bem delimitadas.' },
  { name: 'knust-implementer-plus', description: 'Implementa uma única fatia complexa ou que já falhou com o knust-implementer (concorrência, SQL não trivial, vários módulos), com teste primeiro na worktree indicada, e devolve o commit com a evidência.' },
  { name: 'knust-qa-runner', description: 'Executa as verificações de qualidade do projeto (typecheck, lint, testes, build) e devolve um relatório estruturado das falhas. Só executa comandos; não edita código.' },
  { name: 'knust-slice-reviewer', description: 'Revisa de uma vez todo o conjunto de mudanças entre um SHA base e um SHA head fixos, contra os critérios da issue e a rubrica, e devolve achados bloqueantes e não bloqueantes. Só leitura.' },
  { name: 'knust-code-reviewer', description: 'Revisa código antes de commit ou PR (diff local, branch ou PR) e lista problemas agrupados por severidade, com correção sugerida. Só leitura.' },
  { name: 'knust-security-reviewer', description: 'Revisor de segurança sênior. Procura vulnerabilidades antes de produção e propõe correções aplicáveis. Obrigatório em entregas de risco alto (auth, pagamentos, dados, RLS, migrações, infraestrutura). Só leitura.' },
  { name: 'knust-promoter', description: 'Faz push da branch, abre ou atualiza o PR e faz o merge somente com validação local verde no SHA final e veredito approve do organizador. Procedimento fixo, sem editar código.' },
];

export const SKILLS: { name: string; description: string }[] = [
  { name: 'knust-entrega', description: 'Entrega uma feature, correção, refatoração ou issue de ponta a ponta com papéis por modelo. Use quando o dono pedir para entregar código de produto com critério de aceite.' },
  { name: 'knust-grill', description: 'Interroga um plano ou ideia contra o modelo de domínio e as decisões já documentadas do projeto, afia os termos e atualiza CONTEXT.md e ADRs à medida que as decisões se firmam.' },
  { name: 'knust-to-prd', description: 'Transforma o contexto da conversa atual num PRD (documento de requisitos de produto) e publica no issue tracker do projeto.' },
  { name: 'knust-to-issues', description: 'Quebra um plano, spec ou PRD em issues independentes no tracker do projeto, como fatias verticais finas (tracer bullets) que entregam valor ponta a ponta.' },
  { name: 'knust-triage', description: 'Faz a triagem de issues com uma máquina de estados por labels e papéis. Use para criar uma issue, triar bugs e pedidos recebidos, preparar issues para um agente trabalhar sozinho ou organizar o fluxo de issues.' },
  { name: 'knust-two-axis-review', description: 'Revisa as mudanças desde um ponto fixo em dois eixos: Padrões (segue as regras documentadas do repo?) e Especificação (faz o que a issue ou o PRD pediu, nem mais nem menos?).' },
  { name: 'knust-setup-pipeline', description: 'Prepara um repositório para as skills do Setup Knust: cria o bloco "## Setup Knust" no CLAUDE.md ou AGENTS.md do repo e os documentos em docs/knust/. Rode uma vez por repo, só quando o dono pedir.' },
  { name: 'knust-learning', description: 'Avalia candidatos de melhoria do próprio setup (regras, agentes, skills, roteador) a partir de evidência real das entregas, guarda o estado localmente e deixa cada mudança pendente até o ok do dono.' },
];

export const REQUESTS: [string, string][] = [
  ['"implemente a issue #12"', 'knust-entrega (planeja, implementa por fatia, revisa, valida, faz PR e merge)'],
  ['"desafie meu plano de cobrança"', 'knust-grill'],
  ['"escreva o PRD disso"', 'knust-to-prd'],
  ['"quebre esse PRD em issues"', 'knust-to-issues'],
  ['"faça a triagem das issues novas"', 'knust-triage'],
  ['"isso bate com a issue?"', 'knust-two-axis-review'],
  ['"revise meu diff"', 'knust-code-reviewer'],
  ['"tem falha de segurança aqui?"', 'knust-security-reviewer'],
  ['"rode os testes"', 'knust-qa-runner'],
];

export const TUTORIALS: Tutorial[] = [
  {
    slug: 'comece-por-aqui',
    title: 'Comece por aqui: visão do pacote e do portal',
    description: 'O que é o Setup Knust, o que vem no pacote e onde encontrar cada coisa no portal.',
    category: 'comece',
    level: 'Iniciante',
    next: 'instalar-com-claude-code',
    blocks: [
      { type: 'paragraph', text: 'O Setup Knust é um ambiente completo para o Claude Code e o Codex, independente de qualquer outro kit. Este tutorial mostra o que vem no pacote e como usar o portal.' },
      { type: 'heading', text: 'O que vem no pacote' },
      { type: 'list', items: [
        `${group('Agentes').length} agentes knust-*: organizer, implementer, implementer-plus, qa-runner, slice-reviewer, code-reviewer, security-reviewer e promoter.`,
        `${group('Skills').length} skills knust-*: entrega, grill, to-prd, to-issues, triage, two-axis-review, setup-pipeline e learning.`,
        'Regras e rubricas: código enxuto, segurança, ações externas, custo, banco de dados, documentação e fechamento com nota.',
        'Roteador: escolhe sozinho a skill, o agente e o modelo de cada pedido.',
        'Modelos automáticos: a sessão principal fica num modelo econômico e cada papel usa o próprio modelo.',
        'Segundo cérebro: memória de longo prazo no Obsidian, lida e gravada sozinha.',
        'Ponte Codex e Claude Code, e monitor de limites (pausa aos 85%).',
      ] },
      { type: 'heading', text: 'Antes de começar' },
      { type: 'list', items: PRODUCT_REQUIREMENTS },
      { type: 'paragraph', text: 'Testado no Windows 11 com Node 26.' },
      { type: 'heading', text: 'Como usar o portal' },
      { type: 'list', items: [
        'Meu produto: o que o pacote contém.',
        'Downloads: onde baixar o pacote.',
        'Instalação: passo a passo com progresso salvo neste navegador.',
        'Tutoriais: esta central de aprendizagem.',
        'Minha licença: uso pessoal, intransferível e confidencial. A cópia é marcada com o seu nome.',
      ] },
      { type: 'warning', text: 'É proibido repassar, compartilhar, publicar ou vender o pacote. Veja a licença no próprio pacote (LICENCA.md).' },
    ],
  },
  {
    slug: 'instalar-com-claude-code',
    title: 'Instalar com Claude Code',
    description: 'Passo a passo para instalar o Setup Knust só para o Claude Code, do pré-requisito à primeira utilização.',
    category: 'instalacao',
    level: 'Iniciante',
    next: 'configuracao-inicial',
    materials: INSTALL_MATERIALS,
    blocks: installBlocks('claude'),
  },
  {
    slug: 'instalar-com-codex',
    title: 'Instalar com Codex',
    description: 'Passo a passo para instalar o Setup Knust só para o Codex, do pré-requisito à primeira utilização.',
    category: 'instalacao',
    level: 'Iniciante',
    next: 'configuracao-inicial',
    materials: INSTALL_MATERIALS,
    blocks: installBlocks('codex'),
  },
  {
    slug: 'claude-code-plugins',
    title: 'Claude Code: ativar os plugins',
    description: 'Como confirmar e instalar os plugins context-mode e caveman no Claude Code.',
    category: 'claude',
    level: 'Iniciante',
    next: 'configuracao-inicial',
    blocks: [
      { type: 'paragraph', text: 'Abra o Claude Code. Se os plugins context-mode e caveman não estiverem ativos, rode os comandos abaixo.' },
      ...['/plugin marketplace add mksglu/context-mode', '/plugin install context-mode@context-mode', '/plugin marketplace add JuliusBrussee/caveman', '/plugin install caveman@caveman'].map((c) => command(findCommand(c))),
    ],
  },
  {
    slug: 'codex-hooks',
    title: 'Codex: aprovar os hooks',
    description: 'Como aprovar os hooks do Setup Knust no Codex e reiniciar o aplicativo.',
    category: 'codex',
    level: 'Iniciante',
    next: 'configuracao-inicial',
    blocks: [
      { type: 'paragraph', text: 'Abra o Codex e aprove os hooks em Settings > Hooks. Reinicie o Codex.' },
      { type: 'warning', text: INSTALL_TRACKS.find((t) => t.id === 'codex')!.steps.find((s) => s.id === 'configuracao')!.warning! },
    ],
  },
  {
    slug: 'configuracao-inicial',
    title: 'Cofre do segundo cérebro e como desfazer',
    description: 'Onde fica o cofre, como mudar o local e como restaurar o backup.',
    category: 'config',
    level: 'Iniciante',
    next: 'utilizacao-do-setup',
    blocks: [
      { type: 'heading', text: 'Cofre do segundo cérebro' },
      { type: 'paragraph', text: 'O cofre padrão é Documentos\\segundo cérebro (dentro do OneDrive, se existir). Para outro local, use --cofre.' },
      command(findCommand('node instalar.mjs ambos --cofre "D:\\Meu Cofre"')),
      { type: 'warning', text: 'Nunca grave segredos no cofre: ele sincroniza na nuvem.' },
      { type: 'heading', text: 'Desfazer' },
      { type: 'paragraph', text: UNDO_TEXT },
    ],
  },
  {
    slug: 'utilizacao-do-setup',
    title: 'Utilização do setup e automações',
    description: 'Como pedir as coisas: o roteador escolhe a skill, o agente e o modelo sozinho.',
    category: 'automacoes',
    level: 'Intermediário',
    next: 'skills-e-agentes',
    blocks: [
      { type: 'paragraph', text: 'Não é preciso citar skill nem agente: o roteador escolhe sozinho.' },
      { type: 'heading', text: 'Em cada repositório' },
      { type: 'paragraph', text: 'Peça ao agente. Ele roda knust-setup-pipeline, que cria docs/knust/ e .knust/memoria/.' },
      command(findCommand('prepare este repositório para o Setup Knust')),
      { type: 'heading', text: 'O que você pede e o que o setup usa' },
      { type: 'list', items: REQUESTS.map(([ask, use]) => `${ask}: ${use}`) },
      { type: 'heading', text: 'Modelos automáticos' },
      { type: 'list', ordered: true, items: [
        'Pedido pesado (arquitetura, investigação ou construção com mais de 3.000 caracteres): a sessão chama o subagente Plan em opus para planejar. Não abre plan mode nem pede aprovação. Até o plano existir, a trava bloqueia alterações em arquivos.',
        'Execução: a sessão (sonnet) organiza. O código vai para o knust-implementer (haiku) ou para o knust-implementer-plus (sonnet), os testes para o knust-qa-runner (sonnet) e a revisão para os revisores (opus).',
        'Risco alto (login, pagamentos, RLS, migrações, dados de clientes): depois do plano, a sessão mostra um resumo e espera um "ok" seu.',
        'Para pular o planejamento numa sessão, diga "sem plano".',
      ] },
    ],
  },
  {
    slug: 'skills-e-agentes',
    title: 'Skills e agentes do pacote',
    description: 'A lista dos 8 agentes e das 8 skills knust-* e como conferir se estão instalados.',
    category: 'skills',
    level: 'Intermediário',
    blocks: [
      { type: 'heading', text: 'Agentes' },
      { type: 'list', items: AGENTS.map((a) => `${a.name}: ${a.description}`) },
      { type: 'heading', text: 'Skills' },
      { type: 'list', items: SKILLS.map((s) => `${s.name}: ${s.description}`) },
      { type: 'heading', text: 'Verificação' },
      { type: 'paragraph', text: 'Rode no Git Bash.' },
      command(findCommand('ls ~/.claude/agents/knust-* ~/.claude/skills | grep knust')),
      command(findCommand('ls ~/.codex/agents/knust-* ~/.agents/skills | grep knust')),
    ],
  },
];

export function getTutorial(slug: string): Tutorial | undefined {
  return TUTORIALS.find((t) => t.slug === slug);
}

export function plannedVideoFor(slug: string): PlannedVideo | undefined {
  return PLANNED_VIDEOS.find((v) => v.tutorialSlug === slug);
}

/** Entradas para a busca global do portal (o integrador as junta a PORTAL_SEARCH). */
export function tutorialSearchEntries(): { label: string; to: string; hint: string }[] {
  return TUTORIALS.map((t) => ({ label: t.title, to: `/conta/tutoriais/${t.slug}`, hint: 'Tutoriais' }));
}
