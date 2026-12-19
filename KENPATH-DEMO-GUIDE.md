# PrajaSetu fictional demonstration guide

This guide describes the implemented journey and the acceptance checks to perform. It is not a claim that the hosted integrations or all browser steps have been verified. See `KENPATH-IMPLEMENTATION-STATUS.md` for actual evidence. Use only fictional records and documents.

## Preparation

1. Use a separate disposable Supabase instance with migrations 0001–0016 and `seed.sql`. Configure the local app for it. Do not apply test stand-ins to Supabase.
2. Run `npm run db:verify`, `npm run demo:accounts`, and `npm run demo:grievances` against that chosen instance. Account generation prints credentials only for new users. Existing passwords and cases are preserved.
3. Keep credentials privately. Open separate browser profiles/contexts for MPDO, GRO, secretary and reviewer. Select Telugu by default; use EN when following the English labels below.
4. Prepare a clearly fictional PNG/JPEG or PDF under 10 MB. Do not upload citizen documents. Generated target dates are demonstration targets, not a statutory SLA.
5. Confirm `/api/health` loads. Its configuration booleans do not prove that the database or AI provider works.

## Successful closure: DEMO-KP-SUCCESS

| Step | Officer and action                                                                                   | Expected result                                                                                      |
| ---- | ---------------------------------------------------------------------------------------------------- | ---------------------------------------------------------------------------------------------------- |
| 1    | MPDO opens Pending assignments and the reference                                                     | Original Telugu complaint and unassigned status visible                                              |
| 2    | Select the fictional Departmental GRO and appropriate seeded department; Assign                      | Assigned status and authenticated assignment event                                                   |
| 3    | GRO opens the assigned case, optionally generates/edits/saves a petition summary, then starts review | Original petition unchanged; review status recorded                                                  |
| 4    | GRO assigns an optional enquiry to the fictional secretary                                           | New field-enquiry record and timeline event                                                          |
| 5    | Secretary opens Pending field visits on a phone                                                      | Relevant complaint, instructions and observation form                                                |
| 6    | Enter rough notes; structure with AI if available; inspect the preview and Apply to form and edit    | Suggestions remain editable; no automatic report submission                                          |
| 7    | Record actual fictional observations, select evidence and Submit report                              | Saved visit, action stage, linked evidence and history                                               |
| 8    | GRO opens the case and records the fictional departmental action                                     | Persistent action record and shared timeline event                                                   |
| 9    | Generate an ATR draft from saved records; inspect/edit all sections, Save draft, then Submit ATR     | Saved-version check; current submitted ATR awaits review                                             |
| 10   | Reviewer opens ATRs awaiting review                                                                  | Original complaint, actual findings/actions, file links/previews, ATR and earlier decisions together |
| 11   | Run the advisory completeness check; open the actual evidence                                        | Source counts and gaps; AI explicitly does not inspect file contents                                 |
| 12   | Reviewer chooses Approve proposed closure and confirms                                               | Closed grievance, retained sources/evidence and decision history                                     |

Example fictional observations: `కాలువలో పూడిక పేరుకుపోయింది. శుభ్రపరచడం అవసరం.` Example action after the fictional work: `పూడిక తొలగించాం. నీటి ప్రవాహాన్ని పరిశీలించాం.` These are demo inputs, not real inspection claims.

## Return and resubmission: DEMO-KP-RETURN

Follow the same preparation and submission path. Reviewer selects Return for further action. Attempt confirmation without a reason: expect a validation failure and unchanged state. Enter a fictional reason such as downstream pooling needs verification, then confirm.

The grievance becomes `returned_for_action`, not closed. GRO records additional verified action, creates/saves a new ATR and resubmits. Reviewer compares the new report and earlier return reason before deciding. Earlier ATRs and evidence remain visible. Attempting to review the old ATR ID while the new one is pending must fail.

## Rejected closure: DEMO-KP-REJECT

After submission, reviewer chooses Reject proposed closure with a reason that the recorded action does not address the original complaint. The grievance returns for action and stays open. The history distinguishes rejection from an ordinary return. A second decision on the same submission must fail.

## Failure and recovery checks

- **AI unavailable:** in the isolated local test configuration, leave `OPENAI_API_KEY` empty. Try each assistance button, confirm a localized failure, then finish through manual observations/ATR fields and an explicit reviewer decision.
- **Evidence interrupted:** save a report and interrupt/fail the upload. Reload and use Add or retry evidence on the saved visit. Reselect the same file. Verify one attachment and one evidence event; do not submit the visit again.
- **Ambiguous response:** if visit submission status is unknown, reopen the page before retrying. The database returns an existing matching submission instead of duplicating it.
- **Stale editor:** open the same draft twice. Save in one session. A save/submission using the older timestamp must be rejected; reload and review the current content. No client-only button state substitutes for this check.
- **Unauthorized access:** use a secretary to attempt reviewer mutation, an unassigned/out-of-scope role to read another record, and an unauthenticated evidence link. Expect denial without a signed URL.
- **Deadline:** an overdue target should elevate attention but must never auto-close a grievance. A visit's overdue label refers to the grievance target, not a scheduled appointment.
- **After closure:** authorized reviewer still opens findings, actions, evidence, ATR versions and history.
- **Pagination:** prepare more than 20 authorized matching cases in a disposable fixture and ensure the next page and reference search reach later cases.
- **Phone/desktop:** check long Telugu text, labels, focus, image preview, validation, language persistence, no horizontal overflow and 44px controls. Native Telugu terminology still needs human review.

## Opt-in actual Supabase browser test

Use the [local integration guide](./KENPATH-LOCAL-INTEGRATION.md) to prepare a fresh, uniquely named Supabase project, apply migrations and seed fictional data. It uses a separate work directory and preserves any existing local volumes or databases. Supabase provides its own Auth and Storage schemas.

Set these variables in the test shell (use the values printed by that local stack; do not put secrets in committed files):

```powershell
$env:KENPATH_E2E_LOCAL = '1'
$env:KENPATH_TEST_SUPABASE_URL = 'http://127.0.0.1:54321'
$env:KENPATH_TEST_PUBLISHABLE_KEY = '<local publishable/anon key>'
$env:KENPATH_TEST_SERVICE_KEY = '<local service-role key>'
$env:PORT = '3108'
# Optional if using the installed browser instead of Playwright's download:
$env:PLAYWRIGHT_CHANNEL = 'msedge'
npm run test:e2e -- --workers=1 --reporter=list
```

The configuration requires the loopback fixture API and app, rebuilds the app with the local public credentials, and disables OpenAI to exercise the manual workflow. The server starts on loopback. The tests create unique fictional records, use real login cookies and APIs, retrieve the fixture image through Storage, and exercise evidence recovery, return, rejection, resubmission, and approval. Fixtures remain in the dedicated project for inspection. Check the browser result for each project and verify live model output separately.

## Submission package after verification

The eventual email needs an accessible GitHub link, a public live URL and tested fictional officer credentials. Include the README, this guide and current limitations. Optionally record a short Telugu-first walkthrough. This task does not push, deploy, publish credentials or send email.
