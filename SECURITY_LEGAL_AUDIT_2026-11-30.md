# LipiCure Website — Technical, Security and Legal Compliance Audit

**Audit date:** 30 November 2026  
**Website:** https://www.lipicure.com  
**Audited revision:** main at 2e322b4  
**Classification:** Public-safe, sanitized report  
**Overall disposition:** Remediation required before material feature expansion

> This is a technical and compliance-readiness assessment, not a penetration-test certificate or legal opinion. Indian counsel or the Company Secretary should confirm statutory interpretations and final policy text. Sensitive operational details, credentials, personal addresses and exploit instructions are intentionally excluded because this repository is public.

## 1. Executive summary

LipiCure has a useful early-stage foundation. HTTPS works, HSTS is enabled, HTTP redirects to HTTPS, the production build passes, no high-confidence secrets were detected in the reviewed repository history, and the active site has no login, admin interface, application database or public write API. Privacy, terms, scientific-disclaimer and annual-return pages already exist.

The site is not ready for material feature expansion without remediation:

1. The installed dependency baseline has seven known vulnerable packages: one critical, three high and three moderate.
2. The home page does not display all corporate particulars required by Rule 26 of the Companies (Incorporation) Rules.
3. Tailwind utility CSS is not emitted, leaving legal and internal pages largely unstyled.
4. Standard browser security headers, including Content Security Policy, are missing.
5. Some prominent wording can imply an operating laboratory or validated outcomes beyond the evidence presently disclosed.
6. Privacy and incident-response readiness is incomplete ahead of core DPDP commencement scheduled for 13 May 2027.
7. The repository has no CI/security workflow, Dependabot configuration or ruleset.

| Severity | Count |
|---|---:|
| Critical | 1 |
| High | 4 |
| Medium | 6 |
| Low | 4 |

No exposed credential, active compromise, public customer database or exploitable login surface was found in the reviewed scope.

## 2. Scope and limitations

### In scope

- Public pages and observable response behaviour at www.lipicure.com.
- Current main source tree and available Git history.
- Next.js build, dependency and static source review.
- Credential-file and high-confidence secret-pattern review.
- Corporate disclosure, privacy, scientific-claim and incident-readiness checks relevant to an Indian private company website.
- Basic accessibility, SEO, form, endpoint and repository-governance review.

### Not performed

- Destructive, denial-of-service, credential or social-engineering testing.
- Authenticated testing because no account system exists.
- Access to Vercel, DNS, registrar, mailbox or other cloud administration.
- Full dynamic penetration testing by a dedicated scanner.
- Formal WCAG certification with multiple assistive technologies.
- Legal opinion, trademark clearance, tax review or regulated-product approval.

## 3. Completed audit plan

| Step | Activity | Method | Status |
|---:|---|---|---|
| 1 | Establish scope and protect existing work | Isolated worktree from remote main; existing uncommitted work untouched | Complete |
| 2 | Inventory architecture and routes | Repository tree, route manifest, packages, active and legacy app comparison | Complete |
| 3 | Validate build and dependencies | Clean install, production build and dependency advisory audit | Complete |
| 4 | Review code and secrets | Searched source and Git history for credentials, unsafe rendering, debug, storage, database and auth patterns | Complete |
| 5 | Inspect production controls | HTTPS, redirects, headers, robots, sitemap and representative routes | Complete |
| 6 | Inspect visual output | Home, legal index and contribution route in production browser | Complete |
| 7 | Review law and guidance | MCA, MeitY, CERT-In, FSSAI, India Code, OWASP, Next.js and Vercel primary sources | Complete |
| 8 | Classify and plan | Severity, acceptance criteria, owners and staged remediation | Complete |

## 4. Observed system profile

| Area | Observation |
|---|---|
| Application | Next.js 14 public informational website |
| Hosting indicators | Vercel response headers |
| Forms | Contribution form opens the visitor's email client through mailto; no server submission observed |
| Login/admin | None in the active application |
| Database | None in the active application |
| APIs | No public write API; RSS/feed route exists |
| Legal pages | Legal index, privacy, terms, scientific disclaimer and annual returns |
| Company disclosure | Partial on subpage footer; incomplete on separate home-page footer |
| Source | Public repository containing active and legacy application trees |

## 5. Audit findings

