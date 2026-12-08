# Integração Stripe: pendências e checklist

Estado: checkout em modo teste. Webhook implementado (`POST /webhooks/stripe`), migração escrita e NÃO aplicada. Não vender antes de concluir a seção "Próximos passos".

## Valores a substituir

| Campo | Valor atual | O que definir |
|---|---|---|
| `mode` | Decidido pelo servidor por plano | `mensal` e `anual` = `subscription`; `vitalicio` = `payment`. Não é variável de ambiente. |
| `success_url` | Vem de `CHECKOUT_SUCCESS_URL` | URL da página de sucesso. O código acrescenta `session_id={CHECKOUT_SESSION_ID}`. |
| `cancel_url` | Vem de `CHECKOUT_CANCEL_URL` | URL de retorno ao cancelar. |
| `line_items` (price ids) | Pendente | `STRIPE_PRICE_MENSAL`, `STRIPE_PRICE_ANUAL`, `STRIPE_PRICE_VITALICIO`. Os preços de teste já existem na conta. Copie os ids em Dashboard > Product catalog para o `.env` real. |
| `STRIPE_SECRET_KEY` | Pendente | Apenas no servidor. Em produção use chave restrita (prefixo `rk_`). Revogue a chave de teste que foi colada no chat. |
| `STRIPE_WEBHOOK_SECRET` | Pendente | Segredo do endpoint de webhook no Dashboard. Obrigatório antes de liberar acesso. |
| `VITE_STRIPE_PUBLISHABLE_KEY` | Opcional | Chave pública. Só é necessária quando o `apps/web` usar Stripe.js. |

Arquivos de referência:
- [packages/validation/src/env.ts](packages/validation/src/env.ts): validação das variáveis de ambiente.
- [apps/api/src/checkout.ts](apps/api/src/checkout.ts): criação da sessão de checkout (ainda não existe; entra em outra fatia).

Nunca grave valores reais de chaves, price ids ou segredos neste arquivo nem no repositório. Use somente o `.env` local ou o painel do provedor.

## Parâmetros configurados

- `ui_mode`: `hosted_page`.
- `billing_address_collection`: `auto`.
- `phone_number_collection`: `enabled`.
- `automatic_tax`: `disabled`. O Stripe Tax não emite NF-e brasileira.
- `allow_promotion_codes`: `true`.
- `submit_type`: `auto`.
- `consent_collection.promotions`: NÃO enviado. O template do Checkout Studio pedia `auto`, mas a Stripe rejeita o parâmetro em conta do Brasil ("is not available in your country", verificado em 2026-12-08). Se a Stripe liberar no futuro, reincluir em `checkout.ts` e no teste.
- `name_collection.individual`: `enabled`, opcional.
- `integration_identifier`: `hosted_web_0001`.
- `origin_context`: `web`.
- `payment_method_collection`: `always` (somente assinatura).
- `metadata.plan_id`: id do plano escolhido.
- `payment_method_types`: nunca definido no código. Pix e cartão são habilitados em Dashboard > Settings > Payment methods.

## Setup local

1. Crie o catálogo de teste:
   - Mensal: R$ 49,90 por mês, BRL.
   - Anual: R$ 598,80 por ano (12 x 49,90, sem desconto), BRL.
   - Vitalício: R$ 170,00, pagamento único, BRL.
2. No Dashboard, habilite Pix e cartão em Settings > Payment methods.
3. Preencha as variáveis no `.env` local, a partir do `.env.example`.
4. Suba a API: `npm run dev:api` (lê `.env` da raiz via `--env-file-if-exists`). Front: `VITE_API_URL=http://localhost:3001` precisa estar em `apps/web/.env.local` (Vite não lê o `.env` da raiz).
5. Teste a criação da sessão:

```bash
curl -X POST http://localhost:3001/checkout/sessions \
  -H "Content-Type: application/json" \
  -d '{"plan":"mensal"}'
```

Resposta esperada: `{"url": "..."}`.

## Estrutura do projeto

