# DocGo: working rules for Claude

DocGo is a lightweight collaborative document editor (create, edit with rich text, import files,
share with another user). It is a **timeboxed hiring assessment** (Ajaia, AI-Native Full Stack
Developer): about 4 hours of work in total, judged on product judgment, full-stack execution,
code clarity and how AI is used. The plan, scope cuts and order are in `docs/plan.md`.

- Next.js (App Router) + TypeScript (strict) + Tailwind CSS, one app at the repo root.
- Editor: Tiptap (ProseMirror). Document content is stored as **Tiptap JSON** (`jsonb`).
- Database: Postgres through Drizzle ORM. **Neon** in production, **PGlite** (Postgres compiled
  to WASM) for local development and tests, so `pnpm install && pnpm dev` needs no setup.
- Validation: Zod at every boundary (request bodies, params, uploads, env).
- Auth: seeded demo accounts and a signed, httpOnly session cookie (`jose`). No real passwords.
- Hosting: Vercel (Hobby). Deploys from `main`; every PR gets a preview URL.

## The clock comes first

- Ship the core (`priority: high`) before anything else. Depth in editing, saving, import and
  sharing beats breadth.
- Do exactly what the issue asks. Anything extra you notice goes into a new issue (label
  `stretch` if it's a nice-to-have), not into the PR.
- Never start `stretch` issues unless the developer says so.
- If an issue turns out bigger than it looked, ship the smallest working slice, and file the rest
  as a follow-up issue so the README's "What I'd build next" stays honest.

## Everything must be free

No budget. Reviewers must never pay or sign up for anything to test the app. Hosting, database,
libraries and tools must work on a free plan with no credit card. If something can't be free, say
what it would cost and offer free alternatives instead of building it. Name the free plan's limits
in issues and PRs when they matter (Vercel Hobby, Neon free tier).

## How to work with the developer

- Implement directly and fast, on both frontend and backend, like a SWE using Claude Code. Show
  what changed and why, without turning it into a lesson.
- Anything touching production (Vercel settings, Neon data, secrets) needs the developer's
  go-ahead first.
- After every commit, recap in chat what changed, why, and the commit hash and branch.

## Issues, branches, PRs

- Work is tracked in GitHub Issues on `Daniel-Pino-2000/DocGo`, filed in dependency order: do
  them in **ascending number order**. Milestones group them; labels: `area: web`, `area: api`,
  `area: db`, `area: infra`, `type: feature`, `type: chore`, `type: test`, `type: docs`,
  `priority: high`, `stretch`, `developer` (only the developer can do it).
- File every bug you find as an issue (what happens, cause, proposal, **Done when**). Plain
  language in issues and PRs.
- Never commit to `main`. One branch and one PR per issue: `feat/<issue>-<topic>`,
  `fix/<issue>-<topic>`, `docs/<issue>-<topic>`, `chore/<issue>-<topic>`. Write `Closes #N` and
  merge with a **merge commit**.
- Every PR description has an **AI notes** section: what the AI proposed that was changed or
  rejected and why, and how the change was verified (tests, browser check). These notes feed
  `docs/AI_WORKFLOW.md`, so keep them true and specific; one or two lines is enough.
- The repo is **public**: no secrets, tokens or personal data in code, issues, PRs or commits.

## Code conventions

- `src/` layout: `src/app` (routes, pages, route handlers), `src/components`, `src/lib`
  (`db/`, `auth/`, `access/`, `import/`, `validation/`), `src/server` only if needed.
- Database access is server-only (`import "server-only"`). Every document read or write goes
  through `src/lib/access` (`getDocumentAccess`), never an ad-hoc owner check in a route.
- Route handlers return JSON errors as `{ error: { code, message } }` with the right status
  (400 invalid input, 401 signed out, 403 no access, 404 missing, 409 stale save, 413 too large,
  415 unsupported type). Never leak stack traces.
- Documents are stored as Tiptap JSON. HTML from imports is converted with the **same extension
  list** as the editor (`src/lib/editor/extensions.ts`), which also drops unsupported markup.
- No `any`. Small, named functions. Comments explain *why* and cite issues (`(#12)`).
- UI: light theme only (dark mode is a deliberate scope cut). Every control has an accessible
  name; toolbar buttons show their active state and keyboard shortcut in the tooltip.

## Testing

- Before pushing, from the repo root: `pnpm lint && pnpm typecheck && pnpm test && pnpm build`.
  CI runs the same, plus the Playwright end-to-end test (`pnpm test:e2e`).
- Unit and API tests use Vitest against an **in-memory PGlite** database; they never hit the
  network. Import tests use small fixture files in `test/fixtures/`.
- UI changes: open the page in the browser pane and check desktop and mobile width (375 px),
  signed in as two different demo users when sharing is involved.
- A check you couldn't do goes in the PR's "Still to check" list. Never report it as passed.
