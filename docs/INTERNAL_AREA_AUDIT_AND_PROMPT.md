# Knust Labs — Auditoria da área interna + prompt para Claude Code

Data: 2026-12-12. Base: `main` @ `2cd2d83`. Fonte: leitura do repositório real (somente leitura, nada de código alterado). Itens não verificáveis estão marcados **[não verificado]**.

Premissas corrigidas em relação ao briefing:

1. A imagem `referencia.jpg` é a landing "Nexora" (vermelho/preto). **Não** é a captura do portal atual. O diagnóstico visual vem do código, não de screenshot.
2. A fonte atual **não é da Anthropic**. É **Hanken Grotesk** (UI) + **Source Serif 4** (display), self-hosted em `apps/web/public/fonts/` e declaradas em `apps/web/src/design/fonts.css`. "Preservar a fonte atual" = manter essas duas. Nenhuma fonte nova.
3. O portal escuro atual usa **lilás-rosado** por decisão registrada do dono em 2026-12-10 (`portal-dark.css`). O briefing atual substitui essa decisão. Vinho `#570D20` não existe no código; o vinho em uso é `#721c2d`/`#4b101d`/`#913246`.
4. A nota do cérebro "Decisão site só claro" está obsoleta: portal e landing já são escuros.

---

## 1. Stack (real)

| Item | Valor | Onde |
|---|---|---|
| Monorepo | npm workspaces `apps/*`, `packages/*` | `package.json` |
| Web | React 19.3, react-router-dom 7.18 (`createBrowserRouter`), Vite 8.4, Tailwind 4.3 (sem config, tokens em CSS), three 0.187 | `apps/web/package.json` |
| API | Fastify 5 + helmet/cors/rate-limit, Zod, Stripe, Vercel (nodejs22.x) | `apps/api/src/app.ts` |
| Pacotes | `@knust/shared`, `@knust/ui` (tokens legado `--k-*`), `@knust/validation` (env Zod) | `packages/` |
| Banco | Supabase Postgres (4 migrações), Auth via REST direto (sem supabase-js) | `supabase/migrations/` |
| Testes | Vitest raiz; ~423 casos web (71 arq.), ~145 api (9 arq.), ~17 shared, ~15 validation. `supabase/tests/` vazio. Sem E2E. Sem CI (`.github` ausente) | `vitest.config.ts` |
| Deploy | web: Vercel via Git; api: deploy manual prebuilt | `apps/web/vercel.json`, `apps/api/scripts/vercel-output.mjs` |
| Dependências | `npm audit --omit=dev`: 0 vulnerabilidades | rodado por agente |

## 2. Mapa de rotas

Públicas: `/`, `/checkout`, `/checkout/sucesso`, `/checkout/cancelado`, `/entrar`, `/termos`, `/privacidade`, `/cancelamento`, `/reembolso`, `*`.
Portal (`/conta`, guard de sessão, `PortalShell`):

| Rota | Página | Dados | Estado |
|---|---|---|---|
| `/conta` | Overview | entitlement, license, downloads, payments, billing/portal | real |
| `/conta/produto` | Product | entitlement + `content/product.ts`; "Materiais complementares" = placeholder | parcial |
| `/conta/downloads` | Downloads | `/me/downloads`, `/me/license`, `/me/download` (SHA-256, filtros) | real |
| `/conta/instalacao` | Installation | `content/install.ts` estático | estático |
| `/conta/assistente` | Assistant | `/me/assistant/*` **inexistente no backend** | quebrado por design |
| `/conta/tutoriais`, `/:slug` | Tutorials | `content/tutorials.ts` estático, VideoPlayer | estático |
| `/conta/licenca` | License | `/me/license`, `/me/downloads`; "dispositivos indisponível" | parcial |
| `/conta/assinatura` | Billing | `/me/payments`, `/billing/portal` | real |
| `/conta/suporte` | Support | FAQ estática; "Chamados em breve" | placeholder |
| `/conta/configuracoes` | Settings | Supabase `/auth/v1/user`, logout outras sessões, senha; Notificações/Gerenciamento = placeholder | parcial |

Shell: `PortalShell.tsx` (sidebar, linhas 16-85), `PortalTopbar`, `PortalSearch`, `NotificationsPanel`, `Breadcrumbs`, `AssistantDock`, `UnavailableCard`, `PortalState`, `Tooltip.tsx` (existe, não usado na sidebar). Navegação em `portal/nav.ts` (`PORTAL_NAV`, `PORTAL_SEARCH_CATALOG`).

## 3. Mapa de API (real)

| Método/rota | Auth | Tabelas | Obs |
|---|---|---|---|
| GET `/health` | — | — | |
| POST `/checkout/sessions` | — | — | Stripe; 10/min |
| POST `/webhooks/stripe` | assinatura Stripe | stripe_events, stripe_customers, subscriptions, purchases, sales_alerts | idempotente |
| GET `/internal/sales-alerts/retry` | `CRON_SECRET` | sales_alerts | cron diário |
| GET `/me/entitlement` | Bearer Supabase | subscriptions, purchases | |
| GET `/me/download` | Bearer | setup_copies, bucket `setup-template` | 5/24h, 429 `download_limit` |
| GET `/me/downloads` | Bearer | setup_copies | últimas 50 |
| GET `/me/payments` | Bearer | subscriptions, purchases | só status/data, sem valor |
| GET `/me/license` | Bearer | entitlement + última cópia | inclui downloadsLast24h |
| POST `/billing/portal` | Bearer | — | 404 `no_billing_account` p/ vitalício |
| POST `/account/claim` | prova Stripe | account_claims | 1 claim/sessão |

**Ausentes no backend** (propostos em `docs/CUSTOMER_PORTAL_API_CONTRACTS.md` §2): `/me/deliverables`, `/me/tickets`, `/me/notifications`, `/me/tutorials/progress`, `/me/assistant/*`, `/me/profile`, atividade, dispositivos, changelog de produto. Eventos de atividade só derivam de `setup_copies` (cópias) e `purchases`/`subscriptions` (pagamentos). **Categorias suportadas hoje: Pagamentos, Downloads/Cópias.** "Atualizações" e "Alterações de conta" não têm fonte.

