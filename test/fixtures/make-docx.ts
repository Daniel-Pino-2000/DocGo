import { writeFileSync } from "node:fs";
import path from "node:path";
import { Document, HeadingLevel, Packer, Paragraph, TextRun } from "docx";

/** Regenerates `sample.docx`: `pnpm exec tsx test/fixtures/make-docx.ts`. Committed, so tests need no script run. */
const doc = new Document({
  sections: [
    {
      children: [
        new Paragraph({ heading: HeadingLevel.HEADING_1, children: [new TextRun("Meeting minutes")] }),
        new Paragraph({
          children: [
            new TextRun("Plain text, "),
            new TextRun({ text: "bold text", bold: true }),
            new TextRun(" and "),
            new TextRun({ text: "underlined text", underline: {} }),
            new TextRun("."),
          ],
        }),
        new Paragraph({ bullet: { level: 0 }, children: [new TextRun("First action")] }),
        new Paragraph({ bullet: { level: 0 }, children: [new TextRun("Second action")] }),
      ],
    },
  ],
});

Packer.toBuffer(doc).then((buffer) => {
  writeFileSync(path.join(__dirname, "sample.docx"), buffer);
});
