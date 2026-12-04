# Contributing to DocGo

1. Pick the lowest-numbered open issue (they're filed in dependency order), or open one first.
2. One branch and one pull request per issue: `feat/<issue>-<topic>`, `fix/...`, `docs/...`, `chore/...`. Write `Closes #<issue>` in the description, and fill in the **AI notes** section of the template.
3. Before pushing, run the same checks as CI from the repository root:

   ```bash
   pnpm lint && pnpm typecheck && pnpm test && pnpm build
   ```

4. Tests never hit the network: they run against an in-memory PGlite database.

The full working rules are in [CLAUDE.md](CLAUDE.md).
