# PrajaSetu — ప్రజాసేతు

**Mandal Prajavani Field Action & Monitoring Workspace**

PrajaSetu is a Telugu-first prototype for helping Mandal-level government
officers and Gram Panchayat personnel manage the operational work that
follows an already-registered Mandal Prajavani grievance. The initial
demonstration scope is Gram Panchayat sanitation and village drainage
complaints. The interface defaults to Telugu and officers can switch to
English at any time (see section 4.1).

> **Prototype notice.** PrajaSetu is an independent demonstration project.
> It is **not** an official Government of Telangana application, is not
> endorsed by the Government, and is not integrated with the official
> Prajavani portal. All demo records and credentials are fictional.

The full product, research, workflow and AI governance documentation that
this codebase implements lives in
[prajasetu-project-docs/](./prajasetu-project-docs) — read it before adding
features, especially
[PRODUCT_REQUIREMENTS.md](./prajasetu-project-docs/docs/PRODUCT_REQUIREMENTS.md)
and
[WORKFLOW_AND_STATE_MODEL.md](./prajasetu-project-docs/docs/WORKFLOW_AND_STATE_MODEL.md).
This README documents the application that has been scaffolded from that
specification.

## 1. Problem statement

A grievance may require departmental review, clarification, a field
enquiry, coordination with another authority, corrective action and an
Action Taken Report (ATR). Officers need a clear view of responsibility,
progress, evidence, outstanding work and the history of decisions.
Prajavani already provides grievance registration, routing, tracking and
ATR capability; PrajaSetu is a complementary officer-side work companion,
not a replacement portal.

## 2. Technology stack

| Layer | Technology |
| --- | --- |
| Frontend | Next.js (App Router), React, TypeScript (strict) |
| Styling / UI | Tailwind CSS v4, shadcn/ui, Lucide icons |
| Backend | Next.js Route Handlers, Zod validation |
| Database & Auth | Supabase PostgreSQL, Supabase Auth, Supabase Storage, `@supabase/ssr` |
| AI | OpenAI API (official `openai` Node SDK), Zod-validated structured outputs |
| Testing | Vitest, React Testing Library, Playwright |
| Deployment | GitHub + Vercel |

> **Note on AI provider.** The PrajaSetu product documentation in
> [prajasetu-project-docs/](./prajasetu-project-docs) specifies the Gemini
> API. This implementation uses the **OpenAI API** instead, per the explicit
> technology selection for this codebase. The AI governance rules (human
> review required, no autonomous decisions, grounding to supplied records
> only, Zod-validated structured output) are unchanged — see
> [docs/AI_GOVERNANCE_AND_PROMPTS.md](./prajasetu-project-docs/docs/AI_GOVERNANCE_AND_PROMPTS.md).

## 3. Architecture

A single TypeScript modular monolith — no microservices, no separate API
server, no vector database.

```text
Browser
  |
  v
Next.js UI (App Router)
  |
  v
Next.js Route Handlers / server-side services
  |
  +-----------------------+
  |                       |
  v                       v
Supabase Auth          OpenAI API
  |
  v
PostgreSQL + private Storage (Row Level Security)
```

All AI requests are made from the server only; the browser never receives
`OPENAI_API_KEY` or `SUPABASE_SERVICE_ROLE_KEY`.

## 4. Folder structure

```text
src/
  app/
    (auth)/login/                 Login route
    (dashboard)/dashboard/        Dashboard route (protected)
    (dashboard)/grievances/       Grievance list + [id] detail (protected)
    api/health/                   GET /api/health
    layout.tsx, page.tsx          Root layout and "/" auth redirect
  proxy.ts                        Next.js 16 proxy (formerly middleware.ts):
                                   refreshes the Supabase session and guards
                                   protected routes
  components/
    ui/                           shadcn/ui primitives
    layout/                       App shell, sidebar, top bar
    common/                       Language toggle, shared route error UI
  features/
    auth/                         Login form and auth-specific UI
    dashboard/, grievances/, assignments/, field-enquiries/,
    atr/, reviews/, activity/     Reserved for upcoming feature work
  lib/
    supabase/                     client.ts, server.ts, middleware.ts,
                                   service.ts (service-role, server-only)
    openai/                       client.ts, config.ts, prompts.ts, types.ts
    validations/                  Shared Zod schemas
    utils/                        api-response.ts (consistent API envelope)
    auth/                         session.ts, guards.ts (server-side RBAC)
  services/                       ai.service.ts — AI feature abstraction
  types/                          database.ts (hand-written Supabase types)
  config/                         env.ts, roles.ts
  i18n/                           Telugu-first / English dictionary + toggle

supabase/
  migrations/                     Numbered SQL migrations (schema + RLS)
  seed.sql                        Synthetic reference data + demo-account guide

tests/
  unit/, integration/             Vitest + React Testing Library
  e2e/                            Playwright

prajasetu-project-docs/           Original product/process/workflow docs
```

