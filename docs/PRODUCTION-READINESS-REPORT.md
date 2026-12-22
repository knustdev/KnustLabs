# Prontidão para produção — leads e retenção

Atualizado em 2026-12-22. Redesign bloqueado até os critérios finais serem atendidos.

## Estado inicial
- PR #10 (`feat/leads-api`) em `ff1c414` e PR #11 (`feat/labs-home`) em `b417a93`, ambos abertos. `main` em `1897b37`.
- A retenção só renovava com mudança de status; uma negociação ativa podia ser apagada.

## Etapas

| Etapa | Situação | Evidência |
|---|---|---|
| Correção da retenção | CONCLUÍDA | `58aab2c`, `96240f8` |
| Testes de retenção (10 casos) | CONCLUÍDA | `supabase/tests/leads_retention.sql`, `REHEARSAL OK` |
| Ensaio em PostgreSQL real (17.12) | CONCLUÍDA | `docs/LEADS-REHEARSAL.md` |
| Auditoria de segurança e migration | CONCLUÍDA | security-reviewer: APPROVE em `58aab2c`, sem crítica/alta. Correções de `96240f8` vieram depois e foram cobertas por testes e ensaio, sem nova revisão |
| Backup de produção | CONCLUÍDA | 2026-12-22 13:58 -03, 294250 bytes, SHA-256 `0307B721…98FFD2`, restaurado em PostgreSQL 17.12 local com contagens iguais |
| Merge do PR #10 | PENDENTE | aguarda ok do dono |
| Migration em produção | PENDENTE | |
| Publicação da API | PENDENTE | |
| Cron em produção | PENDENTE | |
| PR #11 | PENDENTE | aberto; não mergear antes das etapas acima |
| Privacidade | PENDENTE | ver abaixo |

## Retenção
- `lead_interactions` audita cada interação. `record_lead_interaction` só roda no SQL Editor (sem grant para `anon`, `authenticated` ou `service_role`).
- Mudança de status válida renova; atualização de notificação não renova.
- Elegível quando 12 meses (em UTC) se completam desde a última interação; o instante exato já conta. Detalhes em `docs/LEADS.md`.
- `LEADS_INTAKE_ENABLED` vem desligada; ligada, exige `CRON_SECRET`.

## Testes (em `96240f8`)
- typecheck, lint, build: ok. `npm test`: 880 ok, 7 pulados.
- Ensaio: casos 1-10 ok nos cenários; concorrência 72 ok; reexecução falha sem alterar schema; rollback e reaplicação idênticos; restauração completa conferida.
- Limite: os stubs de auth/storage não provam o comportamento do PostgREST.

## Procedimento antes da produção
1. `supabase migration list` e `db push --dry-run`. `docs/GO_LIVE.md` indica que `sales_alerts` talvez não esteja aplicada: o push levaria as duas.
2. Backup: `pg_dump -Fc` pelo session pooler, senha digitada pelo dono, arquivo fora do repositório e cifrado. Validar tamanho, `pg_restore -l`, restauração em cluster descartável e contagem por tabela.
3. Merge do #10, migration (com `LEADS_INTAKE_ENABLED` desligada), conferir ACLs, variáveis, deploy manual prebuilt da API.
4. Cron: chamar autenticado, esperar 200 e conferir o efeito com um lead sintético antigo (`purged: 1`, depois `0`).
5. Smoke: insert e marcação de envio via API, 429 com dois IPs.
6. Rollback: `supabase/rollback/20261222120000_leads_rollback.sql` (desligar a captação primeiro).

## Privacidade
- Publicados no texto: nome do responsável e e-mail de privacidade.
- Não publicados: CPF/CNPJ e endereço (repositório público). Decisão e revisão jurídica pendentes.
- O formulário não deve ser ativado antes da aprovação da política.

## Bloqueios
- Nenhuma negação de permissão nesta etapa. Acesso ao GitHub do usuário atual: ADMIN.
- Produção depende de login Supabase e Vercel e da senha do banco.

## Riscos
- `service_role` ainda pode reenfileirar notificação e ler o lead pelo claim.
- Sem mecanismo de guarda por obrigação legal; leads `won` também expiram.
- Valor inválido em `LEADS_INTAKE_ENABLED` impede a API de iniciar, inclusive o webhook do Stripe.
- IP visto pela API através do rewrite ainda não foi provado.

## Critérios para retomar o redesign
Não atendidos: merge, migration, API, cron, PR #11 e privacidade.

## Backup e restauração
- Arquivo fora do repositório, na máquina do dono, sem criptografia (dados pessoais).
- Escopo: schemas `public`, `auth`, `storage`, `supabase_migrations`. Arquivos do Storage não entram.
- 36 erros no restore local, todos `role does not exist` (papéis do Supabase). Contagens de `public` e `auth.users` iguais.
- Restaurar: `pg_restore --no-owner -d <conexao> <arquivo>` num banco novo, conferir contagens e só então apontar a aplicação. A restauração sobre o projeto Supabase não foi ensaiada.
- `supabase migration list` (2026-12-22): 4 migrations em produção, incluindo `sales_alerts`; só a de leads está pendente.
