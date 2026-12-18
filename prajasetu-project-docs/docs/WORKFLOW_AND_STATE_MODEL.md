# Workflow and State Model -- PrajaSetu

## 1. Important distinction

The statuses below are **PrajaSetu application statuses**. They are not
claimed to be official Prajavani portal status codes.

The workflow begins with an already-registered grievance. The
application records operational work and review decisions.

## 2. Proposed statuses

  Status                     Meaning
  -------------------------- -----------------------------------------------------
  `registered`               Grievance entered into the prototype
  `assigned`                 Responsible GRO/department assigned
  `under_review`             GRO examining the complaint
  `awaiting_clarification`   Additional information requested
  `field_enquiry_assigned`   Optional field enquiry assigned
  `action_in_progress`       Departmental action underway
  `atr_submitted`            GRO submitted ATR
  `returned_for_action`      Reviewer requested more action
  `transferred`              Referred to another responsible authority
  `escalated`                Referred to a higher authority
  `closed`                   Proposed resolution accepted by authorised reviewer

An interim reply is an action event and does not need to be a separate
grievance status.

## 3. Typical lifecycle

``` text
registered
    |
    v
assigned
    |
    v
under_review
    |
    +--> awaiting_clarification --+
    |                             |
    +--> field_enquiry_assigned --+--> action_in_progress
    |                             |
    +--> action_in_progress ------+
    |
    +--> transferred
    |
    +--> escalated

action_in_progress
    |
    v
atr_submitted
    |
    v
review
    |
    +--> closed
    |
    +--> returned_for_action --> action_in_progress
    |
    +--> escalated
```

This is a simplified model. A transferred grievance must retain its
original history and have a new responsible assignment. A real case may
involve multiple action records and more than one department.

## 4. Transition rules

  -------------------------------------------------------------------------------------
  From                     To                       Actor             Required
                                                                      information
  ------------------------ ------------------------ ----------------- -----------------
  registered               assigned                 MPDO / authorised GRO, department,
                                                    router            reason if needed

  assigned                 under_review             GRO               Review started

  under_review             awaiting_clarification   GRO               Clarification
                                                                      request

  under_review             field_enquiry_assigned   GRO / authorised  Assigned official
                                                    officer           and enquiry
                                                                      details

  under_review             action_in_progress       GRO               Action plan or
                                                                      action record

  field_enquiry_assigned   action_in_progress       Assigned official Field report or
                                                    / GRO             reason for next
                                                                      action

  awaiting_clarification   under_review             GRO               Clarification
                                                                      received or
                                                                      recorded
                                                                      follow-up

  action_in_progress       atr_submitted            GRO               ATR content and
                                                                      required evidence
                                                                      references

  atr_submitted            closed                   authorised        Review decision
                                                    reviewer          and reason/notes

  atr_submitted            returned_for_action      authorised        Mandatory return
                                                    reviewer          reason

  returned_for_action      action_in_progress       GRO               Follow-up action

  any eligible active      transferred              authorised        Destination
  state                                             officer           authority and
                                                                      reason

  any eligible active      escalated                authorised        Escalation
  state                                             officer           destination and
                                                                      reason
  -------------------------------------------------------------------------------------

Implement only transitions that make sense for the current state. The
table is a product proposal, not a government-prescribed transition
list.

## 5. Validation rules

-   Only authorised users can assign or reassign a grievance.
-   Reassignment requires a destination and should record the reason.
-   Field enquiries require an assigned responsible person.
-   ATR submission requires a substantive action/outcome summary.
-   A reviewer decision must include the reviewer identity and
    timestamp.
-   Returning an ATR requires a reason.
-   Rejecting proposed closure requires a reason.
-   Transferring requires destination and reason.
-   Closing requires a submitted ATR and authorised approval.
-   Deadline expiry does not automatically close a grievance.
-   Reopening a closed grievance requires an explicit authorised
    operation and history event.
-   AI cannot execute workflow transitions.

## 6. Decision terminology

Use clear labels:

-   **Approve proposed closure:** Accept the submitted resolution.
-   **Reject proposed closure:** Do not accept the submitted resolution;
    explain why.
-   **Return for further action:** More work or evidence is required.
-   **Transfer:** Another authority is responsible.
-   **Escalate:** Refer to a higher authority where authorised.

Do not label the citizen's grievance itself as rejected when the actual
decision concerns the proposed closure.

## 7. Deadline handling

The research baseline refers to a maximum 30-day resolution period in
G.O.Ms.No.3. For the prototype:

-   Store the original Prajavani registration date.
-   Store the imported/created-in-PrajaSetu date separately.
-   Calculate an indicative target date using the documented period.
-   Display elapsed days and days remaining/past target.
-   Do not assume the clock pauses during clarification.
-   Do not auto-close or auto-reject on deadline expiry.
-   Mark the calculation as configurable pending confirmation of the
    applicable official rule.

## 8. Audit events

Record at least:

-   Grievance created/imported.
-   Assignment and reassignment.
-   Clarification requested/received.
-   Field enquiry created/assigned.
-   Field visit submitted.
-   Action recorded.
-   Interim reply recorded.
-   ATR drafted and submitted.
-   Review approved/rejected/returned.
-   Transfer or escalation.
-   Attachment uploaded.

Audit records should be append-only for normal application users.
