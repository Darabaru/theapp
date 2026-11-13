# 01 — Product Requirements Document (PRD)

## 1. Product vision

Build a secure, auditable, local-first digital operating platform for a single political organization deployment: Golkar. The first active operating unit is a kelurahan-level organization. The platform combines a public information website, candidate/member portal and internal administration workspace.

The product exists to improve organizational administration, recordkeeping, public information access, education, and accountable handling of public submissions. It is not an election campaign or political persuasion tool.

## 2. Product outcomes

- Local administrators can maintain approved organizational records.
- Appointment periods and changes remain historically traceable.
- Candidate registration and verified membership are distinct states.
- Incoming/outgoing letters have controlled registration, approval and archival.
- Meetings produce minutes and traceable decisions.
- Activities have accountable owners, evidence and completion reports.
- Internal financial transactions have evidence and approval history.
- Public content is reviewed before publication.
- Public submissions receive a ticket and transparent status updates without exposing reporter identity.
- Every sensitive operation is permission-checked and audited.

## 3. Users

| Persona | Primary tasks |
|---|---|
| Public visitor | Read public information, submit an aspiration/inquiry |
| Applicant | Submit membership application and view own application status |
| Verified member | View permitted member information and learning material |
| Chairperson | Review dashboards and approve items within delegated authority |
| Secretary | Manage correspondence, meetings, records and organizational data |
| Treasurer | Record and reconcile internal income/expenses |
| Field/department officer | Manage assigned programs and activity reports |
| Local administrator | Manage accounts and reference data within assigned scope |
| Internal auditor | Read permitted records and audit evidence |
| Platform operator | Maintain infrastructure; no default business-data access |

## 4. Product surfaces

### 4.1 Public website
- Home
- About / organization profile
- Public organizational structure (only approved public fields)
- News and announcements
- Public agenda
- Public documents/transparency
- Contact information
- Public submission form and ticket status lookup

### 4.2 Candidate/member portal
- Account registration and verification
- Membership application
- Applicant status and requests for correction
- Verified member profile
- Member notices and permitted documents
- Learning center
- Account security and privacy requests

### 4.3 Administration portal
- Dashboard
- Organization units and appointments
- Candidate/member administration
- Incoming/outgoing letters
- Document repository
- Meetings, attendance, minutes and decisions
- Work programs and activities
- Internal cashbook and transactions
- Public CMS and publication approvals
- Public-submission ticket handling
- Reports and audit

## 5. Functional requirements

### FR-ORG
- FR-ORG-01: Maintain organization and organizational-unit hierarchy.
- FR-ORG-02: Support unit types: central, province, city/regency, district, village/kelurahan. Activation is controlled by an administrator.
- FR-ORG-03: Maintain positions separately from appointments.
- FR-ORG-04: Appointment records have start/end dates, status, unit, person and supporting decision document.
- FR-ORG-05: Historical appointments must not be overwritten when a new period starts.
- FR-ORG-06: Prevent overlapping active appointments for the same position and unit unless an authorized exception is documented.

### FR-MEM
- FR-MEM-01: Public applicant can submit an application with minimum necessary data.
- FR-MEM-02: Applicant status: submitted, under_review, needs_correction, approved, rejected, withdrawn.
- FR-MEM-03: Approval creates/links a person and membership record; it does not automatically grant admin access.
- FR-MEM-04: Membership number generation follows an approved configurable policy.
- FR-MEM-05: Members can access only their own profile and permitted member content.
- FR-MEM-06: Membership exports are restricted, logged and purpose-limited.
- FR-MEM-07: Applicant/member data correction and privacy requests are trackable.

### FR-ADM
- FR-ADM-01: Register incoming letters with a unique number within the configured numbering scope.
- FR-ADM-02: Create outgoing-letter drafts and route them through configurable approval.
- FR-ADM-03: Generate final register number only at the configured issuance stage.
- FR-ADM-04: Preserve document versions and approval history.
- FR-ADM-05: Support disposition, assignment and closure of incoming letters.
- FR-ADM-06: Store files privately and issue time-limited signed links after authorization.

