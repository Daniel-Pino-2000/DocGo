import { eq } from "drizzle-orm";
import { describe, expect, it } from "vitest";
import { createTestDb } from "../../../test/db";
import { DEMO_USERS } from "@/lib/auth/demo-users";
import { documents, documentShares, users, type DocumentContent } from "./schema";
import { seed } from "./seed";

/** Every node and mark type used anywhere in a Tiptap JSON tree. */
function typesIn(node: DocumentContent): Set<string> {
  const found = new Set<string>([node.type]);
  for (const mark of node.marks ?? []) found.add(mark.type);
  for (const child of node.content ?? []) for (const type of typesIn(child)) found.add(type);
  return found;
}

describe("seed", () => {
  it("is idempotent: twice gives 3 users, 2 documents and 1 share", async () => {
    const db = await createTestDb();
    await seed(db);
    await seed(db);

    const seededUsers = await db.select().from(users);
    expect(seededUsers.map((u) => ({ email: u.email, name: u.name })).sort((a, b) => a.email.localeCompare(b.email)))
      .toEqual([...DEMO_USERS]);
    expect(await db.select().from(documents)).toHaveLength(2);
    expect(await db.select().from(documentShares)).toHaveLength(1);
  });

  it("gives Alice the welcome document shared with Bob, Bob a private one and Carol nothing", async () => {
    const db = await createTestDb();
    await seed(db);

    const rows = await db
      .select({ title: documents.title, owner: users.email })
      .from(documents)
      .innerJoin(users, eq(users.id, documents.ownerId));
    expect(rows.sort((a, b) => a.owner.localeCompare(b.owner))).toEqual([
      { title: "Welcome to DocGo", owner: "alice@example.com" },
      { title: "Bob's notes", owner: "bob@example.com" },
    ]);

    const shares = await db
      .select({ title: documents.title, sharedWith: users.email })
      .from(documentShares)
      .innerJoin(documents, eq(documents.id, documentShares.documentId))
      .innerJoin(users, eq(users.id, documentShares.userId));
    expect(shares).toEqual([{ title: "Welcome to DocGo", sharedWith: "bob@example.com" }]);
  });

  it("shows every supported format in the welcome document", async () => {
    const db = await createTestDb();
    await seed(db);
    const [welcome] = await db.select().from(documents).where(eq(documents.title, "Welcome to DocGo"));
    if (!welcome) throw new Error("welcome document missing");

    const types = typesIn(welcome.content);
    for (const type of ["heading", "paragraph", "bold", "italic", "underline", "bulletList", "orderedList", "listItem"]) {
      expect(types).toContain(type);
    }
  });

  it("never overwrites a user's edits", async () => {
    const db = await createTestDb();
    await seed(db);
    const edited: DocumentContent = { type: "doc", content: [{ type: "paragraph" }] };
    await db.update(documents).set({ title: "Mine now", content: edited }).where(eq(documents.title, "Welcome to DocGo"));
    await db.delete(documents).where(eq(documents.title, "Bob's notes"));
    // Bob still owns nothing after deleting his notes, so they come back; Alice's edit stays.
    await seed(db);

    const titles = (await db.select({ title: documents.title }).from(documents)).map((d) => d.title).sort();
    expect(titles).toEqual(["Bob's notes", "Mine now"]);
    const [alices] = await db.select().from(documents).where(eq(documents.title, "Mine now"));
    expect(alices?.content).toEqual(edited);
  });
});
