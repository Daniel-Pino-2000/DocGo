import { describe, expect, it } from "vitest";
import { createSessionToken, SESSION_MAX_AGE_SECONDS, verifySessionToken } from "./session-token";

const secret = new TextEncoder().encode("a-test-secret-that-is-at-least-32-chars");
const userId = "0b6f3f7e-3c1a-4f6e-9a57-0f1f3e5c2d11";

describe("session token", () => {
  it("round-trips the user id", async () => {
    const token = await createSessionToken({ userId }, secret);
    expect(await verifySessionToken(token, secret)).toEqual({ userId });
  });

  it("rejects a token with a changed payload", async () => {
    const token = await createSessionToken({ userId }, secret);
    const [header, , signature] = token.split(".");
    const forged = Buffer.from(JSON.stringify({ sub: "someone-else" })).toString("base64url");
    expect(await verifySessionToken(`${header}.${forged}.${signature}`, secret)).toBeNull();
  });

  it("rejects a token signed with another secret", async () => {
    const other = new TextEncoder().encode("another-secret-that-is-at-least-32-chars");
    const token = await createSessionToken({ userId }, other);
    expect(await verifySessionToken(token, secret)).toBeNull();
  });

  it("rejects an expired token", async () => {
    const signedAt = new Date("2026-01-01T00:00:00Z");
    const token = await createSessionToken({ userId }, secret, signedAt);
    const justBefore = new Date(signedAt.getTime() + (SESSION_MAX_AGE_SECONDS - 60) * 1000);
    const justAfter = new Date(signedAt.getTime() + (SESSION_MAX_AGE_SECONDS + 60) * 1000);
    expect(await verifySessionToken(token, secret, justBefore)).toEqual({ userId });
    expect(await verifySessionToken(token, secret, justAfter)).toBeNull();
  });

  it("treats a missing or malformed token as signed out", async () => {
    expect(await verifySessionToken(undefined, secret)).toBeNull();
    expect(await verifySessionToken("not-a-jwt", secret)).toBeNull();
  });
});
