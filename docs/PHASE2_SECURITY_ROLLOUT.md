# Phase 2 production security rollout — 30 Dec 2026 IST

## Production status
PR #14 merged at e622e1e2c75946fc39a085404be2d5471bdbed8e and deployed successfully on Vercel. These migration files record the actual deployed SQL (header comments updated). Do not reapply them manually to production.

| Version | Scope |
|---|---|
| 20261230032658 | Campaign availability, submission integrity, historical labels |
| 20261230032732 | New registration and lead submission gates |
| 20261230033009 | Optional general/announcement in-app notices |

All migrations succeeded in Supabase project iquauabpgpacfzsajkdf. Read-only postchecks confirmed enabled triggers, intended function grants, two available campaigns, no unauthorized public campaign rows, unchanged lead/campaign/transaction totals (2/3/7), and eight existing notices. Registration on, maintenance off, optional in-app notices on; no setting values changed. Mandatory admin review and wallet procedures preserved. No real leads, customer accounts, notices or financial transactions were created for testing.

## Verification
Frontend regression tests: admin-settings, home-dashboard, campaign-marketplace, phase2-lead-security. Live signed-in partner/admin reads confirmed recorded statuses, timeline, existing verified wallet credit and status counts.
The exact SQL was exercised against synthetic PostgreSQL 17.5 via PGlite (production PostgreSQL 17.12). Cases include anonymous/active/blocked/admin reads, open/selected/expired/future/invalid campaigns, owner-only historical names, forged generated fields, same-partner duplicate, zero and positive quotas, registration/maintenance and optional notices. No hosted staging branch available on current plan; no paid branch created. This fixture is not a full hosted Supabase Auth, multi-session concurrency or payout test.

Reproduce locally (no production connection):
```sh
npm install --prefix /tmp/spl-p2-pg --no-audit --no-fund @electric-sql/pglite@0.3.14
PGLITE_MODULE=file:///tmp/spl-p2-pg/node_modules/@electric-sql/pglite/dist/index.js node tests/phase2-postgres-fixture.mjs
node tests/admin-settings.mjs
node tests/home-dashboard.mjs
node tests/campaign-marketplace.mjs
node tests/phase2-lead-security.mjs
```

## Scope and open decisions
- Selected campaigns remain draft-only until an explicit entitlement/grant model exists.
- Registration off or maintenance on pauses new registration; maintenance also pauses new leads. Existing account, wallet, support, security and admin recovery remain available.
- Optional in-app preference applies only to new general/announcement inserts, not wallet, warning or system alerts. Existing notice history remains.
- Optional email delivery provider not verified; never disable OTP/security mail based on this preference.
- No auto-approval: financial and lead review remain mandatory. Review RPC currently uses campaign reward at approval; policy for a changed campaign reward vs lead snapshot requires owner decision before changing financial behavior.
- Security advisors report callable definer functions and leaked-password protection warnings; review scope separately, preserving required access.
- Full concurrent multi-session and hosted signup/payout tests pending on approved isolated environment.

## Rollback
Do not restore insecure public policies merely to roll back frontend. Use a reviewed forward migration referencing previous exact policy definitions; preserve ownership, restricted-account and admin checks. Disabling new triggers would remove protections. Never roll back historical credits or change real business data to test. Confirm frontend compatibility if an RPC is removed. Keep all three applied migration versions in history.
