# 05 — Workflow Specification

## 1. Membership application

States:
`draft → submitted → under_review → (needs_correction → submitted) → approved | rejected | withdrawn`

Rules:
- Applicant sees only their own application.
- Reviewer sees only assigned/authorized scope.
- Requesting correction records reason and fields needing correction.
- Approval creates/links person and membership in a transaction.
- Approval never automatically grants administrative role.
- Rejection requires a reason and follows approved retention/appeal policy.
- Every state transition writes history and audit event.

## 2. Incoming letter

States:
`received → registered → reviewed → classified → assigned → in_progress → completed → archived`

Rules:
- Register number uniqueness enforced in database.
- Attachments private by default.
- Disposition records assigning actor, recipient, due date and instructions.
- Closure requires outcome note or documented reason.

## 3. Outgoing letter

States:
`draft → submitted → in_review → (revision_requested → draft) → approved → numbered → signed → dispatched → archived`

Alternative terminal state: `rejected`.

Rules:
- Approval route is selected by document type and unit configuration.
- No applicant or author can approve their own document if separation-of-duties is enabled.
- Final number is allocated atomically at configured stage.
- Final document version is immutable.
- Reissue/correction creates a new version or replacement record with explicit relation.

## 4. Meeting

States:
`draft → scheduled → invitation_sent → held → minutes_draft → minutes_review → approved → archived`

Rules:
- Meeting details can be internal or public-safe.
- Attendance visibility is permission-limited.
- Decisions create follow-up tasks with owner and due date.
- Approved minutes are immutable; correction creates an amendment/version.

## 5. Program and activity

Activity states:
`proposed → submitted → approved → scheduled → in_progress → report_submitted → under_review → completed | returned_for_revision | cancelled`

Rules:
- Approved activity has owner, date, scope and plan.
- Report includes actual outcome and evidence.
- Evidence is private unless separately approved for publication.
- Expenses link to finance transaction IDs, not duplicated amounts.

## 6. Internal finance

Transaction states:
`draft → submitted → under_review → approved → posted`
Alternative: `rejected`, `cancelled`.

Rules:
- Configurable approval limits and approval chain.
- Maker-checker separation for configured categories/thresholds.
- Posted transactions cannot be edited or deleted.
- Correction uses reversal/adjustment with reference to original.
- Period close prevents backdated posting except controlled reopening.
- No public fundraising/payment gateway in this release.

## 7. Publication

States:
`draft → submitted → editorial_review → approved → scheduled → published`
Alternative: `revision_requested`, `rejected`, `unpublished`.

Rules:
- Public pages query only `published` content.
- Publication reviewer checks personal data, consent, image rights and factual accuracy.
- No member list, private meeting attendance or private correspondence may be published by default.
- Unpublish action requires reason and audit record.

## 8. Public submission / aspiration

States:
`received → triaged → assigned → in_progress → response_ready → resolved | referred | closed`

Rules:
- Ticket reference is random/unguessable.
- Public status lookup reveals only public-safe status and messages.
- Internal notes and reporter identity are never exposed.
- Submission is not automatically linked to membership.
- Emergencies display appropriate emergency contact guidance.
- Referral does not imply the organization has authority over the receiving institution.

## 9. Workflow configuration

- Workflow definition has immutable version once used.
- Existing instances remain pinned to the version they started with.
- New workflow version applies only to new instances unless a controlled migration is explicitly approved.
- Approval routes are configured by unit, document type, amount threshold and effective date.
- Configuration changes require permission and audit event.
