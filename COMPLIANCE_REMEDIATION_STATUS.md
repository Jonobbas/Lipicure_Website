# LipiCure Website Compliance Remediation Status

**Started:** 30 November 2026  
**Source audit:** `SECURITY_LEGAL_AUDIT_2026-11-30.md`  
**Current workstream:** Phase 0 technical controls

## Implemented in this workstream

| Audit finding | Status | Evidence |
|---|---|---|
| F-01 dependency vulnerabilities | Resolved in branch | Next.js upgraded from 14.2.35 to 16.4.6; PostCSS and Drei updated; `npm audit --audit-level=moderate` reports zero vulnerabilities |
| F-03 missing Tailwind output | Resolved in source, production verification pending | Tailwind directives restored; built CSS contains representative utilities including `.min-h-screen` and `.bg-ocean-950` |
| F-04 browser security headers | Implemented, production verification pending | Enforced CSP plus referrer, MIME-sniffing, clickjacking, permissions, opener and resource policies added to all routes |
| F-07 CI and dependency governance | Partially resolved | GitHub Actions build/audit/lint/secret scan and Dependabot configuration added; repository ruleset still requires repository-administrator configuration |
| F-09 environment-file protection | Resolved | `.env*` is ignored with an explicit exception for a sanitized `.env.example` |

## Verification completed

- Production build passes on Next.js 16.4.6.
- All 39 generated page paths complete static/dynamic route generation.
- Dependency audit reports zero known vulnerabilities.
- ESLint runs with zero errors and a documented 50-warning legacy baseline.
- The built route manifest contains the intended security headers.
- The built CSS contains the restored Tailwind utility selectors.

## Deferred decisions and controls

| Audit finding | Reason deferred | Decision/input needed |
|---|---|---|
| F-02 MCA Rule 26 particulars | Company data must not be guessed | Approved public telephone number and named query/grievance contact with designation |
| F-05 claims qualification | Scientific and business wording requires founder approval | Confirm which operational/outcome claims have evidence and which should be labelled concepts/targets |
| F-06 privacy/DPDP policy | Named responsibility required | Approve privacy/grievance contact; confirm mailbox retention and deletion period |
| F-08 repository visibility/licence | Board/IP decision | Keep public with a licence, or make private |
| F-11 incident response | Named operational ownership required | Nominate incident-response owner and monitored security email |

## Known follow-up technical debt

- Next.js 16 currently supports React 18 but reports that React 18 support is deprecated for Next.js 17. A separate React 19 plus React Three Fiber/Drei migration should be tested after this compliance release.
- The lint baseline contains legacy internal-anchor, editorial-escaping and experimental animation purity warnings. They remain visible in CI and should be reduced in a dedicated cleanup PR.
- Managed local browser preview could not start because the preview wrapper supplied an unsupported `--host` argument to the Next.js development server. Visual and CSP validation must therefore use the Vercel pull-request preview before merge.
