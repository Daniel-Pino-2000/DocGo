import "server-only";
import { parseServerEnv } from "@/lib/env";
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
  // In production this throws a clear error when DATABASE_URL is missing, instead of trying to
  // create a PGlite database on Vercel's read-only file system (#7). PGLITE_DIR is the one
  // explicit way around that, for the end-to-end test server (#17).
  const { databaseUrl } = parseServerEnv();
  const connection = connectFromEnv();
  if (!databaseUrl) {
    await connection.migrate();
    // Demo users must exist before anyone can sign in (#5). The seed is idempotent and never
    // touches existing documents, so running it on every start is safe.
    await seed(connection.db);
  }
  return connection.db;
}
