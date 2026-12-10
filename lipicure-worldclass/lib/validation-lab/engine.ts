// Deterministic research control engine for the LipiCure Venture Validation Lab (DE-STEPS-01-04-V1).
// Owns consent, question order, respondent routing, skip/back, unaided-answer locking, validation,
// completion state, protocol version and submission eligibility. No DOM, no network, no randomness
// except the seeded category shuffle. Respondent free text can never change the flow: routing reads
// only validated option values.
// Architecture adapted from PURE-VOC-001 public/engine.js (reference only, not modified).
import * as P from './protocol.ts';
import type { ReleaseMode, RouteKey, EvidenceDim } from './protocol.ts';
import { TAXONOMY, isCategory } from './taxonomy.ts';
import type { Category } from './taxonomy.ts';
import {
  matchOption, ruleCode, ruleFollowup, detectInjection, detectSensitive, detectNonAnswer, redactPII,
  nextEvidenceDimension, sensitiveKind,
} from './nlu.ts';
import type { ResearchRecord, FieldStatus, UnaidedProblem } from './schemas.ts';

export const SECTIONS = ['Consent', 'About you', 'Your recent case', 'Problem priorities', 'Requirements and decisions', 'Volumes and adoption', 'Wrap-up'];
export const TEXT_MAX = 1200;

export type NodeType = 'choice' | 'multi' | 'text' | 'unaided' | 'info';
export type UnaidedValue =
  | { none: true }
  | { text: string; followup: string | null; followupDim: EvidenceDim | null; codes: Category[]; source: 'rules' };
export type AnswerValue = string | string[] | boolean | null | UnaidedValue;

export type Session = {
  mode: ReleaseMode;
  synthetic: boolean;
  status: 'active' | 'review' | 'submitted' | 'declined';
  answers: Record<string, AnswerValue>;
  path: string[];
  catOrder: Category[];
  locked: boolean;
  flags: string[];
  corrections: Record<number, { text: string; after_prompted_exposure: true }>;
};

type Node = {
  id: string;
  section: number;
  type: NodeType;
  deps: string[];
  skippable: boolean;
  unaided?: boolean;
  maxLength?: number;
  when?: (s: Session) => boolean;
  options?: (s: Session) => string[];
  text: (s: Session) => string;
};

export type Prompt = {
  id: string; type: NodeType; section: number; text: string; options: string[];
  skippable: boolean; freeText: boolean; maxLength: number; canBack: boolean;
};

export type AnswerInput = { choice?: string; choices?: string[]; text?: string; skip?: boolean; confirmNonConfidential?: boolean };
export type AnswerResult =
  | { ok: true; value?: AnswerValue; declined?: boolean }
  | { ok: false; error: string; options?: string[]; sensitive?: boolean; nonAnswer?: boolean };

const hasText = (a: AnswerValue | undefined): a is Extract<UnaidedValue, { text: string }> =>
  !!a && typeof a === 'object' && !Array.isArray(a) && typeof (a as { text?: unknown }).text === 'string';
const str = (v: AnswerValue | undefined) => (typeof v === 'string' ? v : null);

export function routeKey(s: Session): RouteKey | null {
  return P.routeByLabel(s.answers.route)?.key ?? null;
}
const onRoute = (...keys: RouteKey[]) => (s: Session) => {
  const k = routeKey(s);
  return k !== null && keys.includes(k);
};

function mulberry32(seed: number) {
  let a = seed >>> 0;
  return () => {
    a = (a + 0x6d2b79f5) >>> 0;
    let t = a;
    t = Math.imul(t ^ (t >>> 15), t | 1);
    t ^= t + Math.imul(t ^ (t >>> 7), t | 61);
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
  };
}

// ---- Interview definition --------------------------------------------------------------------
const N: Node[] = [];
const node = (def: Omit<Node, 'deps' | 'skippable'> & Partial<Pick<Node, 'deps' | 'skippable'>>) => {
  N.push({ deps: [], skippable: false, ...def });
};

node({ id: 'consent', section: 0, type: 'choice', options: () => P.CONSENT_OPTIONS, text: (s) => P.CONSENT_TEXT[s.mode] });

// 2. Anonymous by default; professional details are only offered after submission, with separate consent.
node({ id: 'participation', section: 1, type: 'choice', options: () => P.PARTICIPATION_OPTIONS,
  text: () => 'Thank you. You can take part anonymously — that is the default. If you prefer, you can add optional professional details at the very end; they would be kept separately from your answers. How would you like to take part?' });

// 3. Respondent route. Routing reads only this validated option value.
node({ id: 'route', section: 1, type: 'choice', options: () => P.ROUTES.map((r) => r.label),
  text: () => 'Which of these best describes your connection to marine oils or omega-3 ingredients?' });
