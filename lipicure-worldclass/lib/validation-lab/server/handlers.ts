// HTTP handlers (Web Request -> Response) for the Validation Lab API routes. Server-only.
// Safeguards: server-mode gate, exact origin check, per-instance rate limit, body size and JSON checks,
// strict field whitelists, honeypot, server-side replay of the interview, synthetic-only acceptance
// unless genuine collection is explicitly enabled, generic error messages, no secrets in responses.
import { createHash, randomBytes } from 'node:crypto';
import { checkPayload, replaySubmission, MAX_SUBMIT_BYTES } from '../validation.ts';
import type { SubmissionPayload } from '../validation.ts';
import { validateProfile, PROFILE_FIELDS } from '../profile.ts';
import type { ProfileInput } from '../profile.ts';
import { UUID_RE, WITHDRAWAL_RE } from '../config.ts';
import { PROTOCOL_VERSION, SCHEMA_VERSION } from '../protocol.ts';
import type { ReleaseMode } from '../protocol.ts';
import type { ResearchStore } from './store.ts';

export type Env = Record<string, string | undefined>;
export type ServerMode = 'disabled' | 'connected-test' | 'genuine';

/** Server mode: disabled unless configured. Genuine also needs ALLOW_REAL_RECORDS=true. */
export function serverMode(env: Env): ServerMode {
  const m = env.VALIDATION_LAB_SERVER_MODE;
  if (m === 'genuine' && env.ALLOW_REAL_RECORDS === 'true') return 'genuine';
  if (m === 'connected-test') return 'connected-test';
  return 'disabled';
}

const json = (body: unknown, status = 200, extra: Record<string, string> = {}) =>
  new Response(JSON.stringify(body), {
    status,
    headers: { 'content-type': 'application/json; charset=utf-8', 'cache-control': 'no-store', 'x-robots-tag': 'noindex, nofollow', ...extra },
  });

// ---- Rate limiting (fixed window, in memory, keyed by a salted hash; raw IPs are never stored) ----
let SALT: string | null = null;
const keyFor = (ip: string) => {
  SALT ??= randomBytes(16).toString('hex');
  return createHash('sha256').update(SALT + ip).digest('hex').slice(0, 24);
};
export function rateLimiter({ limit = 10, windowMs = 10 * 60 * 1000, now = () => Date.now() } = {}) {
  const hits = new Map<string, { start: number; n: number }>();
  return {
    take(ip: string) {
      const k = keyFor(ip);
      const t = now();
      let h = hits.get(k);
      if (!h || t - h.start >= windowMs) { h = { start: t, n: 0 }; hits.set(k, h); }
      h.n += 1;
      if (hits.size > 10000) hits.forEach((v, kk) => { if (t - v.start >= windowMs) hits.delete(kk); });
      return { allowed: h.n <= limit, retryAfter: Math.ceil((h.start + windowMs - t) / 1000) };
    },
  };
}
export type Limiter = ReturnType<typeof rateLimiter>;
export const clientIp = (req: Request) =>
  req.headers.get('x-real-ip') || (req.headers.get('x-forwarded-for') || '').split(',')[0].trim() || 'unknown';

// ---- Origin validation: exact same-origin, or an exact entry in ALLOWED_ORIGIN. No wildcards. ----
export function originAllowed(req: Request, env: Env): boolean {
  const origin = req.headers.get('origin');
  if (!origin) return false;
  const list = String(env.ALLOWED_ORIGIN || '').split(',').map((o) => o.trim()).filter(Boolean);
  if (list.includes(origin)) return true;
  try {
    const o = new URL(origin);
    const host = req.headers.get('x-forwarded-host') || req.headers.get('host');
    return Boolean(host) && o.host === host && (o.protocol === 'https:' || o.hostname === 'localhost' || o.hostname === '127.0.0.1');
  } catch {
    return false;
  }
}

async function readJson(req: Request, maxBytes: number): Promise<{ body?: Record<string, unknown>; res?: Response }> {
  if (req.method !== 'POST') return { res: json({ error: 'Method not allowed' }, 405, { allow: 'POST' }) };
  if (!(req.headers.get('content-type') || '').toLowerCase().startsWith('application/json')) return { res: json({ error: 'JSON required' }, 415) };
  const declared = Number(req.headers.get('content-length') || 0);
  if (declared > maxBytes) return { res: json({ error: 'Payload too large' }, 413) };
  const raw = await req.text();
  if (new TextEncoder().encode(raw).length > maxBytes) return { res: json({ error: 'Payload too large' }, 413) };
  try {
    const body = JSON.parse(raw);
    if (!body || typeof body !== 'object' || Array.isArray(body)) return { res: json({ error: 'Invalid body' }, 400) };
    return { body };
  } catch {
    return { res: json({ error: 'Invalid JSON' }, 400) };
  }
}

type Deps = { store: ResearchStore; limiter: Limiter; env: Env };

async function guard(req: Request, { limiter, env }: Deps, maxBytes: number) {
  const mode = serverMode(env);
  if (mode === 'disabled') return { res: json({ error: 'Submissions are not accepted in this release. The current preview keeps answers in your browser only.' }, 503) };
  if (!originAllowed(req, env)) return { res: json({ error: 'Origin not allowed' }, 403) };
  const rl = limiter.take(clientIp(req));
  if (!rl.allowed) return { res: json({ error: 'Too many requests. Please try again later.' }, 429, { 'retry-after': String(rl.retryAfter) }) };
  const r = await readJson(req, maxBytes);
  if (r.res) return { res: r.res };
  if (r.body!.website) return { res: json({ error: 'Rejected' }, 400) }; // honeypot
  return { body: r.body!, mode };
}

