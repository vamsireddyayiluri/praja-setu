# Technical Architecture -- PrajaSetu

## 1. Architecture style

Use a TypeScript modular monolith for the MVP.

Avoid separate microservices, a separate Express server, Databricks, a
vector database or a complex offline-sync architecture. They do not
improve the core three-day demonstration enough to justify the overhead.

## 2. Technology stack

  -----------------------------------------------------------------------
  Layer                   Technology              Purpose
  ----------------------- ----------------------- -----------------------
  Frontend                Next.js App Router,     UI and server-rendered
                          React, TypeScript       pages

  Styling                 Tailwind CSS,           Accessible reusable UI
                          shadcn/ui, Lucide

  Backend                 Next.js Route Handlers  Server-side APIs

  Validation              Zod                     Request and AI output
                                                  validation

  Database                Supabase PostgreSQL     Relational workflow
                                                  data

  Authentication          Supabase Auth           Demo officer accounts

  Storage                 Supabase private        Evidence attachments
                          Storage

  AI                      Gemini API              Telugu summaries and
                                                  report drafts

  Hosting                 Vercel                  Application deployment

  Unit/API tests          Vitest                  Business logic and API
                                                  tests

  E2E tests               Playwright              User journeys
  -----------------------------------------------------------------------

Check current package versions and official setup instructions when
creating the project.

## 3. High-level architecture

``` text
Browser
  |
  v
Next.js UI
  |
  v
Next.js Route Handlers / Server Services
  |
  +---------------------+
  |                     |
  v                     v
Supabase Auth       Gemini API
  |
  v
PostgreSQL + Private Storage
```

All AI requests pass through the server. The browser must never receive
the Gemini API key.

## 4. Suggested folder structure

``` text
prajasetu/
├── src/
│   ├── app/
│   │   ├── (auth)/login/
│   │   ├── (dashboard)/dashboard/
│   │   ├── (dashboard)/grievances/
│   │   ├── (dashboard)/field-work/
│   │   ├── (dashboard)/review/
│   │   └── api/
│   ├── components/
│   │   ├── layout/
│   │   ├── dashboard/
│   │   ├── grievances/
│   │   ├── field-work/
│   │   ├── atr/
│   │   └── timeline/
│   ├── features/
│   │   ├── authentication/
│   │   ├── grievances/
│   │   ├── assignments/
│   │   ├── inspections/
│   │   ├── actions/
│   │   ├── reporting/
│   │   └── ai/
│   ├── lib/
│   │   ├── supabase/
│   │   ├── permissions/
│   │   ├── validations/
│   │   ├── workflow/
│   │   └── ai/
│   ├── types/
│   └── i18n/
│       ├── te.ts
│       └── en.ts
├── supabase/
│   ├── migrations/
│   └── seed.sql
├── tests/
├── public/
├── .env.example
└── README.md
```

Keep business logic out of page components. Use feature-level services
and a central workflow transition module.

## 5. Database entities

  Table                     Responsibility
  ------------------------- -------------------------------------------------
  `profiles`                Officer identity, role and administrative scope
  `mandals`                 Mandal records
  `gram_panchayats`         GP and village records
  `departments`             Department directory
  `grievances`              Main grievance
  `grievance_assignments`   Assignment history
  `field_enquiries`         Optional field enquiry
  `field_visits`            Inspection observations
  `action_records`          Department actions and interim replies
  `atr_reports`             ATR drafts and submissions
  `review_decisions`        Review outcomes
  `attachments`             Evidence metadata
  `activity_logs`           Chronological history
  `ai_generations`          AI model/prompt/version records

### Important grievance fields

``` text
id
reference_number
reference_type
registered_at
source
applicant_name
applicant_phone
original_complaint_te
summary_te
summary_en
mandal_id
gram_panchayat_id
department_id
assigned_gro_id
asset_type
asset_ownership_verified
issue_category
status
due_at
created_at
updated_at
```

`reference_type` should distinguish a genuine supplied official
reference from a synthetic demonstration reference. Never invent an
official Prajavani ID.

### Important audit fields

