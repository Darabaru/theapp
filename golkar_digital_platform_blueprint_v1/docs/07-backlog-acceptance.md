# 07 — Backlog, Sprint Plan and Acceptance Criteria

## Priority definitions
- P0: launch blocker / security foundation
- P1: core operational release
- P2: public and member experience
- P3: enhancement

## Epic 0 — Governance and discovery
| ID | Priority | Story | Acceptance criteria |
|---|---|---|---|
| GOV-01 | P0 | Confirm official unit hierarchy | Approved hierarchy documented; no invented position authority |
| GOV-02 | P0 | Confirm role/approval authority | Signed-off matrix and delegation records |
| GOV-03 | P0 | Confirm numbering rules | Per-document numbering policy documented |
| GOV-04 | P0 | Privacy inventory | Purpose, fields, basis, retention and access documented |
| GOV-05 | P1 | Content publication policy | Reviewer and public-release rules approved |

## Epic 1 — Foundation
| ID | Priority | Story | Acceptance criteria |
|---|---|---|---|
| FND-01 | P0 | Create environments | Dev/staging/prod separated; secrets not committed |
| FND-02 | P0 | Apply database migrations | Clean install succeeds and rollback strategy documented |
| FND-03 | P0 | Authentication | Login, reset, session revocation work |
| FND-04 | P0 | MFA for privileged roles | MFA enforced for configured privileged roles |
| FND-05 | P0 | Organization scope | User cannot access unauthorized unit |
| FND-06 | P0 | Audit foundation | Sensitive actions create append-only events |
| FND-07 | P0 | RLS test suite | Cross-unit and anonymous access tests pass |

## Epic 2 — Organization and membership
| ID | Priority | Story | Acceptance criteria |
|---|---|---|---|
| ORG-01 | P1 | Manage local unit | Authorized admin can manage initial kelurahan unit |
| ORG-02 | P1 | Appointment history | Old appointment retained after replacement |
| ORG-03 | P1 | Position catalog | Configurable positions without hardcoded official assumptions |
| MEM-01 | P1 | Applicant registration | Applicant submits minimum required fields and sees reference |
| MEM-02 | P1 | Review application | Reviewer can approve/reject/request correction with reason |
| MEM-03 | P1 | Create membership | Approval creates membership exactly once |
| MEM-04 | P1 | Member portal | Member sees own profile and permitted content only |
| MEM-05 | P1 | Export control | Export is restricted, justified and audited |

## Epic 3 — Administration
| ID | Priority | Story | Acceptance criteria |
|---|---|---|---|
| ADM-01 | P1 | Incoming letters | Register, classify and archive letters |
| ADM-02 | P1 | Outgoing drafts | Draft and submit for review |
| ADM-03 | P1 | Configurable approval | Route chosen by configured document type/unit |
| ADM-04 | P1 | Atomic numbering | Concurrent issuance cannot duplicate number |
| ADM-05 | P1 | Document versions | Finalized version cannot be silently overwritten |
| MTG-01 | P1 | Meeting management | Schedule, invitees and agenda persist |
| MTG-02 | P1 | Minutes and decisions | Approval history and follow-up tasks recorded |

## Epic 4 — Operations and finance
| ID | Priority | Story | Acceptance criteria |
|---|---|---|---|
| OPS-01 | P1 | Work programs | Program owner and period recorded |
| OPS-02 | P1 | Activity management | Owner, date, plan and status managed |
| OPS-03 | P1 | Activity report | Report and evidence submitted/reviewed |
| FIN-01 | P1 | Cashbook | Opening balance and transactions reconcile |
| FIN-02 | P1 | Approval limits | Configurable maker-checker rules work |
| FIN-03 | P1 | Posted transaction immutability | Corrections use reversal/adjustment |
| FIN-04 | P1 | Period close | Closed period blocks normal posting |

## Epic 5 — Public website and services
| ID | Priority | Story | Acceptance criteria |
|---|---|---|---|
| PUB-01 | P2 | Public homepage | Responsive and accessible |
| PUB-02 | P2 | CMS workflow | Draft cannot appear publicly before approval |
| PUB-03 | P2 | Public documents | Only approved public files accessible |
| SVC-01 | P2 | Public submission | Ticket created with opaque reference |
| SVC-02 | P2 | Internal triage | Assignment and internal notes private |
| SVC-03 | P2 | Public status | Lookup returns public-safe status only |
| EDU-01 | P2 | Learning center | Approved learning material available to eligible users |

## Epic 6 — Launch hardening
| ID | Priority | Story | Acceptance criteria |
|---|---|---|---|
| REL-01 | P0 | Security test | No unresolved critical/high findings |
| REL-02 | P0 | Backup restore | Successful restore demonstrated |
| REL-03 | P0 | UAT | All critical workflows signed off |
| REL-04 | P0 | Admin training | Admin guide and training completed |
| REL-05 | P0 | Incident plan | Contacts, escalation and response steps documented |
| REL-06 | P1 | Performance test | Agreed p95 targets met under test profile |

## Suggested sprint sequence

Sprint 0: governance discovery, workflow confirmation, privacy inventory.  
Sprint 1: repository, environments, schema, authentication.  
Sprint 2: organization hierarchy, RBAC, RLS, audit.  
Sprint 3: membership applications and member portal.  
Sprint 4: incoming/outgoing letters and document repository.  
Sprint 5: meetings, minutes and decisions.  
Sprint 6: programs, activities and reporting.  
Sprint 7: internal finance and approval.  
Sprint 8: public website and CMS.  
Sprint 9: public submissions and learning center.  
Sprint 10: security, UAT, migration, training and launch.

Sprint duration should be estimated by the team after discovery; do not equate this sequence with a guaranteed calendar duration.

## Definition of Done

A story is done only when:
- Business rules are documented.
- Server-side authorization exists.
- Validation and error states are implemented.
- Audit is implemented where required.
- Unit/integration/E2E tests pass as appropriate.
- Accessibility and responsive behavior are checked.
- Documentation is updated.
- No unresolved critical/high security issue remains for the affected scope.