**Todo dado do portal passa pela API.** As tabelas têm RLS ligada **sem policies** e `revoke all` de anon/authenticated; só `service_role` (usado pela API) lê. Qualquer leitura direta do Supabase pelo cliente com a anon key retorna vazio ou erro. O front só usa o Supabase para Auth (`/auth/v1/*`).

## 4. Banco

- 7 tabelas: stripe_events, stripe_customers, subscriptions, purchases, setup_copies, account_claims, sales_alerts. RLS ligada, **sem policies**, `revoke all` de anon/authenticated.
- Índices cobrem os filtros atuais (email, customer, (email, created_at desc), parcial em sales_alerts). Nenhum redundante visível. **Não criar índices sem medição.**
- Sem FKs reais (ligação por e-mail/texto). Edge functions: vazio. `supabase/tests`: vazio.
- `STRIPE_INTEGRATION_TODO.md` diz migração "não aplicada": **[não verificado]** se as 4 migrações estão no remoto.

## 5. Falhas funcionais (causa raiz dos "indisponível")

| # | Causa | Evidência | Efeito |
|---|---|---|---|
| F1 | `getMe`/`openPortal` convertem 404, 503, 500, rede e JSON inválido em `null` = "indisponível" | `apps/web/src/lib/account.ts:36-57`, `portal/useRemote.ts:7` | falha real e feature ausente indistinguíveis |
| F2 | Assistente chama endpoints inexistentes; 404 vira "indisponível" | `portal/assistant/api.ts:5,41-45` | módulo inoperante |
| F3 | `vercel.json` reescreve só 8 rotas, uma a uma, para `https://knust-api.vercel.app` (hardcoded); rota nova cai em `/(.*) -> /index.html` (200 HTML) e quebra o parse JSON | `apps/web/vercel.json` | rota nova falha silenciosa e mascara regressões |
| F4 | Falha de `/me/license` derruba cards Licença e Cópias 24 h juntos | `Overview.tsx` | sem estado independente |
| F5 | 503 `account_unavailable` sem env Supabase; 500 se tabela/migração ausente; 503 se `template.json` ausente | `account.ts:68-71`, `billing/store.ts:179` | tudo vira "indisponível" |
| F6 | Placeholders: Comunicados fixo, Materiais complementares, Chamados, Notificações, Gerenciamento da conta, Dispositivos | `Overview.tsx:457`, `Product.tsx:242`, `Support.tsx:123-137`, `Settings.tsx`, `License.tsx:165` | texto de indisponibilidade onde não há backend |
| F7 | Sem cache: cada página refaz fetch; Overview faz 4-5 requisições sobrepostas (license já traz entitlement + downloads) | `useRemote.ts`, `Overview.tsx` | latência, duplicação |
| F8 | E-mail do rodapé da sidebar nunca preenchido (`PortalShell.tsx:127`) | | sempre "Minha conta" |
| F9 | **Preview chama a API de produção**: rewrites fixos para `https://knust-api.vercel.app`. Validar fatias em deploy de preview mexe em dados reais Stripe/Supabase. **[premissa a confirmar]** | `apps/web/vercel.json` | risco de teste em produção |

Textos de indisponibilidade: `Overview.tsx:103,172,262,322`; `Downloads.tsx:43,285`; `License.tsx:45,117,165`; `Product.tsx:242`; `Settings.tsx:96-113,235`; `AssistantChat.tsx:28`; `AssistantHistory.tsx:15`; `components/UnavailableCard.tsx`; `StatusBadge.tsx:6`.

## 6. Diagnóstico visual (cor)

- `portal/portal-dark.css`: `--signal #e8bcd6`, `--signal-deep #f4d7e7`, `--signal-soft #c78fb0`, pílula ativa `#f1cfe2 → #c99ab9`, `--kp-glow rgb(232 188 214/.45)`, `--kp-info`, fundos ameixa `#0a0709/#120c10/#1a1117/#1d131a`, texto `#f4eef1`.
- Outras ocorrências rosadas/roxas por `rgb()` (heurística): `landing-dark.css` (5), `landing/sections/sections.css` (3), `landing-hero.css` (2), `Overview.css` (1), `portal-dark.css` (3). Nenhum `violet-/purple-/fuchsia-/pink-/indigo-` Tailwind; nenhum `#7c3aed/#8b5cf6/#a78bfa`.
- Três camadas de token: `packages/ui/src/tokens.css` (`--k-*`), `apps/web/src/design/tokens.css`, `portal/portal-dark.css` (override em `.kp-shell`). Vinho antigo (`#721c2d`, `#4b101d`, `#913246`) em `tokens.css` x2, `surfaces.css`, `Hologram.css`, `HoloFallback.tsx`, `Logo.tsx`, `Button.tsx`, `hologram/shaders.ts`.
- `portal.css:2` diz "Light only" (falso).
- Escopo da troca (**decidido pelo dono em 2026-12-12**): `/conta`, **login (`/entrar`) e checkout (`/checkout*`)**. A landing (`/`, preto/grafite/vermelho `#ff3445`) e as páginas legais ficam fora. Arquivos extras: `pages/login.css`, `pages/checkout.css`, `pages/Login.tsx`, `pages/Checkout.tsx`, `pages/CheckoutResult.tsx`, `components/PlanCards.tsx` (protegido: ver nota do cérebro, não alterar sem cuidado), `lib/checkout.ts` (só leitura: não mexer em regra financeira).

## 7. Diagnóstico tipográfico

