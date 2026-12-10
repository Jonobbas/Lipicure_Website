// POST /api/research-interview/withdraw — see lib/validation-lab/server/handlers.ts
import { createWithdrawHandler } from '@/lib/validation-lab/server/handlers.ts';
import { store, withdrawLimiter } from '@/lib/validation-lab/server/runtime.ts';

export const runtime = 'nodejs';
export const dynamic = 'force-dynamic';

export async function POST(req: Request) {
  return createWithdrawHandler({ store, limiter: withdrawLimiter, env: process.env })(req);
}
