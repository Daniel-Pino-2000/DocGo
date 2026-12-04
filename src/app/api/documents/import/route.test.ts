import { readFileSync } from "node:fs";
import path from "node:path";
import { eq } from "drizzle-orm";
import { beforeEach, describe, expect, it, vi } from "vitest";
import { createTestDb } from "../../../../../test/db";
import type { Db } from "@/lib/db";
import { documents, users, type User } from "@/lib/db/schema";

let db: Db;
let currentUser: User | null;
vi.mock("@/lib/db", () => ({ getDb: async () => db }));
vi.mock("@/lib/auth/current-user", () => ({ getCurrentUser: async () => currentUser }));

const { POST } = await import("./route");

const fixture = (name: string) => readFileSync(path.join(process.cwd(), "test", "fixtures", name));

function upload(name: string, data: BlobPart, type = ""): Promise<Response> {
  const form = new FormData();
  form.set("file", new File([data], name, { type }));
  return POST(new Request("http://localhost/api/documents/import", { method: "POST", body: form }));
}

async function errorOf(response: Response): Promise<{ code: string; message: string }> {
  return ((await response.json()) as { error: { code: string; message: string } }).error;
}

beforeEach(async () => {
  db = await createTestDb();
  const [alice] = await db.insert(users).values({ email: "alice@example.com", name: "Alice" }).returning();
  currentUser = alice ?? null;
});

describe("POST /api/documents/import", () => {
  it.each([
    ["sample.txt", "text/plain", "sample"],
    ["sample.md", "text/markdown", "sample"],
    [
      "sample.docx",
      "application/vnd.openxmlformats-officedocument.wordprocessingml.document",
      "sample",
    ],
  ])("imports %s as a new document owned by the user", async (name, type, title) => {
    const response = await upload(name, fixture(name), type);
    expect(response.status).toBe(201);
    const { id } = (await response.json()) as { id: string };

    const [created] = await db.select().from(documents).where(eq(documents.id, id));
    expect(created).toMatchObject({ ownerId: currentUser?.id, title, version: 1 });
    expect(created?.content.type).toBe("doc");
    expect(created?.content.content?.length).toBeGreaterThan(0);
  });

  it("gives 413 for a file over 1 MB", async () => {
    const response = await upload("big.txt", "a".repeat(1.5 * 1024 * 1024), "text/plain");
    expect(response.status).toBe(413);
    expect((await errorOf(response)).code).toBe("too_large");
    expect(await db.select().from(documents)).toHaveLength(0);
  });

  it("gives 415 listing the supported types for a .pdf", async () => {
    const response = await upload("report.pdf", "%PDF-1.4", "application/pdf");
    expect(response.status).toBe(415);
    const error = await errorOf(response);
    expect(error.code).toBe("unsupported_type");
    expect(error.message).toContain(".txt, .md, .docx");
  });

  it("gives 400 for an empty file, a missing file and a corrupt .docx", async () => {
    expect((await upload("empty.txt", "", "text/plain")).status).toBe(400);
    const none = await POST(new Request("http://localhost/api/documents/import", { method: "POST", body: new FormData() }));
    expect(none.status).toBe(400);
    vi.spyOn(console, "warn").mockImplementation(() => {});
    const corrupt = await upload("bad.docx", "not a zip file");
    expect(corrupt.status).toBe(400);
    expect(await db.select().from(documents)).toHaveLength(0);
  });

  it("gives 401 when signed out", async () => {
    currentUser = null;
    expect((await upload("sample.txt", fixture("sample.txt"), "text/plain")).status).toBe(401);
  });
});
