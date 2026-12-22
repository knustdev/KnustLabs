-- Retention tests for 20261222120000_leads.sql. Real PostgreSQL only, run as role postgres:
--   psql -U postgres -d <db> -v ON_ERROR_STOP=1 -f supabase/tests/leads_retention.sql
-- Everything is rolled back. Never run against a remote database.
\set ON_ERROR_STOP on
begin;
-- Counts below assume an empty table; the delete is undone by the final rollback.
delete from public.leads;

create function pg_temp.ok(p_cond boolean, p_msg text) returns void language plpgsql as $$
begin
  if p_cond is not true then raise exception 'FAIL: %', p_msg; end if;
end $$;

-- The statement must fail, with this SQLSTATE and (optionally) this text in the message.
create function pg_temp.fails(p_sql text, p_state text, p_like text default '%') returns void language plpgsql as $$
declare v_state text; v_msg text;
begin
  begin
    execute p_sql;
  exception when others then
    get stacked diagnostics v_state = returned_sqlstate, v_msg = message_text;
  end;
  if v_state is distinct from p_state or v_msg not like p_like then
    raise exception 'FAIL: expected % (%) from "%", got % (%)', p_state, p_like, p_sql, v_state, v_msg;
  end if;
end $$;

-- Lead created and last interacted with p_age ago.
create function pg_temp.mk(p_suffix text, p_age interval, p_status text default 'new') returns text language sql as $$
  insert into public.leads (public_id, name, email, service, problem, consent, consent_at, consent_version,
                            status, created_at, last_interaction_at)
  values ('KL-20260101-' || p_suffix, 'Pessoa Ficticia', 'ficticia@example.com', 'outro', 'Problema ficticio de teste.',
          true, now() - p_age, 'teste', p_status, now() - p_age, now() - p_age)
  returning public_id;
$$;

create function pg_temp.last(p_suffix text) returns timestamptz language sql as $$
  select last_interaction_at from public.leads where public_id = 'KL-20260101-' || p_suffix;
$$;

create function pg_temp.there(p_suffix text) returns boolean language sql as $$
  select exists (select from public.leads where public_id = 'KL-20260101-' || p_suffix);
$$;

-- Cases 1 to 6 and 10.
do $$
declare v_before timestamptz; n int;
begin
  perform pg_temp.mk('AAAA', interval '13 months');              -- 1 stale
  perform pg_temp.mk('BBBB', interval '11 months');              -- 2 recent
  perform pg_temp.mk('CCCC', interval '13 months', 'contacted'); -- 3 negotiating
  perform public.record_lead_interaction('KL-20260101-CCCC', 'meeting', 'dono', now() - interval '1 month');
  perform pg_temp.ok(pg_temp.last('CCCC') = now() - interval '1 month', '3 interaction without status change renews');
  perform pg_temp.ok((select status from public.leads where public_id = 'KL-20260101-CCCC') = 'contacted', '3 status unchanged');
  perform public.record_lead_interaction('KL-20260101-CCCC', 'call', 'dono', now() - interval '2 months');
  perform pg_temp.ok(pg_temp.last('CCCC') = now() - interval '1 month', '3 older interaction never moves the date back');

  perform pg_temp.mk('DDDD', interval '13 months');              -- 4 valid status change
  update public.leads set status = 'qualified' where public_id = 'KL-20260101-DDDD';
  perform pg_temp.ok(pg_temp.last('DDDD') = now(), '4 status change renews');
  perform pg_temp.ok(
    (select count(*) = 1 and bool_and(i.old_status = 'new' and i.new_status = 'qualified')
       from public.lead_interactions i join public.leads l on l.id = i.lead_id
      where l.public_id = 'KL-20260101-DDDD' and i.kind = 'status_change'), '4 status_change recorded');

  perform pg_temp.mk('EEEE', interval '13 months');              -- 5 technical updates
  v_before := pg_temp.last('EEEE');
  update public.leads set company = 'Outra', last_error = 'x' where public_id = 'KL-20260101-EEEE';
  update public.leads set status = 'spam' where public_id = 'KL-20260101-EEEE';
  update public.leads set status = 'archived' where public_id = 'KL-20260101-EEEE';
  perform pg_temp.ok(pg_temp.last('EEEE') = v_before, '5 technical, spam and archived updates do not renew');
  perform pg_temp.ok(not exists (select from public.lead_interactions i join public.leads l on l.id = i.lead_id
                                  where l.public_id = 'KL-20260101-EEEE'), '5 spam/archived record nothing');

  perform pg_temp.mk('FFFF', interval '13 months');              -- 6 notification
  v_before := pg_temp.last('FFFF');
  set local role service_role;
  perform public.claim_lead_notification('KL-20260101-FFFF', 60);
  update public.leads set notification_status = 'sent', provider_message_id = 're_1', notified_at = now(), lease_expires_at = null
   where public_id = 'KL-20260101-FFFF' and notification_status = 'sending' and notify_attempts = 1;
  get diagnostics n = row_count;
  perform id from public.leads where public_id = 'KL-20260101-FFFF';
  update public.leads set notification_status = 'failed', last_error = 'x', next_retry_at = now() where public_id = 'KL-20260101-FFFF';
  reset role;
  perform pg_temp.ok(n = 1, '6 service_role can mark the notification');
  perform pg_temp.ok(pg_temp.last('FFFF') = v_before, '6 notification updates do not renew');

  -- 1, 2 and 10: purge twice, the second finds nothing.
  set local role service_role;
  n := public.purge_expired_leads();
  reset role;
  perform pg_temp.ok(n = 3, '10 first purge deletes AAAA, EEEE, FFFF (got ' || n || ')');
  perform pg_temp.ok(not pg_temp.there('AAAA'), '1 stale lead purged');
  perform pg_temp.ok(pg_temp.there('BBBB'), '2 recent lead kept');
  perform pg_temp.ok(pg_temp.there('CCCC') and pg_temp.there('DDDD'), '3/4 renewed leads kept');
  perform pg_temp.ok(public.purge_expired_leads() = 0, '10 second purge deletes nothing');
  delete from public.leads where public_id = 'KL-20260101-CCCC';
  perform pg_temp.ok(not exists (select from public.lead_interactions i where not exists
                                  (select from public.leads l where l.id = i.lead_id))
                     and (select count(*) = 1 from public.lead_interactions), 'cascade removes interactions');
