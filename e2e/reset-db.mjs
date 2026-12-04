import { rmSync } from "node:fs";

// The end-to-end server starts from an empty database every run (#17). A separate script
// because `webServer.command` has to work in both PowerShell and bash.
rmSync(".data/e2e", { recursive: true, force: true });
