import { eq } from "drizzle-orm";
import { describe, expect, it } from "vitest";
import { createTestDb } from "../../../test/db";
import { documents, documentShares, users, type DocumentContent } from "./schema";

const content: DocumentContent = {
  type: "doc",
  content: [
    { type: "heading", attrs: { level: 1 }, content: [{ type: "text", text: "Plan" }] },
    {
      type: "paragraph",
      content: [{ type: "text", text: "Ship the core", marks: [{ type: "bold" }] }],
    },
  ],
};

describe("database schema", () => {
  it("stores a document and reads its Tiptap JSON back intact", async () => {
    const db = await createTestDb();
    const [owner] = await db
      .insert(users)
      .values({ email: "alice@example.com", name: "Alice" })
      .returning();
    if (!owner) throw new Error("user not inserted");

    const [created] = await db
      .insert(documents)
      .values({ ownerId: owner.id, title: "Plan", content })
      .returning();
    if (!created) throw new Error("document not inserted");

    const [stored] = await db.select().from(documents).where(eq(documents.id, created.id));
    expect(stored).toMatchObject({ ownerId: owner.id, title: "Plan", version: 1, content });
  });

  it("refuses an email that isn't lowercase", async () => {
    const db = await createTestDb();
    await expect(
      db.insert(users).values({ email: "Bob@Example.com", name: "Bob" }),
    ).rejects.toThrow();
  });

  it("deletes a user's documents and shares with the user", async () => {
    const db = await createTestDb();
    const [alice, bob] = await db
      .insert(users)
      .values([
        { email: "alice@example.com", name: "Alice" },
        { email: "bob@example.com", name: "Bob" },
      ])
      .returning();
    if (!alice || !bob) throw new Error("users not inserted");
    const [doc] = await db
      .insert(documents)
      .values({ ownerId: alice.id, title: "Shared", content })
      .returning();
    if (!doc) throw new Error("document not inserted");
    await db.insert(documentShares).values({ documentId: doc.id, userId: bob.id });

    await db.delete(users).where(eq(users.id, alice.id));

    expect(await db.select().from(documents)).toHaveLength(0);
    expect(await db.select().from(documentShares)).toHaveLength(0);
  });
});
