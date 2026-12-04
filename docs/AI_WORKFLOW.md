# How I used AI

I built DocGo with Claude Code, the desktop app. It wrote most of the code, and I steered it, checked its work and made the product decisions. The links below go to the pull requests where each example is written down in the "AI notes" section.

## Tools I used

- **Claude Code (desktop app)** for all of it: turning the brief into a plan and a list of GitHub issues, writing the code, running the checks, and opening each change as a pull request.
- **Its built-in browser** to try every screen myself, on a laptop-size window and on a phone-size window, signed in as two different users.
- **A rules file (`CLAUDE.md`)** that I kept in the repo so the AI followed the same rules every time.

At the start, a separate session handled one issue each (issues #2 to #6). That used up my usage limit too fast, because every new session had to read the whole project again. So I switched to one session and grouped related issues into one pull request. Each pull request still says which issues it closes and has its own AI notes.

## Where AI saved me time

- **Setup and CI** ([#29](https://github.com/Daniel-Pino-2000/DocGo/pull/29), [#31](https://github.com/Daniel-Pino-2000/DocGo/pull/31)): the Next.js app, Tailwind, tests, and the build check that runs on every pull request.
- **Database and sign-in** ([#32](https://github.com/Daniel-Pino-2000/DocGo/pull/32), [#33](https://github.com/Daniel-Pino-2000/DocGo/pull/33), [#34](https://github.com/Daniel-Pino-2000/DocGo/pull/34)): the tables, the demo users, and the signed session cookie.
- **Who can do what, and the documents API** ([#36](https://github.com/Daniel-Pino-2000/DocGo/pull/36)): I wrote the rules as a table, and the AI turned each row into a test.
- **Dashboard, editor and autosave** ([#37](https://github.com/Daniel-Pino-2000/DocGo/pull/37)), **file import** ([#38](https://github.com/Daniel-Pino-2000/DocGo/pull/38)) and **sharing** ([#39](https://github.com/Daniel-Pino-2000/DocGo/pull/39)).
- **The browser test, polish, export and viewer roles** ([#41](https://github.com/Daniel-Pino-2000/DocGo/pull/41), [#43](https://github.com/Daniel-Pino-2000/DocGo/pull/43), [#44](https://github.com/Daniel-Pino-2000/DocGo/pull/44)), and the documentation.

## What I changed or rejected

- **A setting I didn't want** ([#29](https://github.com/Daniel-Pino-2000/DocGo/pull/29)): the starter project turned on caching features that don't help here, because every page depends on who is signed in. The AI read the Next.js docs and turned them off instead of building around them.
- **A different design than the issue said** ([#32](https://github.com/Daniel-Pino-2000/DocGo/pull/32)): I asked for one database object. The AI explained that the local database has to run its setup first, and suggested a function instead. I accepted that.
- **A wrong comment** ([#33](https://github.com/Daniel-Pino-2000/DocGo/pull/33)): the AI wrote that the seed never recreates documents. A test showed it does when a user has none, so the comment and a test were fixed.
- **Autosave** ([#37](https://github.com/Daniel-Pino-2000/DocGo/pull/37)): the first version could overwrite newer typing after a failed save. It now keeps the newest text. When a save is rejected because the document changed elsewhere, the editor locks, so nobody keeps typing text that can never be saved.
- **Repeated code** ([#39](https://github.com/Daniel-Pino-2000/DocGo/pull/39)): the sharing routes copied the same sign-in and permission checks. I had the AI move them into one helper.
- **A bug the browser test found** ([#41](https://github.com/Daniel-Pino-2000/DocGo/pull/41), issue #40): just opening a document saved it, which caused false "changed elsewhere" warnings for the other person. Two of the AI's first fixes did not work. The one that did came from logging what both browsers were sending, not from guessing.
- **A command that was blocked** ([#33](https://github.com/Daniel-Pino-2000/DocGo/pull/33)): the AI tried to stop a test server by closing every Node process. The safety check refused, because other sessions use Node too. It stopped only its own server instead.
- **A green check that was misleading:** Vercel showed a pass on my pull requests, but the live site returned an error. The Vercel logs showed my `SESSION_SECRET` was too short. After I fixed it, I checked the live site and the logs myself instead of trusting the check mark.

## How I checked that it works

- **Tests at each level:** small tests for the logic (autosave, import, permissions), tests that call the API the way a browser would, and one browser test that goes through the whole flow with two users.
- **A check before every merge:** lint, types, tests and a build run automatically, and the browser test runs too.
- **My own tries in the browser:** as Alice and Bob, on a laptop-size and a phone-size window. This includes the same document open in two tabs, importing each file type, and sharing, changing a role and removing access.
- **A final run on the live site** after the last deploy: formatting, imports, sharing, the viewer role, the stale-tab warning, download, phone width, and the server logs.
- **Reading the code changes** and the AI notes, and writing down what I could not check, instead of saying it was done.

## Rules I set

- **House rules in `CLAUDE.md`:** keep everything free, return errors in one format, check permissions in one place, and never put secrets in the public repo.
- **One topic per pull request**, written down with what was tested and what was not.
- **A time limit and a cut line:** do the core first, and only add extras like roles, export and polish once the core worked.
