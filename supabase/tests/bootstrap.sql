-- Local rehearsal only (throwaway cluster, superuser supabase_admin). Never run on a Supabase project.
-- Approximates what the migrations expect from Supabase. It does not reproduce PostgREST or Auth.
-- Usage: psql -U supabase_admin -d <db> -v default_privs=1|0 -f supabase/tests/bootstrap.sql
select 'create role postgres login nosuperuser createdb createrole bypassrls'
 where not exists (select from pg_roles where rolname = 'postgres') \gexec
select format('create role %I nologin %s', r, case r when 'service_role' then 'bypassrls' else '' end)
  from unnest(array['anon', 'authenticated', 'service_role']) r
 where not exists (select from pg_roles where rolname = r) \gexec
grant anon, authenticated, service_role to postgres;

grant create, usage on schema public to postgres;
grant usage on schema public to anon, authenticated, service_role;

-- Only the storage objects that 20261208120000_setup_copies.sql touches.
create schema storage;
create table storage.buckets (id text primary key, name text not null, public boolean not null default false);
grant usage on schema storage to postgres;
grant select, insert on storage.buckets to postgres;

\if :default_privs
-- Supabase grants everything created by postgres in public to the API roles.
alter default privileges for role postgres in schema public grant all on tables to anon, authenticated, service_role;
alter default privileges for role postgres in schema public grant all on functions to anon, authenticated, service_role;
alter default privileges for role postgres in schema public grant all on sequences to anon, authenticated, service_role;
\endif
