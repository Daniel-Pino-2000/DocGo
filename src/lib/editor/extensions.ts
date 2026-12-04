import StarterKit from "@tiptap/starter-kit";

/**
 * The one extension list: the editor uses it, and so will the server-side import (#13), which
 * means imported HTML is converted with exactly the formatting the editor can show and anything
 * else (tables, images, links...) is dropped.
 *
 * Plain module with no React or browser imports, so the server can load it.
 */
export const editorExtensions = [
  StarterKit.configure({
    heading: { levels: [1, 2, 3] },
    // Bold, italic, underline, headings, lists and undo/redo are the scope (docs/plan.md);
    // everything else StarterKit ships is switched off so it can't appear by paste or import.
    blockquote: false,
    code: false,
    codeBlock: false,
    horizontalRule: false,
    link: false,
    strike: false,
  }),
];
