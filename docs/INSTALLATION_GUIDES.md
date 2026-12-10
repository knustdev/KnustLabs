# Guias de instalação

Atualizado: 2026-12-09. Página: `/conta/instalacao`. Fonte do conteúdo: `apps/web/src/portal/content/install.ts` (`INSTALL_TRACKS`, `UNDO_TEXT`). Origem de todos os comandos: `TUTORIAL.md` do pacote (`C:\Users\ryanz\Downloads\Setup Knust\TUTORIAL.md`, seções 1, 2, 4, 7 e 8) e a flag `--aceito` do `instalar.mjs`. Vídeos: [TUTORIAL_VIDEO_PRODUCTION.md](TUTORIAL_VIDEO_PRODUCTION.md). Rotas: [CUSTOMER_PORTAL_ROUTES.md](CUSTOMER_PORTAL_ROUTES.md).

A página tem duas trilhas independentes (abas), cada uma com progresso próprio em `localStorage` (chave por trilha) e botões de copiar comando (`CopyCommand`). Não há instalação feita pelo portal: o cliente roda tudo no próprio computador.

## 1. Trilha Claude Code

| # | Passo | Comando | Origem no TUTORIAL |
|---|---|---|---|
| 1 | Pré-requisitos | `node --version` | Seção 1 (Node 20+) e seção 9 |
| 2 | Preparar o computador | (sem comando) fechar Claude Code e Codex | Seção 2 |
| 3 | Ferramentas | `gh auth login` | Seção 1, item 2 |
| 4 | Abrir o terminal | (sem comando) pasta com `instalar.mjs` | Seção 2 |
| 5 | Instalar o setup | `node instalar.mjs claude` | Seção 2 |
| 6 | Configuração inicial | `node instalar.mjs ambos --cofre "D:\Meu Cofre"` (cofre em outro local); `/plugin marketplace add mksglu/context-mode`; `/plugin install context-mode@context-mode`; `/plugin marketplace add JuliusBrussee/caveman`; `/plugin install caveman@caveman` | Seções 2 e 4 (Claude Code, passo 1) |
| 7 | Verificação | `/model`; `/agents`; `ls ~/.claude/agents/knust-* ~/.claude/skills \| grep knust`; `node ~/.segundo-cerebro/cerebro.mjs teste "C:/caminho/projeto" "texto de um pedido"`; `node --test ~/.segundo-cerebro/ponte.test.mjs ~/.claude/monitor-limites/monitor.test.mjs` | Seções 4 (passos 2 e 3) e 7 |
| 8 | Primeira utilização | `prepare este repositório para o Setup Knust` (dito ao agente) | Seção 4, "Em cada repositório" |

## 2. Trilha Codex

| # | Passo | Comando | Origem no TUTORIAL |
|---|---|---|---|
| 1 | Pré-requisitos | `node --version` | Seção 1 |
| 2 | Instalar e acessar o Codex | `gh auth login` | Seção 1 (o tutorial exige Codex instalado e com login; ele não ensina a instalar o Codex) |
| 3 | Preparar o ambiente | (sem comando) | Seção 2 |
| 4 | Configuração | `node instalar.mjs ambos --cofre "D:\Meu Cofre"`; aviso sobre nomes de modelo (`gpt-6.2-astra`, `gpt-6.2-sol`, `gpt-6-luna`, `gpt-6.1-terra`) | Seções 2 e 4 (Codex, passo 3) |
| 5 | Instalar o setup | `node instalar.mjs codex` | Seção 2 |
| 6 | Verificação | aprovar hooks em Settings > Hooks e reiniciar; `ls ~/.codex/agents/knust-* ~/.agents/skills \| grep knust`; `node ~/.segundo-cerebro/cerebro.mjs teste ...` | Seções 4 (Codex, passos 1 e 2) e 7 |
| 7 | Primeira utilização | `prepare este repositório para o Setup Knust` | Seção 4 |

Ambas terminam com a seção "Desfazer" (backup em `~/.setup-knust-backup/<data>/`, seção 8 do TUTORIAL).

## 3. O que não está coberto

- **Erros e solução de problemas.** O TUTORIAL não lista erros comuns; por isso a página não tem bloco de erros e não inventa mensagens. A categoria "Solução de problemas" existe em `TUTORIAL_CATEGORIES` sem tutorial.
- Como instalar o Claude Code, o Codex, o Node.js, o Git e o GitHub CLI (o tutorial só os exige).
- Sistemas além de Windows 11 com Node 26 (único ambiente testado segundo o TUTORIAL). Nenhuma instrução para macOS ou Linux.
- Atualização do setup para uma versão nova (não existe versão oficial; ver [DOWNLOADS_AND_DELIVERABLES.md](DOWNLOADS_AND_DELIVERABLES.md)).
- Chave do Codex: os nomes de modelo dependem da conta do cliente; o passo só repete o aviso do tutorial.
- Divergência de nome: a página diz "Knust AI Setup", os comandos e a pasta dizem "Setup Knust". Decisão do dono pendente.

## 4. Como manter sincronizado

Teste existente: `apps/web/src/portal/pages/Installation.test.tsx`, caso "every displayed command exists literally in TUTORIAL.md". Ele lê o TUTORIAL e exige que cada comando exibido apareça literalmente.

Limites do teste:

- O caminho é fixo na máquina do dono (`C:\Users\ryanz\Downloads\Setup Knust\TUTORIAL.md`). Em outra máquina ou fora dessa pasta o caso é **pulado** (`skipIf`), não reprovado: o verde não prova sincronia.
- Cobre comandos, não o texto explicativo dos passos.

Rotina quando o TUTORIAL mudar:

1. Atualize `content/install.ts` copiando o comando literal.
2. Atualize o tutorial correspondente em `content/tutorials.ts` (os tutoriais de instalação reutilizam `INSTALL_TRACKS`).
3. Rode `npx vitest run apps/web/src/portal/pages/Installation.test.tsx` na máquina que tem o TUTORIAL e confirme que o caso não foi pulado.
4. Melhoria proposta: copiar o TUTORIAL de cada release para `docs/` ou `apps/web/src/portal/content/` (decisão do dono sobre redistribuir o arquivo) e apontar o teste para essa cópia, para o teste rodar em qualquer máquina.
