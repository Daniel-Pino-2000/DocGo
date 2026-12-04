# Video script (target about 4½ minutes; the brief says 3–5)

Talking points, not a word-for-word read. Setup: 1080p, browser zoom 110–125%, bookmarks hidden,
notifications off. Two windows side by side: **Alice** (normal) on the left, **Bob** (private
window) on the right, both on <https://docgo-blush.vercel.app>. Also have ready: the GitHub repo,
VS Code with `src/lib/access/index.ts`, and one merged PR with its **AI notes**. Never show the
Vercel or Neon environment variables. Rehearse once, then record in one take.

## 0:00–0:20 · Intro
"Hi, I'm Daniel. This is DocGo, a lightweight collaborative document editor I built for this assignment. In one sentence: you sign in, create or import a document, write with real formatting, and share it with a teammate."

## 0:20–1:50 · Main flow, live (Alice's window)
1. Sign-in: "Demo accounts, one click. Auth is deliberately mocked, but the session is a signed httpOnly cookie checked on every request."
2. Dashboard: "**My documents** versus **Shared with me**."
3. **New document** → rename it "Q1 plan" → a heading, bold, italic, underline, a bulleted and a numbered list → point at **Saved** → reload: everything is still there. Click **Download .md** quickly.
4. **Import file** → pick `sample.docx` → "it opens as an editable document with its headings and lists. The supported types and the 1 MB limit are stated right on the page."
5. Share with Bob as an **Editor** → switch to Bob's window: it's under **Shared with me**, "Owner: Alice Rivera" → Bob edits → back to Alice, reload, the edit is there.
6. Change Bob to **Viewer** → Bob reloads: **View only**, can't type.

## 1:50–2:20 · An edge case
Open the same document in two tabs, edit the older one: the "changed somewhere else" banner appears and nothing is overwritten. (Or upload a `.pdf` and show the clear error.) "Everything you saw is stored in Postgres and covered by tests: 91 unit and API tests, and a Playwright test of this whole flow."

## 2:20–2:50 · What I deprioritized, and why
"Real-time co-editing is the most expensive Google Docs feature and the least needed to prove the access model, so I used autosave with version checks: a stale save can never silently overwrite someone's work. I cut real accounts, comments, folders and dark mode. Viewer roles and Markdown export started as stretch items and I added them once the core was solid."

## 2:50–3:40 · Key decisions (short code glimpses)
- `src/lib/access/index.ts`: "One function decides who can do what; every route uses it. This table is the heart of the sharing model and the most-tested file."
- "Documents are stored as Tiptap JSON. Imports go through the **same** editor schema, which keeps the formatting and drops anything unsafe."
- "PGlite for zero-setup local development and tests, Neon in production, Vercel deploys from `main`. CI runs lint, types, tests, build and the end-to-end test."

## 3:40–4:30 · How AI supported the work
- "I used Claude Code. First it turned the brief into a scoped plan and GitHub issues under house rules in `CLAUDE.md`; then it worked issue by issue: branch, PR, CI, merge."
- Show a PR's **AI notes** section.
- One real change, pick one (all in `docs/AI_WORKFLOW.md`):
  - The first autosave design restored failed saves over newer typing; I had it put them underneath instead (PR #37).
  - The end-to-end test found that merely opening a document saved it and caused false conflicts; two fixes failed before the right one (PR #41, issue #40).
- "I verified with tests at each layer, the CI gate, and by testing every flow myself as two users."

## 4:30–4:50 · Wrap
"With 2–4 more hours I'd add real-time collaboration with Yjs and presence, then version history. Everything is in the README and the Drive folder. Thanks!"
