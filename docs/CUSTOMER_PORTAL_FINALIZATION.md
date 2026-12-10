# Finalização da área interna (portal do cliente)

Escopo: `apps/web/src/portal/**` (rotas `/conta*`) e, em Configurações, duas funções novas em `apps/web/src/lib/auth.ts`. Branch `feat/session-3`. Nada foi enviado ao remoto.

## Páginas finalizadas

| Rota | Página | Estrutura |
|---|---|---|
| `/conta` | Visão geral | Boas-vindas com plano e situação, 6 cards de resumo, acesso rápido em 3 grupos, atividade recente, comunicados |
| `/conta/produto` | Meu produto | 13 abas (Tabs global) |
| `/conta/downloads` | Downloads | 4 categorias em abas com contagem, busca, filtro e ordenação |
| `/conta/instalacao` | Instalação | 2 trilhas (Claude Code e Codex) com 7 etapas cada |
| `/conta/tutoriais` e `/conta/tutoriais/:slug` | Tutoriais | 9 categorias, 2 destaques, busca e filtros, progresso |
| `/conta/assistente` | Assistente | Apresentação, conversa, histórico, documentação relacionada |
| `/conta/licenca` | Licença | 8 grupos (resumo, identificação, modalidade, status, ativações, dispositivos, histórico, ações) |
| `/conta/assinatura` | Assinatura e cobrança | Plano, modalidade, próxima cobrança, dados, gerenciamento, histórico |
| `/conta/suporte` | Suporte | Central por categoria, FAQ com busca, chamados, documentos |
| `/conta/configuracoes` | Configurações | Navegação lateral por âncoras com 7 seções |

## Categorias criadas

- **Meu produto (13 abas):** Visão geral, Incluído, Funcionalidades, Agentes, Skills, Regras e rubricas, Roteador de modelos, Segundo cérebro, Monitor de limites, Instalador, Compatibilidade, Requisitos técnicos, Histórico de versões.
- **Downloads (4):** 01 Pacote principal, 02 Instaladores e scripts, 03 Documentação, 04 Recursos adicionais.
- **Instalação (7 etapas por trilha):** Pré-requisitos, Preparação, Download, Instalação, Configuração, Verificação, Primeira utilização. Mais "Soluções de erros" e "Desfazer".
- **Tutoriais (9):** Comece por aqui, Claude Code, Codex, Instalação, Configuração, Agentes e skills, Automações e utilização, Personalização, Solução de problemas.
- **Navegação lateral (3 grupos):** Principal, Conteúdo, Conta.

## Informações reorganizadas

- A trilha do Claude Code passou de 8 para 7 etapas (`ferramentas` foi para Pré-requisitos; `preparar` e `terminal` foram fundidas). Os ids de progresso salvos continuam válidos; entra o id `download`.
- O tutorial de configuração foi dividido em três, só com conteúdo já existente: plugins do Claude Code, hooks do Codex e cofre/desfazer.
- O grupo "Ponte e monitor de limites" foi dividido em "Ponte" e "Monitor de limites".
- "Atualizações" saiu das categorias de tutorial; "Utilização" foi unida a "Automações".
- `installBlocks()` passou a incluir a dica (`tip`) de cada etapa nos tutoriais de instalação.

## Fundos, cores e superfícies

Tokens do portal em `components/surfaces.css`, no escopo `.kp-shell`:

| Token | Valor | Uso |
|---|---|---|
| `--kp-info` | `#f3e9eb` | avisos, informação, item ativo e hover |
| `--kp-accent` | `#721c2d` | destaque, faixas, indicador ativo, barras de progresso |
| `--kp-accent-deep` | `#4b101d` | títulos de alerta, superfície de ação, trilho de instrução |
| `--kp-bg-2` | `#f7f6f3` | superfícies complementares, dicas, bloco técnico |
| `--kp-text`, `--kp-text-2`, `--kp-line` | `#171717`, `#65615f`, `#e8e4e0` | texto e bordas |

Classes por função: `kp-surface--main`, `--secondary`, `--notice`, `--alert`, `--instruction`, `--tip`, `--technical`, `--action`, `--status`, `--help`. O `Callout` expõe 7 tons (info, notice, alert, instruction, tip, technical, help). Verde e vermelho ficam só para sucesso e erro, sempre com texto. O desfoque (`--k-glass`) saiu dos cards. Nenhuma cor fixa fora de `surfaces.css`, e nenhum atributo `style` (CSP `style-src 'self'`).

