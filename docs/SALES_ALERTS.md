# Stripe Sales Alerts

Objetivo: enviar um e-mail ao dono a cada venda aprovada no Stripe (compra única e renovação de assinatura), sem expor dados do comprador e sem afetar o checkout nem a liberação de acesso.

## 1. Arquitetura

- **Webhook Fastify estendido.** O alerta roda dentro do mesmo `POST /webhooks/stripe` que já libera as compras. Não há Edge Function nova.
- **Motivo:** o webhook já valida a assinatura, já tem a idempotência por `event.id` (`recordEvent`) e já acessa o banco. Uma função separada duplicaria isso.
- **Outbox no Postgres.** Cada alerta vira uma linha em `public.sales_alerts` antes do envio. Quem envia é o dispatcher (`apps/api/src/sales-alerts.ts`), via Resend.
- **Isolamento.** Qualquer falha do alerta é registrada (só ids e códigos) e engolida. A resposta do webhook continua `200` e a compra continua gravada. Há um orçamento único de 4 s (`ALERT_BUDGET_MS`) somado para todo o trabalho de alerta da requisição (enqueue, dispatch e sweep, inclusive no evento duplicado). Etapa que estoura é abandonada e o sweep é pulado se o orçamento acabou. A Vercel congela a função após a resposta.

Arquivos:

| Arquivo | Papel |
| --- | --- |
| `supabase/migrations/20261208140000_sales_alerts.sql` | Tabela, índice, RLS e funções de claim/enqueue |
| `apps/api/src/billing/sales-alerts-store.ts` | Store (memória para teste, Supabase para produção) e backoff |
| `apps/api/src/sales-alerts.ts` | Regras de evento, formatação, envio Resend e dispatcher |
| `apps/api/src/webhooks.ts` | Enfileira, despacha e faz a recuperação oportunista |
| `apps/api/src/sales-alerts-routes.ts` | `GET /internal/sales-alerts/retry` (cron) |

## 2. Fluxo de eventos e regras

| Evento Stripe | Alerta? | Chave (`alert_key`) |
| --- | --- | --- |
| `checkout.session.completed` com `payment_status = paid` e total > 0 | Sim | `cs:<checkout_session_id>` |
| `checkout.session.async_payment_succeeded` (Pix confirmado, boleto) | Sim | `cs:<checkout_session_id>` |
| `checkout.session.completed` com `payment_status = unpaid` (Pix pendente) | Não | — |
| `checkout.session.async_payment_failed` | Não | — |
| `invoice.paid` com `billing_reason = subscription_cycle`, `status = paid` e valor > 0 | Sim (renovação) | `in:<invoice_id>` |
| `invoice.paid` com `billing_reason = subscription_create` | Não (a primeira compra de assinatura já alertou pelo checkout) | — |
| Qualquer valor R$ 0 (checkout ou fatura) | Não | — |
| Evento de modo que não bate com `SALES_ALERT_MODE` | Não (nem cria linha) | — |

Regras:

- **Chave de negócio.** `alert_key` é única. Um mesmo pagamento chegando por dois eventos (ex.: `completed` e `async_payment_succeeded`) gera uma linha só. Mesma lógica para faturas duplicadas sob outro `event.id`.
- **Pix.** A linha só nasce quando o pagamento confirma. Pix pendente não alerta.
- **Sem dados do comprador.** O corpo do e-mail traz valor, produto, modo, origem, id e link do Dashboard. Não traz nome, e-mail nem telefone.
- **Produto.** Nome do plano (`Knust AI Setup Mensal`, etc.) a partir de `metadata.plan_id` ou do `price` da fatura.

## 3. Tabela e RLS

`public.sales_alerts`:

