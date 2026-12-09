# Portal do cliente: validação

Atualizado: 2026-12-09, branch `feat/session-3`. Regra: só consta como validado o que foi executado. O resto está em "Pendente". Contexto: [CUSTOMER_PORTAL_MASTERPLAN.md](CUSTOMER_PORTAL_MASTERPLAN.md), [REDESIGN_VALIDATION.md](REDESIGN_VALIDATION.md) (validação do site, mesmos comandos e viewports) e [IMPLEMENTATION_STATUS.md](IMPLEMENTATION_STATUS.md).

## 1. Comandos

Na raiz do repositório:

| Comando | Para que serve |
|---|---|
| `npm run typecheck` (ou `npm run typecheck -w @knust/web`) | Tipos |
| `npm test` (ou `npx vitest run apps/web/src/portal`) | Testes |
| `npm run build` | Build dos workspaces |
| `npm run lint` | ESLint |

## 2. Resultado real (executado em 2026-12-09)

| Comando | Resultado |
|---|---|
| `npm run typecheck -w @knust/web` | Passou, sem erros de tipo |
| `npx vitest run apps/web/src/portal` (execução final) | **21 arquivos, 120 testes, todos passaram** (cerca de 1 s) |

Histórico da sessão, para honestidade: duas execuções anteriores, feitas enquanto outras sessões editavam `apps/web/src/portal`, falharam. A primeira teve 2 testes reprovados de 121; a segunda teve 1 de 120: `Support.test.tsx > renders no form or input that would pretend to send`. A causa foi o `AssistantDock` (que contém um `<input>`) montado dentro de `Support` enquanto o teste ainda proibia `<form|<input`. A terceira execução, após a outra sessão ajustar o teste, passou. A contagem pode mudar a cada edição concorrente; reexecute antes de confiar.

**Não executados nesta tarefa:** `npm run build` e `npm run lint`.

## 3. Matriz de aceite por rota

Coluna "Testes unitários" = existe `*.test.tsx` ao lado e ele passou na execução acima. Coluna "Navegador" = ainda **não verificado** em nenhuma linha.

| Rota | Critério de aceite | Testes unitários | Navegador |
|---|---|---|---|
| `/conta` | Cartões de status, licença, cópias e assinatura; estados de carga, vazio e indisponível; "Novidades" vazio | `Overview.test.tsx` | Pendente |
| `/conta/produto` | Conteúdo, requisitos, ferramentas; sem acesso: estado vazio; sem API: indisponível | `Product.test.tsx` | Pendente |
| `/conta/downloads` | Botão Baixar com estados e erros; categorias A-D; limite; SHA-256 só se a API enviar e o formato for válido; histórico | `Downloads.test.tsx` | Pendente (download real não testado) |
| `/conta/instalacao` | Duas trilhas, progresso por trilha, comandos copiáveis, Desfazer, sem estilo inline | `Installation.test.tsx` (comando vs TUTORIAL só roda onde o arquivo existe) | Pendente |
| `/conta/tutoriais` e `/:slug` | Slugs únicos, 10 categorias, `next` válido, progresso, nenhum vídeo; `VideoPlayer` | `Tutorials.test.tsx`, `VideoPlayer.test.tsx` | Pendente |
| `/conta/assistente` | Chat; qualquer falha vira "indisponível"; links só internos; 401 vira sessão expirada | `assistant/assistant.test.tsx` | Pendente |
| `/conta/licenca` | Detalhes da licença e cópias; indisponível sem API | `License.test.tsx` | Pendente |
| `/conta/assinatura` | Histórico de pagamentos e abertura do portal Stripe | `Billing.test.tsx` | Pendente (Stripe não testado) |
| `/conta/suporte` | FAQ, canal "não definido", chamados "em breve" | `Support.test.tsx` | Pendente |
| `/conta/configuracoes` | Dados da conta, sessão, troca de senha indisponível | `Settings.test.tsx` | Pendente |
| Shell | Menu, recolher, breadcrumbs, busca, sino, gaveta mobile | `PortalShell.test.tsx`, `nav.test.ts`, `collapse.test.ts`, `Breadcrumbs`, `PortalSearch`, `NotificationsPanel`, `PageHeader`, `PortalState`, `UnavailableCard`, `CopyCommand` | Pendente |

## 4. NÃO validado (pendente)

- **Playwright, fluxos completos** (login por link, claim, download, troca de rota, mobile e desktop). Nenhum teste e2e do portal foi escrito ou executado.
- **`apps/api` em desenvolvimento** (`npm run dev:api`) com o portal falando com rotas reais: não executado. Os testes de front usam dados simulados.
- **Lint** (`npm run lint`) e **build** (`npm run build`): não executados nesta tarefa.
- **Screenshots** e revisão visual em navegador real, nos viewports definidos em [REDESIGN_VALIDATION.md](REDESIGN_VALIDATION.md), seção 5.
- **CLS** e Web Vitals (as fontes têm fallbacks de métrica, mas nada foi medido).
- **Contraste** medido no navegador e **navegação por teclado** completa (foco ao trocar de rota, gaveta, busca, dock do assistente).
- **Hash do holograma** (`docs/holo-manifest.sha256`): verificação de integridade não executada.
- **CSP**: confirmar sem violação no console com o portal carregado (fontes, vídeo futuro, rewrites).
- **Download real do ZIP**, abrir o arquivo e conferir marca d'água; limite de 5 por dia contra o servidor.
- **Migração `account_claims`** aplicada no Supabase e `/account/claim` em produção (pendência do dono, ver [IMPLEMENTATION_STATUS.md](IMPLEMENTATION_STATUS.md)).
- **Vídeos**: não existem; nada a validar além do player com arquivo de teste.
- **Assistente real, tickets, notificações, progresso no servidor, versão e SHA-256 da API**: backend inexistente (ver [CUSTOMER_PORTAL_API_CONTRACTS.md](CUSTOMER_PORTAL_API_CONTRACTS.md)).
- **Sincronia com TUTORIAL**: o teste de comandos é pulado fora da máquina do dono (ver [INSTALLATION_GUIDES.md](INSTALLATION_GUIDES.md)).

## 5. Critério para fechar a fase

1. `typecheck`, `lint`, `test` e `build` verdes no SHA final.
2. Playwright dos fluxos da matriz acima, em desktop e mobile, sem erro de console nem violação de CSP.
3. Screenshots arquivados e CLS medido (meta do projeto: sem salto perceptível).
4. Cada item de "NÃO validado" executado ou aceito por escrito pelo dono.
