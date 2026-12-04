/** Editor skeleton while the document loads (#18). */
export default function Loading() {
  return (
    <div className="mx-auto max-w-3xl space-y-4" role="status" aria-label="Loading document">
      <div className="h-5 w-40 animate-pulse rounded bg-slate-200" />
      <div className="h-10 w-2/3 animate-pulse rounded bg-slate-200" />
      <div className="h-12 animate-pulse rounded-lg bg-slate-100" />
      <div className="h-96 animate-pulse rounded-lg bg-slate-100" />
    </div>
  );
}
