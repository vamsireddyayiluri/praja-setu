-- =============================================================================
-- PrajaSetu — 0006: attachments, activity history and AI generation records
-- =============================================================================

create type public.attachment_entity_type as enum (
  'grievance',
  'field_visit',
  'action_record',
  'atr_report'
);

create table public.attachments (
  id uuid primary key default gen_random_uuid(),
  entity_type public.attachment_entity_type not null,
  entity_id uuid not null,
  grievance_id uuid not null references public.grievances (id) on delete cascade,
  uploaded_by uuid not null references public.profiles (id) on delete restrict,
  storage_path text not null,
  file_name text not null,
  mime_type text not null,
  file_size_bytes integer not null check (file_size_bytes > 0),
  created_at timestamptz not null default now(),
  constraint attachments_mime_type_allowed
    check (mime_type in ('application/pdf', 'image/jpeg', 'image/png'))
);

comment on table public.attachments is
  'Evidence attachment metadata. Files live in the private "grievance-evidence" storage bucket.';
comment on column public.attachments.grievance_id is
  'Denormalised back-reference to the owning grievance, used for storage/RLS scoping regardless of entity_type.';

create index attachments_grievance_id_idx on public.attachments (grievance_id);
create index attachments_entity_idx on public.attachments (entity_type, entity_id);

-- ---------------------------------------------------------------------------
-- activity_logs — append-only chronological history (audit trail)
-- ---------------------------------------------------------------------------
create table public.activity_logs (
  id uuid primary key default gen_random_uuid(),
  grievance_id uuid not null references public.grievances (id) on delete cascade,
  actor_id uuid references public.profiles (id) on delete set null,
  action_type text not null,
  previous_status public.grievance_status,
  new_status public.grievance_status,
  description text,
  metadata jsonb not null default '{}'::jsonb,
  created_at timestamptz not null default now()
);

comment on table public.activity_logs is
  'Append-only chronological activity history for a grievance. Never updated or deleted by ordinary users.';

create index activity_logs_grievance_id_idx on public.activity_logs (grievance_id, created_at);

-- Defense-in-depth: even if a future policy change grants broader access,
-- the base table privileges for the application role do not include
-- UPDATE/DELETE, so history can only ever be appended to.
revoke update, delete on public.activity_logs from authenticated;
revoke update, delete on public.grievance_assignments from authenticated;
revoke update, delete on public.field_visits from authenticated;
revoke update, delete on public.action_records from authenticated;
revoke update, delete on public.review_decisions from authenticated;

-- ---------------------------------------------------------------------------
-- ai_generations — traceability for every AI-assisted draft
-- ---------------------------------------------------------------------------
create type public.ai_feature as enum (
  'petition_summary',
  'classification_support',
  'field_note_structuring',
  'atr_draft',
  'review_completeness_check'
);

create table public.ai_generations (
  id uuid primary key default gen_random_uuid(),
  grievance_id uuid references public.grievances (id) on delete set null,
  feature public.ai_feature not null,
  model text not null,
  prompt_version text not null,
  requested_by uuid not null references public.profiles (id) on delete restrict,
  input_refs jsonb not null default '{}'::jsonb,
  output jsonb not null,
  validation_passed boolean not null default false,
  officer_edited boolean not null default false,
  officer_accepted boolean not null default false,
  generation_time_ms integer,
  input_tokens integer,
  output_tokens integer,
  created_at timestamptz not null default now()
);

comment on table public.ai_generations is
  'Traceability record for every AI generation: model, prompt version, token usage and whether the officer accepted/edited the draft.';

create index ai_generations_grievance_id_idx on public.ai_generations (grievance_id);
create index ai_generations_feature_idx on public.ai_generations (feature);
