import "server-only";
import { NotFoundError, requireAccess, UnauthenticatedError, type Action } from "@/lib/access";
import { getCurrentUser } from "@/lib/auth/current-user";
import { getDb } from "@/lib/db";
import { documentIdSchema } from "@/lib/validation/documents";

/**
 * The preamble every `/api/documents/:id/...` handler shares: signed in, a well-formed id, and
 * the access rule for `action` (#8). Throws the typed errors `handleRouteError` maps to 401, 404
 * and 403, so a route never decides these itself.
 */
export async function authorizeDocument(params: Promise<{ id: string }>, action: Action) {
  const user = await getCurrentUser();
  if (!user) throw new UnauthenticatedError();
  const id = documentIdSchema.safeParse((await params).id);
  if (!id.success) throw new NotFoundError();
  const db = await getDb();
  const access = await requireAccess(db, user.id, id.data, action);
  return { db, user, access };
}
