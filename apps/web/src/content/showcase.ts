/**
 * Real screens shown on /projetos/:slug. XtConta: its web app running on a mocked backend with made-up records.
 * Knust AI Setup: the /setup page of this site. Hotspots are pixels of each image, measured at capture time.
 */
import comoFuncionaMobile from '../assets/showcase/knust-ai-setup/como-funciona-mobile.webp';
import comoFunciona from '../assets/showcase/knust-ai-setup/como-funciona.webp';
import demonstracaoMobile from '../assets/showcase/knust-ai-setup/demonstracao-mobile.webp';
import demonstracao from '../assets/showcase/knust-ai-setup/demonstracao.webp';
import produtoMobile from '../assets/showcase/knust-ai-setup/produto-mobile.webp';
import produto from '../assets/showcase/knust-ai-setup/produto.webp';
import recursosMobile from '../assets/showcase/knust-ai-setup/recursos-mobile.webp';
import recursos from '../assets/showcase/knust-ai-setup/recursos.webp';
import aprovadoMobile from '../assets/showcase/xtconta/aprovado-mobile.webp';
import aprovado from '../assets/showcase/xtconta/aprovado.webp';
import correcaoMobile from '../assets/showcase/xtconta/correcao-mobile.webp';
import correcao from '../assets/showcase/xtconta/correcao.webp';
import painelMobile from '../assets/showcase/xtconta/painel-mobile.webp';
import painel from '../assets/showcase/xtconta/painel.webp';
import revisaoMobile from '../assets/showcase/xtconta/revisao-mobile.webp';
import revisao from '../assets/showcase/xtconta/revisao.webp';
import uploadMobile from '../assets/showcase/xtconta/upload-mobile.webp';
import upload from '../assets/showcase/xtconta/upload.webp';

export interface Spot {
  x: number;
  y: number;
  width: number;
  height: number;
}

export interface ShowcaseStep {
  id: string;
  title: string;
  caption: string;
  alt: string;
  /** 1440x900. */
  image: string;
  /** 780 wide, mobileHeight tall. */
  mobileImage: string;
  mobileHeight: number;
  spot: Spot;
  mobileSpot: Spot;
}

export interface Showcase {
  slug: string;
  windowTitle: string;
  steps: readonly ShowcaseStep[];
}

const at = (x: number, y: number, width: number, height: number): Spot => ({ x, y, width, height });

export const SHOWCASE_UI = {
  heading: 'Veja como funciona',
  steps: 'Etapas',
  badge: 'Tela real, dados fictícios',
  previous: 'Anterior',
  next: 'Próximo',
  pause: 'Pausar',
  resume: 'Retomar',
} as const;

export const SHOWCASES: Record<string, Showcase> = {
  xtconta: {
    slug: 'xtconta',
    windowTitle: 'XtConta',
    steps: [
      {
        id: 'upload',
        title: 'Envio de documentos',
        caption: 'Escolha a empresa, a competência e os arquivos; cada um é registrado como recebido.',
        alt: 'Tela de envio do XtConta com dois arquivos de exemplo recebidos.',
        image: upload,
        mobileImage: uploadMobile,
        mobileHeight: 690,
        spot: at(23, 460, 1395, 56),
        mobileSpot: at(30, 613, 750, 75),
      },
      {
        id: 'painel',
        title: 'Painel por status',
        caption: 'Os documentos aparecem por status, com filtros de empresa, categoria e competência.',
        alt: 'Painel do XtConta com contadores por status e documentos de empresas fictícias.',
        image: painel,
        mobileImage: painelMobile,
        mobileHeight: 561,
        spot: at(23, 246, 1395, 52),
        mobileSpot: at(24, 193, 756, 56),
      },
      {
        id: 'revisao',
        title: 'Revisão campo a campo',
        caption: 'Cada campo extraído mostra confiança e origem, e a confiança baixa fica marcada.',
        alt: 'Fila de revisão do XtConta com o campo de valor total marcado por confiança baixa.',
        image: revisao,
        mobileImage: revisaoMobile,
        mobileHeight: 900,
        spot: at(879, 689, 538, 65),
        mobileSpot: at(9, 728, 765, 93),
      },
      {
        id: 'correcao',
        title: 'Correção justificada',
        caption: 'Quem revisa ajusta o valor e precisa escrever a justificativa para corrigir.',
        alt: 'Campo corrigido no XtConta, com justificativa preenchida e botões de decisão.',
        image: correcao,
        mobileImage: correcaoMobile,
        mobileHeight: 691,
        spot: at(878, 736, 540, 94),
        mobileSpot: at(6, 471, 767, 134),
      },
      {
        id: 'aprovado',
        title: 'Encaminhar o aprovado',
        caption: 'O documento aprovado por uma pessoa ganha o botão Encaminhar.',
        alt: 'Painel do XtConta com um documento aprovado e o botão Encaminhar.',
        image: aprovado,
        mobileImage: aprovadoMobile,
        mobileHeight: 416,
        spot: at(1262, 348, 111, 49),
        mobileSpot: at(621, 102, 114, 50),
      },
    ],
  },
  'knust-ai-setup': {
    slug: 'knust-ai-setup',
    windowTitle: 'Knust AI Setup',
    steps: [
      {
        id: 'produto',
        title: 'Um pacote, duas ferramentas',
        caption: 'O instalador leva agentes, skills, regras e memória ao Claude Code, ao Codex ou a ambos.',
        alt: 'Seção Produto da página do Knust AI Setup.',
        image: produto,
        mobileImage: produtoMobile,
        mobileHeight: 900,
        spot: at(68, 174, 519, 128),
        mobileSpot: at(32, 207, 716, 69),
      },
      {
        id: 'recursos',
        title: 'O que vem no pacote',
        caption: 'Agentes por papel, skills, regras, roteador, memória e monitor de limites.',
        alt: 'Seção Recursos da página do Knust AI Setup.',
        image: recursos,
        mobileImage: recursosMobile,
        mobileHeight: 900,
        spot: at(320, 174, 801, 68),
        mobileSpot: at(32, 207, 716, 69),
      },
      {
        id: 'demonstracao',
        title: 'A estrutura por dentro',
        caption: 'Uma ilustração identificada mostra onde ficam agentes, skills e memória.',
        alt: 'Seção Demonstração da página do Knust AI Setup, com a estrutura do pacote.',
        image: demonstracao,
        mobileImage: demonstracaoMobile,
        mobileHeight: 900,
        spot: at(320, 174, 801, 68),
        mobileSpot: at(32, 206, 716, 69),
      },
      {
        id: 'como-funciona',
        title: 'Do plano à instalação',
        caption: 'O instalador vem no pacote; contratação e download pela plataforma estão em desenvolvimento.',
        alt: 'Seção Como funciona da página do Knust AI Setup, com as etapas.',
        image: comoFunciona,
        mobileImage: comoFuncionaMobile,
        mobileHeight: 900,
        spot: at(68, 174, 519, 68),
        mobileSpot: at(32, 208, 716, 69),
      },
    ],
  },
};

export const findShowcase = (slug: string): Showcase | undefined =>
  Object.hasOwn(SHOWCASES, slug) ? SHOWCASES[slug] : undefined;
