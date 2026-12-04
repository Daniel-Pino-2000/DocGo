import { mkdirSync } from "node:fs";
import path from "node:path";
import { PGlite } from "@electric-sql/pglite";
import { Pool } from "@neondatabase/serverless";
import { drizzle as drizzleNeon } from "drizzle-orm/neon-serverless";
import { migrate as migrateNeon } from "drizzle-orm/neon-serverless/migrator";
import type { PgDatabase, PgQueryResultHKT } from "drizzle-orm/pg-core";
import { drizzle as drizzlePglite } from "drizzle-orm/pglite";
import { migrate as migratePglite } from "drizzle-orm/pglite/migrator";
import * as schema from "./schema";

// No "server-only" here: `pnpm db:migrate` and the test helper run this file outside Next.
// App code goes through `@/lib/db` instead, which is server-only.

/** The one database type the app sees, whichever driver is behind it. */
export type Db = PgDatabase<PgQueryResultHKT, typeof schema>;

export type Connection = {
  db: Db;
  migrate: () => Promise<void>;
  close: () => Promise<void>;
};

const MIGRATIONS_FOLDER = path.join(process.cwd(), "drizzle");
const LOCAL_DATA_DIR = path.join(process.cwd(), ".data", "pglite");

/**
 * Neon through its serverless driver with a WebSocket Pool (not the HTTP driver), so
 * `db.transaction()` works. Node 22+ has a global WebSocket, so no `ws` package is needed.
 */
export function connectNeon(url: string): Connection {
  const pool = new Pool({ connectionString: url });
  // Neon drops idle connections; without a listener that error would crash the process.
  pool.on("error", (error: Error) => console.error("Postgres pool error", error));
  const db = drizzleNeon({ client: pool, schema });
  return {
    db,
    migrate: () => migrateNeon(db, { migrationsFolder: MIGRATIONS_FOLDER }),
    close: () => pool.end(),
  };
}

/** PGlite (Postgres in WASM): on disk in `dataDir`, or in memory when it is omitted. */
export function connectPglite(dataDir?: string): Connection {
  if (dataDir) mkdirSync(dataDir, { recursive: true });
  const client = new PGlite(dataDir);
  const db = drizzlePglite({ client, schema });
  return {
    db,
    migrate: () => migratePglite(db, { migrationsFolder: MIGRATIONS_FOLDER }),
    close: () => client.close(),
  };
}

/**
 * Neon when `DATABASE_URL` is set, otherwise PGlite on disk: in `PGLITE_DIR` when that is set
 * (the end-to-end test uses a throwaway folder, #17), else `.data/pglite`.
 */
export function connectFromEnv(env: NodeJS.ProcessEnv = process.env): Connection {
  const url = env.DATABASE_URL?.trim();
  if (url) return connectNeon(url);
  const dir = env.PGLITE_DIR?.trim();
  return connectPglite(dir ? path.resolve(dir) : LOCAL_DATA_DIR);
}
