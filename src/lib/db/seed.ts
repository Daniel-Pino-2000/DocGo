import { eq, sql } from "drizzle-orm";
import { DEMO_USERS, type DemoUserEmail } from "@/lib/auth/demo-users";
import type { Db } from "./connect";
import { documents, documentShares, users, type DocumentContent } from "./schema";

// No "server-only" here: `pnpm db:seed` runs this file outside Next (like `connect.ts`).

type Mark = "bold" | "italic" | "underline";

function text(value: string, ...marks: Mark[]): DocumentContent {
  return marks.length
    ? { type: "text", text: value, marks: marks.map((type) => ({ type })) }
    : { type: "text", text: value };
}

function heading(level: 1 | 2 | 3, value: string): DocumentContent {
  return { type: "heading", attrs: { level }, content: [text(value)] };
}

function paragraph(...content: DocumentContent[]): DocumentContent {
  return { type: "paragraph", content };
}

function list(type: "bulletList" | "orderedList", items: DocumentContent[][]): DocumentContent {
  return {
    type,
    content: items.map((item) => ({ type: "listItem", content: [paragraph(...item)] })),
  };
}

/** Uses every format the editor supports (#11), so a reviewer sees them all on first sign-in. */
const WELCOME_CONTENT: DocumentContent = {
  type: "doc",
  content: [
    heading(1, "Welcome to DocGo"),
    paragraph(
      text("DocGo is a small collaborative editor. This document shows every format it supports, and "),
      text("Bob", "bold"),
      text(" can open it too, because Alice shared it with him."),
    ),
    heading(2, "Text styles"),
    paragraph(
      text("Write in "),
      text("bold", "bold"),
      text(", "),
      text("italic", "italic"),
      text(" or "),
      text("underline", "underline"),
      text(", or "),
      text("all three at once", "bold", "italic", "underline"),
      text("."),
    ),
    heading(2, "Lists"),
    paragraph(text("Bullet lists:")),
    list("bulletList", [
      [text("Create a document from the dashboard")],
      [text("Import a "), text(".txt", "bold"), text(", "), text(".md", "bold"), text(" or "), text(".docx", "bold"), text(" file")],
      [text("Share it with another demo user by email")],
    ]),
    paragraph(text("Numbered lists:")),
    list("orderedList", [
      [text("Edit this text")],
      [text("Wait for "), text("Saved", "italic"), text(" to appear")],
      [text("Reload the page: your changes are still here")],
    ]),
    heading(3, "Headings"),
    paragraph(text("Use headings of three levels to structure longer documents.")),
  ],
};

const BOB_NOTES_CONTENT: DocumentContent = {
  type: "doc",
  content: [
    heading(1, "Bob's notes"),
    paragraph(text("A private document: only Bob can see it until he shares it.")),
  ],
};

type WelcomeDocument = {
  owner: DemoUserEmail;
  title: string;
  content: DocumentContent;
  sharedWith: DemoUserEmail[];
};

/** Carol owns nothing on purpose, so the empty states can be shown (#5). */
const WELCOME_DOCUMENTS: WelcomeDocument[] = [
  { owner: "alice@example.com", title: "Welcome to DocGo", content: WELCOME_CONTENT, sharedWith: ["bob@example.com"] },
  { owner: "bob@example.com", title: "Bob's notes", content: BOB_NOTES_CONTENT, sharedWith: [] },
];

/**
 * Creates the demo users and their welcome documents. Safe to run any number of times:
 * users are upserted by email, and a user's welcome document is created only while that user
 * owns no documents, so it never overwrites a reviewer's real edits. (A user who deletes all
 * their documents gets the welcome document back on the next run, which is harmless.)
 */
export async function seed(db: Db): Promise<void> {
  await db.transaction(async (tx) => {
    const seeded = await tx
      .insert(users)
      .values([...DEMO_USERS])
      .onConflictDoUpdate({ target: users.email, set: { name: sql`excluded.name` } })
      .returning({ id: users.id, email: users.email });
    const idByEmail = new Map(seeded.map((user) => [user.email, user.id]));
    const idOf = (email: DemoUserEmail): string => {
      const id = idByEmail.get(email);
      if (!id) throw new Error(`Demo user ${email} was not seeded`);
      return id;
    };

    for (const doc of WELCOME_DOCUMENTS) {
      const ownerId = idOf(doc.owner);
      const owned = await tx
        .select({ id: documents.id })
        .from(documents)
        .where(eq(documents.ownerId, ownerId))
        .limit(1);
      if (owned.length > 0) continue;

      const [created] = await tx
        .insert(documents)
        .values({ ownerId, title: doc.title, content: doc.content })
        .returning({ id: documents.id });
      if (!created) throw new Error(`Welcome document "${doc.title}" was not created`);
      if (doc.sharedWith.length > 0) {
        await tx
          .insert(documentShares)
          .values(doc.sharedWith.map((email) => ({ documentId: created.id, userId: idOf(email) })));
      }
    }
  });
}
