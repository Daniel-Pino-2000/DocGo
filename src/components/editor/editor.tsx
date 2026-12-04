"use client";

import { EditorContent, useEditor } from "@tiptap/react";
import Link from "next/link";
import { useEffect, useState } from "react";
import type { Role } from "@/lib/access";
import type { DocumentContent } from "@/lib/db/schema";
import { editorExtensions } from "@/lib/editor/extensions";
import { ShareDialog } from "@/components/share-dialog";
import { SaveStatus } from "./save-status";
import { Toolbar } from "./toolbar";
import { useAutosave } from "./use-autosave";

type Props = {
  documentId: string;
  initialTitle: string;
  initialContent: DocumentContent;
  initialVersion: number;
  role: Role;
  ownerName: string;
};

const FALLBACK_TITLE = "Untitled document";

export function Editor({ documentId, initialTitle, initialContent, initialVersion, role, ownerName }: Props) {
  const { status, update, flush } = useAutosave(documentId, initialVersion);
  const [title, setTitle] = useState(initialTitle);
  const conflict = status === "conflict";

  const editor = useEditor({
    extensions: editorExtensions,
    content: initialContent,
    // Server-rendered HTML would differ from the client's first render otherwise.
    immediatelyRender: false,
    editorProps: {
      attributes: { class: "doc-editor", "aria-label": "Document content", role: "textbox" },
    },
    onUpdate: ({ editor: e }) => update({ content: e.getJSON() as DocumentContent }),
  });

  // After a conflict the user's text stays on screen but can't be edited into a lost save.
  useEffect(() => {
    editor?.setEditable(!conflict);
  }, [editor, conflict]);

  // Ctrl/⌘+S saves now instead of the browser's "save page" dialog.
  useEffect(() => {
    function saveNow(event: KeyboardEvent) {
      if ((event.ctrlKey || event.metaKey) && event.key.toLowerCase() === "s") {
        event.preventDefault();
        void flush();
      }
    }
    window.addEventListener("keydown", saveNow);
    return () => window.removeEventListener("keydown", saveNow);
  }, [flush]);

  function changeTitle(value: string) {
    setTitle(value);
    // The API rejects an empty title, so only a real one is saved while typing.
    if (value.trim()) update({ title: value.trim() });
  }

  function finishTitle() {
    if (title.trim()) return;
    setTitle(FALLBACK_TITLE);
    update({ title: FALLBACK_TITLE });
  }

  return (
    <div className="mx-auto max-w-3xl">
      <div className="mb-4 flex flex-wrap items-center justify-between gap-x-4 gap-y-2">
        <div className="flex items-center gap-3">
          <Link
            href="/"
            className="text-sm text-slate-600 hover:text-slate-900 focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-blue-600"
          >
            ← Documents
          </Link>
          <span className="rounded-full bg-slate-100 px-2.5 py-0.5 text-xs font-medium text-slate-700">
            {role === "owner" ? "Owner" : `Shared with you by ${ownerName}`}
          </span>
        </div>
        <div className="flex items-center gap-3">
          {/* Only the owner can share; the API enforces it too (#15). */}
          {role === "owner" && <ShareDialog documentId={documentId} />}
          <SaveStatus status={status} onRetry={() => void flush()} />
        </div>
      </div>

      {conflict && (
        <div role="alert" className="mb-4 flex flex-wrap items-center justify-between gap-3 rounded-lg border border-amber-300 bg-amber-50 px-4 py-3 text-sm text-amber-900">
          <p>This document was changed somewhere else. Reload to see the latest version.</p>
          <button
            type="button"
            onClick={() => window.location.reload()}
            className="rounded-md bg-amber-900 px-3 py-1.5 font-medium text-white hover:bg-amber-800 focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-blue-600"
          >
            Reload
          </button>
        </div>
      )}

      <input
        aria-label="Document title"
        value={title}
        readOnly={conflict}
        maxLength={200}
        onChange={(event) => changeTitle(event.target.value)}
        onBlur={finishTitle}
        className="mb-4 w-full rounded-md border border-transparent px-2 py-1 text-3xl font-semibold tracking-tight hover:border-slate-200 focus:border-slate-300 focus:outline-none"
      />

      {editor && <Toolbar editor={editor} />}
      <EditorContent editor={editor} className="mt-3 rounded-lg border border-slate-200 bg-white px-6 py-5 sm:px-10" />
    </div>
  );
}
