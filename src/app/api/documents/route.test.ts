import { eq } from "drizzle-orm";
import { beforeEach, describe, expect, it, vi } from "vitest";
import { createTestDb } from "../../../../test/db";
import type { Db } from "@/lib/db";
import { documentShares, users, type User } from "@/lib/db/schema";

let db: Db;
let currentUser: User | null;
vi.mock("@/lib/db", () => ({ getDb: async () => db }));
vi.mock("@/lib/auth/current-user", () => ({ getCurrentUser: async () => currentUser }));

const collection = await import("./route");
const item = await import("./[id]/route");

let alice: User;
let bob: User;
let carol: User;

async function addUser(email: string, name: string): Promise<User> {
  const [row] = await db.insert(users).values({ email, name }).returning();
  if (!row) throw new Error("user not created");
  return row;
}

function json(method: string, body?: unknown): Request {
  return new Request("http://localhost/api/documents", {
    method,
    headers: { "Content-Type": "application/json" },
    body: body === undefined ? undefined : JSON.stringify(body),
  });
}

const ctx = (id: string) => ({ params: Promise.resolve({ id }) });

async function create(title?: string): Promise<string> {
  const response = await collection.POST(json("POST", title ? { title } : undefined));
  expect(response.status).toBe(201);
  return ((await response.json()) as { id: string }).id;
}

async function patch(id: string, body: unknown): Promise<Response> {
  return item.PATCH(json("PATCH", body), ctx(id));
}

async function errorOf(response: Response): Promise<{ code: string; message: string }> {
  return ((await response.json()) as { error: { code: string; message: string } }).error;
}

const doc = (text: string) => ({
  type: "doc",
  content: [{ type: "paragraph", content: [{ type: "text", text }] }],
});

beforeEach(async () => {
  db = await createTestDb();
  alice = await addUser("alice@example.com", "Alice");
  bob = await addUser("bob@example.com", "Bob");
  carol = await addUser("carol@example.com", "Carol");
  currentUser = alice;
});

describe("documents API", () => {
  it("creates, lists, renames and rejects a stale version", async () => {
    const id = await create();
    const listed = (await (await collection.GET()).json()) as { owned: { id: string; title: string }[] };
    expect(listed.owned).toMatchObject([{ id, title: "Untitled document" }]);

    const renamed = await patch(id, { title: "  Plan  ", version: 1 });
    expect(renamed.status).toBe(200);
    expect(await renamed.json()).toMatchObject({ title: "Plan", version: 2 });

    const stale = await patch(id, { title: "Other", version: 1 });
    expect(stale.status).toBe(409);
    expect(await stale.json()).toMatchObject({ error: { code: "conflict", currentVersion: 2 } });

    const reopened = (await (await item.GET(json("GET"), ctx(id))).json()) as {
      document: { title: string; version: number };
      role: string;
    };
    expect(reopened).toMatchObject({ role: "owner", document: { title: "Plan", version: 2 } });
  });

  it("lets a shared user update the content but not delete", async () => {
    const id = await create();
    await db.insert(documentShares).values({ documentId: id, userId: bob.id });
    currentUser = bob;

    const saved = await patch(id, { content: doc("hello"), version: 1 });
    expect(saved.status).toBe(200);
    const read = (await (await item.GET(json("GET"), ctx(id))).json()) as {
      document: { content: unknown };
      role: string;
    };
    expect(read.role).toBe("shared");
    expect(read.document.content).toEqual(doc("hello"));

    const deleted = await item.DELETE(json("DELETE"), ctx(id));
    expect(deleted.status).toBe(403);
    expect((await errorOf(deleted)).code).toBe("forbidden");
  });

  it("answers 404 for a stranger and for a malformed id", async () => {
    const id = await create();
    currentUser = carol;
    for (const response of [
      await item.GET(json("GET"), ctx(id)),
      await patch(id, { title: "x", version: 1 }),
      await item.DELETE(json("DELETE"), ctx(id)),
      await item.GET(json("GET"), ctx("not-a-uuid")),
    ]) {
      expect(response.status).toBe(404);
      expect((await errorOf(response)).code).toBe("not_found");
    }
  });

  it("lets the owner delete, and the document is gone", async () => {
    const id = await create("Temp");
    expect((await item.DELETE(json("DELETE"), ctx(id))).status).toBe(204);
    expect((await item.GET(json("GET"), ctx(id))).status).toBe(404);
  });

  it("rejects invalid input with 400", async () => {
    const id = await create();
    const emptyTitle = await patch(id, { title: "   ", version: 1 });
    expect(emptyTitle.status).toBe(400);
    expect((await errorOf(emptyTitle)).code).toBe("invalid_input");

    expect((await patch(id, { title: "x".repeat(201), version: 1 })).status).toBe(400);
    expect((await patch(id, { content: { type: "paragraph" }, version: 1 })).status).toBe(400);
    expect((await patch(id, { version: 1 })).status).toBe(400);
    expect((await patch(id, { title: "ok" })).status).toBe(400);
    expect((await collection.POST(json("POST", { title: "" }))).status).toBe(400);
  });

  it("rejects content over 1 MB", async () => {
    const id = await create();
    const response = await patch(id, { content: doc("a".repeat(1024 * 1024)), version: 1 });
    expect(response.status).toBe(400);
    expect((await errorOf(response)).message).toMatch(/1 MB/);
  });

  it("answers 401 when signed out", async () => {
    currentUser = null;
    expect((await collection.GET()).status).toBe(401);
    expect((await collection.POST(json("POST"))).status).toBe(401);
    expect((await item.GET(json("GET"), ctx("00000000-0000-4000-8000-000000000000"))).status).toBe(401);
  });

  it("keeps the share row when a shared user saves (access is checked, not changed)", async () => {
    const id = await create();
    await db.insert(documentShares).values({ documentId: id, userId: bob.id });
    currentUser = bob;
    await patch(id, { title: "By Bob", version: 1 });
    expect(await db.select().from(documentShares).where(eq(documentShares.userId, bob.id))).toHaveLength(1);
  });
});
