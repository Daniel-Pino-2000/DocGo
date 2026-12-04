import { sql } from "drizzle-orm";
import { NextResponse } from "next/server";
import { getDb } from "@/lib/db";

// Never prerendered at build time: the check must hit the database on every request (#7).
export const dynamic = "force-dynamic";

/** Health check for deploys and uptime checks (#7). Public; says nothing beyond ok or not. */
export async function GET(): Promise<NextResponse> {
  try {
    const db = await getDb();
    await db.execute(sql`select 1`);
    return NextResponse.json({ ok: true });
  } catch (error) {
    // Logged for the Vercel function logs; never sent to the client.
    console.error("Health check failed", error);
    return NextResponse.json({ ok: false }, { status: 503 });
  }
}