### FR-MTG
- FR-MTG-01: Create meetings, schedules, invitees and agenda items.
- FR-MTG-02: Record attendance.
- FR-MTG-03: Create minutes, decisions and follow-up tasks.
- FR-MTG-04: Record minutes approval and version history.

### FR-ACT
- FR-ACT-01: Maintain work programs and activities.
- FR-ACT-02: Assign accountable owners.
- FR-ACT-03: Capture plan, date, location, summary, participants (only where necessary), evidence and evaluation.
- FR-ACT-04: Require review before activity report is finalized.
- FR-ACT-05: Do not publish activity evidence automatically.

### FR-FIN
- FR-FIN-01: Maintain internal accounts/cashbooks and categories.
- FR-FIN-02: Record income and expense with amount, date, category, source/recipient description and evidence.
- FR-FIN-03: Support configurable approval thresholds and separation of duties.
- FR-FIN-04: Posted transactions are immutable; corrections use reversal/adjustment entries.
- FR-FIN-05: Generate period summaries and export restricted to authorized roles.
- FR-FIN-06: Do not implement public donation collection or payment gateway in this scope.

### FR-PUB
- FR-PUB-01: Draft, review, approve, schedule and publish public content.
- FR-PUB-02: Public pages show only fields explicitly marked public.
- FR-PUB-03: Keep publication history and author/reviewer metadata.
- FR-PUB-04: Public agenda must not expose private meeting details.

### FR-SVC
- FR-SVC-01: Public user can submit a service/aspiration/information ticket.
- FR-SVC-02: Generate opaque ticket reference; do not expose sequential database IDs.
- FR-SVC-03: Support status history, assignment, internal notes and public-safe updates.
- FR-SVC-04: Reporter identity and attachments are private by default.
- FR-SVC-05: Clearly state that the organization cannot guarantee resolution of matters outside its authority; provide referral information where appropriate.
- FR-SVC-06: Do not connect submissions to membership profiles for political profiling.

### FR-AUD
- FR-AUD-01: Record actor, action, entity, timestamp, request ID and safe before/after metadata for sensitive operations.
- FR-AUD-02: Audit records are append-only for application roles.
- FR-AUD-03: Record data export, permission changes, approval, publication, login/security events.
- FR-AUD-04: Avoid copying unnecessary sensitive personal data into audit payloads.

## 6. Non-functional requirements

- NFR-SEC-01: Server-side authorization on every protected operation.
- NFR-SEC-02: RLS for user-facing database access; service-role key never reaches browser.
- NFR-SEC-03: MFA required for privileged administrators and approvers.
- NFR-SEC-04: Private file storage; signed URLs short-lived.
- NFR-SEC-05: Rate limiting and abuse prevention for public forms and login.
- NFR-PRIV-01: Data minimization, purpose limitation, retention and access logging.
- NFR-REL-01: Daily backup baseline; test restoration before launch and periodically.
- NFR-PERF-01: Initial target p95 page response <2.5s and API <1s under agreed test load.
- NFR-ACC-01: Responsive layout and keyboard-accessible core workflows.
- NFR-MAINT-01: Migrations versioned; staging and production separated.
- NFR-OBS-01: Structured logs, request IDs, error monitoring and alerting.

## 7. Scope boundaries

In scope: organizational administration, membership administration, public information, education, internal finance recordkeeping, public submission ticketing, audit.

Out of scope: campaign tools, voter databases, political preference inference, supporter scoring, targeted political persuasion, bulk political outreach, fundraising/payment processing, election result prediction.

## 8. Success measures

- Percentage of official letters registered and archived digitally.
- Percentage of meetings with approved minutes.
- Percentage of activities with completed reports and evidence.
- Percentage of financial transactions with complete supporting documents.
- Median time to process membership applications.
- Percentage of public submissions with an acknowledged status update.
- Number of unauthorized-access incidents (target: zero).
- Successful backup restoration test.
- Completion rate of user acceptance tests.

Do not use political support, persuasion, vote intention or member loyalty as product success metrics.
