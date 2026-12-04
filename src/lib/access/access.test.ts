import { and, eq } from "drizzle-orm";
import { beforeEach, describe, expect, it } from "vitest";
import { createTestDb } from "../../../test/db";
import type { Db } from "@/lib/db";
import { documentShares, documents, users } from "@/lib/db/schema";
import { EMPTY_DOCUMENT } from "@/lib/validation/documents";
import {
  can,
  ForbiddenError,
  getDocumentAccess,
  listDocumentsForUser,
  NotFoundError,
  requireAccess,
} from ".";

let db: Db;
let alice: string;
let bob: string;
let carol: string;
let docId: string;

async function addUser(email: string, name: string): Promise<string> {
  const [row] = await db.insert(users).values({ email, name }).returning({ id: users.id });
  if (!row) throw new Error("user not created");
  return row.id;
}

async function addDocument(ownerId: string, title: string, updatedAt = new Date()): Promise<string> {
  const [row] = await db
    .insert(documents)
    .values({ ownerId, title, content: EMPTY_DOCUMENT, updatedAt })
    .returning({ id: documents.id });
  if (!row) throw new Error("document not created");
  return row.id;
}

beforeEach(async () => {
  db = await createTestDb();
  alice = await addUser("alice@example.com", "Alice");
  bob = await addUser("bob@example.com", "Bob");
  carol = await addUser("carol@example.com", "Carol");
  docId = await addDocument(alice, "Plan");
  await db.insert(documentShares).values({ documentId: docId, userId: bob });
});

describe("getDocumentAccess and can", () => {
  it("lets the owner do everything", async () => {
    const access = await getDocumentAccess(db, alice, docId);
    expect(access?.role).toBe("owner");
    for (const action of ["read", "edit", "delete", "share"] as const) {
      expect(can(access!, action)).toBe(true);
    }
  });

  it("lets an editor read and edit but not delete or share", async () => {
    const access = await getDocumentAccess(db, bob, docId);
    expect(access?.role).toBe("editor");
    expect(can(access!, "read")).toBe(true);
    expect(can(access!, "edit")).toBe(true);
    expect(can(access!, "delete")).toBe(false);
    expect(can(access!, "share")).toBe(false);
  });

  it("gives a stranger null", async () => {
    expect(await getDocumentAccess(db, carol, docId)).toBeNull();
  });

  it("takes access away when the share is revoked", async () => {
    await db
      .delete(documentShares)
      .where(and(eq(documentShares.documentId, docId), eq(documentShares.userId, bob)));
    expect(await getDocumentAccess(db, bob, docId)).toBeNull();
  });

  it("removes the shares when the document is deleted", async () => {
    await db.delete(documents).where(eq(documents.id, docId));
    expect(await db.select().from(documentShares)).toHaveLength(0);
    expect(await getDocumentAccess(db, bob, docId)).toBeNull();
  });
});

describe("requireAccess", () => {
  it("throws NotFoundError for a stranger and for a missing document", async () => {
    await expect(requireAccess(db, carol, docId, "read")).rejects.toBeInstanceOf(NotFoundError);
    await expect(
      requireAccess(db, alice, "00000000-0000-4000-8000-000000000000", "read"),
    ).rejects.toBeInstanceOf(NotFoundError);
  });

  it("throws ForbiddenError when a shared user deletes or shares", async () => {
    await expect(requireAccess(db, bob, docId, "delete")).rejects.toBeInstanceOf(ForbiddenError);
    await expect(requireAccess(db, bob, docId, "share")).rejects.toBeInstanceOf(ForbiddenError);
  });

  it("returns the access when allowed", async () => {
    const access = await requireAccess(db, bob, docId, "edit");
    expect(access.document.id).toBe(docId);
  });
});

describe("listDocumentsForUser", () => {
  it("separates owned from shared, with the owner's name, newest first", async () => {
    await addDocument(alice, "Older", new Date("2020-01-01"));
    await addDocument(alice, "Newest", new Date("2030-01-01"));
    await addDocument(bob, "Bob's own");

    const aliceLists = await listDocumentsForUser(db, alice);
    expect(aliceLists.owned.map((d) => d.title)).toEqual(["Newest", "Plan", "Older"]);
    expect(aliceLists.shared).toEqual([]);

    const bobLists = await listDocumentsForUser(db, bob);
    expect(bobLists.owned.map((d) => d.title)).toEqual(["Bob's own"]);
    expect(bobLists.shared).toMatchObject([{ id: docId, title: "Plan", ownerName: "Alice" }]);
  });
});

describe("viewer role (#26)", () => {
  it("lets a viewer read but not edit, delete or share", async () => {
    await db
      .update(documentShares)
      .set({ role: "viewer" })
      .where(and(eq(documentShares.documentId, docId), eq(documentShares.userId, bob)));
    const access = await getDocumentAccess(db, bob, docId);
    expect(access?.role).toBe("viewer");
    expect(can(access!, "read")).toBe(true);
    expect(can(access!, "edit")).toBe(false);
    expect(can(access!, "delete")).toBe(false);
    expect(can(access!, "share")).toBe(false);
    await expect(requireAccess(db, bob, docId, "edit")).rejects.toBeInstanceOf(ForbiddenError);
  });
});
