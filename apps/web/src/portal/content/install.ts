// Fonte: C:\Users\ryanz\Downloads\Setup Knust\TUTORIAL.md (secoes 1, 2, 4, 7, 8) e instalar.mjs (flags --cofre e --aceito).
// Comandos copiados literalmente do tutorial. Nada fora dessas fontes: o tutorial nao lista erros comuns, entao nao ha bloco de erros.
export type Shell = 'bash' | 'powershell' | 'claude' | 'codex';
export type InstallCommand = { command: string; label?: string; shell: Shell };
export type InstallStep = {
  id: string;
  title: string;
  body: string;
  commands?: InstallCommand[];
  warning?: string;
};
export type InstallTrack = { id: 'claude' | 'codex'; label: string; steps: InstallStep[] };

const FECHAR_ABRIR = 'Feche o Claude Code e o Codex. Abra o terminal na pasta do Setup Knust.';
const COFRE: InstallCommand = { command: 'node instalar.mjs ambos --cofre "D:\\Meu Cofre"', label: 'Cofre em outro local', shell: 'powershell' };
const ACEITE = 'O instalador mostra a licença e pede que você digite ACEITO. Sem o aceite, ele não instala nada. Também aceita a opção --aceito.';
const BACKUP = 'Antes de alterar qualquer arquivo, o instalador faz backup em ~/.setup-knust-backup/<data>/. Pode rodar de novo quantas vezes quiser.';
const ULTIMA = 'Em cada repositório, peça ao agente. Ele roda knust-setup-pipeline, que cria docs/knust/ e .knust/memoria/. Não é preciso citar skill nem agente: o roteador escolhe sozinho.';
const PEDIDO: InstallCommand = { command: 'prepare este repositório para o Setup Knust', label: 'Peça ao agente', shell: 'claude' };

export const INSTALL_TRACKS: InstallTrack[] = [
  {
    id: 'claude',
    label: 'Claude Code',
    steps: [
      {
        id: 'prerequisitos',
        title: 'Pré-requisitos',
        body: 'Node.js 20 ou superior. Git e GitHub CLI com login. Claude Code instalado e com login feito. Obsidian é opcional, só para ver o cofre.',
        commands: [{ command: 'node --version', shell: 'powershell' }],
      },
      { id: 'preparar', title: 'Preparar o computador', body: FECHAR_ABRIR },
      {
        id: 'ferramentas',
        title: 'Ferramentas',
        body: 'Confirme o login do GitHub CLI.',
        commands: [{ command: 'gh auth login', shell: 'powershell' }],
      },
      { id: 'terminal', title: 'Abrir o terminal', body: 'Abra o terminal na pasta do Setup Knust (a pasta que contém instalar.mjs).' },
      {
        id: 'instalar',
        title: 'Instalar o setup',
        body: `${ACEITE} ${BACKUP}`,
        commands: [{ command: 'node instalar.mjs claude', label: 'Só Claude Code', shell: 'powershell' }],
      },
      {
        id: 'configuracao',
        title: 'Configuração inicial',
        body: 'O cofre padrão é Documentos\\segundo cérebro (dentro do OneDrive, se existir). Para outro local, use --cofre. Depois, abra o Claude Code. Se os plugins context-mode e caveman não estiverem ativos, rode os comandos abaixo.',
        commands: [
          COFRE,
          { command: '/plugin marketplace add mksglu/context-mode', shell: 'claude' },
          { command: '/plugin install context-mode@context-mode', shell: 'claude' },
          { command: '/plugin marketplace add JuliusBrussee/caveman', shell: 'claude' },
          { command: '/plugin install caveman@caveman', shell: 'claude' },
        ],
      },
      {
        id: 'verificacao',
        title: 'Verificação',
        body: 'No Claude Code, confira opusplan e os 8 agentes knust-*. Depois rode no Git Bash.',
        commands: [
          { command: '/model', shell: 'claude' },
          { command: '/agents', shell: 'claude' },
          { command: 'ls ~/.claude/agents/knust-* ~/.claude/skills | grep knust', shell: 'bash' },
          { command: 'node ~/.segundo-cerebro/cerebro.mjs teste "C:/caminho/projeto" "texto de um pedido"', shell: 'bash' },
          { command: 'node --test ~/.segundo-cerebro/ponte.test.mjs ~/.claude/monitor-limites/monitor.test.mjs', shell: 'bash' },
        ],
      },
      { id: 'uso', title: 'Primeira utilização', body: ULTIMA, commands: [PEDIDO] },
    ],
  },
  {
    id: 'codex',
    label: 'Codex',
    steps: [
      {
        id: 'prerequisitos',
        title: 'Pré-requisitos',
        body: 'Node.js 20 ou superior. Git e GitHub CLI com login. Codex instalado e com login feito. Obsidian é opcional, só para ver o cofre.',
        commands: [{ command: 'node --version', shell: 'powershell' }],
      },
      {
        id: 'acessar',
        title: 'Instalar e acessar o Codex',
        body: 'O tutorial exige o Codex instalado e com login feito. Confirme o login do GitHub CLI.',
        commands: [{ command: 'gh auth login', shell: 'powershell' }],
      },
      { id: 'ambiente', title: 'Preparar o ambiente', body: FECHAR_ABRIR },
      {
        id: 'configuracao',
        title: 'Configuração',
        body: 'O cofre padrão é Documentos\\segundo cérebro (dentro do OneDrive, se existir). Para outro local, use --cofre.',
        commands: [COFRE],
        warning:
          'Os nomes de modelo do Codex (gpt-6.2-astra, gpt-6.2-sol, gpt-6-luna, gpt-6.1-terra) dependem da sua conta. Se algum não existir, troque codex_model em nucleo/agentes/*.md e o model em codex/config.setup-knust.toml, e rode o instalador de novo.',
      },
      {
        id: 'instalar',
        title: 'Instalar o setup',
        body: `${ACEITE} ${BACKUP}`,
        commands: [{ command: 'node instalar.mjs codex', label: 'Só Codex', shell: 'powershell' }],
      },
      {
        id: 'verificacao',
        title: 'Verificação',
        body: 'Abra o Codex e aprove os hooks em Settings > Hooks. Reinicie o Codex. Depois rode no Git Bash.',
        commands: [
          { command: 'ls ~/.codex/agents/knust-* ~/.agents/skills | grep knust', shell: 'bash' },
          { command: 'node ~/.segundo-cerebro/cerebro.mjs teste "C:/caminho/projeto" "texto de um pedido"', shell: 'bash' },
        ],
      },
      { id: 'uso', title: 'Primeira utilização', body: ULTIMA, commands: [{ ...PEDIDO, shell: 'codex' }] },
    ],
  },
];

export const UNDO_TEXT =
  'Os arquivos alterados estão em ~/.setup-knust-backup/<data>/, na mesma estrutura da sua pasta de usuário. Copie de volta o que quiser restaurar.';
