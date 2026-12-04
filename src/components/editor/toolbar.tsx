"use client";

import { useEditorState, type Editor } from "@tiptap/react";
import type { ReactNode } from "react";

type ButtonProps = {
  label: string;
  shortcut: string;
  active?: boolean;
  disabled?: boolean;
  onClick: () => void;
  children: ReactNode;
};

/** A toggle button: accessible name, pressed state, and the shortcut in the tooltip. */
function ToolbarButton({ label, shortcut, active, disabled, onClick, children }: ButtonProps) {
  return (
    <button
      type="button"
      aria-label={label}
      aria-pressed={active}
      title={`${label} (${shortcut})`}
      disabled={disabled}
      // Keep the editor's selection; a click on a button would otherwise blur it first.
      onMouseDown={(event) => event.preventDefault()}
      onClick={onClick}
      className="flex h-9 min-w-9 shrink-0 items-center justify-center rounded-md px-2 text-sm text-slate-800 hover:bg-slate-100 focus-visible:outline-2 focus-visible:outline-offset-1 focus-visible:outline-blue-600 disabled:opacity-40 aria-pressed:bg-blue-100 aria-pressed:text-blue-900"
    >
      {children}
    </button>
  );
}

type TextStyle = "paragraph" | "1" | "2" | "3";

function Divider() {
  return <span aria-hidden="true" className="mx-1 h-5 w-px shrink-0 bg-slate-200" />;
}

export function Toolbar({ editor }: { editor: Editor }) {
  const state = useEditorState({
    editor,
    selector: ({ editor: e }) => ({
      bold: e.isActive("bold"),
      italic: e.isActive("italic"),
      underline: e.isActive("underline"),
      bulletList: e.isActive("bulletList"),
      orderedList: e.isActive("orderedList"),
      canUndo: e.can().undo(),
      canRedo: e.can().redo(),
      textStyle: (e.isActive("heading", { level: 1 })
        ? "1"
        : e.isActive("heading", { level: 2 })
          ? "2"
          : e.isActive("heading", { level: 3 })
            ? "3"
            : "paragraph") as TextStyle,
    }),
  });
  const chain = () => editor.chain().focus();

  function setTextStyle(style: TextStyle) {
    if (style === "paragraph") chain().setParagraph().run();
    else chain().setHeading({ level: Number(style) as 1 | 2 | 3 }).run();
  }

  return (
    <div
      role="toolbar"
      aria-label="Formatting"
      // Scrolls sideways on narrow screens instead of wrapping into several rows (#18).
      className="sticky top-0 z-10 flex items-center gap-0.5 overflow-x-auto rounded-lg border border-slate-200 bg-white p-1"
    >
      <ToolbarButton label="Undo" shortcut="Ctrl/⌘+Z" disabled={!state.canUndo} onClick={() => chain().undo().run()}>
        ↶
      </ToolbarButton>
      <ToolbarButton label="Redo" shortcut="Ctrl/⌘+Shift+Z" disabled={!state.canRedo} onClick={() => chain().redo().run()}>
        ↷
      </ToolbarButton>
      <Divider />
      <select
        aria-label="Text style"
        title="Text style"
        value={state.textStyle}
        onChange={(event) => setTextStyle(event.target.value as TextStyle)}
        className="h-9 shrink-0 rounded-md border border-slate-200 bg-white px-2 text-sm focus-visible:outline-2 focus-visible:outline-offset-1 focus-visible:outline-blue-600"
      >
        <option value="paragraph">Normal</option>
        <option value="1">Heading 1</option>
        <option value="2">Heading 2</option>
        <option value="3">Heading 3</option>
      </select>
      <Divider />
      <ToolbarButton label="Bold" shortcut="Ctrl/⌘+B" active={state.bold} onClick={() => chain().toggleBold().run()}>
        <span className="font-bold">B</span>
      </ToolbarButton>
      <ToolbarButton label="Italic" shortcut="Ctrl/⌘+I" active={state.italic} onClick={() => chain().toggleItalic().run()}>
        <span className="italic">I</span>
      </ToolbarButton>
      <ToolbarButton label="Underline" shortcut="Ctrl/⌘+U" active={state.underline} onClick={() => chain().toggleUnderline().run()}>
        <span className="underline">U</span>
      </ToolbarButton>
      <Divider />
      <ToolbarButton label="Bulleted list" shortcut="Ctrl/⌘+Shift+8" active={state.bulletList} onClick={() => chain().toggleBulletList().run()}>
        •≡
      </ToolbarButton>
      <ToolbarButton label="Numbered list" shortcut="Ctrl/⌘+Shift+7" active={state.orderedList} onClick={() => chain().toggleOrderedList().run()}>
        1.≡
      </ToolbarButton>
    </div>
  );
}
