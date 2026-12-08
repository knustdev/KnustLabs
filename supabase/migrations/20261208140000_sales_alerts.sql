-- Outbox of Stripe sales alerts (e-mail via Resend). Written and read only by the API (service role).
-- No buyer name/e-mail on purpose: the alert body is built from product/amount only.
-- alert_key is the business key: 'cs:<checkout_session_id>' (first purchase) or 'in:<invoice_id>' (renewal).
create table public.sales_alerts (
  id uuid primary key default gen_random_uuid(),
  alert_key text not null unique,
  checkout_session_id text,
  invoice_id text,
  payment_intent_id text,
  event_type text not null,
  livemode boolean not null,
  amount bigint not null check (amount > 0),
  currency text not null,
  product_name text not null,
  notification_status text not null default 'pending'
    check (notification_status in ('pending', 'sending', 'sent', 'failed', 'dead')),
  attempts int not null default 0,
  next_retry_at timestamptz not null default now(),
  lease_expires_at timestamptz,
  last_error text, -- short error code only, never a payload
  provider_message_id text,
  sent_at timestamptz,
  created_at timestamptz not null default now(),
  check (checkout_session_id is not null or invoice_id is not null)
);

create index sales_alerts_due_idx on public.sales_alerts (next_retry_at)
  where notification_status in ('pending', 'failed');

alter table public.sales_alerts enable row level security;
revoke all on public.sales_alerts from public, anon, authenticated;

-- Returns alert_key when inserted, null when the key already existed.
create function public.enqueue_sales_alert(
  p_alert_key text,
  p_checkout_session_id text,
  p_invoice_id text,
  p_payment_intent_id text,
  p_event_type text,
  p_livemode boolean,
  p_amount bigint,
  p_currency text,
  p_product_name text
) returns text
language sql
security definer
set search_path = ''
as $$
  insert into public.sales_alerts (
    alert_key, checkout_session_id, invoice_id, payment_intent_id,
    event_type, livemode, amount, currency, product_name
  )
  values (
    p_alert_key, p_checkout_session_id, p_invoice_id, p_payment_intent_id,
    p_event_type, p_livemode, p_amount, p_currency, p_product_name
  )
  on conflict (alert_key) do nothing
  returning alert_key;
$$;

-- A worker that died while 'sending' leaves an expired lease. If that was the last
-- allowed attempt (attempts >= 5), no claim can ever pick it up again (claims require
-- attempts < 5), so it is finalized as 'dead' here. Both claim functions call this first.
-- The sets are disjoint: claims need attempts < 5, this needs attempts >= 5.
create function public.mark_exhausted_sales_alerts()
returns int
language sql
security definer
set search_path = ''
as $$
  with dead as (
    update public.sales_alerts
       set notification_status = 'dead',
           lease_expires_at = null,
           last_error = coalesce(last_error, 'lease_expired')
     where notification_status = 'sending'
       and lease_expires_at < now()
       and attempts >= 5
    returning 1
  )
  select count(*)::int from dead;
$$;

-- Atomic: a single UPDATE decides the winner. Empty result = another worker took it, or not eligible.
create function public.claim_sales_alert(p_alert_key text, p_lease_seconds int)
returns setof public.sales_alerts
language plpgsql
security definer
set search_path = ''
as $$
begin
  perform public.mark_exhausted_sales_alerts();
  return query
  update public.sales_alerts
     set notification_status = 'sending',
         attempts = attempts + 1,
         lease_expires_at = now() + make_interval(secs => p_lease_seconds)
   where alert_key = p_alert_key
     and attempts < 5
     and (
       (notification_status in ('pending', 'failed') and next_retry_at <= now())
       or (notification_status = 'sending' and lease_expires_at < now())
     )
  returning *;
end;
$$;

create function public.claim_due_sales_alerts(p_limit int, p_lease_seconds int)
returns setof public.sales_alerts
language plpgsql
security definer
set search_path = ''
as $$
begin
  perform public.mark_exhausted_sales_alerts();
  return query
  update public.sales_alerts a
     set notification_status = 'sending',
         attempts = a.attempts + 1,
         lease_expires_at = now() + make_interval(secs => p_lease_seconds)
   where a.id in (
     select s.id
       from public.sales_alerts s
      where s.attempts < 5
        and (
          (s.notification_status in ('pending', 'failed') and s.next_retry_at <= now())
          or (s.notification_status = 'sending' and s.lease_expires_at < now())
        )
      order by s.next_retry_at
      limit p_limit
      for update skip locked
   )
  returning a.*;
end;
$$;

revoke execute on function public.enqueue_sales_alert(text, text, text, text, text, boolean, bigint, text, text) from public, anon, authenticated;
revoke execute on function public.mark_exhausted_sales_alerts() from public, anon, authenticated;
revoke execute on function public.claim_sales_alert(text, int) from public, anon, authenticated;
revoke execute on function public.claim_due_sales_alerts(int, int) from public, anon, authenticated;
grant execute on function public.enqueue_sales_alert(text, text, text, text, text, boolean, bigint, text, text) to service_role;
grant execute on function public.mark_exhausted_sales_alerts() to service_role;
grant execute on function public.claim_sales_alert(text, int) to service_role;
grant execute on function public.claim_due_sales_alerts(int, int) to service_role;
