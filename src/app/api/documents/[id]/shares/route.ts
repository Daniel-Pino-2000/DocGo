import { and, asc, eq } from "drizzle-orm";
import { NextResponse } from "next/server";
import { authorizeDocument } from "@/lib/api/authorize-document";
import { jsonError } from "@/lib/api/errors";
import { handleRouteError } from "@/lib/api/route-error";
import { documentShares, users } from "@/lib/db/schema";
import { shareSchema } from "@/lib/validation/shares";

type Context = { params: Promise<{ id: string }> };

const personColumns = { id: users.id, name: users.name, email: users.email };
const sharedColumns = { ...personColumns, role: documentShares.role };

/** Who has access: the owner and everyone it's shared with. Anyone with access can see this (#15). */
export async function GET(_request: Request, context: Context): Promise<NextResponse> {
  try {
    const { db, access } = await authorizeDocument(context.params, "read");
    const [owner] = await db.select(personColumns).from(users).where(eq(users.id, access.document.ownerId));
    const shared = await db
      .select(sharedColumns)
      .from(documentShares)
      .innerJoin(users, eq(users.id, documentShares.userId))
      .where(eq(documentShares.documentId, access.document.id))
      .orderBy(asc(documentShares.createdAt));
    return NextResponse.json({ owner, shared });
  } catch (error) {
    return handleRouteError(error);
  }
}

/**
 * Owner only. Sharing again with the same person is fine (200): it changes nothing, except that
 * an explicitly sent role replaces the old one (#26).
 */
export async function POST(request: Request, context: Context): Promise<NextResponse> {
  try {
    const { db, user, access } = await authorizeDocument(context.params, "share");

    const body: unknown = await request.json().catch(() => null);
    const parsed = shareSchema.safeParse(body);
    if (!parsed.success) return jsonError(400, "invalid_input", parsed.error.issues[0]?.message ?? "Invalid input.");

    const [target] = await db
      .select(personColumns)
      .from(users)
      .where(eq(users.email, parsed.data.email))
      .limit(1);
    if (!target) return jsonError(404, "not_found", "No DocGo user has that email.");
    if (target.id === user.id) return jsonError(400, "invalid_input", "You already own this document.");

    const inserted = await db
      .insert(documentShares)
      .values({ documentId: access.document.id, userId: target.id, role: parsed.data.role ?? "editor" })
      .onConflictDoNothing()
      .returning({ userId: documentShares.userId });
    if (inserted.length === 0 && parsed.data.role) {
      await db
        .update(documentShares)
        .set({ role: parsed.data.role })
        .where(and(eq(documentShares.documentId, access.document.id), eq(documentShares.userId, target.id)));
    }
    return NextResponse.json({ user: target }, { status: inserted.length > 0 ? 201 : 200 });
  } catch (error) {
    return handleRouteError(error);
  }
}
