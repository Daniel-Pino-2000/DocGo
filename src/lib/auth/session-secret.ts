import { parseServerEnv } from "@/lib/env";

// Development and tests only: a fixed secret keeps `pnpm dev` working with no setup (#6).
const DEVELOPMENT_SECRET = "docgo-development-secret-do-not-use-in-production";

/**
 * The key that signs session cookies. Read on each use rather than at import time, so
 * `next build` works without the secret; a production server without one fails loudly
 * (`parseServerEnv`, #7) instead of signing cookies with a guessable key.
 */
export function getSessionSecret(): Uint8Array {
  const secret = parseServerEnv().sessionSecret ?? DEVELOPMENT_SECRET;
  return new TextEncoder().encode(secret);
}
