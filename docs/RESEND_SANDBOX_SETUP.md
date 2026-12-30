# SPL LEADX Resend setup — 30 December 2026

## Scope
The project is hosted on splleadx.vercel.app, which is not a user-controlled email DNS zone. Resend has no verified domains. The sending-only API key was created and saved in the Supabase Edge Functions encrypted Secrets dashboard, along with a restricted owner-only recipient. Do not print, commit, reveal, or copy either secret into a browser frontend, Vercel public variables or logs. Sandbox sender is onboarding@resend.dev. No production email, signup/OTP or password-reset sender is changed.

## Configuration
Supabase project: iquauabpgpacfzsajkdf. Secrets: SPL_RESEND_API_KEY (Resend Sending access only), SPL_RESEND_TEST_RECIPIENT (owner's email). Do not configure SMTP with the Resend sandbox sender for live auth. The administrator UI uses only the active session; no key is exposed to the frontend.

Function: `spl-resend-sandbox`, `verify_jwt=true`, verifies real Auth user and admin/active-account RPC checks. Only `status` and `send_test` allowed. Sends a static branded message only to the server-configured owner address, with Resend idempotency key based on UTC date. Repeated calls in the same date use the same idempotency key; provider response is acceptance, not confirmed delivery. Use Resend Emails dashboard for delivered status. No automated production sending, arbitrary recipient or template injection. No unrelated business data modified.

Tests: `node tests/resend-sandbox.mjs` (local synthetic fetch mocks, no real email). Use Settings and Notification Center after deployment; manually send test email and check provider dashboard.

## Later production activation
Obtain a custom domain whose DNS you control, preferably a dedicated mail subdomain. Follow Resend's verified domain and DNS instructions. Create a restricted domain-specific sending API key, rotate secrets safely, configure sender and safe outbound event policy, opt-in/transactional categories, quota, idempotent queue, delivery webhooks, bounce suppression and real test recipients. Do not allow the sandbox function to send arbitrary recipients. Keep Auth OTP/security email separate and unchanged until individually verified. Do not turn on customer email from the existing stored settings preference; it does not bypass the production lock.

Docs: https://resend.com/docs/dashboard/domains/introduction ; https://resend.com/docs/dashboard/api-keys/permissions ; https://supabase.com/docs/guides/functions/secrets .
