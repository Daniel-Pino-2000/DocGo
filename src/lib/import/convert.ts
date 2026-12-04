import { generateJSON } from "@tiptap/html/server";
import { marked } from "marked";
import mammoth from "mammoth";
import type { DocumentContent } from "@/lib/db/schema";
import { editorExtensions } from "@/lib/editor/extensions";
import { EMPTY_DOCUMENT } from "@/lib/validation/documents";
import type { ImportFormat } from "./formats";

function escapeHtml(text: string): string {
  return text.replaceAll("&", "&amp;").replaceAll("<", "&lt;").replaceAll(">", "&gt;");
}

/** Blank lines separate paragraphs; single line breaks stay as line breaks. */
export function textToHtml(text: string): string {
  return text
    .replaceAll("\r\n", "\n")
    .split(/\n{2,}/)
    .map((block) => block.trim())
    .filter(Boolean)
    .map((block) => `<p>${escapeHtml(block).replaceAll("\n", "<br>")}</p>`)
    .join("");
}

async function toHtml(format: ImportFormat, data: Buffer): Promise<string> {
  switch (format) {
    case "txt":
      return textToHtml(data.toString("utf8"));
    case "md":
      // Raw HTML in Markdown passes through `marked`; the editor schema below drops it.
      return marked.parse(data.toString("utf8"), { async: false });
    case "docx": {
      // Mammoth ignores underline unless it's mapped (the editor supports it).
      const result = await mammoth.convertToHtml({ buffer: data }, { styleMap: ["u => u"] });
      return result.value;
    }
  }
}

/**
 * Converts an uploaded file to Tiptap JSON. The HTML goes through the editor's own extension
 * list (#11), so imports keep exactly the formatting the editor can show, and everything else
 * (scripts, tables, images, links) is dropped rather than stored.
 */
export async function convertToContent(format: ImportFormat, data: Buffer): Promise<DocumentContent> {
  const json = generateJSON(await toHtml(format, data), editorExtensions) as DocumentContent;
  return json.content && json.content.length > 0 ? json : EMPTY_DOCUMENT;
}
