import { afterEach, describe, expect, it, vi } from "vitest";
import { createTestDb } from "../../../../test/db";
import type { Db } from "@/lib/db";

let getDb: () => Promise<Db>;
vi.mock("@/lib/db", () => ({ getDb: () => getDb() }));

const { GET } = await import("./route");

afterEach(() => vi.restoreAllMocks());

describe("GET /api/health", () => {
  it("returns ok when the database answers", async () => {
    const db = await createTestDb();
    getDb = async () => db;
    const response = await GET();
    expect(response.status).toBe(200);
    expect(await response.json()).toEqual({ ok: true });
  });

  it("returns 503 without details when the database fails", async () => {
    vi.spyOn(console, "error").mockImplementation(() => {});
    getDb = async () => {
      throw new Error("connection refused at 10.0.0.1");
    };
    const response = await GET();
    expect(response.status).toBe(503);
    expect(await response.json()).toEqual({ ok: false });
  });
});