`src/lib/utils.ts` (a single file, generated by the shadcn/ui CLI) holds the
`cn()` class-name helper used by UI primitives; `src/lib/utils/` (a folder)
holds application utilities such as the API response helpers. Both resolve
correctly because `@/lib/utils` matches the file before the folder.

### 4.1 Telugu / English language toggle

PrajaSetu is Telugu-first (FR-15) but every page can be switched to English:

- **Default language:** Telugu (`te`), per `DEFAULT_LOCALE` in
  [src/i18n/translations.ts](./src/i18n/translations.ts).
- **Dictionary:** `translations.te` / `translations.en` in the same file —
  one flat key/value map per language (e.g. `"login.title"`,
  `"dashboard.empty"`). Add a key to *both* languages whenever you add
  user-facing text.
- **Toggle UI:** [src/components/common/language-toggle.tsx](./src/components/common/language-toggle.tsx)
  renders "తెలుగు / EN" buttons and is shown in the top bar on every
  authenticated page, and can be added to any other page the same way.
- **State:** [src/i18n/locale-context.tsx](./src/i18n/locale-context.tsx)
  provides a `LocaleProvider` (wrapping the whole app in
  `src/app/layout.tsx`) and a `useLocale()` hook (`{ locale, setLocale, t }`)
  for Client Components.
- **Persistence:** switching language writes the `prajasetu_locale` cookie
  (1 year, `path=/`), so the choice survives reloads and new tabs.
