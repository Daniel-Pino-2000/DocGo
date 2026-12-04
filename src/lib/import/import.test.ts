import { readFileSync } from "node:fs";
import path from "node:path";
import { describe, expect, it } from "vitest";
import type { DocumentContent } from "@/lib/db/schema";
import { convertToContent } from "./convert";
import { detectFormat, titleFromFileName } from "./formats";

const fixture = (name: string) => readFileSync(path.join(process.cwd(), "test", "fixtures", name));

/** Every node and mark type used anywhere in the document. */
function typesIn(node: DocumentContent, found = new Set<string>()): Set<string> {
  found.add(node.type);
  node.marks?.forEach((mark) => found.add(mark.type));
  node.content?.forEach((child) => typesIn(child, found));
  return found;
}

const md = (text: string) => convertToContent("md", Buffer.from(text));

describe("detectFormat", () => {
  it("decides by extension, case-insensitively, and accepts generic MIME types", () => {
    expect(detectFormat("Notes.TXT", "text/plain")).toBe("txt");
    expect(detectFormat("a.markdown", "")).toBe("md");
    expect(detectFormat("a.md", "text/markdown; charset=utf-8")).toBe("md");
    expect(detectFormat("a.docx", "application/octet-stream")).toBe("docx");
  });

  it("rejects other extensions, no extension, and a contradicting MIME type", () => {
    expect(detectFormat("a.pdf", "application/pdf")).toBeNull();
    expect(detectFormat("README", "text/plain")).toBeNull();
    expect(detectFormat("a.docx", "text/plain")).toBeNull();
    expect(detectFormat("a.txt", "image/png")).toBeNull();
  });
});

describe("titleFromFileName", () => {
  it("drops the extension, trims, and limits the length", () => {
    expect(titleFromFileName("Q1 plan.final.md")).toBe("Q1 plan.final");
    expect(titleFromFileName("x".repeat(300) + ".txt")).toHaveLength(200);
    expect(titleFromFileName(".md")).toBe("Imported document");
  });
});

describe("convertToContent", () => {
  it("turns .txt into paragraphs, keeping line breaks and escaping markup", async () => {
    const doc = await convertToContent("txt", fixture("sample.txt"));
    expect(doc.content).toHaveLength(3);
    expect(doc.content?.every((node) => node.type === "paragraph")).toBe(true);
    const second = doc.content?.[1];
    expect(second?.content?.map((n) => n.type)).toEqual(["text", "hardBreak", "text"]);
    expect(JSON.stringify(doc.content?.[2])).toContain("<b>tags</b> & an ampersand");
  });

  it("keeps the structure of .md: heading, bold, italic and both list kinds", async () => {
    const types = typesIn(await convertToContent("md", fixture("sample.md")));
    for (const type of ["heading", "bold", "italic", "bulletList", "orderedList", "listItem"]) {
      expect(types).toContain(type);
    }
  });

  it("keeps the structure of .docx: heading, bold, underline and a list", async () => {
    const doc = await convertToContent("docx", fixture("sample.docx"));
    const types = typesIn(doc);
    for (const type of ["heading", "bold", "underline", "bulletList", "listItem"]) {
      expect(types).toContain(type);
    }
    expect(doc.content?.[0]).toMatchObject({ type: "heading", attrs: { level: 1 } });
  });

  it("drops a <script> in Markdown, with its code", async () => {
    const doc = await md("Hello\n\n<script>alert('x')</script>\n\n<img src=x onerror=alert(1)>");
    const json = JSON.stringify(doc);
    expect(json).not.toContain("script");
    expect(json).not.toContain("alert");
    expect(json).not.toContain("onerror");
    expect(json).toContain("Hello");
  });

  it("drops what the editor doesn't support but keeps the text", async () => {
    const doc = await md("[a link](https://example.com) and `code` and ~~gone~~\n\n> quote\n\n---");
    const types = typesIn(doc);
    for (const type of ["link", "code", "strike", "blockquote", "horizontalRule"]) {
      expect(types).not.toContain(type);
    }
    expect(JSON.stringify(doc)).toContain("a link");
  });

  it("returns an empty document for a blank file", async () => {
    const doc = await convertToContent("txt", Buffer.from("  \n\n  "));
    expect(doc).toEqual({ type: "doc", content: [{ type: "paragraph" }] });
  });
});
