# Architecture

DocGo is one Next.js app (App Router, TypeScript strict, Tailwind) that serves the pages and the JSON API. Postgres is the only store.

```mermaid
flowchart LR
  B[Browser: React + Tiptap] -->|pages| N[Next.js server components]
  B -->|fetch JSON| R[Route handlers /api/*]
  N --> A[Access module<br/>src/lib/access]
  R --> A
  A --> D[Drizzle ORM]
  D -->|production| NE[(Neon Postgres)]
  D -->|local dev and tests| P[(PGlite)]
```

A cookie-signature check (`src/proxy.ts`) sends signed-out visitors to the sign-in page. Everything after that goes through the access module.

## Data model

```
users(id, email unique lowercase, name)
documents(id, owner_id → users, title, content jsonb, version int, created_at, updated_at)
document_shares(document_id → documents, user_id → users, role editor|viewer, created_at, PK(document_id, user_id))
```

Deleting a document or a user cascades to the shares. `content` is Tiptap (ProseMirror) JSON.

## Access rules

One function, `getDocumentAccess` in `src/lib/access`, decides; every document route and the document page ask it, and `can()` maps a role to an action. Its tests are the most important ones in the repo.

| Action | Owner | Editor | Viewer | Anyone else |
| --- | --- | --- | --- | --- |
| Open (read) | yes | yes | yes | 404 |
| Edit content, rename | yes | yes | 403 | 404 |
| Delete, share, unshare | yes | 403 | 403 | 404 |

No access at all is a 404, not a 403, so the API never reveals that a document exists.

## Key decisions

- **Tiptap JSON in a `jsonb` column.** The editor's own format round-trips without conversion, and imports can be converted to it on the server.
- **Autosave with a version check, not real-time co-editing.** Real-time editing (CRDT with Yjs, presence) is the most expensive part of a Google-Docs-style product and not needed to show the sharing model. Instead each save carries the version it was based on; the server updates `WHERE version = $sent` in one statement, so two saves of the same version can't both win, and a stale one gets a 409. The client then stops saving and keeps the user's text on screen.
- **One access module.** No route does its own owner check, so there is one place to test and one place a bug could hide.
- **PGlite for development and tests.** `pnpm install && pnpm dev` needs no setup, and tests run real Postgres semantics in memory with no Docker. The same Drizzle schema and migrations run on Neon in production.
- **One-click demo accounts.** Mocked auth is allowed for this exercise; a signed, httpOnly cookie (`jose`) keeps the session honest, and the time went into documents and sharing.
- **Imports go through the editor's own schema.** `.docx` (mammoth) and `.md` (marked) become HTML, then `generateJSON` runs with the same extension list as the editor. Whatever the editor can't represent, scripts included, is dropped, so the conversion also sanitizes.
- **Vercel Hobby + Neon free.** No card needed. The build runs migrations and the idempotent seed, and `/api/health` reports whether the database answers.

## What was prioritized, and what was cut

The plan (`docs/plan.md`) put depth in editing, saving, import and sharing ahead of breadth. Shipped: all of that, an end-to-end test and CI. Cut on purpose: real-time co-editing, folders, search, trash, sign-up and dark mode. Viewer roles, Markdown export and the polish pass (error and not-found pages, loading skeletons, titles, favicon) were first cut and then built once the core was done.

## Known limits

- Preview deployments share the production database.
- The stale-save check rejects the whole save instead of merging two versions.
- Uploads are limited to 1 MB (Vercel caps request bodies at 4.5 MB).
- No rate limiting.
- Losing access while a document is open shows a generic save error.
