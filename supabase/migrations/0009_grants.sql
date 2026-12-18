-- =============================================================================
-- PrajaSetu — 0009: grant table/sequence/function privileges to API roles
-- =============================================================================
-- Row Level Security policies (0007_functions_and_rls.sql) control *which
-- rows* a role may see or change, but PostgreSQL also requires a base-level
-- GRANT before a role may touch a table/sequence/function at all. Supabase
-- normally configures this automatically for newly created tables via
-- project-level default privileges, but this project's `public` schema
-- defaults did not extend to the tables created in migrations 0001-0008
-- (confirmed by: `permission denied for table mandals` / SQLSTATE 42501).
--
-- This migration grants the required privileges explicitly, for both the
-- tables that already exist and any created by future migrations, so RLS —
-- not a missing GRANT — remains the sole row-level gatekeeper from here on.
--
-- Safe to re-run.
-- =============================================================================

grant usage on schema public to authenticated, service_role;

grant select, insert, update, delete on all tables in schema public to authenticated;
grant select, insert, update, delete on all tables in schema public to service_role;

grant usage, select on all sequences in schema public to authenticated, service_role;

grant execute on all functions in schema public to authenticated, service_role;

-- Apply the same grants automatically to tables/sequences/functions created
-- by migrations added after this one.
alter default privileges in schema public
  grant select, insert, update, delete on tables to authenticated, service_role;

alter default privileges in schema public
  grant usage, select on sequences to authenticated, service_role;

alter default privileges in schema public
  grant execute on functions to authenticated, service_role;
