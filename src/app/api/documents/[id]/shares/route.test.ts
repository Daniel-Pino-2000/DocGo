import { beforeEach, describe, expect, it, vi } from "vitest";
import { createTestDb } from "../../../../../../test/db";
import type { Db } from "@/lib/db";
import { documents, users, type User } from "@/lib/db/schema";
import { EMPTY_DOCUMENT } from "@/lib/validation/documents";

let db: Db;
let currentUser: User | null;
vi.mock("@/lib/db", () => ({ getDb: async () => db }));
vi.mock("@/lib/auth/current-user", () => ({ getCurrentUser: async () => currentUser }));

const collection = await import("./route");
const member = await import("./[userId]/route");
const documentRoute = await import("../route");
const listRoute = await import("../../route");

let alice: User;
let bob: User;
let carol: User;
let docId: string;

async function addUser(email: string, name: string): Promise<User> {
  const [row] = await db.insert(users).values({ email, name }).returning();
  if (!row) throw new Error("user not created");
  return row;
}

const ctx = (id: string) => ({ params: Promise.resolve({ id }) });
const memberCtx = (id: string, userId: string) => ({ params: Promise.resolve({ id, userId }) });

function share(email: unknown, id = docId, role?: string): Promise<Response> {
  return collection.POST(
    new Request("http://localhost", {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ email, role }),
    }),
    ctx(id),
  );
}

const revoke = (userId: string, id = docId) =>
  member.DELETE(new Request("http://localhost", { method: "DELETE" }), memberCtx(id, userId));

const read = (id = docId) => documentRoute.GET(new Request("http://localhost"), ctx(id));

type People = {
  owner: { id: string; email: string };
  shared: { id: string; email: string; role: string }[];
};
const people = async (): Promise<People> =>
  (await (await collection.GET(new Request("http://localhost"), ctx(docId))).json()) as People;

async function errorCode(response: Response): Promise<string> {
  return ((await response.json()) as { error: { code: string } }).error.code;
}

beforeEach(async () => {
  db = await createTestDb();
  alice = await addUser("alice@example.com", "Alice");
  bob = await addUser("bob@example.com", "Bob");
  carol = await addUser("carol@example.com", "Carol");
  const [doc] = await db
    .insert(documents)
    .values({ ownerId: alice.id, title: "Plan", content: EMPTY_DOCUMENT })
    .returning({ id: documents.id });
  docId = doc?.id ?? "";
  currentUser = alice;
});

