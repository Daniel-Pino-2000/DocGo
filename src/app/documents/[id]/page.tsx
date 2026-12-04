import { eq } from "drizzle-orm";
import type { Metadata } from "next";
import { notFound } from "next/navigation";
import { cache } from "react";
import { getDocumentAccess } from "@/lib/access";
import { requireUser } from "@/lib/auth/current-user";
import { getDb } from "@/lib/db";
import { users } from "@/lib/db/schema";
import { documentIdSchema } from "@/lib/validation/documents";
import { Editor } from "@/components/editor/editor";

/**
 * The document and the user's role, or the not-found page. The same access rule as the API:
 * no access looks exactly like a missing document (#8). Cached so the page and its metadata
 * share one lookup per request.
 */
const loadDocument = cache(async (rawId: string) => {
  const user = await requireUser();
  const id = documentIdSchema.safeParse(rawId);
  if (!id.success) notFound();
  const db = await getDb();
  const access = await getDocumentAccess(db, user.id, id.data);
  if (!access) notFound();
  const [owner] = await db
    .select({ name: users.name })
    .from(users)
    .where(eq(users.id, access.document.ownerId));
  return { access, ownerName: owner?.name ?? "Unknown" };
});

export async function generateMetadata({ params }: PageProps<"/documents/[id]">): Promise<Metadata> {
  const { access } = await loadDocument((await params).id);
  // The layout's template makes this "Q1 plan · DocGo".
  return { title: access.document.title };
}

export default async function DocumentPage({ params }: PageProps<"/documents/[id]">) {
  const { access, ownerName } = await loadDocument((await params).id);
  const { document } = access;

  return (
    <Editor
      // A new key remounts the editor when the user opens a different document.
      key={document.id}
      documentId={document.id}
      initialTitle={document.title}
      initialContent={document.content}
      initialVersion={document.version}
      role={access.role}
      ownerName={ownerName}
    />
  );
}
