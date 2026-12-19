# PrajaSetu — ప్రజాసేతు

A Telugu-first workspace for Mandal Prajavani sanitation and village-drainage grievance follow-up. Officers can prioritize pending work, request an optional inspection, record action, prepare an Action Taken Report (ATR), and review proposed closure.

**Independent fictional-data prototype:** this is not an official Telangana Government application and has no integration with the official Prajavani portal. The implementation is present; final assignment acceptance is still subject to the verification limits in [KENPATH-IMPLEMENTATION-STATUS.md](./KENPATH-IMPLEMENTATION-STATUS.md). Nothing was pushed or deployed during this implementation.

## Problem and users

Grievance follow-up crosses departmental review, field observations, action records and final review. Paper notes and disconnected records make responsibility, pending work and supporting evidence difficult to reconstruct. PrajaSetu concentrates those handoffs in one small workflow.

| Officer                     | Main responsibility in this prototype                                                                             |
| --------------------------- | ----------------------------------------------------------------------------------------------------------------- |
| MPDO / Mandal Nodal Officer | Assign/reassign cases, monitor targets and recent activity                                                        |
| Departmental GRO            | Review assigned complaints, request enquiries, record action and submit ATRs                                      |
| Panchayat Secretary         | Record assigned field observations and attach fictional photographs/documents                                     |
| Reviewing Officer           | Compare source records with the current ATR and explicitly approve, reject proposed closure, or return for action |

Officers can hold multiple roles. Record access remains governed by administrative scope and database Row Level Security (RLS).

