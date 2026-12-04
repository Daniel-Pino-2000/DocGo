# DocGo

[![CI](https://github.com/Daniel-Pino-2000/DocGo/actions/workflows/ci.yml/badge.svg)](https://github.com/Daniel-Pino-2000/DocGo/actions/workflows/ci.yml)

DocGo is a lightweight collaborative document editor: create documents, write with rich-text formatting that saves itself, import `.txt`, `.md` and `.docx` files, and share a document with a teammate who then finds it under **Shared with me**.

**Live app: <https://docgo-blush.vercel.app>** (free Vercel + Neon plans; the first request after a quiet period can take a couple of seconds longer)

![The documents dashboard, signed in as Bob: his own document and one shared with him](docs/screenshots/dashboard.png)

## Try it in one minute

There are no passwords and no sign-up. Pick a demo account on the sign-in page:

| Account | Email | What it starts with |
| --- | --- | --- |
| Alice Rivera | `alice@example.com` | "Welcome to DocGo", shared with Bob |
| Bob Chen | `bob@example.com` | "Bob's notes", and Alice's welcome document under Shared with me |
| Carol Diaz | `carol@example.com` | Nothing yet, so a clean account for trying sharing and import |

**Test sharing (about two minutes):** sign in as Alice in one browser window and open "Welcome to DocGo" (or create a document). Click **Share**, enter `carol@example.com` and share. Open a second browser or a private window, sign in as Carol, and the document is under **Shared with me** with "Owner: Alice Rivera". Carol can edit it; Alice sees the edit after reloading. Alice can remove Carol in the same dialog.

## Features

- **Documents:** create, rename, delete (owner only), and reopen. The dashboard separates **My documents** from **Shared with me**, with a *Shared* badge and the owner's name on shared rows.
- **Editor** (Tiptap): bold, italic, underline, headings 1–3, bulleted and numbered lists, undo and redo, with keyboard shortcuts shown in each button's tooltip.
- **Autosave:** saves 800 ms after you stop typing, with a visible *Saving… / Saved / Couldn't save · Retry* status. If the same document was changed somewhere else, the save is rejected (it never overwrites newer work), a banner explains why, and your text stays on screen.
- **Export:** **Download .md** saves the document as Markdown (underline is kept as `<u>`).
- **Import:** `.txt`, `.md` and `.docx`, up to 1 MB, as a new editable document. Headings, bold, italic, underline and lists are kept; anything the editor can't show (links, tables, images, scripts) is dropped. Use the **Import file** button or drop a file anywhere on the dashboard.
- **Sharing:** the owner shares by email with another DocGo user as an **Editor** or a **Viewer**, sees who has access, changes roles and removes people. Editors can open and edit; viewers get a read-only document with a *View only* badge; neither can delete or re-share. A user with no access gets a 404, so a document's existence isn't revealed.

![The editor with every supported format](docs/screenshots/editor.png)

| Share dialog | Import |
| --- | --- |
| ![The share dialog listing the owner and a shared user](docs/screenshots/share-dialog.png) | ![A Markdown file imported as a document](docs/screenshots/import.png) |

## Run locally

Needs Node 22+ and [pnpm](https://pnpm.io). No database and no environment variables:

```bash
pnpm install
pnpm dev
```

Open <http://localhost:3000>. The local database is PGlite (Postgres compiled to WebAssembly) in `.data/`; it is created, migrated and seeded on first start. Delete `.data/` to start over.

| Script | What it does |
| --- | --- |
| `pnpm dev` | Dev server with the local database |
| `pnpm build` / `pnpm start` | Production build and server (a production server needs `DATABASE_URL`; see `docs/deploy.md`) |
| `pnpm lint` / `pnpm typecheck` | ESLint, and `tsc` |
| `pnpm test` | Unit and API tests (Vitest on in-memory PGlite, no network) |
| `pnpm test:e2e` | Playwright end-to-end test of the core flow (first run: `pnpm exec playwright install chromium`) |
| `pnpm db:generate` | Generate a migration after a schema change |
| `pnpm db:migrate` / `pnpm db:seed` | Apply migrations / create the demo users (the Vercel build runs both) |

CI runs lint, typecheck, tests and build, plus the end-to-end test, on every pull request.

## Deploy

Vercel (Hobby) + Neon (free), both without a credit card. Steps, environment variables and free-plan limits are in [docs/deploy.md](docs/deploy.md).

## Status

**Works end to end:** sign-in, create / rename / delete, rich-text editing, autosave with stale-save protection, import of `.txt` / `.md` / `.docx`, sharing with editor and viewer roles, Markdown export, owned-vs-shared everywhere, and error, not-found and loading pages. The core flow is covered by 91 unit and API tests and one browser test.

**Incomplete or not done:**

- If an owner removes your access while you have the document open, your next autosave fails with "Couldn't save" instead of explaining that access was removed.
- Preview deployments share the production database.
- A stale save is rejected whole rather than merged, uploads are capped at 1 MB, and there is no rate limiting.

**What I'd build next with 2–4 more hours:** real-time co-editing with Yjs and presence; version history; export to `.docx`; real accounts instead of demo sign-in; search and a trash with restore.

## More

- [docs/ARCHITECTURE.md](docs/ARCHITECTURE.md): how it fits together and what was prioritized
- [docs/AI_WORKFLOW.md](docs/AI_WORKFLOW.md): how AI was used, and what I changed or rejected
- [SUBMISSION.md](SUBMISSION.md): what's included, test accounts and links
- [docs/plan.md](docs/plan.md): the original plan and scope cuts
