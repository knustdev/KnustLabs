-- Manual rollback of 20261222120000_leads.sql. DESTROYS every lead and its history: take a pg_dump first
-- (see docs/LEADS-REHEARSAL.md). Not a migration: run by hand, with the owner's explicit ok.
--   psql --single-transaction -v ON_ERROR_STOP=1 -f supabase/rollback/20261222120000_leads_rollback.sql
-- Afterwards mark the migration as not applied: supabase migration repair --status reverted 20261222120000
drop function public.purge_expired_leads();
drop function public.claim_due_lead_notifications(int, int);
drop function public.claim_lead_notification(text, int);
drop function public.mark_exhausted_lead_notifications();
drop function public.insert_lead(text, text, text, text, text, text, text, text, text, text, text, text, jsonb, jsonb, text);
drop function public.record_lead_interaction(text, text, text, timestamptz);
drop table public.lead_interactions;
drop table public.leads;
drop function public.check_lead_interaction();
drop function public.apply_lead_interaction();
drop function public.guard_lead_last_interaction();
drop function public.record_lead_status_change();
