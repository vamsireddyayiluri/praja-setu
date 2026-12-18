-- =============================================================================
-- PrajaSetu — 0003: grievances and assignment history
-- =============================================================================
-- See prajasetu-project-docs/docs/WORKFLOW_AND_STATE_MODEL.md for the
-- status lifecycle and prajasetu-project-docs/docs/TECHNICAL_ARCHITECTURE.md
-- section 5 for the field list this table is based on.
-- =============================================================================

create type public.grievance_status as enum (
  'registered',
  'assigned',
  'under_review',
  'awaiting_clarification',
  'field_enquiry_assigned',
  'action_in_progress',
  'atr_submitted',
  'returned_for_action',
  'transferred',
  'escalated',
  'closed'
);

create type public.grievance_reference_type as enum (
  'official_prajavani',   -- a genuine, supplied official Prajavani reference
  'demo_synthetic'        -- a clearly labelled demonstration reference
);

create table public.grievances (
  id uuid primary key default gen_random_uuid(),

  -- Original record identity. Never invent an official Prajavani ID.
  reference_number text not null,
  reference_type public.grievance_reference_type not null default 'demo_synthetic',
  registered_at timestamptz not null,
  imported_at timestamptz not null default now(),
  source text not null default 'demo_seed',

  -- Applicant details (fictional/synthetic only in the prototype).
  applicant_name text not null,
  applicant_phone text,

  -- Original petition content is immutable to ordinary workflow users once
  -- set (enforced by trigger below) and kept separate from AI summaries.
  original_complaint_te text not null,
  summary_te text,
  summary_en text,

  -- Scope and routing.
  mandal_id uuid not null references public.mandals (id) on delete restrict,
  gram_panchayat_id uuid references public.gram_panchayats (id) on delete set null,
  department_id uuid references public.departments (id) on delete set null,
  assigned_gro_id uuid references public.profiles (id) on delete set null,

  -- Classification.
  asset_type text,
  asset_ownership_verified boolean not null default false,
  issue_category text not null,

  status public.grievance_status not null default 'registered',
  due_at timestamptz,

  created_by uuid references public.profiles (id) on delete set null,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now(),

  constraint grievances_reference_number_not_blank check (btrim(reference_number) <> '')
);

comment on table public.grievances is
  'Mandal Prajavani grievances tracked by PrajaSetu after initial registration. Not an official Prajavani record.';
comment on column public.grievances.reference_type is
  'Distinguishes a genuine supplied official reference from a synthetic demonstration reference.';
comment on column public.grievances.original_complaint_te is
  'Immutable original petition text. Never overwritten by AI summaries or edits.';

-- A genuine official reference number must be unique; synthetic demo
-- references are not required to be globally unique across seed runs.
create unique index grievances_official_reference_number_key
  on public.grievances (reference_number)
  where reference_type = 'official_prajavani';

create index grievances_mandal_status_idx on public.grievances (mandal_id, status);
create index grievances_department_id_idx on public.grievances (department_id);
create index grievances_assigned_gro_id_idx on public.grievances (assigned_gro_id);
create index grievances_gram_panchayat_id_idx on public.grievances (gram_panchayat_id);
create index grievances_registered_at_idx on public.grievances (registered_at);
create index grievances_due_at_idx on public.grievances (due_at);
create index grievances_status_idx on public.grievances (status);

create trigger grievances_set_updated_at
  before update on public.grievances
  for each row
  execute function public.set_updated_at();

-- Keep the original petition immutable for ordinary workflow users. Only the
-- service role (administrative correction) may change it after creation.
create or replace function public.prevent_original_complaint_edit()
returns trigger
language plpgsql
as $$
begin
  if auth.role() = 'service_role' then
    return new;
  end if;

  if new.original_complaint_te is distinct from old.original_complaint_te
     or new.reference_number is distinct from old.reference_number
     or new.reference_type is distinct from old.reference_type
     or new.registered_at is distinct from old.registered_at then
    raise exception 'The original petition and its official reference cannot be edited.';
  end if;

  return new;
end;
$$;

create trigger grievances_prevent_original_complaint_edit
  before update on public.grievances
  for each row
  execute function public.prevent_original_complaint_edit();

-- ---------------------------------------------------------------------------
-- grievance_assignments — append-only assignment history
-- ---------------------------------------------------------------------------
create table public.grievance_assignments (
  id uuid primary key default gen_random_uuid(),
  grievance_id uuid not null references public.grievances (id) on delete cascade,
  assigned_by uuid not null references public.profiles (id) on delete restrict,
  assigned_to uuid references public.profiles (id) on delete set null,
  department_id uuid references public.departments (id) on delete set null,
  reason text,
  created_at timestamptz not null default now()
);

comment on table public.grievance_assignments is
  'Append-only history of grievance assignment/reassignment. Never updated or deleted by ordinary users.';

create index grievance_assignments_grievance_id_idx on public.grievance_assignments (grievance_id);
create index grievance_assignments_assigned_to_idx on public.grievance_assignments (assigned_to);
