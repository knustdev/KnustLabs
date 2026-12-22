#!/usr/bin/env bash
# Two-session races. Local throwaway database only; leaves no rows behind.
# Usage: PSQL=/path/to/psql PGHOST=127.0.0.1 PGPORT=55432 supabase/tests/leads_concurrency.sh <db>
set -euo pipefail
export PGHOST="${PGHOST:-127.0.0.1}" PGPORT="${PGPORT:-55432}" PGUSER=postgres PGDATABASE="$1"
case "$PGHOST" in 127.0.0.1 | localhost) ;; *) echo "refusing non-local host" >&2; exit 1 ;; esac
PSQL="${PSQL:-psql}"
tmp="$(mktemp -d)"
q() { "$PSQL" -X -qAt -v ON_ERROR_STOP=1 -c "$1" | tr -d '\r'; }
# Wait until a session named $1 matches the pg_stat_activity condition $2.
wait_for() {
  for _ in $(seq 1 100); do
    [ "$(q "select count(*) from pg_stat_activity where application_name = '$1' and $2")" = 1 ] && return 0
    sleep 0.1
  done
  echo "FAIL: session $1 never reached: $2" >&2
  return 1
}
# race <first sql> <second sql>: the first holds its transaction open until the second has run.
# $3 = "blocks" requires the second to wait on a lock, "skips" requires it to finish while the first is open.
race() {
  PGAPPNAME=first "$PSQL" -X -qAt -v ON_ERROR_STOP=1 -c "begin; $1; select pg_sleep(4); commit" >"$tmp/a" 2>&1 &
  local a=$!
  wait_for first "wait_event = 'PgSleep'"
  PGAPPNAME=second "$PSQL" -X -qAt -v ON_ERROR_STOP=1 -c "$2" >"$tmp/b" 2>&1 &
  local b=$!
  if [ "$3" = blocks ]; then
    wait_for second "wait_event_type = 'Lock'"
  else
    wait "$b" || true
    wait_for first "wait_event = 'PgSleep'"
  fi
  wait "$a"
  wait "$b" 2>/dev/null && second_rc=0 || second_rc=$?
}
seed() {
  q "delete from public.leads where public_id = 'KL-20260101-RACE';
     insert into public.leads (public_id, name, email, service, problem, consent, consent_at, consent_version, created_at, last_interaction_at)
     values ('KL-20260101-RACE', 'Pessoa Ficticia', 'ficticia@example.com', 'outro', 'Problema ficticio de teste.', true,
             now(), 'teste', now() - interval '13 months', now() - interval '13 months')"
}
check() {
  if [ "$2" != "$3" ]; then
    echo "FAIL: $1 (expected '$3', got '$2')" >&2
    cat "$tmp/a" "$tmp/b" >&2
    exit 1
  fi
  echo "ok: $1"
}
record="select public.record_lead_interaction('KL-20260101-RACE', 'call', 'dono')"
count="select count(*) from public.leads where public_id = 'KL-20260101-RACE'"

seed
race "$record" "select public.purge_expired_leads()" blocks
check "record then purge: purge waits and deletes nothing" "$(tr -d '\r' <"$tmp/b")" 0
check "record then purge: lead survives" "$(q "$count")" 1

seed
race "select public.purge_expired_leads()" "$record" blocks
check "purge then record: record fails" "$second_rc" 1
check "purge then record: not found" "$(grep -c 'not found' "$tmp/b")" 1
check "purge then record: lead gone" "$(q "$count")" 0

claim="select count(*) from public.claim_lead_notification('KL-20260101-RACE', 60)"
seed
race "$claim" "$claim" blocks
check "claim x claim: second gets nothing" "$(tr -d '\r' <"$tmp/b")" 0
check "claim x claim: one attempt" "$(q "select notify_attempts from public.leads where public_id = 'KL-20260101-RACE'")" 1

seed
race "$claim" "select count(*) from public.claim_due_lead_notifications(10, 60) where public_id = 'KL-20260101-RACE'" skips
check "claim x claim_due: skip locked returns nothing" "$(tr -d '\r' <"$tmp/b")" 0

q "delete from public.leads where public_id = 'KL-20260101-RACE'"
rm -rf "$tmp"
echo "leads_concurrency: OK"
