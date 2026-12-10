# Área do cliente: contratos de backend

Atualizado: 2026-12-08. Fontes: `apps/api/src/account.ts` e `apps/api/src/claim.ts` (somente leitura), `apps/web/src/lib/account.ts`, `apps/web/src/lib/auth.ts`, `apps/web/vercel.json` e `apps/web/vite.config.ts`.

Estados deste documento:
- **Implementado na API**: existe no código de `apps/api`. Ver a nota de deploy abaixo.
- **Pendente de decisão de produto**: não existe no código. O payload é proposta, não contrato. Nenhum item desta parte deve ser implementado antes de decisão do dono.

## Nota de deploy e migração (rotas da parte A)

- O código de `apps/api/src/account.ts` e `apps/api/src/claim.ts` está **implementado localmente na API, ainda sem deploy**.
- `POST /account/claim` depende da tabela `public.account_claims` (migração `supabase/migrations/20261208130000_account_claims.sql`, untracked). **Dependência: o dono precisa aplicar a migração no Supabase antes do deploy.** Sem a tabela, o `claimSession` falha.
- `apps/web/vercel.json` (modificado, não commitado) tem rewrites para `/me/entitlement`, `/me/download`, `/me/downloads`, `/me/payments`, `/me/license`, `/billing/portal` e `/account/claim` para `https://knust-api.vercel.app`. Cada rota nova precisa de rewrite no `vercel.json` e de proxy no `vite.config.ts` (`server.proxy`, porta 3001) para funcionar em dev e produção.
- Autenticação: `Authorization: Bearer <token Supabase>`. A API valida com `auth.getUser` e exige e-mail confirmado.
- Rate limit por rota (plugin do Fastify, `config.rateLimit`). O formato do 429 do plugin não é definido em `account.ts`; o front trata 429 como limite de download só em `/me/download`.
- Erros de autenticação usam o formato `{ "error": { "code", "message" } }`.

## A. Contratos existentes

### A1. `GET /me/entitlement`

Rate limit: 30/min. Auth obrigatória.

Resposta 200:
```json
{ "active": true, "kind": "subscription", "planId": "mensal", "currentPeriodEnd": "2027-01-08T00:00:00.000Z", "cancelAtPeriodEnd": false }
```
- `kind`: `'subscription' | 'lifetime' | null`. Lifetime: `currentPeriodEnd` e `cancelAtPeriodEnd` vêm `null`/`false`.
- Sem acesso: `{ "active": false, "kind": null, "planId": null, "currentPeriodEnd": null, "cancelAtPeriodEnd": false }`.

Erros:
| Status | Código | Quando |
|---|---|---|
| 401 | `unauthorized` | token ausente, inválido ou e-mail não confirmado |
| 503 | `account_unavailable` | `auth` ou `store` não configurados |
| 429 | (plugin) | rate limit |

Front: 401 → sessão encerrada; qualquer outro erro → `null` → `status = 'unavailable'`.

### A2. `GET /me/download`

Rate limit: 10/min. Gera uma cópia personalizada (ID novo por download) e registra em `recordCopy`.

Ordem das verificações: auth → template (503) → entitlement (403) → limite diário (429) → montagem do ZIP (503).

Resposta 200:
- `Content-Type: application/zip`
- `Content-Disposition: attachment; filename="Setup-Knust-<id>.zip"`
- `Cache-Control: no-store`
- corpo: ZIP personalizado com o e-mail do titular e a data.

Erros:
| Status | Código | Quando |
|---|---|---|
| 401 | `unauthorized` | auth falhou |
| 403 | `no_access` | `entitlement.active === false` |
| 429 | `download_limit` | 5 cópias nas últimas 24 h (`COPIES_PER_DAY = 5`) |
| 503 | `account_unavailable` | sem `template` (conteúdo do Setup) ou sem `auth`/`store`, ou bundle nulo |
| 429 | (plugin) | rate limit |

