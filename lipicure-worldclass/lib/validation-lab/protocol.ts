// LipiCure Venture Validation Lab — interview protocol content (DE-STEPS-01-04-V1).
// Shared by the browser interview, the API routes and the Node tests. No DOM, no network.
// Adapted from the PURE-VOC-001 reference architecture; all wording here is original LipiCure wording.
// Scientific or consent wording changes require founder review and a new protocol/consent version.

export const PROTOCOL_VERSION = 'DE-STEPS-01-04-V1';
export const SCHEMA_VERSION = 'lc-vvl-1';
export const PROGRAMME_ID = 'LC-DE-001';

export type ReleaseMode = 'synthetic' | 'connected-test' | 'genuine';
export const RELEASE_MODES: ReleaseMode[] = ['synthetic', 'connected-test', 'genuine'];

// Consent version recorded per release mode, so every record states which consent text was shown.
export const CONSENT_VERSIONS: Record<ReleaseMode, string> = {
  synthetic: 'lc-synthetic-preview-1',
  'connected-test': 'lc-connected-test-1',
  // Genuine wording is a DRAFT: it must be approved by the founder before genuine collection is enabled.
  genuine: 'lc-genuine-draft-1',
};

export const RESEARCH_BOUNDARY =
  'high-value marine lipid and omega-3 intermediates derived from Indian pelagic biomass through quality-controlled, low-temperature processing';

const INTRO =
  'Hello — this is the LipiCure Venture Validation Lab. We are running a short research interview (about 10–12 minutes) to understand real problems in marine-oil and omega-3 ingredient value chains: sourcing, processing, quality, testing, purchasing and adoption. We are trying to learn about your experience, not to sell anything.';

export const CONSENT_TEXT: Record<ReleaseMode, string> = {
  synthetic: `${INTRO}\n\nThis is a SYNTHETIC PREVIEW. Please use fictional answers only. Nothing you type leaves this browser: answers are not transmitted, stored or sent to any AI model. Follow-up questions use fixed local rules.\n\nDo not enter patient data, medical records, personal details about others, employer-confidential or unpublished proprietary information.\n\nYou can skip questions, go back, and review everything before completing. Would you like to continue?`,
  'connected-test': `${INTRO}\n\nThis is a CONNECTED TEST of the research system. Please use fictional test answers only. When you press Submit at the end, your answers are sent to LipiCure's isolated test environment to check that the system works; test records are not used as research evidence and are deleted after testing. No AI model is used.\n\nDo not enter patient data, medical records, personal details about others, employer-confidential or unpublished proprietary information.\n\nYou can skip questions, go back, and review everything before submitting. Would you like to continue?`,
  // DRAFT — founder approval required (see docs/validation-lab/FOUNDER_APPROVALS.md).
  genuine: `${INTRO}\n\nThe interview is run by LipiCure Private Limited. Taking part is voluntary: you can skip any question or stop at any time. Please describe general experience only — do not share patient data, medical records, employer-confidential or unpublished proprietary information, or personal details about other people.\n\nYour answers stay in this browser until you press Submit. They are then stored in LipiCure's restricted research store, used only for market research and reported only in aggregate; no person or organisation is identified without explicit permission. Professional details are optional and stored separately from your answers. Data is kept until the end of this study and no later than {{RETENTION_DATE}}, then deleted or anonymised. To withdraw, email {{PRIVACY_EMAIL}} with your reference code. Follow-up questions use fixed rules; no external AI model is used.\n\nWould you like to continue?`,
};

export const CONSENT_OPTIONS = ['I agree', 'Not now'];
export const PARTICIPATION_OPTIONS = ['Take part anonymously', 'I may add optional professional details at the end'];

