import { connectPglite, type Db } from "@/lib/db/connect";

/** A fresh in-memory PGlite database with every migration applied. One per test keeps tests independent. */
export async function createTestDb(): Promise<Db> {
  const connection = connectPglite();
  await connection.migrate();
  return connection.db;
}
