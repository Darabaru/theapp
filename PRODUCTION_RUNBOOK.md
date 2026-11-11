# DaraBaru production runbook

## Current release

Production project: `darabaru` on Cloudflare Pages (`https://darabaru.pages.dev`).
Custom domain: `darabaru.online`, delegated to Cloudflare; activate only after DNS and TLS are verified.
Database: Supabase project in `.env`, with versioned migrations in `supabase/migrations`.
Public account creation remains disabled until custom SMTP successfully sends confirmation email.

## First admin

The initial admin account is the primary GitHub email stored in ignored `E:\darabaru\.env` as `ADMIN_EMAIL`. Its initial password is `ADMIN_INITIAL_PASSWORD` in that same local file. Sign in, change the password, enroll TOTP in **Keamanan**, then verify a code in every staff session. The database denies staff access without AAL2.

## Email launch gate

1. Verify `darabaru.online` in Resend using the DNS records from Resend.
2. Put a Resend key with sending permission in ignored `.env` as `SMTP_PASS`; never commit it.
3. Configure Supabase Auth custom SMTP from `.env`: `smtp.resend.com:465`, user `resend`, sender `no-reply@darabaru.online`, email confirmation on, signup on.
4. Confirm an end-to-end signup and password reset with an external test mailbox.
5. Set `VITE_PUBLIC_SIGNUP_ENABLED=true` in ignored `app/.env.local`, rebuild, and deploy to Cloudflare Pages.
6. Change Supabase Auth `site_url` and allow list to `https://darabaru.online` after the custom domain serves valid HTTPS.

## Roles and verification

Anyone with confirmed email can register as a citizen or indicate interest in becoming a kader. That indication grants no access. An admin with TOTP selects the confirmed account in **Pengangkatan kader** and grants the kader role. A citizen completes the registration form, an admin assigns a kader, and the citizen displays a 10-minute one-use QR. Before scanning it, the kader sees only scheduling details. After scanning, the kader compares the person's KTP in person, edits discrepancies, obtains photo consent, uploads one compressed joint photo, and confirms identity. All edits are logged. An admin then makes the final case decision.

The form never asks for NIK, KK, or a KTP photo. Photo proof is private in PostgreSQL, limited to 250 KB per case task. Cases, related photos, and reports are deleted by a daily `pg_cron` job 90 days after final verification. Accounts are separate from case retention.

## Verification

From `E:\darabaru\app` run `npm run build` and `node scripts/test_live_flow.mjs`. The flow test creates synthetic users and data, exercises citizen, kader and admin RPCs, then purges and removes them. It must leave zero test users, registrations and photos. Never run it against a database with real cases unless the purge function has been reviewed for that environment: the test accelerates one synthetic case's due date and calls the same purge job that deletes all due cases.

## Limits

Supabase Free, Cloudflare Free, and Resend Free impose quotas. No `.env` value creates unlimited access. Monitor database size, email limits, image volume and cron history before expanding beyond Cipondoh Indah. Add new `service_areas` rows for further areas in Kota Tangerang; do not change existing codes.
