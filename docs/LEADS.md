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
| `503 leads_unavailable` | `LEADS_INTAKE_ENABLED` diferente de `true` (padrão), ou sem Supabase configurado |
| `500 internal_error` | Falha ao gravar. Mensagem genérica |

Falha de e-mail nunca muda a resposta.

## 3. Fluxo e e-mail

1. Valida, gera o `public_id` (data UTC + 4 chars Crockford via `crypto.randomInt`, até 3 tentativas em colisão) e chama `insert_lead`.
2. Se o notifier está ligado, envia o alerta aguardando até 4 s (a Vercel congela a função após a resposta) e faz um `sweep(2)` oportunista.
3. Backoff: 1 min, 5 min, 30 min, 2 h, 12 h. `dead` após 5 tentativas ou erro permanente do Resend.
4. Cron diário `GET /internal/leads/retry` (12:30 UTC) com `Authorization: Bearer <CRON_SECRET>`: apaga os leads vencidos (seção 5) e reenvia alertas. `503` sem segredo ou sem store (antes de checar o token), `401` token errado, `{ processed, purged }` no sucesso. Com o notifier desligado a exclusão roda do mesmo jeito. Falha em uma etapa não impede a outra; a resposta é `500 leads_cron_failed`.

E-mail em texto simples. Assunto `Novo lead Knust Labs | <service> | KL-...`, sem nome nem e-mail do visitante. Corpo: id, serviço, nome, e-mail, empresa, problema truncado em 500. Nenhum campo do visitante entra em `to`, `from`, assunto ou cabeçalhos. `Idempotency-Key` do Resend: `lead-alert/<public_id>`.

## 4. Configuração

- `LEADS_INTAKE_ENABLED`: padrão desligado. Só `true` liga o `POST /leads`; vazio ou `false` respondem `503`; qualquer outro valor derruba a inicialização. O cron de retenção roda com a flag desligada. Com `true`, `CRON_SECRET` é obrigatório: sem ele a API não inicializa, porque sem o cron nada seria apagado.
- `LEAD_ALERT_EMAIL` e `LEAD_ALERT_FROM`, além de `RESEND_API_KEY`. Sem os três o alerta fica desligado e o lead continua sendo gravado.
- Sem fallback para `SALES_ALERT_*`. Reusa `CRON_SECRET`.
- **Rate limit (5 por 10 min).** A chave é o IP do cliente: `x-vercel-forwarded-for` (definido pela Vercel, não forjável), depois `x-real-ip`, depois `req.ip`. Valores vazios ou que não são IP são ignorados. Fora da Vercel esses cabeçalhos podem ser forjados, e `req.ip` só é confiável com `TRUST_PROXY=true`. Como o rewrite do web passa pela API, confira qual IP a API enxerga.
- **WAF/Firewall.** Recomendado criar uma regra de rate limit da Vercel para `/leads` nos projetos web e API, como segunda camada.
- **Smoke de 429 obrigatório** (com `LEADS_INTAKE_ENABLED=true`) antes de ligar o formulário: 6 POSTs válidos seguidos do mesmo cliente pelo domínio público devem terminar em 429, e um IP diferente não pode compartilhar o balde.
- A migração só pode ser aplicada com ok do dono. Antes de aplicar, confirme com `supabase migration list` que ela ainda não está em produção. Ensaio: `docs/LEADS-REHEARSAL.md`. `anon` e `authenticated` não acessam nada; `service_role` só executa as funções da API e lê ou atualiza as colunas de notificação.

## 5. Retenção

O lead é apagado 12 meses após a última interação (`last_interaction_at`), pelo cron diário (`purge_expired_leads()`, executável só por `service_role`). O histórico em `lead_interactions` sai junto (cascade).

### Regras temporais

- Começa na criação do lead.
- Elegível quando `last_interaction_at <= (now() at time zone 'UTC' - interval '12 months') at time zone 'UTC'`. O instante exato já é elegível.
- Meses de calendário contados em UTC, independentemente do fuso da sessão.
- 29/02: o Postgres recua para 28/02. Interação em 28/02/2027 vence em 28/02/2028; interação em 29/02/2028 só vence em 01/03/2029.
- O cron roda uma vez por dia (12:30 UTC): a exclusão pode atrasar até cerca de 1 dia, mais se o cron falhar (a resposta `500 leads_cron_failed` indica).

### O que renova

Só um registro em `lead_interactions` move a data (sempre com `greatest`, nunca para trás).

- Mudança de `status` para valor diferente de `spam` e `archived` grava `status_change` sozinha.
- Contato sem mudança de status: registre no SQL Editor do Supabase (papel `postgres`):

```sql
select public.record_lead_interaction('KL-AAAAMMDD-XXXX', 'meeting', 'dono');
-- data passada: quarto argumento
select public.record_lead_interaction('KL-AAAAMMDD-XXXX', 'email', 'dono', '2026-12-20 14:00-03');
```

- `kind`: `email`, `call`, `meeting`, `message`, `proposal`. `actor`: apelido curto (`[a-z0-9._-]`, até 40), sem nome completo nem anotação. Não há campo de texto livre.
- Recusa lead inexistente, `spam`/`archived`, data futura ou anterior à criação.
- Não há grant para `anon`, `authenticated` nem `service_role`, e não há endpoint.
- `update` direto de `last_interaction_at` é rejeitado. Atualizações do envio de e-mail não renovam.
- Limite do mecanismo: o dono do banco (`postgres`) pode desativar triggers. As travas evitam engano e acesso pela API, não um administrador.

### Alcance

A exclusão cobre `public.leads` e `public.lead_interactions`. Não cobre o e-mail de alerta na caixa do dono, os registros do Resend nem os backups do banco.

**Pendência (guarda por obrigação legal):** não existe mecanismo para segurar um lead além do prazo. Se houver obrigação legal, precisa ser um mecanismo auditável (motivo, responsável e data final) definido pelo dono; não usar interação falsa para isso.

## 6. Pendências do dono

- TODO(owner): e-mail de confirmação ao visitante. Não implementado: o gancho está comentado em `apps/api/src/leads.ts`. Exige texto aprovado pelo dono, remetente verificado e cuidado para não virar vetor de spam (só `to` vindo do formulário).
- Tabela guarda dados pessoais: confirmar base legal e aviso na política de privacidade antes de ligar o formulário em produção.