- `packages/validation`: schema das variáveis de ambiente.
- `packages/shared`: `mapStripeStatus` e `hasActiveEntitlement`.
- `apps/api`: endpoints de checkout e, depois, webhook.
- `apps/web`: `PlanCards` e redirecionamento para o checkout.

## Fluxo

1. O web envia `{plan}` para a API.
2. A API cria a sessão de checkout no Stripe e devolve `{url}`.
3. O navegador é redirecionado para a página do Stripe.
4. A página de sucesso não concede acesso. Pix é assíncrono, então o pagamento pode não estar confirmado.
5. Somente o webhook concede acesso.

## Cartões de teste

- `4242 4242 4242 4242`: aprovado.
- `4000 0025 0000 3155`: exige autenticação 3DS.
- `4000 0000 0000 9995`: recusado.
- Pix em modo teste: seguir a documentação oficial do Stripe.

## Webhook

- Endpoint: `POST /webhooks/stripe` (corpo bruto, assinatura verificada com `STRIPE_WEBHOOK_SECRET`).
- Eventos (exatamente estes, em `WEBHOOK_EVENTS` de `apps/api/src/webhooks.ts`):
  - `checkout.session.completed`
  - `checkout.session.async_payment_succeeded`
  - `checkout.session.async_payment_failed`
  - `customer.subscription.created`
  - `customer.subscription.updated`
  - `customer.subscription.deleted`
  - `charge.refunded`
  - `charge.dispute.created`
- Local: `stripe listen --forward-to localhost:3001/webhooks/stripe`. O CLI imprime o `whsec_...`; coloque em `STRIPE_WEBHOOK_SECRET` no `.env` local.
- Produção/teste hospedado: cadastre o endpoint no Dashboard (Developers > Webhooks) só quando a URL pública existir, com a lista acima, e use o `whsec_` do endpoint.
- Migração: `supabase/migrations/20261208045509_stripe_billing.sql`. Aplicar só com ok do dono. Sem a migração e sem `SUPABASE_URL` + `SUPABASE_SERVICE_ROLE_KEY`, o webhook responde 503.
- Idempotência: o fluxo é `hasEvent` (id já processado = 200 sem reprocessar), tratar o evento, `recordEvent`. Qualquer falha devolve 500 sem registrar nada e o Stripe tenta de novo; os handlers são idempotentes. Assinaturas só aceitam evento estritamente mais novo (`last_event_at`, função SQL `upsert_subscription`); eventos fora de ordem não restauram acesso. Rota com limite de corpo de 256 KiB e rate limit de 600 por minuto.
- Limite conhecido: reembolso total e disputa só revogam compras únicas (vitalício). Assinatura reembolsada ou disputada não é revogada pelo webhook (ver `ponytail:` em `webhooks.ts`).
- `subscriptions.plan_id` vem do price id (mapa `STRIPE_PRICE_*`) e fica nulo se algum item tiver price fora da lista; quem concede acesso não pode liberar sem `plan_id` conhecido. `current_period_end` é o maior entre os itens. `email` vem de `stripe_customers` (preenchido por `checkout.session.completed`), em qualquer ordem dos eventos.
- Falta: ligar o acesso (`hasActiveEntitlement` / `hasPurchaseEntitlement`) a uma leitura autenticada; hoje não há auth.

## Próximos passos (obrigatórios antes de vender)

