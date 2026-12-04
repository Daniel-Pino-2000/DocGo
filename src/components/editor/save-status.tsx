import type { AutosaveStatus } from "@/lib/editor/autosave";

type Props = { status: AutosaveStatus; onRetry: () => void };

/** "Saving…", "Saved" or "Couldn't save · Retry". A live region so screen readers hear changes. */
export function SaveStatus({ status, onRetry }: Props) {
  return (
    <p role="status" aria-live="polite" className="text-sm text-slate-600">
      {status === "saving" && "Saving…"}
      {status === "saved" && "Saved"}
      {status === "error" && (
        <span className="text-red-700">
          Couldn&apos;t save ·{" "}
          <button
            type="button"
            onClick={onRetry}
            className="font-medium underline focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-blue-600"
          >
            Retry
          </button>
        </span>
      )}
      {status === "conflict" && <span className="text-red-700">Not saved</span>}
    </p>
  );
}
