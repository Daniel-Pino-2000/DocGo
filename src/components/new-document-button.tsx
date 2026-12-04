"use client";

import { useRouter } from "next/navigation";
import { useState } from "react";

/** Creates an empty document with `POST /api/documents`, then opens it in the editor (#10). */
export function NewDocumentButton() {
  const router = useRouter();
  const [pending, setPending] = useState(false);
  const [error, setError] = useState<string | null>(null);

  async function create() {
    setPending(true);
    setError(null);
    const response = await fetch("/api/documents", { method: "POST" }).catch(() => null);
    if (!response?.ok) {
      setPending(false);
      setError("Couldn't create the document. Try again.");
      return;
    }
    const { id } = (await response.json()) as { id: string };
    router.push(`/documents/${id}`);
  }

  return (
    <div className="flex items-center gap-3">
      {error && (
        <p role="alert" className="text-sm text-red-700">
          {error}
        </p>
      )}
      <button
        type="button"
        onClick={create}
        disabled={pending}
        className="rounded-md bg-blue-600 px-4 py-2 text-sm font-medium text-white hover:bg-blue-700 focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-blue-600 disabled:opacity-60"
      >
        {pending ? "Creating…" : "New document"}
      </button>
    </div>
  );
}
