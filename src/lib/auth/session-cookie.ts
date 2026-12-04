import { SESSION_MAX_AGE_SECONDS } from "./session-token";

export const SESSION_COOKIE = "docgo_session";

/** httpOnly so page scripts can't read it; lax so links from other sites still arrive signed in. */
export function sessionCookieOptions() {
  return {
    httpOnly: true,
    sameSite: "lax",
    secure: process.env.NODE_ENV === "production",
    path: "/",
    maxAge: SESSION_MAX_AGE_SECONDS,
  } as const;
}
