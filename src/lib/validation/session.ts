import { z } from "zod";

/** Body of `POST /api/session`. Emails are stored lowercase (#4), so normalize before lookup. */
export const signInSchema = z.object({
  email: z.string().trim().toLowerCase().pipe(z.email()),
});
