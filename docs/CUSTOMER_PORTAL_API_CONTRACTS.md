# Portal do cliente: contratos de API (existentes e propostos)

Atualizado: 2026-12-09. Dono: **sessão da API** (`apps/api`, `supabase`, `packages/validation`). A sessão do site não implementa nada aqui.

Relação com outros documentos:

- Detalhe fino dos contratos **existentes** (A1 a A7) e dos previstos B1 a B8: [CUSTOMER_PORTAL_BACKEND_CONTRACTS.md](CUSTOMER_PORTAL_BACKEND_CONTRACTS.md). Não repetido aqui.
- Chamadas por rota do front: [CUSTOMER_PORTAL_ROUTES.md](CUSTOMER_PORTAL_ROUTES.md).
- Assistente: [KNUST_AI_ASSISTANT.md](KNUST_AI_ASSISTANT.md). Downloads: [DOWNLOADS_AND_DELIVERABLES.md](DOWNLOADS_AND_DELIVERABLES.md).

**Aviso de nomes.** O BACKEND_CONTRACTS (seção B) previu `/me/support/tickets`, `/me/download/meta`, `/me/devices` e `PATCH /me/notifications/:id`. Este documento, a pedido do dono do portal, propõe nomes mais curtos (`/me/tickets`, `/me/deliverables`, `read`). **A sessão da API escolhe um conjunto e atualiza o outro documento.** Tudo marcado PROPOSTA é só proposta: não existe no servidor e o front não o chama (exceto o cliente do assistente, que trata 404 como "indisponível").

Convenções (valem para tudo): `Authorization: Bearer <token Supabase>`; e-mail confirmado; erro no formato `{ "error": { "code": "...", "message": "..." } }`; 401 `unauthorized`, 503 `account_unavailable`; leitura nunca expõe IDs da Stripe; validação de entrada com schema em `packages/validation`.

## 1. Rotas existentes (reais, `apps/api/src/account.ts`)

| Método e rota | Uso | Resposta | Erros |
|---|---|---|---|
| `GET /me/entitlement` | Acesso | `{ active, kind: "subscription"\|"lifetime"\|null, planId, currentPeriodEnd, cancelAtPeriodEnd }` | 401, 503 |
| `GET /me/download` | ZIP personalizado | binário `application/zip`, `content-disposition: attachment; filename="Setup-Knust-<id>.zip"`, `cache-control: no-store` | 401, 403 `no_access`, 429 `download_limit` (5 por 24 h), 503. Limite de rota: 10 por minuto |
| `GET /me/downloads` | Cópias (50 mais recentes) | `{ items: [{ id, planId, createdAt }] }` | 401, 503 |
| `GET /me/payments` | Histórico | `{ items: [{ kind: "purchase"\|"subscription", planId, status, date, refunded, disputed }] }` | 401, 503 |
| `GET /me/license` | Licença | entitlement mais `{ licensee, latestCopy: { id, createdAt }\|null, downloadsLast24h, downloadsPerDay }` | 401, 503 |
| `POST /billing/portal` | Portal Stripe | `{ url }` | 401, 404 `no_billing_account`, 503 |

Existem também (fora de `account.ts`, ver BACKEND_CONTRACTS A4 e o servidor): `POST /account/claim` e `POST /checkout/sessions`. Limite geral das rotas `/me/*`: 30 por minuto.

## 2. Rotas propostas (PROPOSTA, cliente autenticado)

### 2.1 `GET /me/deliverables` (PROPOSTA)

Substitui o hoje estático das categorias B, C e D da página Downloads.

```json
{ "items": [
  { "id": "d1", "category": "B", "title": "Guia de configuração", "format": "pdf",
    "sizeBytes": 183422, "version": "1.0.0", "sha256": "<64 hex>", "publishedAt": "2026-12-10T00:00:00Z" } ] }
```

Download do item: `GET /me/deliverables/:id/download` (URL assinada curta ou stream, sem URL pública). Erros: 401, 403 `no_access`, 404 `not_found`, 429 `download_limit`.

### 2.2 `sha256` e `version` em `/me/downloads` (PROPOSTA, mudança aditiva)

```json
{ "items": [ { "id": "KNUST-...", "planId": "...", "createdAt": "...", "version": "1.0.0", "sha256": "<64 hex dos bytes enviados>" } ] }
```