- `--font-ui` Hanken (33 usos), `--font-display` Source Serif 4 (10). `--k-font-mono` aponta para a sans; `--font-code: ui-monospace`.
- Escala existente: `--text-12/14/16/18/24/32/48/64`.
- **28 valores distintos de `font-size`**. Fora da escala: `0.8125rem`, `0.875rem`, `0.72rem`, `0.8rem`, `.9rem`, `.66rem`, `.78rem`, `0.7rem`, `0.9375rem`, `1.0625rem`, `0.75rem`, `26px`, 6 `clamp()`.
- Tailwind em TSX (`text-sm` x29, `text-base` x5, `text-xs`, `text-lg`, `text-2xl`) mistura com variáveis, sobretudo `Product.tsx`.
- `--weight-regular: 450`. Fallbacks com métricas estimadas. `font-display: swap`, preload em `index.html:11-12`.
- Falta escala semântica (page-title, section-title, card-title, body, description, label, meta, nav, button).
- **CSP:** `vercel.json` tem `style-src 'self'` (sem `unsafe-inline`), sem `font-src` próprio, e `connect-src` só com `self` + um host Supabase. Consequências: fonte só self-hosted (Google Fonts quebra); estilo inline bloqueado (usar CSS/classes, não `style=`/`<style>`); qualquer fetch novo no cliente (assistente, Linear) é bloqueado até ajustar o CSP (mudança de segurança: exige ok e revisão).

## 8. Diagnóstico de navegação / a11y

- Sidebar: 3 grupos, 10 itens. Colapso 4,5 rem (≥900 px), persistência `knust.portal.collapsed`, off-canvas mobile com Esc/foco/backdrop. Bom.
- Falhas: `aria-label="Recolher menu"` fixo (`PortalShell.tsx:39`); tooltip só via `title` (sem teclado/touch) com `Tooltip.tsx` ignorado; botão "☰ Menu" usa caractere; contraste do tema atual não verificado.
- Positivo: skip-link, `main` focável, `:focus-visible` (19 CSS), `prefers-reduced-motion` (28 arquivos), `aria-current`, live regions.

## 9. Mapeamento: categorias pedidas × realidade

Regra: sem link sem destino, sem duplicar, sem remover. Itens sem rota/backend ficam fora da sidebar até existir destino real.

| Categoria | Item | Decisão |
|---|---|---|
| Principal | Visão geral, Meu produto, Downloads, Instalação | rotas existentes |
| Conteúdo e aprendizado | Tutoriais | existe |
| | Assistente IA | rota existe, **backend ausente**: manter item, página com estado honesto (não simular IA) |
| Conta e licenciamento | Minha licença, Assinatura e cobrança | existem |
| | Histórico de pagamentos | seção/âncora em `/conta/assinatura` (já é o destino em `nav.ts`); sem rota duplicada |
| | Limites de utilização | seção em `/conta/licenca` (única métrica real: 5 cópias/24h) |
| Suporte | Central de suporte | `/conta/suporte` |
| | Solicitações | **ganha backend (decisão do dono, §18)**: aparece na sidebar só quando a rota e a API funcionarem |
| | Ajuda | = Central de suporte; não duplicar |
| | Documentação | sem rota: criar só se houver conteúdo; senão ocultar |
| Configurações | Segurança, Sessões, Perfil, Conta | abas de `/conta/configuracoes` |
| | Notificações | **ganha backend (§18)**: aparece quando funcionar |
| | Preferências | **sem backend**: ocultar |
| Rodapé | Minha conta, Sair | Minha conta → `/conta/configuracoes`; Sair existe |

## 10. Arquitetura do design system (proposta)

Fonte única: `apps/web/src/design/tokens.css`. `packages/ui/src/tokens.css` vira alias sem valores. `portal-dark.css` só consome tokens.

```css
--ink-950:#080808; --ink-900:#0D0A0B;
--surface:#151012; --surface-raised:#21171B; --border:#302329;
--wine-700:#570D20; --wine-600:#74162F; --wine-500:#922440;
--offwhite:#F5F1EB; --text-muted:#A8A0A2;
--ok:#3f9d6b; --warn:#d99a2b; --danger:#d4453d; --info:#A8A0A2;
```

`--ok/--warn/--danger/--info` são **propostos** (não vieram do briefing): validar contraste. `--danger` nunca só cor (ícone + texto).

Contraste a verificar (AA 4,5:1 texto, 3:1 UI): off-white sobre `#570D20`; `#922440` sobre `#080808` (provável falha p/ texto pequeno: usar só ícone/borda/hover); `#A8A0A2` sobre `#151012` e `#21171B`.

Escala tipográfica (só Hanken / Source Serif 4, mapeada para `--text-*`):

| Papel | Token | Família | Tam / peso / altura |
|---|---|---|---|
| Título principal | `--type-display` | Source Serif 4 | 32-48 / 500 / 1.1 |
| Título de página | `--type-page` | Source Serif 4 | 32 / 500 / 1.15 |
| Título de seção | `--type-section` | Hanken | 24 / 600 / 1.25 |
| Título de card | `--type-card` | Hanken | 16-18 / 600 / 1.3 |
| Corpo | `--type-body` | Hanken | 16 / 450 / 1.55 |
| Descrição | `--type-desc` | Hanken | 14 / 450 / 1.5 (muted) |
| Label | `--type-label` | Hanken | 14 / 600 / 1.3 |
| Metadado | `--type-meta` | Hanken | 12 / 500 / 1.4 |
| Navegação | `--type-nav` | Hanken | 14 / 500 |
| Botão | `--type-button` | Hanken | 14 / 600 |

Componentes existentes em `apps/web/src/components/`: Button, Card, Badge, StatusBadge, Field, Modal, Skeleton, Notice, EmptyState, DataList, Disclosure, Tooltip (portal). Criar: Tabs, Select, Table, Toast, ErrorState (com retry). Sem biblioteca nova sem aprovação.

## 11. Plano de módulos

Dados reais atuais mantidos. Sem backend = "recurso ainda não disponível" (sem retry), diferente de erro de rede (com retry).

- **Overview:** cabeçalho (saudação, data, ações); 6 cards com 4 estados; Atividade com Tudo/Pagamentos/Cópias; gráfico 7/30/90 d (dados de `setup_copies`); acesso rápido em 3 grupos (sem "Atualizações", sem destino). Remover "Comunicados" fixo.
- **Produto:** só dados reais. Versão atual **[não verificado]** (`setup_copies` não guarda versão). Histórico de atualizações só com changelog versionado no repo.
- **Downloads:** módulo mais completo; adicionar explicação por arquivo e procedimento.
- **Instalação:** wizard de 7 etapas sobre `content/install.ts`, progresso/checklist em localStorage, copiar comando (`useCopy`).
- **Tutoriais:** categorias, objetivo, pré-requisitos, resultado.
- **Assistente:** OpenCode (decisão do dono); desenho em §18. Até a integração existir: estado honesto, sem simular. O cliente fala só com `/me/assistant/*` da nossa API, então o CSP não muda.
- **Licença:** limite 5/24 h real, histórico de cópias; sem dispositivos.
- **Assinatura:** seção Histórico de pagamentos só com o que `/me/payments` retorna.
- **Suporte:** FAQ + contato + Solicitações (abrir, listar, status, respostas) após o backend da Fatia 7B.
- **Configurações:** abas Perfil, Segurança, Sessões, Conta.