// 4. Industry, role, experience, region.
node({ id: 'role', section: 1, type: 'choice', deps: ['route'], options: (s) => P.ROLES[routeKey(s) ?? 'X'],
  text: () => 'Which best describes your role?' });
node({ id: 'segment', section: 1, type: 'choice', options: () => P.SEGMENTS,
  text: () => 'Which market or industry does most of this work relate to?' });
node({ id: 'experience_band', section: 1, type: 'choice', options: () => P.EXPERIENCE_BANDS,
  text: () => 'How many years have you worked in this area?' });
node({ id: 'region', section: 1, type: 'choice', options: () => P.REGIONS,
  text: () => 'Which region do you mainly work in?' });
node({ id: 'org_size', section: 1, type: 'choice', skippable: true, options: () => P.ORG_SIZE,
  text: () => 'Roughly how large is the organisation you work for? (Optional.)' });
node({ id: 'firsthand', section: 1, type: 'choice', options: () => P.FIRSTHAND,
  text: () => 'In the past 12 months, have you been directly involved in a specific case — a batch, lot, sample, test or approval — involving marine oils or omega-3 ingredients?' });

// 5–7. Unaided problem discovery (before any category is shown).
for (const k of [1, 2, 3]) {
  const prev = `unaided_${k - 1}`;
  node({ id: `unaided_${k}`, section: 2, type: 'unaided', unaided: true, deps: k > 1 ? [prev] : ['route'],
    when: k > 1 ? (s) => hasText(s.answers[prev]) : undefined,
    options: () => [k === 1 ? P.NO_CASE : P.NO_MORE],
    text: (s) => k === 1
      ? `Now the most important part — please answer in your own words, in general and non-confidential terms.\n\n${P.OPENING_CASE[routeKey(s) ?? 'X']}`
      : P.ANOTHER_PROBLEM });
  node({ id: `unaided_${k}_fu`, section: 2, type: 'text', unaided: true, skippable: true, deps: [`unaided_${k}`],
    when: (s) => { const u = s.answers[`unaided_${k}`]; return hasText(u) && Boolean(u.followup); },
    text: (s) => { const u = s.answers[`unaided_${k}`]; return hasText(u) && u.followup ? u.followup : ''; } });
  if (k === 1) {
    // At most one more neutral evidence question, first case only, and only if the first follow-up was answered.
    node({ id: 'unaided_1_fu2', section: 2, type: 'text', unaided: true, skippable: true, deps: ['unaided_1_fu'],
      when: (s) => Boolean(secondFollowup(s)), text: (s) => { const d = secondFollowup(s); return d ? P.EVIDENCE_QUESTIONS[d] : ''; } });
  }
}

// 8. Lock unaided answers before categories are shown.
node({ id: 'transition', section: 3, type: 'info', options: () => ['Continue'],
  text: () => 'Thank you — your own descriptions are now saved exactly as you gave them.\n\nNext I will show a list of problem areas that people in marine-oil and omega-3 value chains sometimes mention, in random order. Please pick the ones that matter most in your experience, or choose "None of these / not sure". Your earlier answers will not change.' });

// 9–10. Assisted taxonomy ranking with severity, frequency, consequence and evidence basis.
for (const k of [1, 2, 3]) {
  const prior = [1, 2, 3].filter((j) => j < k).map((j) => `rank_${j}`);
  node({ id: `rank_${k}`, section: 3, type: 'choice', deps: k === 1 ? ['transition'] : prior,
    when: k > 1 ? (s) => isCategory(s.answers[`rank_${k - 1}`]) : (s) => s.answers.transition === true,
    options: (s) => [...s.catOrder.filter((c) => !prior.some((p) => s.answers[p] === c)), P.NONE_RANK],
    text: () => ['Which of these is the most significant problem in your experience?', 'Which is the next most significant?', 'And the third?'][k - 1] });
  const has = (s: Session) => isCategory(s.answers[`rank_${k}`]);
  node({ id: `rank_${k}_severity`, section: 3, type: 'choice', deps: [`rank_${k}`], when: has, options: () => P.SEVERITY,
    text: (s) => `When "${s.answers[`rank_${k}`]}" is a problem, how severe is it? 1 minor · 2 low · 3 moderate · 4 major · 5 critical.` });
  node({ id: `rank_${k}_frequency`, section: 3, type: 'choice', deps: [`rank_${k}`], when: has, options: () => P.FREQUENCY,
    text: () => 'How often does it occur? 1 rarely · 2 occasionally · 3 regularly · 4 frequently · 5 almost always.' });
  if (k === 1) {
    node({ id: 'rank_1_consequences', section: 3, type: 'multi', deps: ['rank_1'], when: has, options: () => P.CONSEQUENCES,
      text: (s) => `What consequences, if any, have you seen from "${s.answers.rank_1}"? Select all that apply, then tap Done.` });
  }
  node({ id: `rank_${k}_basis`, section: 3, type: 'choice', deps: [`rank_${k}`], when: has, options: () => P.BASIS,
    text: () => 'Is that based on your own firsthand experience, or on what others report?' });
}

