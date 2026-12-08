# Plano para vender de verdade (sair do modo teste)

Preços finais (BRL): Mensal R$ 49,90/mês (4990), Anual R$ 598,80/ano (59880 = 12 x 49,90, sem desconto), Vitalício R$ 170,00 único (17000).
Vendedor: pessoa física (sem CNPJ). Sem NF-e por enquanto; a decisão fiscal e jurídica é do dono e do contador.

## Divisão de trabalho (sem sobreposição)
| Dono dos arquivos | Escopo |
|---|---|
| **knust-labs-e2** (front) | `apps/web/**` e `packages/shared/src/plans.ts` (+ `plans.test.ts`) |
| **knust-labs-34** (backend) | `apps/api/**`, `packages/validation/**`, `packages/shared/src/subscription*`, `supabase/**`, `scripts/**`, `STRIPE_INTEGRATION_TODO.md`, este arquivo |
| Compartilhado | `docs/IMPLEMENTATION_STATUS.md`: cada sessão edita só as linhas das fases que entrega. Commits: um por sessão, só dos próprios arquivos (`git add <caminhos>`), nunca `git add -A`. |

## A. Front (e2)
1. `plans.ts`: mensal 4990, anual 59880, vitalício 17000. Remover `compareAtCents`, selo/badge de promoção anual e o texto "10 meses" (12 x 49,90 = 598,80: não há desconto; não prometer economia). Atualizar `plans.test.ts`, `planDetails.test.ts`, `Checkout.test.tsx` e os textos de `content/landing.ts` (FAQ cita R$ 69,90 e R$ 700,00).
2. Trocar avisos "modo de teste" por texto de produção só no go-live (item D3). Hoje a API de produção ainda cobra em modo teste.
3. Header/Footer: link "Entrar"/"Minha conta" para `/entrar` e `/conta`; página de sucesso com link para `/conta`.
4. Páginas legais completas (`Legal.tsx`): termos, privacidade, política de cancelamento e reembolso (o dono define o prazo; venda online tem direito de arrependimento de 7 dias, CDC art. 49: confirmar com contador/advogado). Marcar como pendente o que o dono não definir.
5. Área do cliente: após a API de licença/download (item B3), tela de download e da chave em `/conta`.
6. Remover do site qualquer menção a NF-e. Não há CNPJ.

## B. Backend (34)
1. Preços no Stripe de teste atualizados (feito): `scripts/stripe-setup-prices.mjs` é idempotente e serve também para o modo live.
2. Scripts e checklist de go-live (este arquivo); `tax_id_collection` NÃO será ligado (sem NF-e).
3. **Licença e download (fases 06-07)**: gerar licença após acesso confirmado (hash com `LICENSE_HASH_PEPPER`), `GET /me/download` com URL assinada do Supabase Storage. Depende do dono entregar o pacote do Setup (arquivo) e definir limite de dispositivos.
4. Reembolso/disputa de assinatura revogando acesso (hoje só vitalício); `customer.updated`.
5. Testes e deploy.

## C. Dono (sem CNPJ)
1. Concluir a verificação da conta Stripe live (hoje `charges_enabled=false`, `pending_verification`; tipo `individual`, BR).
2. Em Stripe live: ativar Pix e cartão (Settings > Payment methods) e o Customer Portal.
3. Criar uma chave restrita live (`rk_live_...`) com: Checkout Sessions (escrita), Customer portal (escrita), Prices/Products (leitura e escrita), Webhook endpoints (escrita). Gravar em arquivo local `.env.live` (gitignored), nunca no chat.
4. Entregar o pacote do Setup (zip) e decidir dispositivos por licença, política de reembolso e suporte (e-mail).
5. Configurar SMTP próprio no Supabase (limite padrão de 2 e-mails por hora impede o login em produção). Domínio próprio é opcional.
6. Revogar tokens ao final (sbp_, Vercel, ghp_) e rotacionar service role e `sk_test`.