### F-01 — Vulnerable dependency baseline

**Severity: Critical | Status: Open**

The dependency audit reported seven vulnerable packages: one critical, three high and three moderate. Direct dependencies include Next.js 14.2.35 and PostCSS 8.4.49; transitive findings include Nano ID, source-map-js, postcss-selector-parser and UUID. React Three Drei also has a remediated release.

Some Next.js advisories are feature or deployment specific, so this does not prove every advisory is exploitable on LipiCure's deployment. It does prove the application is on a dependency line with known defects.

**Action:** Upgrade Next.js, PostCSS and affected dependencies in a separate branch; run build, route, visual and advisory regression tests; then add automated update and CI checks.

**Acceptance:** No unresolved critical or high finding without a documented applicability assessment and approved risk acceptance.

### F-02 — MCA landing-page particulars incomplete

**Severity: High | Status: Open**

Rule 26 requires an online company landing page to show the company name, registered office, CIN, telephone, fax if any, email, and the name of a person contactable for queries or grievances.

The current home page's bespoke footer omits the legal name, registered office, CIN, public telephone, corporate email and named contact. The shared subpage footer includes some items but still lacks a telephone and clearly named individual.

**Action:** Add verified company name, CIN, registered office, public telephone, founder@lipicure.com and approved named query/grievance contact to the home page. Do not invent missing information.

**Decision needed:** Approved public telephone and named contact/designation.

### F-03 — Legal and internal pages lose intended styling

**Severity: High | Status: Open**

Components use Tailwind classes, but the global stylesheet does not include the required Tailwind directives. Representative utility selectors were absent from generated CSS. The custom home page renders well, while the legal index appears largely unstyled.

**Action:** Restore correct Tailwind processing, rebuild, and test every legal route on desktop and mobile.

**Acceptance:** Utility rules appear in built CSS and all legal templates pass visual and responsive review.

### F-04 — Browser security headers incomplete

**Severity: High | Status: Open**

HSTS is present and HTTP redirects to HTTPS. Representative responses lacked Content-Security-Policy, X-Content-Type-Options, clickjacking protection, Referrer-Policy and Permissions-Policy.

**Action:** Inventory first- and third-party assets, deploy a restrictive CSP in report-only mode, resolve violations, enforce it, and add the remaining headers through Next.js or the hosting layer.

**Acceptance:** Header checks pass without breaking imagery, fonts, animation or navigation.

### F-05 — Operational and scientific maturity may be overstated

**Severity: High | Status: Open**

Prominent language includes “Autonomous Marine Biotech Lab,” “live project,” “active development,” “reduced harmful residues,” “higher value per kilogram,” and “licensable technologies.” The scientific disclaimer is helpful, but a separate disclaimer does not fully cure an unqualified impression from prominent copy.

**Action:** Distinguish concepts from operating infrastructure, simulation from measured evidence, targets from demonstrated outcomes, and exploratory IP from available technology. Use wording such as “research-stage concept,” “design target,” “uncalibrated simulation” and “experimental validation planned” where accurate.

**Acceptance:** A claim-evidence register maps every material claim to evidence, limitations, owner and approval date.

### F-06 — Privacy and DPDP readiness incomplete

**Severity: Medium | Status: Open**

The privacy page covers information types, purposes, sharing, retention/security, rights, cookies and contact. It needs an effective/updated date, version, named privacy/grievance contact, clearer retention schedule, incident route, and consent/withdrawal design for future collection.

Core DPDP notice, consent and Data Principal provisions are scheduled to commence on 13 May 2027. The current mailto flow limits server collection, but mailbox access, retention and deletion still require governance.

**Action:** Version the notice; name the responsible contact; document purpose, retention, recipients and deletion by data category; and finish DPDP readiness before commencement.

### F-07 — No automated CI or repository security governance

**Severity: Medium | Status: Open**

No GitHub Actions workflow, Dependabot configuration or repository ruleset was found. Public rulesets returned none; branch protection could not be conclusively verified through the available interface.

**Action:** Add clean-install, build, type/lint, dependency and secret checks; automated update PRs; mandatory pull requests; passing checks; and review requirements for dependency, security and legal-copy changes.

### F-08 — Public repository and legacy app create IP/maintenance risk

