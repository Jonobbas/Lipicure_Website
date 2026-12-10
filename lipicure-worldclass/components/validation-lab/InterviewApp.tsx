'use client';
// LipiCure Venture Validation Lab — conversational interview UI.
// All research logic (consent, order, routing, validation, locking) lives in lib/validation-lab/engine.ts.
// This component only renders prompts and forwards the respondent's input to the engine.
import { useCallback, useEffect, useRef, useState } from 'react';
import * as E from '@/lib/validation-lab/engine.ts';
import type { AnswerInput, Prompt, ReviewItem, Session } from '@/lib/validation-lab/engine.ts';
import { sensitiveKind } from '@/lib/validation-lab/nlu.ts';
import { SENSITIVE_WARNING, CONSENT_TEXT, PARTICIPATION_OPTIONS } from '@/lib/validation-lab/protocol.ts';
import type { ReleaseMode } from '@/lib/validation-lab/protocol.ts';
import { RELEASE_LABEL, newWithdrawalReference } from '@/lib/validation-lab/config.ts';
import { payloadFromSession } from '@/lib/validation-lab/validation.ts';
import { validateProfile, COUNTRIES } from '@/lib/validation-lab/profile.ts';
import type { ProfileInput } from '@/lib/validation-lab/profile.ts';
import type { ResearchRecord } from '@/lib/validation-lab/schemas.ts';
import styles from './validation-lab.module.css';

type Msg = { id: number; role: 'bot' | 'user' | 'note' | 'error'; text: string };
type Phase = 'interview' | 'sensitive' | 'review' | 'correction' | 'submitting' | 'submitError' | 'complete' | 'declined';

const API = '/api/research-interview';
let msgId = 0;

