-- Per-buyer copies of the Setup (traceability). Written only by the API (service role).
create table public.setup_copies (
  id text primary key,
  email text not null check (email = lower(email)),
  plan_id text,
  created_at timestamptz not null default now()
);
create index setup_copies_email_idx on public.setup_copies (email, created_at desc);
alter table public.setup_copies enable row level security;
revoke all on public.setup_copies from anon, authenticated;

-- Private bucket for the unpersonalized template bundle (never public).
insert into storage.buckets (id, name, public) values ('setup-template', 'setup-template', false)
on conflict (id) do nothing;
