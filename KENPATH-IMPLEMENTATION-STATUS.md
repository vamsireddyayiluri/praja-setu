# Kenpath implementation status

Date: 19 December 2026. Scope: this local checkout; earlier user changes preserved. **Not declared assignment-complete.** The application features are implemented, but actual Supabase/Auth/Storage journeys, provider quality, native-language review and external submission access still need verification. No push, deployment or hosted migration was performed.

## Implementation delivered

### Hosted demo verification checkpoint

The project owner identified the configured Supabase project `ajapjafzkaqzprnsdjyd` as the demo. API inventory found four known fictional officers, four grievances marked synthetic, and one private evidence bucket with an empty root listing. Existing demo accounts for MPDO, GRO, secretary, and reviewer all passed real Auth login, verified identity and profile checks, and signed-session PostgREST visibility. MPDO, secretary, and reviewer saw four cases each, and the GRO saw three, matching the configured scopes. The inventory contains no unassigned cross-GP denial fixture.

The hosted schema exposed the old one-argument ATR RPC and lacked the new 0016 workflow RPCs. The browser tests have an explicit hosted mode for the approved demo ref, with service credentials restricted to fixture setup and the app on loopback. They still require database migration history, a reviewed and confirmed apply plan, and version 16 on the target. No hosted migrations or fixture creation ran. Cross-GP and same-GP enforcement, Storage uploads and signing, interrupted upload recovery, reviewer decisions, and AI fallback remain unverified end to end. See the [hosted verification guide](./KENPATH-HOSTED-INTEGRATION.md).

### Phase 2 verification checkpoint

Phase 2 is blocked at Docker’s Linux engine. Docker Desktop logged `DockerDesktop/Wsl/CommandTimedOut` for `wsl.exe -l -v --all`. The approved WSL shutdown and Docker relaunch did not restore it. Shutdown and enumeration timed out, and Windows returned `OpenService FAILED 5` when the shell attempted a graceful WSL service restart. Supabase CLI 3.7.0 accepted the isolated project configuration and then received HTTP 500 from Docker while inspecting the new database container. The chosen API and PostgreSQL ports did not have listeners.

| Check | Phase 2 result |
| --- | --- |
| Migration 0016 review | Reviewed transaction boundaries, replacement ATR signature, version and review checks, privileges, queue RLS, and Storage metadata assumptions before the isolated run. |
| Fresh PostgreSQL 18 rehearsal | Applied 0001–0016 and the fictional reference seed. Schema version 16 returned one mandal, two panchayats and two departments. Both SQL suites passed, including 847 role/status cases and the evidence/ATR integrity cases. The test used simulated Supabase claims and Storage records. |
| Application checks | ESLint, TypeScript, production build, and 47 tests across 12 files passed. |
| Browser smoke | Eight checks passed in Edge across desktop and mobile viewports using a local Next.js process. Both authenticated journeys were explicitly skipped. |
| Real Supabase integration | Live PostgreSQL in Supabase, Auth, PostgREST, Storage, named demo cases and accounts, and the complete browser journey did not run. Real AI provider output was outside the fallback test. |

The test now covers both browser projects when enabled. It includes real file upload with a forced metadata-link interruption, retry after reload, one evidence event, cross-scope denial, returned and rejected reports, stale review denial, approval, and the AI-unavailable manual path. These assertions are prepared and remain unverified against actual Supabase. The [local integration guide](./KENPATH-LOCAL-INTEGRATION.md) records the commands and expected boundaries. Phase 2 touched only new test resources. Existing Docker volumes, existing databases, and the hosted backend were preserved.

### Feature coverage from the implementation phase

| Requirement                          | Existing implementation                      | Changes in this task                                                                                                                                | Verification / limitation                                                                                                                             |
| ------------------------------------ | -------------------------------------------- | --------------------------------------------------------------------------------------------------------------------------------------------------- | ----------------------------------------------------------------------------------------------------------------------------------------------------- |
| Role-specific actionable dashboards  | One total count                              | Four role sections, exact counts, attention/recent activity, target-date queues, secretary pending/today/overdue/submitted views                    | Typechecked; actual signed-role browser counts require a local Supabase stack                                                                         |
| Reachable pending applications       | Latest 50 records                            | Reference search, status/mine/queue filters, stable pagination, oldest review/current draft view                                                    | Queue/source unit checks; SQL RLS view checks                                                                                                         |
| Complete reviewer workspace          | Original petition and current ATR text       | Persistent visits, actions, photos/documents, ATR versions and earlier decisions beside history                                                     | Source loader fails closed; authenticated full-page verification still outstanding                                                                    |
| Secure evidence viewing              | Upload only                                  | Authenticated RLS lookup, path consistency and 60-second signing; lazy private image previews                                                       | Handler allow/deny tests and SQL Storage policy reads; actual Storage HTTP signing unverified                                                         |
| Field and review AI                  | Existing helper definitions                  | Assigned-officer notes endpoint, editable preview/apply UI; scoped current-ATR completeness endpoint and advisory checklist                         | UI advisory/manual-fallback tests; real provider output not tested                                                                                    |
| Source traceability                  | Summary/draft trace counts                   | Paginated source loading, saved record IDs/version, original rough notes in private trace, verified evidence IDs                                    | Source failure and trace failure tests; AI sees file metadata only                                                                                    |
| Shared history                       | Major transition events                      | Transactional action/interim-reply, evidence and ATR-creation events; source/history remains visible after status changes                           | SQL assertions for actor/event counts and return/resubmission/approval                                                                                |
| Human final call and write integrity | UI guards plus several direct-write policies | Revoke critical direct writes, scope-aware RPCs, current unreviewed ATR checks, one active draft, optimistic save/submission checks                 | 847 role/status combinations plus new SQL workflow/integrity checks in standalone PostgreSQL; signed JWT and simultaneous HTTP concurrency unverified |
| Evidence recovery                    | In-memory retry state                        | Persistent upload controls on saved visits, content-derived immutable object paths, idempotent linking with parent/object/owner metadata validation | Retry unit tests and SQL dedup/parent/metadata tests; real disconnect recovery still needs Storage service validation                                 |
| Telugu and IST usability             | Telugu default and English toggle            | Known category/error localization, larger controls, localized record labels, field assistance, local licensed Telugu typography                     | Local build works without Google font fetch; native Telugu and authenticated responsive review outstanding                                            |
| Documentation and impact             | Stale foundation README                      | Current README, fictional demo guide, proposed measurement plan, reproducible migration bundle                                                      | Documentation distinguishes hypotheses from measured results                                                                                          |
| Deployment/submission                | Instructions only                            | No push/deploy, as requested; patch and ZIP prepared for review                                                                                     | Public URL, remote repository access and test credentials not validated                                                                               |

