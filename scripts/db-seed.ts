import { existsSync } from "node:fs";
import { connectFromEnv } from "../src/lib/db/connect";
import { seed } from "../src/lib/db/seed";

/**
 * `pnpm db:seed`: creates the demo users and welcome documents (#5) in Neon when `DATABASE_URL`
 * is set (in the shell or `.env.local`), otherwise in the local PGlite database. Idempotent, so
 * the production build can run it on every deploy (#7). Run `pnpm db:migrate` first.
 */
async function main(): Promise<void> {
  // Existing environment variables win over the file, as with Next.js.
  if (existsSync(".env.local")) process.loadEnvFile(".env.local");

  const target = process.env.DATABASE_URL?.trim() ? "Neon (DATABASE_URL)" : "PGlite (.data/pglite)";
  const connection = connectFromEnv();
  try {
    await seed(connection.db);
    console.log(`Demo users and welcome documents seeded in ${target}.`);
  } finally {
    await connection.close();
  }
}

main().catch((error: unknown) => {
  console.error(error);
  process.exit(1);
});
