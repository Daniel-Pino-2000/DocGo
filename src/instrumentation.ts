/**
 * Runs once when the Next.js server starts. In development without `DATABASE_URL`, open the
 * local PGlite database now so `.data/` is created and migrated at boot, not on the first
 * request (#4).
 */
export async function register(): Promise<void> {
  if (process.env.NEXT_RUNTIME !== "nodejs") return;
  if (process.env.NODE_ENV !== "development" || process.env.DATABASE_URL?.trim()) return;
  const { getDb } = await import("@/lib/db");
  await getDb();
}
