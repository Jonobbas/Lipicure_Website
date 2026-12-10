// POST /api/research-interview/contact — see lib/validation-lab/server/handlers.ts
import { createContactHandler } from '@/lib/validation-lab/server/handlers.ts';
import { store, contactLimiter } from '@/lib/validation-lab/server/runtime.ts';

export const runtime = 'nodejs';
export const dynamic = 'force-dynamic';

export async function POST(req: Request) {
  return createContactHandler({ store, limiter: contactLimiter, env: process.env })(req);
}
