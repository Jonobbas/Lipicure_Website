# Evidence log template — founder interviews and secondary evidence

The chatbot produces `evidence_stream: "chatbot_interview"` records only. Founder-led interviews and academic, industry or
market evidence are logged with the same field names so the three streams can be compared — but **counted separately**.
Never add supplier, scientific, regulatory or ecosystem conversations to customer-interview counts.

| Field | Founder interview | Secondary evidence |
|---|---|---|
| `evidence_stream` | `founder_interview` | `secondary_evidence` |
| `response_id` | new UUID | new UUID |
| `respondent_key` | private key from the founder's contact sheet (never a name here) | — |
| `case_key` | `CASE-<id>-<n>` | — |
| `respondent_route.key` | A–F / X | — |
| `primary_market_research.eligible` | true only for A/B with a firsthand case | false |
| `evidence_basis` | firsthand / secondhand / unknown | `literature`, `industry_report` or `market_data` (note in `source`) |
| `source` | — | citation, DOI or URL, publication date |
| `candidate_market_segment` | | |
| `recent_case`, `problems[]` | interviewer notes (no confidential detail) | summary of finding |
| `current_workaround`, `consequence`, `frequency`, `severity` | | |
| `specification.tests`, `acceptance_criteria` | | |
| `decision_making_unit.*` | functions, not names | |
| `economics.*` | bands | sourced figures with units and year |
| `pilot_interest`, `referral` | | — |
| `field_status.*` | recorded / inferred / hypothesis / unknown | |
| `missing_evidence`, `recommended_follow_up` | | |
| `de_steps` relevance | 1, 2, 3, 4 | 1, 2, 3, 4 |
| `collected_at` | | |

Keep the founder log in the restricted store chosen for genuine collection, not in this repository.
