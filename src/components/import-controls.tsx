"use client";

import { useRouter } from "next/navigation";
import { useEffect, useRef, useState, type ReactNode } from "react";
import { detectFormat, MAX_IMPORT_BYTES, SUPPORTED_DESCRIPTION } from "@/lib/import/formats";

type ApiError = { error?: { message?: string } };

/** The browser's own check, so a bad file gets a message without an upload. The server still validates (#13). */
function checkFile(file: File): string | null {
  if (!detectFormat(file.name, file.type)) return `Unsupported file type. Supported: ${SUPPORTED_DESCRIPTION}.`;
  if (file.size === 0) return "That file is empty.";
  if (file.size > MAX_IMPORT_BYTES) return "That file is larger than 1 MB.";
  return null;
}

function hasFiles(event: DragEvent): boolean {
  return event.dataTransfer?.types.includes("Files") ?? false;
}

/**
 * Import file button, the supported-types hint, and drop-anywhere import with an overlay (#14).
 * A successful import opens the new document; a failure shows the server's message.
 * `children` (the New document button) sit beside the Import button so the hint spans both.
 */
export function ImportControls({ children }: { children?: ReactNode }) {
  const router = useRouter();
  const input = useRef<HTMLInputElement>(null);
  const [uploading, setUploading] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [dragging, setDragging] = useState(false);
  // The drop handler lives in an effect with stable listeners, so it reads the latest import here.
  const importRef = useRef<(file: File) => Promise<void>>(async () => {});

  async function importFile(file: File) {
    const problem = checkFile(file);
    if (problem) {
      setError(problem);
      return;
    }
    setError(null);
    setUploading(true);
    const form = new FormData();
    form.set("file", file);
    const response = await fetch("/api/documents/import", { method: "POST", body: form }).catch(() => null);
    if (!response?.ok) {
      const body = (await response?.json().catch(() => null)) as ApiError | null;
      setUploading(false);
      setError(body?.error?.message ?? "Couldn't import the file. Try again.");
      return;
    }
    const { id } = (await response.json()) as { id: string };
    router.push(`/documents/${id}`);
  }
  useEffect(() => {
    importRef.current = importFile;
  });

  useEffect(() => {
    // dragenter/dragleave also fire for every child element, so count them instead of toggling.
    let depth = 0;
    function onEnter(event: DragEvent) {
      if (!hasFiles(event)) return;
      depth += 1;
      setDragging(true);
    }
    function onLeave(event: DragEvent) {
      if (!hasFiles(event)) return;
      depth = Math.max(0, depth - 1);
      if (depth === 0) setDragging(false);
    }
    function onOver(event: DragEvent) {
      // Without this the browser would open the dropped file instead of firing `drop`.
      if (hasFiles(event)) event.preventDefault();
    }
    function onDrop(event: DragEvent) {
      if (!hasFiles(event)) return;
      event.preventDefault();
      depth = 0;
      setDragging(false);
      const file = event.dataTransfer?.files[0];
      if (file) void importRef.current(file);
    }
    window.addEventListener("dragenter", onEnter);
    window.addEventListener("dragleave", onLeave);
    window.addEventListener("dragover", onOver);
    window.addEventListener("drop", onDrop);
    return () => {
      window.removeEventListener("dragenter", onEnter);
      window.removeEventListener("dragleave", onLeave);
      window.removeEventListener("dragover", onOver);
      window.removeEventListener("drop", onDrop);
    };
  }, []);

  return (
    <div className="flex flex-col items-start gap-1.5 sm:items-end">
      <input
        ref={input}
        type="file"
        accept=".txt,.md,.markdown,.docx"
        aria-label="Choose a file to import"
        tabIndex={-1}
        className="sr-only"
        onChange={(event) => {
          const file = event.target.files?.[0];
          event.target.value = "";
          if (file) void importFile(file);
        }}
      />
      <div className="flex flex-wrap items-center gap-3">
        {children}
        <button
          type="button"
          onClick={() => input.current?.click()}
          disabled={uploading}
          aria-busy={uploading}
          className="rounded-md border border-slate-300 px-4 py-2 text-sm font-medium hover:bg-slate-50 focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-blue-600 disabled:opacity-60"
        >
          {uploading ? "Importing…" : "Import file"}
        </button>
      </div>
      <p className="text-sm text-slate-600">Supported: {SUPPORTED_DESCRIPTION} · up to 1 MB</p>
      {error && (
        <p role="alert" className="text-sm text-red-700">
          {error}
        </p>
      )}

      {dragging && (
        <div
          aria-hidden="true"
          className="pointer-events-none fixed inset-0 z-50 flex items-center justify-center bg-blue-50/90"
        >
          <div className="rounded-xl border-2 border-dashed border-blue-500 px-10 py-8 text-center">
            <p className="text-lg font-semibold text-blue-900">Drop a file to import it</p>
            <p className="mt-1 text-sm text-blue-800">{SUPPORTED_DESCRIPTION} · up to 1 MB</p>
          </div>
        </div>
      )}
    </div>
  );
}
