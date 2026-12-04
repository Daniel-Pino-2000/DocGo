import { NextResponse } from "next/server";
import { listDocumentsForUser, UnauthenticatedError } from "@/lib/access";
import { jsonError } from "@/lib/api/errors";
import { handleRouteError } from "@/lib/api/route-error";
import { getCurrentUser } from "@/lib/auth/current-user";
import { getDb } from "@/lib/db";
import { documents } from "@/lib/db/schema";
import { createDocumentSchema, EMPTY_DOCUMENT } from "@/lib/validation/documents";

/** The signed-in user's documents: `{ owned, shared }` (#9). */
export async function GET(): Promise<NextResponse> {
  try {
    const user = await getCurrentUser();
    if (!user) throw new UnauthenticatedError();
    return NextResponse.json(await listDocumentsForUser(await getDb(), user.id));
  } catch (error) {
    return handleRouteError(error);
  }
}

/** Creates an empty document owned by the signed-in user. */
export async function POST(request: Request): Promise<NextResponse> {
  try {
    const user = await getCurrentUser();
    if (!user) throw new UnauthenticatedError();

    // An empty body is fine (the default title); a body that isn't JSON is not.
    const text = await request.text();
    const body: unknown = text ? parseJson(text) : {};
    const parsed = createDocumentSchema.safeParse(body);
    if (!parsed.success) return jsonError(400, "invalid_input", parsed.error.issues[0]?.message ?? "Invalid input.");

    const db = await getDb();
    const [created] = await db
      .insert(documents)
      .values({
        ownerId: user.id,
        title: parsed.data.title ?? "Untitled document",
        content: EMPTY_DOCUMENT,
      })
      .returning({ id: documents.id });
    if (!created) throw new Error("Insert returned no row");
    return NextResponse.json({ id: created.id }, { status: 201 });
  } catch (error) {
    return handleRouteError(error);
  }
}

function parseJson(text: string): unknown {
  try {
    return JSON.parse(text);
  } catch {
    return null;
  }
}