## Database changes and rollout implications

`0016_workflow_integrity.sql` is forward-only. It does not rewrite historical grievances, delete duplicate records or widen Storage access. It reserves workflow-critical writes for checked transactional functions, adds history triggers, version checks and a `security_invoker` queue view. Existing migration 0015 remains a prerequisite.

The app requires 0016; a configured backend still on 0014/0015 will not support the new queue/RPC calls. Apply and verify on an isolated Supabase stack before any future rollout. Unique indexes intentionally refuse existing duplicate active drafts or storage paths: review those records rather than silently dropping data. ATR/review verification scripts now use the versioned RPCs; they were syntax-checked but not run against the configured hosted backend. Prefer the isolated SQL suites and opt-in browser test for reproducible acceptance.

`npm run db:bundle` reproduces the fresh-install bundle, and `db:verify` checks reachability plus schema-version 16. The version marker is not an independent effective-policy audit. Runtime operations use officer sessions, not the service-role key.

## Checks actually run

| Check                                         | Result                                                                                                                                      |
| --------------------------------------------- | ------------------------------------------------------------------------------------------------------------------------------------------- |
| ESLint                                        | Passed on final application/test sources                                                                                                    |
| TypeScript                                    | Passed                                                                                                                                      |
| Vitest unit and integration/handler suites    | 47 passed across 12 files; the two evidence-retry tests also passed after the final SDK-compatible object-existence adjustment              |
| Production build                              | Passed with bundled Noto Sans Telugu; no Google Fonts fetch                                                                                 |
| Numbered SQL migrations                       | 0001–0016 applied from scratch to a disposable PostgreSQL 18 cluster                                                                        |
| SQL authorization/workflow                    | 847 role/status combinations, required-field and missing-subject cases, dedicated happy path and new integrity suite passed                 |
| Browser smoke                                 | 8 passed in installed Edge: desktop and mobile login, language persistence, touch target/overflow and unauthenticated API/evidence denial   |
| Actual local Supabase officer browser journey | 2 project entries explicitly skipped because no isolated Supabase stack was configured                                                      |
| Setup/verification scripts                    | Updated ATR/review scripts syntax-checked; hosted fixture scripts not executed                                                              |
| Screenshots                                   | `deliverables/kenpath-screenshots/desktop-login.png` and `mobile-login.png`; mobile image inspected for clipping and Telugu glyph rendering |

SQL stand-ins use real PostgreSQL roles/RLS but simulate claims and object metadata. They do not verify signed JWTs, PostgREST, actual file storage, simultaneous requests or the deployed policy set. Sequential stale-version checks are not a concurrency stress test.

The pinned Playwright browser was absent, so the successful run used the installed Edge channel. The Windows sandbox required stopping only that run's test server for shutdown; the runner then exited successfully with 8 passed / 2 skipped. No existing development server was stopped. Docker's elevated status probe did not respond within 10 seconds; no Docker reset or container removal was attempted in this task. Temporary PostgreSQL test clusters were stopped and removed.

Earlier production-readiness reports are historical. A passing build and public smoke tests do not establish a complete authenticated workflow.

## Remaining acceptance checks

1. Provision a responsive disposable local Supabase stack and run the opted-in actual signed-session browser journey, cross-scope API tests, Storage signing/upload recovery and simultaneous update cases. No migration was applied to the configured hosted backend.
2. Exercise real OpenAI generations in Telugu, confirm grounding and corrections with a fluent reviewer, and verify the provider's applicable data-handling configuration before real data.
3. Review authenticated dashboards/forms/evidence on phone and desktop, keyboard and assistive technology. Public login checks do not establish the complete authenticated UX.
4. Verify hiring-team repository access, public deployment and fictional login credentials in a future authorized submission step. Deployment is intentionally excluded here.

The schema has no scheduled visit appointment: today's visits means recorded-today, and overdue visits means pending enquiries whose parent grievance target has passed. This is explicitly labelled. Impact metrics are proposed; no productivity gains or real grievance resolutions are claimed.

## Artifact scope

The patch and ZIP are incremental changes relative to the starting working tree for this task, which already contained user edits and earlier remediation files. They exclude credentials, environment files, dependencies and build output. Preserve the starting tree when applying the patch; it is not a replacement repository or a patch against an unrelated clean branch.
