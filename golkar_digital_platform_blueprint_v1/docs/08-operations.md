# 08 — Operations, Deployment and Handover

## 1. Environments
- Local development
- Shared staging
- Production

Each environment has separate database, storage bucket, auth configuration and secrets.

## 2. CI/CD
- Pull request checks: lint, typecheck, unit tests, migration validation, secret scan.
- Staging deploy after review.
- Production deploy requires approval and migration backup/rollback plan.
- Database migrations are ordered and immutable after release.
- Never edit an already-applied migration; create a new migration.

## 3. Backup and recovery
- Daily database backup baseline.
- Point-in-time recovery where plan supports it and business needs justify it.
- Storage object backup/versioning strategy.
- Document RPO/RTO with organization owner.
- Perform restore drills before launch and periodically.
- Keep backup access separate from ordinary admin accounts.

## 4. Monitoring
- Application errors and latency.
- Authentication anomalies.
- RLS/authorization denials.
- Failed jobs and notifications.
- Storage failures.
- Database capacity and connection saturation.
- Backup completion and restore test status.

## 5. Support model
- Local organization admin handles approved user/account administration.
- Secretary handles operational workflow support.
- Treasurer handles finance record corrections under policy.
- Technical operator handles infrastructure and incidents.
- Platform operator must not have unrestricted routine access to member records.

## 6. Data migration
- Inventory source files and owners.
- Obtain authorization and purpose.
- Map columns and clean duplicates.
- Import to staging first.
- Validate counts, relationships and sample records.
- Obtain sign-off.
- Import production in controlled window.
- Keep source archive under approved retention policy.

## 7. Launch checklist
- [ ] Official hierarchy confirmed
- [ ] Positions and appointments confirmed
- [ ] Approval authority confirmed
- [ ] Letter numbering policy confirmed
- [ ] Privacy notice and retention approved
- [ ] RLS and cross-unit tests pass
- [ ] MFA enabled for privileged roles
- [ ] File access tested
- [ ] Backup restore tested
- [ ] UAT signed
- [ ] Admin and member guides delivered
- [ ] Incident response contact established
- [ ] Production domain and TLS verified
