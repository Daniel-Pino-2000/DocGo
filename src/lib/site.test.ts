import { describe, expect, it } from "vitest";

import { pageTitle } from "@/lib/site";

describe("pageTitle", () => {
  it("adds the app name after a page title", () => {
    expect(pageTitle("Q1 plan")).toBe("Q1 plan · DocGo");
  });

  it("falls back to the app name for a missing or blank title", () => {
    expect(pageTitle()).toBe("DocGo");
    expect(pageTitle("   ")).toBe("DocGo");
  });
});
