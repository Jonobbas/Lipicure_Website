# Founder approvals required

Nothing below is approved. The current branch is a **synthetic** preview.

## Before Phase 2 — connected-test

- [ ] Review the interview wording, routes, taxonomy and answer bands (`lib/validation-lab/protocol.ts`, `taxonomy.ts`).
- [ ] Approve the connected-test consent text (`CONSENT_TEXT['connected-test']`).
- [ ] Choose an isolated **test** store (separate project/database from any future live store) and who may access it.
      Until then connected-test validates on the server but stores nothing (dry-run).
- [ ] Set Vercel **Preview** environment variables only: `NEXT_PUBLIC_VALIDATION_LAB_MODE=connected-test`,
      `VALIDATION_LAB_SERVER_MODE=connected-test`.
- [ ] Verify withdrawal end-to-end against the test store.

## Before Phase 3 — genuine interviews

- [ ] Consent wording (`CONSENT_TEXT.genuine`, version `lc-genuine-draft-1` → bump on approval).
- [ ] Privacy-policy section 9 (legal review, DPDP Act 2023).
- [ ] Retention end date (`NEXT_PUBLIC_VALIDATION_LAB_RETENTION_DATE`).
- [ ] Database, region, encryption and access controls; separation of research records and profiles.
- [ ] Withdrawal process and mailbox (`NEXT_PUBLIC_VALIDATION_LAB_PRIVACY_EMAIL`), response-time commitment.
- [ ] Notification workflow (if any) — no personal data in notifications.
- [ ] Shared rate limiting / abuse monitoring.
- [ ] Production environment variables: `NEXT_PUBLIC_VALIDATION_LAB_MODE=genuine`,
      `NEXT_PUBLIC_VALIDATION_LAB_GENUINE_APPROVED=true`, `VALIDATION_LAB_SERVER_MODE=genuine`, `ALLOW_REAL_RECORDS=true`,
      and (separately) `ALLOW_REAL_CONTACTS=true` for professional details.
- [ ] Final test report on the release candidate.
- [ ] Then: add `/research-interview` to `app/sitemap.ts` and remove the `noindex` metadata.
