# 02 — UX/UI Specification

## 1. Experience principles

- Institutional, calm, accessible and professional.
- Use the party's approved brand assets only after authorization.
- Avoid campaign-style persuasion patterns, supporter profiling or urgency manipulation.
- Separate public, applicant/member and administration navigation.
- Show clear status, ownership, timestamps and next action.
- Preserve draft work and warn before leaving unsaved forms.
- Use progressive disclosure for complex forms.

## 2. Domain and route strategy

One domain, three route spaces:

- `/` — public website
- `/portal/*` — applicant/member portal
- `/admin/*` — internal administration

The route split is a UX boundary, not a security boundary. Every backend request still requires authorization.

## 3. Public navigation

- Beranda
- Profil
- Struktur organisasi (public-approved fields only)
- Berita
- Agenda
- Dokumen publik
- Aspirasi / Hubungi
- Login

## 4. Portal navigation

- Ringkasan akun
- Pengajuan keanggotaan
- Status pengajuan
- Profil anggota (verified members only)
- Informasi anggota
- Materi pendidikan
- Pengaturan akun
- Privasi dan bantuan

## 5. Admin navigation

1. Dashboard
2. Organisasi
3. Pengurus & jabatan
4. Anggota
5. Surat masuk
6. Surat keluar
7. Rapat & notulen
8. Program kerja
9. Kegiatan
10. Keuangan internal
11. Publikasi
12. Aspirasi masyarakat
13. Laporan
14. Arsip
15. Audit
16. Pengaturan

Navigation items are filtered by permission for convenience, but backend checks remain mandatory.

## 6. Required screens

| Screen | Required UI |
|---|---|
| Login | Email/password, MFA, reset |
| Applicant registration | Consent notice, minimum fields, verification |
| Application status | Current state, next action, safe messages |
| Admin dashboard | Work queue, upcoming meetings, pending approvals |
| Unit management | Hierarchy tree, unit details, active status |
| Appointment management | Person, position, unit, dates, decision evidence |
| Member list | Search, status filter, scoped access, export controls |
| Letter inbox | Register, sender, date, classification, status |
| Outgoing letter | Draft editor, template, approval timeline, issue action |
| Meeting | Schedule, invitees, agenda, attendance, minutes |
| Program/activity | Plan, owner, timeline, report, evidence |
| Finance | Cashbook, transaction, attachments, period report |
| CMS | Draft, preview, review, approve, publish |
| Public ticket | Ticket list, assignment, status history, public-safe reply |
| Audit | Filtered event list, detail, export restrictions |

## 7. Common components

- `StatusBadge`
- `PermissionGate` (UX only; not a security control)
- `OrganizationUnitPicker`
- `PersonPicker`
- `DocumentUploader`
- `ApprovalTimeline`
- `AuditHistory`
- `DataTable`
- `FilterBar`
- `EmptyState`
- `ConfirmActionDialog`
- `FormStepper`
- `PublicSafeMessageEditor`

## 8. Form standards

- Show required/optional fields.
- Validate on client and server.
- Save draft where appropriate.
- Display privacy notice at collection point.
- Do not ask for sensitive data without documented necessity and approved legal basis.
- Use explicit confirmation for irreversible or high-impact actions.
- Never expose internal notes in public-facing ticket updates.

## 9. Responsive behavior

Desktop:
- Persistent sidebar.
- Wide data tables.
- Multi-column forms.

Tablet:
- Collapsible sidebar.
- Two-column summary cards.
- Responsive tables.

Mobile:
- Drawer navigation.
- Single-column forms.
- Card-based table fallback.
- Sticky primary action only when it does not obscure content.

## 10. Accessibility

Target WCAG 2.2 AA as an implementation objective:
- Keyboard navigation.
- Visible focus.
- Semantic headings and labels.
- Contrast validation.
- Accessible errors and status messages.
- Alt text for meaningful images.
