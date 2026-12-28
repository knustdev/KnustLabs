/** Story of the Labs home: the hero, three chapters that scroll with the notebook, and the closing turn. Marketing text. */

export const STORY_HERO = {
  eyebrow: 'KNUST LABS · SOFTWARE E AUTOMAÇÃO',
  title: 'Suas horas estão indo para tarefa repetida.',
  text: 'Nota para digitar, extrato para conferir, cliente esperando resposta. Criamos o sistema que faz isso por você.',
  primary: { label: 'Pedir orçamento', to: '/contato' },
  secondary: { label: 'Ver serviços', to: '#servicos' },
} as const;

/** Shown on every illustrative chapter, so no scene reads as a client result. */
export const STORY_NOTE = 'Exemplo ilustrativo';

export const STORY_CHAPTERS = [
  {
    id: 'notas',
    eyebrow: 'NOTAS FISCAIS',
    title: 'Lançar notas fiscais.',
    before: 'Alguém abre cada nota, digita os campos e confere tudo de novo.',
    after: 'O sistema lê a nota, preenche os campos e separa o que precisa de revisão.',
  },
  {
    id: 'extrato',
    eyebrow: 'EXTRATO BANCÁRIO',
    title: 'Conciliar o extrato.',
    before: 'Linha por linha, alguém procura no sistema o par de cada movimento.',
    after: 'Os pares são encontrados por regra. Só a diferença chega até você.',
  },
  {
    id: 'whatsapp',
    eyebrow: 'WHATSAPP',
    title: 'Responder o WhatsApp.',
    before: 'As mesmas perguntas chegam o dia todo e interrompem o trabalho.',
    after: 'O agente responde o que é repetido e chama uma pessoa quando precisa.',
  },
] as const;

export const STORY_LABELS = { before: 'Hoje', after: 'Depois' } as const;

/** Names read by assistive technology on the carousel and its arrows. */
export const STORY_CAROUSEL = { label: 'Da tarefa manual ao automático', previous: 'Slide anterior', next: 'Próximo slide' } as const;

export const STORY_TURN = {
  title: 'Agora roda sozinho.',
  text: 'A tarefa repetida sai da sua mesa. As exceções continuam com a sua equipe.',
  cta: { label: 'Pedir orçamento', to: '/contato' },
} as const;

/** The yearly hours calculator: the visitor's own estimate, times the weeks of a year. It promises no saving. */
export const HOURS_SECTION = {
  id: 'horas',
  title: 'Quanto tempo isso leva por ano?',
  label: 'Horas por semana em tarefa repetida',
  hint: 'Use a sua estimativa.',
  empty: 'Preencha para ver o total.',
  invalid: 'Informe um número maior que 0, até 168.',
  unit: 'horas por ano',
  math: 'Conta: suas horas por semana vezes 52 semanas.',
  cta: { label: 'Pedir orçamento', to: '/contato' },
} as const;

/** Text drawn on the notebook screen, one entry per scene. Illustrative: no figures and no names. */
export const STORY_SCREEN = {
  pending: {
    title: 'Pendências',
    cards: ['Lançar nota', 'Conferir extrato', 'Responder cliente', 'Copiar planilha', 'Cobrar retorno', 'Atualizar cadastro'],
  },
  invoices: {
    title: 'Notas fiscais',
    todo: 'Digitar',
    done: 'Lançada',
    rows: ['Nota de serviço', 'Nota de compra', 'Nota de frete', 'Nota de energia'],
  },
  bank: {
    title: 'Conciliação',
    statement: 'Extrato',
    system: 'Sistema',
    rows: ['Boleto', 'Pix recebido', 'Tarifa', 'Cartão'],
    missing: 'Sem par',
    matched: 'Conciliado',
  },
  chat: {
    title: 'Atendimento',
    questions: ['Qual o valor?', 'Já saiu a entrega?', 'Alguém aí?'],
    answers: ['Segue a tabela.', 'Saiu para entrega.', 'Oi! Posso ajudar?'],
  },
  done: { title: 'Tudo em dia', message: 'Agora roda sozinho.' },
} as const;
