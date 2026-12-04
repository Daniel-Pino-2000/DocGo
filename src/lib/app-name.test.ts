import { describe, expect, it } from "vitest";
import { APP_NAME } from "@/lib/app-name";

// Smoke test (#2): proves Vitest runs and resolves the `@/*` alias.
describe("APP_NAME", () => {
  it("is DocGo", () => {
    expect(APP_NAME).toBe("DocGo");
  });
});
