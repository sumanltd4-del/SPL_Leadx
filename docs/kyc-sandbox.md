# Cashfree Secure ID sandbox

Use Node 20+ on a machine with an IP approved for Secure ID sandbox access.
The CLI has no database connection. It only calls sandbox.cashfree.com. The deployed handler always uses production hosts and remains gated by SPL_CF_KYC_LIVE.

1. Run `node tests/kyc-cashfree.mjs` offline from the repository root.
2. Use a private terminal with test-only environment variables SPL_CF_TEST_CLIENT_ID, SPL_CF_TEST_SECRET, SPL_CF_TEST_PAN_TEMPLATE and SPL_CF_TEST_PHONE. Use a PAN-only template and an approved test phone. Never enter real personal data or payment keys. Keep values out of Git and logs.
3. Run `node scripts/kyc-sandbox.mjs start` once. Record the generated reference. To view the hosted link on a private interactive terminal, set SPL_CF_SHOW_TEST_LINK to yes. Do not share the link.
4. Run `node scripts/kyc-sandbox.mjs status REFERENCE` with that reference, including after a timeout. Check pending, failed, expired and successful test cases. Investigate unexpected hosts or response shapes before changing the allowlist.
5. Review identity matching, consent, retries, account permissions and face verification independently before enabling real checks. A sandbox result never verifies an SPL Leadx member.

[Setup](https://www.cashfree.com/docs/api-reference/vrs/getting-started) · [Hosted form](https://www.cashfree.com/docs/api-reference/vrs/v2/kyc-links/generate-form-link)
