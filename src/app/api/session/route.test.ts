import { eq } from "drizzle-orm";
import { beforeEach, describe, expect, it, vi } from "vitest";
import { createTestDb } from "../../../../test/db";
import { SESSION_COOKIE } from "@/lib/auth/session-cookie";
import { getSessionSecret } from "@/lib/auth/session-secret";
import { verifySessionToken } from "@/lib/auth/session-token";
import type { Db } from "@/lib/db";
import { users } from "@/lib/db/schema";
import { seed } from "@/lib/db/seed";

let db: Db;
vi.mock("@/lib/db", () => ({ getDb: async () => db }));

const { DELETE, POST } = await import("./route");

function signIn(body: unknown): Promise<Response> {
  return POST(
    new Request("http://localhost/api/session", {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify(body),
    }),
  );
}

/** The `docgo_session=...` part of the response's Set-Cookie header, and its attributes. */
function sessionCookie(response: Response): { value: string; attributes: string } {
  const header = response.headers.get("set-cookie") ?? "";
  const match = header.match(new RegExp(`${SESSION_COOKIE}=([^;]*)(.*)`));
  return { value: match?.[1] ?? "", attributes: match?.[2] ?? "" };
}

beforeEach(async () => {
  db = await createTestDb();
  await seed(db);
});

describe("POST /api/session", () => {
  it("signs in a demo user with an httpOnly, lax, 7-day cookie for their id", async () => {
    const response = await signIn({ email: "Alice@Example.com" });
    expect(response.status).toBe(200);

    const [alice] = await db.select().from(users).where(eq(users.email, "alice@example.com"));
    const cookie = sessionCookie(response);
    expect(await verifySessionToken(cookie.value, getSessionSecret())).toEqual({ userId: alice?.id });
    expect(cookie.attributes).toMatch(/HttpOnly/i);
    expect(cookie.attributes).toMatch(/SameSite=lax/i);
    expect(cookie.attributes).toMatch(/Max-Age=604800/);
  });

  it("answers 400 for an unknown email and sets no cookie", async () => {
    const response = await signIn({ email: "mallory@example.com" });
    expect(response.status).toBe(400);
    expect(await response.json()).toEqual({
      error: { code: "invalid_input", message: expect.any(String) },
    });
    expect(response.headers.get("set-cookie")).toBeNull();
  });

  it("answers 400 for a body that isn't an email", async () => {
    expect((await signIn({ email: "not an email" })).status).toBe(400);
    expect((await signIn({})).status).toBe(400);
  });
});

describe("DELETE /api/session", () => {
  it("clears the cookie", async () => {
    const response = DELETE();
    expect(response.status).toBe(204);
    const cookie = sessionCookie(response);
    expect(cookie.value).toBe("");
    expect(cookie.attributes).toMatch(/Max-Age=0/);
  });
});
