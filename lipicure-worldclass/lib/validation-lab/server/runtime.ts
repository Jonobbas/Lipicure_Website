// Per-instance singletons for the API routes. Rate-limit state is per serverless instance; a shared
// limiter (for example a managed key-value store) must be approved before genuine collection.
import { rateLimiter } from './handlers.ts';
import { storeFromEnv } from './store.ts';

const num = (v: string | undefined, d: number) => (Number.isInteger(Number(v)) && Number(v) > 0 ? Number(v) : d);
export const store = storeFromEnv(process.env);
export const submitLimiter = rateLimiter({ limit: num(process.env.SUBMIT_RATE_LIMIT, 10) });
export const contactLimiter = rateLimiter({ limit: num(process.env.CONTACT_RATE_LIMIT, 10) });
export const withdrawLimiter = rateLimiter({ limit: num(process.env.WITHDRAW_RATE_LIMIT, 5) });
