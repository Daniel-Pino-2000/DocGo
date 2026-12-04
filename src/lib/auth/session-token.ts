import { jwtVerify, SignJWT } from "jose";

/** How long a sign-in lasts (#6). The cookie's max-age uses the same value. */
export const SESSION_MAX_AGE_SECONDS = 7 * 24 * 60 * 60;

const ALGORITHM = "HS256";

export type SessionClaims = { userId: string };

/**
 * Signs a session token for a user. Plain `jose` with no server imports, so `proxy.ts` and the
 * tests can use it too.
 */
export async function createSessionToken(
  claims: SessionClaims,
  secret: Uint8Array,
  now: Date = new Date(),
): Promise<string> {
  const issuedAt = Math.floor(now.getTime() / 1000);
  return new SignJWT({})
    .setProtectedHeader({ alg: ALGORITHM })
    .setSubject(claims.userId)
    .setIssuedAt(issuedAt)
    .setExpirationTime(issuedAt + SESSION_MAX_AGE_SECONDS)
    .sign(secret);
}

/**
 * The claims of a valid token, or `null` for anything else (bad signature, expired, malformed).
 * Callers treat `null` as signed out, so a tampered cookie never throws.
 */
export async function verifySessionToken(
  token: string | undefined,
  secret: Uint8Array,
  now: Date = new Date(),
): Promise<SessionClaims | null> {
  if (!token) return null;
  try {
    const { payload } = await jwtVerify(token, secret, {
      algorithms: [ALGORITHM],
      currentDate: now,
    });
    return payload.sub ? { userId: payload.sub } : null;
  } catch {
    return null;
  }
}
