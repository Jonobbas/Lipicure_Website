# Test, accessibility and security report — 10 December 2026

Environment: Node 22.23, Next.js 14.2.35, Chromium (Playwright), container build.

## Commands run

| Command | Result |
|---|---|
| `npm ci` | passed |
| `npm run typecheck` (`tsc --noEmit`) | passed, no errors |
| `npm test` | **59 / 59 passed** (engine, NLU, profile, config, server replay, API handlers, secrets scan) |
| `npm run build` (synthetic, default env) | passed; `/research-interview` static, 4 API routes dynamic |
| `npm run build` (`NEXT_PUBLIC_VALIDATION_LAB_MODE=connected-test`) | passed |
| `e2e.mjs` against synthetic build | **12 / 12 passed** |
| `e2e.mjs` against connected-test build (`VALIDATION_LAB_SERVER_MODE=connected-test`) | **13 / 13 passed** |
| `npm run lint` | not run: the repository has no ESLint configuration and `next lint` would start an interactive setup |

## Coverage of handoff §14

| Requirement | Test |
|---|---|
| Consent accept / decline | engine: decline clears answers; typed "yes" accepted; consent text per mode |
| Anonymous participation | engine: recorded as `anonymous`; profile: empty form ⇒ anonymous |
| Routes A, B, C, D, E, F | engine: one test per route — questions asked/skipped, conversation class, eligibility |
| Primary-market-research eligibility | engine: customer route + firsthand + case ⇒ eligible; secondhand, no case, non-customer ⇒ not |
| Skip and back | engine: required vs optional skip; back clears dependants; route change re-asks role; first question |
| Unaided-answer locking | engine: no taxonomy option before lock; back/edit refused after; correction stored separately; e2e |
| Category randomisation | engine: differs per seed, stable per seed, "Other" last, no repeats across ranks |
| Exclusive options | engine: "None" cannot be combined |
| PII warning / redaction | engine + nlu: email, phone, link, PAN, Aadhaar-like removed and flagged; flag survives server replay |
| Confidential-information warning | engine + e2e: not stored or echoed until confirmed; health info refused outright |
| Prompt injection | engine + e2e: flagged; typed injection on a choice is refused; flow never moves |
| Optional profile consent | profile: store / follow-up / updates consents enforced separately |
| Invalid profile and contact details | profile + API: bad email, LinkedIn, country, formula, contact-in-text, extra fields refused |
| Submission failure and retry | API: storage failure ⇒ 502 "not saved"; idempotent retry; conflict on reused ID; e2e: aborted request then retry succeeds |
| Withdrawal reference | config: format and uniqueness; API: withdraw removes record and profile, identical response for unknown codes |
| Mobile layouts | e2e: iPhone 13 — no horizontal overflow, options ≥ 44 px tall |
| Keyboard-only use | e2e: consent, choice and typed answer via keyboard; focus moves to each new question |
| Screen-reader labels | e2e: `role="log"` polite live region, labelled progressbar, every button named, textarea labelled; errors use `role="alert"` |
| Reduced motion | e2e: message animation `none` under `prefers-reduced-motion` |
| Production build | both release builds pass |
| Regression of existing pages | e2e: 14 existing routes return 200; sitemap unchanged (route excluded); privacy section present |

Accessibility not yet verified: an automated axe audit and a manual NVDA/VoiceOver pass (recommended before Phase 3).

## Security findings

Addressed in this branch:
- Server never trusts a browser-built record — answers are replayed through the engine (tampering, wrong order, skipped
  consent, extra questions and off-route answers are refused; tested).
- Exact origin check (Origin header required), salted-hash per-instance rate limit, 48 KB body limit, content-type and JSON
  checks, strict field whitelists, honeypot, generic error messages, `cache-control: no-store`, `x-robots-tag: noindex`.
- Genuine collection needs two independent server flags plus two public build flags; defaults fall back to synthetic/disabled.
- No secrets or server-only environment variables in browser code (tested by a source scan).
- Spreadsheet formula injection: refused in profile fields; `csvSafe()` provided for any export.

Unresolved risks:
1. **Pre-existing, outside this feature:** Tailwind CSS is configured but `@tailwind` directives are never imported, so the
   site header, footer and Tailwind-styled pages (including `/research`) render largely unstyled on `main`. The interview
   uses its own CSS and is unaffected. Fixing this changes every page and needs a separate, reviewed change.
2. Rate limiting is per serverless instance — use a shared store before genuine release.
3. No durable store exists; connected-test currently validates but does not persist.
4. Free-text redaction and sensitive-information detection are pattern-based and imperfect; founder review of free text
   is still required before analysis or sharing.
5. Withdrawal by code alone means anyone holding the code can withdraw that response (by design; code is 128-bit random).
6. No Content-Security-Policy is set site-wide (pre-existing; noted in the November 2026 security audit).