end $$;

-- Case 7: nobody behind the API keys can renew, read the history or (except service_role) purge.
select pg_temp.mk('GGGG', interval '1 month');
do $$
declare r text; s text;
begin
  foreach r in array array['anon', 'authenticated', 'service_role'] loop
    execute format('set local role %I', r);
    foreach s in array array[
      $q$select public.record_lead_interaction('KL-20260101-GGGG', 'call', 'x')$q$,
      $q$select * from public.lead_interactions$q$,
      $q$insert into public.lead_interactions (lead_id, kind, occurred_at, actor) values (gen_random_uuid(), 'call', now(), 'x')$q$,
      $q$delete from public.lead_interactions$q$,
      $q$update public.leads set last_interaction_at = now()$q$,
      $q$update public.leads set status = 'won'$q$,
      $q$select name from public.leads$q$,
      $q$insert into public.leads (public_id) values ('x')$q$,
      $q$delete from public.leads$q$
    ] loop
      perform pg_temp.fails(s, '42501');
    end loop;
    if r <> 'service_role' then
      perform pg_temp.fails('select public.purge_expired_leads()', '42501');
      perform pg_temp.fails('select id from public.leads', '42501');
    end if;
    reset role;
  end loop;
end $$;

-- The API path as service_role (positive), and the same functions denied to anon and authenticated.
do $$
declare v_inserted boolean; n_claim int; n_due int; v_sent uuid; v_failed uuid; r text; s text;
begin
  set local role service_role;
  select out_inserted into v_inserted from public.insert_lead('KL-20260101-SRVC', null, 'Pessoa Ficticia', 'ficticia@example.com',
    null, null, 'outro', 'Problema ficticio de teste.', null, null, null, null, null, null, 'teste');
  select count(*) into n_claim from public.claim_lead_notification('KL-20260101-SRVC', 60);
  update public.leads set notification_status = 'failed', last_error = 'x', lease_expires_at = null, next_retry_at = now()
   where public_id = 'KL-20260101-SRVC' and notification_status = 'sending' and notify_attempts = 1
  returning id into v_failed;
  select count(*) into n_due from public.claim_due_lead_notifications(10, 60) where public_id = 'KL-20260101-SRVC';
  update public.leads set notification_status = 'sent', provider_message_id = 're_1', notified_at = now(), lease_expires_at = null
   where public_id = 'KL-20260101-SRVC' and notification_status = 'sending' and notify_attempts = 2
  returning id into v_sent;
  perform public.mark_exhausted_lead_notifications();
  reset role;
  perform pg_temp.ok(v_inserted, 'service_role inserts through insert_lead');
  perform pg_temp.ok(n_claim = 1 and n_due = 1, 'service_role claims');
  perform pg_temp.ok(v_failed is not null and v_sent = v_failed, 'service_role update returning id');

  foreach r in array array['anon', 'authenticated'] loop
    execute format('set local role %I', r);
    foreach s in array array[
      $q$select * from public.insert_lead('KL-20260101-ANNN', null, 'Pessoa Ficticia', 'ficticia@example.com', null, null, 'outro', 'Problema ficticio de teste.', null, null, null, null, null, null, 'teste')$q$,
      $q$select * from public.claim_lead_notification('KL-20260101-SRVC', 60)$q$,
      $q$select * from public.claim_due_lead_notifications(10, 60)$q$,
      $q$select public.mark_exhausted_lead_notifications()$q$,
      $q$update public.leads set notification_status = 'sent' returning id$q$
    ] loop
      perform pg_temp.fails(s, '42501');
    end loop;
    reset role;
  end loop;
