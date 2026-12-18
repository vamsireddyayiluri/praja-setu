# Product Requirements -- PrajaSetu

## 1. Product goal

Provide a Telugu-first workspace for officers to manage the operational
work associated with an already-registered Mandal Prajavani grievance,
initially focusing on Gram Panchayat sanitation and drainage complaints.

The product should make ownership, next action, evidence, progress and
review history clear.

## 2. Product boundaries

### In scope

-   Officer login and role-based workspaces.
-   Mandal dashboard and grievance list.
-   Grievance details and original petition.
-   Departmental assignment and reassignment.
-   Clarification requests.
-   Optional field enquiry.
-   Field observations and evidence.
-   Departmental action records and interim replies.
-   AI-assisted summaries and ATR drafts.
-   Human review decisions.
-   Activity history.
-   Synthetic seed data and demo accounts.

### Out of scope

-   Replacing the official Prajavani portal.
-   Citizen self-registration.
-   Live government-system integration.
-   Aadhaar or land-record verification.
-   Government payments or sanctions.
-   Autonomous AI decisions.
-   Universal workflow for every department.
-   Full offline synchronisation.
-   GIS mapping and complex asset management.

## 3. Users and permissions

### MPDO / Mandal Nodal Officer

-   View Mandal-level workload.
-   Assign or reassign grievances within authorised scope.
-   Monitor status, deadlines and pending work.
-   Review escalations.
-   Make review decisions only where the configured delegation permits.

### Departmental GRO

-   View assigned grievances.
-   Review the original petition.
-   Request clarification.
-   Initiate or coordinate an enquiry.
-   Record departmental action and interim replies.
-   Prepare and submit ATRs.

### Panchayat Secretary

-   View relevant assigned village work.
-   Record field observations.
-   Attach relevant evidence.
-   Record sanitation work or other action performed.
-   Submit field findings to the GRO.

### Monitoring / Reviewing Officer

-   View ATRs within authorised scope.
-   Compare the original grievance, findings and action report.
-   Approve proposed closure.
-   Reject proposed closure with reasons.
-   Return for further action.
-   Transfer or escalate only where authorised.

A person may hold multiple responsibilities in a real administrative
arrangement. The application must not assume that each role always maps
to a different individual.

## 4. Core user journeys

### MPDO journey

1.  Sign in.
2.  View Mandal dashboard.
3.  Open a grievance.
4.  Review location, category and original petition.
5.  Assign the responsible department/GRO.
6.  Monitor work and pending deadlines.
7.  Review escalations or ATRs within their authority.

### GRO journey

1.  Sign in.
2.  View assigned grievances.
3.  Read the original petition and optional AI summary.
4.  Confirm responsibility and next action.
5.  Request clarification, initiate enquiry, take action or transfer.
6.  Review field findings.
7.  Record action taken.
8.  Draft, edit and submit ATR.

### Panchayat Secretary journey

1.  Sign in on a mobile device.
2.  View assigned field enquiries.
3.  Open complaint and location details.
4.  Record inspection observations.
5.  Record citizen participation where relevant.
6.  Attach photographs or documents where appropriate.
7.  Record action performed or further work required.
8.  Submit field report.

### Reviewer journey

1.  Sign in.
2.  View ATRs awaiting review.
3.  Compare original grievance, findings, action and evidence.
4.  Approve proposed closure, reject proposed closure or return for
    further action.
5.  Record reasons and submit the decision.

## 5. Functional requirements

  ID      Requirement                                          Priority
  ------- ---------------------------------------------------- ----------
  FR-01   Authenticate demo officers                           P0
  FR-02   Enforce role and record-scope permissions            P0
  FR-03   Display database-driven dashboard metrics            P0
  FR-04   Search and filter grievances                         P0
  FR-05   Display grievance details and original petition      P0
  FR-06   Assign and reassign grievances with reasons          P0
  FR-07   Record clarification requests                        P1
  FR-08   Create optional field enquiries                      P0
  FR-09   Submit field observations and evidence               P0
  FR-10   Record departmental actions and interim replies      P0
  FR-11   Generate and edit AI-assisted ATR drafts             P0
  FR-12   Submit ATR for review                                P0
  FR-13   Approve, reject proposed closure or return           P0
  FR-14   Preserve chronological activity history              P0
  FR-15   Provide Telugu-first and English UI                  P0
  FR-16   Support mobile field forms                           P0
  FR-17   Provide PDF export                                   P1
  FR-18   Provide basic speech-to-text input where supported   P1

## 6. Non-functional requirements

-   Responsive desktop, tablet and mobile interface.
-   Telugu text renders correctly.
-   Important actions have clear confirmation and error feedback.
-   Server-side authorization for every mutation.
-   RLS policies on exposed database tables.
-   Private evidence storage.
-   No secrets in client bundles.
-   Activity records for important state changes.
-   Pagination for grievance lists.
-   AI outputs validated before use.
-   Application remains usable if AI is unavailable.

## 7. Acceptance criteria

The MVP must demonstrate:

1.  An officer can sign in and see only authorised records.
2.  A grievance can be assigned to a GRO.
3.  A field enquiry can be created when required.
4.  A Panchayat Secretary can submit an inspection report.
5.  A GRO can record action and submit an ATR.
6.  A reviewer can approve, reject the proposed closure or return the
    ATR.
7.  All consequential actions appear in the grievance history.
8.  AI-generated content is editable and never submitted automatically.
9.  The five scenarios in `TEST_PLAN.md` work.
10. The live demo and README are accessible.
