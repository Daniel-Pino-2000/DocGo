import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";
import type { DocumentContent } from "@/lib/db/schema";
import { Autosaver, type AutosaveStatus, type SaveOutcome, type SavePatch } from "./autosave";

const doc = (text: string): DocumentContent => ({
  type: "doc",
  content: [{ type: "paragraph", content: [{ type: "text", text }] }],
});

type Call = { patch: SavePatch; version: number; resolve: (outcome: SaveOutcome) => void };

function setup(version = 1) {
  const calls: Call[] = [];
  const statuses: AutosaveStatus[] = [];
  const saver = new Autosaver({
    version,
    onStatus: (status) => statuses.push(status),
    save: (patch, v) => new Promise<SaveOutcome>((resolve) => calls.push({ patch, version: v, resolve })),
  });
  return { saver, calls, statuses };
}

beforeEach(() => vi.useFakeTimers());
afterEach(() => vi.useRealTimers());

describe("Autosaver", () => {
  it("saves 800 ms after the last change, not before", async () => {
    const { saver, calls } = setup();
    saver.update({ content: doc("a") });
    await vi.advanceTimersByTimeAsync(700);
    saver.update({ content: doc("ab") });
    await vi.advanceTimersByTimeAsync(700);
    expect(calls).toHaveLength(0);
    await vi.advanceTimersByTimeAsync(100);
    expect(calls).toHaveLength(1);
    expect(calls[0]?.patch.content).toEqual(doc("ab"));
    expect(calls[0]?.version).toBe(1);
  });

  it("goes saving → saved and keeps the new version for the next save", async () => {
    const { saver, calls, statuses } = setup();
    saver.update({ title: "Plan" });
    await vi.advanceTimersByTimeAsync(800);
    calls[0]?.resolve({ kind: "saved", version: 2 });
    await vi.advanceTimersByTimeAsync(0);
    expect(statuses).toEqual(["saving", "saved"]);

    saver.update({ title: "Plan B" });
    await vi.advanceTimersByTimeAsync(800);
    expect(calls[1]?.version).toBe(2);
  });

  it("keeps one request in flight and sends only the latest content afterwards", async () => {
    const { saver, calls } = setup();
    saver.update({ content: doc("1") });
    await vi.advanceTimersByTimeAsync(800);
    expect(calls).toHaveLength(1);

    saver.update({ content: doc("2") });
    saver.update({ content: doc("3") });
    await vi.advanceTimersByTimeAsync(2000);
    expect(calls).toHaveLength(1); // still waiting for the first response

    calls[0]?.resolve({ kind: "saved", version: 2 });
    await vi.advanceTimersByTimeAsync(800);
    expect(calls).toHaveLength(2);
    expect(calls[1]?.patch.content).toEqual(doc("3"));
    expect(calls[1]?.version).toBe(2);
  });

  it("merges a title and content change into one save", async () => {
    const { saver, calls } = setup();
    saver.update({ title: "T" });
    saver.update({ content: doc("x") });
    await vi.advanceTimersByTimeAsync(800);
    expect(calls[0]?.patch).toEqual({ title: "T", content: doc("x") });
  });

  it("stops after a conflict and never sends again", async () => {
    const { saver, calls, statuses } = setup();
    saver.update({ content: doc("mine") });
    await vi.advanceTimersByTimeAsync(800);
    calls[0]?.resolve({ kind: "conflict" });
    await vi.advanceTimersByTimeAsync(0);
    expect(saver.status).toBe("conflict");
    expect(saver.hasUnsaved).toBe(true);

    saver.update({ content: doc("more") });
    await saver.flush();
    await vi.advanceTimersByTimeAsync(5000);
    expect(calls).toHaveLength(1);
    expect(statuses.at(-1)).toBe("conflict");
  });

  it("keeps the changes after an error and sends them again on retry", async () => {
    const { saver, calls } = setup();
    saver.update({ content: doc("keep me") });
    await vi.advanceTimersByTimeAsync(800);
    calls[0]?.resolve({ kind: "error" });
    await vi.advanceTimersByTimeAsync(0);
    expect(saver.status).toBe("error");

    void saver.flush();
    await vi.advanceTimersByTimeAsync(0);
    expect(calls).toHaveLength(2);
    expect(calls[1]?.patch.content).toEqual(doc("keep me"));
    expect(calls[1]?.version).toBe(1);
    calls[1]?.resolve({ kind: "saved", version: 2 });
    await vi.advanceTimersByTimeAsync(0);
    expect(saver.status).toBe("saved");
    expect(saver.hasUnsaved).toBe(false);
  });

  it("treats a rejected save as an error", async () => {
    const saver = new Autosaver({
      version: 1,
      onStatus: () => {},
      save: () => Promise.reject(new Error("offline")),
    });
    saver.update({ title: "x" });
    await vi.advanceTimersByTimeAsync(800);
    expect(saver.status).toBe("error");
  });

  it("flush() saves immediately without waiting for the delay", async () => {
    const { saver, calls } = setup();
    saver.update({ title: "now" });
    void saver.flush();
    await vi.advanceTimersByTimeAsync(0);
    expect(calls).toHaveLength(1);
  });
});