``` text
id
grievance_id
actor_id
action_type
previous_status
new_status
description
metadata
created_at
```

The audit history should be append-only for ordinary users.

## 6. Database integrity

-   Use UUID primary keys.
-   Use foreign keys for officers, departments and locations.
-   Add check constraints for status values.
-   Add unique constraints where appropriate.
-   Index status, department, assigned GRO, registration date and
    deadline.
-   Add composite indexes for common filters such as Mandal plus status.
-   Use database transactions or PostgreSQL RPC functions for status
    updates plus activity insertion.
-   Preserve original petition content separately from AI summaries.

Use Supabase migrations and seed files in the repository.

## 7. API outline

  Method   Route                                  Purpose
  -------- -------------------------------------- ---------------------------
  GET      `/api/grievances`                      List/filter
  POST     `/api/grievances`                      Create/import demo record
  GET      `/api/grievances/:id`                  Details
  PATCH    `/api/grievances/:id/assign`           Assign/reassign
  POST     `/api/grievances/:id/clarifications`   Clarification record
  POST     `/api/grievances/:id/enquiries`        Create enquiry
  POST     `/api/enquiries/:id/visits`            Submit inspection
  POST     `/api/grievances/:id/actions`          Record action
  POST     `/api/grievances/:id/atr`              Draft/submit ATR
  POST     `/api/grievances/:id/review`           Review decision
  GET      `/api/grievances/:id/history`          Activity history
  POST     `/api/ai/summarize`                    Petition summary
  POST     `/api/ai/inspection-summary`           Field note structuring
  POST     `/api/ai/atr-draft`                    ATR draft
  POST     `/api/ai/review-check`                 Completeness check

Each mutation must authenticate, authorize, validate, verify the current
state, execute the change and record history.

## 8. Authentication and authorization

Use Supabase Auth with email/password for the demo.

Use `@supabase/ssr` with separate browser and server clients. Follow the
setup matching the installed Next.js version.

Use role-based access combined with administrative scope:

-   MPDO: authorised Mandal scope.
-   GRO: assigned department/cases.
-   Panchayat Secretary: authorised GP and assigned field work.
-   Reviewer: authorised ATR review scope.

Enforce permissions in server-side operations and PostgreSQL Row Level
Security. Hiding a button is not authorization.

Never expose the Supabase service-role key in browser code.

## 9. Storage

Use a private bucket such as `grievance-evidence`.

Allowed demo file types:

-   PDF
-   JPG/JPEG
-   PNG

Use private access, short-lived signed URLs, file-size limits, MIME
validation and server-generated paths.

Use fictional documents only.

## 10. Error response

Use a consistent response shape:

``` json
{
  "success": false,
  "error": {
    "code": "INVALID_WORKFLOW_TRANSITION",
    "message": "This action is not permitted."
  }
}
```

Suggested HTTP codes:

-   400 invalid request.
-   401 unauthenticated.
-   403 forbidden.
-   404 not found.
-   409 conflict or invalid transition.
-   422 business validation failure.
-   500 unexpected server error.

Do not expose database internals or secrets.

## 11. Environment variables

``` env
NEXT_PUBLIC_APP_URL=

NEXT_PUBLIC_SUPABASE_URL=
NEXT_PUBLIC_SUPABASE_PUBLISHABLE_KEY=

SUPABASE_SERVICE_ROLE_KEY=

GEMINI_API_KEY=
GEMINI_MODEL=
```

Only include the service-role key if a specific server-only operation
requires it. Prefer authenticated operations with RLS. Never prefix
secrets with `NEXT_PUBLIC_`.

## 12. Deployment

-   GitHub repository.
-   Supabase hosted PostgreSQL, Auth and Storage.
-   Vercel deployment.
-   Production environment variables.
-   Apply migrations before enabling the demo.
-   Seed synthetic records and role-specific demo accounts.
-   Test permissions and one complete workflow in production.

Use Preview deployments for testing before Production.

## 13. Technical limitations

-   No live Prajavani API integration.
-   No public government database integration.
-   No full offline synchronisation.
-   No microservices.
-   No vector database or RAG.
-   No autonomous AI decisions.
