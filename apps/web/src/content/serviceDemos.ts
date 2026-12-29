/** What each service shows: a crop of a real screen, captures of this site or an illustrative diagram. */
import agentes from '../assets/services/agentes.webp';
import automatizacao from '../assets/services/automatizacao.webp';
import software from '../assets/services/software.webp';
import webDesktop from '../assets/services/web-desktop.webp';
import webPhone from '../assets/services/web-phone.webp';
import { findShowcase, type Showcase } from './showcase';

export type ServiceDemo =
  | {
      kind: 'tour';
      project: string;
      projectName: string;
      /** Three screens of the project showcase, in order. */
      steps: readonly [string, string, string];
      image: string;
      width: number;
      height: number;
      alt: string;
      caption: string;
    }
  | { kind: 'web'; caption: string }
  | { kind: 'flow'; caption: string; flow?: Flow };

export interface Flow {
  label: string;
  group: string;
  nodes: readonly { id: string; title: string; text: string }[];
}

const DOMAIN_FLOW: Flow = {
  label: 'Demonstração ilustrativa',
  group: 'Etapas da rotina',
  nodes: [
    { id: 'pedido', title: 'Pedido', text: 'Uma pessoa indica a rotina e as empresas.' },
    { id: 'agente', title: 'Agente', text: 'O agente segue o roteiro e prepara cada etapa.' },
    { id: 'confirmacao', title: 'Confirmação', text: 'Antes de gravar ou enviar, o agente para e uma pessoa confirma.' },
    { id: 'dominio', title: 'Domínio', text: 'Com o aceite, a rotina segue no Domínio.' },
  ],
};

/** Keys follow the order of SERVICES. */
export const SERVICE_DEMOS: Record<string, ServiceDemo> = {
  'automatizacao-de-processos': {
    kind: 'tour',
    project: 'conciliadorzero',
    projectName: 'ConciliadorZero',
    steps: ['previa', 'sugestao', 'confirmada'],
    image: automatizacao,
    width: 780,
    height: 585,
    alt: 'Recorte do ConciliadorZero com uma correspondência sugerida e os botões de aprovar e rejeitar.',
    caption: 'Tela real do ConciliadorZero, com dados fictícios: o motor sugere e quem revisa decide.',
  },
  'agentes-de-ia': {
    kind: 'tour',
    project: 'knust-ai-setup',
    projectName: 'Knust AI Setup',
    steps: ['produto', 'recursos', 'demonstracao'],
    image: agentes,
    width: 714,
    height: 536,
    alt: 'Recorte da página do Knust AI Setup com o que vem no pacote, a começar pelos agentes por papel.',
    caption: 'Tela real da página do Knust AI Setup: um papel para cada etapa da entrega.',
  },
  'desenvolvimento-de-software': {
    kind: 'tour',
    project: 'xtconta',
    projectName: 'XtConta',
    steps: ['upload', 'revisao', 'aprovado'],
    image: software,
    width: 780,
    height: 585,
    alt: 'Recorte do XtConta com os campos extraídos e o valor de baixa confiança marcado.',
    caption: 'Tela real do XtConta, com dados fictícios: cada campo mostra confiança e origem.',
  },
  'desenvolvimento-web': { kind: 'web', caption: 'Capturas deste próprio site, no computador e no celular.' },
  'integracoes-e-apis': { kind: 'flow', caption: 'Toque em cada parte para ver o caminho do dado.' },
  'automacao-dominio': { kind: 'flow', caption: 'Toque em cada parte para ver o caminho da rotina.', flow: DOMAIN_FLOW },
};

export const SERVICE_DEMO_UI = {
  heading: 'Veja como funciona',
  seeProject: 'Ver o projeto',
} as const;

export const WEB_PREVIEW = {
  group: 'Tamanho de tela',
  views: [
    { id: 'desktop', label: 'Computador', image: webDesktop, width: 960, height: 600, alt: 'Página inicial deste site em tela de computador.' },
    { id: 'phone', label: 'Celular', image: webPhone, width: 585, height: 1266, alt: 'Página inicial deste site em tela de celular.' },
  ],
} as const;

export const FLOW_DEMO = {
  label: 'Demonstração ilustrativa',
  group: 'Partes da integração',
  nodes: [
    { id: 'origem', title: 'Sistema de origem', text: 'Algo muda no sistema de origem, que avisa por webhook.' },
    { id: 'api', title: 'API', text: 'A API confere o conteúdo e converte para o formato do destino.' },
    { id: 'destino', title: 'Sistema de destino', text: 'O sistema de destino grava o dado, sem arquivo manual.' },
    { id: 'monitor', title: 'Monitoramento', text: 'Se uma etapa falha, o monitoramento registra e avisa a equipe.' },
  ],
} as const;

/** The three screens a service page walks through, taken from the project showcase. */
export function serviceTour(slug: string): Showcase | undefined {
  const demo = Object.hasOwn(SERVICE_DEMOS, slug) ? SERVICE_DEMOS[slug] : undefined;
  if (demo?.kind !== 'tour') return undefined;
  const showcase = findShowcase(demo.project)!;
  return { ...showcase, steps: demo.steps.map((id) => showcase.steps.find((s) => s.id === id)!) };
}
