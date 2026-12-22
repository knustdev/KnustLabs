# Leads (POST /leads)

Objetivo: receber o contato do formulário público, gravar no Postgres e avisar o dono por e-mail, sem nunca perder o lead por falha de e-mail. Fonte da verdade do contrato: `packages/validation/src/leads.ts`.

## 1. Arquitetura

- **Rota pública** `POST /leads` na API Fastify (`apps/api/src/leads.ts`). O front chama `/leads` na própria origem e `apps/web/vercel.json` reescreve para a API (a CSP não muda).
- **Outbox no Postgres.** O lead entra em `public.leads` (RPC `insert_lead`) antes de qualquer e-mail. O envio usa o mesmo mecanismo dos alertas de venda: claim atômico com lease, backoff e `dead` (ver `docs/SALES_ALERTS.md`).
- **Sem dados do visitante fora do banco e do corpo do e-mail.** Logs levam só `publicId` e códigos.

| Arquivo | Papel |
| --- | --- |
| `supabase/migrations/20261222120000_leads.sql` | Tabela, índices, RLS e funções |
| `packages/validation/src/leads.ts` | Schema compartilhado (só `zod`) |
| `apps/api/src/billing/leads-store.ts` | Store (memória para teste, Supabase em produção) |
| `apps/api/src/leads.ts` | Rota, notifier, e-mail e cron (retenção e retry) |

## 2. Contrato

Só `application/json`, corpo até 16 KB (`413`), outro tipo `415`.

Request: `name`, `email`, `service`, `problem`, `consent: true` obrigatórios. Opcionais: `company`, `segment`, `systems`, `deadline`, `budget`, `extra`, `details`, `source`, `idempotencyKey` (uuid) e `website` (honeypot, deve ficar vazio). Chave desconhecida é rejeitada.

- Textos: trim, espaços colapsados e caracteres de controle removidos (só `\n` sobrevive em `problem` e `extra`). HTML é preservado como texto e nunca renderizado como HTML.
- `service`: `automatizacao-de-processos`, `agentes-de-ia`, `desenvolvimento-de-software`, `desenvolvimento-web`, `integracoes-e-apis`, `outro`.
- `details`: objeto estrito por serviço (2 a 3 campos, enum ou texto até 300). Detalhe de outro serviço é rejeitado.
- `source`: `servico`, `origem`, `path`, cada um até 64 chars, `^[a-z0-9-]*$`. `source.path` deve ser um slug `[a-z0-9-]` (sem `/`).
- Limites contam code points (um emoji vale 1), como o `char_length` do Postgres.
- `idempotencyKey`: o front gera uma chave nova (uuid) quando o conteúdo do formulário mudar. Reenviar o mesmo conteúdo reaproveita a chave e devolve o mesmo `id`.
- Import no front: `@knust/validation/leads` (subpath que carrega só `zod`, sem `env.ts`).
- `consent_version`: coluna `not null` preenchida pelo servidor com `LEAD_CONSENT_VERSION` (`packages/validation/src/leads.ts`, hoje `2026-12-22`). Mude a constante quando o texto de consentimento mudar. O cliente não envia o campo (chave extra é rejeitada). `consent_at` é o relógio do servidor.

| Resposta | Quando |
| --- | --- |
| `201 { id, status: 'received' }` | Lead gravado. `id` é o `KL-AAAAMMDD-XXXX` |
| `201` com o mesmo `id` e o mesmo corpo | Duplicata (indistinguível de um lead novo): mesma `idempotencyKey`, ou mesmo e-mail, serviço e problema na janela de 10 min (hash `h:`) |
| `201` com `id` falso | Honeypot preenchido: nada é gravado nem enviado. Espera constante (400 ms) para não ser distinguível por tempo |
| `400 { error: { code: 'request_error', message, fields } }` | Validação. `fields` lista só nomes de campo. Violação de CHECK no banco (23514) também vira 400, nunca 500 |
| `413`, `415`, `429` | Corpo grande, tipo errado, limite de 5 por 10 min por IP (além do global de 120/min) |
| `503 leads_unavailable` | Sem Supabase configurado |
| `500 internal_error` | Falha ao gravar. Mensagem genérica |

