# DocGo notes for the issue loop

Read by the `issue-loop` skill in every session of the loop. `CLAUDE.md` has the full rules;
these are the parts the loop needs most.

## Order

- Issues were filed in dependency order: take the **lowest open number** that isn't skipped.
  Each issue's "Depends on" list must be closed first.
- This is a timeboxed assessment. Keep each worker to its issue; file anything extra as a new
  issue instead of growing the PR.

## Skip without asking

- Label `developer`: only the developer can do these (Vercel and Neon accounts, the final check
  on the live app, the video, the Google Drive folder and the submission).
- Label `stretch`: only when the developer asks for it.
- The milestone tracker issue (`Plan and tracker`).

## Branches, PRs, merging

- `feat/<issue>-<topic>` (or `fix/`, `docs/`, `chore/`), `Closes #N`, merge with a
  **merge commit**, delete the branch.
- `main` has **no branch protection**: never enable auto-merge. Wait for CI with
  `gh run watch <id> --exit-status --interval 30` in the foreground.
- The PR description needs its **AI notes** section (see `CLAUDE.md`).

## Testing

- `pnpm lint && pnpm typecheck && pnpm test && pnpm build`. E2E: `pnpm test:e2e` (Playwright,
  Chromium; first run `pnpm exec playwright install chromium`).
- Local dev needs no database: `pnpm dev` uses PGlite in `.data/`. Delete `.data/` to start over.
- UI: check in the browser pane at desktop width and 375 px, and stop the dev server afterwards.

## After a merge to main

- Once the developer has connected Vercel (#1), merging deploys production automatically and
  every PR gets a preview URL from the Vercel bot comment. Check `/api/health` on the
  deployment returns `{"ok":true}`. Only read the Vercel dashboard; never change settings.
