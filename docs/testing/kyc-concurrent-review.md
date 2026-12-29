# KYC concurrent review verification

Run only on an isolated disposable PostgreSQL/Supabase environment with synthetic accounts and requests. Never use production credentials or real identity records.

## Fixture requirements
- Two distinct active administrator accounts (admin and super_admin).
- One normal user and one suspended administrator.
- A synthetic submitted personal_info_change_requests record with a valid supported profile field.
- A separate fresh request for each test case.

## Two-session concurrency test
Use two independent database connections, each with authenticated role and its own synthetic administrator JWT claims. In session A, begin a transaction, invoke public.admin_review_personal_info_request with the synthetic request ID and approve, and leave the transaction open. In session B, begin a transaction and invoke the same function for the same request with reject and a nonblank reason. Confirm B waits for A's row lock. Commit A. B must fail with SQLSTATE P0001 (already closed); roll back B. Repeat with reject winning and with two approvals.

After each test, verify exactly one final decision, exactly one corresponding review audit event, matching reviewer and completion timestamps, and profile changes only when approval wins.

## Additional cases
- Normal user, suspended admin, and anonymous caller: denied.
- Blank rejection reason: SQLSTATE 22023.
- Invalid decision: SQLSTATE 22023.
- Re-review of a closed request: SQLSTATE P0001.
- Force an audit insertion failure in disposable staging: verify request and profile changes roll back.

## Checkpoint
Live function definition inspected on 2026-12-29: active administrator checks, FOR UPDATE, terminal-state guard, rejection reason validation and atomic audit insertion present. No development database branch found. Runtime tests have not been executed. No production mutation authorized by this test plan.
