import { z } from "zod";

/** The server's settings, read from the environment. Both main ones are optional in development. */
export type ServerEnv = {
  databaseUrl: string | undefined;
  sessionSecret: string | undefined;
  /** Explicit opt-in to an on-disk PGlite database, even in production (the end-to-end test, #17). */
  pgliteDir: string | undefined;
};

/** Empty strings (an unset line copied from `.env.example`) count as missing. */
const optional = z
  .string()
  .trim()
  .optional()
  .transform((value) => value || undefined);

const developmentSchema = z.object({
  DATABASE_URL: optional,
  SESSION_SECRET: optional,
  PGLITE_DIR: optional,
});

// Production must not silently fall back to a guessable signing key (#7).
const productionSchema = developmentSchema.extend({
  SESSION_SECRET: z
    .string({ error: "SESSION_SECRET is not set" })
    .trim()
    .min(32, "SESSION_SECRET must be at least 32 characters"),
});

const MISSING_DATABASE = "DATABASE_URL is not set (use the Neon pooled connection string)";

/**
 * Parses the environment with Zod. Call it on use, not at import time, so `next build` works
 * without production secrets. Throws one readable message listing every problem.
 *
 * In production the database must be Neon (`DATABASE_URL`) so the server never falls back to
 * PGlite on Vercel's read-only file system; `PGLITE_DIR` is the one deliberate exception.
 */
export function parseServerEnv(env: NodeJS.ProcessEnv = process.env): ServerEnv {
  const production = env.NODE_ENV === "production";
  const parsed = (production ? productionSchema : developmentSchema).safeParse(env);
  const problems = parsed.success ? [] : parsed.error.issues.map((issue) => issue.message);

  const databaseUrl = env.DATABASE_URL?.trim() || undefined;
  const pgliteDir = env.PGLITE_DIR?.trim() || undefined;
  if (production && !databaseUrl && !pgliteDir) problems.unshift(MISSING_DATABASE);

  if (problems.length > 0 || !parsed.success) {
    throw new Error(`Invalid server environment: ${problems.join("; ")}. See docs/deploy.md.`);
  }
  return { databaseUrl, sessionSecret: parsed.data.SESSION_SECRET, pgliteDir };
}
