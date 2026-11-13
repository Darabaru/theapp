# 03 — Data Model and Database Rules

## 1. Modeling conventions

- UUID primary keys.
- `timestamptz` for event timestamps; `date` for calendar-only dates.
- Store UTC timestamps; render in `Asia/Jakarta`.
- Foreign keys for all core relationships.
- Use `created_at`, `updated_at`; add `created_by` where useful.
- Soft deletion only where legally/operationally appropriate.
- Posted finance records and finalized documents are corrected by append-only adjustment/version, not silent overwrite.
- Store files in object storage; database stores metadata and object key.
- Avoid putting personal data in JSON blobs.
- Use lookup/reference tables or constrained enums for controlled states.
- Every organizational record carries `unit_id` or a documented global scope.

## 2. Main domains

### Organization
- `organizations`
- `organizational_units`
- `organizational_periods`
- `positions`
- `persons`
- `appointments`
- `appointment_documents`

### Identity and membership
- `app_users`
- `user_person_links`
- `membership_applications`
- `memberships`
- `membership_status_history`
- `privacy_consents`

### Authorization
- `roles`
- `permissions`
- `role_permissions`
- `user_role_assignments`

### Documents and administration
- `stored_files`
- `documents`
- `document_versions`
- `incoming_letters`
- `outgoing_letters`
- `letter_dispositions`
- `approval_requests`
- `approval_actions`

### Meetings and operations
- `meetings`
- `meeting_invitees`
- `meeting_attendance`
- `meeting_minutes`
- `meeting_decisions`
- `work_programs`
- `activities`
- `activity_assignments`
- `activity_reports`
- `activity_evidence`

### Finance
- `finance_accounts`
- `finance_categories`
- `finance_transactions`
- `finance_transaction_files`
- `finance_approvals`

### Public information and service
- `posts`
- `public_pages`
- `publication_reviews`
- `public_submissions`
- `submission_status_history`
- `submission_assignments`
- `submission_messages`

### Workflow and audit
- `workflow_definitions`
- `workflow_steps`
- `workflow_instances`
- `workflow_actions`
- `audit_events`
- `notification_logs`

## 3. Important relationship rules

- One `person` can have a user account, membership and multiple historical appointments.
- Applicant approval creates or links a membership; it does not grant privileged roles.
- A role assignment is scoped to an organizational unit and has effective dates.
- Appointment history is separate from user role assignments: holding a position does not automatically confer system access until an authorized assignment is made.
- Documents can have multiple immutable versions.
- Workflow instances pin a workflow definition version at creation.
- Public submission records do not reference a membership record.
- Public content is published only through explicit review/approval.
- Finance transactions are scoped to a unit and accounting period.

## 4. Constraints and integrity

- Unique organization code.
- Unique unit code within organization.
- Unique membership number within organization.
- Unique letter register number within configured unit/period/type.
- No overlapping active appointment for same unit + position unless exception path is approved.
- No self-approval where separation-of-duties policy forbids it.
- Finance posted transactions cannot be edited or deleted; use reversal/adjustment.
- Workflow version is immutable after activation; create a new version for changes.
- All status changes create history rows.
- Cross-unit access is denied unless a valid scoped role assignment grants it.

## 5. Suggested indexes

- `organizational_units(parent_id)`
- `appointments(unit_id, position_id, status, starts_on, ends_on)`
- `memberships(unit_id, status)`
- `membership_applications(status, submitted_at)`
- `incoming_letters(unit_id, received_at)`
- `outgoing_letters(unit_id, issued_at)`
- `meetings(unit_id, starts_at)`
- `activities(unit_id, activity_date)`
- `finance_transactions(unit_id, transaction_date, status)`
- `public_submissions(ticket_ref, status, created_at)`
- `audit_events(actor_user_id, created_at)`
- `audit_events(entity_type, entity_id, created_at)`

## 6. Data classification

| Class | Examples | Default access |
|---|---|---|
| Public | Approved news, public agenda | Anyone |
| Internal | Draft minutes, internal task | Scoped staff |
| Confidential | Internal finance, non-public correspondence | Specifically authorized roles |
| Restricted personal | Applicant/member contact details, reporter identity | Minimum authorized personnel |

Membership and affiliation data require heightened protection and strict purpose limitation. Do not create political preference or loyalty profiles.