**Severity: Medium | Status: Open decision**

The repository is public, has no declared license and contains a duplicate legacy application and assets. Source visibility is permanent for existing clones even if the repository later becomes private.

**Action:** Decide whether publication is intentional. If proprietary, move private after deployment/access checks. If public, add counsel-approved license and contribution/IP terms. Archive or remove the unused legacy tree through a controlled PR.

### F-09 — Environment ignore pattern incomplete

**Severity: Medium | Status: Open**

Common environment files are ignored, but not every .env variant. No credential-bearing environment file was found in reviewed history.

**Action:** Ignore .env* while explicitly permitting a sanitized example if required. Add pre-commit and CI secret scanning plus a revocation/rotation procedure.

### F-10 — Formal WCAG 2.2 AA review needed

**Severity: Medium | Status: Open**

Positive features include several accessible labels and reduced-motion handling. Concerns include very small text, inconsistent selected-state semantics, uncertain modal focus trapping/escape behaviour, and the internal-page styling failure.

**Action:** After CSS repair, test keyboard operation, screen readers, zoom/reflow, contrast, focus order, target size and reduced motion. Correct button/tab semantics and programmatic selected state.

### F-11 — Incident-response workflow missing

**Severity: Medium | Status: Open**

No security.txt, incident playbook, severity model, evidence-retention procedure or named response owner was found. CERT-In directions include a six-hour reporting expectation for covered incidents after noticing or being informed.

**Action:** Create a private playbook with contacts, containment, Vercel/DNS/email escalation, evidence preservation, legal assessment and reporting decisions. Publish a minimal monitored /.well-known/security.txt.

### F-12 — Canonical host and metadata inconsistent

**Severity: Low | Status: Open**

Production uses www.lipicure.com while some metadata and sitemap entries use the apex host, which redirects. Canonical and social share metadata are incomplete.

**Action:** Choose one canonical host and align metadataBase, sitemap, canonical links and social metadata.

### F-13 — Wildcard CORS unnecessary

**Severity: Low | Status: Review**

Representative responses include Access-Control-Allow-Origin: *. This is low risk for public static content but unnecessary and unsafe as a future default for sensitive routes.

**Action:** Remove or restrict the header where cross-origin programmatic access is not needed. Never combine wildcard origins with credentials.

### F-14 — Dormant newsletter component is not production-ready

**Severity: Low | Status: Dormant**

An unused newsletter component simulates success without a subscription backend. It is not active on the inspected site.

**Action:** Remove it or keep it unshipped. Before activation, add explicit consent, processor disclosure, truthful result handling, unsubscribe, retention/deletion and appropriate opt-in.

### F-15 — Feed must escape future dynamic content

**Severity: Low | Status: Future hardening**

RSS XML currently uses trusted repository content. If CMS or user-controlled content is introduced, XML-escape and validate every interpolated value.

## 6. Eighteen-control security matrix

| Control | Status | Conclusion |
|---|---|---|
| API keys | Pass in scope | No high-confidence key/token found; automate scanning |
| Environment files | Partial | Common files ignored; wildcard and example policy needed |
| Admin | N/A today | No admin; security gate required before adding one |
| Login | N/A today | Future auth needs managed identity, MFA, secure sessions, recovery and abuse controls |
| Data minimization | Partial | No web database; email/mailbox data still needs retention governance |
| Forms | Partial | Mailto reduces backend exposure; server forms will need validation and anti-abuse |
| XSS | Partial/Good | React escaping used; no unsafe HTML/eval found; CSP missing |
| Rate limit | N/A today | Mandatory before any write, auth or public API endpoint |
| Endpoints | Pass with gate | Limited surface; authorize and validate every future route |
| CORS | Partial | Wildcard unnecessarily broad |
| Headers | Fail | HSTS passes; CSP and other hardening headers missing |
| Debug off | Pass | Production build observed; no active debug endpoint found |
| Updates | Fail | Vulnerable baseline and no update automation |
| Clean-up | Partial | Legacy app and unused components/assets remain |
| Files | Partial | No key/env exposure found; public source needs governance |
| Database | N/A today | Future DB needs private access, encryption, backups and logs |
| Passwords | N/A today | No password system; never build custom password storage |
| Git/secrets | Partial | Manual scan clean; automated scanning and protected rules absent |

