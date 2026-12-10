// Release-mode resolution. Synthetic is the default and the only mode that needs no configuration.
//   synthetic       — browser-only; nothing is transmitted or stored; no external model.
//   connected-test  — test answers are sent to the API, which accepts synthetic records only.
//   genuine         — real research collection. Refused unless BOTH the public mode flag and the
//                     founder-approval flag are set; the API additionally requires ALLOW_REAL_RECORDS=true.
// Building the application never activates genuine collection on its own.
import type { ReleaseMode } from './protocol.ts';

export function resolveReleaseMode(mode: string | undefined, genuineApproved: string | undefined): ReleaseMode {
  if (mode === 'connected-test') return 'connected-test';
  if (mode === 'genuine' && genuineApproved === 'true') return 'genuine';
  return 'synthetic';
}

export const RELEASE_LABEL: Record<ReleaseMode, { badge: string; title: string }> = {
  synthetic: { badge: 'Synthetic preview', title: 'Fictional answers only. Nothing leaves this browser.' },
  'connected-test': { badge: 'Connected test', title: 'Test answers only. Submissions go to an isolated test environment.' },
  genuine: { badge: 'Live research', title: 'Genuine research interview.' },
};

/** Withdrawal reference: W- followed by 32 hex characters (128 bits from a CSPRNG). */
export function newWithdrawalReference(): string {
  const b = new Uint8Array(16);
  globalThis.crypto.getRandomValues(b);
  return `W-${Array.from(b, (x) => x.toString(16).padStart(2, '0')).join('')}`;
}
export const WITHDRAWAL_RE = /^W-[0-9a-f]{32}$/;
export const UUID_RE = /^[0-9a-f]{8}-[0-9a-f]{4}-4[0-9a-f]{3}-[89ab][0-9a-f]{3}-[0-9a-f]{12}$/;
