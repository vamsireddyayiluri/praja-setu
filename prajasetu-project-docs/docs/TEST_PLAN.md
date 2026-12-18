# Test Plan and Acceptance Scenarios -- PrajaSetu

## 1. Test objectives

Verify that the MVP supports the core grievance workflow, enforces role
permissions, preserves history and uses AI only as an assistant.

## 2. Primary end-to-end scenarios

### Scenario 1 -- Routine desilting resolves a blocked drain

**Given:** A registered grievance reports a blocked Gram Panchayat
drain.

**When:** 1. MPDO assigns the grievance to the appropriate GRO. 2. GRO
reviews the complaint. 3. GRO initiates a field enquiry. 4. Panchayat
Secretary records silt accumulation. 5. Relevant sanitation work is
recorded. 6. GRO submits ATR. 7. Reviewer checks the report and
evidence.

**Then:** - Proposed closure can be approved. - Status becomes
`closed`. - All actions appear in history. - No AI action changes the
status automatically.

### Scenario 2 -- Structural damage requires further work

**Given:** Inspection records show structural damage.

**When:** 1. Officer records findings. 2. GRO identifies technical
assessment/approval dependency. 3. Interim reply is recorded. 4.
Grievance remains in progress.

**Then:** - No false closure occurs. - Pending action is visible. -
Responsibility and dependency are recorded.

### Scenario 3 -- Wrong authority

**Given:** The drain is outside the Gram Panchayat's responsibility.

**When:** 1. Officer records the jurisdiction finding. 2. Authorised
user transfers/refers the grievance. 3. Destination and reason are
recorded.

**Then:** - Original history remains available. - New responsibility is
visible. - The application does not silently assign a GP task.

### Scenario 4 -- Reported work does not solve the complaint

**Given:** ATR says cleaning was completed, but the original complaint
about stagnant water remains unresolved.

**When:** Reviewer compares the original grievance and ATR.

**Then:** - Reviewer can reject proposed closure or return for further
action. - A reason is mandatory. - Grievance is not closed.

### Scenario 5 -- Repeated complaints

**Given:** Two grievances concern the same drain/location.

**When:** An officer links the records.

**Then:** - Each grievance retains its own reference and timeline. -
Related complaint history is visible. - Closing one does not
automatically close the other.

## 3. Role and authorization tests

-   MPDO can access authorised Mandal records.
-   GRO can access only authorised assigned cases.
-   Panchayat Secretary can access relevant GP/field assignments.
-   Panchayat Secretary cannot approve an ATR.
-   Reviewer cannot alter original field observations.
-   Unauthenticated users cannot access protected pages or APIs.
-   Changing a URL ID does not bypass record-scope checks.
-   Storage URLs do not grant unrestricted public access.

## 4. Workflow validation tests

-   Cannot close without submitted ATR and authorised review.
-   Cannot submit ATR without required action information.
-   Cannot return without a reason.
-   Cannot reject proposed closure without a reason.
-   Cannot transfer without destination and reason.
-   Cannot perform an invalid state transition.
-   Deadline expiry does not automatically close a grievance.
-   Every important transition creates an activity event.
-   Concurrent updates do not create inconsistent status/history
    records.

## 5. AI tests

-   Telugu petition summary preserves meaning.
-   AI distinguishes allegation from verified observation.
-   Missing data is reported as missing.
-   AI does not invent an inspection.
-   AI does not invent work completion.
-   ATR draft uses only supplied action records.
-   Invalid model JSON is rejected.
-   AI failure does not block manual workflow.
-   AI cannot call workflow transition operations.

## 6. UI tests

-   Telugu text renders correctly.
-   English toggle works.
-   Mobile field form is usable.
-   File upload validation works.
-   Loading, empty and error states are present.
-   Filters and pagination work.
-   Activity timeline is chronological.

## 7. Suggested tooling

-   Vitest for unit tests.
-   React Testing Library for components.
-   Playwright for end-to-end workflows.
-   Supabase SQL/RLS tests for database security.
-   Production smoke tests after deployment.

## 8. Release checklist

-   [ ] Production URL loads.
-   [ ] All demo accounts can sign in.
-   [ ] Role permissions verified.
-   [ ] Database migrations applied.
-   [ ] Synthetic seed data present.
-   [ ] Private storage verified.
-   [ ] AI endpoint works and fails safely.
-   [ ] Five end-to-end scenarios tested.
-   [ ] README setup instructions verified.
-   [ ] GitHub repository accessible.
-   [ ] Demo credentials prepared for hiring team.