## 7. Legal and regulatory matrix

| Requirement | Applicability | Status | Action |
|---|---|---|---|
| Rule 26 landing-page particulars | Applicable | Fail | Add verified company details, phone and named contact to home page |
| Companies Act section 92(3) annual return | After return exists/filing cycle | Future-ready foundation | Publish each filed return and disclose web-link in Board's report |
| IT/SPDI privacy framework where applicable | According to data handled | Partial | Version policy, name contact, document retention/security/requests |
| DPDP Act and Rules core duties | Scheduled 13 May 2027 | Readiness partial | Complete inventory, notices, rights, consent, processor and breach procedures |
| CERT-In directions | Covered incidents/entities | Process missing | Build monitoring, evidence, escalation and six-hour reporting decision workflow |
| Truthful consumer representations | Public marketing | Partial risk | Substantiate or qualify maturity and outcome claims |
| FSSAI advertising/claims | Conditional on food/product claims | Future gate | Regulatory review before nutritional or health claims |
| Drugs and Magic Remedies restrictions | Conditional on medicinal/disease claims | Future gate | Prohibit unapproved prevention, treatment or cure claims |
| E-commerce disclosures | Not current informational site | N/A today | Reassess before sales, subscriptions or payments |
| Copyright/trademark/assets | Always relevant | Partial/unverified | Maintain source and license register |
| Disclosure minimization | Always relevant | Pass/observe | Do not publish PAN/TAN, DIN, home addresses, signatures, DSC files or unnecessary capital details |

## 8. Positive controls

- HTTPS and HTTP-to-HTTPS redirect work.
- HSTS has a two-year maximum age.
- Clean production build completed successfully with build-time type/lint checks.
- Forty static routes were generated.
- No environment, private-key or certificate-container file was found.
- No high-confidence secret pattern was detected in reviewed refs.
- No dangerous HTML rendering, eval, document.write, browser storage, login, admin or application database was found in the active app.
- Contribution mailto content is encoded and warns against sensitive submissions.
- Privacy, terms, scientific disclaimer and annual-return pages exist.
- Scientific disclaimer distinguishes simulations/models from experimental evidence.
- robots.txt, sitemap and RSS are available.
- Several controls have accessible labels and reduced-motion handling.

## 9. Remediation roadmap

### Phase 0 — 0 to 48 hours

| Action | Owner | Evidence |
|---|---|---|
| Upgrade vulnerable framework/build dependencies in test branch | Engineering | Build, route/visual tests and advisory scan |
| Restore internal/legal page styling | Engineering/design | Desktop/mobile evidence |
| Add Rule 26 particulars after phone/contact confirmation | Director, Company Secretary, engineering | Verified home-page disclosure |
| Qualify unsupported maturity/outcome claims | Scientific lead and legal reviewer | Approved claim-evidence register |
| Add CSP report-only and baseline headers | Engineering | Header scan and CSP review |

### Phase 1 — within 7 days

| Action | Owner | Evidence |
|---|---|---|
| Enforce tested CSP and headers | Engineering | Production verification |
| Add CI, update automation, secret scan and protected main | Repository admin | Required checks/ruleset |
| Version privacy notice and name responsible contact | Privacy owner/counsel | Published approved notice |
| Create incident playbook and security.txt | Security owner | Tabletop and monitored address |
| Decide repo visibility/license strategy | Board/IP counsel | Recorded and implemented decision |

### Phase 2 — within 30 days

| Action | Owner | Evidence |
|---|---|---|
| Complete WCAG 2.2 AA audit/remediation | Design/engineering | Automated and manual report |
| Remove/archive legacy app and unused heavy assets | Engineering | Clean tree and reduced build scope |
| Align canonical/social/search metadata | Engineering/communications | Canonical/sitemap/share verification |
| Establish monitoring, backup, rollback and deployment ownership | Operations | Tested runbook |
| Complete DPDP readiness before 13 May 2027 | Privacy owner/counsel | Data map, notices, rights and processor register |

## 10. Mandatory future feature gates

