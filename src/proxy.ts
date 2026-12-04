import { NextResponse, type NextRequest } from "next/server";
import { jsonError } from "@/lib/api/errors";
import { SESSION_COOKIE } from "@/lib/auth/session-cookie";
import { getSessionSecret } from "@/lib/auth/session-secret";
import { verifySessionToken } from "@/lib/auth/session-token";

/** Paths a signed-out visitor may reach (#6). */
const PUBLIC_PATHS = new Set(["/sign-in", "/api/health", "/api/session"]);

/**
 * Sends signed-out visitors to `/sign-in` (API routes get a 401 instead). This only checks the
 * cookie's signature; pages and routes still load the user with `getCurrentUser()`, which also
 * catches users deleted since they signed in.
 */
export async function proxy(request: NextRequest): Promise<NextResponse> {
  const { pathname } = request.nextUrl;
  if (PUBLIC_PATHS.has(pathname)) return NextResponse.next();

  const token = request.cookies.get(SESSION_COOKIE)?.value;
  if (await verifySessionToken(token, getSessionSecret())) return NextResponse.next();

  const response = pathname.startsWith("/api/")
    ? jsonError(401, "unauthenticated", "Sign in first.")
    : NextResponse.redirect(new URL("/sign-in", request.url));
  // A tampered or expired cookie is useless; drop it so the browser stops sending it.
  if (token) response.cookies.delete(SESSION_COOKIE);
  return response;
}

export const config = {
  // Skip Next.js assets and any path with a file extension (favicon.ico, images in public/).
  matcher: ["/((?!_next/static|_next/image|.*\.[\w]+$).*)"],
};