- **Server Components:** call `getServerLocale()` from
  [src/i18n/get-server-locale.ts](./src/i18n/get-server-locale.ts) to read
  the cookie and `translate(locale, key)` to render localized text (used in
  `dashboard/page.tsx`, `grievances/page.tsx`, `grievances/[id]/page.tsx`
  and the root layout's `<html lang="...">`).
- **Adding a new page:** in a Server Component, call
  `const locale = await getServerLocale()` and `translate(locale, "your.key")`;
  in a Client Component, call `const { t } = useLocale()` and `t("your.key")`.

## 5. Local development

### Prerequisites

- Node.js 22+ and npm
- A Supabase project (or the Supabase CLI for local development)
- An OpenAI API key (optional — the app runs without it; AI features simply
  report themselves as unavailable)

### Setup

```bash
npm install
cp .env.example .env.local
# fill in .env.local, then:
npm run dev
```

Open <http://localhost:3000>. Without Supabase configured, `/login` renders
with a "Supabase is not configured" notice and sign-in is disabled — the app
never fakes an authenticated session.

### npm scripts

| Script | Purpose |
| --- | --- |
| `npm run dev` | Start the Next.js dev server |
| `npm run build` | Production build |
| `npm run start` | Run the production build |
| `npm run lint` / `lint:fix` | ESLint |
| `npm run format` / `format:check` | Prettier |
| `npm run typecheck` | `tsc --noEmit` (strict mode) |
| `npm run test` | Vitest (unit + integration), single run |
| `npm run test:watch` | Vitest in watch mode |
| `npm run test:coverage` | Vitest with coverage |
| `npm run test:e2e` | Playwright end-to-end tests |

## 6. Environment variables

See [.env.example](./.env.example) for the authoritative list. Summary:

| Variable | Exposed to browser? | Purpose |
| --- | --- | --- |
| `NEXT_PUBLIC_APP_URL` | Yes | Base URL of the app |
| `NEXT_PUBLIC_SUPABASE_URL` | Yes | Supabase project URL |
| `NEXT_PUBLIC_SUPABASE_PUBLISHABLE_KEY` | Yes | Supabase anon/publishable key (safe — access is enforced by RLS) |
| `SUPABASE_SERVICE_ROLE_KEY` | **No** | Server-only; privileged scripts (e.g. demo account setup) only |
| `OPENAI_API_KEY` | **No** | Server-only AI calls |
| `OPENAI_MODEL` | **No** | Defaults to `gpt-4o-mini` if unset |

Never prefix a secret with `NEXT_PUBLIC_`. Never commit `.env.local`.

## 7. Supabase setup

1. Create a Supabase project.
2. Copy its Project URL and publishable (anon) key into `.env.local`.
3. Apply the migrations in [supabase/migrations/](./supabase/migrations) in
   numeric order (via the Supabase CLI, `supabase db push`, or by running
   each file's SQL in the SQL Editor).
4. Run [supabase/seed.sql](./supabase/seed.sql) for synthetic reference data
   (mandals, gram panchayats, departments). It also documents — in comments
   — how to create demo officer accounts: create each Supabase Auth user
   first (dashboard or admin API), then insert its `profiles` row with the
   desired role(s) and scope. PrajaSetu has no public signup.
5. Create a private Storage bucket named `grievance-evidence` (migration
   `0008_storage.sql` creates it automatically when applied).

The schema implements:

- `profiles`, `mandals`, `gram_panchayats`, `departments`, `grievances`,
  `grievance_assignments`, `field_enquiries`, `field_visits`,
  `action_records`, `atr_reports`, `review_decisions`, `attachments`,
  `activity_logs`, `ai_generations`.
- Row Level Security on every table, scoped by role (MPDO, Departmental
  GRO, Panchayat Secretary, Reviewer) and administrative scope (mandal,
  department, gram panchayat) via the `public.can_access_grievance()`
  helper.
- An officer may hold more than one role (`profiles.roles` is an array).
- The original petition (`grievances.original_complaint_te`) and its
  official reference are immutable to ordinary users (enforced by trigger).
- Assignment history, field visits, action records, review decisions and
  the activity log are append-only (no update/delete policy is granted).
- `public.update_grievance_status()` demonstrates the transaction-safe
  pattern — status change and activity-log entry written atomically — that
  the full grievance workflow feature will build on.

## 8. OpenAI setup

1. Set `OPENAI_API_KEY` (and optionally `OPENAI_MODEL`) in `.env.local`.
2. The reusable client and five documentation-assistance features
   (petition summary, classification support, field note structuring, ATR
   drafting, ATR completeness check) live in
   [src/lib/openai/](./src/lib/openai) and
   [src/services/ai.service.ts](./src/services/ai.service.ts).
3. Every AI call requests a Structured Output constrained to a Zod schema
   and re-validates the parsed result before returning it, so malformed
   model output is rejected rather than treated as a usable draft.
4. AI output is always a draft: nothing in this codebase lets AI change a
   grievance's status, assign an officer, or submit/approve/reject
   anything.
5. No real OpenAI calls were made while building this foundation.

## 9. Database migrations

Numbered, forward-only SQL files in [supabase/migrations/](./supabase/migrations):

| File | Contents |
| --- | --- |
| `0001_reference_tables.sql` | Extensions, `app_role` enum, mandals/gram panchayats/departments |
| `0002_profiles.sql` | `profiles`, privilege-escalation guard trigger |
| `0003_grievances.sql` | `grievances`, `grievance_assignments`, immutability trigger |
| `0004_field_work.sql` | `field_enquiries`, `field_visits` |
| `0005_actions_atr_review.sql` | `action_records`, `atr_reports`, `review_decisions` |
| `0006_attachments_activity_ai.sql` | `attachments`, `activity_logs`, `ai_generations` |
| `0007_functions_and_rls.sql` | Role helper functions, RLS policies, `update_grievance_status()` |
| `0008_storage.sql` | Private `grievance-evidence` bucket and storage policies |

No destructive commands were run against any database while preparing this
foundation — these files are ready to apply to a real Supabase project.

## 10. Testing

```bash
npm run test        # Vitest: unit + integration
npm run test:watch
npm run test:e2e     # Playwright (builds and starts the app first)
```

Current coverage: the `cn()` class-merge helper, the role/permission helpers
in `src/lib/auth/session.ts`, and the `/api/health` route (unit +
integration), plus a Playwright smoke test for `/api/health` and `/login`.
As each feature in
[docs/TEST_PLAN.md](./prajasetu-project-docs/docs/TEST_PLAN.md) is built,
add its scenarios here.

## 11. Deployment (Vercel)

1. Push this repository to GitHub.
2. Import it into Vercel.
3. Set the environment variables from [.env.example](./.env.example) in the
   Vercel project settings (Production and Preview).
4. Apply the Supabase migrations against your production project before
   enabling the live demo.
5. Deploy. Verify `/api/health`, then sign in with a configured demo
   account and confirm one full read path (dashboard → grievance list →
   grievance detail).

## 12. Security notes

- `SUPABASE_SERVICE_ROLE_KEY` and `OPENAI_API_KEY` are read only in
  server-only modules (`lib/supabase/service.ts`, `lib/openai/client.ts`,
  guarded with the `server-only` package) and are never sent to the
  browser.
- Authorization is enforced server-side (`src/lib/auth/guards.ts`,
  `src/proxy.ts`) **and** in the database via Row Level Security — hiding a
  UI element is never the only protection.
- `/api/health` reports configuration status as booleans only, never
  credential values.

## 13. Current status

This is the project foundation: tooling, folder structure, database schema
and RLS, the Supabase/OpenAI integration points, authentication guards, and
a minimal UI shell (login, dashboard, grievance list/detail) with loading,
empty and error states, plus the Telugu/English language toggle described
in section 4.1. The grievance workflow itself (assignment, clarification,
field enquiries, ATR drafting/review) is **not** implemented yet and will be
built feature by feature on top of this foundation, per
[docs/THREE_DAY_IMPLEMENTATION_PLAN.md](./prajasetu-project-docs/docs/THREE_DAY_IMPLEMENTATION_PLAN.md).