## 12. Plano de integração Linear

Auditoria (verificada): **nada existe** no repo. Sem `.mcp.json`, env `LINEAR_*`, webhook, `.github`. Integração no workspace Linear/GitHub **[não verificável pelo repo]**.

Arquitetura recomendada (gestão de desenvolvimento, fora do runtime):

1. **Linear MCP oficial** no Claude Code do dono (OAuth, nada no repo). Conferir a doc oficial atual antes (https://linear.app/docs).
2. **Integração nativa GitHub↔Linear** configurada no Linear: branch `<TEAM>-<n>-slug`, `Closes <TEAM>-<n>` no PR.
3. Sem webhook próprio nem token no app nesta fase. Se necessário depois: endpoint separado, validar assinatura, segredo só em env de servidor, e ajuste de CSP/`connect-src` só se houver fetch de cliente (não deve haver).
4. Projetos: Knust Labs / Web (portal) / API / Banco / Integrações (Stripe) / Infra e deploy / Performance / Segurança. Labels: `frontend backend database design bug feature performance security integration documentation`. Prioridades nativas.
5. Seed de issues: F1-F9, achados de segurança (§14), fatias do §17. Buscar duplicatas antes.
6. **Quem cria issues:** por padrão só o dono (manualmente ou via o MCP dele). O agente do Claude Code só cria issues via MCP **depois de ok explícito do dono**, a cada lote, com lista prévia para aprovação. Agente não fecha issue sem critério validado (testes verdes + revisão). Sem PII nas issues.
7. Nenhum código de runtime depende do Linear.

## 13. Performance

Baseline de bundle medida em 2026-12-12 — **reprodutível:** Node `v26.14.0`, comando `npm run build -w @knust/web` (= `tsc -p tsconfig.json && vite build`, Vite 8.4.1), a partir da raiz do monorepo, `main` @ `2cd2d83`:

| Artefato | Tamanho | gzip |
|---|---|---|
| `index-*.js` (landing + portal + checkout) | 531,9 kB | 160,2 kB |
| `index-*.css` | 159,0 kB | 28,8 kB |
| three.core / three.module (lazy) | 219 / 352 kB | 58 / 84 kB |
| HoloFace / headModel / globeScene (lazy) | 24 / 47 / 4 kB | 8 / 14 / 2 kB |

Medição anterior (landing em prod, cérebro): LCP desktop ~1,9-2,4 s, mobile throttled ~4,5 s, CLS 0. **Portal nunca medido: LCP/INP/CLS/TTFB do `/conta` = [não verificado].** A baseline de runtime deve registrar também máquina, navegador, throttling e URL/build.

Problemas: P1 sem `React.lazy` (`main.tsx:5-23`); P2 sem cache (`useRemote`); P3 `auth.getUser` por request (`account.ts:19-27`); P4 sem timeout Supabase/Stripe nem request-id; P5 CSS com 28 tamanhos e 3 camadas de tokens; P6 `TRUST_PROXY` default false **[não verificado]** em prod; P7 `@fastify/rate-limit` sem store externo (`app.ts:36`): em serverless cada instância conta à parte (ver §14).

Plano: (1) lazy por rota + prefetch no nav; (2) cache SWR em memória por chave+usuário, invalidação em logout/download/portal; (3) Overview deriva de `/me/license`; (4) cache curto de token e timeouts (risco alto); (5) memoização só após Profiler; (6) nenhum índice novo.
Metas iniciais, a medir sem prometer: LCP ≤ 2,5 s, INP ≤ 200 ms, CLS ≤ 0,1.

## 14. Segurança

Positivo: webhook assinado + idempotente; cron com `timingSafeEqual`; RLS sem policies + revoke; claim nunca altera conta existente; logs com redact; Zod strict; `.env*` fora do git; audit 0.

Achados (propostos como issues; sem alterar acesso sem teste e revisão). **Ordem de prioridade: 1 e 2 primeiro, antes de qualquer endpoint novo.**

1. **Rate limit ineficaz na Vercel (risco alto):** `@fastify/rate-limit` registrado sem store externo (`app.ts:36`). Em serverless cada instância conta à parte: os limites de `/me/download` (10/min), `/account/claim` e `/checkout/sessions` são quase decorativos. Agrava com `TRUST_PROXY` false.
2. `TRUST_PROXY` default false: rate limit agrupa pelo IP do proxy **[não verificado]** em prod.
3. `/me/download` não atômico (`account.ts:98-105`: `countCopiesSince` e `recordCopy` separados): corrida passa de 5/dia. **Critério verificável:** checar entitlement e registrar a cópia numa única RPC/transação (insert condicional que conta as cópias das últimas 24 h e só insere se < 5), assinar a URL só depois; teste de concorrência (N requisições paralelas → no máximo 5 cópias).
4. Reembolso/disputa só revoga vitalício (`webhooks.ts:141`).
5. Autorização por e-mail, não user id.
6. `auth.getUser` por request.
7. Sem timeout Supabase/Stripe; sem request-id.
8. CORS default localhost; exige `API_ALLOWED_ORIGINS` em prod **[não verificado]**.
9. `/account/claim`: rate só por IP; `session.created` opcional.
10. `LICENSE_HASH_PEPPER` declarada sem uso visto.
11. Hosts hardcoded em CSP e `vercel.json`; CSP restritivo (§7).
12. `supabase/tests` vazio.
13. Migrações remotas **[não verificado]**.
14. Preview chama API de produção (F9).

## 15. Arquivos envolvidos

- Tokens/tema: `apps/web/src/design/{tokens,components,motion}.css`, `design/tokens.test.ts`, `packages/ui/src/tokens.css`, `portal/portal-dark.css`, `portal/portal.css`, `portal/components/surfaces.css`, `portal/pages/Overview.css`, `components/Button.tsx`, `components/Logo.tsx`.
- Shell/nav: `portal/PortalShell.tsx`, `portal/nav.ts`, `portal/collapse.ts`, `components/PortalTopbar`, `PortalSearch`, `Breadcrumbs`, `NotificationsPanel`, `portal/components/Tooltip.tsx`.
- Dados: `portal/useRemote.ts`, `portal/usePortalData.tsx`, `lib/account.ts`, `portal/assistant/api.ts`, `main.tsx`.
- Páginas: `portal/pages/{Overview,Product,Downloads,Installation,Tutorials,TutorialDetail,Assistant,License,Billing,Support,Settings}.tsx`, `portal/content/{product,install,tutorials}.ts`.
- API: `apps/api/src/{app,account,webhooks,claim}.ts`, `billing/store.ts`, `packages/validation/src/env.ts`.
- Infra: `apps/web/vercel.json`, `apps/api/scripts/vercel-output.mjs`, `apps/web/vite.config.ts`.
- Docs: `docs/CUSTOMER_PORTAL_*.md`, `DESIGN_SYSTEM.md`, `ARCHITECTURE.md`, `KNUST_AI_ASSISTANT.md`.
- **Não tocar:** `apps/web/public/fonts/*`, `design/fonts.css`, `design/holo-protected.css`, `docs/holo-manifest.sha256`, `.env*`.

## 16. Decisões do dono

Respondidas em 2026-12-12:

1. **Paleta:** `/conta` + login + checkout (landing fora).
2. **Assistente IA:** usar **OpenCode** (a ferramenta de agente open source). O desenho da integração **ainda não existe**: ver §18. Até lá, página do assistente mostra "não disponível" honesto.
3. **Solicitações (suporte) e Notificações:** **ganham backend** (tabelas, RLS, endpoints, UI). Preferências, Documentação e Ajuda seguem ocultas até haver destino.
4. **Linear:** o Codex está configurando. Claude Code **não** configura o Linear; só consome (branch/PR com `Closes <TEAM>-<n>`) e coordena via ponte Codex↔Claude. Criação de issues em lote continua exigindo lista aprovada pelo dono.
5. **API de risco alto:** **aprovada** (rate limit com store externo, download atômico, timeouts e request-id, cache de token, higiene de env). Continuam obrigatórios: teste, `sia-security-reviewer` antes do merge, e, para migração em produção, backup/branch de backup antes e ok explícito no momento de aplicar (regra de segurança do dono: a aprovação do tipo de mudança não substitui o ok da aplicação em produção). Reembolso de assinatura (achado 4): só propor.

Bloqueios resolvidos por análise (2026-12-12, delegado pelo dono: "analise o melhor para cada uma e aplique"). Itens que envolvem gasto ou recurso externo seguem exigindo ok no momento de provisionar:

6. **Cache:** implementação própria (SWR em memória), sem TanStack Query. Motivo: regra do dono contra biblioteca nova sem aprovação; o escopo é pequeno (chaves por usuário, TTL curto, invalidação em 3 eventos).
7. **Preview:** não criar API de staging agora. Validação de fatias é **local** (API local, Stripe `sk_test`); preview só para revisão visual, sem ações que mutem dados (download, claim, checkout, portal). Para a Fatia 7B (migrações novas) usar **uma branch temporária de banco Supabase** (menor capacidade, suspensão curta, TTL 24 h, dono/issue/finalidade registrados), porque o ambiente é Windows sem Docker e o Supabase CLI local exige Docker. Criar a branch exige ok do dono (custo). Staging permanente de API vira issue futura, não bloqueia.
8. **OpenCode (motor do chat do cliente), hospedagem e custo:** ver §18 "Decisão técnica OpenCode". Resumo: motor sim, em modo restrito, em host próprio privado atrás da nossa API; modelo padrão `claude-haiku-5-5` com teto por usuário; sem provisionar nada antes do ADR e do ok do dono.
9. **Respostas de tickets:** sem painel admin agora. Ticket novo notifica o dono por e-mail (Resend, infra de `sales-alerts` já existente); o dono responde por script CLI `scripts/ticket-reply.mjs` (service role, padrão dos scripts atuais), que grava a mensagem e cria a notificação para o cliente. Painel admin = issue futura.

## 18. Decisões de 2026-12-12: impacto no plano

**Backend novo: Solicitações e Notificações** (hoje ausentes; contratos propostos em `docs/CUSTOMER_PORTAL_API_CONTRACTS.md` §2 como `/me/tickets` e `/me/notifications`; **ler e reconciliar com o código antes de implementar**).
- Banco: migrações novas em `supabase/migrations/` (tabelas de tickets, mensagens do ticket e notificações). Seguir o padrão existente: RLS ligada, sem policies, `revoke all` de anon/authenticated, acesso só via `service_role` pela API, índices só para filtros reais (`email`, `created_at desc`, `status`), sem FKs por e-mail inventadas além do padrão atual. Identidade = e-mail em minúsculas, como no resto do backend (limitação conhecida, achado 5).
- API: rotas `GET/POST /me/tickets`, `GET /me/tickets/:id`, `POST /me/tickets/:id/messages`, `GET /me/notifications`, `POST /me/notifications/read` (nomes finais = os do contrato). Zod strict, limite de tamanho, rate limit por usuário (depende do store externo da Fatia 7a), erro padronizado `{error:{code,message}}`. Cobertas pelo rewrite `/me/(.*)`.
- Notificações: só categorias com fonte real (pagamento, cópia/download, status de ticket). Sem inventar eventos.
- **Canal de resposta (decidido §16.9):** novo ticket dispara e-mail ao dono via Resend (reaproveitar o padrão do outbox `sales_alerts`, com idempotência e sem corpo do ticket no e-mail: só id, categoria e link/instrução); o dono responde com `scripts/ticket-reply.mjs` (service role, só local, nunca no repo com segredo), que grava a mensagem, muda o status e cria a notificação do cliente. Sem painel admin nesta fase.
- Conteúdo do ticket pode conter dados pessoais: não logar corpo; tratar como DADOS_EXTERNOS se algum dia for a LLM.
- Migração em produção: backup/branch de backup antes, ok explícito no momento de aplicar, validar antes em banco local/teste. Criar `supabase/tests` (pgTAP/SQL) para RLS e RPCs novas.

**Decisão técnica OpenCode (analisada 2026-12-12; fonte: docs oficiais https://opencode.ai/docs/server e /api, issues públicas do projeto; **[não verificado]** contra a versão que será instalada).**
- OpenCode é um agente de código. Como motor de chat de cliente é válido **somente em modo restrito**. Fatos relevantes: `opencode serve` expõe servidor HTTP headless com OpenAPI e SDK (`@opencode-ai/sdk`); é **sem autenticação** a menos que `OPENCODE_SERVER_PASSWORD` esteja definido; a API inclui endpoints de shell e de resposta a permissões; permissão `ask` sem cliente que responda **trava a sessão** (issue pública). Logo: todas as permissões devem ser explícitas `allow`/`deny`, nunca `ask`.
- Configuração obrigatória: agente dedicado `knust-support` com `bash`, `edit`, `write`, `webfetch` e demais ferramentas **deny**; sem MCP; contexto = documentação do produto em pasta própria somente leitura (conteúdo estático já existente: `content/install.ts`, `tutorials.ts`, `product.ts`, FAQ) + resumo de conta montado pela nossa API (plano, status, limites). Servidor ligado só em `127.0.0.1`/rede privada, com `OPENCODE_SERVER_PASSWORD`, nunca exposto à internet nem ao browser.
- Hospedagem: host próprio (container/VPS pequeno) ao lado ou atrás da API; **não** em função serverless da Vercel. Provisionar servidor = gasto externo: só após o ADR e ok do dono.
- Modelo/custo: padrão `claude-haiku-5-5` (suporte e instalação, baixo custo); `claude-sonnet-5-5` só se a qualidade medida exigir. Teto inicial por usuário: 30 mensagens/24 h, entrada máx. 2.000 caracteres, saída com limite de tokens; teto global mensal com corte para `notAvailable`. Chave do provedor só em variável de ambiente do servidor OpenCode.
- Retenção de conversa: 90 dias, com exclusão sob pedido; sem conteúdo em log. Valores iniciais, ajustáveis pelo dono.
- Se o ADR mostrar que o modo restrito não é garantível na versão instalada, o fallback aprovado em princípio é chamar a Claude API direto da nossa API (mesma interface `/me/assistant/*`), registrando o motivo.

**Assistente via OpenCode (detalhes).** Motor do chat do cliente (decidido acima):
- Fazer primeiro um **spike/ADR** (`docs/` ou ADR) lendo a documentação oficial atual do OpenCode (modo servidor/SDK, autenticação, provedores). **[não verificado]**: não existe integração nem dependência no repo.
- O browser nunca fala direto com o OpenCode nem recebe chave de provedor: o cliente chama `/me/assistant/*` na nossa API (já mapeado pelo rewrite), que autentica, aplica limites e repassa ao servidor OpenCode. CSP do cliente não muda.
- Segurança (obrigatória): mensagem do cliente e contexto da conta vão para o prompt dentro de `<DADOS_EXTERNOS>…</DADOS_EXTERNOS>` e são tratados como dado; resposta validada por schema antes de exibir/gravar; sem ferramentas de escrita nem acesso a shell/arquivos do host para o agente do cliente (modo somente conversa, permissões mínimas); contexto da conta limitado ao necessário (plano, status, limites), sem e-mail de outros usuários; rate limit e teto de custo por usuário; log sem conteúdo pessoal; falha do OpenCode nunca derruba o portal (estado `notAvailable`/`error` com retry).
- Hospedagem, modelo, custo e retenção: ver "Decisão técnica OpenCode" acima (host próprio privado; Haiku 5.5; tetos; 90 dias).
- Persistência de conversas (`/me/assistant/conversations`): tabela nova (mesmo padrão RLS), retenção 90 dias com job de expurgo; sem simular respostas.

**Linear:** Codex configura. Este repo só precisa das convenções de branch/PR; sem código de runtime.

---

# 17. PROMPT DEFINITIVO PARA CLAUDE CODE

> Copie tudo dentro do bloco abaixo.

```text
Você vai reestruturar a área interna (/conta) do Knust Labs em D:\Knust Labs. Responda em português do Brasil. Leia antes docs/INTERNAL_AREA_AUDIT_AND_PROMPT.md (diagnóstico real, seções 1-16). O repositório é a fonte de verdade: se algo não bater, pare e reporte; não invente arquivos, tabelas, endpoints.

REGRAS INEGOCIÁVEIS
- Fontes: Hanken Grotesk + Source Serif 4. Não trocar nem instalar fonte. Não editar apps/web/public/fonts/*, apps/web/src/design/fonts.css, design/holo-protected.css, docs/holo-manifest.sha256. CSP: style-src 'self' sem unsafe-inline e sem font-src: nada de estilo inline nem fonte externa; fetch de cliente novo exige ajuste de CSP (mudança de segurança: peça ok).
- Paleta oficial (escopo: /conta, /entrar e /checkout*; a landing "/" e as páginas legais ficam de fora): #080808 #0D0A0B #151012 #21171B #570D20 #74162F #922440 #F5F1EB #A8A0A2 #302329. Zero roxo, rosa, lilás. Estados: ok verde, atenção âmbar, erro vermelho distinto do vinho, info neutro, seleção vinho. Valide contraste WCAG AA antes de fixar os tons de estado (propostos, não oficiais).
- Todo dado passa pela API (RLS sem policies): o cliente nunca lê tabela Supabase; só Auth.
- Nunca editar .env*. Nunca imprimir segredos. Sem dados fictícios. Sem simular IA. Sem links sem destino. Sem duplicar páginas. Não remover funcionalidade existente. Sem biblioteca nova sem aprovação (cache = implementação própria).
- Mudanças de API de risco alto da Fatia 7 estão APROVADAS pelo dono (2026-12-12), com teste e sia-security-reviewer antes do merge. Migração/aplicação em produção: backup ou branch de backup antes e ok explícito no momento de aplicar. Regra financeira (checkout, webhooks, preços) e mudança de RLS fora do escopo aprovado: pare e peça. Checkout e login entram só no tema visual: não alterar lógica, preços nem fluxo de pagamento.
- Linear: o Codex está configurando. Você NÃO configura Linear; só usa branch <TEAM>-<n>-slug e "Closes <TEAM>-<n>" quando o dono informar a issue.
- Assistente: OpenCode é o motor do chat do cliente, em modo restrito (decisão do dono + análise §18). Antes de qualquer código, ADR lendo a documentação oficial atual; permissões sempre allow/deny (nunca ask), agente knust-support sem bash/edit/write/webfetch, servidor privado com OPENCODE_SERVER_PASSWORD, modelo padrão claude-haiku-5-5 com tetos por usuário. Não provisione servidor nem gaste sem ok do dono. O browser nunca fala com o OpenCode nem recebe chave de provedor.
- Validação: local (API local, Stripe sk_test). Preview só para revisão visual, sem mutar dados. Fatia 7B: uma branch temporária de banco Supabase (menor capacidade, TTL 24 h) só com ok do dono para criar. Cache: implementação própria. Tickets: e-mail Resend ao dono + scripts/ticket-reply.mjs; sem painel admin.
- Preview da web chama a API de produção (rewrites fixos). Não valide fatias em preview com ações que mexam em dados reais (download, claim, checkout, portal). Teste local com API local e Stripe sk_test.
- Sem dependência do Linear em runtime. Criar workspace/issues no Linear = ação externa: só com ok do dono, em lotes aprovados.
- Branch nova a partir de main (feat/internal-redesign). Uma PR por fatia, squash. Gate local: npm run typecheck && npm run lint && npm test && npm run build. Testes web de auth exigem VITE_SUPABASE_URL e VITE_SUPABASE_ANON_KEY no ambiente do comando (não em .env).

ORDEM (valide cada fatia antes da próxima; relatório curto por fatia)

Fatia 0 — Baseline. Registrar versão do Node e comandos exatos. Medir e gravar em docs/PERFORMANCE_BASELINE.md, com condições (máquina, navegador, rede, throttling, build prod local ou URL): LCP, INP, CLS, TTFB, bundle de /conta, /conta/downloads, /conta/assinatura. Bundle conhecido (Node v26.14.0, npm run build -w @knust/web, main @ 2cd2d83): index JS 531,9 kB (160,2 gzip), CSS 159 kB (28,8 gzip). Rodar a suíte completa e anotar falhas pré-existentes.

Fatia 1 — Fundação de dados e erros (antes de qualquer visual, corrige F1, F2, F3, F4). (a) apps/web/vercel.json: trocar as 8 entradas por prefixos /me/(.*) e /billing/(.*) (mantendo checkout/sessions e account/claim) para a nova rota de API nunca cair em index.html; adicionar proxy equivalente em vite.config.ts. (b) Reescrever portal/useRemote.ts e lib/account.ts para resultado tipado: loading | ready | empty | notAvailable (404/501, sem retry) | error{status, code, retryable} (5xx, rede, timeout, JSON inválido, 401/403); resposta 200 com HTML = erro, nunca ready. Erro de integração nunca vira empty. Registro técnico sem PII. (c) Estados independentes por card/seção. Testes por estado e por tipo de falha.

Fatia 2 — Tokens (escopo /conta + /entrar + /checkout*; incluir pages/login.css, pages/checkout.css, Login.tsx, Checkout.tsx, CheckoutResult.tsx; PlanCards.tsx é protegido: só tokens de cor, sem mudar estrutura ou preços; landing fora). Consolidar em apps/web/src/design/tokens.css: paleta com nomes semânticos, escala tipográfica (--type-display/page/section/card/body/desc/label/meta/nav/button mapeada para --text-*), espaçamento, raios, sombras. packages/ui/src/tokens.css vira alias. Reescrever portal/portal-dark.css e portal/components/surfaces.css só com tokens. Varredura: rg -i "e8bcd6|f4d7e7|c78fb0|f1cfe2|c99ab9|0a0709|120c10|1a1117|1d131a|f4eef1|magenta|violet|purple|fuchsia|pink|lilac" apps packages; zerar no escopo /conta; corrigir comentário falso portal.css:2. Estender design/tokens.test.ts para falhar se cor proibida voltar em /conta. Eliminar os 28 font-size avulsos e os text-sm/base/xs/lg/2xl misturados (Product.tsx) no escopo /conta.

Fatia 3 — Componentes. Consolidar Button, Card, Badge, StatusBadge, Field, Modal, Skeleton, Notice, EmptyState, DataList, Disclosure, Tooltip; criar Tabs, Select, Table, Toast, ErrorState (com retry). Hover vinho #922440, texto off-white, disabled distinguível, foco visível. Substituir os textos de indisponibilidade listados no §5 e remover "Comunicados" fixo. Testes Vitest.

Fatia 4 — Shell e navegação. portal/nav.ts com 5 categorias conforme §9 + rodapé (Minha conta → /conta/configuracoes; Sair). Só itens com rota e backend; Histórico de pagamentos e Limites como âncoras em Assinatura e Licença; Solicitações e Notificações entram quando a Fatia 7B entregar rota e backend funcionando; ocultar Preferências, Documentação, Ajuda. Sidebar: Tooltip.tsx acessível no colapsado; aria-label dinâmico; ícone no lugar de ☰; e-mail no rodapé (PortalShell.tsx:127); manter persistência, off-canvas, Esc, skip-link. Atualizar PORTAL_SEARCH_CATALOG. Testes.

Fatia 5 — Módulos, na ordem: Overview (cabeçalho, 6 cards com ícone/categoria/valor/descrição/status/link/4 estados, atividade Tudo/Pagamentos/Cópias, gráfico 7/30/90 d com legenda/tooltip/vazio/loading, acesso rápido em 3 grupos sem "Atualizações"); Downloads; Instalação (7 etapas, progresso/checklist em localStorage, copiar comando); Tutoriais; Produto; Licença; Assinatura; Suporte; Configurações (abas); Assistente (notAvailable honesto). Ajuda contextual em cada módulo; documentação por funcionalidade nos 13 campos do briefing.

Fatia 6 — Performance. React.lazy + Suspense por rota em main.tsx; prefetch no hover/foco do nav. Cache SWR em memória por chave+usuário, TTL curto, invalidação em logout, /me/download e /billing/portal. Overview deriva entitlement/downloads de /me/license (confirmar no Network). Memoização só com Profiler. Repetir a medição da Fatia 0 nas mesmas condições; tabela antes/depois. Sem índices novos.

Fatia 7 — API/banco (RISCO ALTO, APROVADO pelo dono em 2026-12-12; teste + sia-security-reviewer antes do merge; ok explícito só para aplicar migração em produção; ordem abaixo). (a) rate limit: confirmar TRUST_PROXY=true em prod e avaliar store externo para @fastify/rate-limit (hoje cada instância serverless conta à parte); (b) atomicidade do limite 5/24h em /me/download: entitlement + registro da cópia numa única RPC/insert condicional, URL assinada só depois, teste de concorrência (N paralelas → no máximo 5 cópias); (c) timeouts Supabase/Stripe e request-id nos logs; (d) cache curto da verificação de token; (e) conferir API_ALLOWED_ORIGINS e migrações no remoto sem expor valores (leitura); (f) remover ou usar LICENSE_HASH_PEPPER; (g) reembolso de assinatura: só propor. sia-security-reviewer antes do merge. Nova rota de API: já coberta pelo rewrite por prefixo da Fatia 1.

Fatia 7B — Backend de Solicitações e Notificações (aprovado). Ler docs/CUSTOMER_PORTAL_API_CONTRACTS.md §2 e reconciliar com o código real. Migração nova em supabase/migrations/ (tickets, mensagens de ticket, notificações) no padrão atual: RLS ligada, sem policies, revoke all de anon/authenticated, acesso só via service_role pela API, índices só para filtros reais. Rotas /me/tickets, /me/tickets/:id, /me/tickets/:id/messages, /me/notifications, /me/notifications/read com Zod strict, limite de tamanho, rate limit por usuário, erro padronizado. Notificações só com categorias de fonte real (pagamento, cópia, status de ticket). Não logar corpo de ticket. Criar supabase/tests (RLS e RPCs). Validar em banco local/teste; aplicar em produção só com backup e ok explícito. Depois UI: Suporte (abrir/listar/status/respostas, categorias) e Notificações (painel + página), sidebar ganha Solicitações e Notificações só quando a rota funcionar. Resposta: novo ticket envia e-mail ao dono via Resend (outbox idempotente, sem corpo do ticket); scripts/ticket-reply.mjs grava resposta, status e notificação do cliente.

Fatia 7C — Assistente com OpenCode. Spike/ADR primeiro (documentação oficial atual do OpenCode, modo servidor/SDK, auth, provedores, hospedagem, custo); apresentar ao dono e esperar ok. Implementação: /me/assistant/* na nossa API (autentica, limita, repassa ao servidor OpenCode); entrada do cliente e contexto da conta dentro de <DADOS_EXTERNOS>; resposta validada por schema; agente em modo só conversa, sem ferramentas de escrita nem acesso a shell/arquivos; contexto mínimo da conta; rate limit e teto de custo por usuário; conversas persistidas com retenção definida pelo dono; falha do OpenCode vira notAvailable/error com retry e nunca derruba o portal. Sem simular respostas. Testes com cliente OpenCode injetável (fake explícito nos testes, nunca em produção).

Fatia 8 — Linear (Codex configura). Não configure nada. Consuma: branch <TEAM>-<n>-slug e PR "Closes <TEAM>-<n>" quando o dono informar a issue. Se faltar contexto, use a ponte (node C:/Users/ryanz/.segundo-cerebro/ponte.mjs enviar --de claude --para codex --projeto "Knust Labs" --texto "...", sem segredos). Documentar o fluxo em docs/LINEAR.md só depois de o Codex concluir a configuração.

Fatia 9 — Documentação. docs/INTERNAL_AREA_FEATURES.md (13 campos por funcionalidade), DESIGN_SYSTEM.md, ARCHITECTURE.md, CUSTOMER_PORTAL_ROUTES.md, PERFORMANCE_BASELINE.md (antes/depois), LINEAR.md, variáveis de ambiente (só nomes), execução local e deploy.

TESTES E EVIDÊNCIAS
- Por fatia: typecheck, lint, vitest afetado. Antes de cada PR: suíte completa + build.
- Responsividade: Playwright em 320, 390, 768, 1024, 1440, sem overflow horizontal.
- A11y: teclado na sidebar, foco visível, contraste AA, aria, prefers-reduced-motion.
- E2E: login, overview, download, licença, assinatura/portal, claim pós-checkout. Sem cobrança nem e-mail reais; checkout só com sk_test; nunca contra a API de produção.
- Evidências sem dados pessoais.

CRITÉRIOS DE ACEITE
1. Rota de API nova nunca cai em index.html; erro, vazio e "não disponível" distintos; nenhum erro vira empty; nenhum dado fictício.
2. Zero roxo/rosa/lilás em /conta; tudo via tokens; teste impede regressão.
3. Fontes inalteradas; zero font-size avulso em /conta.
4. Sidebar com 5 categorias + rodapé, sem link morto, tooltips acessíveis, estado persistido.
5. Atividade só com categorias suportadas; gráfico com dados reais.
6. Rotas lazy; requisições duplicadas eliminadas; antes/depois com LCP/INP/CLS/TTFB/bundle e condições; metas reportadas como medidas, sem promessa.
7. Sem regressão: suíte, typecheck, lint e build verdes no SHA final.
8. Documentação da Fatia 9 entregue.
9. API/RLS/auth/CSP só com ok, teste e revisão de segurança; limite de download comprovado por teste de concorrência.

RELATÓRIO FINAL: por fatia (SHA, testes, evidências), tabela de performance antes/depois, pendências, riscos, decisões do dono, arquivos alterados e rubrica ~/.claude/.setup-ia/rubrics/feature.yml com nota por critério.
```
