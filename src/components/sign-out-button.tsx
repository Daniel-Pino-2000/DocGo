"use client";

import { useRouter } from "next/navigation";
import { useState } from "react";

/** Clears the session with `DELETE /api/session` and returns to the sign-in page (#6). */
export function SignOutButton() {
  const router = useRouter();
  const [pending, setPending] = useState(false);

  async function signOut() {
    setPending(true);
    await fetch("/api/session", { method: "DELETE" }).catch(() => null);
    router.replace("/sign-in");
    router.refresh();
  }

  return (
    <button
      type="button"
      onClick={signOut}
      disabled={pending}
      className="rounded-md border border-slate-300 px-3 py-1.5 text-sm hover:bg-slate-50 focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-blue-600 disabled:opacity-60"
    >
      Sign out
    </button>
  );
}
