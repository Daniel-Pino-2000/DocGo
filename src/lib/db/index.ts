import "server-only";
import { connectFromEnv, type Db } from "./connect";
import { seed } from "./seed";

export type { Db } from "./connect";

const CACHE_KEY = Symbol.for("docgo.db");
type DbCache = { [CACHE_KEY]?: Promise<Db> };

/**
 * The app's database, opened once per server process.
 *
 * Async on purpose: the local PGlite database applies pending migrations on first connection,
 * so `pnpm dev` works on a fresh clone with no setup (#4). Production (Neon) is migrated by
 * `pnpm db:migrate` instead, never at request time.
 *
 * Cached on `globalThis` because hot reload and `instrumentation.ts` can load this module more
 * than once, and PGlite can't open the same data directory twice.
 */
export function getDb(): Promise<Db> {
  const cache = globalThis as DbCache;
  cache[CACHE_KEY] ??= openDb().catch((error: unknown) => {
    // Let the next request try again instead of caching the failure forever.
    delete cache[CACHE_KEY];
    throw error;
  });
  return cache[CACHE_KEY];
}

async function openDb(): Promise<Db> {
  const connection = connectFromEnv();
  if (!process.env.DATABASE_URL?.trim()) {
    await connection.migrate();
    // Demo users must exist before anyone can sign in (#5). The seed is idempotent and never
    // touches existing documents, so running it on every start is safe.
    await seed(connection.db);
  }
  return connection.db;
}
