# Super Admin and scoped staff access
In production, the operator separately bootstrapped the explicitly requested, email-confirmed, already active admin into the private owner authority table. The versioned schema intentionally contains no user-specific account lookup or seed; a new environment must explicitly authorize and bootstrap its owner through a privileged operator. Never commit account emails or IDs to public source. Keep its existing legacy `user_roles.role='admin'` for compatibility with old admin RLS, RPCs and edge functions. The new authoritative access context reports `super_admin`. Never add delegated staff to the legacy admin role. This prevents access to legacy administrative RPCs, financial decisions and unscoped user data.

The access centre at /admin/access requires the designated owner plus an actual AAL2 Supabase session and verified MFA factor. Search exact registered email or partner UID; only active email-confirmed accounts may be assigned. Select a role label and one or more fixed permissions; review and confirm; only this function can persist a grant or revoke it. Version checking prevents stale changes and all mutations are audited. Owner authority cannot be assigned through the UI. Existing admin account is preserved; existing partner account remains usable on revoke.
 
Staff use /staff, visible in partner navigation when assigned. Every RPC verifies live session, active account, assigned module and AAL2; stale JWT metadata is not used as authority. Existing role remains a normal partner. Permissions:
- Campaigns: read catalog/status.
- Leads: read references and status (no customer PAN, customer contacts or reward mutation).
- Support: read ticket category/priority/status (no private messages).
- Finance: grouped withdrawal totals (no bank details, payout or approval).
- Members: grouped account-status counts (no member private details).
- KYC queue: read member code/self-report status; separate review permission allows acknowledgement, reviewed, follow-up, cannot review own case. No approved provider verification, identity change or wallet change.
No PAN image access, document OCR, selfie vault, lead/write/payment approval or arbitrary unrestricted admin role delegation is included. These must be ported individually with server-side scopes and security tests.

MFA enrollment uses Supabase TOTP on the live page, user controls QR and code. Do not ask for setup secret or OTP in chat. Real grant requires the owner to complete MFA; no real staff assigned during automated testing. Test synthetic auth session/role fixtures in a single rolled-back transaction. Production rollout: apply migration 20261230160238 before frontend; verify PR/Vercel; keep additive private authority records if frontend rolled back.

Session status migration 20261230161345 separates informational owner/role label from live session authority. Expired or revoked sessions display a fresh sign-in prompt, no scopes, no MFA and no data. All sensitive operations still enforce actual AAL2 and live session.

## Partner login routing and phone status isolation (31 Dec)
The Partner Portal authenticates first and checks the session-bound server context. A staff assignment routes to the scoped workspace and its MFA gate, not the full administrator dashboard. Existing legitimate global admins keep their existing route; an ordinary member cannot enter the admin shell. Profile routes and auth role state are bound to the current user ID. The mobile status RPC returns only the signed-in account's registered number plus a verified flag requiring a corresponding consumed SMS proof or confirmed Auth phone for that same number. Failure to confirm displays unavailable rather than leaking or inferring another account's verification. Existing mobile ownership, number lock and unique-index constraints are unchanged.
