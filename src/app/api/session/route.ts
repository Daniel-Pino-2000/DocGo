import { eq } from "drizzle-orm";
import { NextResponse } from "next/server";
import { jsonError } from "@/lib/api/errors";
import { SESSION_COOKIE, sessionCookieOptions } from "@/lib/auth/session-cookie";
import { getSessionSecret } from "@/lib/auth/session-secret";
import { createSessionToken } from "@/lib/auth/session-token";
import { getDb } from "@/lib/db";
import { users } from "@/lib/db/schema";
import { signInSchema } from "@/lib/validation/session";

/** Demo sign-in: any seeded user, no password (#6). Sets the signed session cookie. */
export async function POST(request: Request): Promise<NextResponse> {
  const body: unknown = await request.json().catch(() => null);
  const parsed = signInSchema.safeParse(body);
  if (!parsed.success) return jsonError(400, "invalid_input", "Send a demo account's email.");

  const db = await getDb();
  const [user] = await db
    .select({ id: users.id, name: users.name, email: users.email })
    .from(users)
    .where(eq(users.email, parsed.data.email))
    .limit(1);
  if (!user) return jsonError(400, "invalid_input", "That email isn't a demo account.");

  const token = await createSessionToken({ userId: user.id }, getSessionSecret());
  const response = NextResponse.json({ user });
  response.cookies.set(SESSION_COOKIE, token, sessionCookieOptions());
  return response;
}

/** Sign out: clears the cookie. Works signed out too, so a stale tab can always sign out. */
export function DELETE(): NextResponse {
  const response = new NextResponse(null, { status: 204 });
  response.cookies.set(SESSION_COOKIE, "", { ...sessionCookieOptions(), maxAge: 0 });
  return response;
}
