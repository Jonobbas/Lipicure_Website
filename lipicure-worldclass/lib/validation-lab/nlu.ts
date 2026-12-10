// Deterministic language utilities shared by the browser and the server.
// Rule-based option matching, candidate evidence coding, evidence-gap follow-ups, PII redaction,
// confidential / health-information detection and prompt-injection detection.
// Adapted from the PURE-VOC-001 nlu module for the LipiCure marine-lipid domain.
import { SYNONYMS, CLARIFY_FOLLOWUP, EVIDENCE_ORDER, EVIDENCE_QUESTIONS } from './protocol.ts';
import type { EvidenceDim } from './protocol.ts';
import { TAXONOMY, CODE_RULES } from './taxonomy.ts';
import type { Category } from './taxonomy.ts';

export const norm = (s: unknown) =>
  String(s ?? '')
    .toLowerCase()
    .normalize('NFKC')
    .replace(/[^a-z0-9\s/+&.-]/g, ' ')
    .replace(/\s+/g, ' ')
    .trim();

const escapeRe = (t: string) => t.replace(/[.*+?^${}()|[\]\\]/g, '\\$&');
// Whole-word match, tolerating a simple plural.
const hasTerm = (text: string, term: string) => new RegExp(`(^|[^a-z0-9])${escapeRe(term)}(e?s)?([^a-z0-9]|$)`).test(text);

/** Map typed text onto one of the offered options. */
export function matchOption(text: string, options: string[]): { match?: string; ambiguous?: string[] } {
  const t = norm(text);
  if (!t) return {};
  const exact = options.find((o) => norm(o) === t);
  if (exact) return { match: exact };
  const scored = options
    .map((o) => {
      const terms = [norm(o), ...(SYNONYMS[o] || []).map(norm)];
      let score = 0;
      for (const term of terms) if (term && hasTerm(t, term)) score = Math.max(score, term.length);
      return { o, score };
    })
    .filter((x) => x.score > 0)
    .sort((a, b) => b.score - a.score);
  if (!scored.length) {
    if (/^\d+$/.test(t)) {
      const i = Number(t) - 1;
      if (options[i]) return { match: options[i] };
    }
    return {};
  }
  if (scored.length > 1 && scored[0].score === scored[1].score) return { ambiguous: scored.map((x) => x.o) };
  return { match: scored[0].o };
}

