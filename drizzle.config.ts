import { defineConfig } from "drizzle-kit";

// Used by `pnpm db:generate` only; migrations are applied by `pnpm db:migrate`
// (scripts/db-migrate.ts), which handles both PGlite and Neon.
export default defineConfig({
  dialect: "postgresql",
  schema: "./src/lib/db/schema.ts",
  out: "./drizzle",
});
