# Deploying DocGo

Production runs on **Vercel (Hobby)** with a **Neon (free plan)** Postgres database. Neither needs
a credit card. Local development and tests use PGlite instead and need none of this.

## One-time setup (#1)

1. Create a Neon project and copy its **pooled** connection string (the host contains `-pooler`).
2. Import the GitHub repo into Vercel (framework preset: Next.js, defaults otherwise).
3. In Vercel → Settings → Environment Variables, set both for **Production** and **Preview**:

| Variable | Value |
| --- | --- |
| `DATABASE_URL` | The Neon pooled connection string |
| `SESSION_SECRET` | 32+ random characters: `node -e "console.log(require('crypto').randomBytes(32).toString('base64url'))"` |

In production the server refuses to start a request without them, with an error naming the
missing variable (`src/lib/env.ts`), rather than signing cookies with a guessable key.

## What every deploy runs

Vercel runs the `vercel-build` script instead of `build` when it exists:

```
pnpm db:migrate && pnpm db:seed && next build
```

- `db:migrate` applies any new migrations in `drizzle/` to Neon.
- `db:seed` creates the three demo users and their welcome documents. It is idempotent and never
  touches existing documents, so it is safe on every deploy.

Preview deploys share the production database. That is fine for a demo, but a real product would
give previews their own Neon branch.

## Running a production build without Neon

`PGLITE_DIR=<folder>` makes a production build use a local PGlite database in that folder. The
end-to-end test (`pnpm test:e2e`) uses it. Never set it on Vercel: without `DATABASE_URL` the
server would otherwise refuse to start, which is what you want there.

## Checking a deploy

`GET /api/health` runs `select 1` and returns `{ "ok": true }`, or `503 { "ok": false }` when the
database is unreachable. It needs no sign-in. Then sign in as a demo user on the live URL.

## Free plan limits that matter

- **Vercel Hobby:** request bodies are capped at 4.5 MB (imports are limited to 1 MB well below
  that); non-commercial use only.
- **Neon free:** 0.5 GB storage per project, plenty for text documents. The compute scales to
  zero after 5 minutes idle, so the first request after a pause takes about a second longer.
