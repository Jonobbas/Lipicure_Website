// Shared helpers for the Validation Lab tests: drive a full interview deterministically.
import * as E from '../../lib/validation-lab/engine.ts';
import type { AnswerInput } from '../../lib/validation-lab/engine.ts';
import * as P from '../../lib/validation-lab/protocol.ts';
import type { RouteKey } from '../../lib/validation-lab/protocol.ts';

export const CASE_TEXT =
  'Last month QA rejected a 200 kg batch of refined sardine oil because the TOTOX was above the buyer limit on arrival. We see this every few batches; procurement decided to retest and blend it, which delayed the launch.';

/** Default answers for a route. Override any question id with `overrides`. */
export function defaultAnswer(s: E.Session, p: E.Prompt, route: RouteKey, overrides: Record<string, AnswerInput> = {}): AnswerInput {
  if (overrides[p.id]) return overrides[p.id];
  const label = P.ROUTES.find((r) => r.key === route)!.label;
  switch (p.id) {
    case 'consent': return { choice: 'I agree' };
    case 'participation': return { choice: P.PARTICIPATION_OPTIONS[0] };
    case 'route': return { choice: label };
    case 'firsthand': return { choice: P.FIRSTHAND[0] };
    case 'unaided_1': return { text: CASE_TEXT };
    case 'unaided_2': return { choice: P.NO_MORE };
    case 'transition': return { choice: 'Continue' };
    case 'rank_1': return { choice: 'TOTOX' };
    case 'rank_2': return { choice: P.NONE_RANK };
    case 'rank_1_consequences': return { choices: ['Batch rejected or returned', 'Higher cost'] };
    case 'pilot': return { choice: P.PILOT[0] };
    case 'referral': return { choice: P.REFERRAL[1] };
    case 'followup_consent': return { choice: P.FOLLOWUP_CONSENT[0] };
    default:
      if (p.type === 'multi') return { choices: [p.options[0]] };
      if (p.type === 'text') return { text: 'General answer for testing purposes only.' };
      return { choice: p.options[0] };
  }
}

export function runInterview(route: RouteKey, overrides: Record<string, AnswerInput> = {}, seed = 42, mode: P.ReleaseMode = 'synthetic') {
  const s = E.createSession({ seed, mode });
  const asked: string[] = [];
  for (let i = 0; i < 200 && s.status === 'active'; i++) {
    const p = E.getPrompt(s)!;
    asked.push(p.id);
    const r = E.answer(s, defaultAnswer(s, p, route, overrides));
    if (!r.ok) throw new Error(`${p.id}: ${r.error}`);
  }
  return { s, asked };
}

export const ids = { responseId: '3b241101-e2bb-4255-8caf-4136c566a962', withdrawalReference: 'W-0123456789abcdef0123456789abcdef' };