Front (`downloadSetup`): 401 → `unauthorized`; 403 → `no_access`; 429 → `limit`; outros → `unavailable`; rede → `network`.

### A3. `POST /billing/portal`

Rate limit: 30/min. Sem corpo.

Resposta 200: `{ "url": "https://billing.stripe.com/..." }`.

Erros:
| Status | Código | Quando |
|---|---|---|
| 401 | `unauthorized` | auth falhou |
| 503 | `account_unavailable` | cliente Stripe ou `PORTAL_RETURN_URL` ausente |
| 404 | `no_billing_account` | nenhuma assinatura com `stripeCustomerId` (inclui lifetime) |

Front (`openPortal`): aceita só URL que começa com `https://`; qualquer outro caso → `null`.

### A4. `POST /account/claim`

Rate limit: 10/min. Corpo validado por `claimRequestSchema` (`@knust/validation`): `{ "sessionId": string, "password": string }`. O front exige 8 caracteres (`MIN_PASSWORD`); a regra exata do schema não foi conferida neste documento.

Fluxo: recupera a Checkout Session na Stripe; exige e-mail no `customer_details` e pagamento confirmado (`status === 'complete'` e `payment_status` `paid` ou `no_payment_required`); grava o claim da sessão (uma vez); cria a conta, ou troca a senha se o e-mail já existir (sempre com `email_confirm: true`); em erro do admin, libera o claim e relança.

Resposta 200:
```json
{ "ok": true, "result": "created" }
```
`result`: `'created' | 'updated'`. Front trata os dois como sucesso.

Erros:
| Status | Código | Mensagem no front | Quando |
|---|---|---|---|
| 400 | `request_error` | "Senha inválida. Use ao menos 8 caracteres." | corpo inválido |
| 404 | `session_not_found` | "Sessão de pagamento inválida ou sem e-mail…" | sessão inexistente ou sem e-mail |
| 409 | `payment_pending` | "Pagamento ainda não confirmado…" | sessão não paga |
| 409 | `already_claimed` | "Conta já criada. Entre com a sua senha." | sessão já usada |
| 429 | (plugin) | "Muitas tentativas. Aguarde um minuto." | rate limit |
| 503 | `account_unavailable` | "Serviço indisponível…" | dependências ausentes |
| 500 | (padrão Fastify) | "Não foi possível criar a conta…" | erro do admin do Supabase |

Observação: o front não exibe mensagem crua do provedor; cada código tem texto fixo em `lib/auth.ts`.

### A5. `GET /me/downloads`

Rate limit: 30/min. Lista até 50 cópias da conta (`listCopies(email, 50)`; a ordenação vem do store, não verificada aqui).

Resposta 200:
```json
{ "items": [ { "id": "<id da cópia>", "planId": "anual", "createdAt": "2026-12-08T12:00:00.000Z" } ] }
```
Nunca expõe ids da Stripe.

Erros: 401 `unauthorized`; 503 `account_unavailable`; 429 (plugin). Front: `items` ausente ou não-array → `null` → unavailable.

### A6. `GET /me/payments`

Rate limit: 30/min. Junta compras únicas e assinaturas, ordenadas por data decrescente.

Resposta 200:
```json
{ "items": [
  { "kind": "purchase", "planId": "vitalicio", "status": "paid", "date": "2026-12-01T10:00:00.000Z", "refunded": false, "disputed": false },
  { "kind": "subscription", "planId": "mensal", "status": "active", "date": "2026-12-08T00:00:00.000Z", "refunded": false, "disputed": false }
] }
```
- `kind`: `'purchase' | 'subscription'`.
- `status`: `unpaid | paid | failed | pending | trialing | active | past_due | canceled | incomplete` (tipo `PaymentStatus` do front). Compras usam o status de pagamento; assinaturas, o status da assinatura.
- Assinaturas sempre `refunded: false` e `disputed: false`.

