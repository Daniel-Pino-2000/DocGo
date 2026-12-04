/** Dashboard skeleton while the document lists load (#18). */
export default function Loading() {
  return (
    <div className="space-y-10" role="status" aria-label="Loading documents">
      <div className="h-8 w-40 animate-pulse rounded bg-slate-200" />
      {[0, 1].map((section) => (
        <div key={section} className="space-y-3">
          <div className="h-6 w-36 animate-pulse rounded bg-slate-200" />
          <div className="divide-y divide-slate-200 rounded-lg border border-slate-200">
            {[0, 1].map((row) => (
              <div key={row} className="space-y-2 px-4 py-4">
                <div className="h-4 w-1/2 animate-pulse rounded bg-slate-200" />
                <div className="h-3 w-1/4 animate-pulse rounded bg-slate-100" />
              </div>
            ))}
          </div>
        </div>
      ))}
    </div>
  );
}
