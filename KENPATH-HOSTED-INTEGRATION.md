# Hosted Supabase demo verification

Use the approved Supabase demo project with fictional data. This can be the configured app project when it serves only as a demo. Keep the Next.js test app bound to loopback. The test runner uses the test project’s publishable key for the browser and its secret or legacy service-role key for fixture setup in Node. The Next.js child process receives an empty service-role key and an empty OpenAI key.

## Review before confirmation

1. Verify the project ref and demo designation. If a separate production project exists, compare its ref. Match the database connection to the approved demo project. The direct database host includes the project ref. For a shared Supabase pooler, the database username includes it. Use the project’s direct database endpoint or session pooler with TLS.
2. Run `tests/database/hosted-test-preflight.sql` over that dedicated database connection. It starts a read-only transaction and reports counts for Auth users, Storage, and public tables, plus public object names and recorded migration versions. Review any existing rows or objects with the project owner. Proceed only when the target contains no real data and the scope of existing fixtures or schema is understood.
3. Compare the remote migration history with the numbered files in `supabase/migrations`. If the project has schema objects with no tracked history, inspect that difference before applying anything. Migration 0016 adds unique indexes to active ATR drafts and attachment paths. Its preflight counts reveal duplicates. Migration 0009 grants privileges across the public schema, and 0016 revokes public and anonymous execution across that schema, so unrelated public objects require review before proceeding.
4. Preview the pending migration plan using Supabase CLI 3.7.0 with the exact test database as the explicit remote target. Review whether the reference seed is needed. Obtain confirmation for the identified project and the pending versions before applying. Use the numbered migrations to preserve history. `supabase/apply_all.sql` is a generated bootstrap bundle for a fresh schema. It does not register individual migrations with the CLI. [Supabase CLI migration commands](https://supabase.com/docs/reference/cli/supabase-status)

## Run after confirmation and migration verification

Load these variables from the dedicated project’s existing secret storage or an ignored workspace file. Verify migration 0016 and the two fictional GPs from `supabase/seed.sql` before starting the tests.

| Variable                       | Value                                                                  |
| ------------------------------ | ---------------------------------------------------------------------- |
| `KENPATH_E2E_HOSTED`           | `1`                                                                    |
| `KENPATH_APPROVED_TEST_REF`    | Exact confirmed test project ref                                       |
| `KENPATH_TEST_SUPABASE_URL`    | `https://<confirmed-test-ref>.supabase.co`                             |
| `KENPATH_TEST_PUBLISHABLE_KEY` | Test publishable or legacy anon key                                    |
| `KENPATH_TEST_SERVICE_KEY`     | Test secret or legacy service-role key, used by the fixture runner     |
| `PORT`                         | Available local app port, such as `3112`                               |
| `PLAYWRIGHT_BASE_URL`          | Loopback origin on the same port, such as `http://127.0.0.1:3112`      |
| `PLAYWRIGHT_CHANNEL`           | `msedge` if using installed Edge, or use installed Playwright Chromium |

Run `npm run test:e2e -- --workers=1 --reporter=list`. The officer suite creates unique fictional accounts and cases for each browser project and leaves them in the dedicated project for inspection. It exercises real officer sign-in, allowed and denied PostgREST reads, same-GP assignment restrictions, cross-GP record visibility, failed Storage upload, interruption after upload, reload and retry, download, ATR return and rejection, and final approval. OpenAI is deliberately unavailable, so the ATR and review manual paths are exercised.

The earlier named demo scripts are for the local stack. In hosted mode, the officer suite provisions its own fixtures. Review the browser results before recording any of the hosted checks as passed.

## Verified on the configured demo project

Project `ajapjafzkaqzprnsdjyd` returned four known demo Auth accounts, four profiles belonging to those accounts, and four grievances with `reference_type = 'demo_synthetic'` and source `demo_seed`. The single evidence bucket was private and its root listing was empty. The project owner identified this configured project as the demo.

All four existing officer accounts signed in with Supabase Auth and passed `getUser()` and profile checks. Authenticated PostgREST queries matched the expected visibility for the data present. MPDO, secretary, and reviewer saw four grievances each. The GRO saw three. There was no existing case for the secretary to use as a cross-GP denial fixture. Each verification session was signed out locally after its checks.

The hosted API exposed the old ATR submission signature with `p_atr_report_id` alone. The schema-version RPC, versioned draft function, transactional evidence function and other new 0016 functions were absent from its API schema. A database connection or SQL Editor is still needed to distinguish an unapplied migration from untracked or partially applied SQL. No hosted migration or fixture creation was performed in this checkpoint. The full officer journeys and Storage HTTP workflow remain unverified.

Local checks passed for lint, TypeScript, discovery of both browser projects in hosted mode, and rejection of a mismatched project ref or a secret supplied as the browser key. Browser discovery used placeholder configuration and did not connect to a project. The read-only preflight script ran successfully before and after applying the repository migrations and seed in scratch PostgreSQL with Supabase stand-ins. It has yet to run on the hosted demo database.