export default function InterviewApp({ mode, privacyEmail, retentionDate }: { mode: ReleaseMode; privacyEmail: string; retentionDate: string }) {
  const sRef = useRef<Session | null>(null);
  const seedRef = useRef(0);
  const ids = useRef<{ responseId: string; withdrawalReference: string } | null>(null);
  const [messages, setMessages] = useState<Msg[]>([]);
  const [prompt, setPrompt] = useState<Prompt | null>(null);
  const [optionOverride, setOptionOverride] = useState<string[] | null>(null);
  const [phase, setPhase] = useState<Phase>('interview');
  const [text, setText] = useState('');
  const [picked, setPicked] = useState<string[]>([]);
  const [pending, setPending] = useState<{ input: AnswerInput; echo: string } | null>(null);
  const [review, setReview] = useState<ReviewItem[]>([]);
  const [correctionK, setCorrectionK] = useState<number | null>(null);
  const [record, setRecord] = useState<ResearchRecord | null>(null);
  const [submitError, setSubmitError] = useState('');
  const [receipt, setReceipt] = useState('');
  const logRef = useRef<HTMLDivElement>(null);
  const controlsRef = useRef<HTMLDivElement>(null);
  const label = RELEASE_LABEL[mode];

  const push = useCallback((role: Msg['role'], t: string) => setMessages((m) => [...m, { id: ++msgId, role, text: t }]), []);
  const consentText = (t: string) => t.replace('{{RETENTION_DATE}}', retentionDate).replace('{{PRIVACY_EMAIL}}', privacyEmail);

  const showNext = useCallback(() => {
    const s = sRef.current!;
    setOptionOverride(null);
    setPicked([]);
    if (s.status === 'review') {
      setPrompt(null);
      setReview(E.reviewItems(s));
      setPhase('review');
      push('bot', 'Thank you. Here is a summary of your answers. You can change any answer marked "Edit". Your own descriptions are locked because they were recorded before the problem list was shown — you can add a separate correction to them.');
      return;
    }
    const p = E.getPrompt(s);
    setPrompt(p);
    setPhase('interview');
    if (p) push('bot', p.id === 'consent' ? consentText(p.text) : p.text);
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [push]);

  const start = useCallback(() => {
    const seed = crypto.getRandomValues(new Uint32Array(1))[0];
    seedRef.current = seed;
    sRef.current = E.createSession({ seed, mode });
    ids.current = null;
    msgId = 0;
    setMessages([]);
    setRecord(null);
    setReceipt('');
    setSubmitError('');
    setText('');
    showNext();
  }, [mode, showNext]);

  useEffect(() => { start(); }, [start]);
  useEffect(() => { logRef.current?.scrollTo({ top: logRef.current.scrollHeight }); }, [messages, phase]);
  // Move keyboard focus to the first control of each new question.
  useEffect(() => {
    const el = controlsRef.current?.querySelector<HTMLElement>('textarea:not([disabled]), button:not([disabled])');
    if (el && document.activeElement !== el && sRef.current?.path.length) el.focus({ preventScroll: true });
  }, [prompt, phase, optionOverride]);

  function act(input: AnswerInput, echo: string, confirmed = false) {
    const s = sRef.current!;
    const q = E.getPrompt(s);
    const free = typeof input.text === 'string' && (q?.type === 'text' || q?.type === 'unaided');
    if (free && !confirmed) {
      const kind = sensitiveKind(input.text!);
      if (kind === 'confidential') { setPending({ input, echo }); setPhase('sensitive'); push('error', SENSITIVE_WARNING); return; }
      if (kind) { const r = E.answer(s, input); if (!r.ok) push('error', r.error); return; } // health/credentials: never echoed
    }
    const r = E.answer(s, confirmed ? { ...input, confirmNonConfidential: true } : input);
    if (!r.ok) {
      if (r.nonAnswer) push('bot', r.error); else push('error', r.error);
      if (r.options) setOptionOverride(r.options);
      return;
    }
    push('user', echo);
    setText('');
    if (r.declined) {
      setPrompt(null);
      setPhase('declined');
      push('bot', 'No problem — nothing has been recorded. Thank you for your time.');
      return;
    }
    showNext();
  }

  function submitText() {
    const t = text.trim();
    if (!t || !prompt) return;
    act({ text: t }, t);
  }

  function goBack() {
    const r = E.back(sRef.current!);
    if (!r.ok) { push('error', r.error); return; }
    push('note', 'Going back one question');
    showNext();
  }

  function editItem(id: string) {
    const r = E.edit(sRef.current!, id);
    if (!r.ok) { push('error', r.error); return; }
    push('note', 'Editing an answer');
    showNext();
  }

  function saveCorrection() {
    const s = sRef.current!;
    const t = text.trim();
    if (t && sensitiveKind(t)) { push('error', SENSITIVE_WARNING); return; }
    const r = E.addCorrection(s, correctionK!, t);
    if (!r.ok) { push('error', r.error); return; }
    if (t) push('user', t);
    push('note', r.removed ? 'Correction removed' : 'Correction added, marked as written after seeing the list');
    setText('');
    setCorrectionK(null);
    setReview(E.reviewItems(s));
    setPhase('review');
  }

  async function finish() {
    const s = sRef.current!;
    ids.current ??= { responseId: crypto.randomUUID(), withdrawalReference: newWithdrawalReference() }; // stable across retries
    setPhase('submitting');
    setSubmitError('');
    if (mode === 'synthetic') {
      const rec = E.buildRecord(s, ids.current);
      E.markSubmitted(s);
      setRecord(rec);
      setReceipt(`DEMO-${ids.current.responseId.slice(0, 8).toUpperCase()}`);
      push('bot', 'Thank you — your synthetic interview was completed and checked in this browser. Nothing was transmitted or stored.');
      setPhase('complete');
      return;
    }
    try {
      const body = { ...payloadFromSession(s, { ...ids.current, seed: seedRef.current }), website: '' };
      const res = await fetch(`${API}/submit`, { method: 'POST', headers: { 'content-type': 'application/json' }, body: JSON.stringify(body), signal: AbortSignal.timeout(15000) });
      const j = await res.json().catch(() => ({}));
      if (!res.ok) throw new Error(typeof j.error === 'string' ? j.error : `Server error ${res.status}`);
      E.markSubmitted(s);
      setReceipt(j.receipt);
      push('bot', j.persisted
        ? 'Thank you — your response has been received and stored.'
        : 'Thank you — your response was received and passed validation. In this test environment it was not stored.');
      setPhase('complete');
    } catch (e) {
      setSubmitError(e instanceof Error ? e.message : 'Network error');
      setPhase('submitError');
    }
  }

  const s = sRef.current;
  const p = s ? E.progress(s) : null;
  const pct = p ? Math.round(p.fraction * 100) : 0;
  const options = optionOverride ?? prompt?.options ?? [];
  const busy = phase === 'submitting';
  const isText = prompt && (prompt.type === 'text' || prompt.type === 'unaided');

  return (
    <div className={styles.lab} data-mode={mode}>
      <div className={styles.panelHead}>
        <div>
          <p className={styles.kicker}>LipiCure Venture Validation Lab</p>
          <p className={styles.sub}>Research Interview — Marine Bioprocessing and Omega-3 Value Chains</p>
        </div>
        <span className={`${styles.badge} ${styles[`badge_${mode.replace('-', '_')}`]}`} title={label.title}>{label.badge}</span>
      </div>

      <div className={styles.progressWrap}>
        <div className={styles.progressLabel} id="vl-progress-label">
          {phase === 'declined' ? 'Ended' : phase === 'complete' ? 'Complete' : s?.status === 'review' ? 'Review' : p ? `${p.label} · step ${Math.min(p.section + 1, p.of)} of ${p.of}` : ''}
        </div>
        <div className={styles.progress} role="progressbar" aria-labelledby="vl-progress-label" aria-valuemin={0} aria-valuemax={100} aria-valuenow={pct}>
          <span style={{ width: `${pct}%` }} />
        </div>
      </div>

      <div className={styles.log} ref={logRef} role="log" aria-live="polite" aria-relevant="additions" aria-label="Interview conversation">
        {messages.map((m) => (
          <div key={m.id} className={`${styles.msg} ${styles[m.role]}`}>
            <div className={styles.bubble} role={m.role === 'error' ? 'alert' : undefined}>
              {m.role === 'user' && <span className={styles.srOnly}>You: </span>}
              {m.text}
            </div>
          </div>
        ))}

        {(phase === 'review' || phase === 'correction' || phase === 'submitError' || phase === 'submitting') && (
          <section className={styles.review} aria-labelledby="vl-review-title">
            <h2 id="vl-review-title" className={styles.reviewTitle}>Review your answers</h2>
            <ul>
              {review.map((it) => (
                <li key={it.id} className={styles.row}>
                  <p className={styles.q}>{it.question}</p>
                  <p className={styles.a}>{it.answer}</p>
                  {it.correction && <p className={styles.correction}>Correction added after seeing the list: {it.correction}</p>}
                  {it.editable ? (
                    <button type="button" className={styles.link} disabled={phase !== 'review'} onClick={() => editItem(it.id)} aria-label={`Edit answer: ${it.question}`}>Edit</button>
                  ) : it.correctable ? (
                    <button type="button" className={styles.link} disabled={phase !== 'review'} onClick={() => { setCorrectionK(it.unaidedIndex); setText(it.correction ?? ''); setPhase('correction'); }}
                      aria-label={`Add a correction to your description: ${it.answer.slice(0, 60)}`}>{it.correction ? 'Change correction' : 'Add correction'}</button>
                  ) : (
                    <span className={styles.locked}>Locked</span>
                  )}
                </li>
              ))}
            </ul>
          </section>
        )}

        {phase === 'complete' && ids.current && (
          <Completion mode={mode} receipt={receipt} withdrawal={ids.current.withdrawalReference} responseId={ids.current.responseId}
            record={record} privacyEmail={privacyEmail}
            offerProfile={s?.answers.participation === PARTICIPATION_OPTIONS[1]} push={push} />
        )}
      </div>

      <div className={styles.controls} ref={controlsRef}>
        {phase === 'interview' && prompt && (
          <>
            {prompt.type === 'multi' ? (
              <div role="group" aria-label="Options — select all that apply" className={styles.chips}>
                {options.map((o) => (
                  <button key={o} type="button" className={styles.chip} aria-pressed={picked.includes(o)}
                    onClick={() => setPicked((x) => (x.includes(o) ? x.filter((y) => y !== o) : [...x, o]))}>{o}</button>
                ))}
                <button type="button" className={`${styles.chip} ${styles.primary}`} disabled={!picked.length} onClick={() => act({ choices: picked }, picked.join('; '))}>Done</button>
              </div>
            ) : (
              <div role="group" aria-label="Options" className={styles.chips}>
                {options.map((o) => (
                  <button key={o} type="button" className={`${styles.chip} ${prompt.type === 'info' ? styles.primary : ''}`} onClick={() => act({ choice: o }, o)}>{o}</button>
                ))}
              </div>
            )}
            <div className={styles.secondary}>
              {prompt.skippable && <button type="button" className={styles.ghost} onClick={() => act({ skip: true }, 'Skip')}>Skip</button>}
              {prompt.canBack && <button type="button" className={styles.ghost} onClick={goBack}>Back</button>}
            </div>
            {prompt.freeText && (
              <form className={styles.composer} onSubmit={(e) => { e.preventDefault(); submitText(); }}>
                <label htmlFor="vl-input" className={styles.srOnly}>{isText ? 'Your answer' : 'Or type your answer'}</label>
                <textarea id="vl-input" value={text} maxLength={prompt.maxLength} rows={isText ? 4 : 1}
                  placeholder={isText ? 'Type your answer…' : 'Or type your answer…'} onChange={(e) => setText(e.target.value)}
                  onKeyDown={(e) => { if (e.key === 'Enter' && !e.shiftKey) { e.preventDefault(); submitText(); } }} />
                <button type="submit" className={styles.send} disabled={!text.trim()}>Send</button>
                {isText && <p className={styles.count} aria-live="off">{text.length}/{prompt.maxLength} · Enter to send, Shift+Enter for a new line</p>}
              </form>
            )}
          </>
        )}

        {phase === 'sensitive' && pending && (
          <div className={styles.chips} role="group" aria-label="Confidentiality check">
            <button type="button" className={`${styles.chip} ${styles.primary}`} onClick={() => { setText(pending.input.text ?? ''); setPending(null); setPhase('interview'); }}>Rephrase</button>
            <button type="button" className={styles.chip} onClick={() => { const pnd = pending; setPending(null); setPhase('interview'); act(pnd.input, pnd.echo, true); }}>It is general — continue as written</button>
          </div>
        )}

        {phase === 'review' && (
          <div className={styles.chips}>
            <button type="button" className={`${styles.chip} ${styles.primary}`} onClick={finish}>{mode === 'synthetic' ? 'Complete synthetic interview' : 'Submit my answers'}</button>
            <button type="button" className={styles.ghost} onClick={goBack}>Back</button>
          </div>
        )}

        {phase === 'correction' && (
          <form className={styles.composer} onSubmit={(e) => { e.preventDefault(); saveCorrection(); }}>
            <p className={styles.hint}>Your original description stays exactly as written. Type a short correction; it is kept separately and marked as written after seeing the list. Leave empty to remove a correction.</p>
            <label htmlFor="vl-correction" className={styles.srOnly}>Correction</label>
            <textarea id="vl-correction" rows={3} value={text} maxLength={E.TEXT_MAX} onChange={(e) => setText(e.target.value)} />
            <button type="submit" className={styles.send}>Save correction</button>
            <button type="button" className={styles.ghost} onClick={() => { setText(''); setCorrectionK(null); setPhase('review'); }}>Cancel</button>
          </form>
        )}

        {busy && <p className={styles.hint} role="status">Sending…</p>}

        {phase === 'submitError' && (
          <div role="alert" className={styles.errorBox}>
            <p>Your answers could not be sent ({submitError}). Nothing has been lost on this screen — please keep this page open and try again.</p>
            <div className={styles.chips}>
              <button type="button" className={`${styles.chip} ${styles.primary}`} onClick={finish}>Try again</button>
              <button type="button" className={styles.ghost} onClick={() => setPhase('review')}>Back to review</button>
            </div>
          </div>
        )}

        {(phase === 'declined' || phase === 'complete') && (
          <div className={styles.chips}>
            <button type="button" className={styles.ghost} onClick={start}>Start again</button>
          </div>
        )}
      </div>

      <p className={styles.fine}>
        {mode === 'genuine'
          ? 'Please do not share patient data, medical records, employer-confidential or unpublished proprietary information.'
          : 'Fictional answers only. Do not enter personal, patient, employer-confidential or proprietary information.'}
        {' '}See the <a href="/legal/privacy-policy">Privacy Policy</a>.
      </p>
      <noscript><p className={styles.fine}>{CONSENT_TEXT[mode].split('\n')[0]} This interview needs JavaScript.</p></noscript>
    </div>
  );
}

function Completion({ mode, receipt, withdrawal, responseId, record, privacyEmail, offerProfile, push }: {
  mode: ReleaseMode; receipt: string; withdrawal: string; responseId: string; record: ResearchRecord | null; privacyEmail: string;
  offerProfile: boolean; push: (role: Msg['role'], t: string) => void;
}) {
  const [copied, setCopied] = useState(false);
  const [showProfile, setShowProfile] = useState(offerProfile);
  return (
    <section className={styles.review} aria-labelledby="vl-done-title">
      <h2 id="vl-done-title" className={styles.reviewTitle}>Thank you</h2>
      <p className={styles.a}>Reference: <strong>{receipt}</strong></p>
      <p className={styles.a}>
        Withdrawal code: <code className={styles.code}>{withdrawal}</code>{' '}
        <button type="button" className={styles.link} onClick={async () => { try { await navigator.clipboard.writeText(withdrawal); setCopied(true); } catch { setCopied(false); } }}>
          {copied ? 'Copied' : 'Copy code'}
        </button>
      </p>
      <p className={styles.q}>
        {mode === 'synthetic'
          ? 'This is a demonstration code: nothing was stored, so there is nothing to withdraw.'
          : `Keep this code. To withdraw your answers (and any professional details), email ${privacyEmail} with the code, or use the withdrawal request below.`}
      </p>
      {mode !== 'synthetic' && <WithdrawButton code={withdrawal} push={push} />}
      {showProfile && <ProfileForm mode={mode} responseId={responseId} withdrawal={withdrawal} onDone={(msg) => { setShowProfile(false); push('note', msg); }} />}
      {mode === 'synthetic' && record && (
        <details className={styles.details}>
          <summary>View the structured research record (synthetic, for founder review)</summary>
          <pre>{JSON.stringify(record, null, 2)}</pre>
        </details>
      )}
    </section>
  );
}

function WithdrawButton({ code, push }: { code: string; push: (role: Msg['role'], t: string) => void }) {
  const [state, setState] = useState<'idle' | 'sending' | 'done'>('idle');
  return (
    <button type="button" className={styles.link} disabled={state !== 'idle'} onClick={async () => {
      setState('sending');
      try {
        const res = await fetch(`${API}/withdraw`, { method: 'POST', headers: { 'content-type': 'application/json' }, body: JSON.stringify({ withdrawal_reference: code }), signal: AbortSignal.timeout(15000) });
        const j = await res.json().catch(() => ({}));
        if (!res.ok) throw new Error(j.error || 'error');
        push('note', j.message || 'Withdrawal request received.');
        setState('done');
      } catch {
        push('error', 'The withdrawal request could not be sent. Please email the privacy contact with your code.');
        setState('idle');
      }
    }}>{state === 'done' ? 'Withdrawal requested' : 'Withdraw my response now'}</button>
  );
}

function ProfileForm({ mode, responseId, withdrawal, onDone }: { mode: ReleaseMode; responseId: string; withdrawal: string; onDone: (msg: string) => void }) {
  const [errors, setErrors] = useState<Record<string, string>>({});
  const [general, setGeneral] = useState('');
  const [names, setNames] = useState<[string, string][]>([]);
  useEffect(() => {
    let dn: Intl.DisplayNames | null = null;
    try { dn = new Intl.DisplayNames(['en'], { type: 'region' }); } catch { dn = null; }
    setNames(COUNTRIES.map((c) => [c, dn?.of(c) ?? c] as [string, string]).sort((a, b) => a[1].localeCompare(b[1])));
  }, []);
  const field = (name: string, lbl: string, type = 'text', extra: Record<string, string | number> = {}) => (
    <div className={styles.field}>
      <label htmlFor={`pf-${name}`}>{lbl}</label>
      <input id={`pf-${name}`} name={name} type={type} aria-invalid={Boolean(errors[name])} aria-describedby={`pf-err-${name}`} {...extra} />
      <p id={`pf-err-${name}`} className={styles.formError}>{errors[name] ?? ''}</p>
    </div>
  );
  const check = (name: string, lbl: string) => (
    <div className={styles.check}>
      <input id={`pf-${name}`} name={name} type="checkbox" aria-describedby={`pf-err-${name}`} />
      <label htmlFor={`pf-${name}`}>{lbl}</label>
      <p id={`pf-err-${name}`} className={styles.formError}>{errors[name] ?? ''}</p>
    </div>
  );
  return (
    <form className={styles.profile} noValidate aria-labelledby="pf-title" onSubmit={async (e) => {
      e.preventDefault();
      const f = new FormData(e.currentTarget);
      const input: ProfileInput = {
        name: String(f.get('name') ?? ''), country: String(f.get('country') ?? ''), designation: String(f.get('designation') ?? ''),
        organisation: String(f.get('organisation') ?? ''), linkedin: String(f.get('linkedin') ?? ''), email: String(f.get('email') ?? ''),
        consentStore: f.get('consentStore') === 'on', consentFollowup: f.get('consentFollowup') === 'on', consentUpdates: f.get('consentUpdates') === 'on',
      };
      const v = validateProfile(input);
      if (!v.ok) { setErrors(v.errors); setGeneral('Please check the highlighted fields.'); return; }
      setErrors({}); setGeneral('');
      if (!v.profile) { onDone('No details added — you stay anonymous.'); return; }
      if (mode === 'synthetic') { onDone('Details checked in this browser only. In this preview they are not sent or stored.'); return; }
      try {
        const res = await fetch(`${API}/contact`, { method: 'POST', headers: { 'content-type': 'application/json' },
          body: JSON.stringify({ response_id: responseId, withdrawal_reference: withdrawal, profile: input, website: '' }), signal: AbortSignal.timeout(15000) });
        const j = await res.json().catch(() => ({}));
        if (!res.ok) throw new Error(j.error || 'error');
        onDone(j.stored ? 'Your professional details were saved separately from your answers.' : 'Your details passed validation. In this test environment they were not stored.');
      } catch (err) {
        setGeneral(`Your details could not be sent (${err instanceof Error ? err.message : 'network error'}). You can try again or stay anonymous.`);
      }
    }}>
      <h3 id="pf-title" className={styles.reviewTitle}>Optional professional details</h3>
      {mode !== 'genuine' && <p className={styles.warn}>Test mode: please use fictional details only.</p>}
      <p className={styles.q}>Everything here is optional. Details are kept separately from your research answers, are never published, and are used only for the purposes you tick.</p>
      {field('name', 'Name', 'text', { maxLength: 100, autoComplete: 'name' })}
      <div className={styles.field}>
        <label htmlFor="pf-country">Country</label>
        <select id="pf-country" name="country" aria-describedby="pf-err-country" defaultValue="">
          <option value="">Prefer not to say</option>
          {names.map(([c, n]) => <option key={c} value={c}>{n}</option>)}
        </select>
        <p id="pf-err-country" className={styles.formError}>{errors.country ?? ''}</p>
      </div>
      {field('designation', 'Designation / job title', 'text', { maxLength: 100, autoComplete: 'organization-title' })}
      {field('organisation', 'Organisation', 'text', { maxLength: 120, autoComplete: 'organization' })}
      {field('linkedin', 'LinkedIn profile URL', 'url', { maxLength: 200, inputMode: 'url', placeholder: 'https://www.linkedin.com/in/…' })}
      {field('email', 'Email address', 'email', { maxLength: 254, autoComplete: 'email', inputMode: 'email' })}
      {check('consentStore', 'Store these professional details, separately from my answers')}
      {check('consentFollowup', 'You may contact me about a follow-up conversation')}
      {check('consentUpdates', 'Send me occasional research updates by email')}
      <p className={styles.formError} role="alert">{general}</p>
      <div className={styles.chips}>
        <button type="submit" className={`${styles.chip} ${styles.primary}`}>Save details</button>
        <button type="button" className={styles.ghost} onClick={() => onDone('No details added — you stay anonymous.')}>Stay anonymous</button>
      </div>
    </form>
  );
}