// ---- Respondent routes (handoff §6) ---------------------------------------------------------
export type RouteKey = 'A' | 'B' | 'C' | 'D' | 'E' | 'F' | 'X';
export const ROUTES: { key: RouteKey; label: string; conversation: ConversationClass }[] = [
  { key: 'A', label: 'I buy, specify or sell marine-oil / omega-3 ingredients', conversation: 'customer' },
  { key: 'B', label: 'I work in production, QA/QC, formulation, analytics or R&D with these ingredients', conversation: 'customer' },
  { key: 'C', label: 'I supply fish, side-streams, crude oil, cold-chain or storage', conversation: 'supplier' },
  { key: 'D', label: 'I am a scientist, analytical lab or pilot-facility provider', conversation: 'expert' },
  { key: 'E', label: 'I work in food, nutraceutical, export or testing regulation and compliance', conversation: 'regulatory' },
  { key: 'F', label: 'I am an incubator, investor, grant adviser or institution', conversation: 'ecosystem' },
  { key: 'X', label: 'None of these', conversation: 'other' },
];
export type ConversationClass = 'customer' | 'supplier' | 'expert' | 'regulatory' | 'ecosystem' | 'other';
export const routeByLabel = (label: unknown) => ROUTES.find((r) => r.label === label) || null;
export const CUSTOMER_ROUTES: RouteKey[] = ['A', 'B'];
// Routes asked about purchasing roles and volumes (people who transact in the value chain).
export const TRANSACTING_ROUTES: RouteKey[] = ['A', 'B', 'C'];

export const ROLES: Record<RouteKey, string[]> = {
  A: ['Procurement / sourcing', 'Product owner / brand manager', 'Business owner / director', 'Ingredient trader / export buyer', 'Contract manufacturer', 'Other'],
  B: ['Production / operations', 'QA / QC', 'Formulation / product development', 'Analytical laboratory', 'Regulatory / technical affairs', 'R&D', 'Other'],
  C: ['Fish processor / plant manager', 'Landing-centre or auction operator', 'Cold-chain / logistics', 'Fishmeal or fish-oil producer', 'Side-stream owner', 'Storage / warehousing', 'Other'],
  D: ['Academic researcher / professor', 'Analytical or testing laboratory', 'Pilot or scale-up facility', 'Bioprocess scientist', 'Other'],
  E: ['Food safety / FSSAI compliance', 'Nutraceutical regulatory affairs', 'Export compliance / inspection', 'Testing or certification body', 'Other'],
  F: ['Incubator / accelerator', 'Investor', 'Grant adviser / programme manager', 'Government or institutional representative', 'Other'],
  X: ['Student or early-career researcher', 'Consultant', 'Other'],
};

export const SEGMENTS = [
  'Nutraceuticals / dietary supplements',
  'Functional foods and beverages',
  'Pharmaceutical omega-3 ingredients',
  'Infant or specialised nutrition ingredients',
  'Animal feed / aquafeed',
  'Pet nutrition',
  'Cosmetics and personal care',
  'Fish processing and marine by-products',
  'Ingredient trading and export',
  'Contract manufacturing',
  'Research, testing or analytical services',
  'Other',
];

export const EXPERIENCE_BANDS = ['0–2 years', '3–5 years', '6–10 years', '11–20 years', '20+ years'];
// Region bands (not country or city) to lower re-identification risk in small samples.
export const REGIONS = [
  'India — South (Kerala, Tamil Nadu, Karnataka, Andhra Pradesh, Telangana, Puducherry)',
  'India — West (Gujarat, Maharashtra, Goa)',
  'India — East / North-East',
  'India — North / Central',
  'South / South-East Asia (outside India)',
  'Middle East',
  'Europe',
  'North America',
  'Other / prefer not to say',
];
export const ORG_SIZE = ['1–10 people', '11–50 people', '51–250 people', '251–1,000 people', 'More than 1,000 people', 'Prefer not to say'];

export const FIRSTHAND = [
  'Yes — I was directly involved',
  'Partly — I observed it closely',
  'No — I know of it from others',
  'No recent case',
];
export const FIRSTHAND_DIRECT = FIRSTHAND.slice(0, 2);

// ---- Unaided case questions (handoff §7) ----------------------------------------------------
export const OPENING_CASE: Record<RouteKey, string> = {
  A: 'Please walk me through the most recent marine-oil or omega-3 ingredient batch your team purchased, rejected, reformulated, processed or sent for additional testing. What happened, which requirement mattered, who made the decision, and what was the consequence?',
  B: 'Please walk me through the most recent marine-oil or omega-3 ingredient batch your team purchased, rejected, reformulated, processed or sent for additional testing. What happened, which requirement mattered, who made the decision, and what was the consequence?',
  C: 'Please walk me through the most recent lot of fish, side-stream, crude oil or meal that your operation handled and that was downgraded, rejected, discounted, stored longer than planned or tested again. What happened, which requirement mattered, who decided, and what was the consequence?',
  D: 'Please walk me through the most recent marine-lipid sample, project or scale-up request your team worked on where a result, method or capability became a problem. What happened, which requirement mattered, who decided, and what was the consequence?',
  E: 'Please walk me through the most recent marine-oil, omega-3 or fish-derived product case you saw that needed additional testing, documentation or approval. In general terms, what happened, which requirement mattered, and what was the consequence?',
  F: 'Please walk me through the most recent marine-ingredient or bioprocess venture or proposal you assessed. What evidence was missing or convincing, who made the decision, and what was the outcome?',
  X: 'Please walk me through the most recent situation you saw involving marine oils or omega-3 ingredients where something went wrong or needed extra work. What happened, which requirement mattered, and what was the consequence?',
};
export const NO_CASE = 'No recent case comes to mind';
export const NO_MORE = 'No further problems';
export const ANOTHER_PROBLEM =
  'Thank you. Is there another problem in this area — different from the one you described — that you have seen in practice?';

