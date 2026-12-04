import TurndownService from "turndown";

/** Characters file systems reject, plus control characters. */
const UNSAFE_FILE_CHARS = /[\/:*?"<>|\u0000-\u001f]/g;

/** A file name from a document title: safe on Windows, macOS and Linux, never empty (#27). */
export function markdownFileName(title: string): string {
  const base = title
    .replace(UNSAFE_FILE_CHARS, "")
    .replace(/\s+/g, " ")
    .trim()
    .slice(0, 100)
    .replace(/[. ]+$/, "");
  return `${base || "document"}.md`;
}

function createConverter(): TurndownService {
  const converter = new TurndownService({
    headingStyle: "atx",
    bulletListMarker: "-",
    emDelimiter: "*",
    codeBlockStyle: "fenced",
  });
  // Markdown has no underline, so keep it as the HTML tag most renderers accept (#27).
  converter.addRule("underline", {
    filter: "u",
    replacement: (content) => (content ? `<u>${content}</u>` : ""),
  });
  return converter;
}

/** The editor's HTML as Markdown: headings, bold, italic, lists, and underline as `<u>`. */
export function htmlToMarkdown(html: string): string {
  return createConverter().turndown(html).trim() + "\n";
}
