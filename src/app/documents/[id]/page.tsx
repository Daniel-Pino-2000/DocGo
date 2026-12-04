import { eq } from "drizzle-orm";
import { notFound } from "next/navigation";
import { getDocumentAccess } from "@/lib/access";
import { requireUser } from "@/lib/auth/current-user";
import { getDb } from "@/lib/db";
import { users } from "@/lib/db/schema";
import { documentIdSchema } from "@/lib/validation/documents";
import { Editor } from "@/components/editor/editor";

export default async function DocumentPage({ params }: PageProps<"/documents/[id]">) {
  const user = await requireUser();
  const id = documentIdSchema.safeParse((await params).id);
  if (!id.success) notFound();

  const db = await getDb();
  // The same access rule as the API: no access looks exactly like a missing document (#8).
  const access = await getDocumentAccess(db, user.id, id.data);
  if (!access) notFound();

  const { document } = access;
  const [owner] = await db.select({ name: users.name }).from(users).where(eq(users.id, document.ownerId));

  return (
    <Editor
      // A new key remounts the editor when the user opens a different document.
      key={document.id}
      documentId={document.id}
      initialTitle={document.title}
      initialContent={document.content}
      initialVersion={document.version}
      role={access.role}
      ownerName={owner?.name ?? "Unknown"}
    />
  );
}
