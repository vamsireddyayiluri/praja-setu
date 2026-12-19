# PrajaSetu production-readiness audit

Date: 19 December 2026  
Scope: current `ui-ux-upgrade` working tree, the supplied UI/UX transformation brief and project documentation. This is a static code and migration review, supplemented by the build, lint, typecheck and tests reported in the preceding implementation turn. No live Supabase permissions, storage, deployment configuration, authenticated browser flows, load tests, or native-language reviews were performed for this audit.

## Decision

**Not production ready.** The checked-in migrations expose workflow and audit-integrity risks that must be corrected and verified against the deployed database before processing real grievances. Important requirements for role-specific work queues, listing, fieldwork, review, localization and accessibility remain incomplete. The repository itself identifies the application as a prototype.

## Release blockers

1. **Critical — workflow rules can be bypassed via the database API.** `supabase/migrations/0009_grants.sql:26` grants authenticated users execution on public functions; `0010_workflow_functions.sql:30` defines `update_grievance_status` as `SECURITY DEFINER`. The function checks grievance access, no-op changes and reopening a closed grievance, but does not enforce the per-transition role matrix or required fields. The Next.js transition route enforces those rules, but a user with Supabase access can call the RPC directly. For example, an authenticated user with grievance access could request `closed` without a submitted ATR and reviewer approval. Move the authoritative transition and actor checks into a transactional database boundary and restrict grants; test direct RPC calls for every role and transition against the deployed migration set.

2. **Critical — direct table policies permit workflow and audit bypass.** `0009_grants.sql:22` grants table writes, while `0007_functions_and_rls.sql:170` allows anyone with grievance access to update a field enquiry. The same migration allows direct insert of review decisions (`:232`) and activity logs (`:254`); the latter does not constrain `actor_id` or event content. These paths can create misleading history or mutate enquiry state without the dedicated workflow functions. Review all write policies and grants, require role-, record- and field-specific checks, and limit workflow/audit writes to validated transactional functions. Verify the resulting effective grants and policies in Supabase.

3. **High — evidence integrity and recovery are incomplete.** The attachments table has a polymorphic `entity_id` without a foreign key or validation tying the entity and storage path to the supplied grievance (`0006_attachments_activity_ai.sql:13`; `src/services/attachment.service.ts:25`). An authorized user can submit inconsistent metadata through the attachment endpoint. The visit is committed before evidence upload (`src/features/field-enquiries/components/field-visit-form.tsx:67`); an upload failure leaves a submitted visit, and retry state exists only in memory. An ambiguous metadata response can also cause a duplicate metadata insert. Validate entity ownership and object existence server-side, make completion/retry idempotent, and provide a recoverable evidence flow after reload. The current in-session retry only prevents repeating a visit when its ID was received.

4. **High — ATR submission can send stale content.** `src/features/atr/components/atr-draft-form.tsx:102` submits the previously saved ATR ID without first saving or checking whether the current editor fields have changed. An officer can edit a saved draft and submit the earlier version. Save atomically before submitting, or block submission until the current edits are saved; cover this with an interaction test.

5. **High — no end-to-end evidence for real authorization and workflows.** `tests/e2e/health.spec.ts` covers only health and login rendering. Existing tests do not demonstrate the complete assignment, field visit, evidence, ATR and review paths, direct Supabase API bypass attempts, role/scope isolation, concurrency or recovery. Run these against an isolated Supabase instance using fictional records and all supported roles, including multi-role and inactive users.

## Requirements coverage

| Area | Assessment | Evidence and missing work |
| --- | --- | --- |
| Foundation and shell | Partial | Existing UI primitives, Telugu font, role labels, focus styling and a responsive shell exist. Navigation lacks the requested role-specific queues, filtered links and field secretary profile/submitted views. |
| Dashboards | Not met | `src/app/(dashboard)/dashboard/page.tsx` shows a single count, not the four role-specific workspaces, attention lists or review queue. |
| Grievance listing | Not met | `src/app/(dashboard)/grievances/page.tsx:41` limits results to 50 without pagination, search, filters or due sorting. Additional matching records are inaccessible through this list. Mobile cards exist. |
| Grievance detail | Partial | Original complaint, assignment, forms, history, status and a basic next-action message exist. The requested workflow tracker, structured tabs, complete evidence and field findings, and comprehensive context-sensitive actions are absent. |
| Fieldwork | Partial | Assigned enquiries and visit submission exist; the form is not a guided review-and-submit flow and has no durable upload recovery or post-submit success confirmation. |
| ATR review | Partial | Review decisions and ATR text are available, but there is no dedicated queue or workspace bringing together source findings, evidence and history. |
| Telugu and English | Partial | Known statuses and some dates are localized, but category values and several validation/API errors remain English. `src/i18n/locale-context.tsx` changes client state and cookie without refreshing server-rendered pages, so a language change may leave the current screen mixed-language until navigation or refresh. Native Telugu review remains outstanding. |
| Accessibility and responsive | Unverified / partial | Semantic controls, focus styles and mobile cards exist; no authenticated device, keyboard, screen-reader or contrast audit was performed. The language buttons are 28px high (`src/components/common/language-toggle.tsx`), below the requested approximate 44px touch target. |
| AI governance | Partial | Prompts require grounding and human review. `src/services/ai-assist.service.ts` ignores errors while fetching field enquiries, visits and action records, potentially producing a draft from incomplete data without signalling the read failure; it also logs and continues if trace recording fails. Validate error handling, traceability and privacy/provider arrangements before real-data use. |
| Operations and deployment | Unverified | Repository checks cannot establish production secrets management, backups/restore, monitoring, incident response, rate limiting, retention, deployed schema parity or recovery objectives. The README is stale about implemented workflow and migrations. |

## Recommended release sequence

1. Fix direct RPC and table-policy bypasses and audit integrity; independently test them using real database roles in an isolated environment.
2. Fix ATR unsaved-edit submission and evidence ownership, idempotency and recovery; add meaningful failure and concurrency tests.
3. Complete the requested role-specific navigation, queues, listing, detail, fieldwork, review and bilingual interaction flows.
4. Exercise complete workflows and RLS/Storage access with synthetic records, including denied operations, multiple roles and failure recovery. Test mobile, tablet, desktop, keyboard and assistive technology; obtain native Telugu review.
5. Verify deployed migrations and production operational controls, backup restoration, observability and data-handling approvals before a release decision.

## Verification already available

The preceding implementation turn reported a successful production build, lint, standalone typecheck and 29 Vitest tests after rerunning with one worker. Those results establish that the current code compiled and the existing automated tests passed at that point; they do not establish the production properties listed above. This audit made no database writes and did not independently exercise a live Supabase instance.
