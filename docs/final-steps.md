# Final steps checklist (issues #1, #23, #24, #25)

Everything below needs your accounts, so it's yours to click; the code is done. In order:

## 1. Fix the live app (about 5 minutes)

**What's wrong:** the live URL returns `503` from `/api/health`. The Vercel runtime log says
`SESSION_SECRET must be at least 32 characters`: the variable exists but its value is too short.

1. Generate a value on your computer (PowerShell or any terminal), and copy the output:
   ```powershell
   node -e "console.log(require('crypto').randomBytes(32).toString('base64url'))"
   ```
2. Open <https://vercel.com/daniel-d05d/docgo/settings/environment-variables>.
3. Find `SESSION_SECRET` → **⋯** → **Edit** → paste the new value → keep **Production** and **Preview** ticked → **Save**. Don't show this page in the video.
4. Open <https://vercel.com/daniel-d05d/docgo/deployments>, open the latest deployment's **⋯** menu → **Redeploy** (an env change only applies to new deployments).
5. When it says Ready, open <https://docgo-blush.vercel.app/api/health>. You want `{"ok":true}`. Then sign in as Alice.
6. If it still fails: <https://vercel.com/daniel-d05d/docgo/logs> shows the error; the app logs the real reason there.

Then comment on issue [#1](https://github.com/Daniel-Pino-2000/DocGo/issues/1) "Production works" and close it.

## 2. Final check on the live app, issue #23 (about 10 minutes)

Normal window as Alice, private window as Bob, on <https://docgo-blush.vercel.app>:

- [ ] Alice: New document, rename it, use every toolbar button, wait for **Saved**, reload: all kept
- [ ] Alice: import `test/fixtures/sample.txt`, `sample.md`, `sample.docx` (each opens with formatting); a `.pdf` shows a clear error
- [ ] Alice shares a document with Bob (try **Viewer**, then change to **Editor**). Bob sees it under **Shared with me** with "Owner: Alice Rivera", edits it (as Editor), Alice reloads and sees the edit
- [ ] Bob sees no **Share** or **Delete** on Alice's document; as a Viewer he sees **View only** and can't type
- [ ] Same document in two tabs: editing the older tab shows the "changed somewhere else" banner
- [ ] **Download .md** works
- [ ] Phone width (browser dev tools, 375 px): usable
- [ ] Vercel logs show no errors
- [ ] Delete leftover test documents so the video starts clean

Anything broken: tell me and I'll fix it before you record. Then close [#23](https://github.com/Daniel-Pino-2000/DocGo/issues/23).

## 3. Make the AI workflow note yours (about 10 minutes)

Open `docs/AI_WORKFLOW.md`. Resolve each `<!-- developer: ... -->` comment: add other tools you used, confirm the Vercel bullet is how you remember it, and reword anything that doesn't sound like you. Keep every PR link. Commit it on a branch (`docs/25-ai-workflow`) or ask me to.

## 4. Record the video, issue #24 (about 20 minutes)

Script: [docs/video-script.md](video-script.md). Tools: [Loom](https://www.loom.com) (free, 5-minute cap) or the Windows 11 Snipping Tool's screen recording uploaded to [YouTube Studio](https://studio.youtube.com) as **Unlisted**.

- Copy the link, open it in a private window to check it plays.
- Put it in `VIDEO_URL.txt` and the video line of `SUBMISSION.md` (or ask me).

## 5. Submit, issue #25 (about 15 minutes)

1. `git checkout main && git pull`
2. No secrets in the repo (should print nothing except `.env.example` placeholders):
   ```powershell
   git grep -niE "postgres(ql)?://|neon\.tech/|SESSION_SECRET=."
   ```
3. Source archive (tracked files only):
   ```powershell
   git archive --format=zip -o DocGo-source.zip main
   ```
4. In <https://drive.google.com> create a folder "DocGo – AI-Native Full Stack assignment" and upload `DocGo-source.zip`, `README.md`, `SUBMISSION.md`, `VIDEO_URL.txt`, `docs/ARCHITECTURE.md`, `docs/AI_WORKFLOW.md` and the `docs/screenshots/` images.
5. Folder → **Share** → General access: **Anyone with the link**, **Viewer**. Open the link in a private window.
6. Put the Drive link in `SUBMISSION.md`, merge, and re-upload that file.
7. In the assignment form: **Video link** = the Loom/YouTube link; **Submission (Markdown)** = paste `SUBMISSION.md`.
8. Last check in a private window: live URL, Drive link and video all open signed out. Submit, then comment "Submitted" on [#25](https://github.com/Daniel-Pino-2000/DocGo/issues/25).
