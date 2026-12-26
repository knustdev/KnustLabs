/**
 * Real screens shown on the home stage and on /projetos/:slug. XtConta, NotaScan and ConciliadorZero: their web apps
 * running on mocked backends with made-up records. Knust AI Setup: the /setup page of this site.
 * Hotspots are pixels of each image, measured at capture time.
 */
import nsLoginMobile from '../assets/showcase/notascan/login-mobile.webp';
import nsLogin from '../assets/showcase/notascan/login.webp';
import nsEscritorioMobile from '../assets/showcase/notascan/escritorio-mobile.webp';
import nsEscritorio from '../assets/showcase/notascan/escritorio.webp';
import nsMenuMobile from '../assets/showcase/notascan/menu-mobile.webp';
import nsMenu from '../assets/showcase/notascan/menu.webp';
import czPreviaMobile from '../assets/showcase/conciliadorzero/previa-mobile.webp';
import czPrevia from '../assets/showcase/conciliadorzero/previa.webp';
import czListaMobile from '../assets/showcase/conciliadorzero/lista-mobile.webp';
import czLista from '../assets/showcase/conciliadorzero/lista.webp';
import czLancamentosMobile from '../assets/showcase/conciliadorzero/lancamentos-mobile.webp';
import czLancamentos from '../assets/showcase/conciliadorzero/lancamentos.webp';
import czSugestaoMobile from '../assets/showcase/conciliadorzero/sugestao-mobile.webp';
import czSugestao from '../assets/showcase/conciliadorzero/sugestao.webp';
import czConfirmadaMobile from '../assets/showcase/conciliadorzero/confirmada-mobile.webp';
import czConfirmada from '../assets/showcase/conciliadorzero/confirmada.webp';
import czAuditoriaMobile from '../assets/showcase/conciliadorzero/auditoria-mobile.webp';
import czAuditoria from '../assets/showcase/conciliadorzero/auditoria.webp';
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
  /** Says what is real on screen; only mentions made-up data where there are records. */
  badge: string;
  steps: readonly ShowcaseStep[];
}

const at = (x: number, y: number, width: number, height: number): Spot => ({ x, y, width, height });

const MADE_UP = 'Tela real, dados fictícios';

export const SHOWCASE_UI = {
  heading: 'Veja como funciona',
  steps: 'Etapas',
  previous: 'Anterior',
  next: 'Próximo',
  pause: 'Pausar',
  resume: 'Retomar',
} as const;

export const SHOWCASES: Record<string, Showcase> = {
  notascan: {
    slug: 'notascan',
    windowTitle: 'NotaScan',
    badge: MADE_UP,
    steps: [
      {
        id: 'login',
        title: 'Entrada com conta',
        caption: 'O acesso começa com e-mail e senha.',
        alt: 'Tela de entrada do NotaScan com e-mail de exemplo preenchido.',
        image: nsLogin,
        mobileImage: nsLoginMobile,
        mobileHeight: 900,
        spot: at(510, 318, 421, 54),
        mobileSpot: at(74, 566, 632, 96),
      },
      {
        id: 'escritorio',
        title: 'Escolha do escritório',
        caption: 'Quem participa de mais de um escritório escolhe em qual trabalhar.',
        alt: 'Tela do NotaScan com dois escritórios fictícios para escolher.',
        image: nsEscritorio,
        mobileImage: nsEscritorioMobile,
        mobileHeight: 900,
        spot: at(482, 104, 477, 225),
        mobileSpot: at(24, 184, 732, 400),
      },
      {
        id: 'menu',
        title: 'Menu fiscal',
        caption: 'O menu fiscal já está montado; os módulos fiscais estão em construção.',
        alt: 'Menu fiscal do NotaScan e a visão geral fiscal, marcada como em construção.',
        image: nsMenu,
        mobileImage: nsMenuMobile,
        mobileHeight: 900,
        spot: at(0, 71, 297, 740),
        mobileSpot: at(0, 176, 780, 268),
      },
    ],
  },
  conciliadorzero: {
    slug: 'conciliadorzero',
    windowTitle: 'ConciliadorZero',
    badge: MADE_UP,
    steps: [
      {
        id: 'previa',
        title: 'Prévia da importação',
        caption: 'Antes de gravar, a prévia mostra linhas lidas, colunas detectadas e uma amostra.',
        alt: 'Prévia de importação do ConciliadorZero com um extrato de exemplo.',
        image: czPrevia,
        mobileImage: czPreviaMobile,
        mobileHeight: 900,
        spot: at(338, 268, 1080, 149),
        mobileSpot: at(24, 552, 732, 200),
      },
      {
        id: 'lista',
        title: 'Lista de conciliações',
        caption: 'Cada conciliação aparece com período, situação e o que ficou pendente.',
        alt: 'Histórico do ConciliadorZero com duas conciliações de exemplo.',
        image: czLista,
        mobileImage: czListaMobile,
        mobileHeight: 900,
        spot: at(361, 263, 1033, 154),
        mobileSpot: at(66, 512, 648, 240),
      },
      {
        id: 'lancamentos',
        title: 'Resultado da execução',
        caption: 'A conciliação resume lançamentos reconciliados, pendentes e divergentes.',
        alt: 'Resumo de uma conciliação de exemplo no ConciliadorZero.',
        image: czLancamentos,
        mobileImage: czLancamentosMobile,
        mobileHeight: 900,
        spot: at(338, 95, 1080, 97),
        mobileSpot: at(24, 168, 732, 590),
      },
      {
        id: 'sugestao',
        title: 'Sugestão para decidir',
        caption: 'O motor sugere a correspondência; quem revisa aprova ou rejeita.',
        alt: 'Correspondência sugerida no ConciliadorZero, com botões de aprovar e rejeitar.',
        image: czSugestao,
        mobileImage: czSugestaoMobile,
        mobileHeight: 900,
        spot: at(1202, 217, 192, 45),
        mobileSpot: at(66, 534, 648, 80),
      },
      {
        id: 'confirmada',
        title: 'Decisão confirmada',
        caption: 'A correspondência aprovada fica confirmada e a decisão pode ser estornada.',
        alt: 'Correspondência confirmada no ConciliadorZero, com botão de estornar a decisão.',
        image: czConfirmada,
        mobileImage: czConfirmadaMobile,
        mobileHeight: 900,
        spot: at(361, 188, 1033, 105),
        mobileSpot: at(66, 374, 648, 266),
      },
      {
        id: 'auditoria',
        title: 'Trilha de auditoria',
        caption: 'Os eventos da conciliação ficam registrados com data e hora.',
        alt: 'Trilha de auditoria de uma conciliação de exemplo no ConciliadorZero.',
        image: czAuditoria,
        mobileImage: czAuditoriaMobile,
        mobileHeight: 900,
        spot: at(361, 721, 1033, 133),
        mobileSpot: at(66, 458, 648, 236),
      },
    ],
  },
  xtconta: {
    slug: 'xtconta',
    windowTitle: 'XtConta',
    badge: MADE_UP,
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
        caption: 'O documento aprovado ganha o botão Encaminhar.',
        alt: 'Painel do XtConta com o recibo de exemplo aprovado, o valor corrigido e o botão Encaminhar.',
        image: aprovado,
        mobileImage: aprovadoMobile,
        mobileHeight: 433,
        spot: at(1255, 383, 111, 49),
        mobileSpot: at(607, 144, 118, 52),
      },
    ],
  },
  'knust-ai-setup': {
    slug: 'knust-ai-setup',
    windowTitle: 'Knust AI Setup',
    badge: 'Tela real',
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
