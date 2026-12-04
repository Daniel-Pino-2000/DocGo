import { NextResponse } from "next/server";
import {
  ConflictError,
  ForbiddenError,
  NotFoundError,
  UnauthenticatedError,
} from "@/lib/access/errors";
import { jsonError } from "./errors";

/**
 * Maps the errors routes throw to the JSON error shape, so no route formats its own and no stack
 * trace ever reaches the client. Anything unexpected is logged and answered with a bare 500.
 */
export function handleRouteError(error: unknown): NextResponse {
  if (error instanceof UnauthenticatedError) {
    return jsonError(401, "unauthenticated", error.message);
  }
  if (error instanceof NotFoundError) return jsonError(404, "not_found", error.message);
  if (error instanceof ForbiddenError) return jsonError(403, "forbidden", error.message);
  if (error instanceof ConflictError) {
    return NextResponse.json(
      { error: { code: "conflict", message: error.message, currentVersion: error.currentVersion } },
      { status: 409 },
    );
  }
  console.error("Unhandled route error", error);
  return NextResponse.json(
    { error: { code: "internal", message: "Something went wrong. Try again." } },
    { status: 500 },
  );
}
