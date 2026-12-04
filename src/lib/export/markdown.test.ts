import { readFileSync } from "node:fs";
import path from "node:path";
import { generateHTML } from "@tiptap/html/server";
import { describe, expect, it } from "vitest";
import { editorExtensions } from "@/lib/editor/extensions";
import { convertToContent } from "@/lib/import/convert";
import { htmlToMarkdown, markdownFileName } from "./markdown";

const fixture = (name: string) => readFileSync(path.join(process.cwd(), "test", "fixtures", name));

/** Import a file, then export it the way the editor does (editor HTML → Markdown). */
async function roundTrip(name: string, format: "md" | "docx" | "txt"): Promise<string> {
  const content = await convertToContent(format, fixture(name));
  return htmlToMarkdown(generateHTML(content, editorExtensions));
}

describe("htmlToMarkdown", () => {
  it("keeps the headings, emphasis and lists of an imported sample.md", async () => {
    const markdown = await roundTrip("sample.md", "md");
    expect(markdown).toContain("# Project plan");
    expect(markdown).toContain("**bold**");
    expect(markdown).toContain("*italic*");
    expect(markdown).toMatch(/^-\s+First item$/m);
    expect(markdown).toMatch(/^-\s+Second item$/m);
    expect(markdown).toMatch(/^1\.\s+Step one$/m);
    expect(markdown).toMatch(/^2\.\s+Step two$/m);
  });

  it("writes underline as <u> because Markdown has no form for it", async () => {
    const markdown = await roundTrip("sample.docx", "docx");
    expect(markdown).toContain("# Meeting minutes");
    expect(markdown).toContain("**bold text**");
    expect(markdown).toContain("<u>underlined text</u>");
    expect(markdown).toMatch(/^-\s+First action$/m);
  });

  it("ends with a single newline", () => {
    expect(htmlToMarkdown("<p>Hi</p>")).toBe("Hi\n");
  });
});

describe("markdownFileName", () => {
  it("makes titles safe and adds .md", () => {
    expect(markdownFileName("Q1 plan")).toBe("Q1 plan.md");
    expect(markdownFileName('a/b\c:d*e?f"g<h>i|j')).toBe("abcdefghij.md");
    expect(markdownFileName("  spaced   out  ")).toBe("spaced out.md");
    expect(markdownFileName("ends with dots...")).toBe("ends with dots.md");
  });

  it("falls back for empty titles and limits the length", () => {
    expect(markdownFileName("///")).toBe("document.md");
    expect(markdownFileName("x".repeat(300))).toHaveLength(103);
  });
});