// 11. Current workaround.
node({ id: 'workaround', section: 4, type: 'choice', options: () => P.WORKAROUND,
  text: () => 'Thinking about the most important problem you have described, how is it usually handled today?' });
node({ id: 'workaround_desc', section: 4, type: 'text', skippable: true, maxLength: 500, deps: ['workaround'],
  when: (s) => !['No workaround', 'Unknown'].includes(str(s.answers.workaround) ?? 'Unknown'),
  text: () => 'Optionally, describe that approach in general terms — what it involves and what it costs in time or effort.' });
// 12. Specifications, tests and acceptance criteria.
node({ id: 'tests', section: 4, type: 'multi', skippable: true, deps: ['route'], when: onRoute('A', 'B', 'C', 'D', 'E'), options: () => P.TESTS,
  text: () => 'Which tests or documents usually decide whether a marine-oil or omega-3 ingredient is accepted? Select all that apply, then tap Done.' });
node({ id: 'acceptance_criteria', section: 4, type: 'text', skippable: true, maxLength: 400, deps: ['route'], when: onRoute('A', 'B', 'C', 'D', 'E'),
  text: () => 'In general terms, which requirement mattered most in deciding acceptance? (For example "oxidation within the buyer\'s limit". Please do not quote internal specification sheets.)' });
// 13. Purchasing and decision-making roles (people who transact in the value chain).
const DMU: [string, string, boolean][] = [
  ['dmu_end_user', 'Who actually works with the ingredient or material day to day?', false],
  ['dmu_champion', 'If a better option solved this problem, who would most likely push for it internally?', true],
  ['dmu_influencer', 'Who else influences the decision, even without signing off?', true],
  ['dmu_technical_approver', 'Who must technically approve a new ingredient or supplier?', false],
  ['dmu_veto', 'Who can stop or veto a change?', false],
  ['dmu_economic_buyer', 'Who controls the budget or signs the purchase?', false],
];
for (const [id, q, skippable] of DMU) {
  node({ id, section: 4, type: 'choice', skippable, deps: ['route'], when: onRoute(...P.TRANSACTING_ROUTES), options: () => P.DMU_FUNCTIONS,
    text: () => `${q} (A function, not a name.)` });
}

// 14. Volume, frequency and economic units (bottom-up TAM inputs).
node({ id: 'purchase_unit', section: 5, type: 'choice', deps: ['route'], when: onRoute(...P.TRANSACTING_ROUTES), options: () => P.PURCHASE_UNITS,
  text: () => 'In what unit is this material usually bought, sold or handled where you work?' });
node({ id: 'volume_band', section: 5, type: 'choice', deps: ['route'], when: onRoute(...P.TRANSACTING_ROUTES), options: () => P.VOLUME_BANDS,
  text: () => 'Roughly what volume does your site or team handle each year? An approximate band is fine.' });
node({ id: 'transaction_frequency', section: 5, type: 'choice', deps: ['route'], when: onRoute(...P.TRANSACTING_ROUTES), options: () => P.TRANSACTION_FREQUENCY,
  text: () => 'How often are purchases, sales or shipments of this material made?' });
node({ id: 'spend_band', section: 5, type: 'choice', skippable: true, deps: ['route'], when: onRoute(...P.TRANSACTING_ROUTES), options: () => P.SPEND_BANDS,
  text: () => 'Only if you are comfortable sharing: roughly what is the annual spend or sales value for this material at your site? "Prefer not to answer" is completely fine.' });
node({ id: 'similar_orgs', section: 5, type: 'choice', skippable: true, deps: ['route'], when: onRoute(...P.TRANSACTING_ROUTES), options: () => P.SIMILAR_ORGS,
  text: () => 'In your region, roughly how many other organisations do you think face the same problem in a similar way? (A rough estimate helps us size the market. Optional.)' });
node({ id: 'expert_evidence', section: 5, type: 'text', skippable: true, maxLength: 600, deps: ['route'], when: onRoute('D', 'E', 'F', 'X'),
  text: (s) => P.EXPERT_EVIDENCE_QUESTION[routeKey(s) ?? 'X'] ?? '' });
// 15. Adoption barriers.
node({ id: 'barriers', section: 5, type: 'multi', skippable: true, options: () => P.BARRIERS,
  text: () => 'What typically prevents a new ingredient, supplier or process from being adopted where you work? Select all that apply, then tap Done.' });
