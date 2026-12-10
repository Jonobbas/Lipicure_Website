// GET /api/research-interview/health — configuration status only (no secrets, no data).
import { healthResponse } from '@/lib/validation-lab/server/handlers.ts';
import { store } from '@/lib/validation-lab/server/runtime.ts';

export const runtime = 'nodejs';
export const dynamic = 'force-dynamic';

export async function GET() {
  return healthResponse(process.env, store);
}