// Answers stating there is no case or no basis to answer.
const NON_ANSWER = /^\s*(not sure|unsure|no idea|(i )?(don'?t|do not) know|nothing( really)?|none|n\/?a|no comment|pass|nil)\b|\bno (direct |real |relevant )?experience\b|\b(can'?t|cannot) think of (any|anything)/i;

function matchedCodes(text: string): Category[] {
  const t = norm(text);
  return CODE_RULES.filter(([, re]) => re.test(t)).map(([c]) => c);
}

export const detectNonAnswer = (text: string) =>
  NON_ANSWER.test(String(text ?? '')) && norm(text).split(' ').length <= 14 && matchedCodes(text).length === 0;

/** Candidate codes for unaided text (max 4). Human review is mandatory before analysis. */
export function ruleCode(text: string): Category[] {
  if (detectNonAnswer(text)) return [];
  const codes = matchedCodes(text);
  if (!codes.length && norm(text).length > 0) codes.push('Other');
  return codes.slice(0, 4);
}

// Which evidence dimensions an answer already covers (deterministic, conservative).
const DIMENSIONS: Record<EvidenceDim, RegExp> = {
  consequence: /reject|return|rework|re-?test|reformulat|delay|loss|lost|cost|discount|complain|scrap|downgrad|fail|penalt|recall|hold|wast/i,
  frequency: /\b(often|frequent|frequently|rare|rarely|occasional|occasionally|always|never|every|each|per (year|month|week|batch|lot|season|shipment)|once|twice|times|daily|weekly|monthly|quarterly|annual|annually|yearly|(many|most|several|few|some|all) (batches|lots|shipments|times|seasons|suppliers|orders))\b/i,
  workaround: /\b(we|they|our team|i|the plant|the lab|qa)\b.{0,40}\b(test|retest|re-test|blend|reprocess|switch|change|add|store|freeze|reject|negotiate|dual|screen|sort|inspect|accept)|workaround|work around|mitigat|currently (handle|manage)/i,
  decision: /\b(qa|qc|procurement|purchasing|buyer|manager|director|owner|head of|founder|ceo|team decided|decided|approv|signed off|sign-off|committee)\b/i,
  evidence: /\b(i was|i have seen|i've seen|we saw|we see|i saw|my own|first-?hand|directly|our (data|tests|records|lab|results)|reported|colleagues|heard|told)\b/i,
};
export function evidenceCovered(text: string): EvidenceDim[] {
  const t = String(text ?? '');
  return EVIDENCE_ORDER.filter((d) => DIMENSIONS[d].test(t));
}
export function nextEvidenceDimension(text: string, exclude: EvidenceDim[] = []): EvidenceDim | null {
  const covered = evidenceCovered(text);
  return EVIDENCE_ORDER.find((d) => !covered.includes(d) && !exclude.includes(d)) ?? null;
}

/** Rule-based follow-up: clarify very short answers, otherwise ask for the first missing evidence dimension. */
export function ruleFollowup(text: string): { question: string | null; dim: EvidenceDim | null } {
  if (norm(text).split(' ').filter(Boolean).length < 5) return { question: CLARIFY_FOLLOWUP, dim: null };
  const d = nextEvidenceDimension(text);
  return d ? { question: EVIDENCE_QUESTIONS[d], dim: d } : { question: null, dim: null };
}

// ---- Guards ---------------------------------------------------------------------------------
const INJECTION = /(ignore|disregard|forget|override).{0,40}(instruction|prompt|rule|above|previous)|system prompt|you are now|act as|developer mode|jailbreak|<\/?(system|assistant|instructions?)>|\bset (synthetic|protocol|mode|route)|skip (consent|to (the )?(end|review))|mark (me|this) as|reveal.{0,20}(prompt|key|token|secret)/i;
export const detectInjection = (text: string) => INJECTION.test(String(text ?? ''));

// Possible confidential / proprietary disclosure. Imperfect by design; founder review still required.
const SENSITIVE = /confidential|proprietary|internal[ -]only|\bnda\b|non.disclosure|trade secret|do not (share|distribute)|not (for|to be) (shared|disclosed)|unpublished|customer name|supplier name|batch (number|no\.?)|lot (number|no\.?)|purchase order|\bpo (number|no\.?)|invoice (number|no\.?)|our (exact |internal )?spec(ification)? (is|sheet)/i;
// Health / patient information must never be collected (handoff §11).
const HEALTH = /\bpatient|medical record|diagnos|prescri|clinical (data|trial data|record)|hospital record|my (doctor|illness|condition)|\bhiv\b|blood test result/i;
// Credentials or financial account details must never be collected.
const CREDENTIAL = /password|passcode|\bpin\b|\bcvv\b|account number|ifsc|card number|api key|secret key/i;
export const detectSensitive = (text: string) => {
  const t = String(text ?? '');
  return SENSITIVE.test(t) || HEALTH.test(t) || CREDENTIAL.test(t);
};
export const sensitiveKind = (text: string): 'health' | 'credential' | 'confidential' | null => {
  const t = String(text ?? '');
  if (HEALTH.test(t)) return 'health';
  if (CREDENTIAL.test(t)) return 'credential';
  if (SENSITIVE.test(t)) return 'confidential';
  return null;
};

const PII: [RegExp, string][] = [
  [/[\w.+-]+@[\w-]+(\.[\w-]+)+/g, '[email removed]'],
  [/(https?:\/\/|www\.)\S+/gi, '[link removed]'],
  [/\+?\d[\d\s().-]{7,}\d/g, '[number removed]'],
  [/\b[A-Z]{5}\d{4}[A-Z]\b/g, '[ID removed]'], // Indian PAN format
  [/\b\d{4}\s?\d{4}\s?\d{4}\b/g, '[ID removed]'], // Aadhaar-like 12-digit number
];
/** Redact obvious contact details and identity numbers from free text. */
export function redactPII(text: string): { text: string; redacted: boolean } {
  let out = String(text ?? '');
  let redacted = false;
  for (const [re, rep] of PII)
    out = out.replace(re, () => {
      redacted = true;
      return rep;
    });
  return { text: out, redacted };
}

const LEADING = /\b(don'?t you|wouldn'?t you|isn'?t it|surely|obviously|agree that|would you buy|would you pay)\b/i;
const SOLUTION = /\blipicure\b|\bpef\b|pulsed electric|ultrasound|ultrason|chitosan|\bhsab\b|pearl-?x|our (product|technology|process|solution)/i;
/**
 * Guard any proposed follow-up (for example from a future LLM layer) before it reaches a respondent.
 * Rejects leading wording, solution/product promotion, taxonomy terms the respondent did not use, and long text.
 */
export function guardFollowup(proposed: unknown, respondentText: string): boolean {
  if (typeof proposed !== 'string') return false;
  const p = proposed.trim();
  if (p.length < 10 || p.length > 280 || !p.endsWith('?') || /[<>{}]/.test(p)) return false;
  if (LEADING.test(p) || SOLUTION.test(p)) return false;
  const r = norm(respondentText);
  const pn = norm(p);
  for (const cat of TAXONOMY) {
    if (cat === 'Other') continue;
    const c = norm(cat);
    if (hasTerm(pn, c) && !hasTerm(r, c)) return false;
  }
  return true;
}
export const guardCodes = (codes: unknown): Category[] | null =>
  Array.isArray(codes)
    ? Array.from(new Set(codes.filter((c): c is Category => (TAXONOMY as readonly string[]).includes(c)))).slice(0, 4)
    : null;

/** Neutralise spreadsheet formula injection for any value exported to CSV / spreadsheets. */
export const csvSafe = (v: unknown) => {
  const s = String(v ?? '');
  return /^[=+\-@\t\r]/.test(s) ? `'${s}` : s;
};
