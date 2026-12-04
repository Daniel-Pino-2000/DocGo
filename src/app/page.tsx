import Link from "next/link";
import { listDocumentsForUser, type DocumentSummary } from "@/lib/access";
import { requireUser } from "@/lib/auth/current-user";
import { getDb } from "@/lib/db";
import { formatRelative } from "@/lib/format-time";
import { DeleteDocumentMenu } from "@/components/delete-document-menu";
import { ImportControls } from "@/components/import-controls";
import { NewDocumentButton } from "@/components/new-document-button";

export default async function HomePage() {
  // The proxy only checks the cookie's signature; this also signs out deleted users (#6).
  const user = await requireUser();
  const { owned, shared } = await listDocumentsForUser(await getDb(), user.id);

  return (
    <div className="space-y-10">
      <div className="flex flex-wrap items-start justify-between gap-3">
        <h1 className="text-2xl font-semibold">Documents</h1>
        <ImportControls>
          <NewDocumentButton />
        </ImportControls>
      </div>

      <section aria-labelledby="owned-heading">
        <h2 id="owned-heading" className="text-lg font-semibold">
          My documents
        </h2>
        <DocumentList
          documents={owned}
          empty="You haven't created any documents yet. Use New document to start one."
          renderActions={(doc) => <DeleteDocumentMenu id={doc.id} title={doc.title} />}
        />
      </section>

      <section aria-labelledby="shared-heading">
        <h2 id="shared-heading" className="text-lg font-semibold">
          Shared with me
        </h2>
        <DocumentList documents={shared} empty="Nothing has been shared with you yet." shared />
      </section>
    </div>
  );
}

type ListProps = {
  documents: DocumentSummary[];
  empty: string;
  shared?: boolean;
  renderActions?: (doc: DocumentSummary) => React.ReactNode;
};

function DocumentList({ documents, empty, shared = false, renderActions }: ListProps) {
  if (documents.length === 0) {
    return <p className="mt-3 rounded-lg border border-dashed border-slate-300 px-4 py-6 text-sm text-slate-600">{empty}</p>;
  }
  const now = new Date();
  return (
    <ul className="mt-3 divide-y divide-slate-200 rounded-lg border border-slate-200">
      {documents.map((doc) => (
        <li key={doc.id} className="flex items-center gap-2 pr-2">
          <Link
            href={`/documents/${doc.id}`}
            className="min-w-0 flex-1 px-4 py-3 hover:bg-slate-50 focus-visible:outline-2 focus-visible:-outline-offset-2 focus-visible:outline-blue-600"
          >
            <span className="flex items-center gap-2">
              <span className="truncate font-medium">{doc.title}</span>
              {shared && (
                <span className="shrink-0 rounded-full bg-blue-100 px-2 py-0.5 text-xs font-medium text-blue-900">
                  Shared
                </span>
              )}
            </span>
            <span className="mt-0.5 block text-sm text-slate-600">
              Edited {formatRelative(doc.updatedAt, now)}
              {shared && ` · Owner: ${doc.ownerName}`}
            </span>
          </Link>
          {renderActions?.(doc)}
        </li>
      ))}
    </ul>
  );
}