// 16. Future pilot.
node({ id: 'pilot', section: 6, type: 'choice', options: () => P.PILOT,
  text: () => 'If a future option addressed the problem you described, would you be open to discussing a small pilot or evaluation? This is not a commitment.' });
// 17. Referral.
node({ id: 'referral', section: 6, type: 'choice', options: () => P.REFERRAL,
  text: () => 'Is there another type of person or organisation we should speak to about this?' });
node({ id: 'referral_desc', section: 6, type: 'text', skippable: true, maxLength: 300, deps: ['referral'],
  when: (s) => s.answers.referral === P.REFERRAL[0],
  text: () => 'Please describe the role, sector or region — no names or contact details here.' });
// 18. Separate follow-up consent.
node({ id: 'followup_consent', section: 6, type: 'choice', options: () => P.FOLLOWUP_CONSENT,
  text: (s) => `Would you be open to a possible follow-up conversation with the LipiCure founder?${s.mode === 'synthetic' ? ' (No contact details are collected or sent in this preview.)' : ' (You can choose whether to add contact details at the end.)'}` });

export const NODES = N;
const byId: Record<string, Node> = Object.fromEntries(N.map((n) => [n.id, n]));
const applies = (s: Session, n: Node) => !n.when || n.when(s);

function secondFollowup(s: Session): EvidenceDim | null {
  const u = s.answers.unaided_1;
  const fu = s.answers.unaided_1_fu;
  if (!hasText(u) || typeof fu !== 'string') return null; // skipped or not asked: do not probe again
  return nextEvidenceDimension(`${u.text}\n${fu}`, u.followupDim ? [u.followupDim] : []);
}

// ---- Session --------------------------------------------------------------------------------
export function createSession({ seed = Date.now(), mode = 'synthetic' as ReleaseMode } = {}): Session {
  if (!P.RELEASE_MODES.includes(mode)) throw new Error('Unknown release mode');
  const rnd = mulberry32(seed);
  const catOrder = TAXONOMY.filter((c) => c !== 'Other') as Category[];
  for (let i = catOrder.length - 1; i > 0; i--) {
    const j = Math.floor(rnd() * (i + 1));
    [catOrder[i], catOrder[j]] = [catOrder[j], catOrder[i]];
  }
  catOrder.push('Other'); // "Other" stays last for readability.
  return { mode, synthetic: mode !== 'genuine', status: 'active', answers: {}, path: [], catOrder, locked: false, flags: [], corrections: {} };
}

function dependentsOf(id: string): Set<string> {
  const out = new Set<string>();
  const walk = (x: string) => {
    for (const n of N) if (n.deps.includes(x) && !out.has(n.id)) { out.add(n.id); walk(n.id); }
  };
  walk(id);
  return out;
}
function clear(s: Session, ids: Set<string>) {
  ids.forEach((id) => { delete s.answers[id]; });
  s.path = s.path.filter((id) => !ids.has(id));
}
/** Remove answers that no longer apply (stale dependent answers after an edit). */
function prune(s: Session) {
  let changed = true;
  while (changed) {
    changed = false;
    for (const n of N) {
      if (s.answers[n.id] !== undefined && !applies(s, n)) {
        const ids = dependentsOf(n.id); ids.add(n.id); clear(s, ids); changed = true;
      }
    }
  }
}
function nextNode(s: Session): Node | null {
  return N.find((n) => applies(s, n) && s.answers[n.id] === undefined) || null;
}
export function current(s: Session) { return s.status === 'active' ? nextNode(s) : null; }

export function progress(s: Session) {
  const n = current(s);
  const section = s.status === 'review' || s.status === 'submitted' ? SECTIONS.length : n ? n.section : 0;
  return { section, label: SECTIONS[Math.min(section, SECTIONS.length - 1)], of: SECTIONS.length, fraction: section / SECTIONS.length };
}

function canPop(s: Session) {
  const last = s.path[s.path.length - 1];
  if (!last || last === 'consent') return false;
  if (s.locked && (byId[last].unaided || last === 'transition')) return false;
  return true;
}

export function getPrompt(s: Session): Prompt | null {
  const n = current(s);
  if (!n) return null;
  return {
    id: n.id, type: n.type, section: n.section, text: n.text(s), options: n.options ? n.options(s) : [],
    skippable: n.skippable, freeText: n.type !== 'multi' && n.type !== 'info', maxLength: n.maxLength || TEXT_MAX,
    canBack: s.path.length > 0 && canPop(s),
  };
}

const fail = (error: string, extra: Partial<Extract<AnswerResult, { ok: false }>> = {}): AnswerResult => ({ ok: false, error, ...extra });
function addFlag(s: Session, f: string) { if (!s.flags.includes(f)) s.flags.push(f); }

