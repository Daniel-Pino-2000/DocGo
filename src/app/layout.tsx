import type { Metadata } from "next";
import { Geist } from "next/font/google";

import { SignOutButton } from "@/components/sign-out-button";
import { getCurrentUser } from "@/lib/auth/current-user";
import { APP_NAME } from "@/lib/site";

import "./globals.css";

const geistSans = Geist({
  variable: "--font-geist-sans",
  subsets: ["latin"],
});

export const metadata: Metadata = {
  title: { default: APP_NAME, template: `%s · ${APP_NAME}` },
  description: "Write, import and share documents with your team.",
};

export default async function RootLayout({ children }: LayoutProps<"/">) {
  const user = await getCurrentUser();

  return (
    <html lang="en" className={`${geistSans.variable} h-full antialiased`}>
      <body className="flex min-h-full flex-col bg-white text-slate-900">
        <header className="border-b border-slate-200">
          <div className="mx-auto flex h-14 max-w-5xl items-center justify-between gap-4 px-4">
            <span className="text-lg font-semibold tracking-tight">{APP_NAME}</span>
            {user && (
              <div className="flex min-w-0 items-center gap-3">
                <span className="truncate text-sm text-slate-700" title={user.email}>
                  {user.name}
                </span>
                <SignOutButton />
              </div>
            )}
          </div>
        </header>
        <main className="mx-auto w-full max-w-5xl flex-1 px-4 py-8">{children}</main>
      </body>
    </html>
  );
}
