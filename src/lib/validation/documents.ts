import { z } from "zod";
import type { DocumentContent } from "@/lib/db/schema";

export const MAX_CONTENT_BYTES = 1024 * 1024;

/** A malformed id is a 404, never a database error (#9). */
export const documentIdSchema = z.uuid();

export const titleSchema = z
  .string()
  .trim()
  .min(1, "Title can't be empty.")
  .max(200, "Title can be at most 200 characters.");

function isTiptapDoc(value: unknown): value is DocumentContent {
  if (typeof value !== "object" || value === null) return false;
  const { type, content } = value as { type?: unknown; content?: unknown };
  return type === "doc" && (content === undefined || Array.isArray(content));
}

/** A Tiptap document: `{ type: "doc", content: [...] }`, at most 1 MB serialized. */
export const contentSchema = z
  .custom<DocumentContent>(isTiptapDoc, "Content must be a Tiptap document.")
  .refine((doc) => Buffer.byteLength(JSON.stringify(doc)) <= MAX_CONTENT_BYTES, {
    message: "Content is larger than 1 MB.",
  });

export const createDocumentSchema = z.object({ title: titleSchema.optional() });

export const updateDocumentSchema = z
  .object({
    title: titleSchema.optional(),
    content: contentSchema.optional(),
    // The version the client last saw; a mismatch means someone else saved in between (#12).
    version: z.number().int().positive(),
  })
  .refine((body) => body.title !== undefined || body.content !== undefined, {
    message: "Send a title or content to save.",
  });

export const EMPTY_DOCUMENT: DocumentContent = { type: "doc", content: [{ type: "paragraph" }] };
