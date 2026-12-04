# Submission: DocGo

## Links

- **Live app:** <https://docgo-blush.vercel.app>
- **GitHub repo:** <https://github.com/Daniel-Pino-2000/DocGo>
- **Walkthrough video:** <https://youtu.be/rqcW1j5hHAM> (also in `VIDEO_URL.txt`)
- **Google Drive folder:** <https://drive.google.com/drive/folders/12nXNW9cuVye9nY4YkcVETBoIdIxibSYC?usp=sharing>

## What's included

| Item | Where |
| --- | --- |
| Source code | `src/`, `drizzle/`, `scripts/` |
| README with setup, features and limits | [README.md](README.md) |
| Architecture note: what was prioritized and why | [docs/ARCHITECTURE.md](docs/ARCHITECTURE.md) |
| AI workflow note | [docs/AI_WORKFLOW.md](docs/AI_WORKFLOW.md) |
| This file | [SUBMISSION.md](SUBMISSION.md) |
| Video link | [VIDEO_URL.txt](VIDEO_URL.txt) |
| Screenshots | [docs/screenshots/](docs/screenshots/) |
| Tests | `src/**/*.test.ts` (91 unit and API tests), `e2e/` (Playwright), `test/fixtures/` |
| Deploy notes | [docs/deploy.md](docs/deploy.md) |
| Original plan | [docs/plan.md](docs/plan.md) |

## Test accounts

Sign in with one click on the sign-in page; no passwords.

| Account | Email |
| --- | --- |
| Alice Rivera | `alice@example.com` |
| Bob Chen | `bob@example.com` |
| Carol Diaz | `carol@example.com` |

**Two-minute sharing test:** as Alice, open "Welcome to DocGo" or create a document and click **Share**, then share it with `carol@example.com`. In a second browser or a private window, sign in as Carol: it is under **Shared with me** with "Owner: Alice Rivera", and she can edit it. Back as Alice, remove Carol in the same dialog; the document disappears from Carol's list.

**Import test:** on the dashboard use **Import file** (or drop a file) with any `.txt`, `.md` or `.docx` up to 1 MB. Sample files are in `test/fixtures/`.

## Run it locally

Node 22+ and pnpm, then `pnpm install && pnpm dev`, with no database or environment variables. Details: [README, "Run locally"](README.md#run-locally).

## Status

**Works:** sign-in, create / rename / delete, rich-text editing with autosave and stale-save protection, `.txt` / `.md` / `.docx` import, sharing with editor and viewer roles, Markdown export, owned-vs-shared everywhere, error and loading pages, an end-to-end test and CI.

**Incomplete:** losing access while a document is open shows a generic save error; preview deployments share the production database; no rate limiting.

**Next, with 2–4 more hours:** real-time co-editing with Yjs and presence, version history, and real accounts.