end $$;

-- Case 8: no renewal without a valid interaction, not even for the owner.
do $$
declare v_before timestamptz := pg_temp.last('GGGG');
        v_id uuid := (select id from public.leads where public_id = 'KL-20260101-GGGG');
        v_closed text;
        call constant text := 'select public.record_lead_interaction(%L, %L, %L, %L)';
begin
  perform pg_temp.fails($q$update public.leads set last_interaction_at = now() where public_id = 'KL-20260101-GGGG'$q$, 'P0001', '%record_lead_interaction%');
  perform pg_temp.fails($q$update public.leads set status = 'won', last_interaction_at = now() where public_id = 'KL-20260101-GGGG'$q$, 'P0001', '%record_lead_interaction%');
  perform pg_temp.fails(format(call, 'KL-20260101-ZZZZ', 'call', 'dono', now()), 'P0001', '%not found%');
  perform pg_temp.fails(format(call, 'KL-20260101-GGGG', 'visit', 'dono', now()), 'P0001', '%kind%');
  perform pg_temp.fails(format(call, 'KL-20260101-GGGG', 'status_change', 'dono', now()), 'P0001', '%kind%');
  perform pg_temp.fails(format(call, 'KL-20260101-GGGG', null, 'dono', now()), 'P0001', '%kind%');
  perform pg_temp.fails(format(call, 'KL-20260101-GGGG', 'call', '', now()), 'P0001', '%actor%');
  perform pg_temp.fails(format(call, 'KL-20260101-GGGG', 'call', null, now()), 'P0001', '%actor%');
  perform pg_temp.fails(format(call, 'KL-20260101-GGGG', 'call', 'texto livre com espacos', now()), '23514');
  perform pg_temp.fails(format(call, 'KL-20260101-GGGG', 'call', 'dono', now() + interval '1 second'), 'P0001', '%occurred_at%');
  perform pg_temp.fails(format(call, 'KL-20260101-GGGG', 'call', 'dono', now() - interval '2 months'), 'P0001', '%occurred_at%');
  perform pg_temp.fails(format(call, 'KL-20260101-GGGG', 'call', 'dono', null), 'P0001', '%occurred_at%');
  perform pg_temp.fails(format($q$insert into public.lead_interactions (lead_id, kind, occurred_at, actor) values (%L, 'call', now() + interval '1 day', 'dono')$q$, v_id), 'P0001', '%occurred_at%');
  perform pg_temp.fails(format($q$insert into public.lead_interactions (lead_id, kind, occurred_at, actor, old_status, new_status) values (%L, 'status_change', now(), 'dono', 'new', 'won')$q$, v_id), 'P0001', '%status_change%');
  foreach v_closed in array array['spam', 'archived'] loop
    update public.leads set status = v_closed where id = v_id;
    perform pg_temp.fails(format($q$select public.record_lead_interaction('KL-20260101-GGGG', 'call', 'dono')$q$), 'P0001', '%spam or archived%');
  end loop;
  perform pg_temp.ok(pg_temp.last('GGGG') = v_before, '8 nothing renewed');
  perform pg_temp.ok(not exists (select from public.lead_interactions where lead_id = v_id), '8 nothing recorded');
  -- Leaving spam/archived is a valid status change.
  update public.leads set status = 'contacted' where id = v_id;
  perform pg_temp.ok(pg_temp.last('GGGG') = now(), '8 recovery from archived renews');
end $$;

-- Case 9: exact limit, independent of the session time zone.
do $$
declare tz text; v_limit timestamptz;
begin
  foreach tz in array array['UTC', 'America/Sao_Paulo'] loop
    perform set_config('TimeZone', tz, true);
    delete from public.leads;
    perform pg_temp.mk('HHHH', interval '0');
    perform pg_temp.mk('JJJJ', interval '0');
    v_limit := (now() at time zone 'UTC' - interval '12 months') at time zone 'UTC';
    -- The guard only allows setting the date on insert, so rebuild the two rows.
    create temp table seed on commit drop as select * from public.leads;
    delete from public.leads;
    update seed set created_at = v_limit,
      last_interaction_at = case public_id when 'KL-20260101-HHHH' then v_limit else v_limit + interval '1 microsecond' end;
    insert into public.leads select * from seed;
    drop table seed;
    perform pg_temp.ok(public.purge_expired_leads() = 1, '9 exactly one eligible in ' || tz);
    perform pg_temp.ok(not pg_temp.there('HHHH') and pg_temp.there('JJJJ'), '9 exact instant eligible, 1us later not, in ' || tz);
  end loop;
end $$;

rollback;
\echo 'leads_retention: OK (cases 1-10)'