## D. Virada para live (34 executa quando C1-C4 estiverem prontos)
1. `node --env-file=.env.live scripts/stripe-setup-prices.mjs` cria os 3 preços live e imprime os ids.
2. `node --env-file=.env.live scripts/register-webhook.mjs https://<api>/webhooks/stripe` cria o endpoint live e grava o `whsec_` em `.env.production.local`.
3. Atualizar no Vercel (`vercel env update`): `STRIPE_SECRET_KEY`, `STRIPE_PRICE_*`, `STRIPE_WEBHOOK_SECRET`; reimplantar a API; avisar a e2 para tirar "modo de teste" e reimplantar o front.
4. Compra real de valor baixo (o próprio dono, reembolsar depois), conferir `purchases`/`subscriptions` e `/conta`.
5. Rollback: voltar as variáveis `STRIPE_*` para as de teste e reimplantar.

## E. Stripe Sales Alerts

E-mail a cada venda aprovada (compra e renovação). Documentação completa, checklist de publicação e testes em [`docs/SALES_ALERTS.md`](SALES_ALERTS.md).

Estado real (2026-12-08). Nada abaixo está ativo em produção.

| Etapa | Estado |
| --- | --- |
| Código (store, dispatcher, webhook, rota de retry) | Commitado (`8b76df4`..`f60eb08`). Revisão de segurança opus: risco baixo, sem bloqueador, achados médios corrigidos. |
| Ligação em `apps/api/src/app.ts` | Commitada seletivamente em `f45d97c`. As linhas de claim e admin da outra sessão seguem só no working tree. |
| Migration `20261208140000_sales_alerts.sql` | **Não aplicada.** Dry-run (`supabase db push --remote --dry-run`, alvo `KnustLabs` · production) lista só essa migration como pendente. O dry-run não executa o SQL: ele nunca rodou em banco real. Aplicar exige backup e ok do dono. |
| Secrets Resend/cron na Vercel (`knust-api`, Production) | **Não definidos.** Alertas ficam desligados sem eles. |
| `invoice.paid` no webhook live `we_1UkUYIJksvDus0zNUDViFSQV` | **Não adicionado.** Sem isso renovações não alertam. A compra inicial alerta mesmo assim. |
| Deploy da API | **Pendente** (dono). O cron diário `0 12 * * *` só passa a valer depois dele; formato de `crons` a confirmar no primeiro deploy. |
| Compra real de teste e e-mail no Gmail/iPhone/GS Fit | **Pendente.** |

Secrets (dono; os valores não vão para chat nem arquivo). No projeto `knust-api`, uma linha por variável, com o valor lido do prompt:

```
cd apps/api
npx vercel env add RESEND_API_KEY production --sensitive      # começa com re_
npx vercel env add SALES_ALERT_EMAIL production --sensitive   # e-mail do destinatário
npx vercel env add SALES_ALERT_FROM production --sensitive    # ex.: Knust <alertas@<dominio-verificado>>
npx vercel env add CRON_SECRET production --sensitive         # 16+ caracteres aleatórios
```

`SALES_ALERT_MODE` é opcional (padrão `live`). Valor fora de `live|test|all` derruba o boot da API.

Resend em teste: sem domínio verificado só vale `SALES_ALERT_FROM=onboarding@resend.dev`, e o Resend só entrega no e-mail da própria conta Resend. Se o Gmail do dono for outro, o alerta não chega (403 vira `dead`); verifique um domínio antes. Checagem negativa sem custo: `GET /internal/sales-alerts/retry` devolve 503 enquanto faltarem `CRON_SECRET` ou as variáveis do Resend.

`invoice.paid` no endpoint live (dono, não executado). O comando substitui a lista inteira, então liste os 9 eventos de `WEBHOOK_EVENTS`:

```
stripe webhook_endpoints update we_1UkUYIJksvDus0zNUDViFSQV --live \
  -d "enabled_events[]=checkout.session.completed" -d "enabled_events[]=checkout.session.async_payment_succeeded" \
  -d "enabled_events[]=checkout.session.async_payment_failed" -d "enabled_events[]=customer.subscription.created" \
  -d "enabled_events[]=customer.subscription.updated" -d "enabled_events[]=customer.subscription.deleted" \
  -d "enabled_events[]=charge.refunded" -d "enabled_events[]=charge.dispute.created" -d "enabled_events[]=invoice.paid"
```
