-- =============================================================================
-- PrajaSetu — 0004: optional field enquiries and field visits
-- =============================================================================
-- Field investigation is optional (RESEARCH_AND_REAL_WORLD_PROCESS.md
-- section 8): a field enquiry is only created when the GRO decides one is
-- required, not for every grievance.
-- =============================================================================

create type public.field_enquiry_status as enum (
  'assigned',
  'in_progress',
  'submitted',
  'cancelled'
);

create table public.field_enquiries (
  id uuid primary key default gen_random_uuid(),
  grievance_id uuid not null references public.grievances (id) on delete cascade,
  assigned_officer_id uuid not null references public.profiles (id) on delete restrict,
  assigned_by uuid not null references public.profiles (id) on delete restrict,
  instructions text,
  status public.field_enquiry_status not null default 'assigned',
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now()
);

comment on table public.field_enquiries is 'Optional field enquiry assigned to a responsible official for a grievance.';

create index field_enquiries_grievance_id_idx on public.field_enquiries (grievance_id);
create index field_enquiries_assigned_officer_id_idx on public.field_enquiries (assigned_officer_id);

create trigger field_enquiries_set_updated_at
  before update on public.field_enquiries
  for each row
  execute function public.set_updated_at();

-- ---------------------------------------------------------------------------
-- field_visits — append-only inspection observations
-- ---------------------------------------------------------------------------
create table public.field_visits (
  id uuid primary key default gen_random_uuid(),
  field_enquiry_id uuid not null references public.field_enquiries (id) on delete cascade,
  visited_by uuid not null references public.profiles (id) on delete restrict,
  visit_date date not null,
  observations_te text not null,
  observations_en text,
  citizen_participation text,
  cause_identified text,
  action_recommended text,
  follow_up_required boolean not null default false,
  created_at timestamptz not null default now()
);

comment on table public.field_visits is
  'Append-only field inspection observations recorded against a field enquiry.';

create index field_visits_field_enquiry_id_idx on public.field_visits (field_enquiry_id);
