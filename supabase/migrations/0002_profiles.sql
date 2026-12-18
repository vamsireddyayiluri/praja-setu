-- =============================================================================
-- PrajaSetu — 0002: profiles (officer identity, role and administrative scope)
-- =============================================================================
-- `profiles` extends `auth.users` with the application-specific identity
-- officers need: their role(s) and the administrative scope (mandal, gram
-- panchayat or department) that Row Level Security policies use to decide
-- what they can see.
--
-- There is no public signup in PrajaSetu. Rows in this table are created by
-- an administrator (service role) after an account is created in Supabase
-- Auth — see supabase/seed.sql for the demo-account template.
-- =============================================================================

create table public.profiles (
  id uuid primary key references auth.users (id) on delete cascade,
  full_name text not null,
  phone text,
  roles public.app_role[] not null default '{}',
  mandal_id uuid references public.mandals (id) on delete set null,
  gram_panchayat_id uuid references public.gram_panchayats (id) on delete set null,
  department_id uuid references public.departments (id) on delete set null,
  is_active boolean not null default true,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now()
);

comment on table public.profiles is
  'Officer identity, configurable role(s) and administrative scope. One person may hold more than one role.';
comment on column public.profiles.roles is
  'One or more of: mpdo, departmental_gro, panchayat_secretary, reviewer. Assigned by an administrator, not self-service.';

create index profiles_mandal_id_idx on public.profiles (mandal_id);
create index profiles_department_id_idx on public.profiles (department_id);
create index profiles_gram_panchayat_id_idx on public.profiles (gram_panchayat_id);
create index profiles_roles_idx on public.profiles using gin (roles);

create trigger profiles_set_updated_at
  before update on public.profiles
  for each row
  execute function public.set_updated_at();

-- ---------------------------------------------------------------------------
-- Column-level protection: ordinary users may edit their own contact details,
-- but role and administrative scope changes must be made by an administrator
-- (service role) only. This is enforced in addition to the RLS policies in
-- 0006_rls_policies.sql, which already restrict updates to the user's own row.
-- ---------------------------------------------------------------------------
create or replace function public.prevent_profile_privilege_escalation()
returns trigger
language plpgsql
as $$
begin
  if auth.role() = 'service_role' then
    return new;
  end if;

  if new.roles is distinct from old.roles
     or new.mandal_id is distinct from old.mandal_id
     or new.gram_panchayat_id is distinct from old.gram_panchayat_id
     or new.department_id is distinct from old.department_id
     or new.is_active is distinct from old.is_active then
    raise exception 'Only an administrator can change roles or administrative scope.';
  end if;

  return new;
end;
$$;

create trigger profiles_prevent_privilege_escalation
  before update on public.profiles
  for each row
  execute function public.prevent_profile_privilege_escalation();
