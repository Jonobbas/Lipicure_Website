import { test } from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync, readdirSync, statSync } from 'node:fs';
import { join } from 'node:path';
import * as E from '../../lib/validation-lab/engine.ts';
import { replaySubmission, checkPayload, payloadFromSession } from '../../lib/validation-lab/validation.ts';
import { createSubmitHandler, createContactHandler, createWithdrawHandler, healthResponse, rateLimiter, serverMode } from '../../lib/validation-lab/server/handlers.ts';
import { memoryStore, dryRunStore } from '../../lib/validation-lab/server/store.ts';
import type { ResearchStore } from '../../lib/validation-lab/server/store.ts';
import { runInterview, ids } from './helpers.ts';

const SEED = 42;
const payload = (over: Record<string, unknown> = {}) => {
  const { s } = runInterview('A', {}, SEED);
  return { ...payloadFromSession(s, { ...ids, seed: SEED }), ...over };
};
const TEST_ENV = { VALIDATION_LAB_SERVER_MODE: 'connected-test' };
const req = (path: string, body: unknown, headers: Record<string, string> = {}) =>
  new Request(`https://lipicure.com${path}`, {
    method: 'POST',
    headers: { 'content-type': 'application/json', origin: 'https://lipicure.com', host: 'lipicure.com', 'x-real-ip': '203.0.113.5', ...headers },
    body: typeof body === 'string' ? body : JSON.stringify(body),
  });
const deps = (store: ResearchStore = memoryStore(), env: Record<string, string> = TEST_ENV, limit = 50) => ({ store, env, limiter: rateLimiter({ limit }) });

test('server replay rebuilds the same record the browser built', () => {
  const { s } = runInterview('A', {}, SEED);
  const browser = E.buildRecord(s, { ...ids, now: new Date(0) });
  const r = replaySubmission(payloadFromSession(s, { ...ids, seed: SEED }), 'synthetic', new Date(0));
  assert.ok(r.ok);
  assert.deepEqual(r.record, browser);
});

test('replay refuses tampered answers, wrong order, injected fields and incomplete interviews', () => {
  const p = payload();
  assert.equal(replaySubmission({ ...p, answers: { ...p.answers, route: { choice: 'Supreme leader' } } }, 'connected-test').ok, false);
  const { consent: _c, ...noConsent } = p.answers; void _c;
  assert.equal(replaySubmission({ ...p, answers: noConsent }, 'connected-test').ok, false);
  assert.equal(replaySubmission({ ...p, answers: { ...p.answers, expert_evidence: { text: 'not on this route' } } }, 'connected-test').ok, false);
  const { followup_consent: _f, ...incomplete } = p.answers; void _f;
  assert.equal(replaySubmission({ ...p, answers: incomplete }, 'connected-test').ok, false);
  assert.ok(checkPayload({ ...p, admin: true }).length > 0);
  assert.ok(checkPayload({ ...p, seed: -1 }).length > 0);
  assert.ok(checkPayload({ ...p, response_id: 'x' }).length > 0);
  assert.ok(checkPayload({ ...p, answers: { ...p.answers, unaided_1: { text: 'a', role: 'admin' } } }).length > 0);
});

test('submit: disabled by default (synthetic release)', async () => {
  const res = await createSubmitHandler(deps(memoryStore(), {}))(req('/api/research-interview/submit', payload()));
  assert.equal(res.status, 503);
});

test('submit: connected-test stores a test record built on the server', async () => {
  const store = memoryStore();
  const res = await createSubmitHandler(deps(store))(req('/x', { ...payload(), website: '' }));
  assert.equal(res.status, 201);
  const j = await res.json();
  assert.equal(j.release_mode, 'connected-test');
  assert.equal(j.persisted, true);
  const rec = store.records.get(ids.responseId)!;
  assert.equal(rec.synthetic, true);
  assert.equal(rec.release_mode, 'connected-test');
});

test('submit: retry with the same ID is idempotent; a different payload with that ID conflicts', async () => {
  const d = deps();
  const h = createSubmitHandler(d);
  assert.equal((await h(req('/x', payload()))).status, 201);
  const again = await h(req('/x', payload()));
  assert.equal(again.status, 200);
  assert.equal((await again.json()).duplicate, true);
  const { s } = runInterview('B', {}, SEED);
  const other = payloadFromSession(s, { ...ids, seed: SEED });
  assert.equal((await h(req('/x', other))).status, 409);
});

test('submit: storage failure is reported, never silently accepted', async () => {
  const failing: ResearchStore = { ...dryRunStore(), async putRecord() { throw new Error('db down'); } };
  const res = await createSubmitHandler(deps(failing))(req('/x', payload()));
  assert.equal(res.status, 502);
  assert.match((await res.json()).error, /not saved/);
});

test('submit: origin, method, content type, size, JSON, honeypot and rate limit checks', async () => {
  const h = createSubmitHandler(deps());
  assert.equal((await h(req('/x', payload(), { origin: 'https://evil.example' }))).status, 403);
  const noOrigin = new Request('https://lipicure.com/x', { method: 'POST', headers: { 'content-type': 'application/json', host: 'lipicure.com' }, body: '{}' });
  assert.equal((await h(noOrigin)).status, 403);
  assert.equal((await h(new Request('https://lipicure.com/x', { method: 'GET', headers: { origin: 'https://lipicure.com', host: 'lipicure.com' } }))).status, 405);
  assert.equal((await h(req('/x', payload(), { 'content-type': 'text/plain' }))).status, 415);
  assert.equal((await h(req('/x', 'x'.repeat(60 * 1024)))).status, 413);
  assert.equal((await h(req('/x', '{bad json'))).status, 400);
  assert.equal((await h(req('/x', { ...payload(), website: 'http://spam' }))).status, 400);
  const limited = createSubmitHandler(deps(memoryStore(), TEST_ENV, 2));
  await limited(req('/x', payload())); await limited(req('/x', payload()));
  const r3 = await limited(req('/x', payload()));
  assert.equal(r3.status, 429);
  assert.ok(r3.headers.get('retry-after'));
});

