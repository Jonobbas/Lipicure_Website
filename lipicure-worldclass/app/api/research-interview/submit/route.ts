// POST /api/research-interview/submit — see lib/validation-lab/server/handlers.ts
import { createSubmitHandler } from '@/lib/validation-lab/server/handlers.ts';
import { store, submitLimiter } from '@/lib/validation-lab/server/runtime.ts';

export const runtime = 'nodejs';
export const dynamic = 'force-dynamic';

export async function POST(req: Request) {
  return createSubmitHandler({ store, limiter: submitLimiter, env: process.env })(req);
}
