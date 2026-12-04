import { z } from "zod";
import { SHARE_ROLES } from "@/lib/db/schema";

const roleSchema = z.enum(SHARE_ROLES, { error: "Choose Editor or Viewer." });

/** Body of `POST /api/documents/:id/shares`. Emails are stored lowercase (#4); the role defaults to editor. */
export const shareSchema = z.object({
  email: z.string().trim().toLowerCase().pipe(z.email("Enter a valid email address.")),
  role: roleSchema.optional(),
});

/** Body of `PATCH /api/documents/:id/shares/:userId` (#26). */
export const roleChangeSchema = z.object({ role: roleSchema });

export const userIdSchema = z.uuid();