test('submit: allowed origins list works and errors are generic', async () => {
  const h = createSubmitHandler(deps(memoryStore(), { ...TEST_ENV, ALLOWED_ORIGIN: 'https://preview.example.app' }));
  const res = await h(req('/x', payload(), { origin: 'https://preview.example.app' }));
  assert.equal(res.status, 201);
  const bad = await createSubmitHandler(deps())(req('/x', { ...payload(), seed: 'x' }));
  const text = await bad.text();
  assert.ok(!/stack|at \w+ \(/.test(text));
});

test('genuine mode requires ALLOW_REAL_RECORDS as well as the server mode', () => {
  assert.equal(serverMode({ VALIDATION_LAB_SERVER_MODE: 'genuine' }), 'disabled');
  assert.equal(serverMode({ VALIDATION_LAB_SERVER_MODE: 'genuine', ALLOW_REAL_RECORDS: 'true' }), 'genuine');
  assert.equal(serverMode({}), 'disabled');
});

test('contact: profile stored separately and linked only by withdrawal reference; anonymous accepted', async () => {
  const store = memoryStore();
  const h = createContactHandler(deps(store));
  const body = { response_id: ids.responseId, withdrawal_reference: ids.withdrawalReference, profile: { name: 'Test Person', email: 'test@example.com', consentStore: true, consentFollowup: true } };
  const res = await h(req('/c', body));
  assert.equal(res.status, 200);
  assert.equal((await res.json()).stored, true);
  assert.equal(store.profiles.get(ids.withdrawalReference)!.email, 'test@example.com');
  const anon = await h(req('/c', { response_id: ids.responseId, withdrawal_reference: ids.withdrawalReference, profile: {} }));
  assert.equal((await anon.json()).anonymous, true);
  assert.equal((await h(req('/c', { ...body, profile: { ...body.profile, email: 'bad' } }))).status, 400);
  assert.equal((await h(req('/c', { ...body, profile: { ...body.profile, isAdmin: true } }))).status, 400);
  const genuine = createContactHandler(deps(memoryStore(), { VALIDATION_LAB_SERVER_MODE: 'genuine', ALLOW_REAL_RECORDS: 'true' }));
  assert.equal((await genuine(req('/c', body))).status, 403);
});

test('withdraw: removes record and profile; same answer for unknown codes', async () => {
  const store = memoryStore();
  const d = deps(store);
  await createSubmitHandler(d)(req('/x', payload()));
  await createContactHandler(d)(req('/c', { response_id: ids.responseId, withdrawal_reference: ids.withdrawalReference, profile: { email: 'a@example.com', consentStore: true, consentUpdates: true } }));
  const w = createWithdrawHandler(d);
  const r1 = await (await w(req('/w', { withdrawal_reference: ids.withdrawalReference }))).json();
  assert.equal(store.records.size, 0);
  assert.equal(store.profiles.size, 0);
  const r2 = await (await w(req('/w', { withdrawal_reference: 'W-ffffffffffffffffffffffffffffffff' }))).json();
  assert.deepEqual(r1, r2);
  assert.equal((await w(req('/w', { withdrawal_reference: 'nope' }))).status, 400);
});

test('health reports configuration only', async () => {
  const j = await healthResponse({ VALIDATION_LAB_SERVER_MODE: 'connected-test', SECRET_TOKEN: 'abc' }, dryRunStore()).json();
  assert.equal(j.server_mode, 'connected-test');
  assert.equal(j.storage, 'dry-run');
  assert.ok(!JSON.stringify(j).includes('abc'));
});

test('no secrets or server-only environment variables are referenced by browser code', () => {
  const walk = (d: string): string[] => readdirSync(d).flatMap((f) => { const p = join(d, f); return statSync(p).isDirectory() ? walk(p) : [p]; });
  const browserFiles = [...walk('components/validation-lab'), ...walk('lib/validation-lab').filter((f) => !f.includes('/server/'))];
  for (const f of browserFiles) {
    const src = readFileSync(f, 'utf8');
    assert.ok(!/process\.env\.(?!NEXT_PUBLIC_)/.test(src), `${f} reads a server env var`);
    assert.ok(!/node:crypto|from ['"].*\/server\//.test(src), `${f} imports server code`);
  }
});

test('replay accepts confirmed-confidential and redacted text exactly as the browser stored it', () => {
  const text = 'This is confidential but general: QA rejected the oil, mail me at a@b.co, TOTOX high every batch.';
  const { s } = runInterview('A', { unaided_1: { text, confirmNonConfidential: true } }, SEED);
  const p = payloadFromSession(s, { ...ids, seed: SEED });
  assert.ok(!JSON.stringify(p).includes('a@b.co'), 'payload must carry redacted text only');
  const r = replaySubmission(p, 'connected-test');
  assert.ok(r.ok);
  assert.ok(r.record.quality_flags.includes('sensitive_warning_confirmed'));
  assert.ok(r.record.quality_flags.includes('pii_redacted'));
});
