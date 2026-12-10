// Storage adapters. Research records and professional profiles are kept in separate collections and
// linked only by the respondent's withdrawal reference, so either can be deleted on request.
// No production database is provisioned in this release. Available adapters:
//   dry-run — validates and discards (default; persists nothing);
//   memory  — per-process memory, for automated tests only.
// A durable restricted store (with access controls and retention) must be approved by the founder
// before connected-test persistence or genuine collection (docs/validation-lab/FOUNDER_APPROVALS.md).
import { createHash } from 'node:crypto';
import type { ProfileRecord, ResearchRecord } from '../schemas.ts';

export type PutResult = { status: 'created' | 'duplicate' | 'conflict' | 'error'; persisted: boolean };
export interface ResearchStore {
  mode: 'dry-run' | 'memory';
  putRecord(record: ResearchRecord): Promise<PutResult>;
  putProfile(withdrawalReference: string, profile: ProfileRecord, mode: 'connected-test' | 'genuine'): Promise<{ persisted: boolean }>;
  withdraw(withdrawalReference: string): Promise<{ removed: number }>;
}

export const dryRunStore = (): ResearchStore => ({
  mode: 'dry-run',
  async putRecord() { return { status: 'created', persisted: false }; },
  async putProfile() { return { persisted: false }; },
  async withdraw() { return { removed: 0 }; },
});

// Digest of the answers (excluding the server timestamp) — detects re-use of an ID with different content.
const digest = (r: ResearchRecord) => createHash('sha256').update(JSON.stringify({ ...r, collected_at: null })).digest('hex');

export function memoryStore(): ResearchStore & { records: Map<string, ResearchRecord>; profiles: Map<string, ProfileRecord> } {
  const records = new Map<string, ResearchRecord>();
  const digests = new Map<string, string>();
  const profiles = new Map<string, ProfileRecord>();
  return {
    mode: 'memory', records, profiles,
    async putRecord(r) {
      const d = digest(r);
      const prev = digests.get(r.response_id);
      if (prev) return { status: prev === d ? 'duplicate' : 'conflict', persisted: true };
      records.set(r.response_id, r); digests.set(r.response_id, d);
      return { status: 'created', persisted: true };
    },
    async putProfile(ref, p) { profiles.set(ref, p); return { persisted: true }; },
    async withdraw(ref) {
      let removed = 0;
      records.forEach((r, id) => { if (r.withdrawal_reference === ref) { records.delete(id); digests.delete(id); removed++; } });
      if (profiles.delete(ref)) removed++;
      return { removed };
    },
  };
}

/** Store selected from the environment. Unknown values fall back to dry-run (never to a real store). */
export function storeFromEnv(env: Record<string, string | undefined>): ResearchStore {
  void env.VALIDATION_LAB_STORAGE; // only 'dry-run' exists in this release
  return dryRunStore();
}
