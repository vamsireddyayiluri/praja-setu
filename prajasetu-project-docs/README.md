# PrajaSetu -- ప్రజాసేతు

**Mandal Prajavani Field Action & Monitoring Workspace**

PrajaSetu is a Telugu-first prototype for helping Mandal-level
government officers and Gram Panchayat personnel manage the work that
follows an already-registered Prajavani grievance. The initial
demonstration focuses on village Gram Panchayat sanitation and drainage
complaints.

> **Prototype notice:** PrajaSetu is an independent demonstration
> project. It is not an official Government of Telangana application, is
> not endorsed by the Government, and is not integrated with the
> official Prajavani portal. All demonstration records and credentials
> must be fictional.

## 1. Problem

A grievance may require departmental review, clarification, a field
enquiry, coordination with another authority, corrective action and an
Action Taken Report (ATR). These activities involve multiple people and
records. Officers need a clear view of responsibility, progress,
evidence, outstanding work and the history of decisions.

Prajavani already provides grievance registration, routing, tracking and
ATR-related capabilities. PrajaSetu is therefore designed as a
complementary officer-side work companion, not as a replacement
grievance portal.

## 2. Initial scope

The MVP focuses on grievances concerning:

-   Blocked village drains.
-   Accumulated silt or waste affecting drainage.
-   Damaged village drainage infrastructure.
-   Drainage issues that require jurisdiction checks or referral to
    another authority.

The selected scenario is deliberately narrow. It is based on the Gram
Panchayat's statutory sanitation and drain-maintenance responsibilities,
while recognising that ownership and technical jurisdiction must be
checked for each asset.

## 3. Target users

-   **MPDO / Mandal Prajavani Nodal Officer:** Mandal-level monitoring,
    coordination and assignment oversight.
-   **Departmental Grievance Redressal Officer (GRO):** Reviews assigned
    grievances, coordinates action and submits ATRs.
-   **Panchayat Secretary:** Supports village-level sanitation
    supervision, field observations and work records.
-   **Monitoring / Reviewing Officer:** Reviews submitted ATRs and
    records a decision within their authorised scope.

These are application roles for the prototype. Actual delegations and
user combinations must be configured according to applicable government
orders and local arrangements.

## 4. What the application does

-   Shows a dashboard of pending work, assigned grievances and ATRs
    awaiting review.
-   Lists and filters grievance records.
-   Displays the original petition, structured summary, assignment,
    evidence and history.
-   Supports clarification requests and optional field enquiries.
-   Records field observations and departmental action.
-   Assists with Telugu summaries and ATR drafts using AI.
-   Allows an authorised reviewer to approve a proposed closure, reject
    the proposed closure or return it for further action.
-   Preserves a chronological activity history.

## 5. Workflow overview

1.  **Grievance received:** Capture the existing Prajavani reference and
    original petition. Clearly distinguish official references from
    synthetic demo IDs.
2.  **Departmental review and assignment:** Confirm the responsible
    department and GRO. Do not assume the Gram Panchayat owns every
    drain.
3.  **Next action selected:** Request clarification, initiate a field
    enquiry, begin departmental action or transfer/refer the matter.
4.  **Field enquiry (when required):** Record the responsible official,
    date, observations, citizen participation where relevant, evidence
    and recommendations.
5.  **Departmental action:** Record work performed, interim
    communication and any outstanding dependency.
6.  **ATR submitted:** The GRO prepares and submits a report based on
    verified records.
7.  **Review:** An authorised reviewer approves the proposed closure,
    rejects the proposed closure with reasons, or returns it for further
    action. Transfer and escalation are supported where authorised.

Field investigation is optional; it is not a mandatory step for every
grievance.

## 6. AI assistance

