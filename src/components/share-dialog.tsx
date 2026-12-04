"use client";

import { useRef, useState } from "react";
import { DEMO_USERS } from "@/lib/auth/demo-users";

type ShareRole = "editor" | "viewer";
type Person = { id: string; name: string; email: string };
type People = { owner: Person; shared: (Person & { role: ShareRole })[] };
type ApiError = { error?: { message?: string } };

const buttonClass =
  "rounded-md border border-slate-300 px-3 py-1.5 text-sm hover:bg-slate-50 focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-blue-600 disabled:opacity-60";

/**
 * Share button and dialog for the owner (#16): add someone by email, see who has access, remove
 * them. A native `<dialog>`, so focus moves into it, Tab stays inside and Escape closes it.
 */
export function ShareDialog({ documentId }: { documentId: string }) {
  const dialog = useRef<HTMLDialogElement>(null);
  const [people, setPeople] = useState<People | null>(null);
  const [email, setEmail] = useState("");
  const [role, setRole] = useState<ShareRole>("editor");
  const [error, setError] = useState<string | null>(null);
  const [busy, setBusy] = useState(false);
  const base = `/api/documents/${documentId}/shares`;

  async function load() {
    const response = await fetch(base).catch(() => null);
    if (!response?.ok) {
      setError("Couldn't load who has access. Try again.");
      return;
    }
    setPeople((await response.json()) as People);
  }

  function open() {
    setError(null);
    setEmail("");
    dialog.current?.showModal();
    void load();
  }

  /** Runs one request; on failure shows the server's message inline, on success refreshes the list. */
  async function change(request: Promise<Response | null>, fallback: string): Promise<boolean> {
    setBusy(true);
    setError(null);
    const response = await request;
    if (!response?.ok) {
      const body = (await response?.json().catch(() => null)) as ApiError | null;
      setError(body?.error?.message ?? fallback);
      setBusy(false);
      return false;
    }
    await load();
    setBusy(false);
    return true;
  }

  async function add(event: React.FormEvent) {
    event.preventDefault();
    if (!email.trim()) return;
    const request = fetch(base, {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ email, role }),
    }).catch(() => null);
    if (await change(request, "Couldn't share the document. Try again.")) setEmail("");
  }

  function changeRole(person: Person, next: ShareRole) {
    return change(
      fetch(`${base}/${person.id}`, {
        method: "PATCH",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ role: next }),
      }).catch(() => null),
      `Couldn't change ${person.name}'s role. Try again.`,
    );
  }

  function remove(person: Person) {
    return change(
      fetch(`${base}/${person.id}`, { method: "DELETE" }).catch(() => null),
      `Couldn't remove ${person.name}. Try again.`,
    );
  }

  // Offer the other demo accounts that don't have access yet.
  const taken = new Set([people?.owner.email, ...(people?.shared.map((p) => p.email) ?? [])]);
  const suggestions = DEMO_USERS.filter((user) => !taken.has(user.email));

  return (
    <>
      <button type="button" onClick={open} className={buttonClass}>
        Share
      </button>
      <dialog
        ref={dialog}
        aria-labelledby={`share-title-${documentId}`}
        className="m-auto w-[calc(100%-2rem)] max-w-md rounded-lg p-6 backdrop:bg-slate-900/40"
      >
        <h2 id={`share-title-${documentId}`} className="text-lg font-semibold">
          Share this document
        </h2>

        <form onSubmit={add} className="mt-4">
          <label htmlFor={`share-email-${documentId}`} className="block text-sm font-medium">
            Email of a DocGo user
          </label>
          <div className="mt-1 flex flex-wrap gap-2 sm:flex-nowrap">
            <input
              id={`share-email-${documentId}`}
              type="email"
              list={`share-suggestions-${documentId}`}
              value={email}
              onChange={(event) => setEmail(event.target.value)}
              placeholder="bob@example.com"
              autoComplete="off"
              className="min-w-0 flex-1 rounded-md border border-slate-300 px-3 py-1.5 text-sm focus-visible:outline-2 focus-visible:outline-offset-1 focus-visible:outline-blue-600"
            />
            <select
              aria-label="Role for the new person"
              value={role}
              onChange={(event) => setRole(event.target.value as ShareRole)}
              className="shrink-0 rounded-md border border-slate-300 bg-white px-2 py-1.5 text-sm focus-visible:outline-2 focus-visible:outline-offset-1 focus-visible:outline-blue-600"
            >
              <option value="editor">Editor</option>
              <option value="viewer">Viewer</option>
            </select>
            <button
              type="submit"
              disabled={busy || !email.trim()}
              className="rounded-md bg-blue-600 px-3 py-1.5 text-sm font-medium text-white hover:bg-blue-700 focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-blue-600 disabled:opacity-60"
            >
              Share
            </button>
          </div>
          <datalist id={`share-suggestions-${documentId}`}>
            {suggestions.map((user) => (
              <option key={user.email} value={user.email}>
                {user.name}
              </option>
            ))}
          </datalist>
          {error && (
            <p role="alert" className="mt-2 text-sm text-red-700">
              {error}
            </p>
          )}
        </form>

        <h3 className="mt-6 text-sm font-semibold">People with access</h3>
        {people ? (
          <ul className="mt-2 divide-y divide-slate-200 rounded-md border border-slate-200 text-sm">
            <li className="flex items-center justify-between gap-3 px-3 py-2">
              <span className="min-w-0">
                <span className="block truncate font-medium">{people.owner.name}</span>
                <span className="block truncate text-slate-600">{people.owner.email}</span>
              </span>
              <span className="shrink-0 rounded-full bg-slate-100 px-2.5 py-0.5 text-xs font-medium">Owner</span>
            </li>
            {people.shared.map((person) => (
              <li key={person.id} className="flex flex-wrap items-center justify-between gap-x-3 gap-y-1 px-3 py-2">
                <span className="min-w-0">
                  <span className="block truncate font-medium">{person.name}</span>
                  <span className="block truncate text-slate-600">{person.email}</span>
                </span>
                <select
                  aria-label={`Role for ${person.name}`}
                  value={person.role}
                  disabled={busy}
                  onChange={(event) => void changeRole(person, event.target.value as ShareRole)}
                  className="shrink-0 rounded-md border border-slate-300 bg-white px-1.5 py-1 text-sm focus-visible:outline-2 focus-visible:outline-offset-1 focus-visible:outline-blue-600"
                >
                  <option value="editor">Editor</option>
                  <option value="viewer">Viewer</option>
                </select>
                <button
                  type="button"
                  aria-label={`Remove ${person.name}`}
                  disabled={busy}
                  onClick={() => void remove(person)}
                  className="shrink-0 rounded-md px-2 py-1 text-red-700 hover:bg-red-50 focus-visible:outline-2 focus-visible:outline-blue-600 disabled:opacity-60"
                >
                  Remove
                </button>
              </li>
            ))}
          </ul>
        ) : (
          <p className="mt-2 text-sm text-slate-600">Loading…</p>
        )}

        <div className="mt-6 flex justify-end">
          <button type="button" onClick={() => dialog.current?.close()} className={buttonClass}>
            Done
          </button>
        </div>
      </dialog>
    </>
  );
}
