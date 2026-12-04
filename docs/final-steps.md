# What's left, in plain steps

The live app works and has been checked, and the AI workflow note is written. What's left needs your
own accounts: the video, the Google Drive folder and the submission form. About 40 minutes in all.

**Already done:** the live app is fixed and healthy ([health check](https://docgo-blush.vercel.app/api/health)),
the final check on the live site passed, and `docs/AI_WORKFLOW.md` is finished.

## 1. Read the AI workflow note once (5 minutes)

Open [docs/AI_WORKFLOW.md](AI_WORKFLOW.md). It is written in first person as you. If something is not how
you remember it, change that line. Only keep what is true for you.

## 2. Record the video (15 minutes)

1. Open [docs/video-script.md](video-script.md). It has the timings and what to say.
2. Open two browser windows side by side on <https://docgo-blush.vercel.app>: one normal window (Alice) and one private window (Bob). Sign in with the one-click buttons.
3. Record with [Loom](https://www.loom.com) (free, 5-minute limit; aim for 3½ minutes). Click "Record", pick "Screen", and start. Do one try first, then record for real. Small slips are fine.
4. Never show the Vercel or Neon settings pages.
5. Copy the share link Loom gives you. Open it in a private window to check that it plays without signing in.

## 3. Put the video link in the project (5 minutes)

1. Open `VIDEO_URL.txt` and replace the whole line with your link.
2. Open `SUBMISSION.md`, find the line that says "TODO: paste the unlisted video link" and put the link there.
3. Save, then in a terminal in the project folder:
   ```powershell
   git switch -c docs/video-link
   git add VIDEO_URL.txt SUBMISSION.md
   git commit -m "Add the video link"
   git push -u origin docs/video-link
   ```
4. On GitHub open the pull request it offers, and click "Merge pull request" once the checks are green. (Or just ask Claude to do steps 1 to 4.)

## 4. Make the Google Drive folder (10 minutes)

1. In the project folder run:
   ```powershell
   git switch main
   git pull
   git archive --format=zip -o DocGo-source.zip main
   ```
2. Go to <https://drive.google.com>, click New, then New folder, and name it "DocGo - AI-Native Full Stack assignment".
3. Upload these into the folder: `DocGo-source.zip`, `README.md`, `SUBMISSION.md`, `VIDEO_URL.txt`, `docs/ARCHITECTURE.md`, `docs/AI_WORKFLOW.md`, and the four images from `docs/screenshots/`.
4. Right-click the folder, choose Share, then under "General access" choose **Anyone with the link** and **Viewer**. Copy the link.
5. Open that link in a private window to check you can see the files.

## 5. Add the Drive link and submit (10 minutes)

1. Put the Drive link into `SUBMISSION.md` (the "TODO: paste the folder link" line), then do the same save, commit and merge as in step 3. Upload the new `SUBMISSION.md` to the Drive folder, replacing the old one.
2. Open the assignment form. In **Video Submission Link** paste your Loom link. In **Submission (Markdown)** paste everything from `SUBMISSION.md`.
3. Last check in a private window: the live app, the Drive folder and the video all open without signing in.
4. Submit. Then write "Submitted" in a comment on [issue #25](https://github.com/Daniel-Pino-2000/DocGo/issues/25).

If you get stuck on any step, tell Claude which step and what you see on the screen.
