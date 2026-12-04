import { NextRequest } from "next/server";
import { describe, expect, it } from "vitest";
import { SESSION_COOKIE } from "@/lib/auth/session-cookie";
import { getSessionSecret } from "@/lib/auth/session-secret";
import { createSessionToken } from "@/lib/auth/session-token";
import { proxy } from "./proxy";

function request(path: string, token?: string): NextRequest {
  const headers = token ? { cookie: `${SESSION_COOKIE}=${token}` } : undefined;
  return new NextRequest(new URL(path, "http://localhost"), { headers });
}

const validToken = () =>
  createSessionToken({ userId: "0b6f3f7e-3c1a-4f6e-9a57-0f1f3e5c2d11" }, getSessionSecret());

describe("proxy", () => {
  it("lets public paths through while signed out", async () => {
    for (const path of ["/sign-in", "/api/health", "/api/session"]) {
      const response = await proxy(request(path));
      expect(response.headers.get("x-middleware-next")).toBe("1");
    }
  });

  it("redirects signed-out page visits to /sign-in", async () => {
    const response = await proxy(request("/"));
    expect(response.status).toBe(307);
    expect(response.headers.get("location")).toBe("http://localhost/sign-in");
  });

  it("answers 401 JSON for signed-out API calls", async () => {
    const response = await proxy(request("/api/documents"));
    expect(response.status).toBe(401);
    expect(await response.json()).toEqual({
      error: { code: "unauthenticated", message: expect.any(String) },
    });
  });

  it("lets a valid session through", async () => {
    const response = await proxy(request("/", await validToken()));
    expect(response.headers.get("x-middleware-next")).toBe("1");
  });

  it("treats a tampered cookie as signed out and clears it", async () => {
    const token = await validToken();
    const tampered = `${token.slice(0, -2)}${token.endsWith("AA") ? "BB" : "AA"}`;
    const response = await proxy(request("/", tampered));
    expect(response.status).toBe(307);
    expect(response.headers.get("set-cookie")).toMatch(new RegExp(`${SESSION_COOKIE}=;`));
  });
});
