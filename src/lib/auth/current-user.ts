import "server-only";
import { eq } from "drizzle-orm";
import { cookies } from "next/headers";
import { redirect } from "next/navigation";
import { cache } from "react";
import { getDb } from "@/lib/db";
import { users, type User } from "@/lib/db/schema";
import { SESSION_COOKIE } from "./session-cookie";
import { getSessionSecret } from "./session-secret";
import { verifySessionToken } from "./session-token";

/**
 * The signed-in user, or `null`. Loads the user from the database on every request, so a
 * deleted user is signed out even while their cookie is still valid (#6).
 *
 * Wrapped in `cache` so the header and the page share one lookup per request.
 */
export const getCurrentUser = cache(async (): Promise<User | null> => {
  const token = (await cookies()).get(SESSION_COOKIE)?.value;
  const claims = await verifySessionToken(token, getSessionSecret());
  if (!claims) return null;
  const db = await getDb();
  const [user] = await db.select().from(users).where(eq(users.id, claims.userId)).limit(1);
  return user ?? null;
});

/** For pages: the signed-in user, or a redirect to `/sign-in`. */
export async function requireUser(): Promise<User> {
  const user = await getCurrentUser();
  if (!user) redirect("/sign-in");
  return user;
}