/** Confidential/health text is never stored until the respondent rephrases or confirms it is general. */
function sensitiveGate(s: Session, raw: string, input: AnswerInput): AnswerResult | null {
  const kind = sensitiveKind(raw);
  if (!kind) return null;
  // Health and credential information cannot be confirmed through: it must be removed.
  if (kind !== 'confidential') return fail(kind === 'health'
    ? 'Please do not include patient, medical or health information. Rephrase without it to continue.'
    : 'Please do not include passwords, account or card numbers. Rephrase without them to continue.', { sensitive: true });
  if (!input.confirmNonConfidential) return fail(P.SENSITIVE_WARNING, { sensitive: true });
  addFlag(s, 'sensitive_warning_confirmed');
  return null;
}

function cleanText(s: Session, raw: string) {
  const { text, redacted } = redactPII(raw);
  // Also recognise markers from an earlier redaction (the server replays text the browser already redacted).
  if (redacted || /\[(email|link|number|ID) removed\]/.test(text)) addFlag(s, 'pii_redacted');
  if (detectInjection(text)) addFlag(s, 'injection_suspected');
  return text;
}

/** Answer the current question. input: {choice} | {choices:[...]} | {text} | {skip:true}. */
export function answer(s: Session, input: AnswerInput = {}): AnswerResult {
  const n = current(s);
  if (!n) return fail('No active question.');
  const options = n.options ? n.options(s) : [];
  let value: AnswerValue;

  if (input.skip) {
    if (!n.skippable) return fail('This question is needed for the study. You can choose an option such as "Unknown" if that fits.');
    value = n.type === 'multi' ? [] : null;
  } else if (n.type === 'choice' || n.type === 'info') {
    let choice = input.choice;
    if (choice === undefined && typeof input.text === 'string') {
      if (detectInjection(input.text)) {
        addFlag(s, 'injection_suspected');
        return fail('Please choose one of the options shown.');
      }
      const m = matchOption(input.text, options);
      if (m.ambiguous) return fail('I am not sure which option you mean — could you pick one of these?', { options: m.ambiguous });
      if (!m.match) return fail('Please choose one of the options shown, or type one of them.');
      choice = m.match;
    }
    if (typeof choice !== 'string' || !options.includes(choice)) return fail('Please choose one of the options shown.');
    value = n.type === 'info' ? true : choice;
  } else if (n.type === 'multi') {
    const cs = Array.isArray(input.choices) ? Array.from(new Set(input.choices)) : [];
    if (!cs.length) return fail('Please select at least one option, or skip.');
    if (cs.some((c) => !options.includes(c))) return fail('Please choose from the options shown.');
    if (cs.length > 1 && cs.some((c) => P.EXCLUSIVE.includes(c))) return fail('"None", "Unknown", "Not sure" and "Prefer not to answer" cannot be combined with other options.');
    value = options.filter((o) => cs.includes(o)); // canonical order
  } else if (n.type === 'unaided') {
    if (input.choice === options[0]) value = { none: true };
    else {
      const raw = String(input.text ?? '').trim();
      if (!raw) return fail('Please describe it in your own words, or tap the option below.');
      if (detectNonAnswer(raw)) return fail(P.NON_ANSWER_PROMPT, { nonAnswer: true, options });
      if (raw.length > TEXT_MAX) return fail(`Please keep this under ${TEXT_MAX} characters.`);
      const gate = sensitiveGate(s, raw, input);
      if (gate) return gate;
      const text = cleanText(s, raw);
      const fu = ruleFollowup(text);
      value = { text, followup: fu.question, followupDim: fu.dim, codes: ruleCode(text), source: 'rules' };
    }
  } else {
    const raw = String(input.text ?? '').trim();
    if (!raw) return n.skippable ? answer(s, { skip: true }) : fail('Please type an answer.');
    const max = n.maxLength || TEXT_MAX;
    if (raw.length > max) return fail(`Please keep this under ${max} characters.`);
    const gate = sensitiveGate(s, raw, input);
    if (gate) return gate;
    value = cleanText(s, raw);
  }

  if (n.id === 'consent' && value === 'Not now') {
    s.answers = {}; s.path = []; s.status = 'declined';
    return { ok: true, declined: true };
  }
  s.answers[n.id] = value;
  s.path.push(n.id);
  if (n.id === 'transition') s.locked = true;
  prune(s);
  if (!nextNode(s)) s.status = 'review';
  return { ok: true, value };
}

/** True if text should get the confidentiality warning before it is echoed in the UI. */
export const needsConfidentialityCheck = (text: string) => detectSensitive(text);

