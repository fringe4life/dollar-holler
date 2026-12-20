# Fallow in Cursor

Wiring this tree cannot show from `package.json` alone.

- **stdio** is `node` plus a local `node_modules/.bin/*-mcp` in `args`. `bun x` loads Varlock via `bunfig.toml` and can hang. `npx -y` ignores the pin. The workspace path has a space, so the binary stays in `args`, never in `command`.
- **Do not run** `fallow agent install --harness cursor`. It would append a task-map to `AGENTS.md` and rewrite MCP toward `npx`.
- **`bun run fallow:prepare`** before analysis: `styled-system/` is gitignored. The skill at `.agents/skills/fallow` points at the installed package.

Tracked config: [`.cursor/mcp.json`](../../.cursor/mcp.json), [`.cursor/hooks.json`](../../.cursor/hooks.json). Tool lists live on the MCP servers.
