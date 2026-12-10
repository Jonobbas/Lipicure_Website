# LC-DE-001 — LipiCure Venture Validation Lab

**Route:** `/research-interview` · **Protocol:** `DE-STEPS-01-04-V1` · **Schema:** `lc-vvl-1`
**Release mode in this branch:** synthetic (browser-only). Nothing is transmitted or stored.

A conversational research interview that collects structured evidence for Disciplined Entrepreneurship
Steps 1–4 (market segmentation, beachhead selection, end-user profile, bottom-up beachhead TAM) for the
research boundary: *high-value marine lipid and omega-3 intermediates derived from Indian pelagic biomass
through quality-controlled, low-temperature processing*.

The interview never declares a beachhead market. Every record carries `de_steps.step2_beachhead_market.declared: false`;
the founder makes that decision across many interviews. Later steps (persona, use case, decision-making unit,
acquisition) are collected as context only and are not claimed complete.

## Files

| Path | Role |
|---|---|
| `app/research-interview/page.tsx` | Page (noindex/nofollow), LipiCure header and footer, release mode from env |
| `components/validation-lab/InterviewApp.tsx` | Conversational UI: renders prompts, forwards input to the engine |
| `components/validation-lab/validation-lab.module.css` | Scoped ocean/cyan styles; mobile-first; reduced motion; forced colours |
| `lib/validation-lab/protocol.ts` | Versions, consent texts per release mode, routes, options, question wording |
| `lib/validation-lab/taxonomy.ts` | 25-category LipiCure problem taxonomy + candidate-code rules |
| `lib/validation-lab/engine.ts` | Deterministic state machine: consent, order, routing, skip/back, locking, record builder |
| `lib/validation-lab/nlu.ts` | Option matching, evidence follow-ups, PII redaction, confidential/health/injection detection |
| `lib/validation-lab/profile.ts` | Optional professional profile with three separate consents |
| `lib/validation-lab/validation.ts` | Server-side payload check and **replay** of the interview through the engine |
| `lib/validation-lab/schemas.ts` | Record and profile types |
| `lib/validation-lab/config.ts` | Release-mode resolution, withdrawal references |
| `lib/validation-lab/server/*` | API handlers, rate limit, origin check, storage adapters (server-only) |
| `app/api/research-interview/{submit,contact,withdraw,health}/route.ts` | API routes |
| `test/validation-lab/*.test.ts` | Unit, security and scenario tests (`npm test`) |
| `test/validation-lab/e2e.mjs` | Browser tests: keyboard, mobile, reduced motion, regression, retry |

## Interview sequence

1. Consent (text differs per release mode) → 2. Anonymous by default / optional profile at the end →
3. Respondent route A–F (+ "None of these") → 4. Role (route-specific), segment, experience, region, organisation size,
firsthand case in the last 12 months → 5. Unaided recent-case question (route-specific wording; buyers and process users get
the handoff wording verbatim) → 6. Neutral evidence follow-up for the first missing dimension (consequence, frequency,
workaround, decision, evidence basis) and at most one more → 7. Up to two more unaided problems → 8. **Lock** →
9. Randomised taxonomy ranking (top 3) → 10. Severity, frequency, consequences (top problem) and evidence basis →
11. Workaround → 12. Tests and acceptance criteria (routes A–E) → 13. Decision-making unit: end user, champion, influencer,
technical approver, veto holder, economic buyer (routes A–C) → 14. Purchase unit, annual volume band, transaction frequency,
optional spend band, count of similar organisations (routes A–C) / expert-evidence question (D, E, F) → 15. Adoption barriers →
16. Pilot interest → 17. Referral (role/sector only, no names) → 18. Follow-up consent → 19. Review with edit and
post-exposure corrections → 20. Local completion (synthetic) or submission (connected-test / genuine), withdrawal code,
optional profile form.

No question mentions PEF, ultrasound, chitosan, HSAB, PEARL-X or any LipiCure product (enforced by a test). The 50-product
portfolio is not referenced anywhere in respondent-facing text.

## Release modes

| Mode | How it is enabled | What happens |
|---|---|---|
| synthetic (default) | nothing to set | Browser-only. No API call, no storage, no model. Record shown locally for founder review. |
| connected-test | `NEXT_PUBLIC_VALIDATION_LAB_MODE=connected-test` (build) **and** `VALIDATION_LAB_SERVER_MODE=connected-test` (runtime) | Answers replayed and validated on the server. Storage is **dry-run** (validated, not stored) because no test database is provisioned. |
| genuine | `NEXT_PUBLIC_VALIDATION_LAB_MODE=genuine` **and** `NEXT_PUBLIC_VALIDATION_LAB_GENUINE_APPROVED=true` (build), plus `VALIDATION_LAB_SERVER_MODE=genuine` **and** `ALLOW_REAL_RECORDS=true` (runtime), plus a durable store adapter that does not exist yet | Not available in this branch. Requires every item in `FOUNDER_APPROVALS.md`. |

Building the application never activates genuine collection: any unrecognised or incomplete setting falls back to synthetic,
and the API returns 503 unless a server mode is configured.

See also: [ARCHITECTURE_ADAPTATION.md](ARCHITECTURE_ADAPTATION.md) · [DATA_FLOW_AND_PRIVACY.md](DATA_FLOW_AND_PRIVACY.md) ·
[TEST_REPORT.md](TEST_REPORT.md) · [FOUNDER_APPROVALS.md](FOUNDER_APPROVALS.md) · [EVIDENCE_LOG_TEMPLATE.md](EVIDENCE_LOG_TEMPLATE.md) ·
[`../../.env.validation-lab.example`](../../.env.validation-lab.example)

## Commands

```bash
npm ci
npm test             # 59 unit / security / scenario tests (Node 22.18+ type stripping)
npm run typecheck
npm run build
npm start            # then, in another shell:
BASE_URL=http://localhost:3000 node test/validation-lab/e2e.mjs   # needs Playwright available to Node
```
