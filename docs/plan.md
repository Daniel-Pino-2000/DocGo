# DocGo: build plan

The assessment asks for a lightweight collaborative document editor in a 4–6 hour timebox, judged
as much on product judgment as on code. This plan fixes the scope, the stack and the order before
any code is written, so every hour goes into the parts reviewers test.

## Product slice

**One sentence:** sign in as a demo user, create or import a document, write with real formatting,
and share it with a teammate who then sees it under "Shared with me".

| Area | In scope (core) | Deliberately cut |
| --- | --- | --- |
| Documents | Create, rename, delete (owner), list owned and shared, reopen | Folders, search, trash/restore |
| Editor | Bold, italic, underline, H1–H3, bulleted and numbered lists, undo/redo, shortcuts | Tables, images, comments, fonts, colors |
| Saving | Autosave (debounced) with a visible Saving / Saved / Error state; stale saves rejected with a clear message (409) | Real-time co-editing (CRDT/Yjs), presence |
| Import | `.txt`, `.md`, `.docx` up to 1 MB become a new editable document | PDF, images, attachments, export (stretch) |
| Sharing | Owner shares by email with another demo user, sees and removes access; owned vs shared shown everywhere | Viewer/editor roles (stretch), link sharing, groups, email invites |
| Accounts | Three seeded demo users, one-click sign-in, signed httpOnly session cookie | Sign-up, passwords, OAuth |
| Quality | Zod validation, typed JSON errors, unit + API tests, one Playwright end-to-end test, CI | Load testing, full a11y audit |

Why these cuts: real-time co-editing is the most expensive Google Docs feature and the least
needed to show the access model works; autosave with stale-write detection shows awareness of
concurrent edits at a fraction of the cost. Mocked auth is explicitly allowed and keeps the time on
documents and sharing.

## Stack (all free, no credit card)

| Part | Choice | Why |
| --- | --- | --- |
| App | Next.js (App Router) + TypeScript strict + Tailwind CSS | One deploy for UI and API, typed end to end |
| Editor | Tiptap (ProseMirror) | Proven rich-text core, JSON document model, server-side HTML → JSON for imports |
| Database | Postgres + Drizzle ORM | Relational fit for owners and shares; typed queries and migrations |
| Local and tests | PGlite (Postgres in WASM) | Zero-setup `pnpm dev`; real Postgres semantics in tests, no Docker |
| Production DB | Neon free plan | No card; 0.5 GB storage; scales to zero when idle (first request after idle is ~1 s slower) |
| Hosting | Vercel Hobby | No card, deploy on push, preview URL per PR; request bodies are capped at 4.5 MB, so uploads are limited to 1 MB |
| Import | `mammoth` (.docx → HTML), `marked` (.md → HTML) | Small, maintained, MIT |
| Auth | `jose` signed cookie | Tiny, no auth provider to configure |
| Tests | Vitest, Playwright | Fast unit/API tests; one browser test for the core flow |
| CI | GitHub Actions | Free for public repos |

## Data model

```
users(id, email unique, name)
documents(id, owner_id → users, title, content jsonb, version int, created_at, updated_at)
document_shares(document_id → documents, user_id → users, created_at, PK(document_id, user_id))
```

Access rule, in one place (`src/lib/access`): a user can open and edit a document if they own it
or it is shared with them. Only the owner can rename it, delete it, or change who it's shared
with. Every route goes through this check, and its tests are the core "meaningful test".

## Order and time budget

The issues are filed in this order; each depends only on earlier ones. The issue loop works them in
ascending number order. Developer-only issues (`developer`) run in parallel.

| Milestone | Issues | Budget |
| --- | --- | --- |
| 1 · Foundations | #2 scaffold, #3 CI, #4 schema, #5 seed, #6 sign-in, #7 deploy config | 40 min |
| 2 · Documents & editor | #8 access rules, #9 document API, #10 dashboard, #11 editor, #12 autosave | 65 min |
| 3 · File import | #13 import API, #14 import UI | 25 min |
| 4 · Sharing | #15 share API, #16 share UI | 30 min |
| 5 · Quality | #17 end-to-end test, #18 polish | 20 min |
| 6 · Docs & submission | #19 README, #20 architecture, #21 AI workflow, #22 submission files | 20 min |
| Developer | #1 Neon + Vercel (start now), #23 final check, #24 video, #25 submit | 40 min |
| Stretch | #26 viewer role, #27 export to Markdown | only with 30+ min to spare |

**Cut line:** if time runs short after milestone 4, skip #18 and the stretch issues, keep #17, and
write the docs. A working, explained core beats an unfinished extra.

## Definition of done (every issue)

- `pnpm lint && pnpm typecheck && pnpm test && pnpm build` pass locally and in CI.
- UI checked in the browser at desktop and 375 px width.
- PR has `Closes #N`, what changed, tests run, still-to-check, and **AI notes**.
- Merged with a merge commit; the Vercel production deploy is healthy (`/api/health`).
