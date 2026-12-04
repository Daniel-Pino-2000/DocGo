import { and, eq } from "drizzle-orm";
import { NextResponse } from "next/server";
import { NotFoundError } from "@/lib/access";
import { authorizeDocument } from "@/lib/api/authorize-document";
import { handleRouteError } from "@/lib/api/route-error";
import { documentShares } from "@/lib/db/schema";
import { userIdSchema } from "@/lib/validation/shares";

type Context = { params: Promise<{ id: string; userId: string }> };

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