// Evidence follow-ups: one short neutral question per missing evidence dimension, in priority order.
export const EVIDENCE_ORDER = ['consequence', 'frequency', 'workaround', 'decision', 'evidence'] as const;
export type EvidenceDim = (typeof EVIDENCE_ORDER)[number];
export const EVIDENCE_QUESTIONS: Record<EvidenceDim, string> = {
  consequence: 'Thank you. When that happens, what is the consequence in practice?',
  frequency: 'Thank you. Roughly how often does something like that happen?',
  workaround: 'How is it handled or worked around today, if at all?',
  decision: 'Who was involved in deciding what to do about it — which roles, not names?',
  evidence: 'Is that from your own direct involvement, or from what colleagues or others report?',
};
export const CLARIFY_FOLLOWUP =
  'Could you say a little more — what actually happened, what it affected, and how it was handled?';
export const NON_ANSWER_PROMPT =
  'It sounds as if no specific case comes to mind — that is a useful answer too. Tap the option below, or describe any situation you have seen or heard about.';
export const SENSITIVE_WARNING =
  'This may include confidential, proprietary, personal or health information. Please keep answers general — describe the type of problem rather than customer or supplier names, batch or lot numbers, internal specifications, prices from documents, or any patient or medical information. You can rephrase, or confirm that it is general and non-confidential.';

// ---- Assisted section ----------------------------------------------------------------------
export const NONE_RANK = 'None of these / not sure';
export const SEVERITY = ['1', '2', '3', '4', '5', 'Unknown'];
export const FREQUENCY = ['1', '2', '3', '4', '5', 'Unknown'];
export const BASIS = ['Firsthand', 'Secondhand', 'Unknown'];
export const CONSEQUENCES = [
  'Batch rejected or returned', 'Rework, re-testing or reprocessing', 'Product reformulated', 'Supplier changed',
  'Launch or shipment delayed', 'Customer complaint', 'Higher cost', 'Lost sale or contract', 'Regulatory or documentation issue',
  'Other', 'None', 'Unknown', 'Prefer not to answer',
];
export const WORKAROUND = [
  'Extra testing or tighter incoming checks', 'Blending or reprocessing', 'Antioxidants, packaging or storage changes',
  'Switching or dual-sourcing suppliers', 'Accepting the loss or discount', 'No workaround', 'Other', 'Unknown',
];
export const TESTS = [
  'Peroxide value (PV)', 'Anisidine value (AV)', 'TOTOX', 'EPA/DHA content', 'Free fatty acids / acid value',
  'Heavy metals', 'Dioxins, PCBs or other contaminants', 'Microbiology', 'Odour / sensory panel', 'Colour',
  'Species / origin documentation', 'Certificate of analysis checks', 'Stability / shelf-life study', 'Other', 'Not sure / not applicable',
];
export const DMU_FUNCTIONS = [
  'Procurement / purchasing', 'QA / QC', 'Production / operations', 'R&D / formulation', 'Regulatory / technical affairs',
  'Owner / senior management', 'Finance', 'External customer or brand owner', 'Myself', 'Not applicable', 'Unknown',
];
export const PURCHASE_UNITS = ['Kilograms', 'Tonnes', 'Litres', 'Drums or IBCs', 'Batches or lots', 'Containers', 'Other', 'Unknown'];
export const VOLUME_BANDS = ['Under 100 kg a year', '100 kg – 1 tonne a year', '1 – 10 tonnes a year', '10 – 100 tonnes a year', 'More than 100 tonnes a year', 'Unknown', 'Prefer not to answer'];
export const TRANSACTION_FREQUENCY = ['Weekly or more often', 'Monthly', 'Quarterly', 'Seasonal / per fishing season', 'Once or twice a year', 'Ad hoc', 'Unknown'];
export const SPEND_BANDS = ['Under ₹5 lakh a year', '₹5 – 25 lakh a year', '₹25 lakh – 1 crore a year', '₹1 – 5 crore a year', 'More than ₹5 crore a year', 'Unknown', 'Prefer not to answer'];
export const SIMILAR_ORGS = ['Fewer than 10', '10 – 50', '50 – 200', '200 – 1,000', 'More than 1,000', 'Unknown'];
export const BARRIERS = [
  'Supplier qualification time or cost', 'Regulatory or customer approval', 'Lack of consistent batch data',
  'Price compared with current source', 'Minimum-order quantity', 'Supply continuity risk', 'Formulation or process compatibility',
  'Internal risk aversion', 'Testing capacity or turnaround', 'Other', 'Unknown',
];
export const PILOT = ['Yes — open to discussing a future pilot', 'Maybe — would need more information', 'No', 'Not my decision'];
export const REFERRAL = ['Yes — I can suggest a type of person or organisation', 'No'];
export const FOLLOWUP_CONSENT = ['No thanks', 'Yes, I may be open to a follow-up conversation'];

