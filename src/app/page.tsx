import { requireUser } from "@/lib/auth/current-user";

export default async function HomePage() {
  // The proxy only checks the cookie's signature; this also signs out deleted users (#6).
  await requireUser();

  return (
    <section>
      <h1 className="text-2xl font-semibold">Documents</h1>
      <p className="mt-2 text-slate-600">Your documents will appear here.</p>
    </section>
  );
}