- [x] Rota de webhook com corpo bruto e `stripe.webhooks.constructEvent` usando `STRIPE_WEBHOOK_SECRET`.
- [x] Liberar acesso em `checkout.session.completed` e `checkout.session.async_payment_succeeded`, validando `payment_status`.
- [x] Tratar `checkout.session.async_payment_failed`.
- [x] Tratar `customer.subscription.*` com `mapStripeStatus` (`invoice.*` ficou fora: o status da assinatura já cobre).
- [x] Revogar acesso (compras únicas) em `charge.refunded` e `charge.dispute.created`.
- [x] Idempotência por id do evento: tabela de eventos processados.
- [x] (escrito, não aplicado) Tabelas no Supabase: `stripe_customers` (por e-mail), `subscriptions`, `purchases`, `stripe_events` (processados).
- [x] Customer Portal: `POST /billing/portal` (Bearer do Supabase Auth, só assinantes; usa o `stripe_customer_id` do e-mail verificado; exige `PORTAL_RETURN_URL` e a configuração do portal ativada em Dashboard > Settings > Billing > Customer portal). Compra vitalícia não tem portal (404).
- [x] Leitura autenticada de acesso: `GET /me/entitlement` (Bearer do Supabase Auth; só e-mail confirmado; usa `hasActiveEntitlement`/`hasPurchaseEntitlement`). Exige `SUPABASE_ANON_KEY`. Front: `/entrar` (link mágico do Supabase Auth, sem senha) e `/conta` (acesso + botão Gerenciar assinatura); rewrites `/me/entitlement` e `/billing/portal` no `vercel.json`; CSP com `connect-src` do Supabase. Supabase Auth: `site_url` e `uri_allow_list` apontam para o front. O e-mail padrão do Supabase limita a 2 envios por hora: configurar SMTP próprio antes de vender.
- [ ] `customer_creation` no modo `payment`.
- [x] Ligar `PlanCards` do `apps/web` ao endpoint de checkout (feito; sessão do front pode ter refeito).
- [x] Incluir `vitalicio` em `PLANS`.
- [ ] Emissão de NF-e por provedor brasileiro (decisão do dono: escolher o provedor).
- [ ] Checklist de go-live: https://docs.stripe.com/get-started/checklist/go-live

## Antes de produção

- Reembolso e disputa de cobrança de assinatura ainda não revogam acesso.
- Disputa ganha não restaura o acesso.
- `customer.updated` não é tratado (troca de e-mail não propaga).
- A fatia de login deve provar a posse do e-mail (OTP ou magic link) antes de vincular compras.
- O store Supabase não tem teste de integração: rode em um banco local descartável com versão equivalente antes de aplicar a migração.
- Aplicar a migração somente com ok do dono.
- Eventos de assinatura no mesmo segundo são descartados pela regra estrita de "mais novo que" (`event.created` tem resolução de segundos).

## Deploy
- API de produção: Vercel, projeto `knust-api` (team `knust-dev`), https://knust-api.vercel.app. Build local em `apps/api` (`npm run build:vercel` gera `.vercel/output`) e `npx vercel deploy --prebuilt --prod` (o `vercel build` falha no Windows por symlink). Variáveis de produção ficam no projeto Vercel (`vercel env`), não no repositório.
- Webhook de teste cadastrado no Stripe (`scripts/register-webhook.mjs`) para `https://knust-api.vercel.app/webhooks/stripe`; o `whsec_` está só no Vercel e em `.env.production.local` (gitignored).
- Front de produção: Vercel, projeto `knust-labs`, https://knust-labs.vercel.app. Deploy: em `apps/web`, `npm run build && node scripts/vercel-output.mjs && npx vercel deploy --prebuilt --prod` (o script gera o Build Output a partir de `dist/` e `vercel.json`, incluindo CSP e o rewrite de `/checkout/sessions` para a API).
- Variáveis de produção da API definidas com a origem do front (`API_ALLOWED_ORIGINS`, `CHECKOUT_SUCCESS_URL`, `CHECKOUT_CANCEL_URL`, `PORTAL_RETURN_URL`). Trocar quando houver domínio próprio e reimplantar a API.

- `trustProxy` é controlado por `TRUST_PROXY=true`, ligado só na Vercel (ela sobrescreve `X-Forwarded-For`). Em outro host, não ligue sem restringir ao proxy.
- `credentials: true` no CORS não é usado até existirem sessões (cookies). Revise ao criar sessões.
- O dono deve revogar a chave de teste colada no chat antes do merge.

## Recursos

- https://support.stripe.com
- https://docs.stripe.com/mcp
