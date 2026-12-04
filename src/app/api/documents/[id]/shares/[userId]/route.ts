import { and, eq } from "drizzle-orm";
import { NextResponse } from "next/server";
import { NotFoundError } from "@/lib/access";
import { authorizeDocument } from "@/lib/api/authorize-document";
import { jsonError } from "@/lib/api/errors";
import { handleRouteError } from "@/lib/api/route-error";
import { documentShares } from "@/lib/db/schema";
import { roleChangeSchema, userIdSchema } from "@/lib/validation/shares";

type Context = { params: Promise<{ id: string; userId: string }> };

/** Owner only: change a shared user's role between editor and viewer (#26). */
export async function PATCH(request: Request, context: Context): Promise<NextResponse> {
  try {
    const { db, access } = await authorizeDocument(context.params, "share");
    const userId = userIdSchema.safeParse((await context.params).userId);
    if (!userId.success) throw new NotFoundError("Person not found.");
    const parsed = roleChangeSchema.safeParse(await request.json().catch(() => null));
    if (!parsed.success) return jsonError(400, "invalid_input", parsed.error.issues[0]?.message ?? "Invalid input.");

    const updated = await db
      .update(documentShares)
      .set({ role: parsed.data.role })
      .where(and(eq(documentShares.documentId, access.document.id), eq(documentShares.userId, userId.data)))
      .returning({ role: documentShares.role });
    if (updated.length === 0) throw new NotFoundError("That person doesn't have access.");
    return NextResponse.json({ role: parsed.data.role });
  } catch (error) {
    return handleRouteError(error);
  }
}

/** Owner only. Removing someone who doesn't have access is fine too (204): the end state is the same. */
export async function DELETE(_request: Request, context: Context): Promise<NextResponse> {
  try {
    const { db, access } = await authorizeDocument(context.params, "share");
    const userId = userIdSchema.safeParse((await context.params).userId);
    if (!userId.success) throw new NotFoundError("Person not found.");
    await db
      .delete(documentShares)
      .where(and(eq(documentShares.documentId, access.document.id), eq(documentShares.userId, userId.data)));
    return new NextResponse(null, { status: 204 });
  } catch (error) {
    return handleRouteError(error);
  }
}
