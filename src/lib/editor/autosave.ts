import type { DocumentContent } from "@/lib/db/schema";

/** What changed since the last save. Later changes to the same field replace earlier ones. */
export type SavePatch = { title?: string; content?: DocumentContent };

export type SaveOutcome =
  | { kind: "saved"; version: number }
  | { kind: "conflict" }
  | { kind: "error" };

export type AutosaveStatus = "saved" | "saving" | "error" | "conflict";

type Options = {
  /** Sends one save. Must resolve (not throw) with the outcome. */
  save: (patch: SavePatch, version: number) => Promise<SaveOutcome>;
  /** The document's version when it was loaded. */
  version: number;
  onStatus: (status: AutosaveStatus) => void;
  delayMs?: number;
};

export const AUTOSAVE_DELAY_MS = 800;

/**
 * The debounce and queue logic behind autosave (#12), kept free of React so it can be tested
 * with fake timers.
 *
 * - Saves `delayMs` after the last change.
 * - One request in flight at a time; changes made meanwhile go out in the next save, with the
 *   version the previous save returned, so the server never sees two saves of the same version.
 * - Always sends the latest content: edits to the same field replace each other in the queue.
 * - A 409 stops everything: nothing more is sent, so a newer version is never overwritten.
 * - An error keeps the queue, so Retry (or the next edit) sends it.
 */
export class Autosaver {
  private pending: SavePatch = {};
  private timer: ReturnType<typeof setTimeout> | undefined;
  private inFlight = false;
  private version: number;
  private current: AutosaveStatus = "saved";

  constructor(private readonly options: Options) {
    this.version = options.version;
  }

  get status(): AutosaveStatus {
    return this.current;
  }

  /** True while changes haven't reached the server, including a failed or conflicting save. */
  get hasUnsaved(): boolean {
    return this.current !== "saved";
  }

  update(patch: SavePatch): void {
    if (this.current === "conflict") return;
    this.pending = { ...this.pending, ...patch };
    this.setStatus("saving");
    this.schedule();
  }

  /** Saves now instead of waiting for the delay (Ctrl/⌘+S, Retry, leaving the page). */
  async flush(): Promise<void> {
    this.clearTimer();
    if (this.current === "conflict" || this.inFlight || !this.hasPending()) return;

    this.inFlight = true;
    const patch = this.pending;
    this.pending = {};
    this.setStatus("saving");

    const outcome = await this.options.save(patch, this.version).catch((): SaveOutcome => ({ kind: "error" }));
    this.inFlight = false;

    if (outcome.kind === "saved") {
      this.version = outcome.version;
      if (this.hasPending()) {
        this.schedule();
      } else {
        this.setStatus("saved");
      }
      return;
    }
    // Put the failed changes back underneath anything typed while the request was out.
    this.pending = { ...patch, ...this.pending };
    this.clearTimer();
    this.setStatus(outcome.kind === "conflict" ? "conflict" : "error");
  }

  dispose(): void {
    this.clearTimer();
  }

  private hasPending(): boolean {
    return this.pending.title !== undefined || this.pending.content !== undefined;
  }

  private schedule(): void {
    this.clearTimer();
    // While a save is out, its completion schedules the next one.
    if (this.inFlight) return;
    this.timer = setTimeout(() => void this.flush(), this.options.delayMs ?? AUTOSAVE_DELAY_MS);
  }

  private clearTimer(): void {
    clearTimeout(this.timer);
    this.timer = undefined;
  }

  private setStatus(status: AutosaveStatus): void {
    if (status === this.current) return;
    this.current = status;
    this.options.onStatus(status);
  }
}
