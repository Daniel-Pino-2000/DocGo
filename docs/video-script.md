# Video script (target 3½ minutes; the brief says 3–5)

Talking points, not a word-for-word read. Setup: 1080p, browser zoom 110–125%, bookmarks hidden,
notifications off. Two windows side by side: **Alice** (normal) on the left, **Bob** (private
window) on the right, both on <https://docgo-blush.vercel.app>. Also have ready: VS Code with
`src/lib/access/index.ts`, and one merged PR open on its **AI notes**. Never show the Vercel or Neon
environment variables. Rehearse once, then record in one take.

## 0:00–0:15 · Intro
"Hi, I'm Daniel. This is DocGo, a lightweight collaborative document editor: sign in, create or import a document, write with real formatting, and share it with a teammate."

## 0:15–1:50 · Main flow, live (Alice's window)
1. Sign in with a demo account (one click). "Auth is mocked on purpose, but the session is a signed httpOnly cookie checked on every request." Point at **My documents** and **Shared with me**.
2. **New document**, rename it "Q1 plan", add a heading, bold, italic, underline, a bulleted and a numbered list. Point at **Saved**, then reload: it's all still there.
3. **Import file**, pick `sample.docx`: "it opens as an editable document; supported types and the 1 MB limit are stated on the page."
4. **Share** with Bob as **Editor**. In Bob's window it's under **Shared with me** ("Owner: Alice Rivera"). Bob edits; Alice reloads and sees it.
5. Change Bob to **Viewer**. Bob reloads: **View only**, he can't type.

## 1:50–2:10 · An edge case
Open the same document in two tabs and edit the older one: the "changed somewhere else" banner appears and nothing is overwritten. "The whole flow is covered by 91 unit and API tests and a Playwright test."

## 2:10–2:35 · What I cut, and why
"Real-time co-editing is the most expensive feature and the least needed to prove the access model, so I used autosave with version checks: a stale save can never silently overwrite someone's work. I cut real accounts, comments, folders and dark mode. Viewer roles and Markdown export were stretch items I added once the core was solid."

## 2:35–3:00 · Key decisions (one code glimpse)
- Show `src/lib/access/index.ts`: "One table decides who can do what, and every route uses it."
- "Documents are stored as Tiptap JSON, and imports go through the same editor schema. PGlite locally, Neon and Vercel in production, CI on every PR."

## 3:00–3:30 · How AI supported the work, and wrap
- "I used Claude Code: it turned the brief into a plan and GitHub issues under house rules in `CLAUDE.md`, then built it in pull requests." Show one PR's **AI notes**.
- One real change (all in `docs/AI_WORKFLOW.md`): "The end-to-end test found that merely opening a document saved it and caused false conflicts. Two of the AI's fixes failed before the right one (PR #41)." Or: the first autosave design (PR #37).
- "I verified with tests, CI, and by trying every flow myself as two users. With more time: real-time editing with Yjs and version history. Thanks!"