Tipografia: Hanken Grotesk (interface) e Source Serif 4 (títulos), self-hosted. Styrene e Tiempos são proprietárias e não foram usadas.

## Componentes novos ou atualizados

- **Novos:** `Callout`, `Toast` (`ToastProvider`, `useToast`), `Tooltip`, `useCopy`, `useStoredList`, `useBillingPortal`, `AssistantHistory`.
- **Atualizados:** `PageHeader` (slots `context` e `actions`), `CopyCommand` (usa `useCopy` e toast), `VideoPlayer` (só tokens), `NotificationsPanel` (usa `formatDate` de `lib/account`), `PortalShell` (monta o `ToastProvider`, sidebar agrupada).
- **Duplicações removidas:** 3 cópias de clipboard, 2 leituras de lista de concluídos, 2 cópias de `formatDate`, lógica de abrir o portal de cobrança repetida, tablist, FAQ e tabelas próprios no lugar dos componentes globais.

## Interações implementadas

Tabs, acordeões (`Disclosure`), modal de confirmação (`Modal`) em "Encerrar outras sessões", busca com filtro e ordenação em Downloads, busca e filtros em Tutoriais e Suporte, copiar comandos e SHA com toast, toasts de download, navegação lateral por âncoras com rolagem suave (respeita `prefers-reduced-motion`), estados de carregamento, vazio, erro e indisponível (`PortalState`).

## Integrações preservadas

- Distribuição segura de downloads (`downloadSetup`, `saveBlob`, tratamento de `unauthorized`) sem alteração de comportamento.
- Portal de cobrança Stripe (`POST /billing/portal`), só para assinatura, com a validação de host `billing.stripe.com`.
- Autenticação e sessão (`lib/auth.ts`) e as rotas `/me/*`.
- Holograma intacto (hash conferido, ver abaixo).

## Testes e validação

Todos com `VITE_SUPABASE_URL` e `VITE_SUPABASE_ANON_KEY` fictícias.

- `npm run typecheck`, `npm run lint`, `npm test`, `npm run build`: aprovados (ver o relatório de QA no commit final).
- Revisão de segurança (somente leitura): aprovada, sem bloqueador. Único achado de baixa prioridade (403 `session_not_found` não encerrava a sessão local) foi corrigido, com teste.
- Holograma: os 38 arquivos de `docs/holo-manifest.sha256` conferem depois de normalizar CRLF para LF. Um `sha256sum -c` direto no Windows dá falso negativo em 26 arquivos por causa de `core.autocrlf`.
- Validação visual no Chromium (Playwright) com dados fictícios só num script fora do repo: 11 rotas, 3 larguras (1440, 820 e 360 px) e 3 cenários (assinatura, vitalícia, API indisponível). Resultado final: sem rolagem horizontal, sem erro de console e sem redirecionamento indevido. Foram corrigidos overflow horizontal em Downloads, Instalação, tutorial e Configurações no mobile, barras de progresso verdes (agora vinho) e comandos cortados no mobile.
- Não testado: interação por clique (Modal, handlers), porque o repositório não tem jsdom nem testing-library. Os testes de página são de marcação estática.

## Pendências reais

Dependem do backend (`apps/api`, fora do escopo). A interface mostra estado indisponível, sem dado inventado:

- IA real do assistente (`POST /me/assistant/messages`) e leitura do histórico (`GET /me/assistant/conversations` retorna 404).
- Abrir e acompanhar chamados de suporte.
- Notificações e comunicados oficiais.
- Lista de dispositivos e sessões.
- Valor, fatura e recibo de pagamentos (a API não traz).
- Versão, tamanho e data do pacote, e o SHA-256 (a API ainda não publica).
- Vídeos: nenhum foi gravado, então o player não aparece. Os 2 destaques estão marcados "vídeo em produção".
- Conteúdo de Personalização e Solução de problemas nos tutoriais.
- Progresso de tutoriais só no navegador (`localStorage`); sem contrato no servidor.
- A preferência de menu recolhido vale na próxima abertura do portal (o shell lê só ao montar).
- O `Button` compartilhado ainda usa utilitários Tailwind.