AI is used for documentation support, not official decision-making.

  -----------------------------------------------------------------------
  Stage                   AI assistance           Human responsibility
  ----------------------- ----------------------- -----------------------
  Petition intake         Telugu transcription    Verify against the
                          support, extraction and original petition
                          summary

  Review                  Suggest category,       Confirm routing and
                          department or           next action
                          clarification questions

  Field enquiry           Structure               Verify observations
                          officer-entered notes

  ATR                     Draft a report from     Edit and submit
                          recorded findings and
                          actions

  Review                  Identify missing        Make the review
                          details or              decision
                          inconsistencies
  -----------------------------------------------------------------------

AI must not invent findings, determine legal rights, approve
expenditure, assign an officer without confirmation, submit an ATR, or
close/reject a grievance autonomously.

## 7. Success measures

Potential pilot measures include:

-   Time from registration to confirmed assignment.
-   Time to first recorded departmental action.
-   Time spent preparing an ATR.
-   Completeness of relevant field reports.
-   Percentage of ATRs returned for missing or inadequate information.
-   Grievances resolved within the applicable period.
-   Repeat grievances concerning the same location or issue.
-   Officer usability and time required to complete common tasks.

Any productivity figures must be measured in a pilot. Do not present
hypothetical time savings as achieved results.

## 8. Technical decisions

Recommended MVP stack:

-   Next.js App Router, React and TypeScript.
-   Tailwind CSS and shadcn/ui.
-   Next.js Route Handlers for server-side operations.
-   Supabase PostgreSQL, Auth and private Storage.
-   Gemini API for structured language assistance.
-   Vercel for hosting.
-   Zod for input and AI-output validation.
-   Vitest and Playwright for testing.

Use a modular monolith. A separate Express server, microservices, vector
database or complex offline-sync platform is unnecessary for the initial
MVP.

## 9. Security and privacy

-   Use fictional applicant data and synthetic documents only.
-   Keep the storage bucket private.
-   Enforce role and record-scope permissions on the server and with
    database Row Level Security.
-   Never expose service-role or AI API keys in browser code.
-   Keep original petition text separate from AI-generated summaries.
-   Store AI outputs as drafts until an officer confirms them.
-   Preserve an append-only activity history for important actions.
-   Do not upload real Aadhaar, land records or other sensitive citizen
    documents to the demo.

## 10. Local setup

The exact commands and environment variables should be updated to match
the final implementation.

Prerequisites:

-   Node.js LTS compatible with the selected Next.js version.
-   npm.
-   A Supabase project or local Supabase environment.
-   A Gemini API key for AI features.

Typical setup:

``` bash
git clone <repository-url>
cd prajasetu
npm install
cp .env.example .env.local
```

Configure the environment variables in `.env.local`, apply the SQL
migrations and seed data, then run:

``` bash
npm run dev
```

Open `http://localhost:3000`.

Useful scripts should include:

``` bash
npm run lint
npm run typecheck
npm run test
npm run build
```

Only include scripts that actually exist in `package.json`.

## 11. Limitations

-   PrajaSetu is not connected to the official Prajavani system.
-   It does not create or validate official grievance IDs.
-   It does not make legal, technical or financial determinations.
-   Departmental SOPs, local officer rosters, asset ownership, technical
    approvals and exact internal portal status codes require local
    verification.
-   Full offline synchronisation, GIS, citizen-facing registration and
    production government integrations are outside the MVP.

## 12. Research references

Start with these public sources and verify the latest versions before
relying on them:

-   [Telangana Prajavani portal](https://prajavani.cgg.gov.in/)
-   [Centre for Good Governance -- Prajavani project
    description](https://www.cgg.gov.in/it_project/prajavani-praja-bhavan-effective-grievance-redressal-system-2/)

The research baseline also refers to G.O.Ms.No.3, Planning (V)
Department, dated 30 April 2026; G.O.Ms.No.4, Planning (V) Department,
dated 4 August 2026; and the Telangana Panchayat Raj Act, 2018,
particularly Sections 43, 44 and 52. Confirm the authoritative
government copies, amendments and current applicability before treating
any provision as implementation guidance.

------------------------------------------------------------------------

**Status:** Product and implementation baseline for an MVP. Update this
README as the actual code, scripts, screenshots, credentials and
deployment become available.
