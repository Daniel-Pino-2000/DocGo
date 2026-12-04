export const MAX_IMPORT_BYTES = 1024 * 1024;

export type ImportFormat = "txt" | "md" | "docx";

export const SUPPORTED_DESCRIPTION = ".txt, .md, .docx";

const EXTENSIONS: Record<string, ImportFormat> = {
  ".txt": "txt",
  ".md": "md",
  ".markdown": "md",
  ".docx": "docx",
};

const MIME_TYPES: Record<ImportFormat, string[]> = {
  txt: ["text/plain"],
  // Browsers report Markdown as text/markdown, text/x-markdown or plain text, depending on the OS.
  md: ["text/markdown", "text/x-markdown", "text/plain"],
  docx: ["application/vnd.openxmlformats-officedocument.wordprocessingml.document"],
};

/**
 * The format for a file name and MIME type, or `null` when it isn't supported. The extension
 * decides; the MIME type must not contradict it. An empty or generic type is accepted because
 * some browsers send nothing useful for `.md` and `.docx` (#13).
 */
export function detectFormat(fileName: string, mimeType: string): ImportFormat | null {
  const dot = fileName.lastIndexOf(".");
  const format = dot === -1 ? undefined : EXTENSIONS[fileName.slice(dot).toLowerCase()];
  if (!format) return null;
  const mime = mimeType.split(";")[0]?.trim().toLowerCase() ?? "";
  if (mime === "" || mime === "application/octet-stream" || MIME_TYPES[format].includes(mime)) return format;
  return null;
}

/** The file name without its extension, trimmed to the 200-character title limit. */
export function titleFromFileName(fileName: string): string {
  const dot = fileName.lastIndexOf(".");
  const base = (dot === -1 ? fileName : fileName.slice(0, dot)).trim().slice(0, 200).trim();
  return base || "Imported document";
}
