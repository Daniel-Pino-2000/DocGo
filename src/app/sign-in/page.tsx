import type { Metadata } from "next";
import { redirect } from "next/navigation";
import { SignInButtons } from "@/components/sign-in-buttons";
import { getCurrentUser } from "@/lib/auth/current-user";

export const metadata: Metadata = { title: "Sign in" };

export default async function SignInPage() {
  if (await getCurrentUser()) redirect("/");

  return (
    <section className="mx-auto max-w-sm">
      <h1 className="text-2xl font-semibold">Sign in</h1>
      <p className="mt-2 mb-6 text-slate-600">Pick a demo account. No password needed.</p>
      <SignInButtons />
      <p className="mt-6 text-sm text-slate-600">
        Demo accounts. To test sharing, open a second browser or a private window and sign in as
        someone else.
      </p>
    </section>
  );
}
