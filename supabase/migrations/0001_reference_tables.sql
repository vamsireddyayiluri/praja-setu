-- =============================================================================
-- PrajaSetu — 0001: extensions, enums and reference tables
-- =============================================================================
-- This migration establishes shared primitives used by later migrations:
-- extensions, the application role enum and the small reference tables
-- (mandals, gram panchayats, departments) that grievances are scoped by.
--
-- These are PrajaSetu *application* tables, not an integration with the
-- official Prajavani portal. See prajasetu-project-docs/docs for the
-- product and workflow baseline this schema implements.
-- =============================================================================

create extension if not exists "pgcrypto"; -- gen_random_uuid()

-- ---------------------------------------------------------------------------
-- Application roles.
-- A profile can hold more than one role (see PRODUCT_REQUIREMENTS.md section
-- 3): "A person may hold multiple responsibilities in a real administrative
-- arrangement." Roles are therefore stored as an array on `profiles`.
-- ---------------------------------------------------------------------------
create type public.app_role as enum (
  'mpdo',                  -- MPDO / Mandal Prajavani Nodal Officer
  'departmental_gro',      -- Departmental Grievance Redressal Officer
  'panchayat_secretary',   -- Panchayat Secretary
  'reviewer'                -- Monitoring / Reviewing Officer
);

-- Generic "touch updated_at" trigger function, reused by every table below
-- that has an `updated_at` column.
create or replace function public.set_updated_at()
returns trigger
language plpgsql
as $$
begin
  new.updated_at = now();
  return new;
end;
$$;

-- ---------------------------------------------------------------------------
-- mandals
-- ---------------------------------------------------------------------------
create table public.mandals (
  id uuid primary key default gen_random_uuid(),
  name text not null,
  name_te text,
  district text not null,
  code text not null unique,
  created_at timestamptz not null default now()
);

comment on table public.mandals is 'Mandal records used to scope officers and grievances.';

-- ---------------------------------------------------------------------------
-- gram_panchayats
-- ---------------------------------------------------------------------------
create table public.gram_panchayats (
  id uuid primary key default gen_random_uuid(),
  mandal_id uuid not null references public.mandals (id) on delete restrict,
  name text not null,
  name_te text,
  code text not null unique,
  created_at timestamptz not null default now()
);

create index gram_panchayats_mandal_id_idx on public.gram_panchayats (mandal_id);

comment on table public.gram_panchayats is 'Gram Panchayat / village records, each belonging to one mandal.';

-- ---------------------------------------------------------------------------
-- departments
-- ---------------------------------------------------------------------------
create table public.departments (
  id uuid primary key default gen_random_uuid(),
  name text not null,
  name_te text,
  code text not null unique,
  created_at timestamptz not null default now()
);

comment on table public.departments is 'Department directory used for grievance assignment.';
