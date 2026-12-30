# Phase 3 — Campaign audience, reward integrity and administration
30 Dec 2026 IST

## Applied migration
Supabase `20261230083314_phase3_campaign_audience_reward_security.sql` was applied successfully after isolated PostgreSQL 17.5 fixture tests. Do not reapply it manually. Existing customer and campaign records, 2 approved leads, 7 wallet transactions, 2 wallet accounts, INR 600.00 recorded credits and INR 250.00 total wallet balance were unchanged. The new access tables initially contain no grants or audit records. No real lead, payout, user grant, email or notification was created in testing.

- Selected campaigns: use Campaigns > Manage audience. Save selected visibility first, then grant exact partner public UID with optional IST start/end and reason. Empty audience is invisible to partners. Revoke removes future access; prior leads remain. No bulk or automatic grant. Audience audit is append-only through a checked admin RPC; private tables have RLS/no client table access. The owner-scoped marketplace RPC prevents admin RLS bypass from broadening the partner feed. New lead insert uses the same row lock as grant/revoke, checks active account, current dates, audience, maintenance, quota and duplicates.
- Future fixed reward is snapshotted at submission by database trigger (zero supported); variable and pre-migration leads retain campaign value at review. All existing approved leads are unchanged. Approval preserves lead row lock/referral eligibility and wallet idempotency; an unexpected existing reward key fails closed. No automatic approvals or real payout provider activation.
- Security: client TRUNCATE, REFERENCES, TRIGGER, MAINTAIN revoked from public tables; direct trigger EXECUTE removed; excess lead/history mutation and anonymous deletion RPC grants removed. Admin role helper now also requires active account (no role promotion). Notifications can update only is_read. Member-reported security events retain own insert/select; they are not independently verified system records.
- Admin queue includes pending banks, bank changes, under-review leads and withdrawals. Wallet PDF is a private filtered aggregate report (not a bank statement/payment). Existing CSV remains, with spreadsheet formula hardening and IST date filtering. No search text or customer PII is embedded in the PDF.
- Read-only production postchecks: 0 client-TRUNCATE tables, 0 client-executable public trigger functions, private audience read denied, anonymous marketplace/deletion review denied, is_read update allowed, message update denied. Supabase anon SECURITY DEFINER warning count decreased from 10 to zero; authenticated warning count from 40 to 33. Remaining guarded RPCs need authenticated EXECUTE; warnings alone do not indicate broken authorization and further private-schema migration must be individually tested. Leaked-password protection is still reported by Supabase.

## Reproduce synthetic checks
```sh
npm install --prefix /tmp/spl-p3-pg --no-audit --no-fund @electric-sql/pglite@0.3.14
PGLITE_MODULE=file:///tmp/spl-p3-pg/node_modules/@electric-sql/pglite/dist/index.js node tests/phase3-postgres-fixture.mjs
PGLITE_MODULE=file:///tmp/spl-p3-pg/node_modules/@electric-sql/pglite/dist/index.js node tests/phase2-postgres-fixture.mjs
node tests/admin-wallet-report.mjs
node tests/campaign-marketplace.mjs
node tests/phase2-lead-security.mjs
npm run build
```
Hosted multi-session concurrency and actual registration/payout tests require an approved isolated environment. Resend live emails remain locked until an owned DNS domain is verified; existing sandbox and Auth delivery preserved. Password protection configuration depends on current Supabase plan; no paid upgrade authorized. Do not weaken database access to roll back UI or mutate real balances to test.
