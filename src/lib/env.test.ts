import { describe, expect, it } from "vitest";
import { parseServerEnv } from "./env";

const SECRET = "x".repeat(32);

describe("parseServerEnv", () => {
  it("allows both settings to be missing or empty in development", () => {
    expect(parseServerEnv({ NODE_ENV: "development", DATABASE_URL: "", SESSION_SECRET: " " })).toEqual({
      databaseUrl: undefined,
      sessionSecret: undefined,
      pgliteDir: undefined,
    });
  });

  it("returns trimmed values in production", () => {
    expect(
      parseServerEnv({ NODE_ENV: "production", DATABASE_URL: " postgres://db ", SESSION_SECRET: SECRET }),
    ).toEqual({ databaseUrl: "postgres://db", sessionSecret: SECRET, pgliteDir: undefined });
  });

  it("names every missing setting in production", () => {
    expect(() => parseServerEnv({ NODE_ENV: "production" })).toThrow(
      /DATABASE_URL is not set.*SESSION_SECRET is not set/,
    );
  });

  it("accepts PGlite in production only when PGLITE_DIR is set on purpose", () => {
    expect(
      parseServerEnv({ NODE_ENV: "production", PGLITE_DIR: ".data/e2e", SESSION_SECRET: SECRET }).pgliteDir,
    ).toBe(".data/e2e");
    expect(() => parseServerEnv({ NODE_ENV: "production", SESSION_SECRET: SECRET })).toThrow(/DATABASE_URL/);
  });

  it("rejects a short session secret in production", () => {
    expect(() =>
      parseServerEnv({ NODE_ENV: "production", DATABASE_URL: "postgres://db", SESSION_SECRET: "short" }),
    ).toThrow(/at least 32 characters/);
  });
});
