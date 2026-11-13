# Golkar Digital Organization Platform
## Developer Handoff Blueprint v1.0

**Deployment:** single-party  
**Initial operating unit:** kelurahan  
**Expansion model:** kecamatan → kabupaten/kota → provinsi → pusat  
**Product:** public website + candidate/member portal + administration portal  
**Platform:** responsive web application  
**Architecture:** modular monolith  
**Database:** PostgreSQL / Supabase  
**Storage/CDN:** private object storage + Cloudflare  
**Language/timezone/currency:** Bahasa Indonesia / Asia-Jakarta / IDR

> This package is a technical product specification, not an assertion of official Golkar organizational rules. The official organizational chart, position names, appointment authority, document numbering, signature authority, finance approval limits, retention periods, and membership verification rules must be confirmed against current AD/ART, applicable party regulations, and valid appointment decisions before production configuration.

## Package contents

- `docs/01-prd.md` — product requirements and scope
- `docs/02-ux-ui.md` — information architecture and screen requirements
- `docs/03-data-model.md` — entity definitions and data rules
- `docs/04-rbac.md` — roles, permissions, scopes and access rules
- `docs/05-workflows.md` — operational state machines
- `docs/06-security-privacy.md` — security and privacy requirements
- `docs/07-backlog-acceptance.md` — implementation backlog and acceptance criteria
- `docs/08-operations.md` — deployment, backup, support and release
- `docs/09-research-and-audit-notes.md` — public-site study and open blueprint audit findings
- `diagrams/erd.mmd` — Mermaid ERD
- `diagrams/workflows.mmd` — Mermaid workflow diagrams
- `api/openapi.yaml` — initial OpenAPI 3.1 contract
- `supabase/migrations/001_core_schema.sql` — core schema
- `supabase/migrations/002_security_helpers_and_rls.sql` — authorization helpers and starter RLS
- `supabase/migrations/003_workflow_and_audit.sql` — workflow and audit tables
- `supabase/seed/seed_reference_data.sql` — sample reference data (non-official)

## Implementation order

1. Confirm official governance and privacy requirements.
2. Review the schema and threat model.
3. Apply migrations to a disposable development project.
4. Implement authentication, organization scope, RBAC and audit first.
5. Implement membership, administration, meetings, activities and finance.
6. Implement public CMS and public submission ticketing.
7. Complete security tests, UAT, backup restore test and operational handover.

## Non-goals

- Election campaign management or voter persuasion.
- Political preference profiling, loyalty scoring or support prediction.
- Bulk political messaging or audience targeting.
- Public exposure of membership lists.
- Payment collection, donations gateway or fundraising.
- Replacement for legally required accounting or official party reporting systems.

## Important implementation note

The SQL is a reviewed starter baseline, not a production-certified migration. It intentionally leaves official party-specific enumerations and approval limits configurable. Test in a non-production Supabase project, review every RLS policy, and complete legal/security review before handling real member data.