Falha de e-mail nunca muda a resposta.

## 3. Fluxo e e-mail

1. Valida, gera o `public_id` (data UTC + 4 chars Crockford via `crypto.randomInt`, até 3 tentativas em colisão) e chama `insert_lead`.
2. Se o notifier está ligado, envia o alerta aguardando até 4 s (a Vercel congela a função após a resposta) e faz um `sweep(2)` oportunista.
3. Backoff: 1 min, 5 min, 30 min, 2 h, 12 h. `dead` após 5 tentativas ou erro permanente do Resend.
4. Cron diário `GET /internal/leads/retry` (12:30 UTC) com `Authorization: Bearer <CRON_SECRET>`: apaga os leads vencidos (seção 5) e reenvia alertas. `503` sem segredo ou sem store (antes de checar o token), `401` token errado, `{ processed, purged }` no sucesso. Com o notifier desligado a exclusão roda do mesmo jeito. Falha em uma etapa não impede a outra; a resposta é `500 leads_cron_failed`.

E-mail em texto simples. Assunto `Novo lead Knust Labs | <service> | KL-...`, sem nome nem e-mail do visitante. Corpo: id, serviço, nome, e-mail, empresa, problema truncado em 500. Nenhum campo do visitante entra em `to`, `from`, assunto ou cabeçalhos. `Idempotency-Key` do Resend: `lead-alert/<public_id>`.

## 4. Configuração

- `LEAD_ALERT_EMAIL` e `LEAD_ALERT_FROM`, além de `RESEND_API_KEY`. Sem os três o alerta fica desligado e o lead continua sendo gravado.
- Sem fallback para `SALES_ALERT_*`. Reusa `CRON_SECRET`.
- **Rate limit (5 por 10 min).** A chave é o IP do cliente: `x-vercel-forwarded-for` (definido pela Vercel, não forjável), depois `x-real-ip`, depois `req.ip`. Valores vazios ou que não são IP são ignorados. Fora da Vercel esses cabeçalhos podem ser forjados, e `req.ip` só é confiável com `TRUST_PROXY=true`. Como o rewrite do web passa pela API, confira qual IP a API enxerga.
- **WAF/Firewall.** Recomendado criar uma regra de rate limit da Vercel para `/leads` nos projetos web e API, como segunda camada.
- **Smoke de 429 obrigatório** antes de ligar o formulário: 6 POSTs válidos seguidos do mesmo cliente pelo domínio público devem terminar em 429, e um IP diferente não pode compartilhar o balde.
- A migração só pode ser aplicada com ok do dono. Os endpoints do banco não são acessíveis a `anon` nem `authenticated`.

## 5. Retenção

O lead é apagado 12 meses após a última interação (`last_interaction_at`), pelo cron diário (`purge_expired_leads()`, só `service_role`).

- Começa na criação do lead.
- Mudança de `status` para qualquer valor diferente de `spam` e `archived` renova o prazo (trigger `leads_touch_interaction`). Atualizações do envio de e-mail não renovam.
- Uma data informada à mão no mesmo `update` prevalece sobre o trigger.
- **Contato sem mudança de status não renova nada.** Ajuste à mão: `update public.leads set last_interaction_at = now() where public_id = 'KL-...';`
- A exclusão cobre só a tabela `public.leads`. Não cobre o e-mail de alerta na caixa do dono, os registros do Resend nem os backups do banco.

## 6. Pendências do dono

- TODO(owner): e-mail de confirmação ao visitante. Não implementado: o gancho está comentado em `apps/api/src/leads.ts`. Exige texto aprovado pelo dono, remetente verificado e cuidado para não virar vetor de spam (só `to` vindo do formulário).
- Tabela guarda dados pessoais: confirmar base legal e aviso na política de privacidade antes de ligar o formulário em produção.