export const EXCLUSIVE = ['None', 'Unknown', 'Prefer not to answer', 'Not sure / not applicable'];

// Free-text synonyms used by the deterministic option matcher (typed answers to choice questions).
export const SYNONYMS: Record<string, string[]> = {
  'I agree': ['yes', 'agree', 'ok', 'okay', 'sure', 'continue', 'i agree', 'start'],
  'Not now': ['no', 'decline', 'not now', 'stop', 'later'],
  'Take part anonymously': ['anonymous', 'anonymously', 'stay anonymous'],
  [ROUTES[0].label]: ['buyer', 'procurement', 'purchasing', 'brand', 'importer', 'trader', 'sourcing'],
  [ROUTES[1].label]: ['qa', 'qc', 'quality', 'production', 'formulation', 'r&d', 'analytical', 'technical'],
  [ROUTES[2].label]: ['supplier', 'fish processor', 'processor', 'cold chain', 'cold-chain', 'landing', 'fishmeal', 'side-stream', 'logistics'],
  [ROUTES[3].label]: ['scientist', 'professor', 'academic', 'laboratory', 'lab', 'pilot facility', 'researcher'],
  [ROUTES[4].label]: ['regulatory', 'compliance', 'fssai', 'export inspection', 'certification'],
  [ROUTES[5].label]: ['incubator', 'investor', 'grant', 'accelerator', 'institution', 'vc'],
  'Nutraceuticals / dietary supplements': ['nutraceutical', 'supplement', 'capsule', 'softgel'],
  'Functional foods and beverages': ['functional food', 'beverage', 'fortified', 'food'],
  'Pharmaceutical omega-3 ingredients': ['pharma', 'pharmaceutical', 'api'],
  'Animal feed / aquafeed': ['feed', 'aquafeed', 'aquaculture', 'shrimp feed', 'poultry'],
  'Pet nutrition': ['pet', 'pet food'],
  'Cosmetics and personal care': ['cosmetic', 'personal care', 'skin care'],
  'Fish processing and marine by-products': ['fish processing', 'by-product', 'byproduct', 'fishmeal', 'surimi'],
  'Ingredient trading and export': ['export', 'trading', 'distribution'],
  'Yes — I was directly involved': ['yes', 'directly', 'firsthand', 'first-hand'],
  'No — I know of it from others': ['secondhand', 'second-hand', 'from others', 'heard'],
  Firsthand: ['first-hand', 'direct', 'directly', 'myself'],
  Secondhand: ['second-hand', 'indirect', 'reported'],
};

// Route-specific closing question for expert, regulatory and ecosystem conversations.
export const EXPERT_EVIDENCE_QUESTION: Partial<Record<RouteKey, string>> = {
  D: 'From your scientific or facility experience, which measurement, method or scale-up evidence is most often missing when marine-lipid projects move towards industry?',
  E: 'In general terms, which documentation, testing or approval step most often delays marine-oil or omega-3 products?',
  F: 'What evidence would you need to see before treating a marine-ingredient venture as credible?',
  X: 'Is there anything else about this area that you think we should understand?',
};