- Colunas principais: `alert_key` (único), `checkout_session_id`, `invoice_id`, `payment_intent_id`, `event_type`, `livemode`, `amount` (centavos), `currency`, `product_name`, `notification_status` (`pending`, `sending`, `sent`, `failed`, `dead`), `attempts`, `next_retry_at`, `lease_expires_at`, `last_error` (só código), `provider_message_id`, `sent_at`, `created_at`.
- **RLS ativa** e `revoke all` de `public`, `anon` e `authenticated`. Só o `service_role` acessa, via as funções:
  - `enqueue_sales_alert(...)`: insere com `on conflict do nothing`.
  - `claim_sales_alert(key, lease)` e `claim_due_sales_alerts(limit, lease)`: fazem o claim atômico (`for update skip locked` no lote).
  - `mark_exhausted_sales_alerts()`: finaliza como `dead` lease vencida com 5 tentativas.
- Nenhum e-mail ou payload é guardado. `last_error` guarda só o código (ex.: `resend_403`).

## 4. Retry, lease e recuperação

- **Tentativas máximas:** 5.
- **Backoff após falha** (pela tentativa que falhou): 1 min, 5 min, 30 min, 2 h, 12 h.
- **Falha permanente** (Resend 4xx que não seja 429 nem 409, como domínio não verificado ou formato) vai direto para `dead`. O 409 `concurrent_idempotent_requests` é transitório (mesma chave ainda em voo no Resend) e segue o backoff.
- **Falha transitória** (5xx, 429, timeout de 3 s, rede, resposta sem `id`) vira `failed` e agenda retry.
- **Lease:** 120 s. Um worker que morre com a linha em `sending` deixa a lease vencer. Outro worker pode pegar a linha depois. Se já foi a 5ª tentativa, a linha vira `dead` com `last_error = lease_expired`.
- **Idempotência no envio:** o header `Idempotency-Key` é `sales-alert/<alert_key>`. O Resend guarda essa chave por 24 h. Um reenvio depois disso pode duplicar (risco aceito).
- **Recuperação oportunista:** a cada webhook, após o despacho, roda `sweep(2)`. Também roda em evento duplicado. Não chama a Stripe.
- **Cron diário:** `GET /internal/sales-alerts/retry`, com `Authorization: Bearer <CRON_SECRET>` exato. Processa até 10 linhas por chamada. Agendado em `apps/api/scripts/vercel-output.mjs` como `0 12 * * *` (Vercel Hobby aceita só cron diário). Sem `CRON_SECRET` ou sem Resend, responde `503`. Token errado, `401`.

### Avaliação: agendamento mais frequente sem nova Edge Function (NÃO APLICADO)

Hoje a recuperação depende de webhook chegar e de um cron diário. Uma linha falha às 13 h só é reenviada no próximo webhook ou no dia seguinte. A alternativa é `pg_cron` + `pg_net` no próprio Supabase, chamando a rota a cada 5 min.

- **Prós:** sem Edge Function nova, sem código novo, recuperação em até 5 min, roda mesmo sem venda chegando.
- **Contras:** ~288 chamadas/dia à API (cada uma com `sweep(10)`, ou seja, custo de função Vercel e de banco). Exige segredo no Vault. `pg_net` é assíncrono e não confirma o resultado (quem confirma é o próprio status da linha). Dependência de extensão disponível no plano Supabase (confirmar antes).
- **Recomendação:** começar pelo cron diário (já pronto). Só migrar para `pg_cron` se o atraso de um dia for inaceitável. Decisão do dono.

Exemplo, **NÃO aplicado**. Os valores são placeholders:

```sql
-- 1) Guardar o segredo no Vault pelo SQL Editor, com o valor fora deste arquivo:
--    select vault.create_secret('<VALOR_DO_CRON_SECRET>', 'sales_alerts_cron_secret');
-- 2) Agendar (habilitar pg_cron e pg_net antes, no painel do Supabase):
select cron.schedule(
  'sales-alerts-retry',
  '*/5 * * * *',
  $$
  select net.http_get(
    url := 'https://<HOST_DA_API>/internal/sales-alerts/retry',
    headers := jsonb_build_object(
      'Authorization',
      'Bearer ' || (select decrypted_secret from vault.decrypted_secrets where name = 'sales_alerts_cron_secret')
    )
  );
  $$
);
```

