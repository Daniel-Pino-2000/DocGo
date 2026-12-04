import { z } from "zod";

/** Body of `POST /api/documents/:id/shares`. Emails are stored lowercase (#4). */
export const shareSchema = z.object({
  email: z.string().trim().toLowerCase().pipe(z.email("Enter a valid email address.")),
});

export const userIdSchema = z.uuid();