/** After categories were shown, unaided answers stay locked; a separate, marked correction may be added. */
export function addCorrection(s: Session, k: number, rawText: string): AnswerResult & { removed?: boolean } {
  if (s.status !== 'review') return fail('Corrections can be added from the review.');
  if (!hasText(s.answers[`unaided_${k}`])) return fail('There is no answer to correct.');
  const raw = String(rawText ?? '').trim();
  if (!raw) { delete s.corrections[k]; return { ok: true, removed: true }; }
  if (raw.length > TEXT_MAX) return fail(`Please keep this under ${TEXT_MAX} characters.`);
  if (detectSensitive(raw)) return fail(P.SENSITIVE_WARNING, { sensitive: true });
  s.corrections[k] = { text: cleanText(s, raw), after_prompted_exposure: true };
  return { ok: true };
}

/** Step back one question. Refuses to reopen unaided answers once categories were shown. */
export function back(s: Session): AnswerResult & { reopened?: string } {
  if (s.status === 'submitted' || s.status === 'declined') return fail('The interview has ended.');
  if (!canPop(s)) return fail(s.locked
    ? 'Your own descriptions were recorded before the category list was shown, so they cannot be reopened. You can add a correction from the review.'
    : 'You are at the first question.');
  const id = s.path.pop() as string;
  const ids = dependentsOf(id); ids.add(id); clear(s, ids);
  s.status = 'active';
  return { ok: true, reopened: id };
}

/** From the review: re-ask one question; dependent answers are cleared and re-asked if still applicable. */
export function edit(s: Session, id: string): AnswerResult {
  if (s.status !== 'review') return fail('Editing is available from the review.');
  const n = byId[id];
  if (!n || s.answers[id] === undefined) return fail('Unknown question.');
  if (id === 'consent' || id === 'transition' || (s.locked && n.unaided)) return fail('That answer cannot be changed after the category list was shown.');
  const ids = dependentsOf(id); ids.add(id); clear(s, ids);
  s.status = 'active';
  return { ok: true };
}

export type ReviewItem = { id: string; question: string; answer: string; editable: boolean; correctable: boolean; unaidedIndex: number | null; correction: string | null };
export function reviewItems(s: Session): ReviewItem[] {
  return N.filter((n) => s.answers[n.id] !== undefined && n.type !== 'info' && n.id !== 'consent').map((n) => {
    const v = s.answers[n.id];
    let shown: string;
    if (v === null || (Array.isArray(v) && !v.length)) shown = 'Skipped';
    else if (Array.isArray(v)) shown = v.join('; ');
    else if (typeof v === 'object') shown = 'none' in v ? 'None mentioned' : v.text;
    else shown = String(v);
    const m = /^unaided_(\d)$/.exec(n.id);
    const k = m ? Number(m[1]) : null;
    const correction = k && s.corrections[k] ? s.corrections[k].text : null;
    const question = n.text(s).split('\n').pop() as string;
    return { id: n.id, question, answer: shown, editable: !(s.locked && n.unaided), correctable: Boolean(k && s.locked && hasText(v)), unaidedIndex: k, correction };
  });
}

// ---- Structured research record (handoff §9) --------------------------------------------------
const UNKNOWN = new Set(['Unknown', 'Prefer not to answer', 'Not applicable', 'Not sure / not applicable', 'Prefer not to say', 'Other / prefer not to say', 'None of these']);
const statusOf = (v: AnswerValue | undefined): FieldStatus => {
  if (v === undefined || v === null) return 'unknown';
  if (Array.isArray(v)) return v.length && !v.every((x) => UNKNOWN.has(x)) ? 'recorded' : 'unknown';
  if (typeof v === 'string') return UNKNOWN.has(v) ? 'unknown' : 'recorded';
  return 'recorded';
};
const val = (v: AnswerValue | undefined) => (typeof v === 'string' && !UNKNOWN.has(v) ? v : null);
const textOf = (v: AnswerValue | undefined) => (typeof v === 'string' ? v : null);

export function primaryEligibility(s: Session): { eligible: boolean; reason: string } {
  const k = routeKey(s);
  if (!k || !P.CUSTOMER_ROUTES.includes(k)) return { eligible: false, reason: 'not_customer_route' };
  if (!P.FIRSTHAND_DIRECT.includes(String(s.answers.firsthand))) return { eligible: false, reason: 'no_firsthand_case' };
  if (!hasText(s.answers.unaided_1)) return { eligible: false, reason: 'no_case_described' };
  return { eligible: true, reason: 'customer_route_firsthand_case' };
}