## 5. Variáveis de ambiente

Só os nomes. Os valores ficam no provedor, nunca no repositório nem neste documento.

| Nome | Obrigatória | Função |
| --- | --- | --- |
| `RESEND_API_KEY` | Sim (para enviar) | Chave Resend restrita a "Sending access" |
| `SALES_ALERT_EMAIL` | Sim (para enviar) | Destinatário do alerta (`<SEU_GMAIL>`) |
| `SALES_ALERT_FROM` | Sim (para enviar) | Remetente, ex.: `Alertas <alertas@seu-dominio>` |
| `SALES_ALERT_MODE` | Não (padrão `live`) | `live`, `test` ou `all` |
| `CRON_SECRET` | Sim (para o cron) | Token do `Bearer` da rota de retry |
| `STRIPE_WEBHOOK_SECRET` | Sim | Assinatura do webhook (já existente) |

Os alertas ficam desligados se faltar qualquer uma de `RESEND_API_KEY`, `SALES_ALERT_EMAIL` ou `SALES_ALERT_FROM`. Nesse caso o webhook segue normal.

Onde configurar: projeto Vercel `knust-api`, ambiente **Production**, marcando cada variável como **Sensitive**. Não usar o `.env.production.local` para isto.

## 6. Resend

1. Criar a conta em resend.com com o e-mail do dono.
2. Criar uma API key com permissão **Sending access** (restrita). Guardar só no Vercel.
3. Domínio:
   - Sem domínio verificado, o remetente só pode ser `onboarding@resend.dev`, e ele só entrega para o e-mail da própria conta Resend. Serve para teste.
   - Para produção, verificar um domínio próprio (registros DNS) e usar `SALES_ALERT_FROM` nesse domínio. Sem isso, o envio falha com 403 e o alerta vira `dead`.
4. Idempotência: a chave vale por 24 h (ver seção 4).

## 7. Stripe: evento `invoice.paid` no endpoint live

O código já inscreve os 9 eventos (`WEBHOOK_EVENTS` em `apps/api/src/webhooks.ts`). O endpoint live criado antes desta entrega pode não ter `invoice.paid`. Verificar e atualizar.

Endpoint live: `we_1UkUYIJksvDus0zNUDViFSQV`.

Opção 1 (Dashboard): Developers → Webhooks → endpoint → Add events → `invoice.paid`.

Opção 2 (CLI). Atenção: `enabled_events` substitui a lista inteira, então listar os 9:

```bash
stripe webhook_endpoints update we_1UkUYIJksvDus0zNUDViFSQV --live \
  -d "enabled_events[]=checkout.session.completed" \
  -d "enabled_events[]=checkout.session.async_payment_succeeded" \
  -d "enabled_events[]=checkout.session.async_payment_failed" \
  -d "enabled_events[]=customer.subscription.created" \
  -d "enabled_events[]=customer.subscription.updated" \
  -d "enabled_events[]=customer.subscription.deleted" \
  -d "enabled_events[]=charge.refunded" \
  -d "enabled_events[]=charge.dispute.created" \
  -d "enabled_events[]=invoice.paid"
```

Modo teste vs live:

- O endpoint de teste é separado e não entra nesta lista. Não altere o endpoint live para testar.
- `SALES_ALERT_MODE=live` (padrão): só alerta eventos live.
- `SALES_ALERT_MODE=test`: só alerta eventos de teste (assunto com `[TESTE]`).
- `SALES_ALERT_MODE=all`: alerta os dois. Evitar em produção.

## 8. Checklist de publicação em produção

Ordem importa. Cada passo marcado "dono" depende de ok explícito.

