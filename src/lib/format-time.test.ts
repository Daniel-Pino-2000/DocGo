import { describe, expect, it } from "vitest";
import { formatRelative } from "./format-time";

const now = new Date("2026-12-04T12:00:00Z");
const ago = (seconds: number) => new Date(now.getTime() - seconds * 1000);

describe("formatRelative", () => {
  it("says just now for the first moments, and never a negative time", () => {
    expect(formatRelative(ago(10), now)).toBe("just now");
    expect(formatRelative(new Date(now.getTime() + 5000), now)).toBe("just now");
  });

  it("uses minutes, hours and days", () => {
    expect(formatRelative(ago(5 * 60), now)).toBe("5 minutes ago");
    expect(formatRelative(ago(2 * 3600), now)).toBe("2 hours ago");
    expect(formatRelative(ago(86_400), now)).toBe("yesterday");
    expect(formatRelative(ago(3 * 86_400), now)).toBe("3 days ago");
  });

  it("falls back to a date after a week", () => {
    expect(formatRelative(ago(30 * 86_400), now)).toBe("Nov 4, 2026");
  });
});