describe("sharing API", () => {
  it("shares with Carol, who finds it under shared and can edit; revoking gives her 404", async () => {
    expect((await share("carol@example.com")).status).toBe(201);
    expect((await people()).shared.map((p) => p.email)).toEqual(["carol@example.com"]);

    currentUser = carol;
    const lists = (await (await listRoute.GET()).json()) as { shared: { id: string; ownerName: string }[] };
    expect(lists.shared).toMatchObject([{ id: docId, ownerName: "Alice" }]);
    const saved = await documentRoute.PATCH(
      new Request("http://localhost", {
        method: "PATCH",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ title: "Carol's edit", version: 1 }),
      }),
      ctx(docId),
    );
    expect(saved.status).toBe(200);

    currentUser = alice;
    expect((await revoke(carol.id)).status).toBe(204);
    expect((await people()).shared).toEqual([]);

    currentUser = carol;
    const gone = await read();
    expect(gone.status).toBe(404);
    expect(await errorCode(gone)).toBe("not_found");
  });

  it("trims and lowercases the email, and sharing again returns 200 without a duplicate", async () => {
    expect((await share("  Carol@Example.COM ")).status).toBe(201);
    expect((await share("carol@example.com")).status).toBe(200);
    expect((await people()).shared).toHaveLength(1);
  });

  it("lets anyone with access see who has it, with the owner first", async () => {
    await share("bob@example.com");
    currentUser = bob;
    const result = await people();
    expect(result.owner.email).toBe("alice@example.com");
    expect(result.shared.map((p) => p.email)).toEqual(["bob@example.com"]);
  });

  it("gives a shared user 403 when sharing on or removing anyone", async () => {
    await share("bob@example.com");
    currentUser = bob;
    const sharing = await share("carol@example.com");
    expect(sharing.status).toBe(403);
    expect(await errorCode(sharing)).toBe("forbidden");
    expect((await revoke(bob.id)).status).toBe(403);
  });

  it("gives 400 for sharing with yourself or a bad email, and 404 for an unknown email", async () => {
    const self = await share("alice@example.com");
    expect(self.status).toBe(400);
    expect(await errorCode(self)).toBe("invalid_input");
    expect((await share("not an email")).status).toBe(400);

    const unknown = await share("nobody@example.com");
    expect(unknown.status).toBe(404);
    expect(await unknown.json()).toMatchObject({ error: { message: "No DocGo user has that email." } });
  });

  it("gives a stranger 404 on every share route, and 401 when signed out", async () => {
    currentUser = carol;
    expect((await share("bob@example.com")).status).toBe(404);
    expect((await collection.GET(new Request("http://localhost"), ctx(docId))).status).toBe(404);
    expect((await revoke(bob.id)).status).toBe(404);

    currentUser = null;
    expect((await share("bob@example.com")).status).toBe(401);
  });

  it("treats a malformed document or user id as 404, and removing a non-member as a no-op", async () => {
    expect((await share("bob@example.com", "nope")).status).toBe(404);
    expect((await revoke("nope")).status).toBe(404);
    expect((await revoke(bob.id)).status).toBe(204);
  });
});

describe("viewer role (#26)", () => {
  const patchDoc = (version = 1) =>
    documentRoute.PATCH(
      new Request("http://localhost", {
        method: "PATCH",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ title: "Changed", version }),
      }),
      ctx(docId),
    );

  const changeRole = (userId: string, role: string) =>
    member.PATCH(
      new Request("http://localhost", {
        method: "PATCH",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ role }),
      }),
      memberCtx(docId, userId),
    );

  it("lists the role, and a viewer can read but gets 403 on PATCH", async () => {
    expect((await share("bob@example.com", docId, "viewer")).status).toBe(201);
    expect((await people()).shared).toMatchObject([{ email: "bob@example.com", role: "viewer" }]);

    currentUser = bob;
    expect((await read()).status).toBe(200);
    const edit = await patchDoc();
    expect(edit.status).toBe(403);
    expect(await errorCode(edit)).toBe("forbidden");
  });

  it("makes the new role take effect when the owner changes it", async () => {
    await share("bob@example.com", docId, "viewer");
    currentUser = alice;
    expect((await changeRole(bob.id, "editor")).status).toBe(200);
    currentUser = bob;
    expect((await patchDoc()).status).toBe(200);

    currentUser = alice;
    expect((await changeRole(bob.id, "viewer")).status).toBe(200);
    currentUser = bob;
    expect((await patchDoc(2)).status).toBe(403);
  });

  it("changes the role when sharing again with an explicit one, and defaults to editor", async () => {
    await share("bob@example.com");
    expect((await people()).shared[0]?.role).toBe("editor");
    expect((await share("bob@example.com", docId, "viewer")).status).toBe(200);
    expect((await people()).shared[0]?.role).toBe("viewer");
  });

  it("lets only the owner change roles, and rejects bad roles and non-members", async () => {
    await share("bob@example.com");
    currentUser = bob;
    expect((await changeRole(bob.id, "viewer")).status).toBe(403);
    currentUser = alice;
    const bad = await changeRole(bob.id, "admin");
    expect(bad.status).toBe(400);
    expect((await share("carol@example.com", docId, "admin")).status).toBe(400);
    expect((await changeRole(carol.id, "viewer")).status).toBe(404);
  });
});