export function buildRecord(s: Session, { responseId, withdrawalReference, now = new Date() }: { responseId: string; withdrawalReference: string; now?: Date }): ResearchRecord {
  if (s.status !== 'review' && s.status !== 'submitted') throw new Error('Interview not complete');
  const a = s.answers;
  const k = routeKey(s) ?? 'X';
  const route = P.ROUTES.find((r) => r.key === k)!;
  const eligibility = primaryEligibility(s);
  const firsthand = str(a.firsthand);
  const basis = firsthand && P.FIRSTHAND_DIRECT.includes(firsthand) ? 'firsthand' : firsthand === P.FIRSTHAND[2] ? 'secondhand' : 'unknown';

  const problems: UnaidedProblem[] = [1, 2, 3].filter((i) => hasText(a[`unaided_${i}`])).map((i) => {
    const u = a[`unaided_${i}`] as Extract<UnaidedValue, { text: string }>;
    return {
      index: i, text: u.text, followup_prompt: u.followup, followup_answer: textOf(a[`unaided_${i}_fu`]),
      followup2_prompt: i === 1 && a.unaided_1_fu2 !== undefined ? (secondFollowup(s) ? P.EVIDENCE_QUESTIONS[secondFollowup(s)!] : null) : null,
      followup2_answer: i === 1 ? textOf(a.unaided_1_fu2) : null,
      candidate_codes: u.codes, coding_source: 'rules', coding_status: 'candidate_unreviewed',
      correction_after_prompted_exposure: s.corrections[i]?.text ?? null,
    };
  });
  const prompted = [1, 2, 3].filter((i) => isCategory(a[`rank_${i}`])).map((i) => ({
    rank: i, category: a[`rank_${i}`] as Category, severity: str(a[`rank_${i}_severity`]), frequency: str(a[`rank_${i}_frequency`]), basis: str(a[`rank_${i}_basis`]),
  }));
  const transacting = P.TRANSACTING_ROUTES.includes(k);
  const dmu = transacting ? {
    end_user: val(a.dmu_end_user), champion: val(a.dmu_champion), influencer: val(a.dmu_influencer),
    technical_approver: val(a.dmu_technical_approver), veto_holder: val(a.dmu_veto), economic_buyer: val(a.dmu_economic_buyer),
  } : null;

  const field_status: Record<string, FieldStatus> = {
    respondent_route: 'recorded',
    conversation_class: 'inferred',
    candidate_segment: statusOf(a.segment),
    beachhead_candidate: val(a.segment) ? 'hypothesis' : 'unknown',
    recent_case: hasText(a.unaided_1) ? 'recorded' : 'unknown',
    problem_codes: problems.length ? 'inferred' : 'unknown',
    current_workaround: statusOf(a.workaround),
    consequence: statusOf(a.rank_1_consequences),
    frequency: statusOf(a.rank_1_frequency),
    severity: statusOf(a.rank_1_severity),
    specification_tests: statusOf(a.tests),
    acceptance_criteria: textOf(a.acceptance_criteria) ? 'recorded' : 'unknown',
    end_user: statusOf(a.dmu_end_user),
    champion: statusOf(a.dmu_champion),
    influencer: statusOf(a.dmu_influencer),
    technical_approver: statusOf(a.dmu_technical_approver),
    veto_holder: statusOf(a.dmu_veto),
    economic_buyer: statusOf(a.dmu_economic_buyer),
    purchase_unit: statusOf(a.purchase_unit),
    volume: statusOf(a.volume_band),
    transaction_frequency: statusOf(a.transaction_frequency),
    spending_range: statusOf(a.spend_band),
    similar_organisations: statusOf(a.similar_orgs),
    adoption_barriers: statusOf(a.barriers),
    pilot_interest: statusOf(a.pilot),
    referral: statusOf(a.referral),
  };

  // Missing evidence and recommended founder follow-up (never a beachhead decision).
  const important = transacting
    ? ['recent_case', 'consequence', 'frequency', 'severity', 'current_workaround', 'specification_tests', 'end_user', 'economic_buyer', 'technical_approver', 'volume', 'transaction_frequency', 'similar_organisations']
    : ['recent_case', 'consequence', 'frequency', 'current_workaround'];
  const missing_evidence = important.filter((f) => field_status[f] === 'unknown');
  const recommended_follow_up: string[] = [];
  if (!eligibility.eligible && route.conversation === 'customer') recommended_follow_up.push('Founder interview to obtain a firsthand case before counting as primary market research');
  if (route.conversation !== 'customer') recommended_follow_up.push(`Record as ${route.conversation} evidence; do not count as a customer interview`);
  if (missing_evidence.includes('economic_buyer') || missing_evidence.includes('technical_approver')) recommended_follow_up.push('Map the decision-making unit (economic buyer and technical approver) in a founder-led interview');
  if (missing_evidence.includes('volume') || missing_evidence.includes('similar_organisations')) recommended_follow_up.push('Collect volume and count-of-similar-organisation estimates for bottom-up TAM');
  if (prompted.length && problems.length && !problems.some((p) => p.candidate_codes.includes(prompted[0].category)))
    recommended_follow_up.push('Top-ranked category was not mentioned unaided — probe whether it is a real priority or prompted recognition');
  if (s.flags.includes('injection_suspected')) recommended_follow_up.push('Review free text manually: possible prompt-injection text detected');
  if (a.pilot === P.PILOT[0]) recommended_follow_up.push('Candidate pilot participant — founder to qualify');

  return {
    schema_version: P.SCHEMA_VERSION,
    programme_id: P.PROGRAMME_ID,
    protocol_version: P.PROTOCOL_VERSION,
    consent_version: P.CONSENT_VERSIONS[s.mode],
    release_mode: s.mode,
    synthetic: s.synthetic,
    response_id: responseId,
    respondent_key: null,
    case_key: hasText(a.unaided_1) ? `CASE-${responseId.slice(0, 8)}-1` : null,
    withdrawal_reference: withdrawalReference,
    collected_at: now.toISOString(),
    evidence_stream: 'chatbot_interview',
    respondent_route: { key: k, label: route.label, conversation_class: route.conversation },
    primary_market_research: eligibility,
    evidence_basis: basis,
    participation: a.participation === P.PARTICIPATION_OPTIONS[0] ? 'anonymous' : 'profile_offered',
    respondent_context: {
      role: str(a.role), segment: str(a.segment), experience_band: str(a.experience_band), region: str(a.region), org_size: str(a.org_size),
    },
    candidate_market_segment: val(a.segment),
    recent_case: hasText(a.unaided_1) ? (a.unaided_1 as { text: string }).text : null,
    problems,
    prompted_status: prompted.length ? 'ranked' : 'none_selected',
    prompted,
    consequence: { categories: Array.isArray(a.rank_1_consequences) ? a.rank_1_consequences : [], for_category: prompted[0]?.category ?? null },
    frequency: prompted[0]?.frequency ?? null,
    severity: prompted[0]?.severity ?? null,
    current_workaround: { approach: str(a.workaround), description: textOf(a.workaround_desc) },
    specification: { tests: Array.isArray(a.tests) ? a.tests : [], acceptance_criteria: textOf(a.acceptance_criteria) },
    decision_making_unit: dmu,
    economics: transacting ? {
      purchase_unit: str(a.purchase_unit), volume_band: str(a.volume_band), transaction_frequency: str(a.transaction_frequency),
      spending_range: str(a.spend_band), similar_organisations: str(a.similar_orgs),
    } : null,
    expert_evidence: textOf(a.expert_evidence),
    adoption_barriers: Array.isArray(a.barriers) ? a.barriers : [],
    pilot_interest: str(a.pilot),
    referral: { offered: a.referral === P.REFERRAL[0], description: textOf(a.referral_desc) },
    followup_consent: a.followup_consent === P.FOLLOWUP_CONSENT[1],
    de_steps: {
      step1_market_segmentation: { segment: val(a.segment), role: str(a.role), region: str(a.region), status: field_status.candidate_segment },
      step2_beachhead_market: { candidate_segment: val(a.segment), status: field_status.beachhead_candidate, declared: false, note: 'Evidence only. Beachhead selection is a founder decision across many interviews.' },
      step3_end_user_profile: { end_user: dmu?.end_user ?? null, role: str(a.role), problems: problems.length, status: dmu?.end_user ? 'recorded' : 'unknown' },
      step4_bottom_up_tam_inputs: {
        purchase_unit: transacting ? str(a.purchase_unit) : null, volume_band: transacting ? str(a.volume_band) : null,
        spending_range: transacting ? str(a.spend_band) : null, similar_organisations: transacting ? str(a.similar_orgs) : null,
        status: transacting && (field_status.volume === 'recorded' || field_status.similar_organisations === 'recorded') ? 'recorded' : 'unknown',
      },
      later_steps_note: 'Persona, use case, decision-making unit and acquisition inputs are collected for context only; later steps are not claimed complete.',
    },
    field_status,
    missing_evidence,
    recommended_follow_up,
    quality_flags: [...s.flags].sort(),
  };
}

/** Re-create the input that produced a stored answer, so the server can replay the interview. */
export function replayInput(s: Session, id: string): AnswerInput | null {
  const n = byId[id];
  const v = s.answers[id];
  if (!n || v === undefined) return null;
  if (v === null) return { skip: true };
  if (n.type === 'info') return { choice: 'Continue' };
  if (Array.isArray(v)) return v.length ? { choices: v } : { skip: true };
  if (typeof v === 'string') {
    if (n.type === 'choice') return { choice: v };
    return detectSensitive(v) ? { text: v, confirmNonConfidential: true } : { text: v };
  }
  if (typeof v === 'object') {
    if ('none' in v) return { choice: n.options ? n.options(s)[0] : '' };
    return detectSensitive(v.text) ? { text: v.text, confirmNonConfidential: true } : { text: v.text };
  }
  return null;
}

export function markSubmitted(s: Session) { s.status = 'submitted'; }
