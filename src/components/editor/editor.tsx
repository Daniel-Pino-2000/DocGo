"use client";

import { EditorContent, useEditor } from "@tiptap/react";
import Link from "next/link";
import { useEffect, useRef, useState } from "react";
import type { Role } from "@/lib/access";
import type { DocumentContent } from "@/lib/db/schema";
import { editorExtensions } from "@/lib/editor/extensions";
import { htmlToMarkdown, markdownFileName } from "@/lib/export/markdown";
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

/** JSON with object keys sorted, so the same content compares equal whatever order the keys came in. */
function canonical(value: unknown): unknown {
  if (Array.isArray(value)) return value.map(canonical);
  if (typeof value !== "object" || value === null) return value;
  return Object.fromEntries(
    Object.entries(value)
      .sort(([a], [b]) => (a < b ? -1 : a > b ? 1 : 0))
      .map(([key, child]) => [key, canonical(child)]),
  );
}

/**
 * The content as a comparable string. Ignores key order (Postgres jsonb reorders keys) and a
 * trailing empty paragraph (Tiptap adds one when it loads a document), so loading a document
 * isn't mistaken for an edit and saved (#40).
 */
function fingerprint(doc: DocumentContent): string {
  const content = [...(doc.content ?? [])];
  while (content.length > 1 && content.at(-1)?.type === "paragraph" && !content.at(-1)?.content) {
    content.pop();
  }
  return JSON.stringify(canonical({ ...doc, content }));
}

export function Editor({ documentId, initialTitle, initialContent, initialVersion, role, ownerName }: Props) {
  const { status, update, flush } = useAutosave(documentId, initialVersion);
  const [title, setTitle] = useState(initialTitle);
  const conflict = status === "conflict";
  // Viewers (#26) get the document read-only: no toolbar, no title editing, nothing to save.
  const viewOnly = role === "viewer";
  const lastContent = useRef(fingerprint(initialContent));

  const editor = useEditor({
    extensions: editorExtensions,
    content: initialContent,
    // Server-rendered HTML would differ from the client's first render otherwise.
    immediatelyRender: false,
    editable: !viewOnly,
    editorProps: {
      attributes: { class: "doc-editor", "aria-label": "Document content", role: "textbox" },
    },
    onUpdate: ({ editor: e }) => {
      const content = e.getJSON() as DocumentContent;
      const next = fingerprint(content);
      // Load-time normalisation isn't an edit: saving it would bump the version on every open (#40).
      if (next === lastContent.current) return;
      lastContent.current = next;
      update({ content });
    },
  });

  // After a conflict the user's text stays on screen but can't be edited into a lost save.
  useEffect(() => {
    editor?.setEditable(!conflict && !viewOnly);
  }, [editor, conflict, viewOnly]);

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

  /** Downloads the document as Markdown, converted in the browser from what the editor shows (#27). */
  function downloadMarkdown() {
    if (!editor) return;
    const blob = new Blob([htmlToMarkdown(editor.getHTML())], { type: "text/markdown;charset=utf-8" });
    const link = document.createElement("a");
    link.href = URL.createObjectURL(blob);
    link.download = markdownFileName(title);
    link.click();
    URL.revokeObjectURL(link.href);
  }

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
          {viewOnly && (
            <span className="rounded-full bg-amber-100 px-2.5 py-0.5 text-xs font-medium text-amber-900">View only</span>
          )}
        </div>
        <div className="flex flex-wrap items-center gap-3">
          {/* Only the owner can share; the API enforces it too (#15). */}
          <button
            type="button"
            onClick={downloadMarkdown}
            disabled={!editor}
            className="rounded-md border border-slate-300 px-3 py-1.5 text-sm hover:bg-slate-50 focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-blue-600 disabled:opacity-60"
          >
            Download .md
          </button>
          {role === "owner" && <ShareDialog documentId={documentId} />}
          {!viewOnly && <SaveStatus status={status} onRetry={() => void flush()} />}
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
        readOnly={conflict || viewOnly}
        maxLength={200}
        onChange={(event) => changeTitle(event.target.value)}
        onBlur={finishTitle}
        className="mb-4 w-full rounded-md border border-transparent px-2 py-1 text-3xl font-semibold tracking-tight hover:border-slate-200 focus:border-slate-300 focus:outline-none"
      />

      {editor && !viewOnly && <Toolbar editor={editor} />}
      <EditorContent editor={editor} className="mt-3 rounded-lg border border-slate-200 bg-white px-6 py-5 sm:px-10" />
    </div>
  );
}
