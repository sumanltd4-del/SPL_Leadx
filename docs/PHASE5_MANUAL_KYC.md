# Phase 5 – voluntary PAN self-check
SPL LEADX is an individual project; there is no approved government requester authorization or verified API callback. No paid service has been activated. The public Income Tax portal lets the individual verify their own PAN details there. This feature merely records their self-reported match/issue, not PAN verification or completed KYC.

## Design
- The KYC user page links to the official portal and guide, displays a timeline and requires an explicit declaration before submitting one of two outcomes.
- The admin queue supports filters, pagination, acknowledging a request, marking a report reviewed, or requesting a new check. Review only changes manual status; it cannot unlock face verification or alter wallet or withdrawal rules.
- No PAN, DOB, Aadhaar, name, OTP, document, screenshot, link token, or sensitive form field is stored in the new workflow.
- Existing authenticated self RPC extended compatibly; legacy admin RPC preserved. New public invoker RPC calls a private-schema function which checks active admin/super_admin membership. Direct client table access remains revoked and RLS stays enabled. A report timestamp prevents reviewing a stale submission.
- Manual states: not_submitted → awaiting_review → reviewed or follow_up → awaiting_review. Existing provider PAN/face states stay independent.

## Rollout and testing
1. Apply 20261230153409_spl_phase5_manual_pan_review.sql before deploying the frontend. Existing frontend remains compatible.
2. Run tests/kyc-manual-review.sql in a single transaction, with an eligible active member and admin. It rolls back every synthetic test change and never communicates with any provider. Check resulting case counts.
3. Verify preview build and production routes. Do not submit or review real reports during smoke testing.
4. Frontend rollback: revert this change; the prior RPCs still work. Keep additive database fields to avoid destroying submissions. Do not drop data or revert trusted provider states without a separate reviewed migration.
5. Future automated verification requires approved provider credentials and legally appropriate onboarding, server-side callback validation, security review and separate authorization. Self-report never counts as provider verification.
