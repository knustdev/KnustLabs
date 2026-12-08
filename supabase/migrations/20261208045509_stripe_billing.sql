-- Stripe billing state. Written only by the API webhook (service role).
-- RLS enabled with NO policies: anon/authenticated roles get no access;
-- the service role bypasses RLS.

create table public.stripe_events (
  id text primary key,
  type text,
  received_at timestamptz not null default now()
);

create table public.stripe_customers (
  stripe_customer_id text primary key,
  email text not null check (email = lower(email)),
  created_at timestamptz not null default now()
);

create table public.subscriptions (
  stripe_subscription_id text primary key,
  stripe_customer_id text,
  email text check (email is null or email = lower(email)),
  plan_id text check (plan_id is null or plan_id in ('mensal', 'anual', 'vitalicio')),
  status text not null check (status in ('pending', 'trialing', 'active', 'past_due', 'canceled', 'unpaid', 'incomplete')),
  current_period_end timestamptz,
  cancel_at_period_end boolean not null default false,
  last_event_at timestamptz,
  updated_at timestamptz not null default now()
);
create index subscriptions_email_idx on public.subscriptions (email);
create index subscriptions_customer_idx on public.subscriptions (stripe_customer_id);

create table public.purchases (
  stripe_checkout_session_id text primary key,
  email text not null check (email = lower(email)),
  plan_id text not null check (plan_id in ('mensal', 'anual', 'vitalicio')),
  payment_status text not null check (payment_status in ('unpaid', 'paid', 'failed')),
  stripe_payment_intent_id text unique,
  refunded_at timestamptz,
  disputed_at timestamptz,
  created_at timestamptz not null default now()
);
create index purchases_email_idx on public.purchases (email);

alter table public.stripe_events enable row level security;
alter table public.stripe_customers enable row level security;
alter table public.subscriptions enable row level security;
alter table public.purchases enable row level security;

revoke all on public.stripe_events, public.stripe_customers, public.subscriptions, public.purchases
  from anon, authenticated;

-- Ordered upsert: a stale event (last_event_at not strictly older) changes nothing.
-- email = coalesce(new, existing, stripe_customers lookup).
create function public.upsert_subscription(
  p_stripe_subscription_id text,
  p_stripe_customer_id text,
  p_email text,
  p_plan_id text,
  p_status text,
  p_current_period_end timestamptz,
  p_cancel_at_period_end boolean,
  p_last_event_at timestamptz
) returns void
language sql
set search_path = ''
as $$
  insert into public.subscriptions as s (
    stripe_subscription_id, stripe_customer_id, email, plan_id, status,
    current_period_end, cancel_at_period_end, last_event_at, updated_at
  )
  values (
    p_stripe_subscription_id, p_stripe_customer_id,
    coalesce(lower(p_email), (select c.email from public.stripe_customers c where c.stripe_customer_id = p_stripe_customer_id)),
    p_plan_id, p_status, p_current_period_end, p_cancel_at_period_end, p_last_event_at, now()
  )
  on conflict (stripe_subscription_id) do update set
    stripe_customer_id = excluded.stripe_customer_id,
    email = coalesce(excluded.email, s.email),
    plan_id = excluded.plan_id,
    status = excluded.status,
    current_period_end = excluded.current_period_end,
    cancel_at_period_end = excluded.cancel_at_period_end,
    last_event_at = excluded.last_event_at,
    updated_at = now()
  where s.last_event_at is null or s.last_event_at < excluded.last_event_at;
$$;

revoke execute on function public.upsert_subscription(text, text, text, text, text, timestamptz, boolean, timestamptz)
  from public, anon, authenticated;
