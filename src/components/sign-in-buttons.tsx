"use client";

import { useRouter } from "next/navigation";
import { useState } from "react";
import { DEMO_USERS, type DemoUserEmail } from "@/lib/auth/demo-users";

/** One button per demo account (#6). Signs in with `POST /api/session`, then opens the app. */
export function SignInButtons() {
  const router = useRouter();
  const [pending, setPending] = useState<DemoUserEmail | null>(null);
  const [error, setError] = useState<string | null>(null);

  async function signIn(email: DemoUserEmail) {
    setPending(email);
    setError(null);
    const response = await fetch("/api/session", {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ email }),
    }).catch(() => null);
    if (!response?.ok) {
      setPending(null);
      setError("Couldn't sign in. Try again.");
      return;
    }
    router.replace("/");
    router.refresh();
  }

  return (
    <div>
      <ul className="grid gap-3">
        {DEMO_USERS.map((user) => (
          <li key={user.email}>
            <button
              type="button"
              onClick={() => signIn(user.email)}
              disabled={pending !== null}
              className="flex w-full flex-col items-start rounded-lg border border-slate-200 px-4 py-3 text-left hover:border-slate-400 hover:bg-slate-50 focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-blue-600 disabled:opacity-60"
            >
              <span className="font-medium">
                {pending === user.email ? "Signing in…" : `Continue as ${user.name.split(" ")[0]}`}
              </span>
              <span className="text-sm text-slate-600">{user.email}</span>
            </button>
          </li>
        ))}
      </ul>
      {error && (
        <p role="alert" className="mt-3 text-sm text-red-700">
          {error}
        </p>
      )}
    </div>
  );
}