| Future feature | Controls required before launch |
|---|---|
| Server contact/newsletter | Validation, length limits, rate limit, consent/notice, secure processor, retention/deletion and monitoring |
| Accounts/login | Managed identity, MFA for privilege, secure sessions, recovery controls, rate limit, audit logs and authorization tests |
| Admin portal | Separate privileged access, least privilege, MFA, no indexing and immutable audit trail |
| Database | Private networking, encryption, least-privilege identity, backups/restore test, retention and deletion |
| Payments/e-commerce | Consumer terms, refunds/cancellation, processor compliance, verified webhooks, order/tax controls |
| Health/diagnostic data | Legal assessment, explicit purpose/consent as applicable, access logging and breach process |
| Product/health claims | Scientific substantiation and FSSAI/drug/consumer-law review as applicable |
| CMS/user content | Encoding, sanitization, moderation, upload controls, CSP and abuse reporting |

## 11. Decisions required

1. Which public telephone number should be displayed?
2. Who is the named query/grievance contact and what designation should be shown?
3. Should the repository remain public, and under which license?
4. Should the dormant newsletter be removed or developed later?
5. Which prominent claims have evidence now, and which must be labelled concepts or targets?

## 12. Retest checklist

- [ ] Clean install and production build.
- [ ] No unaccepted critical/high dependency item.
- [ ] Full-history secret scan.
- [ ] Desktop/mobile visual test of each template.
- [ ] Keyboard, focus, zoom, contrast and screen-reader test.
- [ ] HTTPS, HSTS, CSP and security-header verification.
- [ ] Rule 26 details matched to approved records.
- [ ] Privacy, terms and disclaimer versions/contacts checked.
- [ ] Canonical host, sitemap, robots and social metadata checked.
- [ ] CI, updates and protected main tested.
- [ ] Incident tabletop completed.
- [ ] Company Secretary/legal sign-off recorded.

## 13. Primary references

- MCA, Companies (Incorporation) Third Amendment Rules, 2016 — Rule 26: https://www.mca.gov.in/Ministry/pdf/CompaniesThridAmendementRules_28072016.pdf
- MCA, Companies Act, 2017 amendment to section 92(3): https://www.mca.gov.in/Ministry/pdf/CAAct2017_05012018.pdf
- MCA, Management and Administration Amendment Rules, 2020: https://www.mca.gov.in/Ministry/pdf/Rule_29082020.pdf
- India Code, Companies Act, 2013: https://www.indiacode.nic.in/indiacode/handle/123456789/2114
- MeitY, DPDP commencement notification, 13 November 2025: https://www.meity.gov.in/static/uploads/2025/11/c56ceae6c383460ca69577428d36828b.pdf
- MeitY, Digital Personal Data Protection Rules, 2025: https://www.meity.gov.in/static/uploads/2025/11/53450e6e5dc0bfa85ebd78686cadad39.pdf
- MeitY, SPDI Rules, 2011: https://www.meity.gov.in/sites/upload_files/dit/files/GSR313E_10511%281%29.pdf
- CERT-In directions: https://www.cert-in.org.in/Directions70B.jsp
- FSSAI advertising and claims: https://www.fssai.gov.in/food-law/regulations/amendments/advertising-claims
- OWASP HTTP headers: https://cheatsheetseries.owasp.org/cheatsheets/HTTP_Headers_Cheat_Sheet.html
- OWASP XSS prevention: https://cheatsheetseries.owasp.org/cheatsheets/Cross_Site_Scripting_Prevention_Cheat_Sheet.html
- OWASP input validation: https://cheatsheetseries.owasp.org/cheatsheets/Input_Validation_Cheat_Sheet.html
- OWASP secrets management: https://cheatsheetseries.owasp.org/cheatsheets/Secrets_Management_Cheat_Sheet.html
- Next.js production checklist: https://nextjs.org/docs/pages/guides/production-checklist
- Vercel production checklist: https://vercel.com/docs/production-checklist

## 14. Conclusion

LipiCure is presently a public informational site, not an exposed transactional system. Its small backend surface materially reduces current attack risk. The urgent work is precise: upgrade dependencies, restore legal-page styling, complete MCA home-page disclosure, add browser security headers and ensure scientific/operational wording matches the company's actual stage.

The following priority is institutional: protected development workflow, privacy and incident readiness, accessibility validation, and a deliberate public-source/IP policy. Completing these controls before adding accounts, databases, payments or regulated claims will prevent avoidable security and compliance debt.
