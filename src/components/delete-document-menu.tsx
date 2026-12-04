"use client";

import { useRouter } from "next/navigation";
import { useRef, useState } from "react";

type Props = { id: string; title: string };

/** Row menu for documents the user owns: Delete, behind a confirm dialog (#10). */
export function DeleteDocumentMenu({ id, title }: Props) {
  const router = useRouter();
  const menu = useRef<HTMLDetailsElement>(null);
  const dialog = useRef<HTMLDialogElement>(null);
  const [pending, setPending] = useState(false);
  const [error, setError] = useState<string | null>(null);

  function openConfirm() {
    if (menu.current) menu.current.open = false;
    setError(null);
    dialog.current?.showModal();
  }

  async function confirmDelete() {
    setPending(true);
    const response = await fetch(`/api/documents/${id}`, { method: "DELETE" }).catch(() => null);
    setPending(false);
    if (!response?.ok) {
      setError("Couldn't delete the document. Try again.");
      return;
    }
    dialog.current?.close();
    router.refresh();
  }

  return (
    <>
      <details ref={menu} className="relative">
        <summary
          aria-label={`Actions for ${title}`}
          className="flex h-9 w-9 cursor-pointer list-none items-center justify-center rounded-md text-slate-600 hover:bg-slate-100 focus-visible:outline-2 focus-visible:outline-offset-1 focus-visible:outline-blue-600 [&::-webkit-details-marker]:hidden"
        >
          ⋯
        </summary>
        <div className="absolute right-0 z-10 mt-1 w-32 rounded-md border border-slate-200 bg-white p-1 shadow-md">
          <button
            type="button"
            onClick={openConfirm}
            className="w-full rounded px-3 py-1.5 text-left text-sm text-red-700 hover:bg-red-50 focus-visible:outline-2 focus-visible:outline-blue-600"
          >
            Delete
          </button>
        </div>
      </details>

      <dialog
        ref={dialog}
        aria-labelledby={`delete-${id}`}
        className="m-auto w-[calc(100%-2rem)] max-w-sm rounded-lg p-6 backdrop:bg-slate-900/40"
      >
        <h2 id={`delete-${id}`} className="text-lg font-semibold">
          Delete this document?
        </h2>
        <p className="mt-2 text-sm text-slate-600">
          &ldquo;{title}&rdquo; and anyone&apos;s access to it will be removed. This can&apos;t be undone.
        </p>
        {error && (
          <p role="alert" className="mt-2 text-sm text-red-700">
            {error}
          </p>
        )}
        <div className="mt-5 flex justify-end gap-2">
          <button
            type="button"
            onClick={() => dialog.current?.close()}
            className="rounded-md border border-slate-300 px-3 py-1.5 text-sm hover:bg-slate-50 focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-blue-600"
          >
            Cancel
          </button>
          <button
            type="button"
            onClick={confirmDelete}
            disabled={pending}
            className="rounded-md bg-red-700 px-3 py-1.5 text-sm font-medium text-white hover:bg-red-800 focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-red-700 disabled:opacity-60"
          >
            {pending ? "Deleting…" : "Delete"}
          </button>
        </div>
      </dialog>
    </>
  );
}