O hash é por cópia (cada ZIP é personalizado). O front já lê `sha256` opcional e valida o formato. Opcional: cabeçalho `x-content-sha256` no `GET /me/download`.

### 2.3 Chamados (PROPOSTA)

- `GET /me/tickets` -> `{ items: [{ id, subject, status: "open"\|"answered"\|"closed", createdAt, updatedAt }] }`
- `POST /me/tickets` corpo `{ "subject": "string 3-120", "body": "string 10-4000", "category": "install\|billing\|bug\|other" }` -> 201 `{ id, status: "open" }`
- `GET /me/tickets/:id` -> `{ id, subject, status, messages: [{ id, author: "customer"\|"staff", body, createdAt }] }`
- `POST /me/tickets/:id/messages` corpo `{ "body": "string 1-4000" }` -> 201 `{ id, createdAt }`

Erros: 400 `invalid_input`, 401, 403 `no_access` (decisão: cliente sem acesso pode abrir chamado de cobrança), 404, 409 `ticket_closed`, 429 `ticket_rate_limited` (sugestão 5 por hora). Depende do canal de suporte (decisão do dono).

### 2.4 Notificações (PROPOSTA)

- `GET /me/notifications` -> `{ items: [{ id, title, body, to, createdAt, read }] }` (`to` só caminho interno).
- `POST /me/notifications/read` corpo `{ "ids": ["..."] }` (ou `{ "all": true }`) -> `{ updated: number }`. Erros: 400, 401.

### 2.5 Progresso de tutoriais (PROPOSTA)

Hoje o progresso vive só em `localStorage` do navegador.

- `GET /me/tutorials/progress` -> `{ items: [{ slug, done, videoSeconds }] }`
- `PUT /me/tutorials/progress` corpo `{ "slug": "instalar-com-claude-code", "done": true, "videoSeconds": 95 }` -> `{ ok: true }`. Erros: 400 `invalid_input`, 401, 404 `unknown_tutorial`.

### 2.6 Assistente (PROPOSTA; o cliente do front já existe em `assistant/api.ts`)

- `POST /me/assistant/messages` corpo `{ "conversationId": "uuid?", "message": "string 1-2000" }` -> `{ "conversationId": "uuid", "reply": "string", "sources": [{ "title": "...", "to": "/conta/instalacao" }], "handoff": false }`. Erros: 400, 401, 403 `no_access`, 429 `assistant_rate_limited`, 503 `assistant_unavailable`.
- `GET /me/assistant/conversations` -> `{ items: [{ id, updatedAt }] }`.
- `POST /me/assistant/handoff` corpo `{ "conversationId": "uuid", "note": "string 0-500" }` -> 201 `{ ticketId }`. Erros: 401, 404, 409 `already_handed_off`, 503.

### 2.7 Perfil (PROPOSTA)

- `GET /me/profile` -> `{ email, displayName: string|null, createdAt }`.
- `PATCH /me/profile` corpo `{ "displayName": "string 1-80" }` -> `{ email, displayName }`. Erros: 400, 401. E-mail não é alterável aqui (identidade do Supabase Auth).

## 3. Contratos `/admin/*` (futuros, PROPOSTA)

Separados da experiência do cliente: outro prefixo, **outra autorização** (papel `admin` verificado no servidor, nunca flag do front), auditoria obrigatória (quem, quando, o quê), rate limit próprio. Cliente comum recebe 403 `forbidden`. Sem UI no portal `/conta`.

| Rota | Função |
|---|---|
| `GET/POST /admin/files`, `GET/PATCH/DELETE /admin/files/:id` | Entregáveis (arquivos B a D) |
| `GET/POST /admin/versions`, `PATCH /admin/versions/:id` | Versões do pacote: número, changelog, `sha256` do template, publicar ou retirar |
| `GET/POST/PATCH /admin/tutorials` | Conteúdo de tutoriais (hoje estático em `content/tutorials.ts`) |
| `GET/POST/PATCH/DELETE /admin/videos` | Vídeos: metadados, legenda, arquivo em armazenamento privado |
| `GET/POST/PATCH/DELETE /admin/announcements` | Comunicados ("Novidades" da Visão geral e notificações) |
| `GET/POST/PATCH/DELETE /admin/faq` | Perguntas frequentes (hoje estáticas em `Support.tsx`) |
| `GET/POST/PATCH/DELETE /admin/assistant/corpus`, `POST /admin/assistant/corpus/reindex` | Corpus do assistente |
| `GET /admin/tickets`, `POST /admin/tickets/:id/messages`, `PATCH /admin/tickets/:id` | Atendimento |

