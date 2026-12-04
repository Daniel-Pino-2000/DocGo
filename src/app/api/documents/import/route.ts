import { NextResponse } from "next/server";
import { UnauthenticatedError } from "@/lib/access";
import { jsonError } from "@/lib/api/errors";
import { handleRouteError } from "@/lib/api/route-error";
import { getCurrentUser } from "@/lib/auth/current-user";
import { getDb } from "@/lib/db";
import { documents } from "@/lib/db/schema";
import { convertToContent } from "@/lib/import/convert";
import {
  detectFormat,
  MAX_IMPORT_BYTES,
  SUPPORTED_DESCRIPTION,
  titleFromFileName,
} from "@/lib/import/formats";
import { contentSchema } from "@/lib/validation/documents";

/** Turns an uploaded .txt, .md or .docx (multipart field `file`) into a new document (#13). */
export async function POST(request: Request): Promise<NextResponse> {
  try {
    const user = await getCurrentUser();
    if (!user) throw new UnauthenticatedError();

    const form = await request.formData().catch(() => null);
    const file = form?.get("file");
    if (!(file instanceof File)) return jsonError(400, "invalid_input", "Choose a file to import.");

    const format = detectFormat(file.name, file.type);
    if (!format) {
      return jsonError(415, "unsupported_type", `Unsupported file type. Supported: ${SUPPORTED_DESCRIPTION}.`);
    }
    if (file.size === 0) return jsonError(400, "invalid_input", "That file is empty.");
    if (file.size > MAX_IMPORT_BYTES) return jsonError(413, "too_large", "That file is larger than 1 MB.");

    let content;
    try {
      content = await convertToContent(format, Buffer.from(await file.arrayBuffer()));
    } catch (error) {
      // A corrupt .docx is the user's problem, not a server error (details stay in the log).
      console.warn("Import conversion failed", error);
      return jsonError(400, "invalid_input", "Couldn't read that file. Is it a valid document?");
    }
    // A small file can still convert to a document over the 1 MB content limit.
    if (!contentSchema.safeParse(content).success) {
      return jsonError(413, "too_large", "That file is too large once converted.");
    }

    const db = await getDb();
    const [created] = await db
      .insert(documents)
      .values({ ownerId: user.id, title: titleFromFileName(file.name), content })
      .returning({ id: documents.id });
    if (!created) throw new Error("Insert returned no row");
    return NextResponse.json({ id: created.id }, { status: 201 });
  } catch (error) {
    return handleRouteError(error);
  }
}
