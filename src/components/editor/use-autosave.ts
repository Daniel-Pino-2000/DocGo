"use client";

import { useEffect, useState } from "react";
import {
  Autosaver,
  type AutosaveStatus,
  type SaveOutcome,
  type SavePatch,
} from "@/lib/editor/autosave";

type SaveResponse = { version: number };

/** One save over HTTP. 409 is the stale-version conflict (#9); anything else is a plain error. */
async function saveDocument(id: string, patch: SavePatch, version: number): Promise<SaveOutcome> {
  try {
    const response = await fetch(`/api/documents/${id}`, {
      method: "PATCH",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ ...patch, version }),
      keepalive: true,
    });
    if (response.status === 409) return { kind: "conflict" };
    if (!response.ok) return { kind: "error" };
    const saved = (await response.json()) as SaveResponse;
    return { kind: "saved", version: saved.version };
  } catch {
    return { kind: "error" };
  }
}

/**
 * Autosave for one document (#12): the status to show, the `update` to call on every change,
 * and `flush` for "save now". Also warns before closing the tab with unsaved changes, and
 * saves when the user leaves the page or switches away.
 */
export function useAutosave(documentId: string, initialVersion: number) {
  const [status, setStatus] = useState<AutosaveStatus>("saved");
  const [saver] = useState(
    () =>
      new Autosaver({
        version: initialVersion,
        onStatus: setStatus,
        save: (patch, version) => saveDocument(documentId, patch, version),
      }),
  );

  useEffect(() => {
    function warnIfUnsaved(event: BeforeUnloadEvent) {
      if (saver.hasUnsaved) event.preventDefault();
    }
    function saveWhenHidden() {
      if (document.visibilityState === "hidden") void saver.flush();
    }
    window.addEventListener("beforeunload", warnIfUnsaved);
    document.addEventListener("visibilitychange", saveWhenHidden);
    return () => {
      window.removeEventListener("beforeunload", warnIfUnsaved);
      document.removeEventListener("visibilitychange", saveWhenHidden);
      // Leaving the editor (the back link) shouldn't lose the last 800 ms of typing.
      void saver.flush();
    };
  }, [saver]);

  return { status, update: (patch: SavePatch) => saver.update(patch), flush: () => saver.flush() };
}
