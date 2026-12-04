import { z } from "zod";

// Development and tests only: a fixed secret keeps `pnpm dev` working with no setup (#6).
const DEVELOPMENT_SECRET = "docgo-development-secret-do-not-use-in-production";

const secretSchema = z
  .string({ error: "SESSION_SECRET is not set" })
  .trim()
  .min(32, "SESSION_SECRET must be at least 32 characters");

/**
 * The key that signs session cookies. Read on each use rather than at import time, so
 * `next build` works without the secret; a production server without one fails loudly
 * instead of signing cookies with a guessable key.
 */
export function getSessionSecret(): Uint8Array {
  const raw = process.env.SESSION_SECRET?.trim();
  if (!raw && process.env.NODE_ENV !== "production") {
    return new TextEncoder().encode(DEVELOPMENT_SECRET);
  }
  return new TextEncoder().encode(secretSchema.parse(raw || undefined));
}
