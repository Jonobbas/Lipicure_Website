# Data flow and privacy report

## Synthetic release (this branch)

```
Respondent browser
  ├─ engine.ts (consent, routing, validation, redaction) — all in memory
  ├─ record built locally → shown in a collapsible panel for founder review
  └─ nothing sent: no fetch to /api/*, no storage, no cookies, no analytics, no external model
```

Verified by the browser test "nothing transmitted" (no request to `/api/` during a complete synthetic interview).
The API routes exist but return **503** because no server mode is configured.

## Connected-test release (prepared, not enabled)

```
Browser ── POST /api/research-interview/submit {response_id, withdrawal_reference, seed, answers, corrections}
   server: server-mode gate → origin check → rate limit → size/JSON/whitelist → honeypot
           → replay through engine (refuses invalid order/options/consent/sensitive text) → build record
           → store.putRecord (dry-run: validated, not stored)
Browser ── POST /contact {response_id, withdrawal_reference, profile}  → validateProfile → store.putProfile (separate)
Browser ── POST /withdraw {withdrawal_reference}                      → store.withdraw (same answer whether found or not)
```

The browser sends answer inputs that are already PII-redacted; the server redacts again (idempotent) and re-flags.

## Data minimisation

| Data | Where | Notes |
|---|---|---|
| Role, segment, region band, organisation-size band | research record | Bands, not country/city/company |
| Free-text case and follow-ups | research record | Emails, phone numbers, links, PAN- and Aadhaar-like numbers removed; confidential text needs explicit confirmation; patient/health and credential text refused |
| Spend | research record | Optional band only, with "Prefer not to answer" |
| Referral | research record | Role/sector/region only — names and contact details not requested and redacted if typed |
| Name, country, designation, organisation, email, LinkedIn | **separate** profile store | Only with "store these details" ticked; email/LinkedIn only with a follow-up or updates purpose |
| IP address | not stored | Rate limiter keeps a salted SHA-256 prefix in memory only; salt is per instance and never persisted |
| Timestamp, consent version, protocol version, response ID, withdrawal reference | research record | Required for audit and withdrawal |

Research records and profiles are linked only by the withdrawal reference, so either can be deleted on request.
No employer or respondent is identified in reporting without explicit permission (stated in consent and the privacy policy).

## Privacy policy

`/legal/privacy-policy` now has section 9, "Research interviews (LipiCure Venture Validation Lab)", covering purpose,
responsible entity, data collected, optional professional data and separate consents, no identification without
permission, service providers, retention, withdrawal / deletion / anonymisation, and the request route
(founder@lipicure.com, subject "Research Withdrawal"). It states plainly that the interview is currently a synthetic
preview. The specific retention end date is deliberately left to the consent screen, pending founder approval.

## Open privacy items (block genuine release)

1. Retention end date (consent placeholder `{{RETENTION_DATE}}`).
2. Restricted store choice, region, encryption, access list, backups and deletion procedure.
3. Whether a dedicated privacy/research mailbox replaces founder@lipicure.com.
4. Legal review of consent wording and the policy section under India's DPDP Act 2023 (notice, purpose limitation,
   withdrawal as easy as consent, grievance contact) and for any non-Indian respondents.
5. Shared (cross-instance) rate limiting and abuse monitoring.
