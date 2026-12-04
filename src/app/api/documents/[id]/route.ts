import { and, eq, sql } from "drizzle-orm";
import { NextResponse } from "next/server";
import { ConflictError, NotFoundError, requireAccess, UnauthenticatedError } from "@/lib/access";
import { jsonError } from "@/lib/api/errors";
import { handleRouteError } from "@/lib/api/route-error";
import { getCurrentUser } from "@/lib/auth/current-user";
import { getDb } from "@/lib/db";
import { documents } from "@/lib/db/schema";
import { documentIdSchema, updateDocumentSchema } from "@/lib/validation/documents";

type Context = { params: Promise<{ id: string }> };

/** Checks sign-in and the id, then the access rule; the one preamble every handler shares. */
async function authorize(context: Context, action: "read" | "edit" | "delete") {
  const user = await getCurrentUser();
  if (!user) throw new UnauthenticatedError();
  const id = documentIdSchema.safeParse((await context.params).id);
  if (!id.success) throw new NotFoundError();
  const db = await getDb();
  const access = await requireAccess(db, user.id, id.data, action);
  return { db, access };
}

export async function GET(_request: Request, context: Context): Promise<NextResponse> {
  try {
    const result = await authorize(context, "read");
    const { access } = result;
    return NextResponse.json({ document: access.document, role: access.role });
  } catch (error) {
    return handleRouteError(error);
  }
}

/** Rename and/or save content. `version` must match the stored one, or the save is a 409 (#12). */
export async function PATCH(request: Request, context: Context): Promise<NextResponse> {
  try {
    const result = await authorize(context, "edit");
    const { db, access } = result;

    const body: unknown = await request.json().catch(() => null);
    const parsed = updateDocumentSchema.safeParse(body);
    if (!parsed.success) return jsonError(400, "invalid_input", parsed.error.issues[0]?.message ?? "Invalid input.");
    const { title, content, version } = parsed.data;

    // One conditional UPDATE, so two saves of the same version can't both win.
    const [updated] = await db
      .update(documents)
      .set({
        ...(title !== undefined && { title }),
        ...(content !== undefined && { content }),
        version: sql`${documents.version} + 1`,
        updatedAt: new Date(),
      })
      .where(and(eq(documents.id, access.document.id), eq(documents.version, version)))
      .returning({ version: documents.version, updatedAt: documents.updatedAt, title: documents.title });
    if (!updated) {
      const [current] = await db
        .select({ version: documents.version })
        .from(documents)
        .where(eq(documents.id, access.document.id));
      // The row is gone only if the owner deleted it between the access check and now.
      if (!current) throw new NotFoundError();
      throw new ConflictError("This document changed since you opened it. Reload to get the latest.", current.version);
    }
    return NextResponse.json(updated);
  } catch (error) {
    return handleRouteError(error);
  }
}

/** Owner only; the shares go with it (ON DELETE CASCADE). */
export async function DELETE(_request: Request, context: Context): Promise<NextResponse> {
  try {
    const result = await authorize(context, "delete");
    const { db, access } = result;
    await db.delete(documents).where(eq(documents.id, access.document.id));
    return new NextResponse(null, { status: 204 });
  } catch (error) {
    return handleRouteError(error);
  }
}
