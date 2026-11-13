# 04 — RBAC Matrix and Authorization Rules

## 1. Role catalog

Roles are system roles, not a substitute for official party position definitions.

- `platform_operator`: infrastructure operations; no default access to business data.
- `org_admin`: local system configuration and account administration within approved scope.
- `chair`: review and approve only where valid delegation exists.
- `secretary`: organizational records, correspondence, meetings and minutes.
- `treasurer`: internal finance records and period reporting.
- `department_officer`: assigned programs and activities.
- `membership_verifier`: membership application review.
- `member`: own profile and member-only content.
- `internal_auditor`: read-only access to authorized audit/records.
- `public_user`: public pages and own ticket reference only.

## 2. Permission naming

Use stable permission codes:

- `org.unit.read`, `org.unit.manage`
- `org.appointment.read`, `org.appointment.manage`
- `membership.application.read`, `membership.application.review`
- `membership.record.read`, `membership.record.manage`, `membership.export`
- `letter.incoming.read`, `letter.incoming.create`, `letter.disposition.manage`
- `letter.outgoing.create`, `letter.outgoing.submit`, `letter.outgoing.approve`, `letter.outgoing.issue`
- `meeting.manage`, `meeting.minutes.approve`
- `program.manage`, `activity.manage`, `activity.report.review`
- `finance.transaction.read`, `finance.transaction.create`, `finance.transaction.submit`, `finance.transaction.approve`, `finance.period.close`
- `publication.create`, `publication.review`, `publication.publish`
- `submission.read`, `submission.assign`, `submission.reply`, `submission.close`
- `audit.read`, `security.user.manage`, `report.export`

## 3. Scope types

- `self`: own record.
- `assigned`: record assigned to current user.
- `unit`: exact unit in role assignment.
- `descendants`: assigned unit plus descendant units.
- `organization`: organization-wide, only if explicitly granted.

No implicit upward or sibling-unit access.

## 4. Initial role-permission matrix

Legend: R=read, C=create, U=update, S=submit, A=approve, I=issue/publish, X=restricted export.

| Capability | Chair | Secretary | Treasurer | Dept. officer | Membership verifier | Org admin | Auditor |
|---|---:|---:|---:|---:|---:|---:|---:|
| Dashboard | R | R | R | R | R | R | R |
| Unit/appointments | R/A* | R/U* | - | - | - | R/U* | R |
| Applications | R* | R* | - | - | R/U/A* | R* | R* |
| Member personal data | R* | R* | - | - | R* | Minimal | R* |
| Incoming letters | R | R/C/U | R* | R* | - | Limited | R |
| Outgoing letters | R/A* | R/C/U/S | R* | R* | - | Limited | R |
| Meetings/minutes | R/A* | R/C/U | R | R* | - | Limited | R |
| Programs/activities | R/A* | R | R | R/C/U | - | Limited | R |
| Finance | R/A* | R* | R/C/U/S/A* | - | - | No default | R* |
| Publication | R/A* | R/C/U/S | - | R/C* | - | Technical | R |
| Public submissions | R* | R* | - | Assigned only | - | Technical | R* |
| Audit | R* | R* | R* | - | - | Technical | R |

`*` means only when a matching permission and valid delegation are configured. This table is a starting template, not a final statement of official party authority.

## 5. Mandatory authorization behavior

- Enforce authorization in server-side services and database policies.
- Never trust a `unit_id`, `role`, `actor_id` or `permission` supplied by browser input.
- Resolve user identity from verified auth session.
- Resolve active role assignments from database.
- Deny by default.
- Require MFA for privileged roles.
- Require reason for exceptional access.
- Log membership exports, finance exports, role changes, approvals and publication.
- Prohibit self-approval for configured sensitive workflows.
- Role expiry revokes access automatically.
- A person appointment does not automatically create a system role assignment.

## 6. Supabase RLS implementation notes

- Enable RLS on all tables reachable from client SDK.
- Use a security-definer helper only after careful review of `search_path`, grants and recursion.
- Keep service-role credentials server-only.
- Do not create broad `USING (true)` policies for convenience.
- Test RLS with at least two users in different units and one public/anonymous user.
- Public CMS reads only published records.
- Public submission insertion is narrowly scoped and rate-limited; public users cannot list submissions.
- Private files are delivered through authorized server-generated signed URLs.
