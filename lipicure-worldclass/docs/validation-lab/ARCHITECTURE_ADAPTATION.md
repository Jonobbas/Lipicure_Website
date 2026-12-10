# Architecture adaptation report — PURE-VOC-001 → LipiCure Venture Validation Lab

Reference: `Jonobbas/pure-materials-rd`, branch `founder/pure-voc-de-steps-01-04` (commit `f7394f3`),
`programmes/PURE-VOC-001/app`. The reference was read from a scratch copy; **no PURE file was modified, committed or pushed.**

## Target platform differences

| PURE | LipiCure | Consequence |
|---|---|---|
| Static HTML + vanilla ES modules, DOM-built UI | Next.js 14 App Router, React 18, TypeScript (strict) | Engine ported to TypeScript; UI rewritten as a React client component |
| Vercel functions / Cloudflare Pages functions under `api/` | Next.js route handlers under `app/api/research-interview/` | Handlers keep the Web `Request → Response` shape so they are unit-testable without Next |
| Cloudflare D1 / GitHub-sandbox storage, Resend notifications | No database, no email provider in this repository | Only `dry-run` (and a test-only `memory`) store; no notifications. A durable store is a founder decision |
| `node --test` on `.mjs` | No test runner in the site | `node --test` with Node's built-in TypeScript stripping; `allowImportingTsExtensions` added to `tsconfig.json` (no runtime effect) |
| Global stylesheet | Site uses Tailwind class names, but the Tailwind directives are **not** compiled on `main` (pre-existing) | Interview uses a self-contained CSS module, so it is styled regardless |

## Reused from PURE (concept and structure, re-implemented in TypeScript)

- **Deterministic node graph** with `deps`, `when`, `skippable`, `unaided`; `current / answer / back / edit / prune / reviewItems`.
- **Unaided-before-aided lock** via an explicit `transition` node; back/edit refuse to reopen unaided answers afterwards;
  post-exposure **corrections** stored separately and marked.
- **Seeded category shuffle** (mulberry32) with "Other" last.
- **Evidence-gap follow-ups**: one neutral question for the first missing dimension, at most one more for the first problem.
- **Guards**: option matcher with synonyms, non-answer detection, PII redaction, confidential-text gate (not echoed
  until confirmed), prompt-injection detection, follow-up neutrality guard and code guard for any future LLM layer.
- **Profile** validation with separate store / follow-up / updates consents; formula-injection and contact-in-text checks.
- **Server hardening**: method, content-type, size, JSON and field-whitelist checks; honeypot; salted-hash rate limiter;
  exact-origin checks; synthetic-only acceptance unless explicitly enabled; idempotent IDs with conflict detection;
  generic error messages; retry without data loss in the UI.
- Withdrawal-code format `W-` + 32 hex.

## Rewritten for LipiCure

- **Protocol** (`protocol.ts`): new consent texts per release mode (synthetic / connected-test / genuine draft), six respondent
  routes A–F plus "none", route-specific roles and opening case questions, firsthand-case screen, LipiCure segments,
  India-oriented region bands, consequences, workarounds, tests, decision-making-unit functions, purchase units, volume,
  transaction-frequency, INR spend and similar-organisation bands, barriers, pilot and referral questions. All original wording.
- **Taxonomy** (`taxonomy.ts`): 25 marine-lipid categories from handoff §8 plus "Other", with candidate-code rules.
- **Routing**: DMU and volume questions only for transacting routes (A–C); expert question for D/E/F; tests for A–E.
- **Record** (`buildRecord`): the handoff §9 record — primary-market-research eligibility (customer route **and** firsthand
  case **and** a described case), conversation class, evidence basis, DE-step sections, per-field
  recorded / inferred / hypothesis / unknown status, missing evidence, recommended founder follow-up, `declared: false`.
- **Server replay** (new): the browser sends the answer inputs, not a record. The server replays them through the same
  engine in protocol order and builds the record itself, so a tampered or out-of-order submission is refused and the
  stored record is always protocol-valid. (PURE validated a client-built record against a JSON schema.)
- **Health and credential text** is refused outright (cannot be confirmed through), in addition to the confidential gate.
- **Typed prompt-injection** on a choice question is refused rather than matched to an option.
- **No `/converse` endpoint and no LLM** in this release.

## Not transferred, and why

| PURE component | Reason |
|---|---|
| `knowledge.js` knowledge-bank probes and post-submission reading | No reviewed LipiCure evidence cards exist; probes would risk leading respondents. |
| `llm.mjs` / `/api/converse` | Not needed for synthetic; adds cost and a data processor. The guards needed for a future LLM are in `nlu.ts`. |
| Email-mode (`mailto`) collection, `package.js` | Not in the LipiCure release plan. |
| D1 / GitHub-sandbox store, `migrations/`, `notify.mjs`, deploy scripts | No approved database or email provider; creating one is out of scope for this branch. |
| Cloudflare `functions/` | LipiCure deploys on Vercel through Next.js. |
| Persistent shared rate limiting | Requires a managed key-value store; noted as a risk before genuine release. |
