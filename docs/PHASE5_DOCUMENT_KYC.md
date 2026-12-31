# Phase 5: protected manual PAN document review

This optional workflow is separate from the existing PAN self-report / hosted-provider status. It does not validate a PAN with the government or perform automated liveness/biometric matching. It never updates provider PAN/face status, verified DOB, trusted-name field, bank records or wallet/payout status.

## Operation

- Member uploads their own PAN card image and captures a selfie using getUserMedia. JPEG re-encoding strips source metadata and limits payload size. English Tesseract OCR worker, WASM core and data are built and served from the same site, not sent to a third-party OCR service. User corrects name, PAN and DOB fields locally.
- Member confirms adult/own-document consent and submits two JPEGs plus name, masked PAN suffix and consent version. Full PAN and DOB are not persisted as separate structured fields.
- Only the active Super Admin with a verified MFA factor and current AAL2 session can open pending evidence. Existing scoped self-report staff permissions do not grant this sensitive permission. Owner cannot review their own case.
- Reviewer visually compares the PAN and selfie, manually transcribes printed name and last four PAN characters, attests age/name/photo review and approves/rejects. A preexisting conflicting trusted profile name blocks approval; manual approval does not overwrite that trusted field. A successful approval updates profiles.full_legal_name and shows manual document status in profile.
- Cases expire in seven days; evidence becomes inaccessible at decision/expiry and is scheduled for deletion 30 days post decision. Users may withdraw pending requests or erase retained reviewed evidence earlier. The reviewed name, masked PAN suffix and audit record remain. Backups/WAL can retain encrypted copies according to infrastructure retention.
- Evidence is stored as AES-256 OpenPGP encrypted bytes in a private RLS schema with a server-generated Vault key. Authenticated users cannot directly select private tables, decrypt images, invoke key or scheduler functions. Review opens and decisions are audited. No public bucket or permanent document URL.
- Collection defaults disabled, requires a verified Super Admin factor, current scheduled retention sweep, encryption key and restrictive SQL logging settings. Super Admin must explicitly enable collection from KYC review centre. No paid plan, third-party KYC API or new project required.
- Strict server cap: 50 retained cases, one pending / one approved per member, three submissions per week, <=512 KiB per JPEG. This is deliberately conservative until capacity planning is complete. No server-side proof of document authenticity or camera liveness; malicious clients can submit fabricated evidence. Review and operational/legal suitability must be assessed by the owner before accepting actual documents.

## Smoke tests

- Client parser tests with synthetic inputs; browser-only OCR assets verified during build.
- Run a transaction-rolled-back test with synthetic image bytes, fixture auth sessions, no real personal document, and assert restrictions and lifecycle. Never enroll a real MFA factor programmatically or query decrypted secrets.
- Production check: ensure retention cron active and last sweep recent, no unexpected evidence, no unauthorized table/function grants, owner enrolled MFA. Then owner can enable collection. Check browser capture using synthetic image and camera only with a willing test user, not real identity data during testing.

## Activation readiness hardening
- The retention job runs every five minutes. Collection requires a real successful scheduled run within 20 minutes **and** a recent sweep heartbeat, instead of trusting the initial manual sweep. An inactive or modified job, unsafe logging, missing key or missing verified owner MFA causes collection to fail closed.
- MFA-authorized Super Admin can view a read-only readiness checklist, latest successful scheduled run and evidence capacity. The UI disables activation until checks pass; the database enforces the same readiness conditions. No private key or evidence is exposed by the health RPC.

## Unified user KYC screen and OCR reliability
The member KYC screen now uses only the document wizard and privacy link. Legacy hosted provider/self-report records and admin queue remain intact, but duplicate user controls and misleading provider progress are removed. Profile status refers to the current manual document case. A separate cancellable OCR controller runs the pinned self-hosted engine, shows initialization progress, times out safely, and supports a second recognition pass and compatibility retry. Browser image fallback and a higher-resolution local scan improve mobile and older card layout suggestions. All OCR outputs remain editable and unverified until the authorized manual review. No full PAN/DOB fields or OCR text are separately transmitted.

## Review reliability / account isolation (31 Dec)
The queue labels a reviewer's own request as requiring independent review, and does not show the image-open action on that row. The existing server prohibition remains authoritative. Approval requires exact transcription matching the submitted details; the screen now identifies mismatch, expired review window, MFA failure, trusted-name conflict and unavailable evidence separately. A wrong OCR suggestion requires correction/resubmission, not silent overwrite. The owner cannot approve their own KYC and an alternate account operated by the same person is not an independent reviewer.