1. **Backup** antes de qualquer migração em produção (dono). Retenção definida antes da criação.
2. **Migração** `20261208140000_sales_alerts.sql` (dono, ok explícito):
   - `npx supabase db push --remote --dry-run` primeiro (`--linked` é sinônimo obsoleto) e conferir o rótulo `production`. Em 2026-12-08 o dry-run listou só esta migration como pendente. Ele não executa o SQL.
   - Só depois aplicar sem `--dry-run`.
   - Sem a migração, as funções RPC não existem e o alerta falha em silêncio (só log).
3. **Variáveis** no Vercel `knust-api`, Production, sensíveis (dono): `RESEND_API_KEY`, `SALES_ALERT_EMAIL`, `SALES_ALERT_FROM`, `SALES_ALERT_MODE`, `CRON_SECRET`. Conferir `STRIPE_WEBHOOK_SECRET`.
4. **Ligação commitada** em `f45d97c` (`apps/api/src/app.ts`: store, dispatcher e rota de retry). Feita seletivamente, sem as mudanças de claim e admin da outra sessão.
5. **Deploy prebuilt da API** (dono): `build:vercel` e `vercel deploy --prebuilt`. Verificar se já existe deploy do mesmo SHA antes de repetir.
6. **Update do webhook live** com `invoice.paid` (seção 7) (dono).
7. **Compra de teste** de valor baixo, com reembolso depois (dono). Conferir:
   - o e-mail chega em `<SEU_GMAIL>`;
   - a linha em `sales_alerts` fica `sent`;
   - o alerta aparece no Gmail, no iPhone e no GS Fit (se o dono usa esses clientes).
8. **Rollback:** desligar com `RESEND_API_KEY` vazio (alertas param; compras seguem) ou reverter o deploy.

## 9. Testes

Resultado da cobertura (`npx vitest run`). Cada cenário aponta para o teste que o cobre. Os marcados como **(novo)** foram adicionados nesta entrega.

| Cenário | Arquivo: teste |
| --- | --- |
| 1. Pagamento aprovado | `apps/api/src/webhooks.test.ts`: paid checkout sends one alert with the amount and no buyer e-mail |
| 2. Pendente (Pix) | `apps/api/src/webhooks.test.ts`: unpaid (Pix pending) checkout creates no row and sends nothing |
| 3. Async aprovado | `apps/api/src/webhooks.test.ts`: async_payment_succeeded after completed of the same session sends once |
| 4. Async recusado | `apps/api/src/webhooks.test.ts`: async_payment_failed never alerts |
| 5. Evento duplicado | `apps/api/src/webhooks.test.ts`: the same event id repeated sends once |
| 6. Assinatura inválida | `apps/api/src/webhooks.test.ts`: bad signature returns 400 and creates no row |
| 7. Falha do Resend | `apps/api/src/webhooks.test.ts`: Resend 500 keeps the webhook 200...; `apps/api/src/sales-alerts.test.ts`: 5xx and 429 are transient |
| 8. Reprocesso após falha | `apps/api/src/sales-alerts.test.ts`: sweep resends a failed alert after backoff and an expired lease; `apps/api/src/webhooks.test.ts`: a duplicate event sweeps and resends... |
| 9. Isolamento test/live | `apps/api/src/webhooks.test.ts`: live mode ignores livemode=false events; **(novo)** mode test sends only test-mode events; `apps/api/src/sales-alerts.test.ts`: live mode skips test alerts as dead |
| 10. Falha do alerta não afeta checkout | `apps/api/src/webhooks.test.ts`: a throwing alert store still returns 200...; **(novo)** a Resend call hanging past the alert budget still returns 200... |
| Renovação (invoice.paid cycle) | `apps/api/src/webhooks.test.ts`: invoice.paid renewal sends one alert keyed by the invoice |
| Primeira compra + invoice.paid (subscription_create) | `apps/api/src/webhooks.test.ts`: invoice.paid subscription_create after the same purchase checkout adds nothing |
| Fatura duplicada | `apps/api/src/webhooks.test.ts`: invoice.paid duplicated under another event id sends once |
| Concorrência entre workers | `apps/api/src/sales-alerts.test.ts`: two concurrent dispatches send once; **(novo)** two concurrent sweeps send each due alert once; `apps/api/src/billing/sales-alerts-store.test.ts`: claim is exclusive |
| Lease expirado | `apps/api/src/billing/sales-alerts-store.test.ts`: expired lease is reclaimable, live lease is not; `apps/api/src/sales-alerts-routes.test.ts`: recovers an alert whose sending lease expired |
| Limite de 5 tentativas | `apps/api/src/billing/sales-alerts-store.test.ts`: dies after 5 attempts; `apps/api/src/sales-alerts.test.ts`: retries with the same idempotency key and stops at 5 attempts |
| Resend indisponível | `apps/api/src/sales-alerts.test.ts`: network error is transient; timeout aborts and is transient; **(novo)** Resend 503 then 200: failed, sweep after backoff resends with the same idempotency key |
| Domínio não verificado (403 → dead) | `apps/api/src/sales-alerts.test.ts`: other 4xx are permanent, e.g. unverified domain 403; **(novo)** unverified domain (403) makes the row dead after one attempt |
| R$ 0 ignorado | **(novo)** `apps/api/src/webhooks.test.ts`: R$0 checkout (free) creates no alert |
| Recuperação sem nova chamada Stripe | `apps/api/src/webhooks.test.ts`: a duplicate event sweeps and resends...; `apps/api/src/sales-alerts-routes.test.ts`: 200 with right token and resends a failed alert... without Stripe |
| Adaptador Supabase (RPC, mapeamento, backoff) | **(novo)** `apps/api/src/billing/sales-alerts-store.test.ts`: supabase adapter (3 testes) |

