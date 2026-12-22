#!/usr/bin/env bash
# Migration rehearsal on a throwaway local cluster. No Docker, no admin, no remote connection.
# Usage (repo root): PGBIN=<dir with initdb, pg_ctl, psql> WORK=<empty dir> bash supabase/tests/rehearse.sh
set -euo pipefail
: "${PGBIN:?}" "${WORK:?}"
export PGHOST=127.0.0.1 PGPORT="${PGPORT:-55432}" PGCLIENTENCODING=UTF8
MIG=supabase/migrations/20261222120000_leads.sql
ROLLBACK=supabase/rollback/20261222120000_leads_rollback.sql
win() { if command -v cygpath >/dev/null; then cygpath -m "$1"; else echo "$1"; fi; }
psql_() { "$PGBIN/psql" -X -q -v ON_ERROR_STOP=1 "$@"; }
schema() { "$PGBIN/pg_dump" -U supabase_admin -s "$1" | grep -v -E '^\\(un)?restrict ' | tr -d '\r'; }
step() { echo "== $*"; }

mkdir -p "$WORK"
[ -e "$WORK/data" ] && { echo "WORK must not contain a cluster" >&2; exit 1; }
"$PGBIN/initdb" -D "$(win "$WORK/data")" -U supabase_admin -E UTF8 --locale=C -A trust >"$WORK/initdb.log"
"$PGBIN/pg_ctl" -D "$(win "$WORK/data")" -l "$(win "$WORK/server.log")" -o "-p $PGPORT -c listen_addresses=127.0.0.1" -w start >/dev/null 2>&1
trap '"$PGBIN/pg_ctl" -D "$(win "$WORK/data")" -m fast -w stop >/dev/null 2>&1; echo "cluster stopped"' EXIT
psql_ -U supabase_admin -d postgres -At -c 'select version()'

tests() {
  psql_ -U postgres -d "$1" -f supabase/tests/leads_retention.sql 2>&1 | grep -E 'OK|FAIL|ERROR'
  PSQL="$PGBIN/psql" bash supabase/tests/leads_concurrency.sh "$1"
}

seed_other() {
  psql_ -U postgres -d "$1" >/dev/null <<'SQL'
insert into public.setup_copies (id, email) values ('copia-ficticia', 'ficticia@example.com');
select public.enqueue_sales_alert('cs:cs_ficticio', 'cs_ficticio', null, null, 'checkout.session.completed', false, 100, 'brl', 'Produto ficticio');
SQL
}

for scenario in empty_defaults empty_nodefaults full_defaults full_nodefaults; do
  step "scenario $scenario"
  case "$scenario" in *_nodefaults) privs=0 ;; *) privs=1 ;; esac
  "$PGBIN/createdb" -U supabase_admin "$scenario"
  psql_ -U supabase_admin -d "$scenario" -v default_privs=$privs -f supabase/tests/bootstrap.sql
  if [[ $scenario == full_* ]]; then
    for f in supabase/migrations/*.sql; do
      [ "$f" = "$MIG" ] || psql_ -1 -U postgres -d "$scenario" -f "$f"
    done
    seed_other "$scenario"
  fi
  schema "$scenario" >"$WORK/$scenario.before.sql"
  psql_ -1 -U postgres -d "$scenario" -f "$MIG"
  echo "applied"
  schema "$scenario" >"$WORK/$scenario.after.sql"

  if psql_ -1 -U postgres -d "$scenario" -f "$MIG" >"$WORK/$scenario.again.log" 2>&1; then
    echo "FAIL: second run succeeded" >&2
    exit 1
  fi
  grep -m1 -E 'ERROR' "$WORK/$scenario.again.log"
  schema "$scenario" | cmp - "$WORK/$scenario.after.sql"
  echo "second run failed, schema unchanged"
  tests "$scenario"

  psql_ -1 -U postgres -d "$scenario" -f "$ROLLBACK"
  schema "$scenario" | cmp - "$WORK/$scenario.before.sql"
  echo "rollback: schema identical to before the migration"
  psql_ -1 -U postgres -d "$scenario" -f "$MIG"
  schema "$scenario" | cmp - "$WORK/$scenario.after.sql"
  echo "reapplied: schema identical to first apply"
  tests "$scenario"
done

step "backup and restore (full_defaults with fictitious data)"
psql_ -U postgres -d full_defaults >/dev/null <<'SQL'
select out_inserted from public.insert_lead('KL-20260101-BKPX', null, 'Pessoa Ficticia', 'ficticia@example.com', null, null,
  'outro', 'Problema ficticio para o ensaio.', null, null, null, null, null, null, 'teste');
select public.record_lead_interaction('KL-20260101-BKPX', 'call', 'dono');
update public.leads set status = 'contacted' where public_id = 'KL-20260101-BKPX';
SQL
counts="select (select count(*) from public.leads), (select count(*) from public.lead_interactions),
               (select count(*) from public.setup_copies), (select count(*) from public.sales_alerts)"
"$PGBIN/pg_dump" -U supabase_admin -Fc -f "$(win "$WORK/full.dump")" full_defaults
echo "pg_restore -l entries for leads:"
"$PGBIN/pg_restore" -l "$(win "$WORK/full.dump")" | tr -d '\r' | grep -E 'TABLE( DATA)? public lead' | sed 's/^[0-9]*; [0-9]* [0-9]* //'
"$PGBIN/createdb" -U supabase_admin restored
"$PGBIN/pg_restore" -U supabase_admin --exit-on-error -d restored "$(win "$WORK/full.dump")"
a="$(psql_ -U postgres -d full_defaults -At -c "$counts" | tr -d '\r')"
b="$(psql_ -U postgres -d restored -At -c "$counts" | tr -d '\r')"
echo "rows source=$a restored=$b"
[ "$a" = "$b" ]
schema full_defaults >"$WORK/source.sql"
schema restored | cmp - "$WORK/source.sql"
echo "restored: schema and row counts identical"
changes="select count(*) from public.lead_interactions where kind = 'status_change'"
[ "$(psql_ -U postgres -d restored -At -c "$changes" | tr -d '\r')" = 1 ]
echo "restored: status_change row present"

step "data-only restore into an already migrated database (as postgres)"
"$PGBIN/createdb" -U supabase_admin restored_data
psql_ -U supabase_admin -d restored_data -v default_privs=1 -f supabase/tests/bootstrap.sql 2>/dev/null
psql_ -1 -U postgres -d restored_data -f "$MIG"
data() { "$PGBIN/pg_restore" -U postgres --data-only --exit-on-error -n public -t "$1" -d restored_data "$(win "$WORK/full.dump")"; }
data leads
if data lead_interactions >"$WORK/data_only.log" 2>&1; then
  echo "FAIL: data-only restore passed with triggers on" >&2
  exit 1
fi
grep -m1 -o 'status_change is only recorded by changing leads.status' "$WORK/data_only.log"
psql_ -U postgres -d restored_data -c 'alter table public.lead_interactions disable trigger user'
data lead_interactions
psql_ -U postgres -d restored_data -c 'alter table public.lead_interactions enable trigger user'
rows="select (select count(*) from public.leads), (select count(*) from public.lead_interactions)"
a="$(psql_ -U postgres -d full_defaults -At -c "$rows" | tr -d '\r')"
b="$(psql_ -U postgres -d restored_data -At -c "$rows" | tr -d '\r')"
echo "data-only rows source=$a restored=$b"
[ "$a" = "$b" ]
tests restored
echo "REHEARSAL OK"