Erros: 401; 503; 429 (plugin).

### A7. `GET /me/license`

Rate limit: 30/min. Depende de `resolveEntitlement` e da lista de cópias.

Resposta 200: todos os campos de `Entitlement` (A1), mais:
```json
{
  "licensee": "cliente@exemplo.com",
  "latestCopy": { "id": "<id>", "createdAt": "2026-12-08T12:00:00.000Z" },
  "downloadsLast24h": 1,
  "downloadsPerDay": 5
}
```
- `latestCopy`: `null` sem cópias.
- `licensee`: o e-mail do próprio titular (autenticado).

Erros: 401; 503; 429 (plugin). Front (`fetchLicense`): exige `active` booleano; senão `null` → unavailable.

## B. Contratos previstos (pendente de decisão de produto)

Nenhum item abaixo existe no código. Os payloads são propostas para discussão. Cada um depende de decisão do dono antes de implementação, e vários dependem de fases ainda pendentes (ver `IMPLEMENTATION_STATUS.md`).

Convenção proposta para todos: auth Bearer; 401 `unauthorized`; 503 `account_unavailable`; 429 pelo rate limit; erro de validação 400 `request_error`.

### B1. Perfil: `GET /me/profile`
- Objetivo: preencher o e-mail em Configurações (hoje "Indisponível nesta sessão").
- Proposta 200: `{ "email": "cliente@exemplo.com", "emailConfirmedAt": "2026-12-01T10:00:00.000Z" }`.
- Decisão pendente: se existem campos de nome ou empresa. Não há modelo de perfil. Alternativa sem API: usar o e-mail do token Supabase no front, o que evita endpoint mas expõe a fonte no cliente.

### B2. Dispositivos de licença: `GET /me/devices`, `DELETE /me/devices/:id`
- Objetivo: listar e desativar dispositivos ativados (card "Dispositivos" em Minha licença).
- Proposta `GET` 200: `{ "items": [ { "id": "dev_…", "label": "Notebook", "activatedAt": "…", "lastSeenAt": "…" } ], "limit": 3 }`.
- Proposta `DELETE` 204. Erros: 403 `no_access`; 404 `device_not_found`.
- Decisão pendente: modelo de ativação, limite de dispositivos e o que é "label". Depende de licenciamento (Fase 06, pendente). Não expor identificador de hardware.

### B3. Progresso de tutoriais: `GET /me/tutorials/progress`, `PUT /me/tutorials/:id/progress`
- Objetivo: marcar tutoriais concluídos.
- Proposta `GET` 200: `{ "items": [ { "tutorialId": "…", "completedAt": "…" } ] }`.
- Proposta `PUT` corpo `{ "completed": true }` → 200 com o item; 404 `tutorial_not_found`.
- Decisão pendente: se o progresso é por conta ou por dispositivo; se existe o conteúdo (B4). Sem conteúdo, o endpoint não tem o que marcar.

### B4. Conteúdo de tutoriais: `GET /tutorials`, `GET /tutorials/:id`
- Objetivo: alimentar "Central de aprendizagem" (hoje "Nenhum tutorial publicado ainda").
- Proposta `GET` 200: `{ "items": [ { "id": "…", "title": "…", "summary": "…", "durationMin": 8, "order": 1, "publishedAt": "…" } ] }`.
- Proposta `GET /:id` 200: o mesmo item com `body` (Markdown sanitizado). 404 `tutorial_not_found`.
- Decisão pendente: fonte do conteúdo (tabela no Supabase, arquivos no repo ou CMS); quem publica; regra de publicação, que exige ok do dono antes de qualquer conteúdo público; e se o conteúdo exige sessão (proposta: exige).