Limite dos testes: o store em memória simula as regras das funções SQL, mas **não executa o SQL**. `for update skip locked`, constraints e RLS só são validados em um banco real. Antes do deploy, rodar a migração em um banco descartável ou branch e testar claim concorrente de verdade.

Contagem da suíte no SHA desta entrega: `npx vitest run` → 63 arquivos passados, 1 pulado; 466 testes passados, 7 pulados (de 473).

## 10. Limitações conhecidas

- **Idempotency-Key do Resend vale 24 h.** Reenvio após esse prazo pode duplicar.
- **Worker atrasado é barrado por fencing de tentativa.** `markSent` e `markFailed` só atualizam a linha `sending` com `attempts` igual ao valor devolvido pelo claim; senão retornam `false` e o dispatcher só loga `sales_alert_stale_attempt`. Consequência: se um worker atrasado entregou o e-mail mas outro já reclamou a linha, o status reflete a tentativa nova (o reenvio é coberto pela Idempotency-Key, por 24 h).
- **Cron diário no Hobby.** Falha só é reenviada no próximo webhook ou no cron do dia seguinte, a não ser que o `pg_cron` da seção 4 seja adotado.
- **Enqueue perdido se o banco cair.** O enqueue roda antes de `recordEvent`. Se o `recordEvent` falhar, o webhook responde 500 e a Stripe reenvia (o enqueue é idempotente). Se o enqueue falhar e o `recordEvent` passar, o evento não é reenviado: o alerta se perde e fica só um log.
- **Pix pendente só alerta quando confirmar.** Por design. Não há alerta de "pagamento iniciado".
- **`now()` em transação.** As funções usam `now()`, que é o início da transação. Cada RPC é uma transação própria, então lease e backoff são consistentes dentro de uma chamada. Se um claim um dia rodar dentro de transação longa, o relógio da lease fica defasado.
- **Reembolso e disputa não cancelam alerta.** O alerta já foi enviado; não há e-mail de estorno.
- **Assinatura: só a primeira fatura e as renovações alertam.** Mudança de plano e upgrade sem fatura paga não geram alerta.
