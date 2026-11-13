# 06 — Security, Privacy and Compliance

## 1. Security baseline

- HTTPS everywhere.
- MFA for privileged users.
- Strong session expiry and revocation.
- Server-side authorization and database RLS.
- Private object storage.
- Short-lived signed download URLs.
- Rate limiting on login and public submission.
- Input validation and output encoding.
- CSRF protection where cookie-based sessions are used.
- Content Security Policy and secure headers.
- Dependency and secret scanning in CI.
- Separate development, staging and production environments.
- No production personal data in local development fixtures.

## 2. Sensitive information

Membership/party affiliation can reveal political association. Treat membership data as restricted personal information and apply heightened safeguards. Do not infer or store political opinions, vote preference, ideology, loyalty, support likelihood or political behavior.

Public submissions must be separate from membership records. Do not create a combined profile from submissions and membership.

## 3. Privacy-by-design requirements

- Document the purpose and lawful basis for each collection.
- Collect only fields necessary for the documented purpose.
- Show clear privacy notice at collection.
- Define controller/processor responsibilities and vendor contracts.
- Define access, correction, withdrawal/objection and deletion handling as applicable.
- Define retention periods and legal holds.
- Restrict exports and log them.
- Mask personal data in logs.
- Conduct privacy impact assessment where required by applicable law.
- Establish incident response and breach notification procedure.
- Review cross-border processing and subprocessors.

## 4. Public content review

Before publication, verify:
- The content is authorized for public release.
- Personal data is minimized or appropriately consented/lawfully processed.
- Images and documents may be published.
- No confidential minutes, member lists or private contact data are included.
- The content is factually reviewed.
- Correction/unpublish process exists.

## 5. Threat scenarios

| Threat | Control |
|---|---|
| Account takeover | MFA, rate limiting, session revocation |
| Cross-unit data exposure | RLS tests, server authorization |
| Malicious file upload | MIME/size checks, malware scanning |
| Insider export | Export permission, approval, audit |
| Approval bypass | Server-side state machine, immutable actions |
| Duplicate numbering | Atomic DB sequence/constraint |
| Public ticket enumeration | Random opaque reference, rate limiting |
| Secret leakage | Secret manager, CI scanning |
| Ransomware/data loss | Backups, restore drills, least privilege |

## 6. Compliance note

Before production, obtain legal review against current Indonesian laws and regulations, including the Political Parties Law and amendments, Personal Data Protection Law, applicable implementing regulations, party AD/ART, and internal decisions. This blueprint does not determine legal authority or substitute for counsel.