The [CGG project description](https://www.cgg.gov.in/it_project/prajavani-praja-bhavan-effective-grievance-redressal-system-2/) provides context for routing, officer action and ATR review. Our manual assignment controls and simplified statuses are prototype choices. See [research and assumptions](./prajasetu-project-docs/docs/RESEARCH_AND_REAL_WORLD_PROCESS.md) before treating any local procedure, authority or target date as official.

## Workflow

```mermaid
flowchart LR
  A[Registered fictional grievance] --> B[Assigned to GRO]
  B --> C[Departmental review]
  C --> D[Optional field enquiry]
  D --> E[Field observations and evidence]
  C --> F[Action in progress]
  E --> F
  F --> G[Officer saves and submits ATR]
  G --> H[Human review]
  H --> I[Approve closure]
  H --> J[Reject closure or return with reason]
  J --> F
```

Clarification, transfer and escalation follow the existing authorized rules. Field inspection is optional. Rejection means rejection of the proposed closure; it returns the grievance for more action. AI never changes status, assigns officers, submits an ATR, or makes a decision.

Already-registered synthetic grievances are the entry point. There is no citizen intake portal.

## What is implemented

- Role-specific operational dashboard sections, real counts, prioritized attention lists and navigable queues.
- Grievance reference search, status/assignment/target-date filters and pagination.
- Secretary pending, recorded-today, overdue and submitted enquiry views. **Overdue visits use the parent grievance target date**; the schema has no scheduled inspection appointments.
- Assignment, review/clarification, field enquiry, action/interim reply, ATR editing/submission, and reviewer decisions.
- A persistent case record: original complaint, actual visits, actions, attachments, ATR versions, previous decisions and timeline.
- Private image previews and document links through an authenticated endpoint that checks attachment RLS and obtains a 60-second Storage URL.
- Saved-visit evidence recovery after reload: reselect the file on the saved report to retry. Content-addressed paths and idempotent metadata linking prevent duplicate retries without overwriting evidence.
- Telugu/English UI, localized application errors and known sample categories, IST dates, and a locally hosted Telugu font.

## Where AI helps

| Stage           | Assistance                                                                           | Officer control                                                                        |
| --------------- | ------------------------------------------------------------------------------------ | -------------------------------------------------------------------------------------- |
| Initial review  | Neutral petition summary, with Telugu and English text                               | Review/edit and explicitly save separately from the original                           |
| Field enquiry   | Structure the officer's own rough notes into observations, cause and recommendations | Preview, apply, edit and submit; original notes remain in the private generation trace |
| ATR preparation | Draft from saved petition, visits, actions and evidence identifiers                  | Edit, save, then explicitly submit                                                     |
| Final review    | Flag potentially missing details and inconsistencies in the current submission       | Advisory only; reviewer opens evidence and makes the decision                          |

OpenAI requests execute on the server with structured Zod-validated output. Required source-read or trace-write failures prevent returning a generation. Missing source categories are disclosed. **AI sees evidence metadata/identifiers, not photograph or PDF contents.** An identifier is not proof of what a file shows.

Manual forms remain available when the provider is unavailable. Classification support remains a service helper and is not exposed as an officer feature. No vector database, external search or autonomous workflow tools are used.

## Architecture and technical decisions

| Layer               | Choice and reason                                                                                                                      |
| ------------------- | -------------------------------------------------------------------------------------------------------------------------------------- |
| Application         | Next.js 16 App Router, React and strict TypeScript; one modular application keeps the workflow small                                   |
| UI                  | Tailwind CSS, existing shadcn/Base UI components, Telugu-first rendering and mobile cards                                              |
| Authentication/data | Supabase Auth, PostgreSQL and authenticated server/browser clients                                                                     |
| Authorization       | Server guards plus RLS; workflow-critical table writes reserved for validated transactional RPCs                                       |
| Work queues         | A PostgreSQL `security_invoker` view preserves underlying RLS and computes current-draft/review timestamps                             |
| Storage             | Existing private `grievance-evidence` bucket; ownership/parent/object metadata checked on linking                                      |
| AI                  | Official OpenAI SDK, structured schemas, server-side source gathering, private trace metadata                                          |
| Integrity           | Atomic history events, one active ATR draft, optimistic draft/submission versions, current unreviewed ATR checks                       |
| Tests               | Vitest/Testing Library, HTTP-handler tests, PostgreSQL role fixtures, Playwright desktop/mobile smoke and opt-in local officer journey |

The normal web application does not need a service-role key. That privileged key is for explicitly invoked setup/test scripts only. Uploaded evidence stays immutable through the existing Storage policies; this change does not make the bucket public.

Noto Sans Telugu is bundled in [src/app/fonts](./src/app/fonts) under the included SIL Open Font License. [Upstream source](https://github.com/google/fonts/tree/main/ofl/notosanstelugu). Production builds do not fetch Google Fonts.

## Run locally

Prerequisites: Node.js 22+, npm, and a **disposable Supabase instance** for development. OpenAI is optional.

```powershell
npm install
Copy-Item .env.example .env.local
# Configure .env.local for your chosen development instance.
npm run dev
```

Open http://localhost:3000. Without Supabase configuration the login shows a setup notice and does not fabricate a session.

| Environment variable                   | Purpose                                              |
| -------------------------------------- | ---------------------------------------------------- |
| `NEXT_PUBLIC_APP_URL`                  | Local application URL                                |
| `NEXT_PUBLIC_SUPABASE_URL`             | Supabase URL; browser-visible                        |
| `NEXT_PUBLIC_SUPABASE_PUBLISHABLE_KEY` | Publishable/anon key; RLS still enforces access      |
| `SUPABASE_SERVICE_ROLE_KEY`            | Privileged setup scripts only; never browser-visible |
| `OPENAI_API_KEY`                       | Optional server-side provider credential             |
| `OPENAI_MODEL`                         | Model override; existing default is `gpt-4o-mini`    |

Keep `.env.local` and `users.txt` private. They are ignored and excluded from delivery artifacts.

### Database and fictional accounts

1. Apply numbered migrations **0001–0016 in order** to the development instance, then `supabase/seed.sql`. The application now requires migration 0016.
2. For a fresh local Supabase stack, initialize/start it in a separate disposable checkout and use `supabase db reset --local`. Verify its URL before running any mutating setup command.
3. `npm run db:bundle` regenerates `supabase/apply_all.sql` for a **fresh installation only**; it does not connect to a database. Do not rerun the full bundle against an existing installation.
4. Existing databases receive only unapplied migrations. Before 0016, inspect duplicate draft ATRs/storage paths; its unique indexes intentionally fail rather than silently deleting records.
5. `npm run db:verify` checks table reachability and the version-16 RPC. It does not independently prove effective grants or RLS correctness.
6. On the selected fictional-data instance, run `npm run demo:accounts`, then `npm run demo:grievances`. The first prints generated passwords for newly created accounts; it does not reset existing passwords.

| Fictional account               | Role                |
| ------------------------------- | ------------------- |
| `mpdo.demo@prajasetu.test`      | MPDO                |
| `gro.demo@prajasetu.test`       | Departmental GRO    |
| `secretary.demo@prajasetu.test` | Panchayat Secretary |
| `reviewer.demo@prajasetu.test`  | Reviewer            |

No reusable password is committed. Seeded `DEMO-KP-SUCCESS`, `DEMO-KP-RETURN` and `DEMO-KP-REJECT` cases start registered; existing references are skipped, never reset. Follow [KENPATH-DEMO-GUIDE.md](./KENPATH-DEMO-GUIDE.md).

## Testing

```powershell
npm run lint
npm run typecheck
npm run test -- --maxWorkers=1
npm run build
npx playwright install chromium
npm run test:e2e -- --workers=1 --reporter=list
```

Alternatively use an installed supported browser with `PLAYWRIGHT_CHANNEL=msedge` or `chrome`. Set `PORT` to an unused local port when another server is running.

- Unit/handler tests cover source-loading failures, AI advisory behavior, localization, queue parsing, stale-editor protection, signed-evidence authorization and retry paths.
- [tests/database/README.md](./tests/database/README.md) explains disposable PostgreSQL tests and their limits. Stand-ins do not reproduce signed JWTs, PostgREST or the Storage service.
- The full officer browser test is opt-in and refuses non-loopback Supabase URLs. It requires a separately configured local stack; missing infrastructure causes an explicit skip, not a passed workflow.
- See [implementation status](./KENPATH-IMPLEMENTATION-STATUS.md) for results actually obtained in this session.

## Impact measurement plan

These are **proposed pilot measurements, not achieved results**. Compare similar fictional/anonymized tasks before and after introducing the tool; then validate with actual Telugu-speaking officers.

| Metric                        | Definition and method                                                                                             | Expected mechanism                      |
| ----------------------------- | ----------------------------------------------------------------------------------------------------------------- | --------------------------------------- |
| Assignment delay              | Registration to first confirmed assignment; median and upper percentiles                                          | Visible unassigned queue                |
| ATR preparation effort        | Observed active drafting/editing time for comparable tasks, including AI corrections                              | Less repeated transcription             |
| Evidence completeness         | Reviewed cases meeting an agreed evidence checklist / applicable cases; do not require photos for every grievance | Structured source collection and review |
| Pending review duration       | Current submitted ATR timestamp to decision; compare age distribution and backlog                                 | Oldest-first review queue               |
| Overdue proportion            | Active cases beyond a verified applicable target / active cases with targets                                      | Earlier follow-up from attention lists  |
| Workload visibility/usability | Officer task completion, navigation errors and ability to identify the next task on a phone                       | Role-specific Telugu queues             |

Separate returns for missing information from returns for unresolved substantive work. Do not count transfers/escalations as successful resolutions. Audit timestamps alone do not measure active drafting effort.

## Known limits and handoff

Actual Supabase Auth/PostgREST/Storage integration, simultaneous transaction interleavings, real provider output quality, native Telugu review and authenticated responsive journeys require further verification. Source/history reads are paginated; the prototype field queue assembles authorized records server-side and would need database-side aggregation for large deployments.

Recovery retains the saved report, not browser File bytes: after reload the officer reselects the same file. Old orphan objects or previously malformed metadata are not automatically repaired. AI draft limits and provider rate limits remain relevant; manual operation is supported. This is not a full offline synchronization system.

A public live URL, external repository access and hiring-team credentials have not been validated. Deployment is intentionally not performed in this task. Before submission, verify an isolated Supabase stack, the full fictional journey and live access; use the documented checklist. The optional walkthrough video remains a separate handoff task.
