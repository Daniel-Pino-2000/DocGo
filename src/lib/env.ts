import { z } from "zod";

/** The server's settings, read from the environment. Both are optional in development. */
export type ServerEnv = {
  databaseUrl: string | undefined;
  sessionSecret: string | undefined;
};

/** Empty strings (an unset line copied from `.env.example`) count as missing. */
const optional = z
  .string()
  .trim()
  .optional()
  .transform((value) => value || undefined);

const developmentSchema = z.object({ DATABASE_URL: optional, SESSION_SECRET: optional });

// Production must not silently fall back to PGlite or a guessable signing key (#7).
const productionSchema = z.object({
  DATABASE_URL: z
    .string({ error: "DATABASE_URL is not set (use the Neon pooled connection string)" })
    .trim()
    .min(1, "DATABASE_URL is empty (use the Neon pooled connection string)"),
  SESSION_SECRET: z
    .string({ error: "SESSION_SECRET is not set" })
    .trim()
    .min(32, "SESSION_SECRET must be at least 32 characters"),
});

/**
 * Parses the environment with Zod. Call it on use, not at import time, so `next build` works
 * without production secrets. Throws one readable message listing every missing setting.
 */
export function parseServerEnv(env: NodeJS.ProcessEnv = process.env): ServerEnv {
  const schema = env.NODE_ENV === "production" ? productionSchema : developmentSchema;
  const parsed = schema.safeParse(env);
  if (!parsed.success) {
    const problems = parsed.error.issues.map((issue) => issue.message).join("; ");
    throw new Error(`Invalid server environment: ${problems}. See docs/deploy.md.`);
  }
  return { databaseUrl: parsed.data.DATABASE_URL, sessionSecret: parsed.data.SESSION_SECRET };
}
