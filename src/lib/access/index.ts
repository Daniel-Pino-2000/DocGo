import "server-only";
import { and, desc, eq } from "drizzle-orm";
import type { Db } from "@/lib/db/connect";
import { documentShares, documents, users, type Document, type ShareRole } from "@/lib/db/schema";
import { ForbiddenError, NotFoundError } from "./errors";

export { ConflictError, ForbiddenError, NotFoundError, UnauthenticatedError } from "./errors";

/**
 * Who can do what with a document (#8). This is the only place that decides; every route asks it.
 *
 * | Action                      | Owner | Editor | Viewer | Anyone else |
 * | --------------------------- | ----- | ------ | ------ | ----------- |
 * | Open (read)                 | yes   | yes    | yes    | 404         |
 * | Edit content, rename        | yes   | yes    | 403    | 404         |
 * | Delete, share, unshare      | yes   | 403    | 403    | 404         |
 *
 * No access at all is a 404, not a 403, so the API never reveals that a document exists.
 */
export type Action = "read" | "edit" | "delete" | "share";
/** "editor" and "viewer" are the two roles a document can be shared with (#26). */
export type Role = "owner" | ShareRole;
export type DocumentAccess = { role: Role; document: Document };

const OWNER_ONLY: ReadonlySet<Action> = new Set(["delete", "share"]);
const EDITING: ReadonlySet<Action> = new Set(["edit"]);

/** The user's role on the document and the document itself, or `null` when they have no access. */
export async function getDocumentAccess(
  db: Db,
  userId: string,
  documentId: string,
): Promise<DocumentAccess | null> {
  const [document] = await db.select().from(documents).where(eq(documents.id, documentId)).limit(1);
  if (!document) return null;
  if (document.ownerId === userId) return { role: "owner", document };

  const [share] = await db
    .select({ role: documentShares.role })
    .from(documentShares)
    .where(and(eq(documentShares.documentId, documentId), eq(documentShares.userId, userId)))
    .limit(1);
  return share ? { role: share.role, document } : null;
}

export function can(access: DocumentAccess, action: Action): boolean {
  if (access.role === "owner") return true;
  if (OWNER_ONLY.has(action)) return false;
  return access.role === "editor" || !EDITING.has(action);
}

/** `getDocumentAccess` plus the check: throws `NotFoundError` or `ForbiddenError` for the route error handler. */
export async function requireAccess(
  db: Db,
  userId: string,
  documentId: string,
  action: Action,
): Promise<DocumentAccess> {
  const access = await getDocumentAccess(db, userId, documentId);
  if (!access) throw new NotFoundError();
  if (!can(access, action)) throw new ForbiddenError();
  return access;
}

/** What the dashboard needs per document; the content stays in the database. */
export type DocumentSummary = {
  id: string;
  title: string;
  updatedAt: Date;
  ownerName: string;
};

export type DocumentLists = { owned: DocumentSummary[]; shared: DocumentSummary[] };

/** The user's own documents and the ones shared with them, newest edit first. */
export async function listDocumentsForUser(db: Db, userId: string): Promise<DocumentLists> {
  const columns = {
    id: documents.id,
    title: documents.title,
    updatedAt: documents.updatedAt,
    ownerName: users.name,
  };
  const owned = await db
    .select(columns)
    .from(documents)
    .innerJoin(users, eq(users.id, documents.ownerId))
    .where(eq(documents.ownerId, userId))
    .orderBy(desc(documents.updatedAt));
  const shared = await db
    .select(columns)
    .from(documentShares)
    .innerJoin(documents, eq(documents.id, documentShares.documentId))
    .innerJoin(users, eq(users.id, documents.ownerId))
    .where(eq(documentShares.userId, userId))
    .orderBy(desc(documents.updatedAt));
  return { owned, shared };
}