/** POST /api/research-interview/submit — body: {response_id, withdrawal_reference, seed, answers, corrections, website}. */
export function createSubmitHandler(deps: Deps) {
  return async (req: Request) => {
    const g = await guard(req, deps, MAX_SUBMIT_BYTES);
    if (g.res) return g.res;
    const errors = checkPayload(g.body);
    if (errors.length) return json({ error: 'Submission failed validation', details: errors.slice(0, 10) }, 400);
    const recordMode: ReleaseMode = g.mode === 'genuine' ? 'genuine' : 'connected-test';
    const { website: _hp, ...payload } = g.body as SubmissionPayload & { website?: string };
    void _hp;
    const r = replaySubmission(payload, recordMode);
    if (!r.ok) return json({ error: 'Submission failed validation', details: r.errors.slice(0, 10) }, 400);
    let put;
    try { put = await deps.store.putRecord(r.record); } catch { put = { status: 'error' as const, persisted: false }; }
    if (put.status === 'conflict') return json({ error: 'This response ID was already used with different answers.' }, 409);
    if (put.status === 'error') return json({ error: 'Storage unavailable. Your answers were not saved — please try again.' }, 502);
    return json({
      ok: true, release_mode: recordMode, storage: deps.store.mode, persisted: put.persisted, duplicate: put.status === 'duplicate',
      response_id: r.record.response_id, receipt: receiptFor(r.record.response_id),
    }, put.status === 'created' ? 201 : 200);
  };
}
export const receiptFor = (id: string) => createHash('sha256').update(id).digest('hex').slice(0, 12).toUpperCase();

/** POST /api/research-interview/contact — optional profile, stored separately from the research record. */
export function createContactHandler(deps: Deps) {
  return async (req: Request) => {
    const g = await guard(req, deps, 4 * 1024);
    if (g.res) return g.res;
    const b = g.body!;
    const extra = Object.keys(b).filter((k) => !['response_id', 'withdrawal_reference', 'profile', 'website'].includes(k));
    if (extra.length) return json({ error: 'Unexpected fields' }, 400);
    if (typeof b.response_id !== 'string' || !UUID_RE.test(b.response_id) || typeof b.withdrawal_reference !== 'string' || !WITHDRAWAL_RE.test(b.withdrawal_reference)) {
      return json({ error: 'Invalid identifiers' }, 400);
    }
    const pf = (b.profile && typeof b.profile === 'object' && !Array.isArray(b.profile) ? b.profile : {}) as Record<string, unknown>;
    if (Object.keys(pf).some((k) => !(PROFILE_FIELDS as readonly string[]).includes(k))) return json({ error: 'Unexpected profile fields' }, 400);
    for (const [k, v] of Object.entries(pf)) {
      const isBool = k.startsWith('consent');
      if (isBool ? typeof v !== 'boolean' : typeof v !== 'string' || v.length > 300) return json({ error: 'Invalid profile field' }, 400);
    }
    const v = validateProfile(pf as ProfileInput);
    if (!v.ok) return json({ error: 'Profile failed validation', details: v.errors }, 400);
    if (!v.profile) return json({ ok: true, stored: false, anonymous: true });
    if (g.mode === 'genuine' && deps.env.ALLOW_REAL_CONTACTS !== 'true') return json({ error: 'Collection of professional details is not enabled.' }, 403);
    let put;
    try { put = await deps.store.putProfile(b.withdrawal_reference, v.profile, g.mode === 'genuine' ? 'genuine' : 'connected-test'); } catch { put = { persisted: false, error: true }; }
    if ('error' in put && put.error) return json({ error: 'Storage unavailable. Your details were not saved.' }, 502);
    return json({ ok: true, stored: put.persisted, storage: deps.store.mode });
  };
}

/** POST /api/research-interview/withdraw — {withdrawal_reference}. Same response whether or not the code exists. */
export function createWithdrawHandler(deps: Deps) {
  return async (req: Request) => {
    const g = await guard(req, deps, 1024);
    if (g.res) return g.res;
    const b = g.body!;
    if (Object.keys(b).some((k) => !['withdrawal_reference', 'website'].includes(k))) return json({ error: 'Unexpected fields' }, 400);
    if (typeof b.withdrawal_reference !== 'string' || !WITHDRAWAL_RE.test(b.withdrawal_reference)) return json({ error: 'Invalid withdrawal reference' }, 400);
    try { await deps.store.withdraw(b.withdrawal_reference); } catch { return json({ error: 'The request could not be processed. Please email the privacy contact with your reference code.' }, 502); }
    return json({ ok: true, received: true, message: 'If this reference matches a stored response, the response and any professional details linked to it will be deleted.' });
  };
}

/** GET /api/research-interview/health — configuration status only; never secrets or data. */
export function healthResponse(env: Env, store: ResearchStore) {
  const mode = serverMode(env);
  return json({
    ok: true, service: 'lipicure-venture-validation-lab', protocol_version: PROTOCOL_VERSION, schema_version: SCHEMA_VERSION,
    server_mode: mode, storage: store.mode, genuine_collection: mode === 'genuine', professional_details: mode === 'genuine' ? env.ALLOW_REAL_CONTACTS === 'true' : mode !== 'disabled',
  });
}
