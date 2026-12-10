// Server-side validation. The server never trusts a record built in the browser: it replays the
// respondent's answers through the same deterministic engine, in protocol order, and rebuilds the
// record itself. Anything the engine would refuse (wrong order, invalid option, missing consent,
// unconfirmed sensitive text, over-long text) is refused here too.
import * as E from './engine.ts';
import type { AnswerInput } from './engine.ts';
import type { ReleaseMode } from './protocol.ts';
import type { ResearchRecord } from './schemas.ts';
import { UUID_RE, WITHDRAWAL_RE } from './config.ts';

export const MAX_SUBMIT_BYTES = 48 * 1024;
const INPUT_KEYS = ['choice', 'choices', 'text', 'skip', 'confirmNonConfidential'];

export type SubmissionPayload = {
  response_id: string;
  withdrawal_reference: string;
  seed: number;
  answers: Record<string, AnswerInput>;
  corrections?: Record<string, string>;
};

const isObj = (v: unknown): v is Record<string, unknown> => !!v && typeof v === 'object' && !Array.isArray(v);

function checkInput(id: string, v: unknown): string | null {
  if (!isObj(v)) return `${id}: answer must be an object`;
  const extra = Object.keys(v).filter((k) => !INPUT_KEYS.includes(k));
  if (extra.length) return `${id}: unexpected fields`;
  if (v.choice !== undefined && (typeof v.choice !== 'string' || v.choice.length > 300)) return `${id}: invalid choice`;
  if (v.text !== undefined && (typeof v.text !== 'string' || v.text.length > E.TEXT_MAX)) return `${id}: invalid text`;
  if (v.choices !== undefined && (!Array.isArray(v.choices) || v.choices.length > 20 || v.choices.some((c) => typeof c !== 'string' || c.length > 300))) return `${id}: invalid choices`;
  if (v.skip !== undefined && typeof v.skip !== 'boolean') return `${id}: invalid skip`;
  if (v.confirmNonConfidential !== undefined && typeof v.confirmNonConfidential !== 'boolean') return `${id}: invalid confirmation`;
  return null;
}

/** Shape check of the untrusted body. Returns a list of errors (empty when valid). */
export function checkPayload(body: unknown): string[] {
  if (!isObj(body)) return ['body must be an object'];
  const errors: string[] = [];
  const extra = Object.keys(body).filter((k) => !['response_id', 'withdrawal_reference', 'seed', 'answers', 'corrections', 'website'].includes(k));
  if (extra.length) errors.push(`unexpected fields: ${extra.slice(0, 5).join(', ')}`);
  if (typeof body.response_id !== 'string' || !UUID_RE.test(body.response_id)) errors.push('invalid response_id');
  if (typeof body.withdrawal_reference !== 'string' || !WITHDRAWAL_RE.test(body.withdrawal_reference)) errors.push('invalid withdrawal_reference');
  if (typeof body.seed !== 'number' || !Number.isInteger(body.seed) || body.seed < 0 || body.seed > 0xffffffff) errors.push('invalid seed');
  if (!isObj(body.answers)) errors.push('answers must be an object');
  else {
    const ids = Object.keys(body.answers);
    if (ids.length > E.NODES.length) errors.push('too many answers');
    const known = new Set(E.NODES.map((n) => n.id));
    for (const id of ids) {
      if (!known.has(id)) { errors.push(`unknown question: ${id.slice(0, 40)}`); continue; }
      const e = checkInput(id, body.answers[id]);
      if (e) errors.push(e);
    }
  }
  if (body.corrections !== undefined) {
    if (!isObj(body.corrections)) errors.push('corrections must be an object');
    else for (const [k, v] of Object.entries(body.corrections)) {
      if (!['1', '2', '3'].includes(k) || typeof v !== 'string' || v.length > E.TEXT_MAX) errors.push('invalid correction');
    }
  }
  return errors;
}

/** Replay answers through the engine in protocol order and rebuild the record on the server. */
export function replaySubmission(payload: SubmissionPayload, mode: ReleaseMode, now = new Date()): { ok: true; record: ResearchRecord } | { ok: false; errors: string[] } {
  const s = E.createSession({ seed: payload.seed, mode });
  const used = new Set<string>();
  for (let guard = 0; guard <= E.NODES.length && s.status === 'active'; guard++) {
    const p = E.getPrompt(s);
    if (!p) break;
    const input = payload.answers[p.id];
    if (!input) return { ok: false, errors: [`missing answer: ${p.id}`] };
    const r = E.answer(s, input);
    if (!r.ok) return { ok: false, errors: [`${p.id}: ${r.error}`] };
    if (r.declined) return { ok: false, errors: ['consent was not given'] };
    used.add(p.id);
  }
  if (s.status !== 'review') return { ok: false, errors: ['interview incomplete'] };
  const unused = Object.keys(payload.answers).filter((id) => !used.has(id));
  if (unused.length) return { ok: false, errors: [`answers not in the interview path: ${unused.slice(0, 5).join(', ')}`] };
  for (const [k, text] of Object.entries(payload.corrections ?? {})) {
    const r = E.addCorrection(s, Number(k), text);
    if (!r.ok) return { ok: false, errors: [`correction ${k}: ${r.error}`] };
  }
  return { ok: true, record: E.buildRecord(s, { responseId: payload.response_id, withdrawalReference: payload.withdrawal_reference, now }) };
}

/** Build the replayable payload from a finished browser session (answers already redacted). */
export function payloadFromSession(s: E.Session, meta: { responseId: string; withdrawalReference: string; seed: number }): SubmissionPayload {
  const answers: Record<string, AnswerInput> = {};
  for (const id of s.path) { const inp = E.replayInput(s, id); if (inp) answers[id] = inp; }
  const corrections: Record<string, string> = {};
  for (const [k, c] of Object.entries(s.corrections)) corrections[k] = c.text;
  return { response_id: meta.responseId, withdrawal_reference: meta.withdrawalReference, seed: meta.seed, answers, corrections };
}
