# Ensaio da migration de leads (20261222120000_leads.sql)

Executado em 2026-12-22, só em cluster PostgreSQL local descartável. Nenhum banco remoto, projeto Supabase ou Vercel foi acessado.

## Ambiente

- Windows 11, sem Docker, sem instalação, sem admin.
- Binários oficiais da EDB: `https://get.enterprisedb.com/postgresql/postgresql-17.12-1-windows-x64-binaries.zip` (SHA-256 local `a2cd8a774389347b70be7748ac4a37ef43cb6ee539c5fc3e85ae264b15e4a04c`; a EDB não foi consultada para conferir o hash).
- Servidor `PostgreSQL 17.12 on x86_64-windows`. O projeto usa a linha 17 (`supabase/.temp/postgres-version`).
- `initdb` com superusuário `supabase_admin`, `trust`, escutando só em `127.0.0.1:55432`. Parado ao final.
- `supabase/tests/bootstrap.sql`: role `postgres` sem superusuário (`createdb`, `createrole`, `bypassrls`), `anon`, `authenticated`, `service_role` (`bypassrls`), stub de `storage.buckets`, default privileges opcionais. Nenhuma migration usa `auth.*`.

## Comando

Na raiz do repositório, com Git Bash:

```bash
PGBIN=/caminho/pgsql/bin WORK=/caminho/pasta-vazia bash supabase/tests/rehearse.sh
```

Para rodar só os testes em um banco local já migrado:

```bash
psql -h 127.0.0.1 -p 55432 -U postgres -d <db> -v ON_ERROR_STOP=1 -f supabase/tests/leads_retention.sql
PSQL=psql PGPORT=55432 bash supabase/tests/leads_concurrency.sh <db>
```

## Cenários

| Cenário | Base | Default privileges do Supabase |
| --- | --- | --- |
| `empty_defaults` | só a migration de leads | sim |
| `empty_nodefaults` | só a migration de leads | não |
| `full_defaults` | todas as migrations + dados fictícios | sim |
| `full_nodefaults` | todas as migrations + dados fictícios | não |

Em cada um: aplicação em transação única como `postgres`; segunda execução falha (`ERROR:  relation "leads" already exists`) e o `pg_dump -s` fica igual; testes; rollback (`supabase/rollback/20261222120000_leads_rollback.sql`) volta ao `pg_dump -s` anterior; reaplicação gera o mesmo `pg_dump -s` da primeira; testes de novo. As linhas `\restrict` do `pg_dump` (token aleatório) são removidas antes de comparar.

## Resultado real (última execução)

- `REHEARSAL OK`, `cluster stopped`, porta 55432 sem listener depois.
- `leads_retention: OK (cases 1-10)`: 9 vezes (4 cenários x 2 + banco restaurado).
- `leads_concurrency`: 72 linhas `ok:` (9 execuções x 8), 0 `FAIL`.
- `schema unchanged` 4 vezes; `schema identical` no rollback e na reaplicação, 8 vezes.
- Backup: `pg_dump -Fc`; `pg_restore -l` lista `TABLE` e `TABLE DATA` de `leads` e `lead_interactions`; restauração em banco novo com linhas `source=1|2|1|1 restored=1|2|1|1` (leads, interações, setup_copies, sales_alerts), schema idêntico e a linha `status_change` presente.
- Restauração só de dados em banco já migrado (como `postgres`): com triggers ativos falha em `status_change is only recorded by changing leads.status`; com os triggers de `lead_interactions` desativados, `source=1|2 restored=1|2`.

Casos do SQL: (1) 12 meses sem interação é apagado; (2) recente fica; (3) interação sem mudança de status renova; (4) mudança de status válida renova e grava `status_change`; (5) update técnico, `spam` e `archived` não renovam; (6) claim e marcação de envio como `service_role` não renovam; (7) `42501` para `anon`, `authenticated` e `service_role`; (8) sem interação válida não há renovação; (9) instante exato elegível e 1 µs depois não, em `UTC` e `America/Sao_Paulo`; (10) segundo purge retorna 0; cascade remove o histórico. Como `service_role`: `insert_lead`, os dois claims, `mark_exhausted_lead_notifications` e `update ... returning id` funcionam; `anon` e `authenticated` recebem `42501`.

Concorrência em duas sessões: registro antes do purge (purge espera e apaga 0), purge antes do registro (registro falha com `lead not found`), claim x claim (segundo recebe 0, uma tentativa) e claim x claim_due (`skip locked` não pega o lead travado).

## Restauração em produção

Rollback: primeiro `LEADS_INTAKE_ENABLED=false` e redeploy da API (conferir `503`), depois dump, depois drop.

1. Antes de aplicar ou reverter: `pg_dump -Fc -f backup.dump <conexão>` (guardar fora do repositório; contém dados pessoais).
2. Conferir: `pg_restore -l backup.dump`.
3. Restaurar primeiro em um banco vazio e conferir as contagens. Nunca restaurar por cima da produção sem ok do dono.

**Restaure com o schema** (o dump completo cria os triggers depois dos dados). Restaurar só os dados em um banco já migrado falha na linha `status_change` (`status_change is only recorded by changing leads.status`). Se for preciso:

```bash
pg_restore --data-only -n public -t leads -d <db> backup.dump   # leads primeiro (FK)
psql -d <db> -c 'alter table public.lead_interactions disable trigger user'
pg_restore --data-only -n public -t lead_interactions -d <db> backup.dump
psql -d <db> -c 'alter table public.lead_interactions enable trigger user'
```

Reative os triggers mesmo se a restauração falhar, e mantenha a captação desligada enquanto estiverem desativados.

No Supabase, papéis e schemas gerenciados diferem do cluster local: o dump completo pode exigir `--schema=public`. Esse caminho não foi ensaiado.

## Limitações

- O stub não prova PostgREST, Auth nem Storage. O `update ... select=id` de `markSent`/`markFailed` com privilégio por coluna foi reproduzido em SQL, não via API. Smoke obrigatório depois de aplicar.
- Os default privileges são uma aproximação; confira os grants reais no projeto depois de aplicar.
- O ensaio aplica a migration com `psql -1`, não com `supabase db push`.
- Dados fictícios e volume mínimo: não mede tempo de lock nem desempenho.