Corpo e resposta seguem o mesmo estilo (`{ items }`, erros `{ error: { code, message } }`); detalhar quando o dono aprovar a frente administrativa. Erros comuns: 400, 401, 403 `forbidden`, 404, 409 `conflict`.

## 4. Tabelas Supabase sugeridas (PROPOSTA)

Todas com `alter table ... enable row level security;` e `revoke all ... from anon, authenticated` (sem política de acesso direto): o acesso é só pela API com a chave de serviço, como em `setup_copies` (migração `20261208120000_setup_copies.sql`). Migrações destrutivas exigem ok do dono.

| Tabela | Colunas principais |
|---|---|
| `deliverables` | id, category (A-D), title, format, storage_path, size_bytes, sha256, version_id, published_at, active |
| `package_versions` | id, version, changelog, template_sha256, published_at, retired_at |
| `setup_copies` (existente) | adicionar `version`, `sha256` |
| `support_tickets` | id, email, subject, category, status, created_at, updated_at |
| `support_messages` | id, ticket_id, author, body, created_at |
| `notifications` | id, email (ou null = todos), title, body, to, created_at |
| `notification_reads` | notification_id, email, read_at |
| `tutorial_progress` | email, slug, done, video_seconds, updated_at |
| `tutorials`, `videos`, `announcements`, `faq_items` | conteúdo editável (se o dono quiser tirar do código) |
| `assistant_conversations`, `assistant_messages` | id, email, created_at; role, content, sources, created_at |
| `assistant_corpus` | id, title, to, body, tsv (tsvector), updated_at |
| `profiles` | email, display_name, updated_at |

Dados pessoais: e-mail é dado pessoal; retenção e exclusão definidas por tabela (ver [KNUST_AI_ASSISTANT.md](KNUST_AI_ASSISTANT.md), seção 2).

## 5. Rewrites e proxy por rota nova

O front só alcança a API por rewrite em `apps/web/vercel.json` (destino `https://knust-api.vercel.app/...`) e, em desenvolvimento, por proxy em `apps/web/vite.config.ts` (`server.proxy`, destino `http://localhost:3001`). **Hoje há rewrite e proxy apenas para as rotas existentes** (e `/account/claim`, `/checkout/sessions`). Cada rota nova precisa de uma linha nos dois. Rota com parâmetro (`:id`) precisa de padrão com curinga, por exemplo `/me/tickets/(.*)`.

| Rota nova | vercel.json (uma linha) | vite proxy (uma linha) |
|---|---|---|
| `/me/deliverables` (e `/me/deliverables/(.*)`) | `source` -> `https://knust-api.vercel.app/me/deliverables` | `'/me/deliverables': 'http://localhost:3001'` |
| `/me/tickets` (e `/me/tickets/(.*)`) | idem | `'/me/tickets': ...` |
| `/me/notifications` (e `/me/notifications/read`) | idem | `'/me/notifications': ...` |
| `/me/tutorials/progress` | idem | `'/me/tutorials': ...` |
| `/me/assistant/messages` | idem | `'/me/assistant': ...` |
| `/me/assistant/conversations` | coberto por `/me/assistant/(.*)` | coberto pelo prefixo `/me/assistant` |
| `/me/assistant/handoff` | coberto por `/me/assistant/(.*)` | coberto |
| `/me/profile` | idem | `'/me/profile': ...` |
| `/admin/(.*)` | idem (só se houver painel no mesmo domínio) | `'/admin': ...` |

Atenção: o rewrite `/(.*)` -> `/index.html` deve continuar **por último**. O proxy do Vite casa por prefixo: o `'/me/download'` existente também captura `/me/downloads`, e prefixos novos não podem colidir com rotas do front (`/conta/*` não usa `/me`). A CSP não muda (mesma origem).
