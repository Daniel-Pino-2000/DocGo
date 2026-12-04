import { existsSync } from "node:fs";
import { connectFromEnv } from "../src/lib/db/connect";

/**
 * `pnpm db:migrate`: applies the migrations in `drizzle/` to Neon when `DATABASE_URL` is set
 * (in the shell or `.env.local`), otherwise to the local PGlite database in `.data/pglite`.
 */
async function main(): Promise<void> {
  // Existing environment variables win over the file, as with Next.js.
  if (existsSync(".env.local")) process.loadEnvFile(".env.local");

  const target = process.env.DATABASE_URL?.trim() ? "Neon (DATABASE_URL)" : "PGlite (.data/pglite)";
  const connection = connectFromEnv();
  try {
    await connection.migrate();
    console.log(`Migrations applied to ${target}.`);
  } finally {
    await connection.close();
  }
}

main().catch((error: unknown) => {
  console.error(error);
  process.exit(1);
});