### B5. Tickets de suporte: `POST /me/support/tickets`, `GET /me/support/tickets`, `GET /me/support/tickets/:id`
- Objetivo: a tela de Suporte hoje não envia nada e diz isso.
- Proposta `POST` corpo `{ "subject": "…", "body": "…", "category": "acesso" | "cobranca" | "download" | "outro" }` → 201 `{ "id": "…", "status": "open" }`. 400 `request_error` para corpo inválido; 429 para limite de envio.
- Proposta `GET` lista 200 `{ "items": [ { "id", "subject", "status", "createdAt", "updatedAt" } ] }`. `status`: `open | answered | closed`.
- Decisão pendente: canal de atendimento (ticket próprio, e-mail, ferramenta externa); endereço que recebe o aviso interno (só o definido pelo dono); SLA; se o cliente responde no portal; e retenção dos dados. Dados pessoais no corpo do ticket exigem política de retenção antes de existir.

### B6. Notificações: `GET /me/notifications`, `PATCH /me/notifications/:id`
- Objetivo: montar `NotificationsPanel` (já existe, não montado) e substituir "Notificações" em Configurações.
- Proposta `GET` 200: `{ "items": [ { "id", "type", "title", "date", "read", "href"? } ] }` (formato de `NotificationItem`).
- Proposta `PATCH` corpo `{ "read": true }` → 204. 404 `notification_not_found`.
- Decisão pendente: quais eventos geram notificação (renovação, falha de pagamento, nova versão); se há e-mail além do painel; retenção.

### B7. Metadados de download: `GET /me/download/meta`
- Objetivo: versão, tamanho, checksum e changelog na tela de Downloads (hoje "Histórico de versões" é `UnavailableCard`).
- Proposta 200:
```json
{
  "version": "1.4.0",
  "sizeBytes": 2457600,
  "sha256": "<hex>",
  "publishedAt": "2026-12-01T00:00:00.000Z",
  "changelog": [ { "version": "1.4.0", "date": "2026-12-01", "notes": ["…"] } ]
}
```
- Decisão pendente: a `sha256` é do modelo base ou do ZIP personalizado? O ZIP tem o ID e o e-mail do titular, então o hash muda a cada download. O contrato precisa escolher uma das opções antes de expor o campo. Também: versionamento do Setup (Fase 07, pendente) e se o changelog é público (exige ok do dono para publicar).

### B8. Troca de senha, preferências e sessões
- `POST /me/password` corpo `{ "currentPassword": "…", "newPassword": "…" }` → 204. Erros proposta: 400 `weak_password`; 401 `invalid_current_password`. Decisão pendente: se a troca exige reautenticação com a senha atual, e como a API valida isso com Supabase Auth. Confirmar o comportamento do Supabase antes de fixar o contrato.
- `GET` / `PATCH /me/preferences` com `{ "emailNotifications": boolean }`. Decisão pendente: quais preferências existem; hoje não há nenhuma.
- `POST /me/sessions/revoke-others` → 204 (card "Sessões ativas"). Decisão pendente: se o portal lista sessões ou só revoga; depende de como o Supabase expõe sessões.

## C. Erros comuns do front (resumo)

| Origem | Tratamento |
|---|---|
| 401 em qualquer `/me/*` | limpa a sessão, vai para `/entrar` com `notice: 'session'` |
| 404, 503, rede em leitura | `null` → estado `unavailable` |
| 403 `no_access` em download | mensagem de acesso inativo |
| 429 `download_limit` | "Limite de 5 cópias por dia" |
| 409 em claim | `already_claimed` → "Entre com a sua senha"; `payment_pending` → "Aguarde…" |


## Documentos relacionados (2026-12-09)

Plano mestre e estado por fatia: [CUSTOMER_PORTAL_MASTERPLAN.md](CUSTOMER_PORTAL_MASTERPLAN.md). Contratos propostos (tickets, notificações, assistente, admin, rewrites): [CUSTOMER_PORTAL_API_CONTRACTS.md](CUSTOMER_PORTAL_API_CONTRACTS.md). Nota: os nomes propostos lá diferem de alguns da seção B; a sessão da API escolhe um conjunto.
