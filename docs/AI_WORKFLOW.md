# How I used AI

This is drafted from the record: each pull request has an **AI notes** section, written when the change was made. The links point at those PRs. <!-- developer: read this once end to end, then rewrite the parts that don't sound like you. -->

## Tools used

- **Claude Code in the desktop app** for everything: the plan and issue list up front, then implementing each issue on its own branch and PR, running the checks, and verifying UI changes in the built-in browser at desktop and 375 px width.
- An **issue loop** (one session per issue: branch, PR, CI, merge) for issues #2–#6. When the cold start of each new session started eating the usage limit, I switched to one session working through the remaining issues in grouped PRs (#7 and then pairs and triples such as #8 + #9). Fewer, larger PRs still each say `Closes #…` and carry AI notes.
- `CLAUDE.md` holds the house rules the AI had to follow (see Guardrails). <!-- developer: add any other tool you used (ChatGPT, Copilot, a plain editor...) and what for. -->

## Where AI sped things up

- **Scaffolding and CI** ([#29](https://github.com/Daniel-Pino-2000/DocGo/pull/29), [#31](https://github.com/Daniel-Pino-2000/DocGo/pull/31)): Next.js, Tailwind, Vitest and the four-step CI workflow.
- **Schema, migrations, seed and sign-in** ([#32](https://github.com/Daniel-Pino-2000/DocGo/pull/32), [#33](https://github.com/Daniel-Pino-2000/DocGo/pull/33), [#34](https://github.com/Daniel-Pino-2000/DocGo/pull/34)): Drizzle on PGlite and Neon, and a signed session cookie.
- **The access module and documents API with their tests** ([#36](https://github.com/Daniel-Pino-2000/DocGo/pull/36)), and the **sharing API** ([#39](https://github.com/Daniel-Pino-2000/DocGo/pull/39)): the rules table became test cases almost one to one.
- **Dashboard, editor and autosave** ([#37](https://github.com/Daniel-Pino-2000/DocGo/pull/37)), including the fake-timer tests for the save queue.
- **Import converters, fixtures and the drag-and-drop UI** ([#38](https://github.com/Daniel-Pino-2000/DocGo/pull/38)).
- **The end-to-end test, CI job and docs** ([#41](https://github.com/Daniel-Pino-2000/DocGo/pull/41), and the docs PR).

## What I changed or rejected

- **Next.js defaults** ([#29](https://github.com/Daniel-Pino-2000/DocGo/pull/29)): the scaffold turned on Cache Components and partial prefetching. The AI read the bundled Next 16 docs and switched them off instead of building around them, because every page depends on the signed-in user.
- **"One `db` export"** ([#32](https://github.com/Daniel-Pino-2000/DocGo/pull/32)): the issue asked for it; the AI argued for an async `getDb()`, since a module-level PGlite would block on migrations and could be opened by several build workers at once.
- **A wrong claim in a comment** ([#33](https://github.com/Daniel-Pino-2000/DocGo/pull/33)): the seed's comment said it never re-creates documents. A test showed that a user with no documents gets the welcome document back, so the comment and a test were corrected.
- **Autosave design** ([#37](https://github.com/Daniel-Pino-2000/DocGo/pull/37)): the first version restored a failed save over newer typing. It now puts the failed changes underneath whatever was typed meanwhile, and a 409 freezes the editor so later text can't silently go unsaved.
- **Duplicated route preamble** ([#39](https://github.com/Daniel-Pino-2000/DocGo/pull/39)): the share routes copied the sign-in / id / access code; it became `authorizeDocument()` and the existing routes moved onto it.
- **A bug the browser test found** ([#41](https://github.com/Daniel-Pino-2000/DocGo/pull/41), issue #40): opening a document saved it, because Tiptap's load-time trailing paragraph counted as an edit. Two fixes failed (key order differs between Postgres `jsonb` and the editor; `onCreate` fires after the first update) before a canonical comparison worked. It was found by logging both browsers' save requests, not by guessing.
- **A blocked command** ([#33](https://github.com/Daniel-Pino-2000/DocGo/pull/33)): the AI tried to stop a dev server by killing every `node.exe`; the permission classifier refused because other sessions run Node, so it ran the server as one tracked background task.
- **Reading a green check too generously:** a "pass" from Vercel on a PR only meant the build worked; the live app still returned 503. The Vercel runtime log showed why (the `SESSION_SECRET` value was shorter than the 32 characters the app requires). I now check `/api/health` and the logs on the live URL, not the check mark. <!-- developer: confirm this matches what you saw. -->

## How I verified correctness, UX and reliability

- **Tests per layer:** unit tests for pure logic (save queue, relative time, import conversion, env parsing); API tests that call the route handlers with real `Request` objects on in-memory PGlite; and one Playwright test of the whole flow across two browser contexts.
- **The CI gate:** lint, typecheck, tests and build on every PR, plus the end-to-end job, before every merge.
- **Browser checks as different users** at desktop and 375 px width, including the stale-tab conflict, drag-and-drop import and the share / remove flow.
- **Reading the diffs** and the AI notes of each PR, and listing what could not be checked under "Still to check" instead of calling it done.

## Guardrails

- **`CLAUDE.md`:** the stack, the "everything must be free" rule, error format, "every document access goes through the access module", and no secrets in a public repo.
- **One issue per branch and PR, merge commits, `Closes #N`**, and a written plan with a cut line: after sharing, skip polish and stretch work, keep the end-to-end test, write the docs.
- **The timebox:** ask for the smallest working slice and file the rest as an issue, not a bigger PR.
