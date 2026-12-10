-- One account claim per paid Checkout Session (POST /account/claim). Written only by the API (service role).
create table public.account_claims (
  stripe_checkout_session_id text primary key,
  email text not null check (email = lower(email)),
  claimed_at timestamptz not null default now()
);
alter table public.account_claims enable row level security;
revoke all on public.account_claims from anon, authenticated;
